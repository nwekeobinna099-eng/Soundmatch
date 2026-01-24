import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Search, Plus, Edit, Trash2, Users } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook, SiTelegram } from "react-icons/si";
import type { Account, AccountCategory } from "@shared/schema";

interface AccountWithCategory extends Account {
  category?: AccountCategory;
}

const platformIcons: Record<string, React.ElementType> = {
  instagram: SiInstagram,
  tiktok: SiTiktok,
  youtube: SiYoutube,
  twitter: SiX,
  facebook: SiFacebook,
  telegram: SiTelegram,
};

const statusColors: Record<string, string> = {
  available: "bg-green-500/20 text-green-500 border-green-500/30",
  sold: "bg-blue-500/20 text-blue-500 border-blue-500/30",
  replaced: "bg-yellow-500/20 text-yellow-500 border-yellow-500/30",
  reserved: "bg-purple-500/20 text-purple-500 border-purple-500/30",
};

export default function AdminAccounts() {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountWithCategory | null>(null);
  const [formData, setFormData] = useState({
    categoryId: "",
    username: "",
    passwordEncrypted: "",
    email: "",
    emailPasswordEncrypted: "",
    country: "",
    followers: "0",
    following: "0",
    posts: "0",
    price: "",
    warrantyHours: "24",
    status: "available",
  });

  const { data: accounts = [], isLoading } = useQuery<AccountWithCategory[]>({
    queryKey: ["/api/admin/accounts"],
  });

  const { data: categories = [] } = useQuery<AccountCategory[]>({
    queryKey: ["/api/account-categories"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/admin/accounts", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      closeDialog();
      toast({
        title: "Success",
        description: "Account created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create account",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return apiRequest("PATCH", `/api/admin/accounts/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      closeDialog();
      toast({
        title: "Success",
        description: "Account updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update account",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/accounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/accounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      toast({
        title: "Success",
        description: "Account deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete account",
        variant: "destructive",
      });
    },
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingAccount(null);
    setFormData({
      categoryId: "",
      username: "",
      passwordEncrypted: "",
      email: "",
      emailPasswordEncrypted: "",
      country: "",
      followers: "0",
      following: "0",
      posts: "0",
      price: "",
      warrantyHours: "24",
      status: "available",
    });
  };

  const openEditDialog = (account: AccountWithCategory) => {
    setEditingAccount(account);
    setFormData({
      categoryId: account.categoryId,
      username: account.username,
      passwordEncrypted: account.passwordEncrypted,
      email: account.email || "",
      emailPasswordEncrypted: account.emailPasswordEncrypted || "",
      country: account.country || "",
      followers: account.followers?.toString() || "0",
      following: account.following?.toString() || "0",
      posts: account.posts?.toString() || "0",
      price: account.price,
      warrantyHours: account.warrantyHours.toString(),
      status: account.status,
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    const data = {
      ...formData,
      followers: parseInt(formData.followers),
      following: parseInt(formData.following),
      posts: parseInt(formData.posts),
      warrantyHours: parseInt(formData.warrantyHours),
    };

    if (editingAccount) {
      updateMutation.mutate({ id: editingAccount.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredAccounts = accounts.filter((account) => {
    const matchesSearch =
      account.username.toLowerCase().includes(search.toLowerCase()) ||
      account.email?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === "all" || account.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-admin-accounts-title">Account Inventory</h1>
          <p className="text-muted-foreground">Manage social media accounts for sale</p>
        </div>
        <Button onClick={() => setDialogOpen(true)} data-testid="button-add-account">
          <Plus className="h-4 w-4 mr-2" />
          Add Account
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
          <CardTitle>All Accounts ({accounts.length})</CardTitle>
          <div className="flex items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40" data-testid="select-status-filter">
                <SelectValue placeholder="Filter status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="available">Available</SelectItem>
                <SelectItem value="sold">Sold</SelectItem>
                <SelectItem value="replaced">Replaced</SelectItem>
                <SelectItem value="reserved">Reserved</SelectItem>
              </SelectContent>
            </Select>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search accounts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                data-testid="input-search-accounts"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Account</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Followers</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Warranty</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAccounts.map((account) => {
                    const platform = account.category?.platform || "";
                    const PlatformIcon = platformIcons[platform] || null;

                    return (
                      <TableRow key={account.id} data-testid={`row-account-${account.id}`}>
                        <TableCell>
                          <span className="font-medium">@{account.username}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {PlatformIcon && <PlatformIcon className="h-4 w-4" />}
                            <span className="capitalize">{platform}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {account.category?.name || "Unknown"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Users className="h-3 w-3 text-muted-foreground" />
                            {(account.followers || 0).toLocaleString()}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium text-green-500">
                          ${account.price}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {account.warrantyHours}h
                        </TableCell>
                        <TableCell>
                          <Badge className={statusColors[account.status] || ""}>
                            {account.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(account)}
                              data-testid={`button-edit-${account.id}`}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => deleteMutation.mutate(account.id)}
                              disabled={deleteMutation.isPending}
                              data-testid={`button-delete-${account.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAccount ? "Edit Account" : "Add New Account"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={formData.categoryId}
                onValueChange={(v) => setFormData({ ...formData, categoryId: v })}
              >
                <SelectTrigger data-testid="select-account-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name} ({cat.platform})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Username</Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="username"
                  data-testid="input-account-username"
                />
              </div>
              <div className="space-y-2">
                <Label>Password</Label>
                <Input
                  type="password"
                  value={formData.passwordEncrypted}
                  onChange={(e) => setFormData({ ...formData, passwordEncrypted: e.target.value })}
                  placeholder="Account password"
                  data-testid="input-account-password"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Email (optional)</Label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="email@example.com"
                  data-testid="input-account-email"
                />
              </div>
              <div className="space-y-2">
                <Label>Email Password (optional)</Label>
                <Input
                  type="password"
                  value={formData.emailPasswordEncrypted}
                  onChange={(e) => setFormData({ ...formData, emailPasswordEncrypted: e.target.value })}
                  placeholder="Email password"
                  data-testid="input-account-email-password"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Followers</Label>
                <Input
                  type="number"
                  value={formData.followers}
                  onChange={(e) => setFormData({ ...formData, followers: e.target.value })}
                  data-testid="input-account-followers"
                />
              </div>
              <div className="space-y-2">
                <Label>Following</Label>
                <Input
                  type="number"
                  value={formData.following}
                  onChange={(e) => setFormData({ ...formData, following: e.target.value })}
                  data-testid="input-account-following"
                />
              </div>
              <div className="space-y-2">
                <Label>Posts</Label>
                <Input
                  type="number"
                  value={formData.posts}
                  onChange={(e) => setFormData({ ...formData, posts: e.target.value })}
                  data-testid="input-account-posts"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="29.99"
                  data-testid="input-account-price"
                />
              </div>
              <div className="space-y-2">
                <Label>Warranty (hours)</Label>
                <Input
                  type="number"
                  value={formData.warrantyHours}
                  onChange={(e) => setFormData({ ...formData, warrantyHours: e.target.value })}
                  data-testid="input-account-warranty"
                />
              </div>
              <div className="space-y-2">
                <Label>Country</Label>
                <Input
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  placeholder="US"
                  data-testid="input-account-country"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(v) => setFormData({ ...formData, status: v })}
              >
                <SelectTrigger data-testid="select-account-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="sold">Sold</SelectItem>
                  <SelectItem value="replaced">Replaced</SelectItem>
                  <SelectItem value="reserved">Reserved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={createMutation.isPending || updateMutation.isPending}
              data-testid="button-save-account"
            >
              {editingAccount ? "Save Changes" : "Create Account"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
