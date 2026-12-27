import {Expose} from 'class-transformer';
import {IsEnum, IsString, Length, Matches} from 'class-validator';
import {User, UserType} from '../../../../types/user.type.js';
import {LoginUserDto} from './login-user.dto.js';

export class CreateUserDto extends LoginUserDto implements User {
  @Expose()
  @IsString()
  @Length(1, 15)
  @Matches(/\S/)
  public name!: string;

  @Expose()
  @IsEnum(UserType)
  public type!: UserType;
}
