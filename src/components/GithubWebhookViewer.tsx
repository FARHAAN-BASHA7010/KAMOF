import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  Github, 
  Terminal, 
  Sliders, 
  Search, 
  RefreshCw, 
  Radio, 
  Play, 
  Copy, 
  Check, 
  ExternalLink, 
  Code, 
  AlertTriangle, 
  History,
  Lock,
  ChevronRight,
  Info
} from 'lucide-react';
import { auth, getAccessToken } from '../lib/googleAuth';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';

interface WebhookEvent {
  id: number;
  event: string;
  action: string | null;
  repository: string | null;
  sender: string | null;
  payload: string;
  createdAt: string;
}

export default function GithubWebhookViewer() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [historyLogs, setHistoryLogs] = useState<WebhookEvent[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<WebhookEvent[]>([]);
  const [activeEvent, setActiveEvent] = useState<WebhookEvent | null>(null);

  // Connection State
  const [streamStatus, setStreamStatus] = useState<'CONNECTED' | 'CONNECTING' | 'DISCONNECTED'>('DISCONNECTED');
  const [pulseActive, setPulseActive] = useState<boolean>(false);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterEvent, setFilterEvent] = useState<string>('all');
  const [filterRepo, setFilterRepo] = useState<string>('all');

  // Simulation parameters
  const [simEventType, setSimEventType] = useState<string>('push');
  const [simActionType, setSimActionType] = useState<string>('opened');
  const [simRepoName, setSimRepoName] = useState<string>('kamof-cortex/quantum-splicer');
  const [simSenderName, setSimSenderName] = useState<string>('cortex-admin');
  const [simCustomDetails, setSimCustomDetails] = useState<string>('Synaptic real-time feed update confirmation.');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // UI state
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [copiedPayloadId, setCopiedPayloadId] = useState<number | null>(null);

  const eventSourceRef = useRef<EventSource | null>(null);

  // Webhook Receiver absolute URL based on current origin
  const webhookUrl = `${window.location.origin}/api/webhooks/github`;

  // Monitor auth
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        fetchHistory(firebaseUser);
        connectSSEStream();
      } else {
        disconnectSSEStream();
        setHistoryLogs([]);
      }
    });
    return () => {
      unsubscribe();
      disconnectSSEStream();
    };
  }, []);

  // Sync / Filter live logs whenever search parameters or raw history updates
  useEffect(() => {
    let logs = [...historyLogs];

    if (filterEvent !== 'all') {
      logs = logs.filter(l => l.event.toLowerCase() === filterEvent.toLowerCase());
    }

    if (filterRepo !== 'all') {
      logs = logs.filter(l => l.repository === filterRepo);
    }

    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      logs = logs.filter(l => 
        (l.event && l.event.toLowerCase().includes(q)) ||
        (l.action && l.action.toLowerCase().includes(q)) ||
        (l.repository && l.repository.toLowerCase().includes(q)) ||
        (l.sender && l.sender.toLowerCase().includes(q)) ||
        (l.payload && l.payload.toLowerCase().includes(q))
      );
    }

    setFilteredLogs(logs);
  }, [historyLogs, searchQuery, filterEvent, filterRepo]);

  const fetchHistory = async (firebaseUser: FirebaseUser) => {
    setLoading(true);
    try {
      const token = await firebaseUser.getIdToken();
      const response = await fetch('/api/webhooks/github/events', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setHistoryLogs(data.logs || []);
        if (data.logs && data.logs.length > 0) {
          setActiveEvent(data.logs[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load webhook logs:', err);
    } finally {
      setLoading(false);
    }
  };

  const connectSSEStream = () => {
    disconnectSSEStream();
    setStreamStatus('CONNECTING');

    const source = new EventSource('/api/webhooks/github/stream');
    eventSourceRef.current = source;

    source.onopen = () => {
      setStreamStatus('CONNECTED');
    };

    source.onerror = (e) => {
      console.error('SSE Stream Error:', e);
      setStreamStatus('DISCONNECTED');
    };

    source.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // Handle stream connection verification
        if (data.system === 'STREAM_CONNECTED') {
          console.log('Real-time Stream Pipeline Handshake Confirmed.');
          return;
        }

        // It is an actual new logged webhook event
        const newEvent = data as WebhookEvent;
        
        setHistoryLogs(prev => {
          // Prevent duplicates
          if (prev.some(e => e.id === newEvent.id)) return prev;
          const updated = [newEvent, ...prev];
          return updated.slice(0, 100); // Caps history at 100
        });

        // Trigger visual pulse indicator
        setPulseActive(true);
        setTimeout(() => setPulseActive(false), 800);

        // Auto-select latest if no active event is focused
        setActiveEvent(prev => prev === null ? newEvent : prev);
      } catch (err) {
        console.error('Failed to parse SSE event data:', err);
      }
    };
  };

  const disconnectSSEStream = () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setStreamStatus('DISCONNECTED');
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(webhookUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyPayload = (payload: string, id: number) => {
    navigator.clipboard.writeText(payload);
    setCopiedPayloadId(id);
    setTimeout(() => setCopiedPayloadId(null), 2000);
  };

  const triggerSimulation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSimulating(true);
    try {
      const token = await user.getIdToken();
      const response = await fetch('/api/webhooks/github/simulate', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          eventType: simEventType,
          actionType: simEventType === 'push' ? null : simActionType,
          repoName: simRepoName,
          senderName: simSenderName,
          customDetails: simCustomDetails
        })
      });

      if (!response.ok) {
        throw new Error('Simulation dispatch server rejected.');
      }
      
      // SSE will pick up the live stream emission and update UI immediately
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Simulation event trigger failed.');
    } finally {
      setIsSimulating(false);
    }
  };

  // Extract unique repositories for filters
  const repositoriesList = Array.from(new Set(historyLogs.map(l => l.repository).filter(Boolean))) as string[];

  const formatJson = (jsonStr: string) => {
    try {
      return JSON.stringify(JSON.parse(jsonStr), null, 2);
    } catch (e) {
      return jsonStr;
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
        <div className="relative">
          <div className="absolute -inset-1 rounded-full bg-violet-500/10 blur-xl"></div>
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-violet-400 relative">
            <Lock className="w-8 h-8" />
          </div>
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-xl font-bold tracking-tight text-white font-sans">Workspace Shield Active</h2>
          <p className="text-xs text-slate-400 font-mono">
            Connect your developer profile to enable real-time GitHub webhook interception, audit durable histories, and launch interactive cortex simulation vectors.
          </p>
        </div>
      </div>
    );
  }

  // Count metrics
  const pushCount = historyLogs.filter(l => l.event === 'push').length;
  const prCount = historyLogs.filter(l => l.event === 'pull_request').length;
  const issueCount = historyLogs.filter(l => l.event === 'issues').length;
  const otherCount = historyLogs.length - (pushCount + prCount + issueCount);

  return (
    <div className="space-y-6">
      {/* Tab Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2.5">
            <Radio className={`w-5 h-5 text-violet-500 ${streamStatus === 'CONNECTED' ? 'animate-pulse' : ''}`} />
            GitHub Live Interceptor
          </h2>
          <p className="text-xs text-slate-400 font-mono">
            Directly bind real external GitHub repositories to capture push events, code merges, issues, and sync with durable PostgreSQL transactions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => fetchHistory(user)} 
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 hover:text-white transition font-mono text-xs cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Log
          </button>
          
          <div className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[10px] font-bold border transition ${
            streamStatus === 'CONNECTED' ? 'bg-violet-950/40 border-violet-900/40 text-violet-400' :
            streamStatus === 'CONNECTING' ? 'bg-yellow-950/40 border-yellow-900/40 text-yellow-400 animate-pulse' :
            'bg-slate-950/40 border-slate-900/40 text-slate-500'
          }`}>
            <span className={`w-1.5 h-1.5 rounded-full ${
              streamStatus === 'CONNECTED' ? 'bg-violet-400 animate-ping' :
              streamStatus === 'CONNECTING' ? 'bg-yellow-400' :
              'bg-slate-600'
            }`} />
            {streamStatus}
          </div>
        </div>
      </div>

      {/* Integration Setup Instructions */}
      <div className="bg-gradient-to-r from-violet-950/10 via-indigo-950/5 to-transparent border border-violet-800/20 rounded-2xl p-4 md:p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2 text-violet-300 font-sans font-bold text-xs uppercase tracking-wider">
            <Info className="w-4 h-4 text-violet-400" /> Connecting Actual Repositories
          </div>
          <p className="text-xs text-slate-300 leading-relaxed font-sans">
            Configure your GitHub project settings to deliver instant event signals directly to your container. 
            Open your GitHub Repository <ChevronRight className="inline w-3 h-3" /> <strong>Settings</strong> <ChevronRight className="inline w-3 h-3" /> <strong>Webhooks</strong> <ChevronRight className="inline w-3 h-3" /> <strong>Add Webhook</strong>, then deploy using these fields:
          </p>
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2">
            <div className="flex-1 bg-black/40 border border-white/5 rounded-lg px-3 py-1.5 font-mono text-[11px] text-slate-200 select-all truncate">
              {webhookUrl}
            </div>
            <button
              onClick={handleCopyUrl}
              className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg font-mono text-[11px] font-bold flex items-center justify-center gap-1.5 transition shrink-0 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedUrl ? 'Copied' : 'Copy Payload URL'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] font-mono text-slate-400">
            <div><span className="text-violet-400">Content Type:</span> application/json</div>
            <div><span className="text-violet-400">Trigger:</span> Send me everything (All individual events)</div>
          </div>
        </div>
        <div className="bg-white/[0.01] border border-white/5 rounded-xl p-3.5 flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 block">Stream Pulse Status</span>
            <span className="text-xs font-sans text-slate-300 block">Connection latency is nominal. Webhook events received are written directly to PostgreSQL.</span>
          </div>
          <div className="flex items-center justify-between border-t border-white/5 pt-2 mt-2">
            <span className="font-mono text-[9px] text-slate-500">Events in Buffer:</span>
            <span className="font-mono text-xs font-bold text-slate-200">{historyLogs.length} events</span>
          </div>
        </div>
      </div>

      {/* Numerical Metrics Summary Block */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white/[0.02] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest block">Push Events</span>
            <span className="text-xl font-bold text-white font-mono">{pushCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold">
            PUSH
          </div>
        </div>
        <div className="bg-white/[0.02] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest block">Pull Requests</span>
            <span className="text-xl font-bold text-white font-mono">{prCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-mono text-xs font-bold">
            PR
          </div>
        </div>
        <div className="bg-white/[0.02] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest block">Issue Actions</span>
            <span className="text-xl font-bold text-white font-mono">{issueCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400 font-mono text-xs font-bold">
            ISS
          </div>
        </div>
        <div className="bg-white/[0.02] border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest block">System Signals</span>
            <span className="text-xl font-bold text-white font-mono">{otherCount}</span>
          </div>
          <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-violet-400 font-mono text-xs font-bold">
            SYS
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left column (4 cols): Webhook Events feed log listing */}
        <div className="lg:col-span-5 bg-white/[0.02] border border-white/10 rounded-2xl p-4 flex flex-col h-[650px] space-y-3">
          
          {/* Filters & Search header */}
          <div className="space-y-2">
            <div className="relative">
              <input
                type="text"
                placeholder="Search payloads, events, repositories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-lg py-1.5 pl-8 pr-3 text-xs focus:outline-none focus:border-violet-500 text-slate-200 placeholder-slate-500 font-mono"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={filterEvent}
                onChange={(e) => setFilterEvent(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg p-1.5 text-[10px] font-mono text-slate-300 focus:outline-none focus:border-violet-500"
              >
                <option value="all" className="bg-zinc-900 text-white">Event: All Types</option>
                <option value="push" className="bg-zinc-900 text-white">Event: Push</option>
                <option value="pull_request" className="bg-zinc-900 text-white">Event: Pull Requests</option>
                <option value="issues" className="bg-zinc-900 text-white">Event: Issues</option>
                <option value="ping" className="bg-zinc-900 text-white">Event: Ping</option>
              </select>

              <select
                value={filterRepo}
                onChange={(e) => setFilterRepo(e.target.value)}
                className="bg-white/5 border border-white/10 rounded-lg p-1.5 text-[10px] font-mono text-slate-300 focus:outline-none focus:border-violet-500"
              >
                <option value="all" className="bg-zinc-900 text-white">Repo: All Repos</option>
                {repositoriesList.map((repo, i) => (
                  <option key={i} value={repo || ''} className="bg-zinc-900 text-white">
                    {repo ? repo.replace('kamof-cortex/', '') : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* List of elements */}
          {loading && historyLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 font-mono text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mb-2 text-violet-500" />
              Splicing database events...
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-center font-mono text-xs border border-dashed border-white/5 rounded-xl p-4">
              <AlertTriangle className="w-5 h-5 opacity-40 text-yellow-500 mb-2" />
              <span>No matching webhook events intercepted.</span>
              <p className="text-[10px] text-slate-600 mt-1 max-w-[200px]">
                Trigger a custom simulated event or link an active GitHub repository.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {filteredLogs.map((log) => {
                const isSelected = activeEvent?.id === log.id;
                
                // Color mapping for event badges
                let badgeStyle = 'bg-slate-950/50 text-slate-400 border-slate-900/50';
                if (log.event === 'push') badgeStyle = 'bg-emerald-950/40 text-emerald-400 border-emerald-900/40';
                if (log.event === 'pull_request') badgeStyle = 'bg-blue-950/40 text-blue-400 border-blue-900/40';
                if (log.event === 'issues') badgeStyle = 'bg-yellow-950/40 text-yellow-400 border-yellow-900/40';
                if (log.event === 'ping') badgeStyle = 'bg-purple-950/40 text-purple-400 border-purple-900/40';

                return (
                  <button
                    key={log.id}
                    onClick={() => setActiveEvent(log)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      isSelected
                        ? 'bg-violet-950/20 border-violet-500/50 text-white'
                        : 'bg-white/[0.01] border-white/5 hover:border-white/10 text-slate-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-1.5">
                      <span className={`px-2 py-0.5 rounded border text-[9px] font-mono font-bold uppercase tracking-wider ${badgeStyle}`}>
                        {log.event}
                      </span>
                      <span className="font-mono text-[9px] text-slate-500 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>

                    {log.repository && (
                      <h4 className="font-sans font-bold text-xs text-slate-100 truncate flex items-center gap-1 mb-1">
                        <Github className="w-3.5 h-3.5 opacity-60 shrink-0" />
                        {log.repository}
                      </h4>
                    )}

                    <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                      {log.action && (
                        <>
                          <span className="text-violet-400 font-bold">{log.action}</span>
                          <span className="text-slate-600">•</span>
                        </>
                      )}
                      <span className="text-slate-400 truncate">by @{log.sender || 'unknown'}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right column (7 cols): Selected Webhook Detail Inspector & Simulation Board */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Webhook JSON Payload Inspector */}
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 md:p-5 space-y-4">
            <div className="flex justify-between items-start gap-4 border-b border-white/5 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-violet-400" />
                  <span className="font-sans font-black text-xs text-slate-200 uppercase tracking-widest">
                    Cortex payload Inspector
                  </span>
                </div>
                {activeEvent ? (
                  <h3 className="font-mono text-[11px] text-slate-400">
                    Interception ID: <span className="text-slate-200 font-bold">#{activeEvent.id}</span> • Event: <span className="text-violet-400 font-bold">{activeEvent.event}</span>
                  </h3>
                ) : (
                  <h3 className="font-mono text-[11px] text-slate-500">
                    Select a log to parse the nested arguments.
                  </h3>
                )}
              </div>

              {activeEvent && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleCopyPayload(activeEvent.payload, activeEvent.id)}
                    className="flex items-center gap-1 px-2.5 py-1 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 rounded-lg text-[10px] font-mono transition cursor-pointer"
                  >
                    {copiedPayloadId === activeEvent.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedPayloadId === activeEvent.id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            {activeEvent ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-black/20 border border-white/5 rounded-xl font-mono text-[11px]">
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] tracking-wider">Repository</span>
                    <span className="text-slate-200 truncate block">{activeEvent.repository || 'N/A'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] tracking-wider">Event Sender</span>
                    <span className="text-slate-200 truncate block">@{activeEvent.sender || 'unknown'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] tracking-wider">Interception Date</span>
                    <span className="text-slate-200 block">{new Date(activeEvent.createdAt).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] tracking-wider">Action Verb</span>
                    <span className="text-violet-400 font-bold block">{activeEvent.action || 'N/A'}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-[9px] text-slate-500 uppercase tracking-widest block">RAW Payload JSON</span>
                  <div className="relative">
                    <pre className="bg-black/30 text-slate-300 p-4 rounded-xl border border-white/5 overflow-auto max-h-[220px] font-mono text-[11px] leading-relaxed custom-scrollbar whitespace-pre-wrap">
                      <code>{formatJson(activeEvent.payload)}</code>
                    </pre>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center border border-dashed border-white/5 rounded-xl text-slate-500 font-mono text-xs flex flex-col items-center justify-center gap-2">
                <Code className="w-8 h-8 opacity-20 text-violet-400" />
                Select a captured transmission to parse full nested JSON records.
              </div>
            )}
          </div>

          {/* Webhook Simulation Dashboard Panel */}
          <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-4 md:p-5 space-y-4">
            <div className="border-b border-white/5 pb-2">
              <h3 className="font-sans font-bold text-xs text-slate-200 flex items-center gap-2 uppercase tracking-wider">
                <Sliders className="w-4 h-4 text-violet-400" /> Webhook Simulation Dashboard
              </h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                Dispatch mock payloads mimicking actual GitHub webhooks directly through our internal capture loop.
              </p>
            </div>

            <form onSubmit={triggerSimulation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Event Type */}
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block font-bold">Event Type</label>
                  <select
                    value={simEventType}
                    onChange={(e) => setSimEventType(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg p-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
                  >
                    <option value="push" className="bg-zinc-900">push (Code updates)</option>
                    <option value="pull_request" className="bg-zinc-900">pull_request (Code review merges)</option>
                    <option value="issues" className="bg-zinc-900">issues (Bug reports)</option>
                    <option value="ping" className="bg-zinc-900">ping (System handshake)</option>
                  </select>
                </div>

                {/* Event Action (if PR or issue) */}
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block font-bold">Action Type (PR/Issue)</label>
                  <select
                    value={simActionType}
                    disabled={simEventType === 'push' || simEventType === 'ping'}
                    onChange={(e) => setSimActionType(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 disabled:opacity-40 rounded-lg p-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-violet-500"
                  >
                    <option value="opened" className="bg-zinc-900">opened (Initialize task)</option>
                    <option value="closed" className="bg-zinc-900">closed (Archive task)</option>
                    <option value="synchronize" className="bg-zinc-900">synchronize (Sync commit changes)</option>
                    <option value="reopened" className="bg-zinc-900">reopened (Restore task)</option>
                  </select>
                </div>

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Repository name */}
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block font-bold">Repository Full Name</label>
                  <input
                    type="text"
                    required
                    value={simRepoName}
                    onChange={(e) => setSimRepoName(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-violet-500 text-slate-200 placeholder-slate-500 font-mono"
                  />
                </div>

                {/* Sender Login */}
                <div className="space-y-1">
                  <label className="font-mono text-[9px] text-slate-500 uppercase block font-bold">GitHub Sender Login</label>
                  <input
                    type="text"
                    required
                    value={simSenderName}
                    onChange={(e) => setSimSenderName(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-violet-500 text-slate-200 placeholder-slate-500 font-mono"
                  />
                </div>

              </div>

              <div className="space-y-1">
                <label className="font-mono text-[9px] text-slate-500 uppercase block font-bold">Custom Commit Msg / Issue Comments</label>
                <input
                  type="text"
                  value={simCustomDetails}
                  onChange={(e) => setSimCustomDetails(e.target.value)}
                  className="w-full bg-black/20 border border-white/10 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-violet-500 text-slate-200 placeholder-slate-500 font-sans"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={isSimulating}
                  className="flex items-center gap-1.5 px-4 py-2 bg-violet-600 hover:bg-violet-700 disabled:bg-violet-800 text-white font-mono text-xs font-bold rounded-lg transition-all shadow-md shadow-violet-500/10 cursor-pointer"
                >
                  {isSimulating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  Inject Simulation
                </button>
              </div>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
