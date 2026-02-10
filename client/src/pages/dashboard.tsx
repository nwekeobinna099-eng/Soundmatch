import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import {
  Wallet,
  ShoppingCart,
  TrendingUp,
  Zap,
  ArrowRight,
  Clock,
  CheckCircle,
  AlertCircle,
  Users,
} from "lucide-react";
import type { Wallet as WalletType, Order, AccountOrder, Service } from "@shared/schema";

interface DashboardStats {
  wallet: WalletType | null;
  recentOrders: Order[];
  recentAccountOrders: AccountOrder[];
  totalOrders: number;
  activeOrders: number;
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
  trend,
  loading,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  trend?: string;
  loading?: boolean;
}) {
  return (
    <Card data-testid={`card-stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
          <Icon className="h-4 w-4 text-primary" />
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-24" />
        ) : (
          <div className="text-2xl font-bold" data-testid={`value-${title.toLowerCase().replace(/\s+/g, '-')}`}>{value}</div>
        )}
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
        {trend && (
          <p className="text-xs text-green-500 mt-1 flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> {trend}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
    pending: { variant: "secondary", icon: Clock },
    in_progress: { variant: "default", icon: Zap },
    completed: { variant: "outline", icon: CheckCircle },
    partial: { variant: "secondary", icon: AlertCircle },
    canceled: { variant: "destructive", icon: AlertCircle },
    failed: { variant: "destructive", icon: AlertCircle },
    delivered: { variant: "outline", icon: CheckCircle },
    refunded: { variant: "secondary", icon: AlertCircle },
    replaced: { variant: "secondary", icon: AlertCircle },
  };

  const { variant, icon: Icon } = variants[status] || variants.pending;

  return (
    <Badge variant={variant} className="gap-1" data-testid={`badge-status-${status}`}>
      <Icon className="h-3 w-3" />
      {status.replace("_", " ")}
    </Badge>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: services } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const balance = stats?.wallet?.balance ? parseFloat(stats.wallet.balance) : 0;
  const totalSpent = stats?.wallet?.totalSpent ? parseFloat(stats.wallet.totalSpent) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back! Here's an overview of your activity.
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/wallet">
            <Button variant="outline" data-testid="button-add-funds">
              <Wallet className="mr-2 h-4 w-4" />
              Add Funds
            </Button>
          </Link>
          <Link href="/services">
            <Button data-testid="button-new-order">
              <ShoppingCart className="mr-2 h-4 w-4" />
              New Order
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Balance"
          value={`$${balance.toFixed(2)}`}
          icon={Wallet}
          loading={isLoading}
        />
        <StatCard
          title="Total Spent"
          value={`$${totalSpent.toFixed(2)}`}
          icon={TrendingUp}
          loading={isLoading}
        />
        <StatCard
          title="Total Orders"
          value={stats?.totalOrders?.toString() || "0"}
          icon={ShoppingCart}
          loading={isLoading}
        />
        <StatCard
          title="Active Orders"
          value={stats?.activeOrders?.toString() || "0"}
          icon={Zap}
          loading={isLoading}
        />
      </div>

      {/* Quick Actions */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Recent SMM Orders */}
        <Card data-testid="card-recent-orders">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Recent SMM Orders</CardTitle>
            <Link href="/orders">
              <Button variant="ghost" size="sm" data-testid="link-view-all-orders">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : stats?.recentOrders && stats.recentOrders.length > 0 ? (
              <div className="space-y-3">
                {stats.recentOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    data-testid={`order-item-${order.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        Order #{order.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {order.quantity.toLocaleString()} units
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium">
                        ${parseFloat(order.price).toFixed(2)}
                      </span>
                      <OrderStatusBadge status={order.status} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">No orders yet</p>
                <Link href="/services">
                  <Button variant="ghost" size="sm" className="mt-2" data-testid="link-place-first-order">
                    Place your first order
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Popular Services */}
        <Card data-testid="card-popular-services">
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <CardTitle className="text-lg">Popular Services</CardTitle>
            <Link href="/services">
              <Button variant="ghost" size="sm" data-testid="link-browse-services">
                Browse All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {services && services.length > 0 ? (
              <div className="space-y-3">
                {services.slice(0, 5).map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover-elevate"
                    data-testid={`service-item-${service.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{service.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {service.platform} • {service.category}
                      </p>
                    </div>
                    <Badge variant="secondary">
                      ${parseFloat(service.rate).toFixed(2)}/1K
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Zap className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-sm text-muted-foreground">No services available</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="hover-elevate" data-testid="card-smm-services">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Zap className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">SMM Services</h3>
                <p className="text-sm text-muted-foreground">
                  Followers, likes, views & more
                </p>
              </div>
            </div>
            <Link href="/services">
              <Button variant="outline" className="w-full mt-4" data-testid="button-explore-services">
                Explore Services
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate" data-testid="card-account-store">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Account Store</h3>
                <p className="text-sm text-muted-foreground">
                  Premium aged accounts
                </p>
              </div>
            </div>
            <Link href="/accounts">
              <Button variant="outline" className="w-full mt-4" data-testid="button-browse-accounts">
                Browse Accounts
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="hover-elevate" data-testid="card-wallet-info">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                <Wallet className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold">Wallet</h3>
                <p className="text-sm text-muted-foreground">
                  Manage your balance
                </p>
              </div>
            </div>
            <Link href="/wallet">
              <Button variant="outline" className="w-full mt-4" data-testid="button-manage-wallet">
                Manage Wallet
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
