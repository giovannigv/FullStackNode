import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TransactionService } from '../../services/transaction.service';

@Component({
  selector: 'app-transaction-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './transaction-form.component.html',
  styleUrls: ['./transaction-form.component.scss']
})
export class TransactionFormComponent {
  @Output() transactionComplete = new EventEmitter<void>();

  transactionForm: FormGroup;
  loading = false;

  constructor(
    private fb: FormBuilder,
    private transactionService: TransactionService,
    private snackBar: MatSnackBar
  ) {
    this.transactionForm = this.fb.group({
      type: ['DEPOSIT', Validators.required],
      amount: ['', [Validators.required, Validators.min(0.01)]]
    });
  }

  onSubmit(): void {
    if (this.transactionForm.valid) {
      this.loading = true;
      const { type, amount } = this.transactionForm.value;
      const amountValue = parseFloat(amount);

      const transaction$ = type === 'DEPOSIT'
        ? this.transactionService.deposit(amountValue)
        : this.transactionService.withdraw(amountValue);

      transaction$.subscribe({
        next: () => {
          this.loading = false;
          const message = type === 'DEPOSIT' 
            ? 'Deposit successful!' 
            : 'Withdrawal successful!';
          this.snackBar.open(message, 'Close', { duration: 3000 });
          this.transactionForm.reset({ type: 'DEPOSIT', amount: '' });
          this.transactionComplete.emit();
        },
        error: (error) => {
          this.loading = false;
          const message = error.message || 'Transaction failed. Please try again.';
          this.snackBar.open(message, 'Close', { duration: 5000 });
        }
      });
    }
  }

  get amount() {
    return this.transactionForm.get('amount');
  }
}
