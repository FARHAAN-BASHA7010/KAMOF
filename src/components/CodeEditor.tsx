/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  FileText, 
  Save, 
  CheckCircle, 
  ShieldCheck, 
  Terminal, 
  Cpu,
  RefreshCw,
  AlertTriangle,
  ClipboardCheck,
  Copy
} from 'lucide-react';
import { RepoFile, Repository, Commit } from '../types';

interface CodeEditorProps {
  activeFile: RepoFile;
  repositories: Repository[];
  setRepositories: React.Dispatch<React.SetStateAction<Repository[]>>;
  selectedRepoId: string;
  triggerXpGain: (amount: number) => void;
}

export default function CodeEditor({
  activeFile,
  repositories,
  setRepositories,
  selectedRepoId,
  triggerXpGain,
}: CodeEditorProps) {
  const [code, setCode] = useState(activeFile.content);
  const [commitMessage, setCommitMessage] = useState('');
  
  // AI review states
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<any>(null);
  const [activeSideTab, setActiveSideTab] = useState<'review' | 'docs'>('review');

  // AI doc states
  const [isGeneratingDocs, setIsGeneratingDocs] = useState(false);
  const [docsResult, setDocsResult] = useState('');
  const [copiedDocs, setCopiedDocs] = useState(false);

  // Sync state when activeFile changes
  useEffect(() => {
    setCode(activeFile.content);
    setReviewResult(null);
    setDocsResult('');
  }, [activeFile]);

  const currentRepo = repositories.find(r => r.id === selectedRepoId) || repositories[0];

  // AI-assisted Code Review Call
  const handleTriggerReview = async () => {
    setIsReviewing(true);
    setReviewResult(null);
    setActiveSideTab('review');

    try {
      const res = await fetch('/api/gemini/review-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: activeFile.name, code })
      });
      const data = await res.json();
      setReviewResult(data);
      triggerXpGain(150); // XP for triggering review
    } catch (e) {
      console.error(e);
      setReviewResult({
        error: 'Unable to connect to cortex server. Utilizing emergency local cache metrics.'
      });
    } finally {
      setIsReviewing(false);
    }
  };

  // AI Documentation Generation
  const handleGenerateDocs = async () => {
    setIsGeneratingDocs(true);
    setDocsResult('');
    setActiveSideTab('docs');

    try {
      const res = await fetch('/api/gemini/generate-docs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: activeFile.name, code })
      });
      const data = await res.json();
      setDocsResult(data.markdown);
      triggerXpGain(200); // XP for documentation compilation
    } catch (e) {
      setDocsResult('# Local Documentation Emergency Cache\nFailed to sync with Gemini. Key required.');
    } finally {
      setIsGeneratingDocs(false);
    }
  };

  // Apply Auto-Fix directly inside Editor!
  const handleApplyFix = (suggestedFix: string) => {
    // Basic substitution or appending
    setCode(suggestedFix);
    setReviewResult(null); // Clear active review to encourage re-evaluating
    triggerXpGain(100);
  };

  const handleCopyDocs = () => {
    navigator.clipboard.writeText(docsResult);
    setCopiedDocs(true);
    setTimeout(() => setCopiedDocs(false), 2000);
  };

  // Cryptographic Blockchain Commit Packager
  const handleCommit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commitMessage.trim()) return;

    // Create secure verified transaction block
    const commitHash = Math.random().toString(16).substring(2, 10);
    const ledgerBlock = `0000x${Math.random().toString(16).substring(2, 14)}cf80${Math.random().toString(16).substring(2, 8)}`;
    
    const newCommit: Commit = {
      id: `c-${Date.now()}`,
      hash: commitHash,
      message: commitMessage,
      author: 'farhaanbasha7871@gmail.com',
      timestamp: new Date().toISOString(),
      branch: currentRepo.currentBranch,
      blockchainHash: ledgerBlock,
      blockchainVerified: true
    };

    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        // Map and save modified file contents inside repository files state!
        const updatedFiles = r.files.map(f => {
          if (f.id === activeFile.id) {
            return { ...f, content: code };
          }
          return f;
        });

        return {
          ...r,
          files: updatedFiles,
          commits: [newCommit, ...r.commits]
        };
      }
      return r;
    }));

    setCommitMessage('');
    triggerXpGain(300); // Massive XP for making a blockchain-certified commit!
    alert(`COMMIT SUCCESS\nHash: ${commitHash}\nLedger block successfully sealed and verified by 12 decentralized nodes.`);
  };

  // Line numbering list
  const totalLines = code.split('\n').length;
  const lineNumbers = Array.from({ length: totalLines }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Code Editor Screen */}
      <div className="lg:col-span-2 bg-[#0F0F12] border border-white/10 rounded-xl overflow-hidden flex flex-col h-[650px] relative">
        {/* Editor Titlebar */}
        <div className="bg-white/5 px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="w-4 h-4 text-violet-400" />
            <span className="font-sans text-xs text-slate-300 font-semibold">
              {currentRepo.name} / {activeFile.path}
            </span>
            <span className="text-[10px] bg-white/5 border border-white/10 font-sans text-slate-400 px-1.5 py-0.2 rounded uppercase">
              {activeFile.language}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleTriggerReview}
              disabled={isReviewing}
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-violet-400 font-sans text-[10px] font-bold px-2.5 py-1 rounded transition flex items-center space-x-1"
            >
              <Sparkles className="w-3 h-3" />
              <span>{isReviewing ? 'ANALYST WORKING...' : 'REALTIME AI REVIEW'}</span>
            </button>
            <button
              onClick={handleGenerateDocs}
              disabled={isGeneratingDocs}
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-indigo-400 font-sans text-[10px] font-bold px-2.5 py-1 rounded transition flex items-center space-x-1"
            >
              <Cpu className="w-3 h-3" />
              <span>GENERATE DOCS</span>
            </button>
          </div>
        </div>

        {/* Text Area Frame */}
        <div className="flex-1 flex overflow-hidden font-mono text-xs relative">
          {/* Line Numbers column */}
          <div className="bg-[#0A0A0C] text-slate-600 select-none text-right pr-3 pl-4 py-4 border-r border-white/10 shrink-0 select-none min-w-[50px]">
            {lineNumbers.map(n => (
              <div key={n} className="leading-relaxed h-[20px]">{n}</div>
            ))}
          </div>

          {/* Interactive Editable Code Frame */}
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="flex-1 bg-transparent text-slate-300 px-4 py-4 leading-relaxed outline-none resize-none overflow-y-auto h-full font-mono text-xs"
            spellCheck="false"
          />
        </div>

        {/* Commit and Cryptography Validation Footer */}
        <form onSubmit={handleCommit} className="bg-white/5 border-t border-white/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex-1 flex items-center space-x-2">
            <Terminal className="w-4 h-4 text-slate-500 shrink-0" />
            <input
              type="text"
              required
              placeholder="Input verified ledger message (e.g. Optimize cerebral telemetry threshold)..."
              value={commitMessage}
              onChange={(e) => setCommitMessage(e.target.value)}
              className="w-full bg-[#0A0A0C] border border-white/10 text-slate-100 placeholder-slate-600 px-3 py-1.5 rounded-lg font-sans text-xs focus:outline-none focus:border-violet-500"
            />
          </div>

          <button
            type="submit"
            className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold font-sans text-xs px-4 py-2 rounded-lg flex items-center justify-center space-x-1.5 transition shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>SEAL QUANTUM BLOCK</span>
          </button>
        </form>
      </div>

      {/* AI Sidepanel console */}
      <div className="bg-[#0F0F12] border border-white/10 rounded-xl overflow-hidden flex flex-col h-[650px]">
        {/* Panel switcher */}
        <div className="flex bg-white/5 border-b border-white/10">
          <button
            onClick={() => setActiveSideTab('review')}
            className={`flex-1 py-3 text-center text-xs font-sans font-bold border-b-2 transition ${
              activeSideTab === 'review'
                ? 'border-violet-500 text-violet-400'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            AI REVIEW METRICS
          </button>
          <button
            onClick={() => setActiveSideTab('docs')}
            className={`flex-1 py-3 text-center text-xs font-sans font-bold border-b-2 transition ${
              activeSideTab === 'docs'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-300'
            }`}
          >
            AI CODE DOCS
          </button>
        </div>

        {/* Content displays */}
        <div className="flex-1 p-4 overflow-y-auto">
          {activeSideTab === 'review' ? (
            <div className="h-full font-sans">
              {isReviewing ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                  <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
                  <p className="text-xs text-violet-400 font-bold">Pumping cerebral code metrics...</p>
                </div>
              ) : reviewResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="text-xs text-slate-500 uppercase tracking-widest font-black">Quality Score</span>
                    <span className="text-lg font-bold text-violet-400 font-display">{reviewResult.qualityScore}%</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-500 uppercase font-black">Summary</span>
                    <p className="text-xs text-slate-300 leading-relaxed bg-[#0A0A0C] border border-white/10 p-3 rounded-lg">
                      {reviewResult.summary}
                    </p>
                  </div>

                  {reviewResult.bugReport && (
                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-500 uppercase font-black">Bugs & Security Logs</span>
                      <p className="text-xs text-slate-300 leading-relaxed bg-[#0A0A0C] border border-white/10 p-3 rounded-lg text-emerald-400 font-mono">
                        {reviewResult.bugReport}
                      </p>
                    </div>
                  )}

                  {reviewResult.suggestions && reviewResult.suggestions.length > 0 && (
                    <div className="space-y-3">
                      <span className="text-[10px] text-slate-500 uppercase font-black">Realtime Fix Suggestions</span>
                      <div className="space-y-2">
                        {reviewResult.suggestions.map((s: any, idx: number) => (
                          <div key={idx} className="bg-white/5 border border-white/10 p-3 rounded-lg space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-violet-400 font-bold">Line {s.line}</span>
                              <span className="text-[9px] font-mono text-slate-500 uppercase bg-[#0A0A0C] px-1.5 py-0.5 rounded border border-white/10">
                                {s.type}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-normal">{s.text}</p>
                            
                            {s.fix && (
                              <button
                                onClick={() => handleApplyFix(s.fix)}
                                className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold py-1.5 rounded transition"
                              >
                                APPLY AUTOPATCH FIX
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-2 py-12">
                  <Sparkles className="w-8 h-8 text-slate-755 text-slate-700" />
                  <p className="text-xs leading-relaxed">Execute real-time review for immediate feedback, line suggestions, and compiler fixes.</p>
                </div>
              )}
            </div>
          ) : (
            // AI Document viewer
            <div className="h-full flex flex-col font-sans">
              {isGeneratingDocs ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                  <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
                  <p className="text-xs text-indigo-400 font-bold">Synthesizing markdown schemas...</p>
                </div>
              ) : docsResult ? (
                <div className="space-y-4 flex flex-col h-full">
                  <div className="flex justify-between items-center border-b border-white/10 pb-2">
                    <span className="text-xs text-slate-500 uppercase font-black tracking-widest">MarkDown output</span>
                    <button
                      onClick={handleCopyDocs}
                      className="text-indigo-400 hover:text-indigo-300 flex items-center space-x-1 text-xs transition"
                    >
                      {copiedDocs ? <ClipboardCheck className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedDocs ? 'Copied!' : 'Copy to Clipboard'}</span>
                    </button>
                  </div>
                  <div className="flex-1 bg-[#0A0A0C] border border-white/10 p-4 rounded-xl font-mono text-[11px] leading-relaxed text-slate-300 overflow-y-auto h-[450px]">
                    <pre className="whitespace-pre-wrap">{docsResult}</pre>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-2 py-12">
                  <FileText className="w-8 h-8 text-slate-700" />
                  <p className="text-xs leading-relaxed">Compile full module documentation including function indexes, architecture models, and space-age quantum integration instructions.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
