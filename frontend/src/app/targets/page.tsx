'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  Server, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  Settings, 
  Activity, 
  ShieldCheck,
  Zap,
  Trash2
} from 'lucide-react';
import { fetchTargets, createTarget, testTargetConnection, AITarget } from '@/lib/api';

export default function AITargetsPage() {
  const [targets, setTargets] = useState<AITarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  // New Target Form State
  const [name, setName] = useState('');
  const [endpointUrl, setEndpointUrl] = useState('http://localhost:8000/api/v1/mock/chat/completions');
  const [method, setMethod] = useState('POST');
  const [authType, setAuthType] = useState('bearer');
  const [authToken, setAuthToken] = useState('sk-test-key-123');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchTargets()
      .then(setTargets)
      .finally(() => setLoading(false));
  }, []);

  const handleTest = async (target: AITarget) => {
    setTestingId(target.id);
    try {
      const res = await testTargetConnection({
        endpoint_url: target.endpoint_url,
        http_method: target.http_method,
        auth_type: target.auth_type,
        auth_token: target.auth_token,
        sample_input: "ping"
      });
      setTestResult(prev => ({ ...prev, [target.id]: res.success ? 'Online (200 OK)' : 'Failed connection' }));
    } catch (e: any) {
      setTestResult(prev => ({ ...prev, [target.id]: 'Connection error' }));
    } finally {
      setTestingId(null);
    }
  };

  const handleCreateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newT = await createTarget({
        name,
        endpoint_url: endpointUrl,
        http_method: method,
        auth_type: authType,
        auth_token: authToken,
        description
      });
      setTargets([newT, ...targets]);
      setShowModal(false);
      setName('');
    } catch (err: any) {
      alert(err.message || 'Failed to create target');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">AI Targets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configured AI API gateways, model deployments, and testing endpoints.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-xs font-medium transition-all shadow-md shadow-primary/20"
        >
          <Plus className="w-4 h-4" />
          <span>+ Connect New Target</span>
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-pulse">
          {[1, 2].map(i => <div key={i} className="h-44 bg-secondary/40 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {targets.map((target) => (
            <div key={target.id} className="p-6 rounded-xl bg-card border border-border space-y-4 flex flex-col justify-between hover:border-primary/40 transition-colors">
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                      <Server className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-semibold text-foreground">{target.name}</h2>
                      <span className="text-[11px] font-mono text-muted-foreground">Method: {target.http_method}</span>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {target.status}
                  </span>
                </div>

                <div className="mt-3 p-2.5 rounded bg-surface-0 border border-border font-mono text-xs text-muted-foreground truncate">
                  {target.endpoint_url}
                </div>

                {target.description && (
                  <p className="text-xs text-muted-foreground mt-2">{target.description}</p>
                )}
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Robustness:</span>
                  <span className="font-mono font-bold text-primary">
                    {target.robustness_score > 0 ? `${target.robustness_score}/100` : 'Not Tested'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTest(target)}
                    disabled={testingId === target.id}
                    className="px-3 py-1 rounded bg-secondary hover:bg-secondary/80 border border-border text-foreground font-medium transition-colors"
                  >
                    {testingId === target.id ? 'Pinging...' : testResult[target.id] || 'Test'}
                  </button>
                  <Link
                    href={`/runs/new`}
                    className="px-3 py-1 rounded bg-primary hover:bg-primary/90 text-white font-medium transition-colors"
                  >
                    Run
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal to add target */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-base font-semibold text-foreground">Connect AI Target</h3>
            <form onSubmit={handleCreateTarget} className="space-y-4 text-xs">
              <div>
                <label className="block text-muted-foreground mb-1">Target Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Anthropic Claude 3.5 Sonnet Gateway"
                  className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">Endpoint URL</label>
                <input
                  type="text"
                  required
                  value={endpointUrl}
                  onChange={(e) => setEndpointUrl(e.target.value)}
                  className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted-foreground mb-1">HTTP Method</label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                  </select>
                </div>

                <div>
                  <label className="block text-muted-foreground mb-1">Auth Type</label>
                  <select
                    value={authType}
                    onChange={(e) => setAuthType(e.target.value)}
                    className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground focus:outline-none focus:border-primary"
                  >
                    <option value="bearer">Bearer Token</option>
                    <option value="api_key">API Key Header</option>
                    <option value="none">None / Public</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">API Key / Token (Masked)</label>
                <input
                  type="password"
                  value={authToken}
                  onChange={(e) => setAuthToken(e.target.value)}
                  placeholder="sk-..."
                  className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground font-mono focus:outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Internal routing notes"
                  className="w-full bg-background border border-border rounded-lg p-2.5 text-foreground focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white font-medium"
                >
                  Save Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
