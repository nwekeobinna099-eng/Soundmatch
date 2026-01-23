import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Users, Shield, Globe, ShoppingCart, Clock, Info } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook, SiTelegram } from "react-icons/si";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Account, AccountCategory, Wallet } from "@shared/schema";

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

interface AccountWithCategory extends Account {
  category?: AccountCategory;
}

function AccountCard({
  account,
  category,
  onPurchase,
}: {
  account: Account;
  category?: AccountCategory;
  onPurchase: (account: Account) => void;
}) {
  const platform = category?.platform?.toLowerCase() || "instagram";
  const PlatformIcon = platformIcons[platform] || Users;
  const platformColor = platformColors[platform] || "text-primary";

  return (
    <Card className="hover-elevate" data-testid={`account-card-${account.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <PlatformIcon className={`h-6 w-6 ${platformColor}`} />
            </div>
            <div>
              <h3 className="font-medium" data-testid={`text-account-username-${account.id}`}>
                @{account.username}
              </h3>
              <p className="text-xs text-muted-foreground">
                {category?.name || "Account"}
              </p>
            </div>
          </div>
          <Badge variant="outline" className="text-green-500 border-green-500/50">
            Available
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="text-center p-2 rounded-lg bg-muted/50">
            <p className="text-lg font-bold" data-testid={`text-followers-${account.id}`}>
              {(account.followers || 0).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Followers</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/50">
            <p className="text-lg font-bold">
              {(account.following || 0).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Following</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-muted/50">
            <p className="text-lg font-bold">
              {(account.posts || 0).toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">Posts</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
          {account.country && (
            <span className="flex items-center gap-1">
              <Globe className="h-3 w-3" />
              {account.country}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {account.warrantyHours}h warranty
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <span className="text-xl font-bold text-primary" data-testid={`text-price-${account.id}`}>
              ${parseFloat(account.price).toFixed(2)}
            </span>
          </div>
          <Button onClick={() => onPurchase(account)} data-testid={`button-purchase-${account.id}`}>
            <ShoppingCart className="mr-2 h-4 w-4" />
            Purchase
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Accounts() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [selectedPlatform, setSelectedPlatform] = useState("all");
  const [sortBy, setSortBy] = useState("price-low");
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
  const [purchaseDialogOpen, setPurchaseDialogOpen] = useState(false);

  const { data: accounts, isLoading: accountsLoading } = useQuery<AccountWithCategory[]>({
    queryKey: ["/api/accounts"],
  });

  const { data: categories } = useQuery<AccountCategory[]>({
    queryKey: ["/api/account-categories"],
  });

  const { data: wallet } = useQuery<Wallet>({
    queryKey: ["/api/wallet"],
  });

  const purchaseMutation = useMutation({
    mutationFn: async (accountId: string) => {
      return apiRequest("POST", "/api/account-orders", { accountId });
    },
    onSuccess: () => {
      toast({
        title: "Purchase Successful!",
        description: "Your account has been purchased. Check your orders for credentials.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/account-orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setPurchaseDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Purchase Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const platforms = categories
    ? ["all", ...new Set(categories.map((c) => c.platform.toLowerCase()))]
    : ["all"];

  const getCategoryForAccount = (account: Account) => {
    return categories?.find((c) => c.id === account.categoryId);
  };

  const filteredAccounts = accounts?.filter((account) => {
    if (account.status !== "available") return false;
    const category = getCategoryForAccount(account);
    const matchesSearch = account.username.toLowerCase().includes(search.toLowerCase());
    const matchesPlatform = selectedPlatform === "all" ||
      category?.platform?.toLowerCase() === selectedPlatform;
    return matchesSearch && matchesPlatform;
  });

  const sortedAccounts = filteredAccounts?.sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return parseFloat(a.price) - parseFloat(b.price);
      case "price-high":
        return parseFloat(b.price) - parseFloat(a.price);
      case "followers-high":
        return (b.followers || 0) - (a.followers || 0);
      case "followers-low":
        return (a.followers || 0) - (b.followers || 0);
      default:
        return 0;
    }
  });

  const handlePurchase = (account: Account) => {
    setSelectedAccount(account);
    setPurchaseDialogOpen(true);
  };

  const confirmPurchase = () => {
    if (!selectedAccount) return;
    purchaseMutation.mutate(selectedAccount.id);
  };

  const balance = wallet?.balance ? parseFloat(wallet.balance) : 0;
  const accountPrice = selectedAccount ? parseFloat(selectedAccount.price) : 0;
  const hasEnoughBalance = balance >= accountPrice;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Account Marketplace</h1>
        <p className="text-muted-foreground">
          Browse and purchase premium social media accounts.
        </p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by username..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            data-testid="input-search-accounts"
          />
        </div>
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[180px]" data-testid="select-sort">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="price-low">Price: Low to High</SelectItem>
            <SelectItem value="price-high">Price: High to Low</SelectItem>
            <SelectItem value="followers-high">Followers: High to Low</SelectItem>
            <SelectItem value="followers-low">Followers: Low to High</SelectItem>
          </SelectContent>
        </Select>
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
            const Icon = platform === "all" ? Users : platformIcons[platform] || Users;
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
          {accountsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <Skeleton className="h-12 w-12 rounded-full" />
                      <div>
                        <Skeleton className="h-4 w-24 mb-2" />
                        <Skeleton className="h-3 w-16" />
                      </div>
                    </div>
                    <Skeleton className="h-20 w-full mb-4" />
                    <Skeleton className="h-9 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : sortedAccounts && sortedAccounts.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {sortedAccounts.map((account) => (
                <AccountCard
                  key={account.id}
                  account={account}
                  category={getCategoryForAccount(account)}
                  onPurchase={handlePurchase}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Users className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No accounts available</h3>
              <p className="text-sm text-muted-foreground">
                Check back later for new inventory.
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Purchase Dialog */}
      <Dialog open={purchaseDialogOpen} onOpenChange={setPurchaseDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-purchase-account">
          <DialogHeader>
            <DialogTitle>Confirm Purchase</DialogTitle>
            <DialogDescription>
              You are about to purchase @{selectedAccount?.username}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <Card className="bg-muted/50">
              <CardContent className="p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Account</span>
                  <span className="font-medium">@{selectedAccount?.username}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Followers</span>
                  <span>{(selectedAccount?.followers || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Warranty</span>
                  <span>{selectedAccount?.warrantyHours}h</span>
                </div>
                <div className="flex justify-between font-medium pt-2 border-t">
                  <span>Price</span>
                  <span className="text-primary" data-testid="text-purchase-price">
                    ${accountPrice.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Your Balance</span>
                  <span className={hasEnoughBalance ? "text-green-500" : "text-destructive"}>
                    ${balance.toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-primary/10 text-sm">
              <Shield className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Warranty Included</p>
                <p className="text-muted-foreground text-xs">
                  This account comes with a {selectedAccount?.warrantyHours}-hour warranty. 
                  If there are any issues, you can request a replacement.
                </p>
              </div>
            </div>

            {!hasEnoughBalance && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <Info className="h-4 w-4" />
                <span>Insufficient balance. Please add funds to your wallet.</span>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setPurchaseDialogOpen(false)}
              data-testid="button-cancel-purchase"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmPurchase}
              disabled={!hasEnoughBalance || purchaseMutation.isPending}
              data-testid="button-confirm-purchase"
            >
              {purchaseMutation.isPending ? "Processing..." : "Confirm Purchase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
