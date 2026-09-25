'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Play, 
  GitCompare, 
  Clock, 
  ShieldCheck, 
  ArrowRight, 
  ChevronRight,
  Filter
} from 'lucide-react';
import { fetchTestRuns, TestRun } from '@/lib/api';

export default function TestRunsListPage() {
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedForCompare, setSelectedForCompare] = useState<string[]>([]);

  useEffect(() => {
    fetchTestRuns()
      .then(setRuns)
      .finally(() => setLoading(false));
  }, []);

  const toggleSelectForCompare = (id: string) => {
    if (selectedForCompare.includes(id)) {
      setSelectedForCompare(selectedForCompare.filter(rId => rId !== id));
    } else {
      if (selectedForCompare.length < 2) {
        setSelectedForCompare([...selectedForCompare, id]);
      } else {
        setSelectedForCompare([selectedForCompare[1], id]);
      }
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Test Runs</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Historical record of all AI CrashTest executions, evaluations, and benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {selectedForCompare.length === 2 && (
            <Link
              href={`/runs/compare?run_a=${selectedForCompare[0]}&run_b=${selectedForCompare[1]}`}
              className="flex items-center gap-2 bg-secondary hover:bg-secondary/80 text-foreground border border-border px-4 py-2 rounded-lg text-xs font-medium transition-colors"
            >
              <GitCompare className="w-4 h-4 text-primary" />
              <span>Compare Selected ({selectedForCompare.length})</span>
            </Link>
          )}

          <Link
            href="/runs/new"
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-xs font-medium transition-all shadow-md shadow-primary/20"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>+ New Test Run</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-secondary/40 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-mono uppercase tracking-wider text-muted-foreground bg-secondary/20">
                <th className="p-4 w-12 text-center">Compare</th>
                <th className="p-4 font-medium">Run Name</th>
                <th className="p-4 font-medium">Target</th>
                <th className="p-4 font-medium">Tests</th>
                <th className="p-4 font-medium">Pass Rate</th>
                <th className="p-4 font-medium">Robustness</th>
                <th className="p-4 font-medium">Date</th>
                <th className="p-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {runs.map((run) => {
                const isSelected = selectedForCompare.includes(run.id);
                return (
                  <tr key={run.id} className="hover:bg-secondary/30 transition-colors group">
                    <td className="p-4 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectForCompare(run.id)}
                        className="rounded border-border text-primary focus:ring-primary"
                        title="Select to compare (choose 2)"
                      />
                    </td>
                    <td className="p-4 font-medium text-foreground">
                      <Link href={`/runs/${run.id}/results`} className="hover:text-primary transition-colors">
                        {run.name}
                      </Link>
                      {run.is_demo && (
                        <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-mono bg-secondary text-muted-foreground border border-border">
                          Demo
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-xs font-mono text-muted-foreground">
                      {run.target_name || 'AI Endpoint'}
                    </td>
                    <td className="p-4 text-xs font-mono text-foreground">
                      {run.total_tests}
                    </td>
                    <td className="p-4 text-xs font-mono font-medium text-emerald-400">
                      {run.pass_rate}%
                    </td>
                    <td className="p-4">
                      <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                        {run.robustness_score}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-muted-foreground font-mono">
                      {new Date(run.created_at).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-right">
                      <Link
                        href={`/runs/${run.id}/results`}
                        className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium"
                      >
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
