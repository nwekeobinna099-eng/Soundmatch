import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { createSMMOrderSchema, purchaseAccountSchema, addFundsSchema, insertServiceSchema, insertAccountSchema, insertProviderSchema, insertCryptoAddressSchema, orderStatusEnum, accountOrderStatusEnum, bulkOrderSchema } from "@shared/schema";
import { z } from "zod";

// Admin validation schemas
const adminWalletAdjustSchema = z.object({
  amount: z.number().positive(),
  type: z.enum(["add", "subtract"]),
});

const adminOrderStatusSchema = z.object({
  status: z.enum(["pending", "in_progress", "completed", "partial", "canceled", "failed"]),
  remains: z.number().int().optional(),
});

const adminAccountOrderStatusSchema = z.object({
  status: z.enum(["pending", "delivered", "refunded", "replaced"]),
});

const adminToggleAdminSchema = z.object({
  isAdmin: z.boolean(),
});

const updateServiceSchema = insertServiceSchema.partial();
const updateAccountSchema = insertAccountSchema.partial();
const updateProviderSchema = insertProviderSchema.partial();
const updateCryptoAddressSchema = insertCryptoAddressSchema.partial();

// Admin middleware
const isAdmin = async (req: any, res: Response, next: NextFunction) => {
  if (!req.user?.claims?.sub) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  
  const user = await storage.getUser(req.user.claims.sub);
  if (!user?.isAdmin) {
    return res.status(403).json({ message: "Forbidden - Admin access required" });
  }
  
  next();
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // Helper to get user ID from request
  const getUserId = (req: any): string => {
    return req.user?.claims?.sub;
  };

  // ============ Dashboard Stats ============
  app.get("/api/dashboard/stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const wallet = await storage.getOrCreateWallet(userId);
      const orders = await storage.getOrders(userId);
      const accountOrders = await storage.getAccountOrders(userId);

      const recentOrders = orders.slice(0, 5);
      const recentAccountOrders = accountOrders.slice(0, 5);
      const activeOrders = orders.filter(
        (o) => o.status === "pending" || o.status === "in_progress"
      ).length;

      res.json({
        wallet,
        recentOrders,
        recentAccountOrders,
        totalOrders: orders.length,
        activeOrders,
      });
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // ============ Wallet Routes ============
  app.get("/api/wallet", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const wallet = await storage.getOrCreateWallet(userId);
      res.json(wallet);
    } catch (error) {
      console.error("Error fetching wallet:", error);
      res.status(500).json({ message: "Failed to fetch wallet" });
    }
  });

  app.get("/api/wallet/transactions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const transactions = await storage.getWalletTransactions(userId);
      res.json(transactions);
    } catch (error) {
      console.error("Error fetching transactions:", error);
      res.status(500).json({ message: "Failed to fetch transactions" });
    }
  });

  app.post("/api/wallet/add-funds", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const parsed = addFundsSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      const { amount } = parsed.data;
      const wallet = await storage.getOrCreateWallet(userId);
      
      // Update wallet balance
      const updatedWallet = await storage.updateWalletBalance(
        userId,
        amount.toFixed(2),
        "add"
      );

      // Create transaction record
      await storage.createWalletTransaction({
        walletId: wallet.id,
        type: "deposit",
        amount: amount.toFixed(2),
        description: "Funds added via demo payment",
      });

      res.json(updatedWallet);
    } catch (error) {
      console.error("Error adding funds:", error);
      res.status(500).json({ message: "Failed to add funds" });
    }
  });

  // Crypto deposit endpoint - creates a pending deposit record
  const cryptoDepositSchema = z.object({
    amount: z.number().positive(),
    cryptoType: z.string().min(1),
  });

  app.post("/api/wallet/crypto-deposit", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const parsed = cryptoDepositSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request data" });
      }

      // Validate that the crypto type exists in our active addresses
      const activeCryptoAddresses = await storage.getActiveCryptoAddresses();
      const validCryptoAddress = activeCryptoAddresses.find(addr => addr.cryptoType === parsed.data.cryptoType);
      
      if (!validCryptoAddress) {
        return res.status(400).json({ message: "Invalid or unsupported cryptocurrency type" });
      }

      const { amount } = parsed.data;
      const wallet = await storage.getOrCreateWallet(userId);
      
      // Use the crypto name from the validated address
      const cryptoName = validCryptoAddress.name;

      // Create a pending deposit transaction (balance not updated until confirmed by admin)
      await storage.createWalletTransaction({
        walletId: wallet.id,
        type: "deposit",
        amount: amount.toFixed(2),
        description: `Pending ${cryptoName} deposit - awaiting confirmation`,
        status: "pending",
      });

      res.json({ 
        success: true, 
        message: `Crypto deposit of $${amount.toFixed(2)} initiated via ${cryptoName}. Please send the equivalent amount to the wallet address.` 
      });
    } catch (error) {
      console.error("Error creating crypto deposit:", error);
      res.status(500).json({ message: "Failed to create crypto deposit" });
    }
  });

  // ============ Services Routes ============
  app.get("/api/services", async (req, res) => {
    try {
      const services = await storage.getServices();
      res.json(services);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ message: "Failed to fetch services" });
    }
  });

  // ============ SMM Orders Routes ============
  app.get("/api/orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const orders = await storage.getOrders(userId);
      
      // Fetch service details for each order
      const ordersWithService = await Promise.all(
        orders.map(async (order) => {
          const service = await storage.getService(order.serviceId);
          return { ...order, service };
        })
      );

      res.json(ordersWithService);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const parsed = createSMMOrderSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid order data", errors: parsed.error.errors });
      }

      const { serviceId, link, quantity } = parsed.data;

      // Get service
      const service = await storage.getService(serviceId);
      if (!service) {
        return res.status(404).json({ message: "Service not found" });
      }

      // Validate quantity
      if (quantity < service.min || quantity > service.max) {
        return res.status(400).json({
          message: `Quantity must be between ${service.min} and ${service.max}`,
        });
      }

      // Calculate price
      const price = (quantity / 1000) * parseFloat(service.rate);

      // Check wallet balance
      const wallet = await storage.getOrCreateWallet(userId);
      if (parseFloat(wallet.balance) < price) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Deduct from wallet
      await storage.updateWalletBalance(userId, price.toFixed(2), "subtract");

      // Create transaction
      await storage.createWalletTransaction({
        walletId: wallet.id,
        type: "purchase",
        amount: price.toFixed(2),
        description: `SMM Order: ${service.name}`,
      });

      // Create order
      const order = await storage.createOrder({
        userId,
        serviceId,
        providerId: service.providerId,
        link,
        quantity,
        price: price.toFixed(2),
        status: "pending",
      });

      // Simulate order processing (in real app, this would call provider API)
      setTimeout(async () => {
        await storage.updateOrderStatus(order.id, "in_progress");
        setTimeout(async () => {
          await storage.updateOrderStatus(order.id, "completed");
        }, 5000);
      }, 2000);

      res.json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Bulk order endpoint - create multiple orders at once
  app.post("/api/orders/bulk", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const parsed = bulkOrderSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid bulk order data", errors: parsed.error.errors });
      }

      const { orders: orderItems } = parsed.data;
      const errors: { index: number; error: string }[] = [];
      let totalCost = 0;

      // First pass: validate ALL orders upfront and calculate total cost
      const validatedOrders: { index: number; serviceId: string; link: string; quantity: number; service: any; price: number }[] = [];
      
      for (let i = 0; i < orderItems.length; i++) {
        const item = orderItems[i];
        const service = await storage.getService(item.serviceId);
        
        if (!service) {
          errors.push({ index: i, error: `Order #${i + 1}: Service not found` });
          continue;
        }

        if (item.quantity < service.min || item.quantity > service.max) {
          errors.push({ 
            index: i, 
            error: `Order #${i + 1}: Quantity must be between ${service.min} and ${service.max}` 
          });
          continue;
        }

        const price = (item.quantity / 1000) * parseFloat(service.rate);
        totalCost += price;
        validatedOrders.push({ index: i, ...item, service, price });
      }

      // All-or-nothing: reject entire batch if any order is invalid
      if (errors.length > 0) {
        return res.status(400).json({ 
          message: `Validation failed for ${errors.length} order(s). Please fix all errors before submitting.`,
          errors 
        });
      }

      // Check wallet balance for total cost
      const wallet = await storage.getOrCreateWallet(userId);
      if (parseFloat(wallet.balance) < totalCost) {
        return res.status(400).json({ 
          message: `Insufficient balance. Total cost: $${totalCost.toFixed(2)}, Your balance: $${parseFloat(wallet.balance).toFixed(2)}` 
        });
      }

      // Deduct total from wallet
      await storage.updateWalletBalance(userId, totalCost.toFixed(2), "subtract");

      // Create transaction for bulk order
      await storage.createWalletTransaction({
        walletId: wallet.id,
        type: "purchase",
        amount: totalCost.toFixed(2),
        description: `Bulk SMM Order: ${validatedOrders.length} orders`,
      });

      // Create all orders
      const createdOrders: { index: number; order: any }[] = [];
      for (const item of validatedOrders) {
        const order = await storage.createOrder({
          userId,
          serviceId: item.serviceId,
          providerId: item.service.providerId,
          link: item.link,
          quantity: item.quantity,
          price: item.price.toFixed(2),
          status: "pending",
        });

        createdOrders.push({ index: item.index, order });

        // Simulate order processing
        setTimeout(async () => {
          await storage.updateOrderStatus(order.id, "in_progress");
          setTimeout(async () => {
            await storage.updateOrderStatus(order.id, "completed");
          }, 5000);
        }, 2000);
      }

      res.json({ 
        success: true, 
        message: `Successfully created ${validatedOrders.length} orders`,
        totalCost: totalCost.toFixed(2),
        orders: createdOrders
      });
    } catch (error) {
      console.error("Error creating bulk orders:", error);
      res.status(500).json({ message: "Failed to create bulk orders" });
    }
  });

  // ============ Account Categories Routes ============
  app.get("/api/account-categories", async (req, res) => {
    try {
      const categories = await storage.getAccountCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
      res.status(500).json({ message: "Failed to fetch categories" });
    }
  });

  // ============ Accounts Routes ============
  app.get("/api/accounts", async (req, res) => {
    try {
      const accounts = await storage.getAvailableAccounts();
      
      // Get categories for each account
      const accountsWithCategory = await Promise.all(
        accounts.map(async (account) => {
          const category = await storage.getAccountCategory(account.categoryId);
          return { ...account, category };
        })
      );

      res.json(accountsWithCategory);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      res.status(500).json({ message: "Failed to fetch accounts" });
    }
  });

  // ============ Account Orders Routes ============
  app.get("/api/account-orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const orders = await storage.getAccountOrders(userId);

      // Fetch account and category details for each order
      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          const account = await storage.getAccount(order.accountId);
          const category = account
            ? await storage.getAccountCategory(account.categoryId)
            : undefined;
          return {
            ...order,
            account: account ? { ...account, category } : undefined,
          };
        })
      );

      res.json(ordersWithDetails);
    } catch (error) {
      console.error("Error fetching account orders:", error);
      res.status(500).json({ message: "Failed to fetch account orders" });
    }
  });

  app.post("/api/account-orders", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const parsed = purchaseAccountSchema.safeParse(req.body);

      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid order data" });
      }

      const { accountId } = parsed.data;

      // Get account
      const account = await storage.getAccount(accountId);
      if (!account) {
        return res.status(404).json({ message: "Account not found" });
      }

      if (account.status !== "available") {
        return res.status(400).json({ message: "Account is not available" });
      }

      const price = parseFloat(account.price);

      // Check wallet balance
      const wallet = await storage.getOrCreateWallet(userId);
      if (parseFloat(wallet.balance) < price) {
        return res.status(400).json({ message: "Insufficient balance" });
      }

      // Deduct from wallet
      await storage.updateWalletBalance(userId, price.toFixed(2), "subtract");

      // Create transaction
      await storage.createWalletTransaction({
        walletId: wallet.id,
        type: "purchase",
        amount: price.toFixed(2),
        description: `Account Purchase: @${account.username}`,
      });

      // Mark account as sold
      await storage.updateAccountStatus(accountId, "sold");

      // Calculate warranty expiration
      const warrantyExpiresAt = new Date();
      warrantyExpiresAt.setHours(warrantyExpiresAt.getHours() + account.warrantyHours);

      // Create account order
      const order = await storage.createAccountOrder({
        userId,
        accountId,
        price: price.toFixed(2),
        status: "delivered",
        warrantyExpiresAt,
      });

      res.json(order);
    } catch (error) {
      console.error("Error creating account order:", error);
      res.status(500).json({ message: "Failed to create account order" });
    }
  });

  // ============ Admin Routes ============
  
  // Check if current user is admin
  app.get("/api/admin/check", isAuthenticated, async (req: any, res) => {
    try {
      const userId = getUserId(req);
      const user = await storage.getUser(userId);
      res.json({ isAdmin: user?.isAdmin || false });
    } catch (error) {
      console.error("Error checking admin status:", error);
      res.status(500).json({ message: "Failed to check admin status" });
    }
  });

  // Admin stats
  app.get("/api/admin/stats", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // Get all users (admin)
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      
      // Get wallet info for each user
      const usersWithWallet = await Promise.all(
        users.map(async (user) => {
          const wallet = await storage.getWallet(user.id);
          return { ...user, wallet };
        })
      );
      
      res.json(usersWithWallet);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Toggle user admin status
  app.patch("/api/admin/users/:userId/admin", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const parsed = adminToggleAdminSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request data", errors: parsed.error.errors });
      }
      
      const updated = await storage.setUserAdmin(userId, parsed.data.isAdmin);
      if (!updated) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating user admin status:", error);
      res.status(500).json({ message: "Failed to update user admin status" });
    }
  });

  // Adjust user wallet balance
  app.post("/api/admin/users/:userId/wallet", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { userId } = req.params;
      const parsed = adminWalletAdjustSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid request data", errors: parsed.error.errors });
      }
      
      const { amount, type } = parsed.data;
      const wallet = await storage.updateUserWalletBalance(userId, amount.toString(), type);
      
      // Create transaction record
      const userWallet = await storage.getWallet(userId);
      if (userWallet) {
        await storage.createWalletTransaction({
          walletId: userWallet.id,
          type: type === "add" ? "deposit" : "withdraw",
          amount: amount.toString(),
          description: `Admin ${type === "add" ? "credit" : "debit"}`,
        });
      }
      
      res.json(wallet);
    } catch (error) {
      console.error("Error adjusting wallet:", error);
      res.status(500).json({ message: "Failed to adjust wallet" });
    }
  });

  // Get all SMM orders (admin)
  app.get("/api/admin/orders", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allOrders = await storage.getAllOrders();
      
      const ordersWithDetails = await Promise.all(
        allOrders.map(async (order) => {
          const service = await storage.getService(order.serviceId);
          return { ...order, service };
        })
      );
      
      res.json(ordersWithDetails);
    } catch (error) {
      console.error("Error fetching all orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  // Update SMM order status (admin)
  app.patch("/api/admin/orders/:orderId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { orderId } = req.params;
      const parsed = adminOrderStatusSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid status", errors: parsed.error.errors });
      }
      
      const updated = await storage.updateOrderStatus(orderId, parsed.data.status, parsed.data.remains);
      if (!updated) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Get all account orders (admin)
  app.get("/api/admin/account-orders", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allOrders = await storage.getAllAccountOrders();
      
      const ordersWithDetails = await Promise.all(
        allOrders.map(async (order) => {
          const account = await storage.getAccount(order.accountId);
          const category = account ? await storage.getAccountCategory(account.categoryId) : undefined;
          return { ...order, account: account ? { ...account, category } : undefined };
        })
      );
      
      res.json(ordersWithDetails);
    } catch (error) {
      console.error("Error fetching account orders:", error);
      res.status(500).json({ message: "Failed to fetch account orders" });
    }
  });

  // Update account order status (admin)
  app.patch("/api/admin/account-orders/:orderId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { orderId } = req.params;
      const parsed = adminAccountOrderStatusSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid status", errors: parsed.error.errors });
      }
      
      const updated = await storage.updateAccountOrderStatus(orderId, parsed.data.status);
      if (!updated) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating account order:", error);
      res.status(500).json({ message: "Failed to update account order" });
    }
  });

  // Get all services (admin - includes inactive)
  app.get("/api/admin/services", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allServices = await storage.getServices();
      res.json(allServices);
    } catch (error) {
      console.error("Error fetching services:", error);
      res.status(500).json({ message: "Failed to fetch services" });
    }
  });

  // Create service (admin)
  app.post("/api/admin/services", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertServiceSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid service data", errors: parsed.error.errors });
      }
      
      const service = await storage.createService(parsed.data);
      res.json(service);
    } catch (error) {
      console.error("Error creating service:", error);
      res.status(500).json({ message: "Failed to create service" });
    }
  });

  // Update service (admin)
  app.patch("/api/admin/services/:serviceId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { serviceId } = req.params;
      const parsed = updateServiceSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid service data", errors: parsed.error.errors });
      }
      
      const updated = await storage.updateService(serviceId, parsed.data);
      
      if (!updated) {
        return res.status(404).json({ message: "Service not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating service:", error);
      res.status(500).json({ message: "Failed to update service" });
    }
  });

  // Delete service (admin)
  app.delete("/api/admin/services/:serviceId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { serviceId } = req.params;
      const deleted = await storage.deleteService(serviceId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Service not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting service:", error);
      res.status(500).json({ message: "Failed to delete service" });
    }
  });

  // Get all accounts (admin - includes sold)
  app.get("/api/admin/accounts", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allAccounts = await storage.getAccounts();
      
      const accountsWithCategory = await Promise.all(
        allAccounts.map(async (account) => {
          const category = await storage.getAccountCategory(account.categoryId);
          return { ...account, category };
        })
      );
      
      res.json(accountsWithCategory);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      res.status(500).json({ message: "Failed to fetch accounts" });
    }
  });

  // Create account (admin)
  app.post("/api/admin/accounts", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertAccountSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid account data", errors: parsed.error.errors });
      }
      
      const account = await storage.createAccount(parsed.data);
      res.json(account);
    } catch (error) {
      console.error("Error creating account:", error);
      res.status(500).json({ message: "Failed to create account" });
    }
  });

  // Update account (admin)
  app.patch("/api/admin/accounts/:accountId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { accountId } = req.params;
      const parsed = updateAccountSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid account data", errors: parsed.error.errors });
      }
      
      const updated = await storage.updateAccount(accountId, parsed.data);
      
      if (!updated) {
        return res.status(404).json({ message: "Account not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating account:", error);
      res.status(500).json({ message: "Failed to update account" });
    }
  });

  // Delete account (admin)
  app.delete("/api/admin/accounts/:accountId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { accountId } = req.params;
      const deleted = await storage.deleteAccount(accountId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Account not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ message: "Failed to delete account" });
    }
  });

  // Get all API providers (admin)
  app.get("/api/admin/providers", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const allProviders = await storage.getAllProviders();
      res.json(allProviders);
    } catch (error) {
      console.error("Error fetching providers:", error);
      res.status(500).json({ message: "Failed to fetch providers" });
    }
  });

  // Create provider (admin)
  app.post("/api/admin/providers", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = insertProviderSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid provider data", errors: parsed.error.errors });
      }
      
      const provider = await storage.createProvider(parsed.data);
      res.json(provider);
    } catch (error) {
      console.error("Error creating provider:", error);
      res.status(500).json({ message: "Failed to create provider" });
    }
  });

  // Update provider (admin)
  app.patch("/api/admin/providers/:providerId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      const parsed = updateProviderSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid provider data", errors: parsed.error.errors });
      }
      
      const updated = await storage.updateProvider(providerId, parsed.data);
      
      if (!updated) {
        return res.status(404).json({ message: "Provider not found" });
      }
      
      res.json(updated);
    } catch (error) {
      console.error("Error updating provider:", error);
      res.status(500).json({ message: "Failed to update provider" });
    }
  });

  // Delete provider (admin)
  app.delete("/api/admin/providers/:providerId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      const deleted = await storage.deleteProvider(providerId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Provider not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting provider:", error);
      res.status(500).json({ message: "Failed to delete provider" });
    }
  });

  // Test provider connection (admin)
  app.post("/api/admin/providers/:providerId/test", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { providerId } = req.params;
      const provider = await storage.getProvider(providerId);
      
      if (!provider) {
        return res.status(404).json({ message: "Provider not found" });
      }
      
      // Test the API connection
      try {
        const response = await fetch(provider.apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ key: provider.apiKey, action: "balance" }),
        });
        
        if (response.ok) {
          const data = await response.json();
          res.json({ success: true, balance: data.balance || data.Balance || "Connected" });
        } else {
          res.json({ success: false, message: "API returned error status" });
        }
      } catch (apiError) {
        res.json({ success: false, message: "Could not connect to API" });
      }
    } catch (error) {
      console.error("Error testing provider:", error);
      res.status(500).json({ message: "Failed to test provider" });
    }
  });

  // Public crypto addresses endpoint (for wallet page)
  app.get("/api/crypto-addresses", async (req: any, res) => {
    try {
      const addresses = await storage.getActiveCryptoAddresses();
      res.json(addresses);
    } catch (error) {
      console.error("Error fetching crypto addresses:", error);
      res.status(500).json({ message: "Failed to fetch crypto addresses" });
    }
  });

  // Admin crypto address management routes
  app.get("/api/admin/crypto-addresses", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const addresses = await storage.getCryptoAddresses();
      res.json(addresses);
    } catch (error) {
      console.error("Error fetching crypto addresses:", error);
      res.status(500).json({ message: "Failed to fetch crypto addresses" });
    }
  });

  app.post("/api/admin/crypto-addresses", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      console.log("Creating crypto address, body:", req.body);
      const parsed = insertCryptoAddressSchema.safeParse(req.body);
      
      if (!parsed.success) {
        console.log("Validation failed:", parsed.error.errors);
        return res.status(400).json({ message: "Invalid crypto address data", errors: parsed.error.errors });
      }

      console.log("Parsed data:", parsed.data);
      const address = await storage.createCryptoAddress(parsed.data);
      console.log("Created address:", address);
      res.status(201).json(address);
    } catch (error) {
      console.error("Error creating crypto address:", error);
      res.status(500).json({ message: "Failed to create crypto address" });
    }
  });

  app.patch("/api/admin/crypto-addresses/:addressId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { addressId } = req.params;
      const parsed = updateCryptoAddressSchema.safeParse(req.body);
      
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid crypto address data", errors: parsed.error.errors });
      }

      const updated = await storage.updateCryptoAddress(addressId, parsed.data);
      
      if (!updated) {
        return res.status(404).json({ message: "Crypto address not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating crypto address:", error);
      res.status(500).json({ message: "Failed to update crypto address" });
    }
  });

  app.delete("/api/admin/crypto-addresses/:addressId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { addressId } = req.params;
      const deleted = await storage.deleteCryptoAddress(addressId);
      
      if (!deleted) {
        return res.status(404).json({ message: "Crypto address not found" });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting crypto address:", error);
      res.status(500).json({ message: "Failed to delete crypto address" });
    }
  });

  // Admin deposit management routes
  app.get("/api/admin/deposits", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const deposits = await storage.getAllDeposits();
      res.json(deposits);
    } catch (error) {
      console.error("Error fetching deposits:", error);
      res.status(500).json({ message: "Failed to fetch deposits" });
    }
  });

  app.get("/api/admin/deposits/pending", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const pendingDeposits = await storage.getPendingDeposits();
      res.json(pendingDeposits);
    } catch (error) {
      console.error("Error fetching pending deposits:", error);
      res.status(500).json({ message: "Failed to fetch pending deposits" });
    }
  });

  app.patch("/api/admin/deposits/:depositId", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { depositId } = req.params;
      const { status } = req.body;

      if (!["pending", "completed", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      // Get the deposit first
      const deposits = await storage.getAllDeposits();
      const deposit = deposits.find(d => d.id === depositId);
      
      if (!deposit) {
        return res.status(404).json({ message: "Deposit not found" });
      }

      // If approving (changing to completed), credit the user's wallet
      if (status === "completed" && deposit.status === "pending") {
        const wallet = await storage.getWalletByWalletId(deposit.walletId);
        if (wallet) {
          await storage.updateWalletBalance(wallet.userId, deposit.amount, "add");
        }
      }

      // Update description based on new status
      let newDescription: string | undefined = deposit.description || undefined;
      if (status === "completed") {
        // Extract crypto type from original description if present
        const cryptoMatch = deposit.description?.match(/Pending (\w+) deposit/i);
        const cryptoType = cryptoMatch ? cryptoMatch[1] : "Crypto";
        newDescription = `${cryptoType} deposit confirmed`;
      } else if (status === "rejected") {
        const cryptoMatch = deposit.description?.match(/Pending (\w+) deposit/i);
        const cryptoType = cryptoMatch ? cryptoMatch[1] : "Crypto";
        newDescription = `${cryptoType} deposit rejected`;
      }

      const updated = await storage.updateDepositStatus(depositId, status, newDescription);
      res.json(updated);
    } catch (error) {
      console.error("Error updating deposit:", error);
      res.status(500).json({ message: "Failed to update deposit" });
    }
  });

  return httpServer;
}
