import {existsSync, statSync} from 'node:fs';
import {isAbsolute, relative, sep} from 'node:path';
import {Schema} from 'convict';

export type DatabaseSettings = {
  DB_HOST: string;
  DB_PORT: number;
  DB_NAME: string;
  DB_USER: string;
  DB_PASSWORD: string;
  SALT: string;
};

export type RestSchema = DatabaseSettings & {
  PORT: number;
  UPLOAD_DIRECTORY: string;
};

export const PORT_FORMAT = 'network-port';
const MAX_DATABASE_NAME_BYTES = 63;

export const DATABASE_SCHEMA: Schema<DatabaseSettings> = {
  DB_HOST: {
    doc: 'IP-адрес сервера базы данных.',
    format: 'ipaddress',
    default: null,
    env: 'DB_HOST',
  },
  SALT: {
    doc: 'Соль для хеширования паролей.',
    format: validateNonEmptyString,
    default: null,
    env: 'SALT',
    sensitive: true,
  },
  DB_PORT: {doc: 'Порт MongoDB.', format: PORT_FORMAT, default: 27017, env: 'DB_PORT'},
  DB_NAME: {doc: 'Название базы данных.', format: validateDatabaseName, default: 'six-cities', env: 'DB_NAME'},
  DB_USER: {doc: 'Пользователь MongoDB.', format: String, default: '', env: 'DB_USER'},
  DB_PASSWORD: {doc: 'Пароль MongoDB.', format: String, default: '', env: 'DB_PASSWORD', sensitive: true},
};

export const REST_SCHEMA: Schema<RestSchema> = {
  ...DATABASE_SCHEMA,
  PORT: {doc: 'Порт REST API сервера.', format: PORT_FORMAT, default: null, env: 'PORT'},
  UPLOAD_DIRECTORY: {
    doc: 'Директория для загрузки файлов.',
    format: validateUploadDirectory,
    default: 'upload',
    env: 'UPLOAD_DIRECTORY',
  },
};

function validateNonEmptyString(value: unknown): asserts value is string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error('Значение должно быть непустой строкой.');
  }
}

function validateDatabaseName(value: unknown): void {
  validateNonEmptyString(value);
  if (!/^[\p{L}\p{N}_-]+$/u.test(value) || Buffer.byteLength(value) > MAX_DATABASE_NAME_BYTES) {
    throw new Error(`Укажите имя до ${MAX_DATABASE_NAME_BYTES} байт из букв, цифр, дефисов и подчёркиваний.`);
  }
}

function validateUploadDirectory(value: unknown): void {
  validateNonEmptyString(value);
  const projectPath = relative(value, process.cwd());
  if (!isAbsolute(projectPath) && projectPath !== '..' && !projectPath.startsWith(`..${sep}`)) {
    throw new Error('Для загрузки файлов укажите отдельный каталог.');
  }
  if (existsSync(value) && !statSync(value).isDirectory()) {
    throw new Error('Путь загрузки указывает на файл.');
  }
}
