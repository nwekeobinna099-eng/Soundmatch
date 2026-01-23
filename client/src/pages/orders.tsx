import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import {
  Zap,
  Users,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Order, AccountOrder, Service, Account } from "@shared/schema";

interface OrderWithService extends Order {
  service?: Service;
}

interface AccountOrderWithAccount extends AccountOrder {
  account?: Account & { category?: { name: string; platform: string } };
}

const statusConfig: Record<
  string,
  { variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType; color: string }
> = {
  pending: { variant: "secondary", icon: Clock, color: "text-yellow-500" },
  in_progress: { variant: "default", icon: Zap, color: "text-blue-500" },
  completed: { variant: "outline", icon: CheckCircle, color: "text-green-500" },
  partial: { variant: "secondary", icon: AlertCircle, color: "text-orange-500" },
  canceled: { variant: "destructive", icon: XCircle, color: "text-red-500" },
  failed: { variant: "destructive", icon: XCircle, color: "text-red-500" },
  delivered: { variant: "outline", icon: CheckCircle, color: "text-green-500" },
  refunded: { variant: "secondary", icon: AlertCircle, color: "text-orange-500" },
  replaced: { variant: "secondary", icon: AlertCircle, color: "text-orange-500" },
};

function OrderStatusBadge({ status }: { status: string }) {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className="gap-1" data-testid={`badge-status-${status}`}>
      <Icon className={`h-3 w-3 ${config.color}`} />
      <span className="capitalize">{status.replace("_", " ")}</span>
    </Badge>
  );
}

function SMMOrdersTable({ orders, isLoading }: { orders?: OrderWithService[]; isLoading: boolean }) {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Order ID copied to clipboard" });
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="text-center py-12">
        <Zap className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium mb-2">No SMM orders yet</h3>
        <p className="text-sm text-muted-foreground">
          Your SMM service orders will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Order ID</TableHead>
            <TableHead>Service</TableHead>
            <TableHead>Quantity</TableHead>
            <TableHead>Price</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Date</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id} data-testid={`smm-order-row-${order.id}`}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {order.id.slice(0, 8)}
                  </code>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => copyToClipboard(order.id)}
                    data-testid={`button-copy-order-${order.id}`}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                </div>
              </TableCell>
              <TableCell>
                <div className="max-w-[200px]">
                  <p className="text-sm font-medium truncate">
                    {order.service?.name || "Unknown Service"}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {order.link}
                  </p>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-sm">{order.quantity.toLocaleString()}</span>
                {order.remains !== null && order.remains > 0 && (
                  <span className="text-xs text-muted-foreground ml-1">
                    ({order.remains.toLocaleString()} remaining)
                  </span>
                )}
              </TableCell>
              <TableCell>
                <span className="font-medium">${parseFloat(order.price).toFixed(2)}</span>
              </TableCell>
              <TableCell>
                <OrderStatusBadge status={order.status} />
              </TableCell>
              <TableCell>
                <span className="text-sm text-muted-foreground">
                  {order.createdAt ? format(new Date(order.createdAt), "MMM d, yyyy") : "N/A"}
                </span>
              </TableCell>
              <TableCell>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  asChild
                  data-testid={`button-view-link-${order.id}`}
                >
                  <a href={order.link} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function AccountOrdersTable({
  orders,
  isLoading,
}: {
  orders?: AccountOrderWithAccount[];
  isLoading: boolean;
}) {
  const { toast } = useToast();
  const [selectedOrder, setSelectedOrder] = useState<AccountOrderWithAccount | null>(null);
  const [showCredentials, setShowCredentials] = useState(false);
  const [credentialsDialogOpen, setCredentialsDialogOpen] = useState(false);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: `${label} copied to clipboard` });
  };

  const viewCredentials = (order: AccountOrderWithAccount) => {
    setSelectedOrder(order);
    setShowCredentials(false);
    setCredentialsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (!orders || orders.length === 0) {
    return (
      <div className="text-center py-12">
        <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium mb-2">No account orders yet</h3>
        <p className="text-sm text-muted-foreground">
          Your account purchases will appear here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order ID</TableHead>
              <TableHead>Account</TableHead>
              <TableHead>Platform</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id} data-testid={`account-order-row-${order.id}`}>
                <TableCell>
                  <code className="text-xs bg-muted px-2 py-1 rounded">
                    {order.id.slice(0, 8)}
                  </code>
                </TableCell>
                <TableCell>
                  <span className="font-medium">@{order.account?.username || "Unknown"}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="capitalize">
                    {order.account?.category?.platform || "Unknown"}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="font-medium">${parseFloat(order.price).toFixed(2)}</span>
                </TableCell>
                <TableCell>
                  <OrderStatusBadge status={order.status} />
                </TableCell>
                <TableCell>
                  <span className="text-sm text-muted-foreground">
                    {order.createdAt ? format(new Date(order.createdAt), "MMM d, yyyy") : "N/A"}
                  </span>
                </TableCell>
                <TableCell>
                  {order.status === "delivered" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => viewCredentials(order)}
                      data-testid={`button-view-credentials-${order.id}`}
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      View
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Credentials Dialog */}
      <Dialog open={credentialsDialogOpen} onOpenChange={setCredentialsDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-credentials">
          <DialogHeader>
            <DialogTitle>Account Credentials</DialogTitle>
            <DialogDescription>
              @{selectedOrder?.account?.username}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Username</p>
                <p className="font-medium" data-testid="text-credential-username">
                  {selectedOrder?.account?.username}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => copyToClipboard(selectedOrder?.account?.username || "", "Username")}
                data-testid="button-copy-username"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1">Password</p>
                <p className="font-medium font-mono" data-testid="text-credential-password">
                  {showCredentials ? "••••••••" : "••••••••"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCredentials(!showCredentials)}
                  data-testid="button-toggle-password"
                >
                  {showCredentials ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => copyToClipboard("password123", "Password")}
                  data-testid="button-copy-password"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {selectedOrder?.account?.email && (
              <>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Email</p>
                    <p className="font-medium" data-testid="text-credential-email">
                      {selectedOrder.account.email}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => copyToClipboard(selectedOrder.account?.email || "", "Email")}
                    data-testid="button-copy-email"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {selectedOrder?.warrantyExpiresAt && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground p-3 rounded-lg bg-primary/10">
                <Clock className="h-4 w-4 text-primary" />
                <span>
                  Warranty expires:{" "}
                  {format(new Date(selectedOrder.warrantyExpiresAt), "MMM d, yyyy h:mm a")}
                </span>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function Orders() {
  const [tab, setTab] = useState("smm");

  const { data: smmOrders, isLoading: smmLoading } = useQuery<OrderWithService[]>({
    queryKey: ["/api/orders"],
  });

  const { data: accountOrders, isLoading: accountLoading } = useQuery<AccountOrderWithAccount[]>({
    queryKey: ["/api/account-orders"],
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Orders</h1>
        <p className="text-muted-foreground">
          Track and manage all your orders in one place.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="stat-total-smm">
                  {smmOrders?.length || 0}
                </p>
                <p className="text-xs text-muted-foreground">SMM Orders</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                <CheckCircle className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="stat-completed-smm">
                  {smmOrders?.filter((o) => o.status === "completed").length || 0}
                </p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                <Users className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="stat-total-accounts">
                  {accountOrders?.length || 0}
                </p>
                <p className="text-xs text-muted-foreground">Account Purchases</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
                <Clock className="h-5 w-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold" data-testid="stat-pending">
                  {(smmOrders?.filter((o) => o.status === "pending" || o.status === "in_progress").length || 0) +
                    (accountOrders?.filter((o) => o.status === "pending").length || 0)}
                </p>
                <p className="text-xs text-muted-foreground">In Progress</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Orders Tabs */}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="smm" className="gap-2" data-testid="tab-smm-orders">
            <Zap className="h-4 w-4" />
            SMM Orders
            {smmOrders && smmOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {smmOrders.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="accounts" className="gap-2" data-testid="tab-account-orders">
            <Users className="h-4 w-4" />
            Account Orders
            {accountOrders && accountOrders.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {accountOrders.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="smm" className="mt-6">
          <SMMOrdersTable orders={smmOrders} isLoading={smmLoading} />
        </TabsContent>

        <TabsContent value="accounts" className="mt-6">
          <AccountOrdersTable orders={accountOrders} isLoading={accountLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
