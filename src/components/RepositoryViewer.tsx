/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  GitBranch, 
  GitCommit, 
  GitPullRequest, 
  BookOpen, 
  FileCode, 
  Folder, 
  Plus, 
  Search, 
  Sparkles, 
  CheckCircle, 
  ArrowRight, 
  Send,
  AlertTriangle,
  Info,
  Layers,
  Merge
} from 'lucide-react';
import { Repository, RepoFile, PullRequest, Commit, Branch } from '../types';

interface RepositoryViewerProps {
  repositories: Repository[];
  setRepositories: React.Dispatch<React.SetStateAction<Repository[]>>;
  selectedRepoId: string;
  setSelectedRepoId: (id: string) => void;
  onSelectFile: (file: RepoFile) => void;
  currentUserEmail: string;
}

export default function RepositoryViewer({
  repositories,
  setRepositories,
  selectedRepoId,
  setSelectedRepoId,
  onSelectFile,
  currentUserEmail,
}: RepositoryViewerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'files' | 'commits' | 'prs'>('files');
  const [newBranchName, setNewBranchName] = useState('');
  const [showNewBranchModal, setShowNewBranchModal] = useState(false);
  const [selectedPR, setSelectedPR] = useState<PullRequest | null>(null);
  
  // State for making a simulated branch/PR
  const [prTitle, setPrTitle] = useState('');
  const [prDescription, setPrDescription] = useState('');
  const [prSource, setPrSource] = useState('');
  const [prTarget, setPrTarget] = useState('main');
  const [showNewPRModal, setShowNewPRModal] = useState(false);

  // State for AI repo queries
  const [repoQuery, setRepoQuery] = useState('');
  const [queryResponse, setQueryResponse] = useState('');
  const [isQuerying, setIsQuerying] = useState(false);

  const currentRepo = repositories.find(r => r.id === selectedRepoId) || repositories[0];

  const handleBranchChange = (branchName: string) => {
    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        return { ...r, currentBranch: branchName };
      }
      return r;
    }));
  };

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim()) return;

    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        const branchExists = r.branches.some(b => b.name === newBranchName);
        if (branchExists) return r;

        const newBranch: Branch = { name: newBranchName, base: r.currentBranch };
        return {
          ...r,
          branches: [...r.branches, newBranch],
          currentBranch: newBranchName
        };
      }
      return r;
    }));

    setNewBranchName('');
    setShowNewBranchModal(false);
  };

  const handleCreatePR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prTitle.trim() || !prSource) return;

    const newPR: PullRequest = {
      id: `pr-${Date.now()}`,
      title: prTitle,
      description: prDescription,
      sourceBranch: prSource,
      targetBranch: prTarget,
      status: 'open',
      createdAt: new Date().toISOString(),
      author: currentUserEmail,
    };

    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        return {
          ...r,
          pullRequests: [newPR, ...r.pullRequests]
        };
      }
      return r;
    }));

    setPrTitle('');
    setPrDescription('');
    setShowNewPRModal(false);
    
    // Automatically trigger AI Code Review simulated after 2 seconds
    setTimeout(() => {
      triggerAIReviewOnPr(newPR.id);
    }, 1500);
  };

  const triggerAIReviewOnPr = async (prId: string) => {
    // We will do a real AI code review call if a file is present, or a beautiful mock review.
    // Let's call the server for review simulation based on repo files
    const sourceFile = currentRepo.files[0]; // just grab the first file for context
    
    try {
      const res = await fetch('/api/gemini/review-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: sourceFile.name, code: sourceFile.content })
      });
      const data = await res.json();

      setRepositories(prev => prev.map(r => {
        if (r.id === currentRepo.id) {
          return {
            ...r,
            pullRequests: r.pullRequests.map(p => {
              if (p.id === prId) {
                return { ...p, aiReview: data };
              }
              return p;
            })
          };
        }
        return r;
      }));

      // If selected, refresh
      if (selectedPR && selectedPR.id === prId) {
        setSelectedPR(prev => prev ? { ...prev, aiReview: data } : null);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleMergePR = (prId: string) => {
    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        const pr = r.pullRequests.find(p => p.id === prId);
        if (!pr) return r;

        // Generate a merge commit in blockchain format!
        const mergeCommitHash = Math.random().toString(16).substring(2, 10);
        const mergeCommit: Commit = {
          id: `c-merge-${Date.now()}`,
          hash: mergeCommitHash,
          message: `Merge pull request #${pr.id.split('-')[1]} from ${pr.sourceBranch} into ${pr.targetBranch}`,
          author: currentUserEmail,
          timestamp: new Date().toISOString(),
          branch: pr.targetBranch,
          blockchainHash: `0000x${Math.random().toString(16).substring(2, 12)}...`,
          blockchainVerified: true
        };

        return {
          ...r,
          commits: [mergeCommit, ...r.commits],
          currentBranch: pr.targetBranch,
          pullRequests: r.pullRequests.map(p => {
            if (p.id === prId) {
              return { ...p, status: 'merged' };
            }
            return p;
          })
        };
      }
      return r;
    }));

    setSelectedPR(null);
  };

  // Natural Language Repository AI Queries
  const handleQueryRepo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoQuery.trim()) return;

    setIsQuerying(true);
    setQueryResponse('');

    try {
      const response = await fetch('/api/gemini/query-repo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          files: currentRepo.files,
          query: repoQuery
        })
      });
      const data = await response.json();
      setQueryResponse(data.answer);
    } catch (e) {
      setQueryResponse('Cortex telemetry search failed. Ensure Gemini Key is correctly bound.');
    } finally {
      setIsQuerying(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Repo Header bar with selection */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white/5 p-4 border border-white/10 rounded-xl">
        <div className="flex items-center space-x-3">
          <Layers className="w-5 h-5 text-violet-400" />
          <select
            value={selectedRepoId}
            onChange={(e) => {
              setSelectedRepoId(e.target.value);
              setSelectedPR(null);
            }}
            className="bg-[#0A0A0C] border border-white/10 text-slate-100 px-3 py-1.5 rounded-lg font-sans text-sm focus:outline-none focus:border-violet-500"
          >
            {repositories.map(repo => (
              <option key={repo.id} value={repo.id}>{repo.name}</option>
            ))}
          </select>
          <span className="text-xs font-mono text-slate-500">
            {currentRepo.isPrivate ? 'PRIVATE SECURE' : 'PUBLIC'}
          </span>
        </div>

        {/* Branch selectors */}
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1 bg-white/5 border border-white/10 px-3 py-1.5 rounded-lg">
            <GitBranch className="w-4 h-4 text-violet-400" />
            <select
              value={currentRepo.currentBranch}
              onChange={(e) => handleBranchChange(e.target.value)}
              className="bg-transparent text-slate-100 font-sans text-xs focus:outline-none"
            >
              {currentRepo.branches.map(b => (
                <option key={b.name} value={b.name}>{b.name}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowNewBranchModal(true)}
            className="bg-[#0A0A0C] border border-white/10 hover:border-violet-500 text-violet-400 hover:text-violet-300 p-2 rounded-lg transition"
            title="Create Alternate Branch Timeline"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Tabs Header */}
      <div className="flex border-b border-white/10">
        <button
          onClick={() => { setActiveSubTab('files'); setSelectedPR(null); }}
          className={`px-4 py-2 text-xs font-sans font-medium border-b-2 transition ${
            activeSubTab === 'files' 
              ? 'border-violet-500 text-violet-400 font-bold' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4 inline mr-1.5" />
          FILESYSTEM
        </button>
        <button
          onClick={() => { setActiveSubTab('commits'); setSelectedPR(null); }}
          className={`px-4 py-2 text-xs font-sans font-medium border-b-2 transition ${
            activeSubTab === 'commits' 
              ? 'border-violet-500 text-violet-400 font-bold' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitCommit className="w-4 h-4 inline mr-1.5" />
          COMMIT HISTORY
        </button>
        <button
          onClick={() => { setActiveSubTab('prs'); setSelectedPR(null); }}
          className={`px-4 py-2 text-xs font-sans font-medium border-b-2 transition ${
            activeSubTab === 'prs' 
              ? 'border-violet-500 text-violet-400 font-bold' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <GitPullRequest className="w-4 h-4 inline mr-1.5" />
          PULL REQUESTS ({currentRepo.pullRequests.filter(p => p.status === 'open').length})
        </button>
      </div>

      {/* Subtab Content Panels */}
      {activeSubTab === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* File explorer listing */}
          <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-4 lg:col-span-1">
            <h3 className="text-xs font-bold font-sans text-slate-500 uppercase mb-3 tracking-widest">Repository Files</h3>
            <div className="space-y-1">
              {currentRepo.files.map(file => (
                <button
                  key={file.id}
                  onClick={() => onSelectFile(file)}
                  className="w-full flex items-center space-x-2.5 px-3 py-2.5 rounded-lg border border-transparent bg-white/5 hover:bg-violet-500/10 hover:border-violet-500/30 text-left text-xs font-mono text-slate-300 hover:text-violet-400 transition duration-200"
                >
                  <FileCode className="w-4 h-4 text-violet-400" />
                  <span className="truncate">{file.path}</span>
                </button>
              ))}
            </div>

            <div className="mt-4 p-3 bg-white/5 border border-white/10 rounded-lg text-center">
              <p className="text-[11px] text-slate-500 font-sans">
                💡 Select a file to view and trigger AI-assisted inline analysis or auto-fix operations.
              </p>
            </div>
          </div>

          {/* AI Repository Query Console */}
          <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-4 lg:col-span-2 flex flex-col h-full min-h-[300px]">
            <div className="flex items-center space-x-2 border-b border-white/10 pb-3 mb-4">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <h3 className="text-sm font-bold font-display text-violet-400">Natural Language Repository Agent</h3>
            </div>

            <form onSubmit={handleQueryRepo} className="flex gap-2">
              <input
                type="text"
                placeholder="Ask KAMOF: 'Show me all files about synapses' or 'How does latency_tuner optimize state?'..."
                value={repoQuery}
                onChange={(e) => setRepoQuery(e.target.value)}
                className="flex-1 bg-[#0A0A0C] border border-white/10 text-slate-100 placeholder-slate-500 px-3 py-2 rounded-lg font-sans text-xs focus:outline-none focus:border-violet-500"
              />
              <button
                type="submit"
                disabled={isQuerying}
                className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold px-4 rounded-lg flex items-center justify-center transition disabled:opacity-50"
              >
                {isQuerying ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>

            {/* Answer Display */}
            <div className="flex-1 mt-4 p-4 bg-white/5 border border-white/10 rounded-lg font-sans text-xs text-slate-300 leading-relaxed overflow-y-auto max-h-[220px]">
              {queryResponse ? (
                <div className="space-y-2">
                  <div className="text-[10px] text-violet-400 font-bold uppercase tracking-wider">Cortex Intelligence Core Answer:</div>
                  <p className="whitespace-pre-line font-mono">{queryResponse}</p>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center py-8">
                  <Search className="w-8 h-8 text-slate-700 mb-2" />
                  <span>Ask natural language questions about files, commits, and configurations in this repository.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Commits History Timeline */}
      {activeSubTab === 'commits' && (
        <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-6">
          <h3 className="text-sm font-bold font-sans text-slate-300 mb-4 uppercase tracking-wider">Verified Secure Ledger Commit Timeline</h3>
          
          <div className="relative border-l border-white/10 pl-6 space-y-6">
            {currentRepo.commits.map(commit => (
              <div key={commit.id} className="relative">
                {/* Timeline node */}
                <span className="absolute -left-9 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#0A0A0C] border border-violet-500/40">
                  <GitCommit className="h-3 w-3 text-violet-400" />
                </span>

                <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 hover:border-violet-500/30 transition">
                  <div className="space-y-1">
                    <h4 className="text-xs font-sans font-bold text-slate-200">{commit.message}</h4>
                    <div className="flex flex-wrap items-center gap-x-3 text-[11px] font-mono text-slate-500">
                      <span>Author: <strong className="text-slate-400">{commit.author}</strong></span>
                      <span>•</span>
                      <span>Branch: <span className="text-purple-400">{commit.branch}</span></span>
                      <span>•</span>
                      <span>{new Date(commit.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Blockchain Signature verification badge */}
                  <div className="flex items-center space-x-2 bg-[#0A0A0C] border border-white/10 rounded-lg p-2 max-w-xs">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="font-mono text-[10px]">
                      <div className="text-emerald-400 font-bold uppercase">BLOCKCHAIN SECURED</div>
                      <div className="text-slate-500 truncate w-32">{commit.blockchainHash}</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pull Requests list & detail pages */}
      {activeSubTab === 'prs' && (
        <div>
          {!selectedPR ? (
            <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h3 className="text-sm font-bold font-sans text-slate-300 uppercase tracking-wider">Active Pull Request Cycles</h3>
                <button
                  onClick={() => setShowNewPRModal(true)}
                  className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg flex items-center space-x-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>CREATE PULL REQUEST</span>
                </button>
              </div>

              {currentRepo.pullRequests.length === 0 ? (
                <div className="text-center py-12 text-slate-500 font-sans text-xs">
                  No active pull requests in this timeline. Try creating one!
                </div>
              ) : (
                <div className="space-y-3">
                  {currentRepo.pullRequests.map(pr => (
                    <div
                      key={pr.id}
                      onClick={() => setSelectedPR(pr)}
                      className="flex flex-col md:flex-row md:items-center md:justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:border-violet-500/30 cursor-pointer transition"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center space-x-2">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider font-sans font-bold ${
                            pr.status === 'open' 
                              ? 'bg-violet-500/10 text-violet-400 border border-violet-500/30' 
                              : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          }`}>
                            {pr.status}
                          </span>
                          <h4 className="text-xs font-sans font-bold text-slate-200">{pr.title}</h4>
                        </div>
                        <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-500">
                          <span className="text-slate-400">{pr.author}</span>
                          <span>•</span>
                          <span className="text-purple-400 bg-purple-500/10 px-1 py-0.2 rounded border border-purple-500/20">{pr.sourceBranch}</span>
                          <ArrowRight className="w-3 h-3 text-slate-600" />
                          <span className="text-violet-400 bg-violet-500/10 px-1 py-0.2 rounded border border-violet-500/20">{pr.targetBranch}</span>
                        </div>
                      </div>

                      {/* AI Review mini metrics */}
                      <div className="mt-3 md:mt-0 flex items-center space-x-3">
                        {pr.aiReview ? (
                          <div className="flex items-center space-x-2 bg-violet-500/10 border border-violet-500/30 px-3 py-1.5 rounded-lg">
                            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                            <span className="text-[11px] font-sans text-violet-300 font-medium">
                              AI Reviewed (Score: {pr.aiReview.qualityScore}%)
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] font-sans text-slate-600 italic">AI Review Pending</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            // PR Detail page with full AI Assisted Code Review!
            <div className="space-y-6">
              <button
                onClick={() => setSelectedPR(null)}
                className="text-xs font-sans text-slate-400 hover:text-violet-400 transition"
              >
                ← Return to Pull Requests List
              </button>

              <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-6 space-y-6">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-white/10 pb-5">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold tracking-wider ${
                        selectedPR.status === 'open' ? 'bg-violet-500/10 text-violet-400' : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        {selectedPR.status.toUpperCase()}
                      </span>
                      <h3 className="text-base font-sans font-bold text-slate-100">{selectedPR.title}</h3>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed font-sans">{selectedPR.description}</p>
                    <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-500">
                      <span>Source: <strong className="text-purple-400">{selectedPR.sourceBranch}</strong></span>
                      <ArrowRight className="w-3 h-3 text-slate-600" />
                      <span>Target: <strong className="text-violet-400">{selectedPR.targetBranch}</strong></span>
                      <span>• Created: {new Date(selectedPR.createdAt).toLocaleString()}</span>
                    </div>
                  </div>

                  {selectedPR.status === 'open' && (
                    <button
                      onClick={() => handleMergePR(selectedPR.id)}
                      className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-lg flex items-center space-x-2 transition"
                    >
                      <Merge className="w-4 h-4" />
                      <span>MERGE COHERENT TIMELINE</span>
                    </button>
                  )}
                </div>

                {/* AI Review section */}
                {selectedPR.aiReview ? (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Review summary and metrics */}
                    <div className="lg:col-span-1 bg-white/5 border border-white/10 rounded-xl p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-violet-400 tracking-wider font-sans uppercase">CORTEX HEALTH METRICS</h4>
                        <Sparkles className="w-4 h-4 text-violet-400" />
                      </div>
                      
                      {/* Quality meter */}
                      <div className="text-center py-4 bg-[#0A0A0C] border border-white/10 rounded-xl">
                        <div className="text-3xl font-bold text-violet-400 font-display">
                          {selectedPR.aiReview.qualityScore}%
                        </div>
                        <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-1 font-bold">
                          COGNITIVE STABILITY SCORE
                        </div>
                      </div>

                      <div className="text-xs text-slate-300 leading-relaxed space-y-3 font-sans">
                        <div className="text-slate-500 font-bold uppercase text-[10px]">AI CO-PILOT ASSESSMENTS:</div>
                        <p>{selectedPR.aiReview.summary}</p>
                      </div>

                      <div className="border-t border-white/10 pt-3 text-xs text-slate-300 space-y-2 font-sans">
                        <div className="text-slate-500 font-bold uppercase text-[10px]">BUG & INTEGRITY LOG:</div>
                        <div className="flex items-start space-x-2 bg-[#0A0A0C] border border-white/10 p-2.5 rounded-lg">
                          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <p className="text-[11px] text-slate-400 leading-normal font-mono">{selectedPR.aiReview.bugReport}</p>
                        </div>
                      </div>
                    </div>

                    {/* Inline suggestions panel */}
                    <div className="lg:col-span-2 space-y-4">
                      <h4 className="text-xs font-bold text-slate-400 tracking-wider font-sans uppercase">AI ASSISTED CODE REVISIONS</h4>
                      <div className="space-y-3.5">
                        {selectedPR.aiReview.suggestions.map((s, index) => (
                          <div key={index} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                            <div className="bg-white/5 px-4 py-2 flex items-center justify-between border-b border-white/10">
                              <span className="text-xs font-sans text-slate-400 flex items-center space-x-1.5">
                                {s.type === 'error' && <AlertTriangle className="w-3.5 h-3.5 text-red-400" />}
                                {s.type === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />}
                                {s.type === 'info' && <Info className="w-3.5 h-3.5 text-violet-400" />}
                                <span>Line {s.line} • Suggestion</span>
                              </span>
                              <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                s.type === 'error' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                                s.type === 'warning' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
                                'bg-violet-500/10 text-violet-400 border border-violet-500/20'
                              }`}>
                                {s.type}
                              </span>
                            </div>
                            <div className="p-4 space-y-3">
                              <p className="text-xs text-slate-300 font-sans">{s.text}</p>
                              {s.fix && (
                                <div className="space-y-1.5">
                                  <div className="text-[10px] text-slate-500 uppercase font-black font-sans">AUTO-REVISION RECOMMENDATION:</div>
                                  <pre className="bg-[#0A0A0C] border border-white/10 rounded p-2.5 text-[11px] font-mono text-emerald-400 overflow-x-auto">
                                    {s.fix}
                                  </pre>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 bg-white/5 border border-white/10 rounded-xl space-y-4">
                    <div className="w-12 h-12 rounded-full bg-violet-500/10 flex items-center justify-center mx-auto">
                      <Sparkles className="w-6 h-6 text-violet-400 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-xs font-sans font-bold text-slate-300">Evaluating Cerebral Code Delta...</h4>
                      <p className="text-[11px] text-slate-500 font-sans">KAMOF Cognitive Engine is executing deep logic verification.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* New Alternate Branch Modal */}
      {showNewBranchModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0F0F12] border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4 animate-fade-in shadow-2xl shadow-black">
            <h3 className="text-sm font-bold font-display text-violet-400 flex items-center space-x-2">
              <GitBranch className="w-4 h-4" />
              <span>Splice Alternate Timeline Branch</span>
            </h3>
            <p className="text-xs font-sans text-slate-400 leading-relaxed">
              This spawns a parallel Git timeline stemming from <span className="text-purple-400 font-semibold font-mono">"{currentRepo.currentBranch}"</span>.
            </p>
            <form onSubmit={handleCreateBranch} className="space-y-3">
              <input
                type="text"
                required
                placeholder="e.g. quantum-encryption-layer"
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-100 placeholder-slate-600 rounded-lg font-sans text-xs focus:outline-none focus:border-violet-500"
              />
              <div className="flex justify-end space-x-2 pt-2 font-sans">
                <button
                  type="button"
                  onClick={() => setShowNewBranchModal(false)}
                  className="bg-[#0A0A0C] hover:bg-white/5 border border-white/10 text-slate-400 font-semibold text-xs px-3 py-1.5 rounded-lg transition"
                >
                  ABORT
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition"
                >
                  SPLICE BRANCH
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New PR Modal */}
      {showNewPRModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0F0F12] border border-white/10 rounded-2xl p-6 w-full max-w-lg space-y-4 animate-fade-in shadow-2xl shadow-black">
            <h3 className="text-sm font-bold font-display text-violet-400 flex items-center space-x-2">
              <GitPullRequest className="w-4 h-4" />
              <span>Initiate Timeline Merger (Pull Request)</span>
            </h3>
            
            <form onSubmit={handleCreatePR} className="space-y-4 font-sans">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Title</label>
                <input
                  type="text"
                  required
                  placeholder="Summarize the core chronological changes..."
                  value={prTitle}
                  onChange={(e) => setPrTitle(e.target.value)}
                  className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-100 placeholder-slate-600 rounded-lg text-xs focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Timeline Splices (Branches)</label>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#0A0A0C] border border-white/10 p-2 rounded-lg flex flex-col">
                    <span className="text-[9px] text-slate-500">SOURCE BRANCH</span>
                    <select
                      required
                      value={prSource}
                      onChange={(e) => setPrSource(e.target.value)}
                      className="bg-transparent text-slate-300 font-sans text-xs mt-1 focus:outline-none"
                    >
                      <option value="">Select source branch...</option>
                      {currentRepo.branches.filter(b => b.name !== 'main').map(b => (
                        <option key={b.name} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="bg-[#0A0A0C] border border-white/10 p-2 rounded-lg flex flex-col">
                    <span className="text-[9px] text-slate-500">TARGET BRANCH</span>
                    <select
                      value={prTarget}
                      onChange={(e) => setPrTarget(e.target.value)}
                      className="bg-transparent text-slate-300 font-sans text-xs mt-1 focus:outline-none"
                    >
                      <option value="main">main</option>
                      {currentRepo.branches.map(b => (
                        <option key={b.name} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Description</label>
                <textarea
                  rows={3}
                  placeholder="Detail changes. This activates the Gemini automatic review core..."
                  value={prDescription}
                  onChange={(e) => setPrDescription(e.target.value)}
                  className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-100 placeholder-slate-600 rounded-lg text-xs focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPRModal(false)}
                  className="bg-[#0A0A0C] hover:bg-white/5 border border-white/10 text-slate-400 font-bold text-xs px-3 py-1.5 rounded-lg transition"
                >
                  ABORT
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition"
                >
                  INITIATE MERGER
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
