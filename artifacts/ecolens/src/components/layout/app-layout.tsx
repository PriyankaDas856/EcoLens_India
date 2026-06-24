import { Link, useLocation } from "wouter";
import { Home, Leaf, ShieldAlert, Award, LogOut, Trash2, Zap } from "lucide-react";
import { ReactNode } from "react";
import { useAuth } from "@/lib/auth-context";
import { supabaseEnabled } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/logger", label: "Carbon Logger", icon: Leaf },
  { href: "/greenwash", label: "Greenwash Detector", icon: ShieldAlert },
  { href: "/scorecard", label: "Eco Score Card", icon: Award },
  { href: "/waste", label: "Waste Guide", icon: Trash2 },
  { href: "/energy", label: "Energy Analyser", icon: Zap },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, signOut } = useAuth();

  return (
    <div className="flex h-[100dvh] bg-background text-foreground overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-sidebar-border bg-sidebar h-full">
        <div className="p-6">
          <Link href="/">
            <h1 className="text-2xl font-bold text-primary cursor-pointer flex items-center gap-2">
              <span className="text-2xl">🌿</span> EcoLens
            </h1>
          </Link>
        </div>
        <nav className="flex-1 px-4 space-y-2 mt-4">
          {NAV_ITEMS.map((item) => {
            const isActive = location === item.href;
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-3 rounded-md cursor-pointer transition-colors ${
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                  }`}
                  data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <Icon className="w-5 h-5" />
                  {item.label}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User info + logout at bottom of sidebar */}
        {supabaseEnabled && user && (
          <div className="p-4 border-t border-sidebar-border">
            <p className="text-xs text-muted-foreground truncate mb-2" data-testid="text-user-email">
              {user.email}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-2"
              onClick={signOut}
              data-testid="btn-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0 relative">
        <div className="md:hidden p-4 flex items-center justify-between border-b border-border bg-card sticky top-0 z-10">
          <Link href="/">
            <h1 className="text-xl font-bold text-primary flex items-center gap-2 cursor-pointer">
              🌿 EcoLens
            </h1>
          </Link>
          {supabaseEnabled && user && (
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-destructive"
              onClick={signOut}
              data-testid="btn-logout-mobile"
            >
              <LogOut className="w-5 h-5" />
            </Button>
          )}
        </div>
        <div className="p-4 md:p-8 max-w-5xl mx-auto h-full">{children}</div>
      </main>

      {/* Mobile Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-card flex justify-around p-2 z-20 pb-safe">
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href;
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex flex-col items-center p-2 rounded-lg cursor-pointer ${
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-6 h-6 mb-1" />
                <span className="text-[10px] font-medium text-center leading-tight w-full truncate px-1">
                  {item.label}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
