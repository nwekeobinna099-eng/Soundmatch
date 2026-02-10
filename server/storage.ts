import {
  wallets,
  walletTransactions,
  cryptoAddresses,
  providers,
  services,
  orders,
  accountCategories,
  accounts,
  accountOrders,
  users,
  type Wallet,
  type InsertWallet,
  type WalletTransaction,
  type InsertWalletTransaction,
  type CryptoAddress,
  type InsertCryptoAddress,
  type Provider,
  type InsertProvider,
  type Service,
  type InsertService,
  type Order,
  type InsertOrder,
  type AccountCategory,
  type InsertAccountCategory,
  type Account,
  type InsertAccount,
  type AccountOrder,
  type InsertAccountOrder,
  type User,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, count } from "drizzle-orm";

export interface IStorage {
  // Wallet operations
  getWallet(userId: string): Promise<Wallet | undefined>;
  getOrCreateWallet(userId: string): Promise<Wallet>;
  updateWalletBalance(userId: string, amount: string, type: "add" | "subtract"): Promise<Wallet>;
  getWalletTransactions(userId: string): Promise<WalletTransaction[]>;
  createWalletTransaction(transaction: InsertWalletTransaction): Promise<WalletTransaction>;

  // Provider operations
  getProviders(): Promise<Provider[]>;
  getAllProviders(): Promise<Provider[]>;
  getProvider(id: string): Promise<Provider | undefined>;
  createProvider(provider: InsertProvider): Promise<Provider>;
  updateProvider(id: string, data: Partial<InsertProvider>): Promise<Provider | undefined>;
  deleteProvider(id: string): Promise<boolean>;

  // Service operations
  getServices(): Promise<Service[]>;
  getService(id: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;

  // SMM Order operations
  getOrders(userId: string): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string, remains?: number): Promise<Order | undefined>;

  // Account Category operations
  getAccountCategories(): Promise<AccountCategory[]>;
  getAccountCategory(id: string): Promise<AccountCategory | undefined>;
  createAccountCategory(category: InsertAccountCategory): Promise<AccountCategory>;

  // Account operations
  getAccounts(): Promise<Account[]>;
  getAvailableAccounts(): Promise<Account[]>;
  getAccount(id: string): Promise<Account | undefined>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccountStatus(id: string, status: string): Promise<Account | undefined>;

  // Account Order operations
  getAccountOrders(userId: string): Promise<AccountOrder[]>;
  getAccountOrder(id: string): Promise<AccountOrder | undefined>;
  createAccountOrder(order: InsertAccountOrder): Promise<AccountOrder>;
  updateAccountOrderStatus(id: string, status: string): Promise<AccountOrder | undefined>;

  // Admin operations
  getUser(userId: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  setUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined>;
  updateUserWalletBalance(userId: string, amount: string, type: "add" | "subtract"): Promise<Wallet>;
  getAllOrders(): Promise<Order[]>;
  getAllAccountOrders(): Promise<AccountOrder[]>;
  getAdminStats(): Promise<{
    totalUsers: number;
    totalOrders: number;
    totalAccountOrders: number;
    totalRevenue: string;
    totalDeposits: string;
  }>;
  updateService(id: string, updates: Partial<Service>): Promise<Service | undefined>;
  deleteService(id: string): Promise<boolean>;
  updateAccount(id: string, updates: Partial<Account>): Promise<Account | undefined>;
  deleteAccount(id: string): Promise<boolean>;

  // Deposit management
  getAllDeposits(): Promise<(WalletTransaction & { user?: User })[]>;
  getPendingDeposits(): Promise<(WalletTransaction & { user?: User })[]>;
  updateDepositStatus(id: string, status: string, description?: string): Promise<WalletTransaction | undefined>;
  getWalletByWalletId(walletId: string): Promise<Wallet | undefined>;

  // Crypto address management
  getCryptoAddresses(): Promise<CryptoAddress[]>;
  getActiveCryptoAddresses(): Promise<CryptoAddress[]>;
  getCryptoAddress(id: string): Promise<CryptoAddress | undefined>;
  createCryptoAddress(address: InsertCryptoAddress): Promise<CryptoAddress>;
  updateCryptoAddress(id: string, data: Partial<InsertCryptoAddress>): Promise<CryptoAddress | undefined>;
  deleteCryptoAddress(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // Wallet operations
  async getWallet(userId: string): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.userId, userId));
    return wallet;
  }

  async getOrCreateWallet(userId: string): Promise<Wallet> {
    const existingWallet = await this.getWallet(userId);
    if (existingWallet) {
      return existingWallet;
    }

    const [newWallet] = await db
      .insert(wallets)
      .values({ userId, balance: "0.00", totalSpent: "0.00", totalDeposited: "0.00" })
      .returning();
    return newWallet;
  }

  async updateWalletBalance(userId: string, amount: string, type: "add" | "subtract"): Promise<Wallet> {
    const wallet = await this.getOrCreateWallet(userId);
    const currentBalance = parseFloat(wallet.balance);
    const changeAmount = parseFloat(amount);

    let newBalance: number;
    let newTotalSpent = parseFloat(wallet.totalSpent);
    let newTotalDeposited = parseFloat(wallet.totalDeposited);

    if (type === "add") {
      newBalance = currentBalance + changeAmount;
      newTotalDeposited = newTotalDeposited + changeAmount;
    } else {
      newBalance = currentBalance - changeAmount;
      newTotalSpent = newTotalSpent + changeAmount;
    }

    const [updated] = await db
      .update(wallets)
      .set({
        balance: newBalance.toFixed(2),
        totalSpent: newTotalSpent.toFixed(2),
        totalDeposited: newTotalDeposited.toFixed(2),
        updatedAt: new Date(),
      })
      .where(eq(wallets.id, wallet.id))
      .returning();

    return updated;
  }

  async getWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    const wallet = await this.getWallet(userId);
    if (!wallet) return [];

    return db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.walletId, wallet.id))
      .orderBy(desc(walletTransactions.createdAt));
  }

  async createWalletTransaction(transaction: InsertWalletTransaction): Promise<WalletTransaction> {
    const [created] = await db.insert(walletTransactions).values(transaction).returning();
    return created;
  }

  // Provider operations
  async getProviders(): Promise<Provider[]> {
    return db.select().from(providers).where(eq(providers.isActive, true));
  }

  async getAllProviders(): Promise<Provider[]> {
    return db.select().from(providers);
  }

  async getProvider(id: string): Promise<Provider | undefined> {
    const [provider] = await db.select().from(providers).where(eq(providers.id, id));
    return provider;
  }

  async createProvider(provider: InsertProvider): Promise<Provider> {
    const [created] = await db.insert(providers).values(provider).returning();
    return created;
  }

  async updateProvider(id: string, data: Partial<InsertProvider>): Promise<Provider | undefined> {
    const [updated] = await db.update(providers).set(data).where(eq(providers.id, id)).returning();
    return updated;
  }

  async deleteProvider(id: string): Promise<boolean> {
    const result = await db.delete(providers).where(eq(providers.id, id));
    return (result.rowCount ?? 0) > 0;
  }

  // Service operations
  async getServices(): Promise<Service[]> {
    return db.select().from(services).where(eq(services.isActive, true));
  }

  async getService(id: string): Promise<Service | undefined> {
    const [service] = await db.select().from(services).where(eq(services.id, id));
    return service;
  }

  async createService(service: InsertService): Promise<Service> {
    const [created] = await db.insert(services).values(service).returning();
    return created;
  }

  // SMM Order operations
  async getOrders(userId: string): Promise<Order[]> {
    return db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [created] = await db.insert(orders).values(order).returning();
    return created;
  }

  async updateOrderStatus(id: string, status: string, remains?: number): Promise<Order | undefined> {
    const updates: Partial<Order> = { status: status as any, updatedAt: new Date() };
    if (remains !== undefined) {
      updates.remains = remains;
    }

    const [updated] = await db
      .update(orders)
      .set(updates)
      .where(eq(orders.id, id))
      .returning();
    return updated;
  }

  // Account Category operations
  async getAccountCategories(): Promise<AccountCategory[]> {
    return db.select().from(accountCategories).where(eq(accountCategories.isActive, true));
  }

  async getAccountCategory(id: string): Promise<AccountCategory | undefined> {
    const [category] = await db.select().from(accountCategories).where(eq(accountCategories.id, id));
    return category;
  }

  async createAccountCategory(category: InsertAccountCategory): Promise<AccountCategory> {
    const [created] = await db.insert(accountCategories).values(category).returning();
    return created;
  }

  // Account operations
  async getAccounts(): Promise<Account[]> {
    return db.select().from(accounts);
  }

  async getAvailableAccounts(): Promise<Account[]> {
    return db.select().from(accounts).where(eq(accounts.status, "available"));
  }

  async getAccount(id: string): Promise<Account | undefined> {
    const [account] = await db.select().from(accounts).where(eq(accounts.id, id));
    return account;
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const [created] = await db.insert(accounts).values(account).returning();
    return created;
  }

  async updateAccountStatus(id: string, status: string): Promise<Account | undefined> {
    const [updated] = await db
      .update(accounts)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return updated;
  }

  // Account Order operations
  async getAccountOrders(userId: string): Promise<AccountOrder[]> {
    return db
      .select()
      .from(accountOrders)
      .where(eq(accountOrders.userId, userId))
      .orderBy(desc(accountOrders.createdAt));
  }

  async getAccountOrder(id: string): Promise<AccountOrder | undefined> {
    const [order] = await db.select().from(accountOrders).where(eq(accountOrders.id, id));
    return order;
  }

  async createAccountOrder(order: InsertAccountOrder): Promise<AccountOrder> {
    const [created] = await db.insert(accountOrders).values(order).returning();
    return created;
  }

  async updateAccountOrderStatus(id: string, status: string): Promise<AccountOrder | undefined> {
    const [updated] = await db
      .update(accountOrders)
      .set({ status: status as any })
      .where(eq(accountOrders.id, id))
      .returning();
    return updated;
  }

  // Admin operations
  async getUser(userId: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async setUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined> {
    const [updated] = await db
      .update(users)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async updateUserWalletBalance(userId: string, amount: string, type: "add" | "subtract"): Promise<Wallet> {
    return this.updateWalletBalance(userId, amount, type);
  }

  async getAllOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getAllAccountOrders(): Promise<AccountOrder[]> {
    return db.select().from(accountOrders).orderBy(desc(accountOrders.createdAt));
  }

  async getAdminStats(): Promise<{
    totalUsers: number;
    totalOrders: number;
    totalAccountOrders: number;
    totalRevenue: string;
    totalDeposits: string;
  }> {
    const [userCount] = await db.select({ count: count() }).from(users);
    const [orderCount] = await db.select({ count: count() }).from(orders);
    const [accountOrderCount] = await db.select({ count: count() }).from(accountOrders);

    const allWallets = await db.select().from(wallets);
    const totalRevenue = allWallets.reduce((sum: number, w: Wallet) => sum + parseFloat(w.totalSpent), 0);
    const totalDeposits = allWallets.reduce((sum: number, w: Wallet) => sum + parseFloat(w.totalDeposited), 0);

    return {
      totalUsers: userCount.count,
      totalOrders: orderCount.count,
      totalAccountOrders: accountOrderCount.count,
      totalRevenue: totalRevenue.toFixed(2),
      totalDeposits: totalDeposits.toFixed(2),
    };
  }

  async updateService(id: string, updates: Partial<Service>): Promise<Service | undefined> {
    const [updated] = await db
      .update(services)
      .set(updates)
      .where(eq(services.id, id))
      .returning();
    return updated;
  }

  async deleteService(id: string): Promise<boolean> {
    const [deleted] = await db.delete(services).where(eq(services.id, id)).returning();
    return !!deleted;
  }

  async updateAccount(id: string, updates: Partial<Account>): Promise<Account | undefined> {
    const [updated] = await db
      .update(accounts)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return updated;
  }

  async deleteAccount(id: string): Promise<boolean> {
    const [deleted] = await db.delete(accounts).where(eq(accounts.id, id)).returning();
    return !!deleted;
  }

  // Deposit management
  async getAllDeposits(): Promise<(WalletTransaction & { user?: User })[]> {
    const deposits = await db
      .select()
      .from(walletTransactions)
      .where(eq(walletTransactions.type, "deposit"))
      .orderBy(desc(walletTransactions.createdAt));

    // Get wallet info and user info for each deposit
    const result = await Promise.all(
      deposits.map(async (deposit: WalletTransaction) => {
        const [wallet] = await db.select().from(wallets).where(eq(wallets.id, deposit.walletId));
        if (wallet) {
          const [user] = await db.select().from(users).where(eq(users.id, wallet.userId));
          return { ...deposit, user };
        }
        return deposit;
      })
    );
    return result;
  }

  async getPendingDeposits(): Promise<(WalletTransaction & { user?: User })[]> {
    const deposits = await db
      .select()
      .from(walletTransactions)
      .where(and(
        eq(walletTransactions.type, "deposit"),
        eq(walletTransactions.status, "pending")
      ))
      .orderBy(desc(walletTransactions.createdAt));

    const result = await Promise.all(
      deposits.map(async (deposit: WalletTransaction) => {
        const [wallet] = await db.select().from(wallets).where(eq(wallets.id, deposit.walletId));
        if (wallet) {
          const [user] = await db.select().from(users).where(eq(users.id, wallet.userId));
          return { ...deposit, user };
        }
        return deposit;
      })
    );
    return result;
  }

  async updateDepositStatus(id: string, status: string, description?: string): Promise<WalletTransaction | undefined> {
    const updateData: { status: string; description?: string } = { status };
    if (description) {
      updateData.description = description;
    }
    const [updated] = await db
      .update(walletTransactions)
      .set(updateData)
      .where(eq(walletTransactions.id, id))
      .returning();
    return updated;
  }

  async getWalletByWalletId(walletId: string): Promise<Wallet | undefined> {
    const [wallet] = await db.select().from(wallets).where(eq(wallets.id, walletId));
    return wallet;
  }

  // Crypto address management
  async getCryptoAddresses(): Promise<CryptoAddress[]> {
    return db.select().from(cryptoAddresses).orderBy(desc(cryptoAddresses.createdAt));
  }

  async getActiveCryptoAddresses(): Promise<CryptoAddress[]> {
    return db.select().from(cryptoAddresses).where(eq(cryptoAddresses.isActive, true));
  }

  async getCryptoAddress(id: string): Promise<CryptoAddress | undefined> {
    const [address] = await db.select().from(cryptoAddresses).where(eq(cryptoAddresses.id, id));
    return address;
  }

  async createCryptoAddress(address: InsertCryptoAddress): Promise<CryptoAddress> {
    const [created] = await db.insert(cryptoAddresses).values(address).returning();
    return created;
  }

  async updateCryptoAddress(id: string, data: Partial<InsertCryptoAddress>): Promise<CryptoAddress | undefined> {
    const [updated] = await db
      .update(cryptoAddresses)
      .set(data)
      .where(eq(cryptoAddresses.id, id))
      .returning();
    return updated;
  }

  async deleteCryptoAddress(id: string): Promise<boolean> {
    const [deleted] = await db.delete(cryptoAddresses).where(eq(cryptoAddresses.id, id)).returning();
    return !!deleted;
  }
}

import { MemStorage } from "./storage-mem";

export const storage = !process.env.DATABASE_URL ? new MemStorage() : new DatabaseStorage();
