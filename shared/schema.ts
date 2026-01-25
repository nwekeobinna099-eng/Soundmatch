import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// Enums
export const orderStatusEnum = pgEnum("order_status", [
  "pending",
  "in_progress", 
  "completed",
  "partial",
  "canceled",
  "failed"
]);

export const accountStatusEnum = pgEnum("account_status", [
  "available",
  "sold",
  "replaced",
  "reserved"
]);

export const accountOrderStatusEnum = pgEnum("account_order_status", [
  "pending",
  "delivered",
  "refunded",
  "replaced"
]);

// Wallets table - stores user balances
export const wallets = pgTable("wallets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  balance: decimal("balance", { precision: 12, scale: 2 }).notNull().default("0.00"),
  totalSpent: decimal("total_spent", { precision: 12, scale: 2 }).notNull().default("0.00"),
  totalDeposited: decimal("total_deposited", { precision: 12, scale: 2 }).notNull().default("0.00"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Wallet transactions
export const walletTransactions = pgTable("wallet_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  walletId: varchar("wallet_id").notNull(),
  type: varchar("type", { length: 20 }).notNull(), // deposit, withdraw, purchase, refund
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  description: text("description"),
  referenceId: varchar("reference_id"), // order id or account order id
  status: varchar("status", { length: 20 }).default("completed"), // pending, completed, rejected
  createdAt: timestamp("created_at").defaultNow(),
});

// Crypto Addresses for deposits
export const cryptoAddresses = pgTable("crypto_addresses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  cryptoType: varchar("crypto_type", { length: 10 }).notNull(), // btc, eth, ltc
  name: varchar("name", { length: 50 }).notNull(), // Bitcoin, Ethereum, Litecoin
  address: varchar("address", { length: 200 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMM Providers
export const providers = pgTable("providers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  apiUrl: varchar("api_url", { length: 500 }).notNull(),
  apiKey: varchar("api_key", { length: 500 }).notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMM Services
export const services = pgTable("services", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  providerId: varchar("provider_id").notNull(),
  providerServiceId: varchar("provider_service_id", { length: 50 }).notNull(),
  name: varchar("name", { length: 200 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  platform: varchar("platform", { length: 50 }).notNull(), // instagram, tiktok, youtube, etc.
  rate: decimal("rate", { precision: 10, scale: 4 }).notNull(), // price per 1000
  min: integer("min").notNull().default(100),
  max: integer("max").notNull().default(10000),
  description: text("description"),
  refillSupported: boolean("refill_supported").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// SMM Orders
export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  serviceId: varchar("service_id").notNull(),
  providerId: varchar("provider_id").notNull(),
  providerOrderId: varchar("provider_order_id", { length: 100 }),
  link: text("link").notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  status: orderStatusEnum("status").notNull().default("pending"),
  startCount: integer("start_count"),
  remains: integer("remains"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Account Categories
export const accountCategories = pgTable("account_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  platform: varchar("platform", { length: 50 }).notNull(), // instagram, tiktok, etc.
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  iconUrl: varchar("icon_url", { length: 500 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Accounts inventory
export const accounts = pgTable("accounts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryId: varchar("category_id").notNull(),
  username: varchar("username", { length: 100 }).notNull(),
  passwordEncrypted: text("password_encrypted").notNull(),
  email: varchar("email", { length: 200 }),
  emailPasswordEncrypted: text("email_password_encrypted"),
  country: varchar("country", { length: 50 }),
  followers: integer("followers").default(0),
  following: integer("following").default(0),
  posts: integer("posts").default(0),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  status: accountStatusEnum("status").notNull().default("available"),
  warrantyHours: integer("warranty_hours").notNull().default(24),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Account Orders
export const accountOrders = pgTable("account_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  accountId: varchar("account_id").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  status: accountOrderStatusEnum("status").notNull().default("pending"),
  credentialsRevealed: boolean("credentials_revealed").notNull().default(false),
  warrantyExpiresAt: timestamp("warranty_expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const walletsRelations = relations(wallets, ({ many }) => ({
  transactions: many(walletTransactions),
}));

export const walletTransactionsRelations = relations(walletTransactions, ({ one }) => ({
  wallet: one(wallets, {
    fields: [walletTransactions.walletId],
    references: [wallets.id],
  }),
}));

export const servicesRelations = relations(services, ({ one }) => ({
  provider: one(providers, {
    fields: [services.providerId],
    references: [providers.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one }) => ({
  service: one(services, {
    fields: [orders.serviceId],
    references: [services.id],
  }),
  provider: one(providers, {
    fields: [orders.providerId],
    references: [providers.id],
  }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  category: one(accountCategories, {
    fields: [accounts.categoryId],
    references: [accountCategories.id],
  }),
}));

export const accountOrdersRelations = relations(accountOrders, ({ one }) => ({
  account: one(accounts, {
    fields: [accountOrders.accountId],
    references: [accounts.id],
  }),
}));

// Insert schemas
export const insertWalletSchema = createInsertSchema(wallets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWalletTransactionSchema = createInsertSchema(walletTransactions).omit({
  id: true,
  createdAt: true,
});

export const insertCryptoAddressSchema = createInsertSchema(cryptoAddresses).omit({
  id: true,
  createdAt: true,
});

export const insertProviderSchema = createInsertSchema(providers).omit({
  id: true,
  createdAt: true,
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
  createdAt: true,
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccountCategorySchema = createInsertSchema(accountCategories).omit({
  id: true,
  createdAt: true,
});

export const insertAccountSchema = createInsertSchema(accounts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAccountOrderSchema = createInsertSchema(accountOrders).omit({
  id: true,
  createdAt: true,
});

// Types
export type Wallet = typeof wallets.$inferSelect;
export type InsertWallet = z.infer<typeof insertWalletSchema>;

export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type InsertWalletTransaction = z.infer<typeof insertWalletTransactionSchema>;

export type CryptoAddress = typeof cryptoAddresses.$inferSelect;
export type InsertCryptoAddress = z.infer<typeof insertCryptoAddressSchema>;

export type Provider = typeof providers.$inferSelect;
export type InsertProvider = z.infer<typeof insertProviderSchema>;

export type Service = typeof services.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type AccountCategory = typeof accountCategories.$inferSelect;
export type InsertAccountCategory = z.infer<typeof insertAccountCategorySchema>;

export type Account = typeof accounts.$inferSelect;
export type InsertAccount = z.infer<typeof insertAccountSchema>;

export type AccountOrder = typeof accountOrders.$inferSelect;
export type InsertAccountOrder = z.infer<typeof insertAccountOrderSchema>;

// API schemas for client requests
export const createSMMOrderSchema = z.object({
  serviceId: z.string(),
  link: z.string().url(),
  quantity: z.number().int().positive(),
});

export const purchaseAccountSchema = z.object({
  accountId: z.string(),
});

export const addFundsSchema = z.object({
  amount: z.number().positive(),
});

export const bulkOrderItemSchema = z.object({
  serviceId: z.string(),
  link: z.string().url(),
  quantity: z.number().int().positive(),
});

export const bulkOrderSchema = z.object({
  orders: z.array(bulkOrderItemSchema).min(1).max(100),
});

export type CreateSMMOrderInput = z.infer<typeof createSMMOrderSchema>;
export type PurchaseAccountInput = z.infer<typeof purchaseAccountSchema>;
export type AddFundsInput = z.infer<typeof addFundsSchema>;
export type BulkOrderInput = z.infer<typeof bulkOrderSchema>;
export type BulkOrderItem = z.infer<typeof bulkOrderItemSchema>;
