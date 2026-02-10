import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import { useAuth } from "@/hooks/use-auth";
import { Skeleton } from "@/components/ui/skeleton";

import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Services from "@/pages/services";
import Accounts from "@/pages/accounts";
import Orders from "@/pages/orders";
import WalletPage from "@/pages/wallet";
import Settings from "@/pages/settings";

import AdminDashboard from "@/pages/admin/dashboard";
import AdminUsers from "@/pages/admin/users";
import AdminOrders from "@/pages/admin/orders";
import AdminServices from "@/pages/admin/services";
import AdminAccounts from "@/pages/admin/accounts";
import AdminAccountOrders from "@/pages/admin/account-orders";
import AdminApiConnections from "@/pages/admin/api-connections";
import AdminDeposits from "@/pages/admin/deposits";
import AdminCryptoAddresses from "@/pages/admin/crypto-addresses";
import { AdminGuard } from "@/components/admin-guard";

function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties}>
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AuthenticatedRouter() {
  return (
    <AuthenticatedLayout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/services" component={Services} />
        <Route path="/accounts" component={Accounts} />
        <Route path="/orders" component={Orders} />
        <Route path="/wallet" component={WalletPage} />
        <Route path="/settings" component={Settings} />

        {/* Admin routes */}
        <Route path="/admin">
          <AdminGuard><AdminDashboard /></AdminGuard>
        </Route>
        <Route path="/admin/users">
          <AdminGuard><AdminUsers /></AdminGuard>
        </Route>
        <Route path="/admin/orders">
          <AdminGuard><AdminOrders /></AdminGuard>
        </Route>
        <Route path="/admin/services">
          <AdminGuard><AdminServices /></AdminGuard>
        </Route>
        <Route path="/admin/accounts">
          <AdminGuard><AdminAccounts /></AdminGuard>
        </Route>
        <Route path="/admin/account-orders">
          <AdminGuard><AdminAccountOrders /></AdminGuard>
        </Route>
        <Route path="/admin/api-connections">
          <AdminGuard><AdminApiConnections /></AdminGuard>
        </Route>
        <Route path="/admin/deposits">
          <AdminGuard><AdminDeposits /></AdminGuard>
        </Route>
        <Route path="/admin/crypto-addresses">
          <AdminGuard><AdminCryptoAddresses /></AdminGuard>
        </Route>

        <Route component={NotFound} />
      </Switch>
    </AuthenticatedLayout>
  );
}

function AppRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Skeleton className="h-12 w-12 rounded-full" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route component={Login} />
      </Switch>
    );
  }

  return <AuthenticatedRouter />;
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
