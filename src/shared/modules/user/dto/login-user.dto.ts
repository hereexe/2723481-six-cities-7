import {Expose} from 'class-transformer';
import {IsEmail, IsString, Length} from 'class-validator';

export class LoginUserDto {
  @Expose()
  @IsEmail()
  public email!: string;

  @Expose()
  @IsString()
  @Length(6, 12)
  public password!: string;
}
