import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { Transaction, TransactionDocument, TransactionType } from './entities/transaction.entity';
import { User, UserDocument } from '../users/entities/user.entity';
import { TransactionsResponse } from './dto/transactions-response';
import { PaginationInput } from './dto/pagination.input';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<TransactionDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectConnection() private connection: Connection,
  ) {}

  async deposit(userId: string, amount: number): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Deposit amount must be greater than 0');
    }

    const session = await this.connection.startSession();

    try {
      session.startTransaction();

      // $inc is atomic at the document level — eliminates the read-then-write race condition
      const updatedUser = await this.userModel
        .findByIdAndUpdate(
          userId,
          { $inc: { balance: amount } },
          { new: true, session },
        )
        .exec();

      if (!updatedUser) {
        throw new NotFoundException('User not found');
      }

      const [transaction] = await this.transactionModel.create(
        [{ type: TransactionType.DEPOSIT, amount, balanceAfter: updatedUser.balance, userId }],
        { session },
      );

      await session.commitTransaction();
      return transaction;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async withdraw(userId: string, amount: number): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Withdrawal amount must be greater than 0');
    }

    const session = await this.connection.startSession();

    try {
      session.startTransaction();

      // Conditional atomic update: only decrements if balance is still sufficient.
      // The $gte filter prevents overdrafts even under concurrent requests.
      const updatedUser = await this.userModel
        .findOneAndUpdate(
          { _id: userId, balance: { $gte: amount } },
          { $inc: { balance: -amount } },
          { new: true, session },
        )
        .exec();

      if (!updatedUser) {
        const exists = await this.userModel.exists({ _id: userId }).session(session);
        if (!exists) throw new NotFoundException('User not found');
        throw new BadRequestException('Insufficient balance');
      }

      const [transaction] = await this.transactionModel.create(
        [{ type: TransactionType.WITHDRAWAL, amount, balanceAfter: updatedUser.balance, userId }],
        { session },
      );

      await session.commitTransaction();
      return transaction;
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      await session.endSession();
    }
  }

  async findAll(
    userId: string,
    { page, limit }: PaginationInput,
    type?: TransactionType,
  ): Promise<TransactionsResponse> {
    const query: { userId: string; type?: TransactionType } = { userId };

    if (type) {
      query.type = type;
    }

    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      this.transactionModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.transactionModel.countDocuments(query).exec(),
    ]);

    return {
      transactions,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }
}
