import {Expose, Type} from 'class-transformer';
import {createResponse} from '../../libs/http/response-object.js';
import {UserResponse} from '../user/user.response.js';
import {CommentFields} from './comment-service.interface.js';

export class CommentResponse {
  @Expose() public id!: string;
  @Expose() public text!: string;
  @Expose() public postDate!: Date;
  @Expose() public rating!: number;
  @Expose() @Type(() => UserResponse) public author!: UserResponse;
}

export function createCommentResponse(comment: CommentFields, author: UserResponse): CommentResponse {
  return createResponse(CommentResponse, {
    id: comment._id.toString(),
    text: comment.text,
    postDate: comment.postDate,
    rating: comment.rating,
    author,
  });
}
