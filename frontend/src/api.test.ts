import MockAdapter from 'axios-mock-adapter';
import { createAPI } from './api';
import { ApiRoute, HttpCode } from './const';
import { Token } from './utils';

afterEach(() => Token.drop());

test('an expired token triggers logout and is never attached to a new login or registration', async () => {
  const handleUnauthorized = jest.fn();
  const api = createAPI(handleUnauthorized);
  const mock = new MockAdapter(api);
  mock.onGet(ApiRoute.Login).reply(HttpCode.NoAuth);
  mock.onPost(ApiRoute.Login).reply(200);
  mock.onPost(ApiRoute.Register).reply(201);
  Token.save('expired');

  await expect(api.get(ApiRoute.Login)).rejects.toBeDefined();
  expect(handleUnauthorized).toHaveBeenCalledTimes(1);
  await api.post(ApiRoute.Login);
  await api.post(ApiRoute.Register);
  expect(mock.history.get[0].headers.Authorization).toBe('Bearer expired');
  expect(mock.history.post[0].headers.Authorization).toBeUndefined();
  expect(mock.history.post[1].headers.Authorization).toBeUndefined();
});
