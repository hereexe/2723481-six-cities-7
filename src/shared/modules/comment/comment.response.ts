import {Expose, Type} from 'class-transformer';
import {toResponse} from '../../libs/http/response-object.js';
import {UserResponse} from '../user/user.response.js';
import {CommentDocument} from './comment.entity.js';

export class CommentResponse {
  @Expose() public id!: string;
  @Expose() public text!: string;
  @Expose() public postDate!: Date;
  @Expose() public rating!: number;
  @Expose() @Type(() => UserResponse) public author!: UserResponse;
}

export function toCommentResponse(comment: CommentDocument, author: UserResponse): CommentResponse {
  return toResponse(CommentResponse, {
    id: comment._id.toString(),
    text: comment.text,
    postDate: comment.postDate,
    rating: comment.rating,
    author,
  });
}
