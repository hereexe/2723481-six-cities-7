import {Expose, Type} from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDefined,
  IsEnum,
  IsIn,
  IsInt,
  IsISO8601,
  IsNumber,
  IsObject,
  IsRFC3339,
  IsString,
  IsUrl,
  Length,
  Max,
  Min,
  ValidateBy,
  ValidateNested,
} from 'class-validator';
import {City, CITY_NAMES, hasCityCoordinates} from '../../../../types/city.type.js';
import {Location} from '../../../../types/location.type.js';
import {Facility, HousingType} from '../../../../types/offer.type.js';
import {IMAGE_URL_OPTIONS, OfferConstraint} from '../offer.constants.js';
import {CreateOfferDto} from './create-offer.dto.js';

export type CreateOfferBody = Omit<CreateOfferDto, 'postDate' | 'author' | 'rating'> & {postDate: string};
export type UpdateOfferBody = Partial<CreateOfferBody>;

// При PATCH координаты и город заменяются целиком. Вложенные поля обязательны даже при skipUndefinedProperties.
export class LocationFields implements Location {
  @Expose()
  @IsDefined()
  @IsNumber()
  @Min(OfferConstraint.Latitude.Min)
  @Max(OfferConstraint.Latitude.Max)
  public latitude!: number;

  @Expose()
  @IsDefined()
  @IsNumber()
  @Min(OfferConstraint.Longitude.Min)
  @Max(OfferConstraint.Longitude.Max)
  public longitude!: number;
}

export class CityFields implements City {
  @Expose()
  @IsDefined()
  @IsIn(CITY_NAMES)
  public name!: string;

  @Expose()
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationFields)
  public location!: LocationFields;
}

export class OfferBodyDto implements CreateOfferBody {
  @Expose()
  @IsString()
  @Length(OfferConstraint.Title.Min, OfferConstraint.Title.Max)
  public title!: string;

  @Expose()
  @IsString()
  @Length(OfferConstraint.Description.Min, OfferConstraint.Description.Max)
  public description!: string;

  @Expose()
  @IsRFC3339()
  @IsISO8601({strict: true, strictSeparator: true})
  public postDate!: string;

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => CityFields)
  @ValidateBy({
    name: 'hasCityCoordinates',
    validator: {
      validate: hasCityCoordinates,
      defaultMessage: () => 'Координаты города не соответствуют его названию.',
    },
  })
  public city!: CityFields;

  @Expose()
  @IsUrl(IMAGE_URL_OPTIONS)
  public previewImage!: string;

  @Expose()
  @IsArray()
  @ArrayMinSize(OfferConstraint.Images)
  @ArrayMaxSize(OfferConstraint.Images)
  @IsUrl(IMAGE_URL_OPTIONS, {each: true})
  public images!: string[];

  @Expose()
  @IsBoolean()
  public isPremium!: boolean;

  @Expose()
  @IsEnum(HousingType)
  public type!: HousingType;

  @Expose()
  @IsInt()
  @Min(OfferConstraint.Rooms.Min)
  @Max(OfferConstraint.Rooms.Max)
  public rooms!: number;

  @Expose()
  @IsInt()
  @Min(OfferConstraint.Guests.Min)
  @Max(OfferConstraint.Guests.Max)
  public guests!: number;

  @Expose()
  @IsInt()
  @Min(OfferConstraint.Price.Min)
  @Max(OfferConstraint.Price.Max)
  public price!: number;

  @Expose()
  @IsArray()
  @ArrayMinSize(OfferConstraint.MinFacilities)
  @ArrayUnique()
  @IsEnum(Facility, {each: true})
  public facilities!: Facility[];

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationFields)
  public location!: LocationFields;
}
