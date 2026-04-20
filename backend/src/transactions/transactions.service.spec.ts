import { Test, TestingModule } from '@nestjs/testing';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { User } from '../users/entities/user.entity';

describe('TransactionsService', () => {
  let service: TransactionsService;

  const mockUser = { id: 'user-1', email: 'test@example.com', balance: 100 };
  const mockTransaction = {
    type: TransactionType.DEPOSIT,
    amount: 50,
    balanceAfter: 150,
    userId: 'user-1',
  };

  // Session mock — used across all transactional operations
  const mockSession = {
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    abortTransaction: jest.fn(),
    endSession: jest.fn(),
  };

  const mockConnection = {
    startSession: jest.fn().mockResolvedValue(mockSession),
  };

  const mockUserModel = {
    findByIdAndUpdate: jest.fn(),
    findOneAndUpdate: jest.fn(),
    exists: jest.fn(),
  };

  const mockTransactionModel = {
    create: jest.fn(),
    find: jest.fn(),
    countDocuments: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        { provide: getModelToken(Transaction.name), useValue: mockTransactionModel },
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: getConnectionToken(), useValue: mockConnection },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
  });

  afterEach(() => jest.clearAllMocks());

  describe('deposit', () => {
    it('should atomically increment balance and create a transaction record', async () => {
      const updatedUser = { ...mockUser, balance: 150 };
      mockUserModel.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedUser),
      });
      mockTransactionModel.create.mockResolvedValue([mockTransaction]);

      const result = await service.deposit('user-1', 50);

      expect(mockSession.startTransaction).toHaveBeenCalled();
      expect(mockUserModel.findByIdAndUpdate).toHaveBeenCalledWith(
        'user-1',
        { $inc: { balance: 50 } },
        { new: true, session: mockSession },
      );
      expect(mockTransactionModel.create).toHaveBeenCalledWith(
        [{ type: TransactionType.DEPOSIT, amount: 50, balanceAfter: 150, userId: 'user-1' }],
        { session: mockSession },
      );
      expect(mockSession.commitTransaction).toHaveBeenCalled();
      expect(result).toEqual(mockTransaction);
    });

    it('should throw BadRequestException for zero or negative amount', async () => {
      await expect(service.deposit('user-1', 0)).rejects.toThrow(BadRequestException);
      await expect(service.deposit('user-1', -50)).rejects.toThrow(BadRequestException);
      expect(mockConnection.startSession).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException and abort session when user does not exist', async () => {
      mockUserModel.findByIdAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });

      await expect(service.deposit('ghost-id', 50)).rejects.toThrow(NotFoundException);
      expect(mockSession.abortTransaction).toHaveBeenCalled();
      expect(mockSession.endSession).toHaveBeenCalled();
    });
  });

  describe('withdraw', () => {
    it('should atomically decrement balance only when sufficient funds exist', async () => {
      const updatedUser = { ...mockUser, balance: 50 };
      mockUserModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(updatedUser),
      });
      mockTransactionModel.create.mockResolvedValue([
        { ...mockTransaction, type: TransactionType.WITHDRAWAL, balanceAfter: 50 },
      ]);

      await service.withdraw('user-1', 50);

      expect(mockUserModel.findOneAndUpdate).toHaveBeenCalledWith(
        { _id: 'user-1', balance: { $gte: 50 } },
        { $inc: { balance: -50 } },
        { new: true, session: mockSession },
      );
      expect(mockSession.commitTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException when balance is insufficient', async () => {
      mockUserModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockUserModel.exists.mockReturnValue({
        session: jest.fn().mockResolvedValue({ _id: 'user-1' }),
      });

      await expect(service.withdraw('user-1', 999)).rejects.toThrow(BadRequestException);
      expect(mockSession.abortTransaction).toHaveBeenCalled();
    });

    it('should throw NotFoundException when user does not exist', async () => {
      mockUserModel.findOneAndUpdate.mockReturnValue({
        exec: jest.fn().mockResolvedValue(null),
      });
      mockUserModel.exists.mockReturnValue({
        session: jest.fn().mockResolvedValue(null),
      });

      await expect(service.withdraw('ghost-id', 50)).rejects.toThrow(NotFoundException);
      expect(mockSession.abortTransaction).toHaveBeenCalled();
    });

    it('should throw BadRequestException for zero or negative amount', async () => {
      await expect(service.withdraw('user-1', 0)).rejects.toThrow(BadRequestException);
      await expect(service.withdraw('user-1', -50)).rejects.toThrow(BadRequestException);
      expect(mockConnection.startSession).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated transactions filtered by userId', async () => {
      mockTransactionModel.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([mockTransaction]),
      });
      mockTransactionModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(1),
      });

      const result = await service.findAll('user-1', { page: 1, limit: 10 });

      expect(result).toEqual({
        transactions: [mockTransaction],
        total: 1,
        page: 1,
        totalPages: 1,
      });
    });

    it('should apply type filter when provided', async () => {
      mockTransactionModel.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue([]),
      });
      mockTransactionModel.countDocuments.mockReturnValue({
        exec: jest.fn().mockResolvedValue(0),
      });

      await service.findAll('user-1', { page: 1, limit: 10 }, TransactionType.DEPOSIT);

      expect(mockTransactionModel.find).toHaveBeenCalledWith({
        userId: 'user-1',
        type: TransactionType.DEPOSIT,
      });
    });
  });
});
