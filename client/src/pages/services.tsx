import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Search, Zap, ShoppingCart, Info, RefreshCw, Layers, Plus, Trash2 } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook, SiTelegram } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Service, Wallet } from "@shared/schema";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

const platformIcons: Record<string, React.ElementType> = {
  instagram: SiInstagram,
  tiktok: SiTiktok,
  youtube: SiYoutube,
  twitter: SiX,
  facebook: SiFacebook,
  telegram: SiTelegram,
};

const platformColors: Record<string, string> = {
  instagram: "text-pink-500",
  tiktok: "text-foreground",
  youtube: "text-red-500",
  twitter: "text-sky-500",
  facebook: "text-blue-500",
  telegram: "text-blue-400",
};

const orderSchema = z.object({
  link: z.string().url("Please enter a valid URL"),
  quantity: z.coerce.number().int().positive("Quantity must be a positive number"),
});

type OrderFormData = z.infer<typeof orderSchema>;

function ServiceCard({ service, onOrder }: { service: Service; onOrder: (service: Service) => void }) {
  const PlatformIcon = platformIcons[service.platform.toLowerCase()] || Zap;
  const platformColor = platformColors[service.platform.toLowerCase()] || "text-primary";

  return (
    <Card className="hover-elevate" data-testid={`service-card-${service.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <PlatformIcon className={`h-5 w-5 ${platformColor}`} />
            </div>
            <div>
              <Badge variant="secondary" className="text-xs mb-1">
                {service.category}
              </Badge>
              <h3 className="text-sm font-medium line-clamp-2" data-testid={`text-service-name-${service.id}`}>
                {service.name}
              </h3>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
          <span>Min: {service.min.toLocaleString()}</span>
          <span>Max: {service.max.toLocaleString()}</span>
        </div>

        {service.refillSupported && (
          <div className="flex items-center gap-1 text-xs text-green-500 mb-3">
            <RefreshCw className="h-3 w-3" />
            <span>Refill Available</span>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <span className="text-lg font-bold text-primary" data-testid={`text-service-rate-${service.id}`}>
              ${parseFloat(service.rate).toFixed(2)}
            </span>
            <span className="text-xs text-muted-foreground"> / 1K</span>
          </div>
          <Button size="sm" onClick={() => onOrder(service)} data-testid={`button-order-${service.id}`}>
            Order
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

interface BulkOrderItem {
  id: string;
  serviceId: string;
  link: string;
  quantity: number;
}

export default function Services() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = useState(false);
  const [bulkOrders, setBulkOrders] = useState<BulkOrderItem[]>([
    { id: crypto.randomUUID(), serviceId: "", link: "", quantity: 1000 }
  ]);

  const { data: services, isLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const { data: wallet } = useQuery<Wallet>({
    queryKey: ["/api/wallet"],
  });

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderSchema),
    defaultValues: {
      link: "",
      quantity: 1000,
    },
  });

  const orderMutation = useMutation({
    mutationFn: async (data: OrderFormData & { serviceId: string }) => {
      return apiRequest("POST", "/api/orders", data);
    },
    onSuccess: () => {
      toast({
        title: "Order Placed!",
        description: "Your order has been submitted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setOrderDialogOpen(false);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Order Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const bulkOrderMutation = useMutation({
    mutationFn: async (orders: { serviceId: string; link: string; quantity: number }[]) => {
      return apiRequest("POST", "/api/orders/bulk", { orders });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Bulk Order Placed!",
        description: data.message || `Successfully created ${bulkOrders.length} orders`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setBulkDialogOpen(false);
      setBulkOrders([{ id: crypto.randomUUID(), serviceId: "", link: "", quantity: 1000 }]);
    },
    onError: (error: Error) => {
      toast({
        title: "Bulk Order Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const addBulkOrderRow = () => {
    setBulkOrders([...bulkOrders, { id: crypto.randomUUID(), serviceId: "", link: "", quantity: 1000 }]);
  };

  const removeBulkOrderRow = (id: string) => {
    if (bulkOrders.length > 1) {
      setBulkOrders(bulkOrders.filter(o => o.id !== id));
    }
  };

  const updateBulkOrder = (id: string, field: keyof BulkOrderItem, value: string | number) => {
    setBulkOrders(bulkOrders.map(o => o.id === id ? { ...o, [field]: value } : o));
  };

  const calculateBulkTotal = () => {
    return bulkOrders.reduce((total, order) => {
      const service = services?.find(s => s.id === order.serviceId);
      if (service && order.quantity > 0) {
        return total + (order.quantity / 1000) * parseFloat(service.rate);
      }
      return total;
    }, 0);
  };

  const isValidBulkOrder = () => {
    return bulkOrders.every(order => {
      const service = services?.find(s => s.id === order.serviceId);
      if (!service) return false;
      if (!order.link || order.link.trim() === "") return false;
      try {
        new URL(order.link);
      } catch {
        return false;
      }
      return order.quantity >= service.min && order.quantity <= service.max;
    });
  };

  const getValidationErrors = () => {
    const errors: string[] = [];
    bulkOrders.forEach((order, index) => {
      const service = services?.find(s => s.id === order.serviceId);
      if (!service) {
        errors.push(`Order #${index + 1}: Please select a service`);
        return;
      }
      if (!order.link || order.link.trim() === "") {
        errors.push(`Order #${index + 1}: Please enter a link`);
        return;
      }
      try {
        new URL(order.link);
      } catch {
        errors.push(`Order #${index + 1}: Link must be a valid URL (e.g., https://instagram.com/...)`);
        return;
      }
      if (order.quantity < service.min || order.quantity > service.max) {
        errors.push(`Order #${index + 1}: Quantity must be between ${service.min} and ${service.max}`);
      }
    });
    return errors;
  };

  const handleBulkSubmit = () => {
    const orders = bulkOrders.map(({ serviceId, link, quantity }) => ({ serviceId, link, quantity }));
    bulkOrderMutation.mutate(orders);
  };

  const platforms = services
    ? ["all", ...Array.from(new Set(services.map((s) => s.platform.toLowerCase())))]
    : ["all"];

  const filteredServices = services?.filter((service) => {
    const matchesSearch = service.name.toLowerCase().includes(search.toLowerCase()) ||
      service.category.toLowerCase().includes(search.toLowerCase());
    const matchesPlatform = selectedPlatform === "all" || 
      service.platform.toLowerCase() === selectedPlatform;
    return matchesSearch && matchesPlatform && service.isActive;
  });

  const categories = filteredServices
    ? Array.from(new Set(filteredServices.map((s) => s.category)))
    : [];

  const handleOrder = (service: Service) => {
    setSelectedService(service);
    form.setValue("quantity", service.min);
    setOrderDialogOpen(true);
  };

  const onSubmit = (data: OrderFormData) => {
    if (!selectedService) return;
    orderMutation.mutate({ ...data, serviceId: selectedService.id });
  };

  const quantity = form.watch("quantity") || 0;
  const estimatedCost = selectedService
    ? (quantity / 1000) * parseFloat(selectedService.rate)
    : 0;
  const balance = wallet?.balance ? parseFloat(wallet.balance) : 0;
  const hasEnoughBalance = balance >= estimatedCost;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">SMM Services</h1>
        <p className="text-muted-foreground">
          Browse and order from our collection of social media services.
        </p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-services"
          />
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            onClick={() => setBulkDialogOpen(true)}
            data-testid="button-bulk-order"
          >
            <Layers className="mr-2 h-4 w-4" />
            Bulk Order
          </Button>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Balance:</span>
            <span className="font-semibold text-foreground" data-testid="text-balance">
              ${balance.toFixed(2)}
            </span>
          </div>
        </div>
      </div>

      {/* Platform Tabs */}
      <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
        <TabsList className="flex-wrap h-auto gap-1">
          {platforms.map((platform) => {
            const Icon = platform === "all" ? Zap : platformIcons[platform] || Zap;
            const color = platform === "all" ? "text-primary" : platformColors[platform] || "text-primary";
            return (
              <TabsTrigger
                key={platform}
                value={platform}
                className="gap-2"
                data-testid={`tab-platform-${platform}`}
              >
                <Icon className={`h-4 w-4 ${color}`} />
                <span className="capitalize">{platform}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value={selectedPlatform} className="mt-6">
          {isLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-10 w-10 rounded-lg mb-3" />
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-4 w-1/2 mb-4" />
                    <Skeleton className="h-9 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredServices && filteredServices.length > 0 ? (
            <div className="space-y-8">
              {categories.map((category) => {
                const categoryServices = filteredServices.filter(
                  (s) => s.category === category
                );
                if (categoryServices.length === 0) return null;

                return (
                  <div key={category}>
                    <h2 className="text-lg font-semibold mb-4" data-testid={`text-category-${category}`}>{category}</h2>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {categoryServices.map((service) => (
                        <ServiceCard
                          key={service.id}
                          service={service}
                          onOrder={handleOrder}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Zap className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No services found</h3>
              <p className="text-sm text-muted-foreground">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Order Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-place-order">
          <DialogHeader>
            <DialogTitle>Place Order</DialogTitle>
            <DialogDescription>
              {selectedService?.name}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="link"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Link</FormLabel>
                    <FormControl>
                      <Input placeholder="https://..." {...field} data-testid="input-order-link" />
                    </FormControl>
                    <FormDescription>
                      Enter the link to your post or profile
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={selectedService?.min}
                        max={selectedService?.max}
                        {...field}
                        data-testid="input-order-quantity"
                      />
                    </FormControl>
                    <FormDescription>
                      Min: {selectedService?.min.toLocaleString()} | Max:{" "}
                      {selectedService?.max.toLocaleString()}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Card className="bg-muted/50">
                <CardContent className="p-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Rate</span>
                    <span>${parseFloat(selectedService?.rate || "0").toFixed(4)}/1K</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Quantity</span>
                    <span>{quantity.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-medium pt-2 border-t">
                    <span>Total</span>
                    <span className="text-primary" data-testid="text-order-total">${estimatedCost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Your Balance</span>
                    <span className={hasEnoughBalance ? "text-green-500" : "text-destructive"}>
                      ${balance.toFixed(2)}
                    </span>
                  </div>
                </CardContent>
              </Card>

              {!hasEnoughBalance && (
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <Info className="h-4 w-4" />
                  <span>Insufficient balance. Please add funds to your wallet.</span>
                </div>
              )}

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOrderDialogOpen(false)}
                  data-testid="button-cancel-order"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!hasEnoughBalance || orderMutation.isPending}
                  data-testid="button-confirm-order"
                >
                  {orderMutation.isPending ? (
                    <>
                      <Zap className="mr-2 h-4 w-4 animate-pulse" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="mr-2 h-4 w-4" />
                      Place Order
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Bulk Order Dialog */}
      <Dialog open={bulkDialogOpen} onOpenChange={setBulkDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh]" data-testid="dialog-bulk-order">
          <DialogHeader>
            <DialogTitle>Bulk Order</DialogTitle>
            <DialogDescription>
              Create multiple orders at once. Add services, links, and quantities below.
            </DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-[400px] pr-4">
            <div className="space-y-4">
              {bulkOrders.map((order, index) => {
                const selectedService = services?.find(s => s.id === order.serviceId);
                const PlatformIcon = selectedService 
                  ? platformIcons[selectedService.platform.toLowerCase()] || Zap 
                  : Zap;
                const orderCost = selectedService && order.quantity > 0
                  ? (order.quantity / 1000) * parseFloat(selectedService.rate)
                  : 0;

                return (
                  <Card key={order.id} className="p-4" data-testid={`bulk-order-row-${index}`}>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Order #{index + 1}</span>
                        {bulkOrders.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeBulkOrderRow(order.id)}
                            data-testid={`button-remove-order-${index}`}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-3">
                        <div>
                          <label className="text-sm text-muted-foreground mb-1 block">Service</label>
                          <Select
                            value={order.serviceId}
                            onValueChange={(value) => updateBulkOrder(order.id, "serviceId", value)}
                          >
                            <SelectTrigger data-testid={`select-service-${index}`}>
                              <SelectValue placeholder="Select a service" />
                            </SelectTrigger>
                            <SelectContent>
                              {services?.filter(s => s.isActive).map((service) => {
                                const Icon = platformIcons[service.platform.toLowerCase()] || Zap;
                                return (
                                  <SelectItem key={service.id} value={service.id}>
                                    <div className="flex items-center gap-2">
                                      <Icon className="h-4 w-4" />
                                      <span className="truncate">{service.name}</span>
                                      <span className="text-muted-foreground">
                                        (${parseFloat(service.rate).toFixed(2)}/1K)
                                      </span>
                                    </div>
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-sm text-muted-foreground mb-1 block">Link</label>
                            <Input
                              placeholder="https://..."
                              value={order.link}
                              onChange={(e) => updateBulkOrder(order.id, "link", e.target.value)}
                              data-testid={`input-bulk-link-${index}`}
                            />
                          </div>
                          <div>
                            <label className="text-sm text-muted-foreground mb-1 block">
                              Quantity {selectedService && `(${selectedService.min}-${selectedService.max})`}
                            </label>
                            <Input
                              type="number"
                              min={selectedService?.min || 1}
                              max={selectedService?.max || 100000}
                              value={order.quantity}
                              onChange={(e) => updateBulkOrder(order.id, "quantity", parseInt(e.target.value) || 0)}
                              data-testid={`input-bulk-quantity-${index}`}
                            />
                          </div>
                        </div>

                        {selectedService && (
                          <div className="flex justify-between text-sm pt-2 border-t">
                            <span className="text-muted-foreground">Order Cost:</span>
                            <span className="font-medium">${orderCost.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </ScrollArea>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={addBulkOrderRow}
            disabled={bulkOrders.length >= 100}
            data-testid="button-add-order-row"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Another Order
          </Button>

          <Card className="bg-muted/50">
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Total Orders</span>
                <span>{bulkOrders.length}</span>
              </div>
              <div className="flex justify-between font-medium pt-2 border-t">
                <span>Total Cost</span>
                <span className="text-primary" data-testid="text-bulk-total">
                  ${calculateBulkTotal().toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Your Balance</span>
                <span className={balance >= calculateBulkTotal() ? "text-green-500" : "text-destructive"}>
                  ${balance.toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>

          {!isValidBulkOrder() && (
            <div className="space-y-1">
              {getValidationErrors().map((error, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-destructive">
                  <Info className="h-4 w-4 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              ))}
            </div>
          )}

          {isValidBulkOrder() && balance < calculateBulkTotal() && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <Info className="h-4 w-4" />
              <span>Insufficient balance. Please add funds to your wallet.</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkDialogOpen(false)}
              data-testid="button-cancel-bulk"
            >
              Cancel
            </Button>
            <Button
              onClick={handleBulkSubmit}
              disabled={!isValidBulkOrder() || balance < calculateBulkTotal() || bulkOrderMutation.isPending}
              data-testid="button-submit-bulk"
            >
              {bulkOrderMutation.isPending ? (
                <>
                  <Zap className="mr-2 h-4 w-4 animate-pulse" />
                  Processing...
                </>
              ) : (
                <>
                  <Layers className="mr-2 h-4 w-4" />
                  Place {bulkOrders.length} Orders
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
