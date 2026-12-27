import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';

const containerUrl = new URL('../dist/container.js', import.meta.url).href;
const componentUrl = new URL('../dist/shared/types/component.enum.js', import.meta.url).href;
const validEnv = {PORT: await getAvailablePort(), DB_HOST: '127.0.0.1', SALT: 'test-random-salt'};

async function getAvailablePort() {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const {port} = server.address();
  server.close();
  await once(server, 'close');
  return String(port);
}

function runApplication(settings = {}, dotenv) {
  const cwd = mkdtempSync(join(tmpdir(), 'six-cities-'));
  const env = {...process.env};

  for (const key of [...Object.keys(validEnv), 'DB_NAME', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'UPLOAD_DIRECTORY']) {
    delete env[key];
  }

  try {
    if (dotenv !== undefined) {
      writeFileSync(join(cwd, '.env'), dotenv);
    }

    // Проверки конфигурации не требуют доступного сервера MongoDB.
    const script = `
      import {container} from ${JSON.stringify(containerUrl)};
      import {Component} from ${JSON.stringify(componentUrl)};
      import {Application} from ${JSON.stringify(new URL('../dist/application/application.js', import.meta.url).href)};
      container.rebind(Component.DatabaseClient).toConstantValue({connect: async () => {}, disconnect: async () => {}});
      const init = Application.prototype.init;
      Application.prototype.init = async function () {
        const server = await init.call(this);
        server.unref();
        return server;
      };
      await import(${JSON.stringify(new URL('../dist/main.js', import.meta.url).href)});
    `;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd,
      env: {...env, ...settings},
      encoding: 'utf8',
      timeout: 30000,
    });
    assert.ifError(result.error);
    return result;
  } finally {
    rmSync(cwd, {recursive: true, force: true});
  }
}

test('DI startup loads .env, logs the port and keeps the salt private', () => {
  const dotenv = Object.entries(validEnv).map(([key, value]) => `${key}=${value}`).join('\n');
  const result = runApplication({}, dotenv);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const log = JSON.parse(result.stdout.trim());
  assert.equal(log.level, 30);
  assert.match(log.msg, /инициализировано/);
  assert.ok(log.msg.includes(validEnv.PORT));
  assert.ok(!result.stdout.includes(validEnv.SALT));
  assert.ok(!result.stdout.includes(validEnv.DB_HOST));
});

test('environment overrides .env and IPv6 is accepted', () => {
  const result = runApplication({...validEnv, DB_HOST: '::1'}, 'PORT=invalid');
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.ok(JSON.parse(result.stdout.trim()).msg.includes(validEnv.PORT));
});

for (const key of Object.keys(validEnv)) {
  test(`${key} is required`, () => {
    const env = {...validEnv};
    delete env[key];
    const result = runApplication(env);
    assert.equal(result.status, 1);
    const log = JSON.parse(result.stdout.trim());
    assert.equal(log.level, 50);
    assert.match(log.err.message, new RegExp(key));
    assert.ok(!result.stdout.includes(validEnv.SALT));
  });
}

for (const [key, value] of [
  ['PORT', 'not-a-port'], ['PORT', '65536'], ['PORT', '-1'], ['PORT', ''],
  ['PORT', '0'], ['PORT', '4000x'], ['DB_PORT', '1.5'], ['DB_NAME', ''],
  ['UPLOAD_DIRECTORY', ' '], ['DB_USER', 'incomplete'],
  ['DB_HOST', 'localhost'], ['DB_HOST', '999.1.2.3'], ['DB_HOST', ''],
  ['SALT', ''], ['SALT', '   '],
]) {
  test(`invalid ${key} (${JSON.stringify(value)}) fails through the logger`, () => {
    const result = runApplication({...validEnv, [key]: value});
    assert.equal(result.status, 1);
    const log = JSON.parse(result.stdout.trim());
    assert.equal(log.level, 50);
    assert.match(log.err.message, new RegExp(key));
  });
}
