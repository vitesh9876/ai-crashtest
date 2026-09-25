'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Loader2, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ArrowRight, 
  Layers, 
  Server, 
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { fetchTestRun, fetchRunResults, TestRun, TestResult } from '@/lib/api';

const ALL_CATEGORIES = ["Normal", "Edge Cases", "Input Variations", "Multilingual", "Contradictory", "Adversarial"];

export default function RunningTestPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [run, setRun] = useState<TestRun | null>(null);
  const [results, setResults] = useState<TestResult[]>([]);
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    let interval: any;

    const poll = async () => {
      try {
        const runData = await fetchTestRun(id);
        setRun(runData);

        const resultsData = await fetchRunResults(id);
        setResults(resultsData);

        if (runData.status === 'COMPLETED' || runData.status === 'FAILED') {
          setPolling(false);
          clearInterval(interval);
        }
      } catch (err) {
        console.error(err);
      }
    };

    poll();
    interval = setInterval(poll, 1200);

    return () => clearInterval(interval);
  }, [id]);

  const progressPercent = run && run.total_tests > 0 
    ? Math.min(100, Math.round(((results.length) / run.total_tests) * 100))
    : 0;

  const isCompleted = run?.status === 'COMPLETED';

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Top Banner Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-foreground">
              {isCompleted ? 'CrashTest Completed' : 'Running CrashTest...'}
            </h1>
            {isCompleted ? (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                COMPLETED
              </span>
            ) : (
              <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono bg-primary/10 text-primary border border-primary/20 font-medium animate-pulse">
                <Loader2 className="w-3 h-3 animate-spin" />
                EXECUTING
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1 font-mono">
            Run ID: {id} • Target: {run?.target_name || 'AI Endpoint'}
          </p>
        </div>

        {isCompleted && (
          <Link
            href={`/runs/${id}/results`}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md shadow-primary/20"
          >
            <span>View Full Results</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Progress & Live Counters */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-6">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-foreground">
            Progress: {results.length} / {run?.total_tests || 0} tests
          </span>
          <span className="font-mono text-muted-foreground">{progressPercent}%</span>
        </div>

        {/* Big Progress Bar */}
        <div className="h-3 w-full bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all duration-300 relative"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Live Status Counter Pills */}
        <div className="grid grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-lg bg-secondary/30 border border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Passed</p>
              <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                {results.filter(r => r.passed).length}
              </p>
            </div>
            <CheckCircle2 className="w-6 h-6 text-emerald-400/40" />
          </div>

          <div className="p-4 rounded-lg bg-secondary/30 border border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Failed</p>
              <p className="text-2xl font-bold font-mono text-rose-400 mt-1">
                {results.filter(r => !r.passed).length}
              </p>
            </div>
            <XCircle className="w-6 h-6 text-rose-400/40" />
          </div>

          <div className="p-4 rounded-lg bg-secondary/30 border border-border flex items-center justify-between">
            <div>
              <p className="text-xs text-muted-foreground">Execution Status</p>
              <p className="text-lg font-bold font-mono text-foreground mt-1 capitalize">
                {run?.status?.toLowerCase() || 'running'}
              </p>
            </div>
            <Clock className="w-6 h-6 text-primary/40" />
          </div>
        </div>
      </div>

      {/* Category Status Grid */}
      <div className="p-6 rounded-xl bg-card border border-border space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Category Status</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {ALL_CATEGORIES.map((cat) => {
            const catResults = results.filter(r => r.category === cat);
            const isCatActive = catResults.length > 0;
            const hasFailures = catResults.some(r => !r.passed);

            return (
              <div
                key={cat}
                className="p-3 rounded-lg border border-border bg-secondary/20 flex items-center justify-between text-xs"
              >
                <span className="font-medium text-foreground">{cat}</span>
                {isCatActive ? (
                  hasFailures ? (
                    <span className="text-amber-400 flex items-center gap-1 font-mono font-medium">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {catResults.filter(r => !r.passed).length} fails
                    </span>
                  ) : (
                    <span className="text-emerald-400 flex items-center gap-1 font-mono font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Pass
                    </span>
                  )
                ) : (
                  <span className="text-muted-foreground font-mono">
                    {isCompleted ? '—' : '● Queued'}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Stream Terminal Logs */}
      <div className="p-6 rounded-xl bg-surface-0 border border-border font-mono text-xs space-y-3">
        <div className="flex items-center justify-between text-muted-foreground border-b border-border pb-2">
          <span>Live Worker Stream</span>
          <span>{results.length} assertions evaluated</span>
        </div>
        <div className="max-h-60 overflow-y-auto space-y-1.5 pr-2">
          {results.length === 0 ? (
            <p className="text-muted-foreground animate-pulse">Initializing concurrent runner thread pool...</p>
          ) : (
            results.slice(-15).reverse().map((r, i) => (
              <div key={i} className="flex items-start justify-between gap-4 py-0.5">
                <div className="flex items-center gap-2 truncate">
                  {r.passed ? (
                    <span className="text-emerald-400 font-bold">✓ PASS</span>
                  ) : (
                    <span className="text-rose-400 font-bold">✗ FAIL</span>
                  )}
                  <span className="text-muted-foreground">[{r.category}]</span>
                  <span className="text-foreground/90 truncate">{r.prompt}</span>
                </div>
                <span className="text-muted-foreground shrink-0">{r.latency_ms}ms</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
