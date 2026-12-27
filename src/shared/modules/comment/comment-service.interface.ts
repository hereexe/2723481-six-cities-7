import {UserDocument} from '../user/user.entity.js';
import {CommentDocument} from './comment.entity.js';
import {CreateCommentDto} from './dto/create-comment.dto.js';

export type CommentFields = Pick<CommentDocument, '_id' | 'text' | 'rating' | 'postDate'>;
export type CommentWithAuthor = CommentFields & {author: UserDocument | null};

export interface CommentService {
  create(dto: CreateCommentDto): Promise<CommentDocument>;
  findByOfferId(offerId: string): Promise<CommentWithAuthor[]>;
}
