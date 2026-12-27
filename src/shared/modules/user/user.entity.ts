import {HydratedDocument, model, Schema, Types} from 'mongoose';
import {User, UserType} from '../../../types/user.type.js';

export type UserEntity = User & {
  favoriteOffers: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
};
export type UserDocument = HydratedDocument<UserEntity>;

const userSchema = new Schema<UserEntity>({
  name: {type: String, required: true},
  email: {type: String, required: true, unique: true, lowercase: true},
  avatarPath: String,
  password: {type: String, required: true},
  type: {type: String, required: true, enum: Object.values(UserType)},
  favoriteOffers: [{type: Schema.Types.ObjectId, ref: 'Offer'}],
}, {collection: 'users', timestamps: true});

export const UserModel = model<UserEntity>('User', userSchema);
