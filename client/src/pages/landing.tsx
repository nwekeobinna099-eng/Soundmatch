import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Zap, Shield, TrendingUp, Clock, Users, Globe } from "lucide-react";
import { SiInstagram, SiTiktok, SiYoutube, SiX, SiFacebook } from "react-icons/si";

const features = [
  {
    icon: Zap,
    title: "Instant Delivery",
    description: "Get your orders delivered within minutes. Our automated system ensures lightning-fast processing.",
  },
  {
    icon: Shield,
    title: "Secure & Reliable",
    description: "Bank-grade encryption for all transactions. Your data and accounts are always protected.",
  },
  {
    icon: TrendingUp,
    title: "Real Growth",
    description: "Authentic engagement from real users. Watch your social presence grow organically.",
  },
  {
    icon: Clock,
    title: "24/7 Service",
    description: "Round-the-clock automated ordering. Place orders anytime, from anywhere.",
  },
  {
    icon: Users,
    title: "Premium Accounts",
    description: "High-quality aged accounts with real history. Perfect for marketing and reselling.",
  },
  {
    icon: Globe,
    title: "Global Reach",
    description: "Access services for all major platforms worldwide. Expand your reach globally.",
  },
];

const platforms = [
  { icon: SiInstagram, name: "Instagram", color: "text-pink-500" },
  { icon: SiTiktok, name: "TikTok", color: "text-foreground" },
  { icon: SiYoutube, name: "YouTube", color: "text-red-500" },
  { icon: SiX, name: "X", color: "text-foreground" },
  { icon: SiFacebook, name: "Facebook", color: "text-blue-500" },
];

const stats = [
  { value: "10M+", label: "Orders Delivered" },
  { value: "50K+", label: "Happy Clients" },
  { value: "99.9%", label: "Uptime" },
  { value: "24/7", label: "Support" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 glass-effect">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
                <Zap className="h-5 w-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold" data-testid="text-brand-name">SMMPanel</span>
            </div>

            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-features">Features</a>
              <a href="#platforms" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-platforms">Platforms</a>
              <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors" data-testid="link-pricing">Pricing</a>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle />
              <a href="/api/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors hidden sm:block" data-testid="link-login">
                Log In
              </a>
              <a href="/api/login">
                <Button data-testid="button-signup">
                  Get Started
                </Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 -z-10">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        </div>

        <div className="mx-auto max-w-7xl text-center">
          <div className="flex justify-center gap-2 mb-6">
            {platforms.map((platform) => (
              <div
                key={platform.name}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-card border border-border"
              >
                <platform.icon className={`h-5 w-5 ${platform.color}`} />
              </div>
            ))}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Grow Your Social Media
            <br />
            <span className="gradient-text">Presence Instantly</span>
          </h1>

          <p className="mx-auto max-w-2xl text-lg text-muted-foreground mb-8">
            The ultimate platform for SMM services and premium social media accounts.
            Get followers, likes, views, and more across all major platforms.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <a href="/api/login">
              <Button size="lg" className="glow-primary" data-testid="button-hero-cta">
                Start Growing Now
                <Zap className="ml-2 h-4 w-4" />
              </Button>
            </a>
            <Button variant="outline" size="lg" data-testid="button-view-services">
              View Services
            </Button>
          </div>

          <div className="flex flex-wrap justify-center gap-8 text-sm text-muted-foreground">
            <span className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-500" />
              Secure Payments
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Instant Delivery
            </span>
            <span className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              24/7 Support
            </span>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 border-y border-border bg-card/50">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl sm:text-4xl font-bold gradient-text mb-2" data-testid={`stat-${stat.label.toLowerCase().replace(/\s+/g, '-')}`}>
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Everything You Need to Grow
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Our comprehensive platform offers all the tools and services you need to boost your social media presence.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => (
              <Card key={feature.title} className="hover-elevate group" data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <CardContent className="p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-4 group-hover:bg-primary/20 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Platforms Section */}
      <section id="platforms" className="py-20 px-4 sm:px-6 lg:px-8 bg-card/50">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              All Major Platforms Supported
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              We provide services for all the platforms you love. One dashboard, endless possibilities.
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-6">
            {platforms.map((platform) => (
              <Card key={platform.name} className="w-40 hover-elevate" data-testid={`card-platform-${platform.name.toLowerCase()}`}>
                <CardContent className="p-6 text-center">
                  <platform.icon className={`h-12 w-12 mx-auto mb-3 ${platform.color}`} />
                  <span className="font-medium">{platform.name}</span>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          <div className="relative rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 p-12">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Ready to Grow Your Presence?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Join thousands of satisfied customers who trust SMMPanel for their social media growth needs.
            </p>
            <a href="/api/login">
              <Button size="lg" className="glow-primary" data-testid="button-cta-signup">
                Create Free Account
                <Zap className="ml-2 h-4 w-4" />
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 sm:px-6 lg:px-8 border-t border-border">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
              <Zap className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold">SMMPanel</span>
          </div>
          <p className="text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} SMMPanel. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
