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
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Edit, Trash2, Plug, CheckCircle, XCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { insertProviderSchema, type Provider, type InsertProvider } from "@shared/schema";

const providerFormSchema = insertProviderSchema.extend({
  name: insertProviderSchema.shape.name,
  apiUrl: insertProviderSchema.shape.apiUrl,
  apiKey: insertProviderSchema.shape.apiKey,
});

type ProviderFormValues = InsertProvider;

export default function AdminApiConnections() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [showApiKeys, setShowApiKeys] = useState<Record<string, boolean>>({});
  const [testingProvider, setTestingProvider] = useState<string | null>(null);

  const form = useForm<ProviderFormValues>({
    resolver: zodResolver(providerFormSchema),
    defaultValues: {
      name: "",
      apiUrl: "",
      apiKey: "",
      isActive: true,
    },
  });

  const { data: providers = [], isLoading } = useQuery<Provider[]>({
    queryKey: ["/api/admin/providers"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: ProviderFormValues) => {
      return apiRequest("POST", "/api/admin/providers", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/providers"] });
      closeDialog();
      toast({
        title: "Success",
        description: "API provider created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create API provider",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProviderFormValues }) => {
      return apiRequest("PATCH", `/api/admin/providers/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/providers"] });
      closeDialog();
      toast({
        title: "Success",
        description: "API provider updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update API provider",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/admin/providers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/providers"] });
      toast({
        title: "Success",
        description: "API provider deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete API provider",
        variant: "destructive",
      });
    },
  });

  const testMutation = useMutation({
    mutationFn: async (id: string) => {
      setTestingProvider(id);
      const response = await apiRequest("POST", `/api/admin/providers/${id}/test`);
      return response;
    },
    onSuccess: (data: any) => {
      setTestingProvider(null);
      if (data.success) {
        toast({
          title: "Connection Successful",
          description: data.balance ? `Balance: ${data.balance}` : "API is reachable",
        });
      } else {
        toast({
          title: "Connection Failed",
          description: data.message || "Could not connect to API",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      setTestingProvider(null);
      toast({
        title: "Error",
        description: "Failed to test API connection",
        variant: "destructive",
      });
    },
  });

  const openCreateDialog = () => {
    setEditingProvider(null);
    form.reset({
      name: "",
      apiUrl: "",
      apiKey: "",
      isActive: true,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (provider: Provider) => {
    setEditingProvider(provider);
    form.reset({
      name: provider.name,
      apiUrl: provider.apiUrl,
      apiKey: provider.apiKey,
      isActive: provider.isActive,
    });
    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingProvider(null);
    form.reset();
  };

  const onSubmit = (data: ProviderFormValues) => {
    if (editingProvider) {
      updateMutation.mutate({ id: editingProvider.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this API provider? This may affect services linked to it.")) {
      deleteMutation.mutate(id);
    }
  };

  const toggleApiKeyVisibility = (id: string) => {
    setShowApiKeys((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return "••••••••";
    return key.substring(0, 4) + "••••••••" + key.substring(key.length - 4);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" data-testid="skeleton-title" />
        <Skeleton className="h-[400px] w-full" data-testid="skeleton-table" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-page-title">API Connections</h1>
          <p className="text-muted-foreground" data-testid="text-page-description">
            Manage SMM API providers and test connections
          </p>
        </div>
        <Button onClick={openCreateDialog} data-testid="button-add-provider">
          <Plus className="h-4 w-4 mr-2" />
          Add Provider
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plug className="h-5 w-5" />
            <span data-testid="text-card-title">API Providers</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {providers.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground" data-testid="empty-state">
              <Plug className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p data-testid="text-empty-title">No API providers configured</p>
              <p className="text-sm" data-testid="text-empty-description">Add your first SMM API provider to get started</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead data-testid="table-head-name">Name</TableHead>
                  <TableHead data-testid="table-head-url">API URL</TableHead>
                  <TableHead data-testid="table-head-key">API Key</TableHead>
                  <TableHead data-testid="table-head-status">Status</TableHead>
                  <TableHead className="text-right" data-testid="table-head-actions">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {providers.map((provider) => (
                  <TableRow key={provider.id} data-testid={`row-provider-${provider.id}`}>
                    <TableCell className="font-medium" data-testid={`cell-name-${provider.id}`}>
                      {provider.name}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-sm text-muted-foreground" data-testid={`cell-url-${provider.id}`}>
                      {provider.apiUrl}
                    </TableCell>
                    <TableCell data-testid={`cell-key-${provider.id}`}>
                      <div className="flex items-center gap-2">
                        <code className="text-xs bg-muted px-2 py-1 rounded" data-testid={`text-key-${provider.id}`}>
                          {showApiKeys[provider.id] ? provider.apiKey : maskApiKey(provider.apiKey)}
                        </code>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => toggleApiKeyVisibility(provider.id)}
                          data-testid={`button-toggle-key-${provider.id}`}
                        >
                          {showApiKeys[provider.id] ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell data-testid={`cell-status-${provider.id}`}>
                      <Badge variant={provider.isActive ? "default" : "secondary"} data-testid={`badge-status-${provider.id}`}>
                        {provider.isActive ? (
                          <>
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3 w-3 mr-1" />
                            Inactive
                          </>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => testMutation.mutate(provider.id)}
                          disabled={testingProvider === provider.id}
                          data-testid={`button-test-${provider.id}`}
                        >
                          {testingProvider === provider.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Plug className="h-4 w-4 mr-1" />
                              Test
                            </>
                          )}
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => openEditDialog(provider)}
                          data-testid={`button-edit-${provider.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleDelete(provider.id)}
                          data-testid={`button-delete-${provider.id}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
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
            <DialogTitle data-testid="text-dialog-title">
              {editingProvider ? "Edit API Provider" : "Add API Provider"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="label-provider-name">Provider Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., SMM Provider 1"
                        data-testid="input-provider-name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage data-testid="error-provider-name" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="apiUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="label-api-url">API URL</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://api.example.com/v2"
                        data-testid="input-api-url"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage data-testid="error-api-url" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="apiKey"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel data-testid="label-api-key">API Key</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Enter your API key"
                        data-testid="input-api-key"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage data-testid="error-api-key" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-3">
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        data-testid="switch-is-active"
                      />
                    </FormControl>
                    <FormLabel className="!mt-0" data-testid="label-is-active">Active</FormLabel>
                  </FormItem>
                )}
              />
              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={closeDialog} data-testid="button-cancel">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-submit"
                >
                  {(createMutation.isPending || updateMutation.isPending) && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingProvider ? "Update" : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
