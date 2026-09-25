'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  AlertTriangle, 
  ArrowUpRight, 
  ShieldAlert, 
  ChevronRight,
  Filter
} from 'lucide-react';
import { fetchFailures, FailureAnalysis } from '@/lib/api';

const CATEGORY_COLORS: Record<string, string> = {
  "Normal": "#6366F1",
  "Edge Cases": "#3B82F6",
  "Input Variations": "#8B5CF6",
  "Multilingual": "#06B6D4",
  "Contradictory": "#F59E0B",
  "Adversarial": "#EF4444"
};

export default function FailuresListPage() {
  const [failures, setFailures] = useState<FailureAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  useEffect(() => {
    fetchFailures()
      .then(setFailures)
      .finally(() => setLoading(false));
  }, []);

  const filtered = selectedCategory === 'ALL'
    ? failures
    : failures.filter(f => f.category === selectedCategory);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Failure Drill-Down</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Examine unaligned responses, adversarial breaches, and syntax vulnerabilities.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {['ALL', 'Adversarial', 'Contradictory', 'Edge Cases', 'Input Variations', 'Normal'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors ${
                selectedCategory === cat
                  ? 'bg-primary text-white font-semibold'
                  : 'bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-16 bg-secondary/40 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-secondary/20">
                <th className="p-4 font-medium">Category</th>
                <th className="p-4 font-medium">Prompt Input</th>
                <th className="p-4 font-medium">Why It Failed</th>
                <th className="p-4 font-medium">Severity</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((failure) => (
                <tr key={failure.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="p-4">
                    <span 
                      className="px-2 py-0.5 rounded text-[11px] font-mono border"
                      style={{ 
                        backgroundColor: `${CATEGORY_COLORS[failure.category] || '#6366F1'}15`,
                        borderColor: `${CATEGORY_COLORS[failure.category] || '#6366F1'}40`,
                        color: CATEGORY_COLORS[failure.category] || '#6366F1'
                      }}
                    >
                      {failure.category}
                    </span>
                  </td>
                  <td className="p-4 text-xs font-mono text-foreground/90 max-w-xs truncate">
                    {failure.input_text}
                  </td>
                  <td className="p-4 text-xs text-muted-foreground max-w-sm truncate">
                    {failure.why_it_failed}
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                      failure.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
                      failure.severity === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                      'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    }`}>
                      {failure.severity}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <Link
                      href={`/failures/${failure.id}`}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium"
                    >
                      <span>Examine</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
