import {HydratedDocument, model, Schema, Types} from 'mongoose';
import {Comment} from '../../../types/comment.type.js';
import {CommentConstraint} from './comment.constants.js';

export type CommentEntity = Omit<Comment, 'author'> & {
  author: Types.ObjectId;
  offer: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
export type CommentDocument = HydratedDocument<CommentEntity>;

const commentSchema = new Schema<CommentEntity>({
  text: {
    type: String, required: true, minLength: CommentConstraint.Text.Min, maxLength: CommentConstraint.Text.Max,
  },
  postDate: {type: Date, required: true, default: Date.now},
  rating: {
    type: Number,
    required: true,
    min: CommentConstraint.Rating.Min,
    max: CommentConstraint.Rating.Max,
    validate: Number.isInteger,
  },
  author: {type: Schema.Types.ObjectId, ref: 'User', required: true},
  offer: {type: Schema.Types.ObjectId, ref: 'Offer', index: true, required: true},
}, {collection: 'comments', timestamps: true});

export const CommentModel = model<CommentEntity>('Comment', commentSchema);
