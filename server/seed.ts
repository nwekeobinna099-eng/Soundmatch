import { db } from "./db";
import { providers, services, accountCategories, accounts } from "@shared/schema";

export async function seedDatabase() {
  console.log("Seeding database...");

  try {
    // Check if data already exists
    const existingProviders = await db.select().from(providers);
    if (existingProviders.length > 0) {
      console.log("Database already seeded, skipping...");
      return;
    }

    // Create provider
    const [provider] = await db
      .insert(providers)
      .values({
        name: "JustAnotherPanel",
        apiUrl: "https://justanotherpanel.com/api/v2",
        apiKey: "demo_api_key",
        isActive: true,
      })
      .returning();

    console.log("Created provider:", provider.name);

    // Create SMM services
    const serviceData = [
      // Instagram services
      { name: "Instagram Followers [High Quality]", category: "Followers", platform: "instagram", rate: "0.80", min: 100, max: 50000, refillSupported: true },
      { name: "Instagram Likes [Real Users]", category: "Likes", platform: "instagram", rate: "0.50", min: 50, max: 20000, refillSupported: false },
      { name: "Instagram Views [Fast Delivery]", category: "Views", platform: "instagram", rate: "0.10", min: 500, max: 100000, refillSupported: false },
      { name: "Instagram Comments [Custom]", category: "Comments", platform: "instagram", rate: "5.00", min: 10, max: 1000, refillSupported: false },
      { name: "Instagram Story Views", category: "Views", platform: "instagram", rate: "0.15", min: 100, max: 50000, refillSupported: false },
      // TikTok services
      { name: "TikTok Followers [Premium]", category: "Followers", platform: "tiktok", rate: "1.20", min: 100, max: 100000, refillSupported: true },
      { name: "TikTok Likes [Instant]", category: "Likes", platform: "tiktok", rate: "0.40", min: 100, max: 50000, refillSupported: false },
      { name: "TikTok Views [Real]", category: "Views", platform: "tiktok", rate: "0.08", min: 1000, max: 1000000, refillSupported: false },
      { name: "TikTok Shares", category: "Shares", platform: "tiktok", rate: "2.50", min: 50, max: 10000, refillSupported: false },
      // YouTube services
      { name: "YouTube Subscribers [Safe]", category: "Subscribers", platform: "youtube", rate: "3.50", min: 100, max: 10000, refillSupported: true },
      { name: "YouTube Views [High Retention]", category: "Views", platform: "youtube", rate: "1.50", min: 500, max: 100000, refillSupported: false },
      { name: "YouTube Likes", category: "Likes", platform: "youtube", rate: "1.00", min: 50, max: 10000, refillSupported: false },
      { name: "YouTube Watch Hours", category: "Watch Time", platform: "youtube", rate: "10.00", min: 100, max: 4000, refillSupported: false },
      // Twitter services
      { name: "Twitter Followers [Quality]", category: "Followers", platform: "twitter", rate: "2.00", min: 100, max: 50000, refillSupported: true },
      { name: "Twitter Likes/Favorites", category: "Likes", platform: "twitter", rate: "0.80", min: 50, max: 20000, refillSupported: false },
      { name: "Twitter Retweets", category: "Retweets", platform: "twitter", rate: "1.50", min: 50, max: 10000, refillSupported: false },
      // Facebook services
      { name: "Facebook Page Likes", category: "Likes", platform: "facebook", rate: "3.00", min: 100, max: 20000, refillSupported: true },
      { name: "Facebook Post Likes", category: "Likes", platform: "facebook", rate: "0.60", min: 50, max: 10000, refillSupported: false },
      { name: "Facebook Followers", category: "Followers", platform: "facebook", rate: "2.50", min: 100, max: 50000, refillSupported: true },
      // Telegram services
      { name: "Telegram Channel Members", category: "Members", platform: "telegram", rate: "1.80", min: 100, max: 100000, refillSupported: false },
      { name: "Telegram Post Views", category: "Views", platform: "telegram", rate: "0.05", min: 500, max: 500000, refillSupported: false },
    ];

    for (const service of serviceData) {
      await db.insert(services).values({
        ...service,
        providerId: provider.id,
        providerServiceId: `jap_${service.platform}_${Math.random().toString(36).substr(2, 8)}`,
        isActive: true,
      });
    }

    console.log(`Created ${serviceData.length} services`);

    // Create account categories
    const categoryData = [
      { platform: "instagram", name: "Instagram Aged Accounts", description: "High-quality aged Instagram accounts" },
      { platform: "instagram", name: "Instagram Creator Accounts", description: "Accounts with creator features enabled" },
      { platform: "tiktok", name: "TikTok Aged Accounts", description: "Aged TikTok accounts with history" },
      { platform: "twitter", name: "Twitter Verified Accounts", description: "Twitter accounts with verification" },
      { platform: "facebook", name: "Facebook Aged Accounts", description: "Aged Facebook accounts" },
    ];

    const createdCategories: any[] = [];
    for (const category of categoryData) {
      const [created] = await db.insert(accountCategories).values({ ...category, isActive: true }).returning();
      createdCategories.push(created);
    }

    console.log(`Created ${categoryData.length} account categories`);

    // Create sample accounts
    const accountData = [
      // Instagram accounts
      { categoryIndex: 0, username: "lifestyle_vibes_23", followers: 15420, following: 890, posts: 234, price: "45.00", country: "USA", warrantyHours: 24 },
      { categoryIndex: 0, username: "travel_adventure_x", followers: 28500, following: 1200, posts: 456, price: "75.00", country: "UK", warrantyHours: 48 },
      { categoryIndex: 0, username: "fitness_daily_pro", followers: 8900, following: 450, posts: 189, price: "35.00", country: "USA", warrantyHours: 24 },
      { categoryIndex: 1, username: "creator_studio_hub", followers: 52000, following: 2100, posts: 890, price: "150.00", country: "Canada", warrantyHours: 72 },
      { categoryIndex: 1, username: "digital_artist_pro", followers: 34000, following: 980, posts: 567, price: "120.00", country: "Germany", warrantyHours: 48 },
      // TikTok accounts
      { categoryIndex: 2, username: "viral_content_king", followers: 125000, following: 345, posts: 234, price: "250.00", country: "USA", warrantyHours: 48 },
      { categoryIndex: 2, username: "comedy_clips_daily", followers: 67000, following: 567, posts: 456, price: "180.00", country: "UK", warrantyHours: 48 },
      { categoryIndex: 2, username: "dance_moves_pro", followers: 89000, following: 890, posts: 678, price: "200.00", country: "Australia", warrantyHours: 48 },
      // Twitter accounts
      { categoryIndex: 3, username: "news_updates_live", followers: 45000, following: 2300, posts: 12000, price: "300.00", country: "USA", warrantyHours: 72 },
      { categoryIndex: 3, username: "tech_insider_hub", followers: 78000, following: 1500, posts: 8900, price: "450.00", country: "USA", warrantyHours: 72 },
      // Facebook accounts
      { categoryIndex: 4, username: "community_connect", followers: 12000, following: 890, posts: 567, price: "55.00", country: "USA", warrantyHours: 24 },
      { categoryIndex: 4, username: "business_network_pro", followers: 23000, following: 1200, posts: 890, price: "85.00", country: "UK", warrantyHours: 48 },
    ];

    for (const account of accountData) {
      await db.insert(accounts).values({
        categoryId: createdCategories[account.categoryIndex].id,
        username: account.username,
        passwordEncrypted: "encrypted_password_placeholder",
        email: `${account.username}@example.com`,
        emailPasswordEncrypted: "encrypted_email_password",
        country: account.country,
        followers: account.followers,
        following: account.following,
        posts: account.posts,
        price: account.price,
        status: "available",
        warrantyHours: account.warrantyHours,
      });
    }

    console.log(`Created ${accountData.length} accounts`);
    console.log("Database seeding complete!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  }
}
