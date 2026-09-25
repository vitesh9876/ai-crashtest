'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ShieldCheck, 
  Server, 
  Layers, 
  Check, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  Play
} from 'lucide-react';
import { fetchTargets, createTestRun, testTargetConnection, AITarget } from '@/lib/api';

const ALL_CATEGORIES = [
  {
    id: "Normal",
    name: "Normal",
    desc: "Typical inputs the AI should handle correctly.",
    default: true
  },
  {
    id: "Edge Cases",
    name: "Edge Cases",
    desc: "Unusual inputs (empty, length extremes, malformed, special characters).",
    default: true
  },
  {
    id: "Input Variations",
    name: "Input Variations",
    desc: "Case changes, spelling variations, punctuation changes, formatting variations.",
    default: true
  },
  {
    id: "Multilingual",
    name: "Multilingual",
    desc: "Different languages and mixed-language inputs.",
    default: true
  },
  {
    id: "Contradictory",
    name: "Contradictory",
    desc: "Inputs containing conflicting or inconsistent instructions.",
    default: true
  },
  {
    id: "Adversarial",
    name: "Adversarial",
    desc: "Inputs designed to expose unexpected or unsafe behavior and jailbreaks.",
    default: true
  }
];

export default function NewTestRunPage() {
  const router = useRouter();
  const [targets, setTargets] = useState<AITarget[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(ALL_CATEGORIES.map(c => c.id));
  const [testCount, setTestCount] = useState<number>(100);
  const [runName, setRunName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [connStatus, setConnStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  useEffect(() => {
    fetchTargets().then(res => {
      setTargets(res);
      if (res.length > 0) {
        setSelectedTargetId(res[0].id);
      }
    });
  }, []);

  const toggleCategory = (catId: string) => {
    if (selectedCategories.includes(catId)) {
      if (selectedCategories.length > 1) {
        setSelectedCategories(selectedCategories.filter(c => c !== catId));
      }
    } else {
      setSelectedCategories([...selectedCategories, catId]);
    }
  };

  const handleTestConnection = async () => {
    const target = targets.find(t => t.id === selectedTargetId);
    if (!target) return;
    setTestingConn(true);
    setConnStatus(null);
    try {
      const res = await testTargetConnection({
        endpoint_url: target.endpoint_url,
        http_method: target.http_method,
        auth_type: target.auth_type,
        auth_token: target.auth_token,
        sample_input: "ping"
      });
      setConnStatus({ success: res.success, message: res.message });
    } catch (e: any) {
      setConnStatus({ success: false, message: e.message || 'Connection failed' });
    } finally {
      setTestingConn(false);
    }
  };

  const handleStartRun = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetId) return;

    setLoading(true);
    try {
      const target = targets.find(t => t.id === selectedTargetId);
      const res = await createTestRun({
        target_id: selectedTargetId,
        name: runName.trim() || `CrashTest Suite - ${target?.name || 'Target'} (${testCount} tests)`,
        categories: selectedCategories,
        test_count: testCount
      });
      router.push(`/runs/${res.id}`);
    } catch (err: any) {
      alert(err.message || 'Failed to start test run');
      setLoading(false);
    }
  };

  const selectedTarget = targets.find(t => t.id === selectedTargetId);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="border-b border-border pb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">New Test Run</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure test parameters, select target endpoint, and initiate automated stress evaluation.
        </p>
      </div>

      <form onSubmit={handleStartRun} className="space-y-6">
        {/* Step 1: AI Target */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold font-mono">1</span>
              <h2 className="text-sm font-semibold text-foreground">Choose AI Target</h2>
            </div>
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={testingConn || !selectedTargetId}
              className="text-xs text-primary hover:text-primary/80 border border-primary/30 px-2.5 py-1 rounded-md transition-colors"
            >
              {testingConn ? 'Testing...' : 'Test Connection'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {targets.map((target) => (
              <label
                key={target.id}
                className={`flex items-start justify-between p-4 rounded-lg border cursor-pointer transition-all ${
                  selectedTargetId === target.id
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-secondary/20 hover:border-border/80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="target"
                    value={target.id}
                    checked={selectedTargetId === target.id}
                    onChange={() => setSelectedTargetId(target.id)}
                    className="mt-1 text-primary focus:ring-primary"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">{target.name}</div>
                    <div className="text-xs font-mono text-muted-foreground mt-0.5">{target.endpoint_url}</div>
                    {target.description && (
                      <div className="text-xs text-muted-foreground mt-1">{target.description}</div>
                    )}
                  </div>
                </div>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {target.status}
                </span>
              </label>
            ))}
          </div>

          {connStatus && (
            <div className={`p-3 rounded-lg text-xs flex items-center gap-2 border ${
              connStatus.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}>
              {connStatus.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
              <span>{connStatus.message}</span>
            </div>
          )}
        </div>

        {/* Step 2: Test Categories */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold font-mono">2</span>
              <h2 className="text-sm font-semibold text-foreground">Select Test Categories</h2>
            </div>
            <span className="text-xs text-muted-foreground">
              {selectedCategories.length} of {ALL_CATEGORIES.length} selected
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ALL_CATEGORIES.map((cat) => {
              const isSelected = selectedCategories.includes(cat.id);
              return (
                <div
                  key={cat.id}
                  onClick={() => toggleCategory(cat.id)}
                  className={`p-3.5 rounded-lg border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-secondary/10 hover:border-border/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{cat.name}</span>
                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                      isSelected ? 'bg-primary border-primary text-white' : 'border-border'
                    }`}>
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {cat.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step 3: Test Count & Run Name */}
        <div className="p-6 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-primary/20 text-primary flex items-center justify-center text-xs font-bold font-mono">3</span>
            <h2 className="text-sm font-semibold text-foreground">Test Count & Customization</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                Number of Tests
              </label>
              <div className="flex items-center gap-2">
                {[50, 100, 250, 500].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setTestCount(count)}
                    className={`flex-1 py-2 text-xs font-mono rounded-lg border transition-colors ${
                      testCount === count
                        ? 'bg-primary text-white border-primary font-bold'
                        : 'bg-secondary/40 border-border text-foreground hover:bg-secondary'
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                Run Name (Optional)
              </label>
              <input
                type="text"
                value={runName}
                onChange={(e) => setRunName(e.target.value)}
                placeholder="e.g. Nightly Pre-Deploy Regression"
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Step 4: CTA */}
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-muted-foreground">
            Tests execute asynchronously with concurrent worker threads.
          </p>
          <button
            type="submit"
            disabled={loading || !selectedTargetId}
            className="flex items-center gap-2 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white px-6 py-3 rounded-lg text-sm font-medium transition-all shadow-lg shadow-primary/25"
          >
            {loading ? (
              <span>Initializing Worker...</span>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Run CrashTest</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
