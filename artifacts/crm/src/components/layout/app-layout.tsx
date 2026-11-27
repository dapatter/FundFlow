import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { 
  BarChart, 
  Building2,
  Users, 
  Mail, 
  Layers, 
  RefreshCcw, 
  TerminalSquare,
  Rocket,
  Share2,
  Trophy
} from "lucide-react";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();

  const navGroups = [
    {
      label: null,
      items: [
        { href: "/overview", label: "Overview", icon: BarChart, aliases: ["/"] },
      ],
    },
    {
      label: "Investment platforms",
      items: [
        { href: "/spartan-capital", label: "Spartan Capital", icon: Building2 },
        { href: "/vtnam-sports", label: "VTNAM Sports", icon: Trophy, aliases: ["/investor-activity"] },
        { href: "/ethereal-ai", label: "Ethereal.AI", icon: Rocket, aliases: ["/ethereal"] },
      ],
    },
    {
      label: "Shared CRM",
      items: [
        { href: "/contacts", label: "Contacts", icon: Users },
        { href: "/campaigns", label: "Campaigns", icon: Mail },
        { href: "/deals", label: "Deals", icon: Layers },
        { href: "/clients", label: "Clients", icon: Users },
        { href: "/sync", label: "Data Sync", icon: RefreshCcw },
        { href: "/social", label: "Social Posts", icon: Share2 },
      ],
    },
  ];

  const navItems = navGroups.flatMap((group) => group.items);
  const activeItem = navItems.find((item) => {
    const paths = [item.href, ...("aliases" in item && item.aliases ? item.aliases : [])];
    return paths.some((path) => location === path || (path !== "/" && location.startsWith(`${path}/`)));
  });

  return (
    <div className="flex min-h-[100dvh] w-full bg-background dark text-foreground">
      {/* Sidebar */}
      <div className="w-64 border-r border-border bg-card flex flex-col hidden md:flex">
        <div className="h-14 flex items-center px-6 border-b border-border">
          <TerminalSquare className="w-5 h-5 text-primary mr-3" />
          <span className="font-mono font-bold tracking-tight uppercase text-sm">Spartan Admin</span>
        </div>
        <div className="flex-1 py-5 flex flex-col gap-5 px-3">
          {navGroups.map((group, index) => (
            <div key={group.label || `primary-${index}`} className="space-y-1">
              {group.label && (
                <div className="px-3 pb-2 text-[10px] font-mono uppercase tracking-[0.18em] text-muted-foreground/60">
                  {group.label}
                </div>
              )}
              {group.items.map((item) => {
                const paths = [item.href, ...("aliases" in item && item.aliases ? item.aliases : [])];
                const isActive = paths.some((path) => location === path || (path !== "/" && location.startsWith(`${path}/`)));
                return (
                  <Link key={item.href} href={item.href} className={`flex items-center gap-3 px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'bg-primary/10 text-primary border-l-2 border-primary' : 'text-muted-foreground hover:bg-secondary hover:text-foreground border-l-2 border-transparent'}`}>
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-border bg-card/50 backdrop-blur-sm flex items-center px-6 sticky top-0 z-10">
          <div className="flex items-center text-sm font-mono text-muted-foreground uppercase tracking-wider">
            {activeItem?.label || "Spartan Admin"}
          </div>
        </header>
        <nav className="md:hidden border-b border-border bg-card px-4 py-2 overflow-x-auto">
          <div className="flex min-w-max gap-2">
            {navGroups[1].items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-2 text-xs font-mono uppercase tracking-wider border ${
                  activeItem?.href === item.href
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border text-muted-foreground'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
