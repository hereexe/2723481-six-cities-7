import { createSlice } from '@reduxjs/toolkit';

import type { SiteData } from '../../types/state';
import type { Offer } from '../../types/types';
import { MAX_COMMENTS, StoreSlice, SubmitStatus } from '../../const';
import {
  fetchOffers,
  fetchOffer,
  fetchPremiumOffers,
  fetchComments,
  postComment,
  postFavorite,
  fetchFavoriteOffers,
  postOffer,
  editOffer,
  deleteOffer,
  logoutUser,
} from '../action';

const initialState: SiteData = {
  offers: [],
  isOffersLoading: false,
  offer: null,
  offerId: null,
  isOfferLoading: false,
  favoriteOffers: [],
  isFavoriteOffersLoading: false,
  premiumOffers: [],
  comments: [],
  commentStatus: SubmitStatus.Still,
};

const updateOffer = (state: SiteData, updatedOffer: Offer) => {
  const { id } = updatedOffer;
  for (const offers of [state.offers, state.favoriteOffers, state.premiumOffers]) {
    const index = offers.findIndex((offer) => offer.id === id);
    if (index !== -1) {
      offers[index] = updatedOffer;
    }
  }
  if (state.offerId === id) {
    state.offer = updatedOffer;
  }
};

export const siteData = createSlice({
  name: StoreSlice.SiteData,
  initialState,
  reducers: {},
  extraReducers(builder) {
    builder
      .addCase(fetchOffers.pending, (state) => {
        state.isOffersLoading = true;
      })
      .addCase(fetchOffers.fulfilled, (state, action) => {
        state.offers = action.payload;
        state.isOffersLoading = false;
      })
      .addCase(fetchOffers.rejected, (state) => {
        state.isOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.pending, (state) => {
        state.isFavoriteOffersLoading = true;
      })
      .addCase(fetchFavoriteOffers.fulfilled, (state, action) => {
        state.favoriteOffers = action.payload;
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchFavoriteOffers.rejected, (state) => {
        state.isFavoriteOffersLoading = false;
      })
      .addCase(fetchOffer.pending, (state, action) => {
        const id = action.meta.arg;
        if (state.offerId !== id) {
          state.offer = null;
          state.offerId = id;
          state.comments = [];
          state.commentStatus = SubmitStatus.Still;
          state.premiumOffers = [];
        }
        state.isOfferLoading = !state.offer;
      })
      .addCase(fetchOffer.fulfilled, (state, action) => {
        updateOffer(state, action.payload);
        if (action.meta.arg === state.offerId) {
          state.isOfferLoading = false;
        }
      })
      .addCase(fetchOffer.rejected, (state, action) => {
        if (action.meta.arg === state.offerId) {
          state.isOfferLoading = false;
        }
      })
      .addCase(fetchPremiumOffers.fulfilled, (state, action) => {
        if (action.meta.arg === state.offer?.city.name) {
          state.premiumOffers = action.payload;
        }
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        if (action.meta.arg === state.offerId) {
          state.comments = action.payload;
        }
      })
      .addCase(postComment.pending, (state) => {
        state.commentStatus = SubmitStatus.Pending;
      })
      .addCase(postComment.fulfilled, (state, action) => {
        if (action.meta.arg.id === state.offerId) {
          state.comments = [action.payload, ...state.comments].slice(0, MAX_COMMENTS);
          state.commentStatus = SubmitStatus.Fullfilled;
        }
      })
      .addCase(postComment.rejected, (state) => {
        state.commentStatus = SubmitStatus.Rejected;
      })
      .addCase(postOffer.fulfilled, (state, action) => {
        state.offers = [action.payload, ...state.offers];
      })
      .addCase(editOffer.fulfilled, (state, action) => {
        updateOffer(state, action.payload);
      })
      .addCase(deleteOffer.fulfilled, (state, action) => {
        const deletedOfferId = action.payload;
        state.offers = state.offers.filter((offer) => offer.id !== deletedOfferId);
        state.favoriteOffers = state.favoriteOffers.filter((offer) => offer.id !== deletedOfferId);
        state.premiumOffers = state.premiumOffers.filter((offer) => offer.id !== deletedOfferId);
        if (state.offer?.id === deletedOfferId) {
          state.offer = null;
          state.offerId = null;
        }
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.favoriteOffers = [];
        state.premiumOffers = [];
        state.offer = null;
        state.offerId = null;
      })
      .addCase(postFavorite.fulfilled, (state, action) => {
        const updatedOffer = action.payload;
        state.favoriteOffers = state.favoriteOffers.filter((offer) => offer.id !== updatedOffer.id);
        updateOffer(state, updatedOffer);
        if (updatedOffer.isFavorite) {
          state.favoriteOffers.push(updatedOffer);
        }
      });
  }
});
