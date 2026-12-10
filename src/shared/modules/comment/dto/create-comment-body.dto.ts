import {Expose} from 'class-transformer';
import {IsInt, IsString, Length, Max, Min} from 'class-validator';

export class CreateCommentBodyDto {
  @Expose()
  @IsString()
  @Length(5, 1024)
  public text!: string;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(5)
  public rating!: number;
}
