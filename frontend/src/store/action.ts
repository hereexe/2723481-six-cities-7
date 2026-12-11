import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';

import type { UserAuth, Offer, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import {
  adaptCommentToClient,
  adaptEditOfferToServer,
  adaptNewOfferToServer,
  adaptOfferToClient,
  BackendComment,
  BackendLoginResponse,
  BackendOffer,
  BackendOfferSummary,
  BackendUser,
} from '../adapters';
import { ApiRoute, AppRoute, HttpCode } from '../const';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  history: History;
}

export const Action = {
  FETCH_OFFERS: 'offers/fetch',
  FETCH_OFFER: 'offer/fetch',
  POST_OFFER: 'offer/post-offer',
  EDIT_OFFER: 'offer/edit-offer',
  DELETE_OFFER: 'offer/delete-offer',
  FETCH_FAVORITE_OFFERS: 'offers/fetch-favorite',
  FETCH_PREMIUM_OFFERS: 'offers/fetch-premium',
  FETCH_COMMENTS: 'offer/fetch-comments',
  POST_COMMENT: 'offer/post-comment',
  POST_FAVORITE: 'offer/post-favorite',
  LOGIN_USER: 'user/login',
  LOGOUT_USER: 'user/logout',
  FETCH_USER_STATUS: 'user/fetch-status',
  REGISTER_USER: 'user/register'
};

export const fetchOffers = createAsyncThunk<Offer[], undefined, { extra: Extra }>(
  Action.FETCH_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(ApiRoute.Offers);

    return data.map(adaptOfferToClient);
  });

export const fetchFavoriteOffers = createAsyncThunk<Offer[], undefined, { extra: Extra }>(
  Action.FETCH_FAVORITE_OFFERS,
  async (_, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(ApiRoute.Favorite);

    return data.map(adaptOfferToClient);
  });

export const fetchOffer = createAsyncThunk<Offer, Offer['id'], { extra: Extra }>(
  Action.FETCH_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;

    try {
      const { data } = await api.get<BackendOffer>(`${ApiRoute.Offers}/${id}`);

      return adaptOfferToClient(data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NotFound) {
        history.push(AppRoute.NotFound);
      }

      return Promise.reject(error);
    }
  });

export const postOffer = createAsyncThunk<Offer, NewOffer, { extra: Extra }>(
  Action.POST_OFFER,
  async (newOffer, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.post<BackendOffer>(ApiRoute.Offers, adaptNewOfferToServer(newOffer));
    const adaptedOffer = adaptOfferToClient(data);
    history.push(`${AppRoute.Property}/${adaptedOffer.id}`);

    return adaptedOffer;
  });

export const editOffer = createAsyncThunk<Offer, Offer, { extra: Extra }>(
  Action.EDIT_OFFER,
  async (offer, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.patch<BackendOffer>(
      `${ApiRoute.Offers}/${offer.id}`,
      adaptEditOfferToServer(offer)
    );
    const adaptedOffer = adaptOfferToClient(data);
    history.push(`${AppRoute.Property}/${adaptedOffer.id}`);

    return adaptedOffer;
  });

export const deleteOffer = createAsyncThunk<Offer['id'], string, { extra: Extra }>(
  Action.DELETE_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;
    await api.delete(`${ApiRoute.Offers}/${id}`);
    history.push(AppRoute.Root);

    return id;
  });

export const fetchPremiumOffers = createAsyncThunk<Offer[], string, { extra: Extra }>(
  Action.FETCH_PREMIUM_OFFERS,
  async (cityName, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendOfferSummary[]>(
      `${ApiRoute.Cities}/${encodeURIComponent(cityName)}${ApiRoute.Premium}`
    );

    return data.map(adaptOfferToClient);
  });

export const fetchComments = createAsyncThunk<Comment[], Offer['id'], { extra: Extra }>(
  Action.FETCH_COMMENTS,
  async (id, { extra }) => {
    const { api } = extra;
    const { data } = await api.get<BackendComment[]>(`${ApiRoute.Offers}/${id}${ApiRoute.Comments}`);

    return data.map(adaptCommentToClient);
  });

export const fetchUserStatus = createAsyncThunk<UserAuth['email'], undefined, { extra: Extra }>(
  Action.FETCH_USER_STATUS,
  async (_, { dispatch, extra }) => {
    const { api } = extra;

    try {
      const { data } = await api.get<BackendUser>(ApiRoute.Login);
      dispatch(fetchFavoriteOffers());

      return data.email;
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        Token.drop();
      }

      return Promise.reject(error);
    }
  });

export const loginUser = createAsyncThunk<UserAuth['email'], UserAuth, { extra: Extra }>(
  Action.LOGIN_USER,
  async ({ email, password }, { dispatch, extra }) => {
    const { api, history } = extra;
    const { data } = await api.post<BackendLoginResponse>(ApiRoute.Login, { email, password });

    Token.save(data.token);
    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    history.push(AppRoute.Root);

    return data.user.email;
  });

export const logoutUser = createAsyncThunk<void, undefined, { extra: Extra }>(
  Action.LOGOUT_USER,
  async (_, { dispatch }) => {
    Token.drop();
    dispatch(fetchOffers());
  });

export const registerUser = createAsyncThunk<void, UserRegister, { extra: Extra }>(
  Action.REGISTER_USER,
  async ({ email, password, name, avatar, isPro }, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.post<BackendUser>(ApiRoute.Register, {
      email,
      password,
      name,
      type: isPro ? 'pro' : 'regular',
    });

    if (avatar && avatar.size > 0) {
      const { data: loginData } = await api.post<BackendLoginResponse>(ApiRoute.Login, { email, password });
      const payload = new FormData();
      payload.append('avatar', avatar);
      await api.post(`${ApiRoute.Users}/${data.id}${ApiRoute.Avatar}`, payload, {
        headers: {
          Authorization: `Bearer ${loginData.token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
    }

    history.push(AppRoute.Login);
  });

export const postComment = createAsyncThunk<Comment, CommentAuth, { extra: Extra }>(
  Action.POST_COMMENT,
  async ({ id, comment, rating }, { dispatch, extra }) => {
    const { api } = extra;
    const { data } = await api.post<BackendComment>(
      `${ApiRoute.Offers}/${id}${ApiRoute.Comments}`,
      { text: comment, rating }
    );

    dispatch(fetchOffer(id));

    return adaptCommentToClient(data);
  });

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, { extra: Extra }>(
  Action.POST_FAVORITE,
  async ({ id, status }, { extra }) => {
    const { api, history } = extra;

    try {
      if (status === 1) {
        const { data } = await api.put<BackendOffer>(`${ApiRoute.Favorite}/${id}`);

        return adaptOfferToClient(data);
      }

      await api.delete(`${ApiRoute.Favorite}/${id}`);
      const { data } = await api.get<BackendOffer>(`${ApiRoute.Offers}/${id}`);

      return adaptOfferToClient(data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        history.push(AppRoute.Login);
      }

      return Promise.reject(error);
    }
  });
