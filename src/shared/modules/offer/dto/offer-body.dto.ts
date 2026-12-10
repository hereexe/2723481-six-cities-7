import {Expose, Type} from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDate,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import {City} from '../../../../types/city.type.js';
import {Location} from '../../../../types/location.type.js';
import {Facility, HousingType} from '../../../../types/offer.type.js';
import {CreateOfferDto} from './create-offer.dto.js';

const CITIES = ['Paris', 'Cologne', 'Brussels', 'Amsterdam', 'Hamburg', 'Dusseldorf'] as const;
const URL_OPTIONS = Object.fromEntries([['require_tld', false]]);

export class LocationFields implements Location {
  @Expose()
  @IsNumber()
  @Min(-90)
  @Max(90)
  public latitude!: number;

  @Expose()
  @IsNumber()
  @Min(-180)
  @Max(180)
  public longitude!: number;
}

export class CityFields implements City {
  @Expose()
  @IsIn(CITIES)
  public name!: string;

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationFields)
  public location!: LocationFields;
}

export class OfferBodyDto implements Omit<CreateOfferDto, 'author'> {
  @Expose()
  @IsString()
  @Length(10, 100)
  public title!: string;

  @Expose()
  @IsString()
  @Length(20, 1024)
  public description!: string;

  @Expose()
  @Type(() => Date)
  @IsDate()
  public postDate!: Date;

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => CityFields)
  public city!: CityFields;

  @Expose()
  @IsUrl(URL_OPTIONS)
  public previewImage!: string;

  @Expose()
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUrl(URL_OPTIONS, {each: true})
  public images!: string[];

  @Expose()
  @IsBoolean()
  public isPremium!: boolean;

  @Expose()
  @IsEnum(HousingType)
  public type!: HousingType;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(8)
  public rooms!: number;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(10)
  public guests!: number;

  @Expose()
  @IsInt()
  @Min(100)
  @Max(100000)
  public price!: number;

  @Expose()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(Facility, {each: true})
  public facilities!: Facility[];

  @Expose()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationFields)
  public location!: LocationFields;
}

export class UpdateOfferBodyDto implements Partial<Omit<CreateOfferDto, 'author'>> {
  @Expose()
  @IsOptional()
  @IsString()
  @Length(10, 100)
  public title?: string;

  @Expose()
  @IsOptional()
  @IsString()
  @Length(20, 1024)
  public description?: string;

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  public postDate?: Date;

  @Expose()
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => CityFields)
  public city?: CityFields;

  @Expose()
  @IsOptional()
  @IsUrl(URL_OPTIONS)
  public previewImage?: string;

  @Expose()
  @IsOptional()
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @IsUrl(URL_OPTIONS, {each: true})
  public images?: string[];

  @Expose()
  @IsOptional()
  @IsBoolean()
  public isPremium?: boolean;

  @Expose()
  @IsOptional()
  @IsEnum(HousingType)
  public type?: HousingType;

  @Expose()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(8)
  public rooms?: number;

  @Expose()
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10)
  public guests?: number;

  @Expose()
  @IsOptional()
  @IsInt()
  @Min(100)
  @Max(100000)
  public price?: number;

  @Expose()
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsEnum(Facility, {each: true})
  public facilities?: Facility[];

  @Expose()
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationFields)
  public location?: LocationFields;
}

export type CreateOfferBody = Omit<OfferBodyDto, 'postDate'> & {postDate: string};
export type UpdateOfferBody = Partial<CreateOfferBody>;
