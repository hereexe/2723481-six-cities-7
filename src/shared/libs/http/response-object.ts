import {ClassConstructor, plainToInstance} from 'class-transformer';

export function createResponse<T>(type: ClassConstructor<T>, source: object): T {
  return plainToInstance(type, source, {excludeExtraneousValues: true});
}
