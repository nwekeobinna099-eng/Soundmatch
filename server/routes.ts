import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { createSMMOrderSchema, purchaseAccountSchema, addFundsSchema } from "@shared/schema";
import { z } from "zod";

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

  return httpServer;
}
