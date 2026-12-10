import {Expose} from 'class-transformer';
import {IsEmail, IsEnum, IsString, Length} from 'class-validator';
import {User, UserType} from '../../../../types/user.type.js';

export class CreateUserDto implements User {
  @Expose()
  @IsString()
  @Length(1, 15)
  public name!: string;

  @Expose()
  @IsEmail()
  public email!: string;

  @Expose()
  @IsString()
  @Length(6, 12)
  public password!: string;

  @Expose()
  @IsEnum(UserType)
  public type!: UserType;
}
