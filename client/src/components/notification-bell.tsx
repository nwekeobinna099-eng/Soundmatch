import { useState, useEffect } from "react";
import { Bell, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Order, AccountOrder } from "@shared/schema";

interface Notification {
  id: string;
  type: "order" | "account_order";
  title: string;
  message: string;
  status: string;
  createdAt: Date;
  isPositive: boolean;
}

const CLEARED_NOTIFICATIONS_KEY = "smm_cleared_notifications";

export function NotificationBell() {
  const [clearedIds, setClearedIds] = useState<Set<string>>(() => {
    const stored = localStorage.getItem(CLEARED_NOTIFICATIONS_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  });

  const { data: orders = [] } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
  });

  const { data: accountOrders = [] } = useQuery<AccountOrder[]>({
    queryKey: ["/api/account-orders"],
  });

  useEffect(() => {
    localStorage.setItem(CLEARED_NOTIFICATIONS_KEY, JSON.stringify(Array.from(clearedIds)));
  }, [clearedIds]);

  const allNotifications: Notification[] = [
    ...orders
      .filter((o) => o.status === "completed" || o.status === "canceled" || o.status === "failed")
      .slice(0, 5)
      .map((o) => ({
        id: `order-${o.id}`,
        type: "order" as const,
        title: "SMM Order Update",
        message: `Order #${o.id.slice(0, 8)} is ${o.status}`,
        status: o.status,
        createdAt: o.createdAt ? new Date(o.createdAt) : new Date(),
        isPositive: o.status === "completed",
      })),
    ...accountOrders
      .filter((o) => o.status === "delivered" || o.status === "refunded")
      .slice(0, 5)
      .map((o) => ({
        id: `account-${o.id}`,
        type: "account_order" as const,
        title: "Account Purchase Update",
        message: `Purchase #${o.id.slice(0, 8)} is ${o.status}`,
        status: o.status,
        createdAt: o.createdAt ? new Date(o.createdAt) : new Date(),
        isPositive: o.status === "delivered",
      })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 10);

  const notifications = allNotifications.filter((n) => !clearedIds.has(n.id));
  const updateCount = notifications.length;

  const handleClearAll = () => {
    const newIds = new Set(Array.from(clearedIds));
    allNotifications.forEach((n) => newIds.add(n.id));
    setClearedIds(newIds);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          size="icon" 
          variant="ghost" 
          className="relative"
          data-testid="button-notifications"
        >
          <Bell className="h-5 w-5" />
          {updateCount > 0 && (
            <span 
              className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground"
              data-testid="badge-notification-count"
            >
              {updateCount > 9 ? "9+" : updateCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between gap-4 border-b p-3">
          <h4 className="font-semibold" data-testid="text-notifications-title">Recent Updates</h4>
          <div className="flex items-center gap-2">
            {updateCount > 0 && (
              <>
                <Badge variant="secondary" data-testid="badge-update-count">
                  {updateCount}
                </Badge>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleClearAll}
                  className="h-7 px-2 text-xs"
                  data-testid="button-clear-notifications"
                >
                  <X className="h-3 w-3 mr-1" />
                  Clear
                </Button>
              </>
            )}
          </div>
        </div>
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-muted-foreground" data-testid="empty-notifications">
              <Bell className="h-8 w-8 mb-2 opacity-50" />
              <p className="text-sm" data-testid="text-no-notifications">No recent updates</p>
            </div>
          ) : (
            <div className="divide-y" data-testid="notification-list">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="flex gap-3 p-3"
                  data-testid={`notification-item-${notification.id}`}
                >
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium" data-testid={`notification-title-${notification.id}`}>
                      {notification.title}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`notification-message-${notification.id}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`notification-date-${notification.id}`}>
                      {notification.createdAt.toLocaleDateString()}
                    </p>
                  </div>
                  <Badge
                    variant={notification.isPositive ? "default" : "destructive"}
                    className="h-fit"
                    data-testid={`notification-status-${notification.id}`}
                  >
                    {notification.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
