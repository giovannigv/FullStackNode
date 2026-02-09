import { Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Transaction, TransactionsResponse, TransactionType } from '../../models/transaction.model';
import { DEPOSIT_MUTATION, WITHDRAW_MUTATION, GET_TRANSACTIONS_QUERY } from '../../graphql/transaction.operations';

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  constructor(private apollo: Apollo) {}

  deposit(amount: number): Observable<Transaction> {
    return this.apollo.mutate<{ deposit: Transaction }>({
      mutation: DEPOSIT_MUTATION,
      variables: { amount },
      refetchQueries: ['GetMe', 'GetTransactions']
    }).pipe(
      map(result => result.data!.deposit)
    );
  }

  withdraw(amount: number): Observable<Transaction> {
    return this.apollo.mutate<{ withdraw: Transaction }>({
      mutation: WITHDRAW_MUTATION,
      variables: { amount },
      refetchQueries: ['GetMe', 'GetTransactions']
    }).pipe(
      map(result => result.data!.withdraw)
    );
  }

  getTransactions(page: number = 1, limit: number = 10, type?: TransactionType): Observable<TransactionsResponse> {
    return this.apollo.query<{ transactions: TransactionsResponse }>({
      query: GET_TRANSACTIONS_QUERY,
      variables: { page, limit, type },
      fetchPolicy: 'network-only'
    }).pipe(
      map(result => result.data.transactions)
    );
  }
}
