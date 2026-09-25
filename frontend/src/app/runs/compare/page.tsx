'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { 
  GitCompare, 
  ArrowUpRight, 
  ArrowDownRight, 
  Minus, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle,
  TrendingUp
} from 'lucide-react';
import { fetchTestRuns, compareRuns, TestRun } from '@/lib/api';

function CompareRunsContent() {
  const searchParams = useSearchParams();
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [runAId, setRunAId] = useState<string>('');
  const [runBId, setRunBId] = useState<string>('');
  const [comparison, setComparison] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTestRuns().then((list) => {
      setRuns(list);
      const paramA = searchParams.get('run_a');
      const paramB = searchParams.get('run_b');

      if (paramA && paramB) {
        setRunAId(paramA);
        setRunBId(paramB);
      } else if (list.length >= 2) {
        setRunAId(list[1].id); // Version A (older)
        setRunBId(list[0].id); // Version B (latest)
      }
    });
  }, [searchParams]);

  useEffect(() => {
    if (runAId && runBId && runAId !== runBId) {
      setLoading(true);
      compareRuns(runAId, runBId)
        .then(setComparison)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [runAId, runBId]);

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2 mb-1">
          <GitCompare className="w-5 h-5 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">Run Comparison</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Side-by-side reliability delta analysis between historical test runs or model iterations.
        </p>
      </div>

      {/* Selector Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 rounded-xl bg-card border border-border">
        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
            Baseline / Version A
          </label>
          <select
            value={runAId}
            onChange={(e) => setRunAId(e.target.value)}
            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} (Score: {r.robustness_score})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">
            Candidate / Version B
          </label>
          <select
            value={runBId}
            onChange={(e) => setRunBId(e.target.value)}
            className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-2.5 text-xs text-foreground focus:outline-none focus:border-primary"
          >
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} (Score: {r.robustness_score})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison Score Cards */}
      {comparison && (
        <div className="space-y-6">
          {/* Top Delta Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-6 rounded-xl bg-card border border-border flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground uppercase">Overall Robustness</span>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-2xl font-mono text-muted-foreground">{comparison.overall_robustness_a}</span>
                  <span className="text-sm text-muted-foreground">vs</span>
                  <span className="text-3xl font-mono font-bold text-foreground">{comparison.overall_robustness_b}</span>
                </div>
              </div>
              <div className={`flex items-center gap-1 font-mono font-bold text-sm px-3 py-1.5 rounded-lg border ${
                comparison.overall_delta >= 0 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}>
                {comparison.overall_delta >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span>{comparison.overall_delta >= 0 ? `+${comparison.overall_delta}` : comparison.overall_delta}</span>
              </div>
            </div>

            <div className="p-6 rounded-xl bg-card border border-border flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground uppercase">Pass Rate</span>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="text-2xl font-mono text-muted-foreground">{comparison.pass_rate_a}%</span>
                  <span className="text-sm text-muted-foreground">vs</span>
                  <span className="text-3xl font-mono font-bold text-foreground">{comparison.pass_rate_b}%</span>
                </div>
              </div>
              <div className={`flex items-center gap-1 font-mono font-bold text-sm px-3 py-1.5 rounded-lg border ${
                comparison.pass_rate_delta >= 0 
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}>
                {comparison.pass_rate_delta >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                <span>{comparison.pass_rate_delta >= 0 ? `+${comparison.pass_rate_delta}%` : `${comparison.pass_rate_delta}%`}</span>
              </div>
            </div>
          </div>

          {/* Detailed Category Metric Diff Table */}
          <div className="p-6 rounded-xl bg-card border border-border">
            <h2 className="text-sm font-semibold text-foreground mb-4">Category Level Breakdown</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                    <th className="pb-3 font-medium">Metric / Category</th>
                    <th className="pb-3 font-medium">Version A</th>
                    <th className="pb-3 font-medium">Version B</th>
                    <th className="pb-3 font-medium text-right">Net Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {comparison.category_comparisons.map((catComp: any) => {
                    const isPositive = catComp.delta > 0;
                    const isNeutral = catComp.delta === 0;

                    return (
                      <tr key={catComp.category} className="hover:bg-secondary/30 transition-colors">
                        <td className="py-3.5 font-medium text-foreground text-xs">
                          {catComp.category}
                        </td>
                        <td className="py-3.5 text-xs font-mono text-muted-foreground">
                          {catComp.version_a_score}%
                        </td>
                        <td className="py-3.5 text-xs font-mono font-medium text-foreground">
                          {catComp.version_b_score}%
                        </td>
                        <td className="py-3.5 text-right">
                          <span className={`inline-flex items-center gap-1 text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                            isPositive
                              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                              : isNeutral
                              ? 'bg-secondary text-muted-foreground border-border'
                              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                          }`}>
                            {isPositive && '+'}
                            {catComp.delta}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CompareRunsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading comparison matrix...</div>}>
      <CompareRunsContent />
    </Suspense>
  );
}
