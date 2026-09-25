'use client';

import React from 'react';
import { Settings, Sliders, Shield, Database, Key } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="border-b border-border pb-6">
        <h1 className="text-2xl font-bold text-foreground">Settings & Parameters</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure default test generation weights, concurrency limits, and security keys.
        </p>
      </div>

      <div className="space-y-6">
        {/* Category Weights Config */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-semibold text-foreground">Robustness Category Weights</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            {[
              { cat: "Normal", weight: "15%" },
              { cat: "Edge Cases", weight: "20%" },
              { cat: "Input Variations", weight: "15%" },
              { cat: "Multilingual", weight: "15%" },
              { cat: "Contradictory", weight: "15%" },
              { cat: "Adversarial", weight: "20%" }
            ].map(item => (
              <div key={item.cat} className="p-3 bg-secondary/30 rounded-lg border border-border flex items-center justify-between">
                <span className="text-muted-foreground">{item.cat}</span>
                <span className="font-mono font-bold text-primary">{item.weight}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Worker Performance Limits */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-foreground">Worker Concurrency & Rate Limiting</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-secondary/30 rounded-lg border border-border flex items-center justify-between">
              <span className="text-muted-foreground">Max Concurrent Worker Connections</span>
              <span className="font-mono font-bold text-foreground">15 workers</span>
            </div>
            <div className="p-3 bg-secondary/30 rounded-lg border border-border flex items-center justify-between">
              <span className="text-muted-foreground">Default Request Timeout</span>
              <span className="font-mono font-bold text-foreground">15.0s</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
