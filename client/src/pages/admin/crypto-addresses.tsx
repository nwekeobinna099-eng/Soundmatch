import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Edit, Trash2, Wallet, Copy, Check } from "lucide-react";
import { SiBitcoin, SiEthereum, SiLitecoin } from "react-icons/si";
import { insertCryptoAddressSchema, type CryptoAddress, type InsertCryptoAddress } from "@shared/schema";

const cryptoAddressFormSchema = insertCryptoAddressSchema;

type CryptoAddressFormValues = InsertCryptoAddress;

const cryptoOptions = [
  { value: "btc", label: "Bitcoin", icon: SiBitcoin, color: "text-orange-500" },
  { value: "eth", label: "Ethereum", icon: SiEthereum, color: "text-blue-500" },
  { value: "ltc", label: "Litecoin", icon: SiLitecoin, color: "text-gray-400" },
];

export default function AdminCryptoAddresses() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<CryptoAddress | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const form = useForm<CryptoAddressFormValues>({
    resolver: zodResolver(cryptoAddressFormSchema),
    defaultValues: {
      cryptoType: "btc",
      name: "Bitcoin",
      address: "",
      isActive: true,
    },
  });

  const { data: addresses = [], isLoading } = useQuery<CryptoAddress[]>({
    queryKey: ["/api/admin/crypto-addresses"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: CryptoAddressFormValues) => {
      return apiRequest("POST", "/api/admin/crypto-addresses", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crypto-addresses"] });
      closeDialog();
      toast({
        title: "Success",
        description: "Crypto address created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create crypto address",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<CryptoAddressFormValues> }) => {
      return apiRequest("PATCH", `/api/admin/crypto-addresses/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crypto-addresses"] });
      closeDialog();
      toast({
        title: "Success",
        description: "Crypto address updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update crypto address",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/crypto-addresses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/crypto-addresses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/crypto-addresses"] });
      toast({
        title: "Success",
        description: "Crypto address deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete crypto address",
        variant: "destructive",
      });
    },
  });

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingAddress(null);
    form.reset({
      cryptoType: "btc",
      name: "Bitcoin",
      address: "",
      isActive: true,
    });
  };

  const openCreateDialog = () => {
    setEditingAddress(null);
    form.reset({
      cryptoType: "btc",
      name: "Bitcoin",
      address: "",
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (address: CryptoAddress) => {
    setEditingAddress(address);
    form.reset({
      cryptoType: address.cryptoType,
      name: address.name,
      address: address.address,
      isActive: address.isActive,
    });
    setDialogOpen(true);
  };

  const onSubmit = (data: CryptoAddressFormValues) => {
    if (editingAddress) {
      updateMutation.mutate({ id: editingAddress.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleCopyAddress = (id: string, address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getCryptoIcon = (cryptoType: string) => {
    const crypto = cryptoOptions.find(c => c.value === cryptoType);
    if (crypto) {
      const Icon = crypto.icon;
      return <Icon className={`h-5 w-5 ${crypto.color}`} />;
    }
    return <Wallet className="h-5 w-5" />;
  };

  const handleCryptoTypeChange = (value: string) => {
    form.setValue("cryptoType", value);
    const crypto = cryptoOptions.find(c => c.value === value);
    if (crypto) {
      form.setValue("name", crypto.label);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Wallet className="h-6 w-6" />
          <h1 className="text-2xl font-bold" data-testid="text-crypto-addresses-title">Crypto Addresses</h1>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-crypto-address">
          <Plus className="mr-2 h-4 w-4" />
          Add Address
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment Wallet Addresses</CardTitle>
        </CardHeader>
        <CardContent>
          {addresses.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground" data-testid="text-no-addresses">
              No crypto addresses configured. Add one to enable crypto payments.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Crypto</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {addresses.map((address) => (
                  <TableRow key={address.id} data-testid={`row-crypto-address-${address.id}`}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getCryptoIcon(address.cryptoType)}
                        <span className="uppercase font-medium">{address.cryptoType}</span>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`text-name-${address.id}`}>
                      {address.name}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted p-1 rounded max-w-xs truncate" data-testid={`text-address-${address.id}`}>
                          {address.address}
                        </code>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleCopyAddress(address.id, address.address)}
                          data-testid={`button-copy-${address.id}`}
                        >
                          {copiedId === address.id ? (
                            <Check className="h-4 w-4 text-green-500" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={address.isActive ? "default" : "secondary"} data-testid={`badge-status-${address.id}`}>
                        {address.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditDialog(address)}
                          data-testid={`button-edit-${address.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => deleteMutation.mutate(address.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${address.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingAddress ? "Edit Crypto Address" : "Add Crypto Address"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="cryptoType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cryptocurrency</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={handleCryptoTypeChange}
                    >
                      <FormControl>
                        <SelectTrigger data-testid="select-crypto-type">
                          <SelectValue placeholder="Select cryptocurrency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {cryptoOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            <div className="flex items-center gap-2">
                              <option.icon className={`h-4 w-4 ${option.color}`} />
                              {option.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Bitcoin"
                        {...field}
                        data-testid="input-crypto-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Wallet Address</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Enter wallet address"
                        {...field}
                        data-testid="input-crypto-address"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Show this address to users for deposits
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-active"
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeDialog} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save"
                >
                  {editingAddress ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
