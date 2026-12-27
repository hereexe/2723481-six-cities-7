#!/usr/bin/env node

import 'reflect-metadata';
import {createWriteStream} from 'node:fs';
import {mkdir, open, readFile} from 'node:fs/promises';
import {dirname} from 'node:path';
import {createInterface} from 'node:readline';
import {pipeline} from 'node:stream/promises';
import chalk from 'chalk';
import got from 'got';
import {container} from './container.js';
import {createOffer} from './helpers/create-offer.js';
import {generateOffer} from './helpers/generate-offer.js';
import {getMongoURI} from './helpers/get-mongo-uri.js';
import {serializeOffer} from './helpers/offer-to-tsv.js';
import {loadSettings} from './shared/libs/config/rest-config.js';
import {DATABASE_SCHEMA} from './shared/libs/config/rest-schema.js';
import {DatabaseClient} from './shared/libs/database-client/database-client.interface.js';
import {OfferService} from './shared/modules/offer/offer-service.interface.js';
import {UserService} from './shared/modules/user/user-service.interface.js';
import {Component} from './shared/types/component.enum.js';
import {MockOffer} from './types/mock-offer.type.js';

enum Command {
  Version = '--version',
  Help = '--help',
  Import = '--import',
  Generate = '--generate',
}

const HELP_TEXT = `
Программа для подготовки данных для REST API сервера.

Пример: npm run cli -- --<command> [--arguments]

Команды:
  ${Command.Version}                  выводит номер версии
  ${Command.Help}                     печатает этот текст
  ${Command.Import} <filepath>        импортирует TSV в MongoDB с настройками из окружения
  ${Command.Import} <filepath> <uri> <salt>  явно задаёт URI MongoDB и соль паролей
  ${Command.Generate} <n> <path> <url> создаёт TSV с n предложениями из шаблонов JSON-сервера
`;

type ImportSettings = {uri: string; salt: string};

async function showVersion(): Promise<void> {
  const packagePath = new URL('../package.json', import.meta.url);
  const packageContent = await readFile(packagePath, 'utf-8');
  const packageData = JSON.parse(packageContent) as {version: string};
  console.log(chalk.green(packageData.version));
}

function getImportSettings(uri?: string, salt?: string): ImportSettings {
  if (uri === undefined && salt === undefined) {
    const settings = loadSettings(DATABASE_SCHEMA);
    return {
      uri: getMongoURI(settings.DB_HOST, settings.DB_PORT, settings.DB_NAME, settings.DB_USER, settings.DB_PASSWORD),
      salt: settings.SALT,
    };
  }
  if (!uri || !salt?.trim()) {
    throw new Error('Для явного подключения передайте и URI MongoDB, и соль.');
  }
  if (!/^mongodb(?:\+srv)?:\/\//.test(uri)) {
    throw new Error('URI должен начинаться с mongodb:// или mongodb+srv://.');
  }
  return {uri, salt};
}

async function saveOffers(filePath: string, salt: string): Promise<number> {
  const userService = container.get<UserService>(Component.UserService);
  const offerService = container.get<OfferService>(Component.OfferService);
  const file = await open(filePath, 'r');
  const input = file.createReadStream({encoding: 'utf-8'});
  const lines = createInterface({input, crlfDelay: Infinity});
  let lineNumber = 0;
  let importedCount = 0;

  try {
    for await (const line of lines) {
      lineNumber++;
      if (!line.trim()) {
        continue;
      }

      const offer = createOffer(line);
      const author = (await userService.findByEmail(offer.author.email)) ?? await userService.create(offer.author, salt);
      const savedOffer = await offerService.create({...offer, author: author._id});
      if (offer.isFavorite) {
        await offerService.setFavorite(savedOffer._id.toString(), author._id.toString(), {isFavorite: true});
      }
      importedCount++;
    }
    return importedCount;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Не удалось импортировать предложение.';
    throw new Error(`Строка ${lineNumber}: ${message}`);
  } finally {
    lines.close();
    input.destroy();
    await file.close();
  }
}

async function importOffers(filePath?: string, uri?: string, salt?: string): Promise<void> {
  if (!filePath) {
    throw new Error(`Использование: ${Command.Import} <filepath> [<uri> <salt>].`);
  }
  const settings = getImportSettings(uri, salt);
  const databaseClient = container.get<DatabaseClient>(Component.DatabaseClient);

  try {
    await databaseClient.connect(settings.uri);
    const count = await saveOffers(filePath, settings.salt);
    console.log(chalk.green(`Импорт завершён. Загружено предложений: ${count}.`));
  } finally {
    await databaseClient.disconnect();
  }
}

async function loadMockOffers(url: string): Promise<MockOffer[]> {
  let templates: unknown;
  try {
    templates = await got.get(url).json();
  } catch {
    throw new Error('Не удалось получить шаблоны. Проверьте адрес и доступность JSON-сервера.');
  }
  if (!Array.isArray(templates) || templates.length === 0) {
    throw new Error('JSON-сервис должен вернуть непустой массив заготовок.');
  }

  // Проверяем каждую заготовку до открытия файла на перезапись.
  for (const template of templates) {
    createOffer(serializeOffer(generateOffer([template])));
  }
  return templates;
}

function* generateRows(count: number, templates: MockOffer[]): Generator<string> {
  for (let index = 0; index < count; index++) {
    yield `${serializeOffer(generateOffer(templates))}\n`;
  }
}

async function generateOffers(countText?: string, filePath?: string, url?: string): Promise<void> {
  const count = Number(countText);
  if (!countText || !/^\d+$/.test(countText) || !Number.isSafeInteger(count) || count < 1 || !filePath || !url) {
    throw new Error(`Использование: ${Command.Generate} <n> <filepath> <url>. n должно быть целым положительным числом.`);
  }

  const templates = await loadMockOffers(url);
  await mkdir(dirname(filePath), {recursive: true});
  await pipeline(generateRows(count, templates), createWriteStream(filePath));
  console.log(chalk.green(`Создан файл ${filePath}. Предложений: ${count}.`));
}

async function run(): Promise<void> {
  const [, , command = Command.Help, ...commandArguments] = process.argv;
  switch (command) {
    case Command.Help:
      console.log(chalk.blue(HELP_TEXT));
      break;
    case Command.Version:
      await showVersion();
      break;
    case Command.Import:
      await importOffers(...commandArguments);
      break;
    case Command.Generate:
      await generateOffers(...commandArguments);
      break;
    default:
      throw new Error(`Неизвестная команда: ${command}. См. ${Command.Help}.`);
  }
}

try {
  await run();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(chalk.red(`Ошибка: ${message}`));
  process.exitCode = 1;
}
