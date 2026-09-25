'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Layers, 
  PlayCircle, 
  AlertTriangle, 
  Server, 
  FileText, 
  Settings, 
  ShieldAlert,
  GitCompare,
  Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV_GROUPS = [
  {
    title: 'Testing',
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
      { name: 'Test Runs', href: '/runs', icon: PlayCircle },
      { name: 'Compare Runs', href: '/runs/compare', icon: GitCompare },
    ]
  },
  {
    title: 'Analysis',
    items: [
      { name: 'Failures', href: '/failures', icon: AlertTriangle },
    ]
  },
  {
    title: 'Resources',
    items: [
      { name: 'AI Targets', href: '/targets', icon: Server },
      { name: 'Reports', href: '/reports', icon: FileText },
    ]
  },
  {
    title: 'System',
    items: [
      { name: 'Settings', href: '/settings', icon: Settings },
    ]
  }
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-card border-r border-border flex flex-col h-screen sticky top-0 z-30 shrink-0">
      {/* Brand Header */}
      <Link 
        href="/"
        className="h-16 px-6 flex items-center gap-3 border-b border-border hover:bg-secondary/40 transition-colors group cursor-pointer"
      >
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0 group-hover:scale-105 transition-transform">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L3 7V13C3 18.52 6.84 23.74 12 25C17.16 23.74 21 18.52 21 13V7L12 2Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M12 8V13M12 16H12.01" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round"/>
            <circle cx="12" cy="12" r="1.5" fill="#38BDF8"/>
          </svg>
        </div>
        <div>
          <div className="font-bold text-foreground tracking-tight text-sm group-hover:text-primary transition-colors">
            AI CrashTest
          </div>
          <p className="text-[11px] text-muted-foreground truncate">Reliability Engine</p>
        </div>
      </Link>

      {/* Action CTA */}
      <div className="p-4">
        <Link
          href="/runs/new"
          className="w-full flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Test Run</span>
        </Link>
      </div>

      {/* Navigation Links Grouped */}
      <nav className="flex-1 px-3 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <div className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground font-mono">
              {group.title}
            </div>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== '/' && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-secondary text-primary font-semibold"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                >
                  <Icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground")} />
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Info Status */}
      <div className="p-4 border-t border-border bg-surface-1/40">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-muted-foreground">Engine Online</span>
          </div>
          <span className="text-[11px] font-mono text-muted-foreground">FastAPI</span>
        </div>
      </div>
    </aside>
  );
}
