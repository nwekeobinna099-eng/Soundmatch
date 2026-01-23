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
import { Search, Zap, ShoppingCart, Info, RefreshCw } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook, SiTelegram } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Service, Wallet } from "@shared/schema";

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

export default function Services() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);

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

  const platforms = services
    ? ["all", ...new Set(services.map((s) => s.platform.toLowerCase()))]
    : ["all"];

  const filteredServices = services?.filter((service) => {
    const matchesSearch = service.name.toLowerCase().includes(search.toLowerCase()) ||
      service.category.toLowerCase().includes(search.toLowerCase());
    const matchesPlatform = selectedPlatform === "all" || 
      service.platform.toLowerCase() === selectedPlatform;
    return matchesSearch && matchesPlatform && service.isActive;
  });

  const categories = filteredServices
    ? [...new Set(filteredServices.map((s) => s.category))]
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
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span>Balance:</span>
          <span className="font-semibold text-foreground" data-testid="text-balance">
            ${balance.toFixed(2)}
          </span>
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
    </div>
  );
}
