/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  GitBranch, 
  GitPullRequest, 
  Terminal, 
  Users, 
  Layers, 
  Puzzle, 
  Sparkles, 
  Compass, 
  Activity, 
  Flame, 
  Cpu, 
  AlertCircle,
  Cloud,
  Mail,
  FileSpreadsheet,
  Radio
} from 'lucide-react';
import { Repository, RepoFile, UserStats } from './types';
import { INITIAL_USER_STATS, INITIAL_REPOSITORIES } from './data/initialData';
import Header from './components/Header';
import RepositoryViewer from './components/RepositoryViewer';
import CodeEditor from './components/CodeEditor';
import IssueBoard from './components/IssueBoard';
import HolographicRoom from './components/HolographicRoom';
import BlockchainSecurity from './components/BlockchainSecurity';
import CommunityMatchmaker from './components/CommunityMatchmaker';
import Marketplace from './components/Marketplace';
import ErrorReporting from './components/ErrorReporting';
import GmailSplicer from './components/GmailSplicer';
import QuantumSheets from './components/QuantumSheets';
import GithubWebhookViewer from './components/GithubWebhookViewer';

export default function App() {
  const [repositories, setRepositories] = useState<Repository[]>(INITIAL_REPOSITORIES);
  const [selectedRepoId, setSelectedRepoId] = useState<string>(INITIAL_REPOSITORIES[0].id);
  const [userStats, setUserStats] = useState<UserStats>(INITIAL_USER_STATS);
  const [activeTab, setActiveTab] = useState<string>('repositories');
  const [activeFile, setActiveFile] = useState<RepoFile | null>(null);
  const [quantumMode, setQuantumMode] = useState<boolean>(true);
  const [xpAnimation, setXpAnimation] = useState<string | null>(null);

  const currentRepo = repositories.find(r => r.id === selectedRepoId) || repositories[0];

  // Progress level logic
  const triggerXpGain = (amount: number) => {
    setUserStats(prev => {
      let nextXp = prev.xp + amount;
      let nextLevel = prev.level;
      let nextLevelXp = prev.nextLevelXp;

      if (nextXp >= nextLevelXp) {
        nextLevel += 1;
        nextXp = nextXp - nextLevelXp;
        // Exponential difficulty curve
        nextLevelXp = Math.round(nextLevelXp * 1.15);
        setXpAnimation(`LEVEL UP! REACHED LEVEL ${nextLevel}`);
      } else {
        setXpAnimation(`+${amount} SYNAPSE XP`);
      }

      return {
        ...prev,
        xp: nextXp,
        level: nextLevel,
        nextLevelXp,
        contributionsToday: prev.contributionsToday + 1
      };
    });

    // Clear XP floating alert
    setTimeout(() => {
      setXpAnimation(null);
    }, 2500);
  };

  // Close editor when changing repositories
  useEffect(() => {
    setActiveFile(null);
  }, [selectedRepoId]);

  return (
    <div className={`min-h-screen bg-sophisticated-bg text-[#E2E8F0] flex flex-col font-sans relative transition-all duration-500 ${
      quantumMode ? 'shadow-inner shadow-violet-500/5' : ''
    }`}>
      {/* Dynamic Floating Gamified XP Alert */}
      {xpAnimation && (
        <div className="fixed bottom-6 right-6 bg-gradient-to-r from-violet-600 to-blue-600 border border-violet-500 text-white px-4 py-2.5 rounded-xl font-mono text-xs font-black z-50 shadow-lg shadow-violet-500/20 animate-bounce flex items-center space-x-2">
          <Sparkles className="w-4 h-4 text-white" />
          <span>{xpAnimation}</span>
        </div>
      )}

      {/* Top Telemetry Header */}
      <Header 
        stats={userStats} 
        setStats={setUserStats}
        activeTab={activeTab} 
        setActiveTab={setActiveTab}
        quantumMode={quantumMode}
        setQuantumMode={setQuantumMode}
      />

      <div className="max-w-7xl mx-auto w-full px-6 py-6 flex-1 flex flex-col lg:flex-row gap-6">
        {/* Left hand command rail (Primary dashboard switching) */}
        <nav className="lg:w-64 shrink-0 space-y-2 bg-sophisticated-sidebar border border-white/10 p-4 rounded-2xl h-fit">
          <div className="text-[10px] font-sans font-bold text-slate-500 uppercase tracking-widest px-3 mb-4">
            Main Splicer Rail
          </div>
          
          <button
            onClick={() => { setActiveTab('repositories'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'repositories' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Terminal className="w-4 h-4 opacity-70" />
              <span>Repositories & Code</span>
            </span>
            <span className="text-[10px] bg-white/5 border border-white/10 text-slate-400 px-1.5 py-0.2 rounded font-mono">
              {repositories.length}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('issues'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'issues' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Activity className="w-4 h-4 opacity-70" />
              <span>Project Kanban Board</span>
            </span>
            <span className="text-[10px] bg-white/5 border border-white/10 text-slate-400 px-1.5 py-0.2 rounded font-mono">
              {currentRepo.issues?.length || 0}
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('hologram'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'hologram' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Compass className="w-4 h-4 opacity-70" />
              <span>Spatial Hologram Room</span>
            </span>
            <span className="text-[10px] text-violet-400 animate-pulse font-mono font-bold">LIVE</span>
          </button>

          <button
            onClick={() => { setActiveTab('blockchain'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'blockchain' 
                ? 'bg-white/5 border-emerald-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Layers className="w-4 h-4 opacity-70" />
              <span>Decentralized Ledger</span>
            </span>
            <span className="text-[10px] bg-emerald-950/40 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-900/50 font-bold font-mono">
              AUDIT
            </span>
          </button>

          <button
            onClick={() => { setActiveTab('matchmaker'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'matchmaker' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Users className="w-4 h-4 opacity-70" />
              <span>AI Community Match</span>
            </span>
            <span className="text-[10px] text-violet-400 font-mono font-bold">98% Match</span>
          </button>

          <button
            onClick={() => { setActiveTab('marketplace'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'marketplace' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Puzzle className="w-4 h-4 opacity-70" />
              <span>AI Tool Marketplace</span>
            </span>
            <span className="text-[10px] bg-violet-950/40 text-violet-400 border border-violet-900/40 px-1 rounded font-mono font-bold">NEW</span>
          </button>

          <button
            onClick={() => { setActiveTab('errorreporting'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'errorreporting' 
                ? 'bg-white/5 border-red-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Cloud className="w-4 h-4 opacity-70" />
              <span>GCP Error Reporting</span>
            </span>
            <span className="text-[10px] bg-red-950/40 text-red-400 border border-red-900/40 px-1 rounded font-mono font-bold">API</span>
          </button>

          <button
            onClick={() => { setActiveTab('gmail'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'gmail' 
                ? 'bg-white/5 border-red-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Mail className="w-4 h-4 opacity-70" />
              <span>Gmail Splicer</span>
            </span>
            <span className="text-[10px] bg-red-950/40 text-red-400 border border-red-900/40 px-1 rounded font-mono font-bold">API</span>
          </button>

          <button
            onClick={() => { setActiveTab('sheets'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'sheets' 
                ? 'bg-white/5 border-emerald-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <FileSpreadsheet className="w-4 h-4 opacity-70" />
              <span>Quantum Sheets</span>
            </span>
            <span className="text-[10px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-1 rounded font-mono font-bold">API</span>
          </button>

          <button
            onClick={() => { setActiveTab('github_webhooks'); setActiveFile(null); }}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-lg text-xs transition-all duration-200 border-l-2 ${
              activeTab === 'github_webhooks' 
                ? 'bg-white/5 border-violet-500 text-white font-bold' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <span className="flex items-center space-x-2.5">
              <Radio className="w-4 h-4 opacity-70" />
              <span>GitHub Interceptor</span>
            </span>
            <span className="text-[10px] bg-violet-950/40 text-violet-400 border border-violet-900/40 px-1 rounded font-mono font-bold">LIVE</span>
          </button>

          {/* Symmetrical timeline summary widgets */}
          <div className="border-t border-white/10 pt-4 mt-6 px-3 space-y-3 font-mono text-[11px] text-slate-500">
            <span className="uppercase font-bold block text-[9px] tracking-widest text-slate-400">Local Synapse Diagnostics</span>
            
            <div className="flex justify-between">
              <span>Timeline Drift:</span>
              <span className="text-slate-300">0.00ms</span>
            </div>

            <div className="flex justify-between">
              <span>Sealed Blocks:</span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span> Verified
              </span>
            </div>

            <div className="flex justify-between">
              <span>Cortex latency:</span>
              <span className="text-violet-400">0.12ms</span>
            </div>
          </div>
        </nav>

        {/* Central Dashboard Frame */}
        <main className="flex-1 min-w-0 bg-sophisticated-panel border border-white/10 rounded-3xl p-6 relative">
          
          {/* Active File editor mode, otherwise normal panels */}
          {activeFile ? (
            <div className="space-y-4">
              <button
                onClick={() => setActiveFile(null)}
                className="text-xs text-slate-400 hover:text-violet-400 transition"
              >
                ← Back to Repository Explorer
              </button>
              <CodeEditor 
                activeFile={activeFile} 
                repositories={repositories}
                setRepositories={setRepositories}
                selectedRepoId={selectedRepoId}
                triggerXpGain={triggerXpGain}
              />
            </div>
          ) : (
            <div>
              {activeTab === 'repositories' && (
                <RepositoryViewer 
                  repositories={repositories}
                  setRepositories={setRepositories}
                  selectedRepoId={selectedRepoId}
                  setSelectedRepoId={setSelectedRepoId}
                  onSelectFile={setActiveFile}
                  currentUserEmail="farhaanbasha7871@gmail.com"
                />
              )}

              {activeTab === 'issues' && (
                <IssueBoard 
                  repositories={repositories}
                  setRepositories={setRepositories}
                  selectedRepoId={selectedRepoId}
                  triggerXpGain={triggerXpGain}
                />
              )}

              {activeTab === 'hologram' && (
                <HolographicRoom />
              )}

              {activeTab === 'blockchain' && (
                <BlockchainSecurity 
                  repositories={repositories}
                  selectedRepoId={selectedRepoId}
                />
              )}

              {activeTab === 'matchmaker' && (
                <CommunityMatchmaker 
                  repositories={repositories}
                  triggerXpGain={triggerXpGain}
                />
              )}

              {activeTab === 'marketplace' && (
                <Marketplace triggerXpGain={triggerXpGain} />
              )}

              {activeTab === 'errorreporting' && (
                <ErrorReporting />
              )}

              {activeTab === 'gmail' && (
                <GmailSplicer />
              )}

              {activeTab === 'sheets' && (
                <QuantumSheets />
              )}

              {activeTab === 'github_webhooks' && (
                <GithubWebhookViewer />
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
