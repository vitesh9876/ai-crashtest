'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun, Shield, Terminal } from 'lucide-react';

export function Header() {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    // default to dark mode per Stitch obsidian technical spec
    document.documentElement.classList.add('dark');
  }, []);

  const toggleTheme = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      setIsDark(true);
    }
  };

  return (
    <header className="h-16 border-b border-border bg-card/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-secondary/80 border border-border text-xs text-muted-foreground">
          <Terminal className="w-3.5 h-3.5 text-primary" />
          <span className="font-mono text-[11px]">System Status: <span className="text-emerald-400 font-medium">Ready</span></span>
        </div>
      </div>

      {/* Top Center Quote */}
      <div className="hidden lg:flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary/40 border border-border/80 text-xs text-muted-foreground font-medium">
        <span className="text-primary font-serif italic font-bold">“</span>
        <span className="tracking-tight text-foreground/90 font-medium">Test your AI before your users do.</span>
        <span className="text-primary font-serif italic font-bold">”</span>
      </div>

      <div className="flex items-center gap-4">
        {/* Dark/Light mode toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-secondary border border-border text-muted-foreground hover:text-foreground transition-colors"
          title="Toggle Theme"
        >
          {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
        </button>

        {/* User profile avatar */}
        <div className="flex items-center gap-2.5 pl-3 border-l border-border">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white flex items-center justify-center text-xs font-bold shadow-sm">
            PV
          </div>
          <div className="text-left hidden md:block">
            <p className="text-xs font-semibold text-foreground leading-tight">Pallapothu Vitesh</p>
            <p className="text-[10px] text-muted-foreground font-mono">viteshpallapothu07@gmail.com</p>
          </div>
        </div>
      </div>
    </header>
  );
}
