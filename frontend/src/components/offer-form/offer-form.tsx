import { FormEvent, useCallback, useState } from 'react';
import Select from 'react-select';

import { NewOffer, Offer } from '../../types/types';

import LocationPicker from '../location-picker/location-picker';
import { CITIES, CityLocation, GOODS, IMAGE_COUNT, TYPES } from '../../const';
import { capitalize } from '../../utils';
import './offer-form.css';

const IMAGE_URL_PATTERN = 'https?://.+';
const IMAGE_IDS = Array.from({ length: IMAGE_COUNT }, (_, index) => `image-${index + 1}`);

type OfferFormProps<T> = {
  offer: T;
  onSubmit: (offerData: T) => void;
};

const OfferForm = <T extends Offer | NewOffer>({
  offer,
  onSubmit,
}: OfferFormProps<T>): JSX.Element => {
  const {
    title,
    description,
    city,
    previewImage,
    images,
    isPremium,
    type,
    bedrooms,
    maxAdults,
    price,
    goods,
    location,
  } = offer;
  const [chosenLocation, setChosenLocation] = useState(location);
  const [chosenCity, setChosenCity] = useState(city);
  const [chosenGoods, setChosenGoods] = useState(goods);

  const handleCityChange = (value: keyof typeof CityLocation) => {
    setChosenCity({ name: value, location: CityLocation[value] });
    setChosenLocation(CityLocation[value]);
  };

  const handleGoodChange = (good: string, checked: boolean) => {
    setChosenGoods((items) => checked ? [...items, good] : items.filter((item) => item !== good));
  };

  const handleLocationChange = useCallback(
    ({ lat, lng }: { lat: number; lng: number }) => {
      setChosenLocation({ latitude: lat, longitude: lng });
    },
    []
  );

  const handleFormSubmit = (evt: FormEvent<HTMLFormElement>) => {
    evt.preventDefault();
    const formData = new FormData(evt.currentTarget);
    const data = {
      ...offer,
      title: String(formData.get('title')),
      description: String(formData.get('description')),
      city: { name: chosenCity.name, location: CityLocation[chosenCity.name] },
      previewImage: String(formData.get('previewImage')),
      images: formData.getAll('images').map(String),
      isPremium: formData.has('isPremium'),
      type: TYPES.find((item) => item === formData.get('type')) ?? type,
      bedrooms: Number(formData.get('bedrooms')),
      maxAdults: Number(formData.get('maxAdults')),
      price: Number(formData.get('price')),
      goods: chosenGoods,
      location: chosenLocation,
    };

    onSubmit(data);
  };

  return (
    <form
      className="form offer-form"
      action="#"
      method="post"
      onSubmit={handleFormSubmit}
    >
      <fieldset className="title-fieldset">
        <div className="form__input-wrapper">
          <label htmlFor="title" className="title-fieldset__label">
            Title
          </label>
          <input
            className="form__input title-fieldset__text-input"
            placeholder="Title"
            name="title"
            id="title"
            required
            minLength={10}
            maxLength={100}
            defaultValue={title}
          />
        </div>
        <div className="title-fieldset__checkbox-wrapper">
          <input
            className="form__input"
            type="checkbox"
            name="isPremium"
            id="isPremium"
            defaultChecked={isPremium}
          />
          <label htmlFor="isPremium" className="title-fieldset__checkbox-label">
            Premium
          </label>
        </div>
      </fieldset>
      <div className="form__input-wrapper">
        <label htmlFor="description" className="offer-form__label">
          Description
        </label>
        <textarea
          className="form__input offer-form__textarea"
          placeholder="Description"
          name="description"
          id="description"
          required
          minLength={20}
          maxLength={1024}
          defaultValue={description}
        />
      </div>
      <div className="form__input-wrapper">
        <label htmlFor="previewImage" className="offer-form__label">
          Preview Image
        </label>
        <input
          className="form__input offer-form__text-input"
          type="url"
          placeholder="Preview image"
          name="previewImage"
          pattern={IMAGE_URL_PATTERN}
          title="Enter an http:// or https:// URL"
          id="previewImage"
          required
          defaultValue={previewImage}
        />
      </div>
      <fieldset className="offer-form__photos">
        <legend className="offer-form__label">Property photos</legend>
        {IMAGE_IDS.map((imageId, index) => (
          <label key={imageId} htmlFor={imageId}>
            Photo {index + 1}
            <input
              className="form__input offer-form__text-input"
              type="url"
              name="images"
              id={imageId}
              placeholder="https://example.com/photo.jpg"
              pattern={IMAGE_URL_PATTERN}
              title="Enter an http:// or https:// URL"
              required
              defaultValue={images[index]}
            />
          </label>
        ))}
      </fieldset>
      <fieldset className="type-fieldset">
        <div className="form__input-wrapper">
          <label htmlFor="type" className="type-fieldset__label">
            Type
          </label>
          <Select
            className="type-fieldset__select"
            classNamePrefix="react-select"
            name="type"
            inputId="type"
            defaultValue={{ value: type, label: capitalize(type) }}
            options={TYPES.map((typeItem) => ({
              value: typeItem,
              label: capitalize(typeItem),
            }))}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="price" className="type-fieldset__label">
            Price
          </label>
          <input
            className="form__input type-fieldset__number-input"
            type="number"
            placeholder="100"
            name="price"
            id="price"
            required
            min={100}
            max={100000}
            step={1}
            defaultValue={price}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="bedrooms" className="type-fieldset__label">
            Bedrooms
          </label>
          <input
            className="form__input type-fieldset__number-input"
            type="number"
            placeholder="1"
            name="bedrooms"
            id="bedrooms"
            required
            min={1}
            max={8}
            step={1}
            defaultValue={bedrooms}
          />
        </div>
        <div className="form__input-wrapper">
          <label htmlFor="maxAdults" className="type-fieldset__label">
            Max adults
          </label>
          <input
            className="form__input type-fieldset__number-input"
            type="number"
            placeholder="1"
            name="maxAdults"
            id="maxAdults"
            required
            min={1}
            max={10}
            step={1}
            defaultValue={maxAdults}
          />
        </div>
      </fieldset>
      <fieldset className="goods-list">
        <legend className="goods-list__title">Amenities</legend>
        <ul className="goods-list__list">
          {GOODS.map((good, index) => (
            <li key={good} className="goods-list__item">
              <input
                type="checkbox"
                id={`good-${index}`}
                name="goods"
                value={good}
                checked={chosenGoods.includes(good)}
                onChange={(evt) => handleGoodChange(good, evt.target.checked)}
              />
              <label className="goods-list__label" htmlFor={`good-${index}`}>
                {good}
              </label>
            </li>
          ))}
        </ul>
        {chosenGoods.length === 0 && <p role="alert">Select at least one amenity.</p>}
      </fieldset>
      <div className="form__input-wrapper location-picker">
        <label htmlFor="cityName" className="location-picker__label">
          Location
        </label>
        <Select
          className="location-picker__select"
          classNamePrefix="react-select"
          name="cityName"
          inputId="cityName"
          defaultValue={{ value: city.name, label: city.name }}
          options={CITIES.map((cityItem) => ({
            value: cityItem,
            label: cityItem,
          }))}
          onChange={(evt) => {
            if (evt) {
              handleCityChange(evt.value);
            }
          }}
        />
      </div>
      <LocationPicker
        city={chosenCity}
        onChange={handleLocationChange}
        location={chosenLocation}
      />
      <button className="form__submit button" type="submit" disabled={chosenGoods.length === 0}>
        Save
      </button>
    </form>
  );
};

export default OfferForm;
