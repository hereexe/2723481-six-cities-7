import {Expose} from 'class-transformer';
import {IsInt, IsString, Length, Max, Min} from 'class-validator';
import {CommentConstraint} from '../comment.constants.js';

export class CreateCommentBodyDto {
  @Expose()
  @IsString()
  @Length(CommentConstraint.Text.Min, CommentConstraint.Text.Max)
  public text!: string;

  @Expose()
  @IsInt()
  @Min(CommentConstraint.Rating.Min)
  @Max(CommentConstraint.Rating.Max)
  public rating!: number;
}
