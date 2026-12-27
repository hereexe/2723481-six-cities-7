import convict, {Schema} from 'convict';
import formats from 'convict-format-with-validator';
import {config} from 'dotenv';
import {injectable} from 'inversify';
import {Config} from './config.interface.js';
import {DatabaseSettings, PORT_FORMAT, REST_SCHEMA, RestSchema} from './rest-schema.js';

const MAX_PORT = 65535;

convict.addFormats(formats);
convict.addFormat({
  name: PORT_FORMAT,
  coerce: (value: string) => /^\d+$/.test(value) ? Number(value) : NaN,
  validate(value: number) {
    if (!Number.isInteger(value) || value < 1 || value > MAX_PORT) {
      throw new Error(`Укажите целое число от 1 до ${MAX_PORT}.`);
    }
  },
});

export function loadSettings<T extends DatabaseSettings>(schema: Schema<T>): T {
  const {error} = config();
  if (error && (error as NodeJS.ErrnoException).code !== 'ENOENT') {
    throw error;
  }

  const settings = convict(schema, {args: []});
  settings.validate({allowed: 'strict'});
  const values = settings.getProperties();
  if (Boolean(values.DB_USER.trim()) !== Boolean(values.DB_PASSWORD.trim())) {
    throw new Error('Укажите DB_USER и DB_PASSWORD вместе или оставьте оба значения пустыми.');
  }
  return values;
}

@injectable()
export class RestConfig implements Config {
  private readonly settings = loadSettings(REST_SCHEMA);

  public get<T extends keyof RestSchema>(key: T): RestSchema[T] {
    return this.settings[key];
  }
}
