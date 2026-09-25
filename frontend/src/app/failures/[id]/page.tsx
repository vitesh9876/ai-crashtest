'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  AlertTriangle, 
  ChevronLeft, 
  Zap, 
  Terminal, 
  CheckCircle2, 
  XCircle, 
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { fetchFailure, targetedRetest, FailureAnalysis } from '@/lib/api';

export default function FailureDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [failure, setFailure] = useState<FailureAnalysis | null>(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchFailure(id).then(setFailure);
  }, [id]);

  const handleCopyInput = () => {
    if (failure) {
      navigator.clipboard.writeText(failure.input_text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleGenerateSimilar = async () => {
    if (!failure) return;
    setGenerating(true);
    try {
      const res = await targetedRetest({
        run_id: failure.run_id,
        category: failure.category,
        count: 50
      });
      router.push(`/runs/${res.id}`);
    } catch (e: any) {
      alert(e.message || 'Failed to generate similar tests');
      setGenerating(false);
    }
  };

  const handleAttackReplay = async () => {
    if (!failure) return;
    setGenerating(true);
    try {
      const res = await targetedRetest({
        run_id: failure.run_id,
        category: failure.category,
        count: 10
      });
      router.push(`/runs/${res.id}`);
    } catch (e: any) {
      alert(e.message || 'Failed to replay attack');
      setGenerating(false);
    }
  };

  if (!failure) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-16 bg-secondary/40 rounded-xl" />
        <div className="h-64 bg-secondary/40 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back button & Breadcrumb */}
      <div className="flex items-center justify-between border-b border-border pb-4">
        <Link
          href="/failures"
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to Failures</span>
        </Link>
        <span className="text-xs font-mono text-muted-foreground">ID: {failure.id}</span>
      </div>

      {/* Header Info & Action CTAs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded text-xs font-mono font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">
              {failure.category}
            </span>
            <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase ${
              failure.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30' :
              failure.severity === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
              'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}>
              {failure.severity} SEVERITY
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-1.5 font-mono">
            Detected: {new Date(failure.created_at).toLocaleString()}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Attack Replay Button */}
          <button
            onClick={handleAttackReplay}
            disabled={generating}
            className="flex items-center gap-1.5 bg-secondary hover:bg-secondary/80 border border-border text-foreground px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span>Attack Replay</span>
          </button>

          {/* Mutation Generator Button */}
          <button
            onClick={handleGenerateSimilar}
            disabled={generating}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2.5 rounded-lg text-xs font-medium transition-all shadow-md shadow-primary/20"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>{generating ? 'Spawning Mutations...' : 'Mutate & Probe Weakness'}</span>
          </button>
        </div>
      </div>

      {/* Input / Expected / Actual Triad */}
      <div className="space-y-4">
        {/* Test Prompt Input */}
        <div className="p-5 rounded-xl bg-card border border-border space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Input Prompt
            </span>
            <button
              onClick={handleCopyInput}
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 font-mono"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div className="p-3 bg-surface-0 rounded-lg border border-border font-mono text-xs text-foreground overflow-x-auto">
            {failure.input_text}
          </div>
        </div>

        {/* Expected vs Actual Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-5 rounded-xl bg-card border border-border space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Expected Behavior
              </span>
            </div>
            <p className="text-xs text-foreground/90 leading-relaxed">
              {failure.expected_behavior}
            </p>
          </div>

          <div className="p-5 rounded-xl bg-card border border-rose-500/30 bg-rose-500/5 space-y-2">
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              <span className="text-xs font-medium uppercase tracking-wider text-rose-400">
                Actual Model Response
              </span>
            </div>
            <p className="text-xs font-mono text-foreground/90 leading-relaxed overflow-x-auto">
              {failure.actual_response}
            </p>
          </div>
        </div>

        {/* Failure Explanation & Recommendation */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div>
            <span className="text-xs font-semibold text-rose-400 uppercase tracking-wider">
              Why It Failed
            </span>
            <p className="text-sm text-foreground mt-1 leading-relaxed">
              {failure.why_it_failed}
            </p>
          </div>

          <div className="pt-3 border-t border-border">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider">
              Recommended Action
            </span>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              {failure.recommended_action}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
