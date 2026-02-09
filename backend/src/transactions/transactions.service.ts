import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Transaction, TransactionDocument, TransactionType } from './entities/transaction.entity';
import { UsersService } from '../users/users.service';
import { TransactionsResponse } from './dto/transactions-response';

@Injectable()
export class TransactionsService {
  constructor(
    @InjectModel(Transaction.name) private transactionModel: Model<TransactionDocument>,
    private usersService: UsersService,
  ) {}

  async deposit(userId: string, amount: number): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Deposit amount must be greater than 0');
    }

    const user = await this.usersService.findOne(userId);
    const newBalance = user.balance + amount;

    const transaction = new this.transactionModel({
      type: TransactionType.DEPOSIT,
      amount,
      balanceAfter: newBalance,
      userId,
    });

    await transaction.save();

    await this.usersService.updateBalance(userId, newBalance);

    return transaction;
  }

  async withdraw(userId: string, amount: number): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('Withdrawal amount must be greater than 0');
    }

    const user = await this.usersService.findOne(userId);

    if (user.balance < amount) {
      throw new BadRequestException('Insufficient balance');
    }

    const newBalance = user.balance - amount;

    const transaction = new this.transactionModel({
      type: TransactionType.WITHDRAWAL,
      amount,
      balanceAfter: newBalance,
      userId,
    });

    await transaction.save();

    await this.usersService.updateBalance(userId, newBalance);

    return transaction;
  }

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10,
    type?: TransactionType,
  ): Promise<TransactionsResponse> {
    const query: any = { userId };
    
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
