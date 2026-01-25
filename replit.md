# SMM Panel & Account Marketplace

## Overview
A comprehensive Social Media Marketing (SMM) panel and digital account marketplace platform. Users can purchase SMM services (followers, likes, views) across multiple platforms and buy premium social media accounts.

## Recent Changes
- **January 2026**: Admin Wallet Deposit Management
  - Added admin panel for managing wallet deposits at /admin/deposits
  - View all deposits with status filter (pending/completed/rejected)
  - Approve or reject pending crypto deposits
  - Automatic wallet balance credit on approval
  - Statistics cards showing pending, completed, and rejected counts

- **January 2026**: Bulk Order Feature
  - Added bulk order button on SMM Services page
  - Create multiple orders at once with different services/links/quantities
  - Real-time total cost calculation
  - Validates all orders before processing
  - Single wallet deduction for all orders

- **January 2026**: Crypto Address Management
  - Admin panel for managing crypto wallet addresses at /admin/crypto-addresses
  - Add, edit, delete crypto addresses with active/inactive toggle
  - Wallet page fetches addresses from API (supports any crypto type)
  - Validates deposit requests against active addresses in database

- **January 2026**: Cryptocurrency Payment Method
  - Added crypto payment option for wallet deposits
  - Dynamic cryptocurrency support based on admin-configured addresses
  - Displays wallet addresses with copy-to-clipboard functionality
  - Creates pending deposit transaction records for admin approval

- **January 2026**: UI Enhancements
  - Notification bell icon with update count in header
  - Shows recent order status updates (completed, failed, delivered, refunded)
  - Popover displays up to 10 most recent updates with clear button

- **January 2026**: API Connections Panel
  - Admin panel for managing SMM API providers
  - CRUD operations for providers (name, URL, API key, status)
  - API connection testing functionality
  - Secure API key display with show/hide toggle

- **January 2026**: Admin Panel Implementation
  - Admin role system with isAdmin flag on users
  - Admin dashboard with platform-wide statistics
  - User management (view, adjust balances, toggle admin)
  - SMM order management (view all, update status)
  - Account order management (view all, update status)
  - Service management (CRUD operations)
  - Account inventory management (CRUD operations)

- **January 2026**: Initial MVP implementation
  - Full authentication with Replit Auth
  - Wallet-based balance system with transactions
  - SMM services catalog (21 services across 6 platforms)
  - Account marketplace (12 sample accounts)
  - Order tracking for both service orders and account purchases
  - Responsive design with dark/light theme support

## Architecture

### Technology Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS, Shadcn UI
- **Backend**: Express.js, Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth (OIDC)
- **Routing**: Wouter
- **State Management**: TanStack Query

### Project Structure
```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/            # Utilities and helpers
│   │   └── pages/          # Page components
├── server/                 # Backend Express server
│   ├── db.ts              # Database connection
│   ├── routes.ts          # API route handlers
│   ├── storage.ts         # Data access layer
│   ├── seed.ts            # Database seeding
│   └── replit_integrations/auth/  # Replit Auth integration
├── shared/                 # Shared types and schemas
│   ├── schema.ts          # Drizzle ORM schemas
│   └── models/            # Auth models
```

### Database Schema
- **users**: User profiles (from Replit Auth)
- **sessions**: Session storage
- **wallets**: User balance tracking
- **wallet_transactions**: Transaction history
- **providers**: SMM API providers
- **services**: SMM services catalog
- **orders**: SMM service orders
- **account_categories**: Account type categories
- **accounts**: Account inventory
- **account_orders**: Account purchases

## API Endpoints

### Authentication
- `GET /api/login` - Start login flow
- `GET /api/logout` - Logout user
- `GET /api/auth/user` - Get current user

### Wallet
- `GET /api/wallet` - Get user wallet
- `GET /api/wallet/transactions` - Get transaction history
- `POST /api/wallet/add-funds` - Add funds (demo)

### Services
- `GET /api/services` - List all SMM services
- `POST /api/orders` - Create SMM order
- `GET /api/orders` - Get user's orders

### Accounts
- `GET /api/account-categories` - List categories
- `GET /api/accounts` - List available accounts
- `POST /api/account-orders` - Purchase account
- `GET /api/account-orders` - Get user's account orders

### Dashboard
- `GET /api/dashboard/stats` - Get dashboard statistics

### Admin (requires admin role)
- `GET /api/admin/check` - Check if current user is admin
- `GET /api/admin/stats` - Platform-wide statistics
- `GET /api/admin/users` - List all users with wallets
- `PATCH /api/admin/users/:userId/admin` - Toggle admin status
- `POST /api/admin/users/:userId/wallet` - Adjust user balance
- `GET /api/admin/orders` - List all SMM orders
- `PATCH /api/admin/orders/:orderId` - Update order status
- `GET /api/admin/account-orders` - List all account orders
- `PATCH /api/admin/account-orders/:orderId` - Update account order status
- `GET /api/admin/services` - List all services
- `POST /api/admin/services` - Create service
- `PATCH /api/admin/services/:serviceId` - Update service
- `DELETE /api/admin/services/:serviceId` - Delete service
- `GET /api/admin/accounts` - List all accounts
- `POST /api/admin/accounts` - Create account
- `PATCH /api/admin/accounts/:accountId` - Update account
- `DELETE /api/admin/accounts/:accountId` - Delete account
- `GET /api/admin/providers` - List all API providers
- `POST /api/admin/providers` - Create API provider
- `PATCH /api/admin/providers/:providerId` - Update API provider
- `DELETE /api/admin/providers/:providerId` - Delete API provider
- `POST /api/admin/providers/:providerId/test` - Test API connection

## Key Features

### SMM Services
- Instagram: Followers, Likes, Views, Comments, Story Views
- TikTok: Followers, Likes, Views, Shares
- YouTube: Subscribers, Views, Likes, Watch Hours
- Twitter/X: Followers, Likes, Retweets
- Facebook: Page Likes, Post Likes, Followers
- Telegram: Channel Members, Post Views

### Account Marketplace
- Premium aged accounts with history
- Follower/following/post stats
- Warranty protection (24-72 hours)
- One-time credential reveal

### Wallet System
- Deposit funds (demo payment)
- Automatic deduction for purchases
- Full transaction history
- Balance tracking

### Admin Panel
- Platform-wide statistics (users, orders, revenue, deposits)
- User management with balance adjustment
- Order status management for both SMM and account orders
- Service catalog CRUD operations
- Account inventory CRUD operations
- API connections management with connection testing
- Admin access controlled by isAdmin flag in users table

## Development

### Running the Project
```bash
npm run dev
```

### Database Commands
```bash
npm run db:push    # Push schema changes
npm run db:studio  # Open Drizzle Studio
```

### Environment Variables
- `DATABASE_URL` - PostgreSQL connection string
- `SESSION_SECRET` - Session encryption key
- `ISSUER_URL` - OIDC provider URL (Replit)

## User Preferences
- Default theme: Dark mode
- Font: Inter (sans-serif)
- Primary color: Purple (252, 100%, 67%)
