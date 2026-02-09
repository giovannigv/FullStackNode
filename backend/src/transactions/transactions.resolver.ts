import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { TransactionsResponse } from './dto/transactions-response';
import { GqlAuthGuard } from '../auth/guards/gql-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@Resolver(() => Transaction)
@UseGuards(GqlAuthGuard)
export class TransactionsResolver {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Mutation(() => Transaction)
  async deposit(
    @CurrentUser() user: User,
    @Args('amount', { type: () => Number }) amount: number,
  ) {
    return this.transactionsService.deposit(user.id, amount);
  }

  @Mutation(() => Transaction)
  async withdraw(
    @CurrentUser() user: User,
    @Args('amount', { type: () => Number }) amount: number,
  ) {
    return this.transactionsService.withdraw(user.id, amount);
  }

  @Query(() => TransactionsResponse, { name: 'transactions' })
  async findAll(
    @CurrentUser() user: User,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('limit', { type: () => Int, defaultValue: 10 }) limit: number,
    @Args('type', { type: () => TransactionType, nullable: true }) type?: TransactionType,
  ) {
    return this.transactionsService.findAll(user.id, page, limit, type);
  }
}
