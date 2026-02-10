import {
  users,
  type User,
  type InsertUser,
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
} from "@shared/schema";
import { IStorage } from "./storage";

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private wallets: Map<string, Wallet>;
  private walletTransactions: Map<string, WalletTransaction>;
  private providers: Map<string, Provider>;
  private services: Map<string, Service>;
  private orders: Map<string, Order>;
  private accountCategories: Map<string, AccountCategory>;
  private accounts: Map<string, Account>;
  private accountOrders: Map<string, AccountOrder>;
  private cryptoAddresses: Map<string, CryptoAddress>;

  // ID counters
  private currentId: number;

  constructor() {
    this.users = new Map();
    this.wallets = new Map();
    this.walletTransactions = new Map();
    this.providers = new Map();
    this.services = new Map();
    this.orders = new Map();
    this.accountCategories = new Map();
    this.accounts = new Map();
    this.accountOrders = new Map();
    this.cryptoAddresses = new Map();
    this.currentId = 1;

    // Seed initial admin user if needed? 
    // Usually auth flow handles user creation
  }

  private getId(): string {
    return (this.currentId++).toString();
  }

  // Wallet operations
  async getWallet(userId: string): Promise<Wallet | undefined> {
    return Array.from(this.wallets.values()).find(w => w.userId === userId);
  }

  async getOrCreateWallet(userId: string): Promise<Wallet> {
    let wallet = await this.getWallet(userId);
    if (!wallet) {
      const id = this.getId();
      wallet = {
        id,
        userId,
        balance: "0.00",
        totalSpent: "0.00",
        totalDeposited: "0.00",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      this.wallets.set(id, wallet);
    }
    return wallet;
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

    const updatedWallet = {
      ...wallet,
      balance: newBalance.toFixed(2),
      totalSpent: newTotalSpent.toFixed(2),
      totalDeposited: newTotalDeposited.toFixed(2),
      updatedAt: new Date(),
    };

    this.wallets.set(wallet.id, updatedWallet);
    return updatedWallet;
  }

  async getWalletTransactions(userId: string): Promise<WalletTransaction[]> {
    const wallet = await this.getWallet(userId);
    if (!wallet) return [];

    return Array.from(this.walletTransactions.values())
      .filter(t => t.walletId === wallet.id)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createWalletTransaction(transaction: InsertWalletTransaction): Promise<WalletTransaction> {
    const id = this.getId();
    const newTransaction: WalletTransaction = {
      ...transaction,
      id,
      description: transaction.description || null,
      referenceId: transaction.referenceId || null,
      status: transaction.status || "completed",
      createdAt: new Date(),
    };
    this.walletTransactions.set(id, newTransaction);
    return newTransaction;
  }

  // Provider operations
  async getProviders(): Promise<Provider[]> {
    return Array.from(this.providers.values()).filter(p => p.isActive);
  }

  async getAllProviders(): Promise<Provider[]> {
    return Array.from(this.providers.values());
  }

  async getProvider(id: string): Promise<Provider | undefined> {
    return this.providers.get(id);
  }

  async createProvider(provider: InsertProvider): Promise<Provider> {
    const id = this.getId();
    const newProvider: Provider = {
      ...provider,
      id,
      isActive: provider.isActive ?? true,
      createdAt: new Date(),
    };
    this.providers.set(id, newProvider);
    return newProvider;
  }

  async updateProvider(id: string, data: Partial<InsertProvider>): Promise<Provider | undefined> {
    const provider = this.providers.get(id);
    if (!provider) return undefined;
    const updated = { ...provider, ...data };
    this.providers.set(id, updated);
    return updated;
  }

  async deleteProvider(id: string): Promise<boolean> {
    return this.providers.delete(id);
  }

  // Service operations
  async getServices(): Promise<Service[]> {
    return Array.from(this.services.values()).filter(s => s.isActive);
  }

  async getService(id: string): Promise<Service | undefined> {
    return this.services.get(id);
  }

  async createService(service: InsertService): Promise<Service> {
    const id = this.getId();
    const newService: Service = {
      ...service,
      id,
      description: service.description || null,
      min: service.min ?? 100,
      max: service.max ?? 10000,
      refillSupported: service.refillSupported ?? false,
      isActive: service.isActive ?? true,
      createdAt: new Date(),
    };
    this.services.set(id, newService);
    return newService;
  }

  // SMM Order operations
  async getOrders(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const id = this.getId();
    const newOrder: Order = {
      ...order,
      id,
      providerOrderId: order.providerOrderId || null,
      status: order.status || "pending",
      startCount: null,
      remains: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  async updateOrderStatus(id: string, status: string, remains?: number): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;

    const updated = {
      ...order,
      status: status as any,
      updatedAt: new Date(),
      ...(remains !== undefined ? { remains } : {})
    };
    this.orders.set(id, updated);
    return updated;
  }

  // Account Category operations
  async getAccountCategories(): Promise<AccountCategory[]> {
    return Array.from(this.accountCategories.values()).filter(c => c.isActive);
  }

  async getAccountCategory(id: string): Promise<AccountCategory | undefined> {
    return this.accountCategories.get(id);
  }

  async createAccountCategory(category: InsertAccountCategory): Promise<AccountCategory> {
    const id = this.getId();
    const newCategory: AccountCategory = {
      ...category,
      id,
      description: category.description || null,
      iconUrl: category.iconUrl || null,
      isActive: category.isActive ?? true,
      createdAt: new Date(),
    };
    this.accountCategories.set(id, newCategory);
    return newCategory;
  }

  // Account operations
  async getAccounts(): Promise<Account[]> {
    return Array.from(this.accounts.values());
  }

  async getAvailableAccounts(): Promise<Account[]> {
    return Array.from(this.accounts.values()).filter(a => a.status === "available");
  }

  async getAccount(id: string): Promise<Account | undefined> {
    return this.accounts.get(id);
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const id = this.getId();
    const newAccount: Account = {
      ...account,
      id,
      email: account.email || null,
      emailPasswordEncrypted: account.emailPasswordEncrypted || null,
      country: account.country || null,
      followers: account.followers || 0,
      following: account.following || 0,
      posts: account.posts || 0,
      status: account.status || "available",
      warrantyHours: account.warrantyHours ?? 24,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.accounts.set(id, newAccount);
    return newAccount;
  }

  async updateAccountStatus(id: string, status: string): Promise<Account | undefined> {
    const account = this.accounts.get(id);
    if (!account) return undefined;

    const updated = {
      ...account,
      status: status as any,
      updatedAt: new Date(),
    };
    this.accounts.set(id, updated);
    return updated;
  }

  // Account Order operations
  async getAccountOrders(userId: string): Promise<AccountOrder[]> {
    return Array.from(this.accountOrders.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getAccountOrder(id: string): Promise<AccountOrder | undefined> {
    return this.accountOrders.get(id);
  }

  async createAccountOrder(order: InsertAccountOrder): Promise<AccountOrder> {
    const id = this.getId();
    const newOrder: AccountOrder = {
      ...order,
      id,
      status: order.status || "pending",
      credentialsRevealed: order.credentialsRevealed ?? false,
      warrantyExpiresAt: order.warrantyExpiresAt || null,
      createdAt: new Date(),
    };
    this.accountOrders.set(id, newOrder);
    return newOrder;
  }

  async updateAccountOrderStatus(id: string, status: string): Promise<AccountOrder | undefined> {
    const order = this.accountOrders.get(id);
    if (!order) return undefined;

    const updated = { ...order, status: status as any };
    this.accountOrders.set(id, updated);
    return updated;
  }

  // Admin operations
  async getUser(userId: string): Promise<User | undefined> {
    return this.users.get(userId);
  }

  // Auth helper - not in IStorage but needed for creating users during auth
  async createUser(user: InsertUser): Promise<User> {
    const id = (this.currentId++).toString();
    const newUser: User = {
      id,
      email: user.email || null,
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      profileImageUrl: user.profileImageUrl || null,
      passwordHash: null,
      isAdmin: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(id, newUser);
    return newUser;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === username); // Fallback to email as username
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async setUserAdmin(userId: string, isAdmin: boolean): Promise<User | undefined> {
    const user = this.users.get(userId);
    if (!user) return undefined;
    const updated = { ...user, isAdmin, updatedAt: new Date() };
    this.users.set(userId, updated);
    return updated;
  }

  async updateUserWalletBalance(userId: string, amount: string, type: "add" | "subtract"): Promise<Wallet> {
    return this.updateWalletBalance(userId, amount, type);
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getAllAccountOrders(): Promise<AccountOrder[]> {
    return Array.from(this.accountOrders.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getAdminStats(): Promise<{
    totalUsers: number;
    totalOrders: number;
    totalAccountOrders: number;
    totalRevenue: string;
    totalDeposits: string;
  }> {
    const totalUsers = this.users.size;
    const totalOrders = this.orders.size;
    const totalAccountOrders = this.accountOrders.size;

    const allWallets = Array.from(this.wallets.values());
    const totalRevenue = allWallets.reduce((sum, w) => sum + parseFloat(w.totalSpent), 0).toFixed(2);
    const totalDeposits = allWallets.reduce((sum, w) => sum + parseFloat(w.totalDeposited), 0).toFixed(2);

    return {
      totalUsers,
      totalOrders,
      totalAccountOrders,
      totalRevenue,
      totalDeposits
    };
  }

  async updateService(id: string, updates: Partial<Service>): Promise<Service | undefined> {
    const service = this.services.get(id);
    if (!service) return undefined;
    const updated = { ...service, ...updates };
    this.services.set(id, updated);
    return updated;
  }

  async deleteService(id: string): Promise<boolean> {
    return this.services.delete(id);
  }

  async updateAccount(id: string, updates: Partial<Account>): Promise<Account | undefined> {
    const account = this.accounts.get(id);
    if (!account) return undefined;
    const updated = { ...account, ...updates, updatedAt: new Date() };
    this.accounts.set(id, updated);
    return updated;
  }

  async deleteAccount(id: string): Promise<boolean> {
    return this.accounts.delete(id);
  }

  // Deposit management
  async getAllDeposits(): Promise<(WalletTransaction & { user?: User })[]> {
    const deposits = Array.from(this.walletTransactions.values())
      .filter(t => t.type === "deposit")
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));

    return deposits.map(d => {
      const wallet = this.wallets.get(d.walletId);
      const user = wallet ? this.users.get(wallet.userId) : undefined;
      return { ...d, user };
    });
  }

  async getPendingDeposits(): Promise<(WalletTransaction & { user?: User })[]> {
    const deposits = Array.from(this.walletTransactions.values())
      .filter(t => t.type === "deposit" && t.status === "pending")
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));

    return deposits.map(d => {
      const wallet = this.wallets.get(d.walletId);
      const user = wallet ? this.users.get(wallet.userId) : undefined;
      return { ...d, user };
    });
  }

  async updateDepositStatus(id: string, status: string, description?: string): Promise<WalletTransaction | undefined> {
    const deposit = this.walletTransactions.get(id);
    if (!deposit) return undefined;

    const updated = { ...deposit, status, ...(description ? { description } : {}) };
    this.walletTransactions.set(id, updated);
    return updated;
  }

  async getWalletByWalletId(walletId: string): Promise<Wallet | undefined> {
    return this.wallets.get(walletId);
  }

  // Crypto address management
  async getCryptoAddresses(): Promise<CryptoAddress[]> {
    return Array.from(this.cryptoAddresses.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getActiveCryptoAddresses(): Promise<CryptoAddress[]> {
    return Array.from(this.cryptoAddresses.values()).filter(a => a.isActive);
  }

  async getCryptoAddress(id: string): Promise<CryptoAddress | undefined> {
    return this.cryptoAddresses.get(id);
  }

  async createCryptoAddress(address: InsertCryptoAddress): Promise<CryptoAddress> {
    const id = this.getId();
    const newAddress: CryptoAddress = {
      ...address,
      id,
      isActive: address.isActive ?? true,
      createdAt: new Date(),
    };
    this.cryptoAddresses.set(id, newAddress);
    return newAddress;
  }

  async updateCryptoAddress(id: string, data: Partial<InsertCryptoAddress>): Promise<CryptoAddress | undefined> {
    const address = this.cryptoAddresses.get(id);
    if (!address) return undefined;
    const updated = { ...address, ...data };
    this.cryptoAddresses.set(id, updated);
    return updated;
  }

  async deleteCryptoAddress(id: string): Promise<boolean> {
    return this.cryptoAddresses.delete(id);
  }
}
