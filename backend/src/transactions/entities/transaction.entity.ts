import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { ObjectType, Field, ID, Float, registerEnumType } from '@nestjs/graphql';
import { User } from '../../users/entities/user.entity';

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
}

registerEnumType(TransactionType, {
  name: 'TransactionType',
});

@ObjectType()
@Schema({ timestamps: true })
export class Transaction {
  @Field(() => ID)
  id: string;

  @Field(() => TransactionType)
  @Prop({ required: true, enum: TransactionType })
  type: TransactionType;

  @Field(() => Float)
  @Prop({ required: true, min: 0 })
  amount: number;

  @Field(() => Float)
  @Prop({ required: true })
  balanceAfter: number;

  @Field(() => ID)
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: string;

  @Field(() => User, { nullable: true })
  user?: User;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

export type TransactionDocument = Transaction & Document;
export const TransactionSchema = SchemaFactory.createForClass(Transaction);
