import axios, { AxiosInstance, AxiosRequestConfig, AxiosError } from 'axios';
import { toast } from 'react-toastify';

import { ApiRoute, HttpCode } from './const';
import { Token } from './utils';

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
const REQUEST_TIMEOUT = 5000;

export const createAPI = (onUnauthorized: () => void): AxiosInstance => {
  const api = axios.create({
    baseURL: BACKEND_URL,
    timeout: REQUEST_TIMEOUT,
  });

  api.interceptors.request.use(
    (config: AxiosRequestConfig) => {
      const token = Token.get();

      const isAuthForm = config.method === 'post' &&
        (config.url === ApiRoute.Login || config.url === ApiRoute.Register);

      if (token && !isAuthForm && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    }
  );

  api.interceptors.response.use(
    (response) => response,
    (error: AxiosError<{ message?: string; error?: string }>) => {
      const token = Token.get();
      if (error.response?.status === HttpCode.NoAuth &&
        token && error.config?.headers?.Authorization === `Bearer ${token}`) {
        onUnauthorized();
      }

      const isAnonymousStatusCheck =
        error.response?.status === HttpCode.NoAuth &&
        error.config?.method === 'get' &&
        error.config?.url === ApiRoute.Login;

      if (!isAnonymousStatusCheck) {
        toast.dismiss();
        const message = error.response?.data?.message ?? error.response?.data?.error ?? error.message;
        toast.warn(message);
      }

      return Promise.reject(error);
    }
  );

  return api;
};
