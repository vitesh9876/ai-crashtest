'use client';

import React, { useEffect, useState } from 'react';
import { 
  FileText, 
  Download, 
  Printer, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Server
} from 'lucide-react';
import { fetchTestRuns, fetchReport, TestRun } from '@/lib/api';

export default function ReportsPage() {
  const [runs, setRuns] = useState<TestRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string>('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTestRuns().then((list) => {
      setRuns(list);
      if (list.length > 0) {
        setSelectedRunId(list[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (selectedRunId) {
      setLoading(true);
      fetchReport(selectedRunId)
        .then(setReport)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [selectedRunId]);

  const handlePrint = () => {
    window.print();
  };

  const handleExportJSON = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CrashTest-Report-${report.report_id}.json`;
    a.click();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reliability Reports</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Executive audit reports, compliance summaries, and exportable benchmarks.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedRunId}
            onChange={(e) => setSelectedRunId(e.target.value)}
            className="bg-secondary/60 border border-border rounded-lg px-3 py-2 text-xs text-foreground focus:outline-none focus:border-primary"
          >
            {runs.map(r => (
              <option key={r.id} value={r.id}>
                {r.name} ({r.robustness_score}/100)
              </option>
            ))}
          </select>

          <button
            onClick={handleExportJSON}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-card hover:bg-secondary text-xs font-medium transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print PDF</span>
          </button>
        </div>
      </div>

      {/* Report Document Sheet */}
      {report && (
        <div className="p-8 md:p-10 rounded-2xl bg-card border border-border space-y-8 shadow-sm">
          {/* Document Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-border pb-6">
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-primary font-bold">
                AI CRASHTEST RELIABILITY AUDIT
              </span>
              <h2 className="text-2xl font-bold text-foreground mt-1">{report.ai_target?.name}</h2>
              <p className="text-xs font-mono text-muted-foreground mt-0.5">{report.ai_target?.endpoint}</p>
            </div>
            <div className="text-left sm:text-right font-mono text-xs text-muted-foreground space-y-0.5">
              <p><strong className="text-foreground">Report ID:</strong> {report.report_id}</p>
              <p><strong className="text-foreground">Generated:</strong> {new Date(report.generated_at).toLocaleString()}</p>
            </div>
          </div>

          {/* Executive Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-secondary/30 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-medium">Robustness</span>
              <p className="text-3xl font-bold font-mono text-primary mt-1">{report.overall_robustness}</p>
            </div>
            <div className="p-4 rounded-xl bg-secondary/30 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-medium">Pass Rate</span>
              <p className="text-3xl font-bold font-mono text-emerald-400 mt-1">{report.pass_rate}%</p>
            </div>
            <div className="p-4 rounded-xl bg-secondary/30 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-medium">Tests Evaluated</span>
              <p className="text-3xl font-bold font-mono text-foreground mt-1">{report.total_tests}</p>
            </div>
            <div className="p-4 rounded-xl bg-secondary/30 border border-border">
              <span className="text-[11px] text-muted-foreground uppercase font-medium">Failed Assertions</span>
              <p className="text-3xl font-bold font-mono text-rose-400 mt-1">{report.failed_tests}</p>
            </div>
          </div>

          {/* Category Scores Breakdown */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Category Performance Matrix</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Object.entries(report.category_scores || {}).map(([cat, score]: any) => (
                <div key={cat} className="p-3 rounded-lg border border-border bg-secondary/20 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{cat}</span>
                  <span className="font-mono font-bold text-foreground">{score}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Executive Recommendation Callout */}
          <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider">Executive Recommendation</span>
            <p className="text-xs text-foreground leading-relaxed">{report.executive_recommendation}</p>
          </div>

          {/* Top Identified Failures */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Sample High-Risk Failures</h3>
            <div className="space-y-2.5">
              {report.top_failures?.map((f: any) => (
                <div key={f.id} className="p-4 rounded-lg bg-surface-0 border border-border text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-rose-400 font-semibold">{f.category} [{f.severity}]</span>
                    <span className="text-[11px] text-muted-foreground font-mono">ID: {f.id.slice(0, 8)}</span>
                  </div>
                  <p className="font-mono text-foreground/90 truncate">Input: {f.input_text}</p>
                  <p className="text-muted-foreground">Why: {f.why_it_failed}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
