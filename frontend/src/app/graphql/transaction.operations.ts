import { gql } from 'apollo-angular';

export const DEPOSIT_MUTATION = gql`
  mutation Deposit($amount: Float!) {
    deposit(amount: $amount) {
      id
      type
      amount
      balanceAfter
      createdAt
    }
  }
`;

export const WITHDRAW_MUTATION = gql`
  mutation Withdraw($amount: Float!) {
    withdraw(amount: $amount) {
      id
      type
      amount
      balanceAfter
      createdAt
    }
  }
`;

export const GET_TRANSACTIONS_QUERY = gql`
  query GetTransactions($page: Int!, $limit: Int!, $type: TransactionType) {
    transactions(page: $page, limit: $limit, type: $type) {
      transactions {
        id
        type
        amount
        balanceAfter
        createdAt
      }
      total
      page
      totalPages
    }
  }
`;
