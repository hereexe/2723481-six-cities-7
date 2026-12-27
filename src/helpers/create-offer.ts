import 'reflect-metadata';
import {plainToInstance, Type} from 'class-transformer';
import {IsBoolean, IsNumber, IsObject, IsOptional, IsUrl, Max, Min, ValidateNested, validateSync} from 'class-validator';
import {OfferBodyDto} from '../shared/modules/offer/dto/offer-body.dto.js';
import {IMAGE_URL_OPTIONS, OfferConstraint} from '../shared/modules/offer/offer.constants.js';
import {CreateUserDto} from '../shared/modules/user/dto/create-user.dto.js';
import {Offer} from '../types/offer.type.js';

const LIST_SEPARATOR = ';';
const EXPECTED_FIELD_COUNT = 23;

class ImportAuthorDto extends CreateUserDto {
  @IsOptional()
  @IsUrl(IMAGE_URL_OPTIONS)
  public avatarPath?: string;
}

class ImportOfferDto extends OfferBodyDto {
  @IsNumber({maxDecimalPlaces: 1})
  @Min(OfferConstraint.Rating.Min)
  @Max(OfferConstraint.Rating.Max)
  public rating!: number;

  @IsBoolean()
  public isFavorite!: boolean;

  @IsObject()
  @ValidateNested()
  @Type(() => ImportAuthorDto)
  public author!: ImportAuthorDto;
}

function parseFlag(value: string): boolean {
  if (value !== 'true' && value !== 'false') {
    throw new Error('Ожидалось логическое значение true или false.');
  }
  return value === 'true';
}

function parseNumber(value: string): number {
  return /^-?\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
}

export function createOffer(line: string): Offer {
  const fields = line.split('\t');

  if (fields.length !== EXPECTED_FIELD_COUNT) {
    throw new Error(`Ожидалось полей: ${EXPECTED_FIELD_COUNT}, получено: ${fields.length}`);
  }

  const [
    title,
    description,
    postDate,
    cityName,
    cityLatitude,
    cityLongitude,
    previewImage,
    images,
    isPremium,
    isFavorite,
    rating,
    housingType,
    rooms,
    guests,
    price,
    facilities,
    authorName,
    authorEmail,
    authorAvatar,
    authorPassword,
    authorType,
    latitude,
    longitude
  ] = fields;

  const offer = plainToInstance(ImportOfferDto, {
    title,
    description,
    postDate,
    city: {
      name: cityName,
      location: {
        latitude: parseNumber(cityLatitude),
        longitude: parseNumber(cityLongitude)
      }
    },
    previewImage,
    images: images.split(LIST_SEPARATOR),
    isPremium: parseFlag(isPremium),
    isFavorite: parseFlag(isFavorite),
    rating: parseNumber(rating),
    type: housingType,
    rooms: parseNumber(rooms),
    guests: parseNumber(guests),
    price: parseNumber(price),
    facilities: facilities.split(LIST_SEPARATOR),
    author: {
      name: authorName,
      email: authorEmail,
      avatarPath: authorAvatar || undefined,
      password: authorPassword,
      type: authorType
    },
    location: {
      latitude: parseNumber(latitude),
      longitude: parseNumber(longitude)
    }
  });
  const errors = validateSync(offer);
  if (errors.length > 0) {
    throw new Error(`Некорректные поля TSV: ${errors.map((error) => error.property).join(', ')}.`);
  }
  return {...offer, postDate: new Date(offer.postDate), commentsCount: 0};
}
