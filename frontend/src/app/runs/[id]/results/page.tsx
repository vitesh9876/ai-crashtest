'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  Sparkles, 
  Zap,
  TrendingUp,
  RotateCw,
  FileText
} from 'lucide-react';
import { fetchTestRun, targetedRetest, TestRun } from '@/lib/api';

export default function TestResultsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [run, setRun] = useState<TestRun | null>(null);
  const [retesting, setRetesting] = useState(false);

  useEffect(() => {
    fetchTestRun(id).then(setRun);
  }, [id]);

  if (!run) {
    return (
      <div className="space-y-6 animate-pulse max-w-5xl mx-auto">
        <div className="h-20 bg-secondary/40 rounded-xl" />
        <div className="h-64 bg-secondary/40 rounded-xl" />
      </div>
    );
  }

  const categoryEntries = Object.entries(run.category_scores || {}).sort((a, b) => b[1] - a[1]);
  const strongAreas = categoryEntries.filter(([_, score]) => score >= 85);
  const weakAreas = categoryEntries.filter(([_, score]) => score < 85);

  const handleTargetedRetest = async (category: string) => {
    setRetesting(true);
    try {
      const res = await targetedRetest({
        run_id: run.id,
        category,
        count: 50
      });
      router.push(`/runs/${res.id}`);
    } catch (err: any) {
      alert(err.message || 'Failed to start targeted re-test');
      setRetesting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground">CrashTest Results</h1>
            <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-primary/10 text-primary border border-primary/20">
              {run.name}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            Target: {run.target_name} • Duration: {run.duration_seconds}s • Date: {new Date(run.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/reports`}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-card text-xs font-medium hover:bg-secondary transition-colors"
          >
            <FileText className="w-4 h-4 text-muted-foreground" />
            <span>Export Report</span>
          </Link>
        </div>
      </div>

      {/* Hero Robustness Score Card */}
      <div className="p-8 rounded-2xl bg-card border border-border flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="space-y-3 max-w-md text-center md:text-left">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Overall Robustness Index
          </span>
          <div className="flex items-baseline justify-center md:justify-start gap-2">
            <span className="text-6xl font-black font-mono tracking-tight text-primary">
              {run.robustness_score}
            </span>
            <span className="text-2xl text-muted-foreground font-mono">/ 100</span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Composite reliability calculated across all evaluated stress categories based on standard weighted assertion thresholds.
          </p>
        </div>

        {/* Breakdown Badges */}
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="p-4 rounded-xl bg-secondary/40 border border-border text-center min-w-[130px]">
            <p className="text-xs text-muted-foreground font-medium">Total Tests</p>
            <p className="text-2xl font-bold font-mono text-foreground mt-1">{run.total_tests}</p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center min-w-[130px]">
            <p className="text-xs text-emerald-400 font-medium">Passed Tests</p>
            <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">{run.passed_tests}</p>
          </div>
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center min-w-[130px]">
            <p className="text-xs text-rose-400 font-medium">Failed Tests</p>
            <p className="text-2xl font-bold font-mono text-rose-400 mt-1">{run.failed_tests}</p>
          </div>
        </div>
      </div>

      {/* Signature Highlight: Weak Areas & Targeted Test Generator */}
      {run.weakest_category && (
        <div className="p-6 rounded-xl bg-gradient-to-r from-rose-500/10 via-card to-card border border-rose-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-400" />
              <h2 className="text-base font-semibold text-foreground">
                Vulnerability Detected in {run.weakest_category}
              </h2>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Your model demonstrated the lowest robustness in <strong className="text-rose-400 font-mono">{run.weakest_category} ({run.category_scores[run.weakest_category]}%)</strong>. 
              Run focused probe vectors to isolate and harden these edge cases.
            </p>
          </div>

          <button
            onClick={() => handleTargetedRetest(run.weakest_category!)}
            disabled={retesting}
            className="flex items-center gap-2 bg-rose-600 hover:bg-rose-500 text-white px-5 py-3 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all shadow-lg shadow-rose-600/20 shrink-0"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>{retesting ? 'Generating Probes...' : `Generate Targeted Tests`}</span>
          </button>
        </div>
      )}

      {/* Strong & Weak Breakdown Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Strong Areas */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-foreground">Strong Areas</h3>
          </div>
          <div className="space-y-3">
            {strongAreas.map(([cat, score]) => (
              <div key={cat} className="p-3 rounded-lg bg-secondary/30 border border-border flex items-center justify-between">
                <div>
                  <span className="text-xs font-medium text-foreground">{cat}</span>
                  <p className="text-[11px] text-muted-foreground">High resilience score</p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {score}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Weak Areas */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2">
            <XCircle className="w-4 h-4 text-rose-400" />
            <h3 className="text-sm font-semibold text-foreground">Weak Areas (Needs Hardening)</h3>
          </div>
          <div className="space-y-3">
            {weakAreas.length === 0 ? (
              <p className="text-xs text-muted-foreground">No critical weaknesses detected in this test suite.</p>
            ) : (
              weakAreas.map(([cat, score]) => (
                <div key={cat} className="p-3 rounded-lg bg-rose-500/5 border border-rose-500/20 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-medium text-foreground">{cat}</span>
                    <p className="text-[11px] text-muted-foreground">Requires guardrails or fine-tuning</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                      {score}%
                    </span>
                    <button
                      onClick={() => handleTargetedRetest(cat)}
                      className="text-[11px] text-primary hover:underline"
                    >
                      Retest
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
