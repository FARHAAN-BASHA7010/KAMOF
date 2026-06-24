/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Sparkles, 
  Plus, 
  Calendar, 
  AlertCircle, 
  CheckSquare, 
  Clock, 
  TrendingUp, 
  BrainCircuit, 
  Cpu,
  User,
  ArrowRight
} from 'lucide-react';
import { Issue, Repository } from '../types';

interface IssueBoardProps {
  repositories: Repository[];
  setRepositories: React.Dispatch<React.SetStateAction<Repository[]>>;
  selectedRepoId: string;
  triggerXpGain: (amount: number) => void;
}

export default function IssueBoard({
  repositories,
  setRepositories,
  selectedRepoId,
  triggerXpGain,
}: IssueBoardProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPriority, setNewPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const currentRepo = repositories.find(r => r.id === selectedRepoId) || repositories[0];
  const issues = currentRepo.issues || [];

  const handleAddIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newIssue: Issue = {
      id: `iss-${Date.now()}`,
      title: newTitle,
      description: newDesc,
      status: 'todo',
      priority: newPriority,
      assignee: 'farhaanbasha7871@gmail.com',
      createdAt: new Date().toISOString(),
    };

    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        return {
          ...r,
          issues: [...(r.issues || []), newIssue]
        };
      }
      return r;
    }));

    setNewTitle('');
    setNewDesc('');
    setShowAddModal(false);
    triggerXpGain(100);
  };

  const updateIssueStatus = (issueId: string, nextStatus: 'backlog' | 'todo' | 'in_progress' | 'done') => {
    setRepositories(prev => prev.map(r => {
      if (r.id === currentRepo.id) {
        return {
          ...r,
          issues: (r.issues || []).map(i => {
            if (i.id === issueId) {
              return { ...i, status: nextStatus };
            }
            return i;
          })
        };
      }
      return r;
    }));

    // If currently selected, sync details
    if (selectedIssue && selectedIssue.id === issueId) {
      setSelectedIssue(prev => prev ? { ...prev, status: nextStatus } : null);
    }
    triggerXpGain(50);
  };

  // Run Gemini Project Planning telemetry on issue
  const handleAnalyzeIssue = async (issue: Issue) => {
    setIsAnalyzing(true);

    try {
      const res = await fetch('/api/gemini/predict-deadline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: issue.title, description: issue.description })
      });
      const data = await res.json();

      setRepositories(prev => prev.map(r => {
        if (r.id === currentRepo.id) {
          return {
            ...r,
            issues: (r.issues || []).map(i => {
              if (i.id === issue.id) {
                return { ...i, aiAnalysis: data, priority: data.autoPriority };
              }
              return i;
            })
          };
        }
        return r;
      }));

      const updatedIssue = { ...issue, aiAnalysis: data, priority: data.autoPriority };
      setSelectedIssue(updatedIssue);
      triggerXpGain(150);
    } catch (e) {
      console.error(e);
      alert('Unable to bind cortex planner. Please verify API configurations.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const columns: { id: 'backlog' | 'todo' | 'in_progress' | 'done'; title: string; color: string }[] = [
    { id: 'backlog', title: 'BACKLOG', color: 'border-white/5 text-slate-500' },
    { id: 'todo', title: 'TO DO', color: 'border-violet-500/30 text-violet-400 font-bold' },
    { id: 'in_progress', title: 'IN PROGRESS', color: 'border-indigo-500/30 text-indigo-400 font-bold' },
    { id: 'done', title: 'SEALED & DEPLOYED', color: 'border-emerald-500/30 text-emerald-400' }
  ];

  return (
    <div className="space-y-6">
      {/* Board titlebar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold font-display text-slate-100 uppercase tracking-wider">
            Repository Project Board
          </h2>
          <p className="text-xs font-sans text-slate-400">Managing tasks inside {currentRepo.name}</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold font-sans text-xs px-3 py-1.5 rounded-lg flex items-center space-x-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          <span>INJECT CYBER ISSUE</span>
        </button>
      </div>

      {/* Kanban Board Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {columns.map(col => {
          const colIssues = issues.filter(i => i.status === col.id);
          
          return (
            <div key={col.id} className="bg-[#0F0F12] border border-white/10 rounded-xl p-4 flex flex-col h-[520px]">
              {/* Column Header */}
              <div className={`border-b pb-2 mb-3 flex items-center justify-between ${col.color}`}>
                <span className="text-xs font-black tracking-widest font-sans">{col.title}</span>
                <span className="text-xs bg-[#0A0A0C] px-2 py-0.5 rounded-md text-slate-400 font-sans">
                  {colIssues.length}
                </span>
              </div>

              {/* Column Issues list */}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {colIssues.map(issue => (
                  <div
                    key={issue.id}
                    onClick={() => setSelectedIssue(issue)}
                    className="p-3.5 bg-white/5 border border-white/10 hover:border-violet-500/30 rounded-xl cursor-pointer transition space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-sans font-bold text-slate-200 line-clamp-2 leading-snug">{issue.title}</h4>
                      <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.2 rounded border ${
                        issue.priority === 'high' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                        issue.priority === 'medium' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                        'bg-slate-500/10 text-slate-400 border-slate-500/20'
                      }`}>
                        {issue.priority}
                      </span>
                    </div>

                    <p className="text-[11px] font-sans text-slate-500 line-clamp-2 leading-relaxed">{issue.description}</p>

                    <div className="flex items-center justify-between border-t border-white/5 pt-2 text-[10px] font-sans text-slate-500">
                      <span className="flex items-center space-x-1">
                        <User className="w-3 h-3 text-slate-600" />
                        <span className="truncate w-20">farhaanbasha</span>
                      </span>
                      {issue.aiAnalysis ? (
                        <span className="flex items-center space-x-1 text-violet-400">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          <span>AI Predicted</span>
                        </span>
                      ) : (
                        <span className="text-[9px] text-slate-600 italic">No AI Analysis</span>
                      )}
                    </div>
                  </div>
                ))}

                {colIssues.length === 0 && (
                  <div className="h-32 border border-dashed border-white/10 rounded-xl flex items-center justify-center text-[10px] font-sans text-slate-600">
                    Empty column sector
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Issue detail panel modal */}
      {selectedIssue && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#0F0F12] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl shadow-black flex flex-col max-h-[90vh]">
            {/* Modal Titlebar */}
            <div className="bg-white/5 px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-violet-400" />
                <span className="font-sans text-xs text-slate-400 uppercase font-bold tracking-wider">Issue Detail Telemetry</span>
              </div>
              <button
                onClick={() => setSelectedIssue(null)}
                className="text-slate-500 hover:text-slate-300 font-sans text-xs"
              >
                [CLOSE]
              </button>
            </div>

            {/* Modal content body */}
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <h3 className="text-base font-sans font-bold text-slate-200">{selectedIssue.title}</h3>
                  <span className={`text-[10px] font-sans font-bold uppercase px-2 py-0.5 rounded border ${
                    selectedIssue.priority === 'high' ? 'bg-red-500/15 text-red-400 border-red-500/20' :
                    selectedIssue.priority === 'medium' ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' :
                    'bg-slate-500/15 text-slate-400 border-slate-500/20'
                  }`}>
                    {selectedIssue.priority} PRIORITY
                  </span>
                </div>
                <p className="text-xs font-sans text-slate-400 leading-relaxed bg-[#0A0A0C] border border-white/10 p-3.5 rounded-lg">
                  {selectedIssue.description || 'No description logged.'}
                </p>
              </div>

              {/* Status Splicing buttons */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-sans text-slate-500 uppercase font-bold tracking-wider">TIMELINE MOVEMENT (STATUS SECTOR)</h4>
                <div className="grid grid-cols-4 gap-2">
                  {(['backlog', 'todo', 'in_progress', 'done'] as const).map(st => (
                    <button
                      key={st}
                      onClick={() => updateIssueStatus(selectedIssue.id, st)}
                      className={`py-2 text-[10px] font-sans font-bold rounded-lg border uppercase transition ${
                        selectedIssue.status === st
                          ? 'bg-violet-500/15 border-violet-500 text-violet-400'
                          : 'bg-[#0A0A0C] border border-white/10 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {st === 'done' ? 'sealed' : st}
                    </button>
                  ))}
                </div>
              </div>

              {/* AI Management predictive diagnostics */}
              <div className="border-t border-white/5 pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-[10px] font-sans text-slate-500 uppercase font-bold tracking-wider flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                    <span>CORTEX ASSISTED PROJECT PLANNER</span>
                  </h4>

                  <button
                    onClick={() => handleAnalyzeIssue(selectedIssue)}
                    disabled={isAnalyzing}
                    className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold font-sans text-[10px] px-3 py-1 rounded-lg flex items-center space-x-1 transition disabled:opacity-50"
                  >
                    <BrainCircuit className="w-3 h-3 animate-pulse" />
                    <span>{isAnalyzing ? 'PLOTS FORMULATING...' : 'RUN GEMINI PM TELEMETRY'}</span>
                  </button>
                </div>

                {selectedIssue.aiAnalysis ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Complexity */}
                    <div className="bg-[#0A0A0C] border border-white/10 p-3.5 rounded-xl text-center space-y-1">
                      <Cpu className="w-5 h-5 text-violet-400 mx-auto animate-pulse" />
                      <div className="text-[10px] font-sans text-slate-500 uppercase font-bold">COMPLEXITY INDEX</div>
                      <div className="text-sm font-bold text-violet-300 font-mono">
                        {selectedIssue.aiAnalysis.complexity}
                      </div>
                    </div>

                    {/* Deadline */}
                    <div className="bg-[#0A0A0C] border border-white/10 p-3.5 rounded-xl text-center space-y-1">
                      <Clock className="w-5 h-5 text-blue-400 mx-auto" />
                      <div className="text-[10px] font-sans text-slate-500 uppercase font-bold">PREDICTED DELIVERY</div>
                      <div className="text-sm font-bold text-blue-300 font-mono">
                        {selectedIssue.aiAnalysis.predictedDeadline}
                      </div>
                    </div>

                    {/* Workflow */}
                    <div className="bg-white/5 border border-white/10 p-3.5 rounded-xl md:col-span-3 space-y-1.5">
                      <div className="flex items-center space-x-1.5 border-b border-white/10 pb-1 mb-2">
                        <TrendingUp className="w-4 h-4 text-emerald-400" />
                        <span className="text-[10px] font-sans text-slate-400 font-bold uppercase">AI OPTIMIZED WORKFLOW PATHWAY</span>
                      </div>
                      <p className="text-xs font-mono text-slate-300 leading-relaxed whitespace-pre-line">
                        {selectedIssue.aiAnalysis.workflowOptimization}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white/5 border border-dashed border-white/10 p-5 rounded-xl text-center font-sans text-[11px] text-slate-500">
                    💡 Trigger Gemini PM Telemetry to automatically compute delivery limits, optimize development workflow paths, and balance active compiler requirements.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add issue Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[#0F0F12] border border-white/10 rounded-2xl p-6 w-full max-w-md space-y-4 animate-fade-in shadow-2xl shadow-black">
            <h3 className="text-sm font-bold font-display text-violet-400 flex items-center space-x-2">
              <Plus className="w-4 h-4" />
              <span>Inject Chronological Issue Block</span>
            </h3>

            <form onSubmit={handleAddIssue} className="space-y-4 font-sans">
              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">ISSUE TITLE</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. synaptics latency loop drift"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-100 placeholder-slate-600 rounded-lg text-xs focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">PRIORITY INDEX</label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as any)}
                  className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-300 rounded-lg text-xs focus:outline-none focus:border-violet-500"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">LOG DESCRIPTION</label>
                <textarea
                  rows={3}
                  placeholder="Summarize the core technical symptoms..."
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-[#0A0A0C] border border-white/10 px-3 py-2 text-slate-100 placeholder-slate-600 rounded-lg text-xs focus:outline-none focus:border-violet-500"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="bg-[#0A0A0C] hover:bg-white/5 border border-white/10 text-slate-400 text-xs px-3 py-1.5 rounded-lg transition"
                >
                  ABORT
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition"
                >
                  INJECT ISSUE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
