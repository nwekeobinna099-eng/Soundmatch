import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import {
  Wallet as WalletIcon,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  CreditCard,
  DollarSign,
  RefreshCw,
  Copy,
  Check,
} from "lucide-react";
import { SiBitcoin, SiEthereum, SiLitecoin } from "react-icons/si";
import { QRCodeSVG } from "qrcode.react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Wallet, WalletTransaction, CryptoAddress } from "@shared/schema";

const transactionTypeConfig: Record<
  string,
  { icon: React.ElementType; color: string; bgColor: string }
> = {
  deposit: { icon: ArrowDownLeft, color: "text-green-500", bgColor: "bg-green-500/10" },
  withdraw: { icon: ArrowUpRight, color: "text-red-500", bgColor: "bg-red-500/10" },
  purchase: { icon: ArrowUpRight, color: "text-orange-500", bgColor: "bg-orange-500/10" },
  refund: { icon: ArrowDownLeft, color: "text-blue-500", bgColor: "bg-blue-500/10" },
};

const quickAmounts = [10, 25, 50, 100, 250, 500];

type PaymentMethod = "demo" | "crypto";

const cryptoIcons: Record<string, typeof SiBitcoin> = {
  btc: SiBitcoin,
  eth: SiEthereum,
  ltc: SiLitecoin,
};

export default function WalletPage() {
  const { toast } = useToast();
  const [addFundsDialogOpen, setAddFundsDialogOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("demo");
  const [selectedCryptoId, setSelectedCryptoId] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const { data: wallet, isLoading: walletLoading } = useQuery<Wallet>({
    queryKey: ["/api/wallet"],
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<WalletTransaction[]>({
    queryKey: ["/api/wallet/transactions"],
  });

  const { data: cryptoAddresses = [] } = useQuery<CryptoAddress[]>({
    queryKey: ["/api/crypto-addresses"],
  });

  const selectedCrypto = cryptoAddresses.find(c => c.id === selectedCryptoId) || cryptoAddresses[0];

  const addFundsMutation = useMutation({
    mutationFn: async (amount: number) => {
      return apiRequest("POST", "/api/wallet/add-funds", { amount });
    },
    onSuccess: () => {
      toast({
        title: "Funds Added!",
        description: `$${amount} has been added to your wallet.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setAddFundsDialogOpen(false);
      setAmount("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Add Funds",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const cryptoDepositMutation = useMutation({
    mutationFn: async ({ amount, cryptoType }: { amount: number; cryptoType: string }) => {
      return apiRequest("POST", "/api/wallet/crypto-deposit", { amount, cryptoType });
    },
    onSuccess: (data: any) => {
      toast({
        title: "Crypto Deposit Initiated",
        description: data.message || "Please send crypto to the wallet address. Your deposit will be credited after confirmation.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet/transactions"] });
      setAddFundsDialogOpen(false);
      setAmount("");
      setPaymentMethod("demo");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Initiate Deposit",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddFunds = () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount.",
        variant: "destructive",
      });
      return;
    }
    if (paymentMethod === "crypto" && selectedCrypto) {
      cryptoDepositMutation.mutate({ amount: numAmount, cryptoType: selectedCrypto.cryptoType });
      return;
    }
    addFundsMutation.mutate(numAmount);
  };

  const handleCopyAddress = () => {
    if (!selectedCrypto) return;
    navigator.clipboard.writeText(selectedCrypto.address);
    setCopied(true);
    toast({
      title: "Address Copied",
      description: "Wallet address copied to clipboard",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  const balance = wallet?.balance ? parseFloat(wallet.balance) : 0;
  const totalSpent = wallet?.totalSpent ? parseFloat(wallet.totalSpent) : 0;
  const totalDeposited = wallet?.totalDeposited ? parseFloat(wallet.totalDeposited) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-page-title">Wallet</h1>
          <p className="text-muted-foreground">
            Manage your balance and view transaction history.
          </p>
        </div>
        <Button onClick={() => setAddFundsDialogOpen(true)} data-testid="button-add-funds">
          <Plus className="mr-2 h-4 w-4" />
          Add Funds
        </Button>
      </div>

      {/* Balance Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-primary/20 to-primary/5 border-primary/20" data-testid="card-balance">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/20">
                <WalletIcon className="h-7 w-7 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Available Balance</p>
                {walletLoading ? (
                  <Skeleton className="h-9 w-32" />
                ) : (
                  <p className="text-3xl font-bold" data-testid="text-balance">
                    ${balance.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-total-deposited">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
                <ArrowDownLeft className="h-7 w-7 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Deposited</p>
                {walletLoading ? (
                  <Skeleton className="h-9 w-32" />
                ) : (
                  <p className="text-3xl font-bold" data-testid="text-total-deposited">
                    ${totalDeposited.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card data-testid="card-total-spent">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-500/10">
                <TrendingUp className="h-7 w-7 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Spent</p>
                {walletLoading ? (
                  <Skeleton className="h-9 w-32" />
                ) : (
                  <p className="text-3xl font-bold" data-testid="text-total-spent">
                    ${totalSpent.toFixed(2)}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transactions */}
      <Card data-testid="card-transactions">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Transaction History
          </CardTitle>
          <CardDescription>
            Your recent wallet activity
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactionsLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : transactions && transactions.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => {
                    const config = transactionTypeConfig[transaction.type] || transactionTypeConfig.deposit;
                    const Icon = config.icon;
                    const isPositive = transaction.type === "deposit" || transaction.type === "refund";
                    const status = transaction.status || "completed";

                    const statusConfig: Record<string, { variant: "default" | "secondary" | "destructive"; label: string }> = {
                      pending: { variant: "secondary", label: "Pending" },
                      completed: { variant: "default", label: "Completed" },
                      rejected: { variant: "destructive", label: "Rejected" },
                    };

                    const statusInfo = statusConfig[status] || statusConfig.completed;

                    return (
                      <TableRow key={transaction.id} data-testid={`transaction-row-${transaction.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className={`flex h-9 w-9 items-center justify-center rounded-full ${config.bgColor}`}>
                              <Icon className={`h-4 w-4 ${config.color}`} />
                            </div>
                            <span className="capitalize font-medium">{transaction.type}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {transaction.description || "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`font-medium ${status === "completed" && isPositive ? "text-green-500" : status === "pending" ? "text-muted-foreground" : "text-foreground"}`}>
                            {isPositive ? "+" : "-"}${Math.abs(parseFloat(transaction.amount)).toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusInfo.variant} data-testid={`badge-status-${transaction.id}`}>
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {transaction.createdAt
                              ? format(new Date(transaction.createdAt), "MMM d, yyyy h:mm a")
                              : "N/A"}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <WalletIcon className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium mb-2">No transactions yet</h3>
              <p className="text-sm text-muted-foreground">
                Your transaction history will appear here.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add Funds Dialog */}
      <Dialog open={addFundsDialogOpen} onOpenChange={setAddFundsDialogOpen}>
        <DialogContent className="sm:max-w-md" data-testid="dialog-add-funds">
          <DialogHeader>
            <DialogTitle>Add Funds</DialogTitle>
            <DialogDescription>
              Add funds to your wallet balance
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {quickAmounts.map((quickAmount) => (
                <Button
                  key={quickAmount}
                  variant={amount === String(quickAmount) ? "default" : "outline"}
                  onClick={() => setAmount(String(quickAmount))}
                  data-testid={`button-quick-amount-${quickAmount}`}
                >
                  ${quickAmount}
                </Button>
              ))}
            </div>

            {/* Custom Amount Input */}
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="number"
                placeholder="Custom amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="pl-10"
                min="1"
                step="0.01"
                data-testid="input-custom-amount"
              />
            </div>

            {/* Payment Methods */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Payment Method</p>
              <div className="grid grid-cols-2 gap-2">
                <Card
                  className={`cursor-pointer transition-colors ${
                    paymentMethod === "demo"
                      ? "bg-muted/50 border-primary/50"
                      : "hover-elevate"
                  }`}
                  onClick={() => setPaymentMethod("demo")}
                  data-testid="card-payment-demo"
                >
                  <CardContent className="p-3">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <CreditCard className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Demo</p>
                        <p className="text-xs text-muted-foreground">Testing</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card
                  className={`cursor-pointer transition-colors ${
                    paymentMethod === "crypto"
                      ? "bg-muted/50 border-primary/50"
                      : "hover-elevate"
                  }`}
                  onClick={() => setPaymentMethod("crypto")}
                  data-testid="card-payment-crypto"
                >
                  <CardContent className="p-3">
                    <div className="flex flex-col items-center gap-2 text-center">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                        <SiBitcoin className="h-5 w-5 text-orange-500" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">Crypto</p>
                        <p className="text-xs text-muted-foreground">BTC/ETH/LTC</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {paymentMethod === "crypto" && (
                <div className="space-y-3 pt-2">
                  {cryptoAddresses.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-crypto-addresses">
                      No crypto payment addresses configured. Please contact support.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Select Cryptocurrency</label>
                        <Select
                          value={selectedCryptoId || cryptoAddresses[0]?.id}
                          onValueChange={(value) => setSelectedCryptoId(value)}
                        >
                          <SelectTrigger data-testid="select-crypto-type">
                            <SelectValue placeholder="Select cryptocurrency" />
                          </SelectTrigger>
                          <SelectContent>
                            {cryptoAddresses.map((crypto) => {
                              const CryptoIcon = cryptoIcons[crypto.cryptoType] || SiBitcoin;
                              return (
                                <SelectItem key={crypto.id} value={crypto.id}>
                                  <div className="flex items-center gap-2">
                                    <CryptoIcon className="h-4 w-4" />
                                    <span>{crypto.name}</span>
                                    <span className="text-muted-foreground uppercase">({crypto.cryptoType})</span>
                                  </div>
                                </SelectItem>
                              );
                            })}
                          </SelectContent>
                        </Select>
                      </div>
                      {selectedCrypto && (
                        <Card className="bg-muted/30">
                          <CardContent className="p-3 space-y-3">
                            <p className="text-xs text-muted-foreground" data-testid="text-crypto-instruction">
                              Send {selectedCrypto.name} to:
                            </p>
                            <div className="flex justify-center p-3 bg-white rounded-lg">
                              <QRCodeSVG
                                value={selectedCrypto.address}
                                size={140}
                                level="M"
                                data-testid="qrcode-crypto-address"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <code className="flex-1 text-xs bg-background p-2 rounded break-all" data-testid="text-crypto-address">
                                {selectedCrypto.address}
                              </code>
                              <Button
                                size="icon"
                                variant="outline"
                                onClick={handleCopyAddress}
                                data-testid="button-copy-address"
                              >
                                {copied ? (
                                  <Check className="h-4 w-4 text-green-500" />
                                ) : (
                                  <Copy className="h-4 w-4" />
                                )}
                              </Button>
                            </div>
                            <p className="text-xs text-muted-foreground" data-testid="text-crypto-confirmation-info">
                              After sending, your balance will be credited within 10-30 minutes.
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {amount && parseFloat(amount) > 0 && (
              <Card className="bg-primary/10 border-primary/20">
                <CardContent className="p-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Amount to add</span>
                    <span className="text-xl font-bold text-primary" data-testid="text-amount-to-add">
                      ${parseFloat(amount).toFixed(2)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddFundsDialogOpen(false)}
              data-testid="button-cancel-add-funds"
            >
              Cancel
            </Button>
            <Button
              onClick={handleAddFunds}
              disabled={!amount || parseFloat(amount) <= 0 || addFundsMutation.isPending || cryptoDepositMutation.isPending || (paymentMethod === "crypto" && !selectedCrypto)}
              data-testid="button-confirm-add-funds"
            >
              {(addFundsMutation.isPending || cryptoDepositMutation.isPending) ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : paymentMethod === "crypto" ? (
                <>
                  <SiBitcoin className="mr-2 h-4 w-4" />
                  Initiate Deposit
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Funds
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
