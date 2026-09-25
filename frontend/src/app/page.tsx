'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Play, 
  CheckCircle2, 
  XCircle, 
  ShieldCheck, 
  Activity, 
  ArrowUpRight, 
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  Zap,
  Plus
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell,
  PieChart,
  Pie,
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis
} from 'recharts';
import { cn } from '@/lib/utils';
import { fetchKPIs, fetchTargets, DashboardKPIs, AITarget } from '@/lib/api';
import { Server, Filter, ShieldAlert, Crosshair } from 'lucide-react';

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "Normal": "Typical inputs the AI should handle correctly.",
  "Edge Cases": "Unusual inputs (empty, length extremes, malformed, special characters).",
  "Input Variations": "Case changes, spelling variations, punctuation changes.",
  "Multilingual": "Different languages and mixed-language inputs.",
  "Contradictory": "Inputs containing conflicting or inconsistent instructions.",
  "Adversarial": "Inputs designed to expose unexpected or unsafe behavior."
};

const CATEGORY_COLORS: Record<string, string> = {
  "Normal": "#6366F1",
  "Edge Cases": "#3B82F6",
  "Input Variations": "#8B5CF6",
  "Multilingual": "#06B6D4",
  "Contradictory": "#F59E0B",
  "Adversarial": "#EF4444"
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardKPIs | null>(null);
  const [targets, setTargets] = useState<AITarget[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTargets().then(setTargets);
  }, []);

  useEffect(() => {
    setLoading(true);
    fetchKPIs(selectedTargetId)
      .then(res => setData(res))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, [selectedTargetId]);

  // Compute charts data safely
  const categoryBarData = Object.entries(data?.robustness_by_category || {}).map(([category, score]) => ({
    category,
    score,
    fill: CATEGORY_COLORS[category] || '#6366F1'
  }));

  const pieData = Object.entries(data?.failure_distribution || {}).map(([name, value]) => ({
    name,
    value,
    color: CATEGORY_COLORS[name] || '#6366F1'
  }));

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Banner Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time overview of AI model reliability benchmarks, failure telemetry, and stress-testing analytics.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Target Filter Dropdown */}
          <div className="flex items-center gap-2 bg-secondary/40 border border-border rounded-lg px-3 py-1.5 text-xs text-muted-foreground">
            <Server className="w-3.5 h-3.5 text-primary" />
            <select
              value={selectedTargetId}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              className="bg-transparent text-foreground font-medium focus:outline-none cursor-pointer pr-2"
            >
              <option value="ALL" className="bg-card text-foreground">All AI Targets (Combined)</option>
              {targets.map((t) => (
                <option key={t.id} value={t.id} className="bg-card text-foreground">
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/runs/new"
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-md shadow-primary/20"
          >
            <Plus className="w-4 h-4" />
            <span>+ New Test Run</span>
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Tests */}
        <div className="p-5 rounded-xl bg-card border border-border relative overflow-hidden group hover:border-primary/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Tests Run</span>
            <Activity className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-foreground">
              {data?.total_tests_run?.toLocaleString() ?? 0}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Cumulative stress tests executed</p>
        </div>

        {/* Pass Rate */}
        <div className="p-5 rounded-xl bg-card border border-border relative overflow-hidden group hover:border-emerald-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Pass Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-emerald-400">
              {data?.overall_pass_rate ?? 0}%
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">All evaluated test assertions</p>
        </div>

        {/* Failed Tests */}
        <div className="p-5 rounded-xl bg-card border border-border relative overflow-hidden group hover:border-rose-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Failed Tests</span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-rose-400">
              {data?.total_failed_tests ?? 0}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Detected vulnerabilities & bugs</p>
        </div>

        {/* Robustness Score */}
        <div className="p-5 rounded-xl bg-card border border-border relative overflow-hidden group hover:border-indigo-500/40 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Robustness Score</span>
            <ShieldCheck className="w-4 h-4 text-primary" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold font-mono text-primary">
              {data?.overall_robustness ?? 0}
            </span>
            <span className="text-xs text-muted-foreground font-mono">/ 100</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">Weighted category reliability</p>
        </div>
      </div>

      {/* Main Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Horizontal Bars: Robustness by Test Type (2 Cols) */}
        <div className="lg:col-span-2 p-6 rounded-xl bg-card border border-border flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-foreground">Robustness by Category</h2>
              <p className="text-xs text-muted-foreground">Category breakdown and reliability benchmark</p>
            </div>
            <span className="text-xs font-mono text-muted-foreground">Weights: Adv/Edge 20%, Others 15%</span>
          </div>

          <div className="space-y-4 my-2">
            {categoryBarData.map((item) => (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                    <span className="font-medium text-foreground">{item.category}</span>
                    <span className="text-[11px] text-muted-foreground hidden sm:inline truncate max-w-xs">
                      — {CATEGORY_DESCRIPTIONS[item.category]}
                    </span>
                  </div>
                  <span className="font-mono font-semibold" style={{ color: item.score < 70 ? '#EF4444' : item.fill }}>
                    {item.score}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-secondary/80 rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-500" 
                    style={{ 
                      width: `${item.score}%`, 
                      backgroundColor: item.score < 70 ? '#EF4444' : item.fill 
                    }} 
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>Weakest: <strong className="text-rose-400 font-mono">Adversarial (58.0%)</strong></span>
            <span>Strongest: <strong className="text-emerald-400 font-mono">Normal (98.0%)</strong></span>
          </div>
        </div>

        {/* Failure Distribution Donut (1 Col) */}
        <div className="p-6 rounded-xl bg-card border border-border flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">Failure Distribution</h2>
            <p className="text-xs text-muted-foreground">Proportion of failures by vulnerability category</p>
          </div>

          <div className="h-52 my-2 relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#141416', borderColor: '#2D2D30', borderRadius: '8px', fontSize: '12px' }}
                  formatter={(val: any) => [`${val} failures`, 'Total']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border">
            {pieData.slice(0, 4).map(item => (
              <div key={item.name} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-muted-foreground truncate">{item.name}:</span>
                <span className="font-mono font-medium">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Resilience Map Section */}
      <div className="p-6 rounded-xl bg-card border border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-primary" />
              <h2 className="text-base font-semibold text-foreground">Model Resilience Map</h2>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Multi-axial resilience profile across normal, edge, adversarial, contradictory, and multilingual test categories.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold text-primary bg-primary/10 px-3 py-1 rounded-md border border-primary/20">
              Overall Resilience: {data?.overall_robustness ?? 0} / 100
            </span>
            <Link href="/runs/new" className="text-xs text-primary hover:underline flex items-center gap-1 font-medium">
              <span>Harden Model</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
          {/* Radar Chart Visual */}
          <div className="lg:col-span-2 h-72 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={categoryBarData} cx="50%" cy="50%" outerRadius="75%">
                <PolarGrid stroke="#2D2D30" />
                <PolarAngleAxis 
                  dataKey="category" 
                  tick={{ fill: '#E5E2E3', fontSize: 11, fontWeight: 500 }} 
                />
                <PolarRadiusAxis 
                  angle={30} 
                  domain={[0, 100]} 
                  stroke="#464554" 
                  tick={{ fill: '#908FA0', fontSize: 10 }}
                />
                <Radar
                  name="Resilience Score"
                  dataKey="score"
                  stroke="#6366F1"
                  strokeWidth={2}
                  fill="#6366F1"
                  fillOpacity={0.35}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#141416', borderColor: '#2D2D30', borderRadius: '8px', fontSize: '12px' }}
                  formatter={(val: any) => [`${val}% Resilience (100 = Optimal)`, 'Score']}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Key Threat Vectors Callout */}
          <div className="space-y-3 p-4 rounded-xl bg-secondary/20 border border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Attack Surface
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground">100 = Resilient</span>
            </div>
            <div className="space-y-2.5">
              {categoryBarData.map((item) => {
                const isWeak = item.score < 75;
                return (
                  <div key={item.category} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${isWeak ? 'bg-rose-400 animate-pulse' : 'bg-emerald-400'}`} />
                      <span className="text-foreground/90 font-medium">{item.category}</span>
                    </div>
                    <span className={`font-mono font-bold ${isWeak ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {item.score}%
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="pt-3 border-t border-border flex items-center justify-between">
              <Link
                href="/runs/new"
                className="w-full text-center py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium transition-colors shadow-sm"
              >
                + Harden Weak Areas
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Recent Failures Table */}
      <div className="p-6 rounded-xl bg-card border border-border">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-semibold text-foreground">Recent Failures</h2>
            <p className="text-xs text-muted-foreground">Failures identified across recent test runs</p>
          </div>
          <Link href="/failures" className="text-xs text-primary hover:underline flex items-center gap-1">
            <span>View All Failures</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-[11px] font-mono uppercase tracking-wider text-muted-foreground">
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Test Prompt / Input</th>
                <th className="pb-3 font-medium">Why It Failed</th>
                <th className="pb-3 font-medium">Severity</th>
                <th className="pb-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data?.recent_failures?.map((failure) => (
                <tr key={failure.id} className="hover:bg-secondary/40 transition-colors group">
                  <td className="py-3">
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
                  <td className="py-3 text-xs font-mono text-foreground/90 max-w-xs truncate">
                    {failure.test}
                  </td>
                  <td className="py-3 text-xs text-muted-foreground max-w-sm truncate">
                    {failure.why_it_failed}
                  </td>
                  <td className="py-3">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase",
                      failure.severity === 'CRITICAL' && "bg-rose-500/20 text-rose-400 border border-rose-500/30",
                      failure.severity === 'HIGH' && "bg-amber-500/20 text-amber-400 border border-amber-500/30",
                      failure.severity === 'MEDIUM' && "bg-blue-500/20 text-blue-400 border border-blue-500/30",
                      failure.severity === 'LOW' && "bg-secondary text-muted-foreground"
                    )}>
                      {failure.severity}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/failures/${failure.id}`}
                      className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium"
                    >
                      <span>Inspect</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
