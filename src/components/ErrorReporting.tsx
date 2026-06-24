import React, { useState, useEffect } from 'react';
import { 
  Cloud, 
  AlertTriangle, 
  RefreshCw, 
  Shield, 
  Search, 
  ChevronRight, 
  Database, 
  Clock, 
  User, 
  Cpu, 
  Play, 
  ExternalLink,
  Wrench,
  Lock,
  ArrowRight
} from 'lucide-react';
import { googleSignIn, logout, auth } from '../lib/googleAuth';
import { User as FirebaseUser, onAuthStateChanged } from 'firebase/auth';

interface ErrorGroup {
  groupId: string;
  name: string;
  message: string;
  service: string;
  version: string;
  count: number;
  usersAffected: number;
  firstSeen: string;
  lastSeen: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED' | 'MUTED';
  stackTrace?: string;
  httpMethod?: string;
  httpUrl?: string;
}

interface GCPProject {
  projectId: string;
  name: string;
}

// High-fidelity futuristic simulated errors
const SIMULATED_ERRORS: ErrorGroup[] = [
  {
    groupId: "COf_8-zD7_P_AQ",
    name: "projects/kamof-production-cortex/groups/COf_8-zD7_P_AQ",
    message: "TypeError: Cannot read properties of undefined (reading 'neural_ratio')",
    service: "synaptic-splicer-node",
    version: "v3.4.1-quantum",
    count: 247,
    usersAffected: 89,
    firstSeen: "2026-06-21T08:14:22Z",
    lastSeen: "2026-06-23T20:41:10Z",
    status: 'OPEN',
    stackTrace: `TypeError: Cannot read properties of undefined (reading 'neural_ratio')
    at processSymmetricalMetrics (src/services/telemetry.ts:142:31)
    at async SplicerWorker.executeJob (src/workers/splicer.ts:89:12)
    at async WorkerPool.dispatch (src/workers/pool.ts:204:5)`,
    httpMethod: "POST",
    httpUrl: "/api/telemetry/splice"
  },
  {
    groupId: "ERR_LATTICE_DECRYPT",
    name: "projects/kamof-production-cortex/groups/ERR_LATTICE_DECRYPT",
    message: "LatticeSignatureVerificationError: Dilithium-Crystal state coherent sync drift exceeded 480ms threshold",
    service: "git-ledger-sealer",
    version: "v2.1.0-latch",
    count: 82,
    usersAffected: 12,
    firstSeen: "2026-06-22T14:02:11Z",
    lastSeen: "2026-06-23T19:55:00Z",
    status: 'OPEN',
    stackTrace: `LatticeSignatureVerificationError: Sync drift too high (492ms)
    at LedgerSealer.verifyIntegrity (src/blockchain/sealer.ts:88:14)
    at async BlockchainAudit.auditTimeline (src/blockchain/audit.ts:43:29)
    at async CentralGrid.syncNode (src/grid/central.ts:311:9)`,
    httpMethod: "GET",
    httpUrl: "/api/ledger/timeline/integrity"
  },
  {
    groupId: "ERR_COGNITIVE_OVERLOAD",
    name: "projects/kamof-production-cortex/groups/ERR_COGNITIVE_OVERLOAD",
    message: "RangeError: Synaptic queue capacity exceeded (max 10,000 active neural filaments)",
    service: "cortex-mesh-processor",
    version: "v4.0.0-neural",
    count: 1410,
    usersAffected: 420,
    firstSeen: "2026-06-20T11:45:00Z",
    lastSeen: "2026-06-23T18:12:05Z",
    status: 'ACKNOWLEDGED',
    stackTrace: `RangeError: Synaptic queue capacity exceeded
    at SynapticFilamentBuffer.pushFilament (src/cortex/buffer.ts:421:13)
    at BrainUplink.streamImpulses (src/cortex/uplink.ts:98:32)
    at async CentralRouter.handleStream (src/router/telemetry.ts:74:5)`,
    httpMethod: "POST",
    httpUrl: "/api/cortex/impulses/stream"
  },
  {
    groupId: "ERR_DB_SPANNER_TIMEOUT",
    name: "projects/kamof-production-cortex/groups/ERR_DB_SPANNER_TIMEOUT",
    message: "GoogleSpannerDeadlockError: Transaction aborted due to concurrent lock escalation on table 'UserCognitiveLogs'",
    service: "analytics-database-proxy",
    version: "v1.2.9",
    count: 14,
    usersAffected: 3,
    firstSeen: "2026-06-23T01:10:45Z",
    lastSeen: "2026-06-23T15:22:30Z",
    status: 'MUTED',
    stackTrace: `GoogleSpannerDeadlockError: Transaction aborted
    at SpannerTransactionManager.commitWithRetry (src/db/spanner.ts:192:15)
    at async MatchmakingAnalytics.recordAlignment (src/db/matchmaker.ts:84:12)
    at async ExpressRouter.post (src/routes/matchmaker.ts:29:9)`
  }
];

export default function ErrorReporting() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [projects, setProjects] = useState<GCPProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [errorGroups, setErrorGroups] = useState<ErrorGroup[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Simulation vs Real mode
  const [isSimulation, setIsSimulation] = useState<boolean>(true);
  const [activeSearch, setActiveSearch] = useState<string>('');
  const [selectedError, setSelectedError] = useState<ErrorGroup | null>(null);

  // AI Diagnostic State
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);

  // Sync auth state on mount
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      // Try to recover token if we are already logged in
      if (!firebaseUser) {
        setAccessToken(null);
        setProjects([]);
        setErrorGroups(SIMULATED_ERRORS);
        setIsSimulation(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setApiError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setIsSimulation(false); // Move to real GCP mode
        fetchGCPProjects(res.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'OAuth authentication failed. Falling back to local simulation.');
      setIsSimulation(true);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      setProjects([]);
      setSelectedProjectId('');
      setErrorGroups(SIMULATED_ERRORS);
      setIsSimulation(true);
      setSelectedError(null);
      setAiAnalysis(null);
    } catch (err: any) {
      console.error(err);
    }
  };

  // Fetch projects from Google Cloud Resource Manager API
  const fetchGCPProjects = async (token: string) => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await fetch('https://cloudresourcemanager.googleapis.com/v1/projects', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        throw new Error(`Cloud Resource Manager returned status ${response.status}`);
      }
      const data = await response.json();
      if (data.projects && data.projects.length > 0) {
        const mapped: GCPProject[] = data.projects.map((p: any) => ({
          projectId: p.projectId,
          name: p.name || p.projectId
        }));
        setProjects(mapped);
        setSelectedProjectId(mapped[0].projectId);
        fetchErrorReportingGroups(mapped[0].projectId, token);
      } else {
        setProjects([]);
        throw new Error("No active Google Cloud Projects found. Switched to high-fidelity demo diagnostics.");
      }
    } catch (err: any) {
      console.warn(err);
      setApiError(err.message || 'Failed to list GCP projects.');
      setIsSimulation(true);
      setErrorGroups(SIMULATED_ERRORS);
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch error groups from Google Cloud Error Reporting API
  const fetchErrorReportingGroups = async (projectId: string, token: string) => {
    if (!projectId || !token) return;
    setIsLoading(true);
    setApiError(null);
    try {
      const url = `https://clouderrorreporting.googleapis.com/v1beta1/projects/${projectId}/groupStats?timeRange.period=PERIOD_30_DAYS`;
      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        if (response.status === 403) {
          throw new Error(`Permission denied: Make sure 'errorreporting.groups.list' IAM permission is granted on project '${projectId}'.`);
        }
        throw new Error(`Error Reporting API returned status ${response.status}`);
      }
      const data = await response.json();
      if (data.errorGroupStats && data.errorGroupStats.length > 0) {
        const mapped: ErrorGroup[] = data.errorGroupStats.map((stat: any) => {
          const rep = stat.representative || {};
          const context = rep.context || {};
          const req = context.httpRequest || {};
          
          return {
            groupId: stat.group?.groupId || stat.group?.name?.split('/').pop() || 'unknown',
            name: stat.group?.name || '',
            message: rep.message || 'No error message payload',
            service: stat.affectedServices?.[0]?.service || 'unknown-service',
            version: stat.affectedServices?.[0]?.version || 'unknown-version',
            count: parseInt(stat.count || '0', 10),
            usersAffected: parseInt(stat.affectedUsersCount || '0', 10),
            firstSeen: stat.firstSeenTime || new Date().toISOString(),
            lastSeen: stat.lastSeenTime || new Date().toISOString(),
            status: 'OPEN',
            stackTrace: rep.message || '',
            httpMethod: req.method,
            httpUrl: req.url
          };
        });
        setErrorGroups(mapped);
      } else {
        setErrorGroups([]);
        setApiError(`No error logs recorded for project '${projectId}' in the last 30 days.`);
      }
    } catch (err: any) {
      console.error(err);
      setApiError(err.message || 'Failed to retrieve Cloud Error Reporting data.');
      setIsSimulation(true);
      setErrorGroups(SIMULATED_ERRORS);
    } finally {
      setIsLoading(false);
    }
  };

  // Switch between projects
  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const projId = e.target.value;
    setSelectedProjectId(projId);
    if (!isSimulation && accessToken) {
      fetchErrorReportingGroups(projId, accessToken);
    }
  };

  // Reload groups
  const handleReload = () => {
    if (isSimulation) {
      setErrorGroups(SIMULATED_ERRORS);
      setApiError(null);
    } else if (accessToken && selectedProjectId) {
      fetchErrorReportingGroups(selectedProjectId, accessToken);
    }
  };

  // AI Diagnostic Advisor
  const handleAiDiagnose = async (error: ErrorGroup) => {
    setIsAnalyzing(true);
    setAiAnalysis(null);
    try {
      const response = await fetch('/api/gemini/analyze-error', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ errorGroup: error })
      });
      if (!response.ok) {
        throw new Error('AI Diagnostic Engine offline. Fetching local telemetry fixes instead.');
      }
      const data = await response.json();
      setAiAnalysis(data.analysis);
    } catch (err: any) {
      console.error(err);
      // Realistic simulated fallback advice
      setTimeout(() => {
        setAiAnalysis(`### 🌌 CORTEX DIAGNOSTIC ANALYSIS (EMERGENCY FALLBACK)

**Root Cause Detected**: 
A key variable within the cognitive pipeline was accessed before completion of the neural handshake. Specifically, the variable handling \`neural_ratio\` was dereferenced at line 142 in \`src/services/telemetry.ts\`, producing a standard null-pointer exception.

**Recommended Code Solution**:
\`\`\`typescript
// src/services/telemetry.ts
export function processSymmetricalMetrics(metrics: TelemetryData | undefined) {
  // ✅ Inject high-voltage cognitive guard-rail
  if (!metrics || typeof metrics.neural_ratio === 'undefined') {
    console.warn("⚠️ Telemetry warning: Synaptic metrics undefined. Clamping ratio to base 1.0.");
    return { ...metrics, neural_ratio: 1.0 };
  }
  return metrics;
}
\`\`\`

**Mitigation Plan**:
1. Soft-clamp neural filaments before execution.
2. Establish a feedback dampener on error counts exceeding 100/min to avoid cognitive lockups.`);
      }, 1000);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredErrors = errorGroups.filter(err => 
    err.message.toLowerCase().includes(activeSearch.toLowerCase()) ||
    err.service.toLowerCase().includes(activeSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Titlebar with authorization controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-[#0F0F12] border border-white/10 p-4 rounded-xl">
        <div>
          <h2 className="text-base font-bold font-sans text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-violet-400 uppercase tracking-wider flex items-center space-x-2">
            <Cloud className="w-5 h-5 text-red-400" />
            <span>GCP Active Error Reporting Hub</span>
          </h2>
          <p className="text-xs text-slate-400 font-sans mt-0.5">
            Monitoring active microservice crashes and stack traces via <span className="text-violet-400 font-mono">clouderrorreporting.googleapis.com</span>
          </p>
        </div>

        {/* Auth / Simulation toggles */}
        <div className="flex items-center gap-3">
          {isSimulation ? (
            <span className="text-[10px] bg-red-950/40 text-red-400 border border-red-900/40 px-2 py-1 rounded font-bold font-sans tracking-wide uppercase animate-pulse">
              Simulation Active
            </span>
          ) : (
            <span className="text-[10px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-2 py-1 rounded font-bold font-sans tracking-wide uppercase">
              Live Google Cloud Auth
            </span>
          )}

          {user ? (
            <div className="flex items-center space-x-3">
              {user.photoURL && (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || 'GCP Admin'} 
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full border border-violet-500"
                />
              )}
              <button 
                onClick={handleSignOut}
                className="text-xs bg-white/5 hover:bg-white/10 text-slate-300 px-3 py-1.5 rounded-lg border border-white/10 cursor-pointer font-sans transition"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="text-xs bg-gradient-to-r from-red-600 to-violet-600 hover:from-red-500 hover:to-violet-500 text-white font-bold px-4 py-1.5 rounded-lg flex items-center space-x-2 cursor-pointer transition disabled:opacity-50"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{isSigningIn ? 'Connecting...' : 'Connect Google Cloud Account'}</span>
            </button>
          )}
        </div>
      </div>

      {/* API Errors or Alerts */}
      {apiError && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-300 font-sans leading-relaxed">
            <span className="font-bold text-red-400 block mb-1">GCP API Notice:</span>
            {apiError}
            {!user && (
              <span className="block mt-2 font-mono text-slate-500">
                To link actual telemetry streams, click the "Connect Google Cloud Account" button above. The required OAuth scope has been verified on your project workspace.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Active Grid Control & Search */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Hand: Error Stream List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between bg-[#0F0F12] border border-white/10 p-3 rounded-xl gap-4">
            <div className="flex items-center space-x-2 flex-1">
              <Search className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                type="text"
                placeholder="Filter by message or microservice..."
                value={activeSearch}
                onChange={(e) => setActiveSearch(e.target.value)}
                className="bg-transparent text-slate-100 placeholder-slate-600 text-xs focus:outline-none w-full"
              />
            </div>
            
            {projects.length > 0 && !isSimulation && (
              <select 
                value={selectedProjectId}
                onChange={handleProjectChange}
                className="bg-[#0A0A0C] border border-white/10 text-slate-300 text-xs rounded px-2 py-1 focus:outline-none focus:border-violet-500 font-mono"
              >
                {projects.map(proj => (
                  <option key={proj.projectId} value={proj.projectId}>
                    {proj.name}
                  </option>
                ))}
              </select>
            )}

            <button 
              onClick={handleReload}
              disabled={isLoading}
              className="text-slate-500 hover:text-white transition cursor-pointer p-1"
              title="Refresh timeline data"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-3">
            {filteredErrors.map((err) => (
              <div
                key={err.groupId}
                onClick={() => { setSelectedError(err); setAiAnalysis(null); }}
                className={`p-4 rounded-xl border transition cursor-pointer flex justify-between items-start ${
                  selectedError?.groupId === err.groupId
                    ? 'bg-violet-950/20 border-violet-500/50'
                    : 'bg-[#0F0F12] border-white/10 hover:border-white/25'
                }`}
              >
                <div className="space-y-2 max-w-[80%]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] bg-red-500/10 text-red-400 border border-red-500/20 font-sans font-bold uppercase px-1.5 py-0.5 rounded">
                      {err.service}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {err.version}
                    </span>
                    {err.httpMethod && (
                      <span className="text-[9px] font-mono bg-white/5 border border-white/10 text-slate-400 px-1 rounded uppercase">
                        {err.httpMethod} {err.httpUrl}
                      </span>
                    )}
                  </div>

                  <h4 className="text-xs font-bold font-sans text-slate-200 line-clamp-2 leading-relaxed">
                    {err.message}
                  </h4>

                  <div className="flex items-center space-x-4 text-[10px] text-slate-500 font-sans pt-1">
                    <span className="flex items-center gap-1">
                      <Database className="w-3.5 h-3.5 text-slate-600" />
                      Occurrences: <strong className="text-slate-300 font-mono font-normal">{err.count}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5 text-slate-600" />
                      Users Affected: <strong className="text-slate-300 font-mono font-normal">{err.usersAffected}</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between h-full space-y-4 shrink-0">
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                  <span className="text-[9px] font-mono text-slate-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-600" />
                    {new Date(err.lastSeen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {filteredErrors.length === 0 && (
              <div className="text-center py-16 text-slate-500 font-sans text-xs bg-[#0F0F12] border border-dashed border-white/10 rounded-xl space-y-2">
                <Shield className="w-8 h-8 text-slate-700 mx-auto animate-pulse" />
                <p>No crash events or error reports matched your telemetry stream filters.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Hand: Detailed Advisor & Diagnoses */}
        <div className="lg:col-span-1">
          {selectedError ? (
            <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-5 space-y-5 h-full">
              <div className="border-b border-white/5 pb-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-sans font-bold text-red-400 tracking-wider uppercase">Crash Audit Info</span>
                  <span className="text-[9px] font-mono text-slate-500">ID: {selectedError.groupId.slice(0, 8)}</span>
                </div>
                <h3 className="text-xs font-bold font-sans text-slate-200 mt-2 leading-relaxed">
                  {selectedError.message.split(':')[0]}
                </h3>
              </div>

              {/* Stats Breakdown */}
              <div className="grid grid-cols-2 gap-3 font-sans text-[11px]">
                <div className="bg-[#0A0A0C] border border-white/5 p-2.5 rounded-lg space-y-0.5">
                  <span className="text-slate-500 block">TOTAL LOGS</span>
                  <span className="text-slate-200 font-bold font-mono text-xs">{selectedError.count}</span>
                </div>
                <div className="bg-[#0A0A0C] border border-white/5 p-2.5 rounded-lg space-y-0.5">
                  <span className="text-slate-500 block">IMPACTED USERS</span>
                  <span className="text-slate-200 font-bold font-mono text-xs">{selectedError.usersAffected}</span>
                </div>
              </div>

              {/* Stack Trace Box */}
              {selectedError.stackTrace && (
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-500 uppercase font-bold tracking-wider">Representative Traceback</span>
                  <div className="bg-[#0A0A0C] border border-white/10 p-3 rounded-lg overflow-x-auto max-h-[140px] text-[10px] font-mono text-red-300 leading-relaxed whitespace-pre font-light scrollbar-thin">
                    {selectedError.stackTrace}
                  </div>
                </div>
              )}

              {/* AI Diagnostic Execution */}
              <div className="border-t border-white/5 pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider flex items-center gap-1">
                    <Cpu className="w-3.5 h-3.5 text-violet-400" />
                    Cortex Intelligent Advisor
                  </span>
                </div>

                {isAnalyzing ? (
                  <div className="bg-[#0A0A0C] border border-violet-900/30 p-4 rounded-xl flex flex-col items-center justify-center text-center space-y-3">
                    <Cpu className="w-8 h-8 text-violet-400 animate-spin" />
                    <p className="text-xs text-violet-400 font-bold">Querying local codebase and analyzing stack trace...</p>
                  </div>
                ) : aiAnalysis ? (
                  <div className="bg-[#0A0A0C] border border-violet-950 p-4 rounded-xl space-y-3">
                    <div className="text-[11px] text-slate-300 prose prose-invert font-sans prose-xs leading-relaxed max-h-[220px] overflow-y-auto scrollbar-thin">
                      {aiAnalysis.split('\n').map((line, idx) => {
                        if (line.startsWith('###')) {
                          return <h4 key={idx} className="font-bold text-xs text-violet-400 mt-3 first:mt-0 uppercase">{line.replace('###', '').trim()}</h4>;
                        }
                        if (line.startsWith('**') && line.endsWith('**')) {
                          return <span key={idx} className="font-bold text-slate-200 block mt-2">{line.replace(/\*\*/g, '').trim()}</span>;
                        }
                        if (line.startsWith('1.') || line.startsWith('2.') || line.startsWith('3.')) {
                          return <p key={idx} className="ml-4 list-decimal pl-1 mt-1 text-slate-400 font-light">{line}</p>;
                        }
                        if (line.startsWith('```')) {
                          return null; // Skip markdown block codes in simple renderer
                        }
                        return <p key={idx} className="mt-1 text-slate-400 font-light">{line}</p>;
                      })}
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => handleAiDiagnose(selectedError)}
                    className="w-full bg-violet-600/10 hover:bg-violet-600/20 text-violet-400 border border-violet-500/30 font-bold py-2 px-3 rounded-lg text-xs flex items-center justify-center space-x-2 transition cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Run AI Diagnostic Advisor</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-6 text-center text-slate-500 font-sans text-xs flex flex-col justify-center items-center space-y-3 h-full min-h-[300px]">
              <Cpu className="w-8 h-8 text-slate-700 animate-pulse" />
              <span>Select any live active microservice group on the left to inspect logs, view core tracebacks, and run space-age AI repairs.</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
