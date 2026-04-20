import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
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
  id!: string;

  @Field(() => TransactionType)
  @Prop({ required: true, enum: Object.values(TransactionType) })
  type!: TransactionType;

  @Field(() => Float)
  @Prop({ required: true, min: 0.01 })
  amount!: number;

  @Field(() => Float)
  @Prop({ required: true, min: 0 })
  balanceAfter!: number;

  // Stored as ObjectId in MongoDB — Types.ObjectId is the correct type here
  @Field(() => ID)
  @Prop({ type: Types.ObjectId, ref: User.name, required: true, index: true })
  userId!: Types.ObjectId;

  // Virtual field: populated on demand, never stored in the collection
  @Field(() => User, { nullable: true })
  user?: User;

  @Field()
  createdAt!: Date;

  @Field()
  updatedAt!: Date;
}

export type TransactionDocument = HydratedDocument<Transaction>;
export const TransactionSchema = SchemaFactory.createForClass(Transaction);
