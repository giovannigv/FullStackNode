import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TransactionService } from '../../services/transaction.service';
import { Transaction, TransactionType, TransactionsResponse } from '../../../models/transaction.model';

@Component({
  selector: 'app-transaction-list',
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatPaginatorModule,
    MatSelectModule,
    MatFormFieldModule,
    MatChipsModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './transaction-list.component.html',
  styleUrls: ['./transaction-list.component.scss']
})
export class TransactionListComponent implements OnInit {
  displayedColumns: string[] = ['type', 'amount', 'balanceAfter', 'createdAt'];
  transactions: Transaction[] = [];
  loading = false;
  
  // Pagination
  totalTransactions = 0;
  pageSize = 10;
  currentPage = 1;
  
  // Filter
  selectedType: TransactionType | 'ALL' = 'ALL';

  constructor(private transactionService: TransactionService) {}

  ngOnInit(): void {
    this.loadTransactions();
  }

  loadTransactions(): void {
    this.loading = true;
    const type = this.selectedType === 'ALL' ? undefined : this.selectedType;
    
    this.transactionService.getTransactions(this.currentPage, this.pageSize, type).subscribe({
      next: (response: TransactionsResponse) => {
        this.transactions = response.transactions;
        this.totalTransactions = response.total;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.loadTransactions();
  }

  onFilterChange(): void {
    this.currentPage = 1;
    this.loadTransactions();
  }

  getTypeColor(type: TransactionType): string {
    return type === TransactionType.DEPOSIT ? 'accent' : 'warn';
  }
}
