import { Test, TestingModule } from '@nestjs/testing';
import { TransactionsService } from './transactions.service';
import { UsersService } from '../users/users.service';
import { getModelToken } from '@nestjs/mongoose';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { BadRequestException } from '@nestjs/common';

describe('TransactionsService', () => {
  let service: TransactionsService;
  let usersService: UsersService;

  const mockUser = {
    id: '1',
    email: 'test@example.com',
    balance: 100,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockTransaction = {
    id: '1',
    type: TransactionType.DEPOSIT,
    amount: 50,
    balanceAfter: 150,
    userId: '1',
    createdAt: new Date(),
    updatedAt: new Date(),
    save: jest.fn().mockResolvedValue(this),
  };

  const mockTransactionModel = {
    new: jest.fn().mockResolvedValue(mockTransaction),
    constructor: jest.fn().mockResolvedValue(mockTransaction),
    find: jest.fn(),
    findOne: jest.fn(),
    countDocuments: jest.fn(),
    save: jest.fn(),
  };

  const mockUsersService = {
    findOne: jest.fn(),
    updateBalance: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TransactionsService,
        {
          provide: getModelToken(Transaction.name),
          useValue: mockTransactionModel,
        },
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    service = module.get<TransactionsService>(TransactionsService);
    usersService = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('deposit', () => {
    it('should successfully deposit money', async () => {
      mockUsersService.findOne.mockResolvedValue(mockUser);
      mockUsersService.updateBalance.mockResolvedValue({
        ...mockUser,
        balance: 150,
      });

      const result = await service.deposit('1', 50);

      expect(mockUsersService.findOne).toHaveBeenCalledWith('1');
      expect(mockUsersService.updateBalance).toHaveBeenCalledWith('1', 150);
    });

    it('should throw BadRequestException if amount is zero or negative', async () => {
      await expect(service.deposit('1', 0)).rejects.toThrow(BadRequestException);
      await expect(service.deposit('1', -10)).rejects.toThrow(BadRequestException);
    });
  });

  describe('withdraw', () => {
    it('should successfully withdraw money', async () => {
      mockUsersService.findOne.mockResolvedValue(mockUser);
      mockUsersService.updateBalance.mockResolvedValue({
        ...mockUser,
        balance: 50,
      });

      await service.withdraw('1', 50);

      expect(mockUsersService.findOne).toHaveBeenCalledWith('1');
      expect(mockUsersService.updateBalance).toHaveBeenCalledWith('1', 50);
    });

    it('should throw BadRequestException if insufficient balance', async () => {
      mockUsersService.findOne.mockResolvedValue(mockUser);

      await expect(service.withdraw('1', 200)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if amount is zero or negative', async () => {
      await expect(service.withdraw('1', 0)).rejects.toThrow(BadRequestException);
      await expect(service.withdraw('1', -10)).rejects.toThrow(BadRequestException);
    });
  });
});
