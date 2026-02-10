import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { queryClient } from "@/lib/queryClient";
import { Loader2, UserPlus, Check, X } from "lucide-react";
import { Logo } from "@/components/logo";

function PasswordStrengthIndicator({ password }: { password: string }) {
    const checks = {
        length: password.length >= 8,
        uppercase: /[A-Z]/.test(password),
        lowercase: /[a-z]/.test(password),
        number: /[0-9]/.test(password),
    };

    const strength = Object.values(checks).filter(Boolean).length;
    const percentage = (strength / 4) * 100;

    const getColor = () => {
        if (strength <= 1) return "bg-destructive";
        if (strength === 2) return "bg-yellow-500";
        if (strength === 3) return "bg-blue-500";
        return "bg-green-500";
    };

    if (!password) return null;

    return (
        <div className="space-y-2">
            <Progress value={percentage} className="h-2" />
            <div className="grid grid-cols-2 gap-2 text-xs">
                <div className={`flex items-center gap-1 ${checks.length ? "text-green-500" : "text-muted-foreground"}`}>
                    {checks.length ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    8+ characters
                </div>
                <div className={`flex items-center gap-1 ${checks.uppercase ? "text-green-500" : "text-muted-foreground"}`}>
                    {checks.uppercase ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    Uppercase
                </div>
                <div className={`flex items-center gap-1 ${checks.lowercase ? "text-green-500" : "text-muted-foreground"}`}>
                    {checks.lowercase ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    Lowercase
                </div>
                <div className={`flex items-center gap-1 ${checks.number ? "text-green-500" : "text-muted-foreground"}`}>
                    {checks.number ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    Number
                </div>
            </div>
        </div>
    );
}

export default function Register() {
    const [_, setLocation] = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [error, setError] = useState("");

    const registerMutation = useMutation({
        mutationFn: async (data: {
            email: string;
            password: string;
            firstName: string;
            lastName: string;
        }) => {
            const response = await fetch("/api/auth/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
                credentials: "include",
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || "Registration failed");
            }

            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
            setLocation("/");
        },
        onError: (error: Error) => {
            setError(error.message);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        registerMutation.mutate({ email, password, firstName, lastName });
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1">
                    <div className="flex items-center justify-center mb-4">
                        <Logo compact className="h-16 w-16" />
                    </div>
                    <CardTitle className="text-2xl text-center">Create an account</CardTitle>
                    <CardDescription className="text-center">
                        Enter your information to get started
                    </CardDescription>
                </CardHeader>
                <form onSubmit={handleSubmit}>
                    <CardContent className="space-y-4">
                        {error && (
                            <Alert variant="destructive">
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="firstName">First Name</Label>
                                <Input
                                    id="firstName"
                                    type="text"
                                    placeholder="John"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    disabled={registerMutation.isPending}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="lastName">Last Name</Label>
                                <Input
                                    id="lastName"
                                    type="text"
                                    placeholder="Doe"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    disabled={registerMutation.isPending}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                autoComplete="email"
                                disabled={registerMutation.isPending}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                                disabled={registerMutation.isPending}
                            />
                            <PasswordStrengthIndicator password={password} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword">Confirm Password</Label>
                            <Input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                autoComplete="new-password"
                                disabled={registerMutation.isPending}
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex flex-col gap-4">
                        <Button
                            type="submit"
                            className="w-full"
                            disabled={registerMutation.isPending}
                        >
                            {registerMutation.isPending && (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            )}
                            Create Account
                        </Button>
                        <div className="text-sm text-center text-muted-foreground">
                            Already have an account?{" "}
                            <a
                                href="/login"
                                className="text-primary hover:underline font-medium"
                            >
                                Sign in
                            </a>
                        </div>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
