/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Compass, 
  Sparkles, 
  Users, 
  GitMerge, 
  Flame, 
  Search, 
  CheckCircle,
  HelpCircle,
  Cpu
} from 'lucide-react';
import { Contributor, Repository } from '../types';
import { TRENDING_PROJECTS, MATCHMAKING_CONTRIBUTORS } from '../data/initialData';

interface CommunityMatchmakerProps {
  repositories: Repository[];
  triggerXpGain: (amount: number) => void;
}

export default function CommunityMatchmaker({
  repositories,
  triggerXpGain,
}: CommunityMatchmakerProps) {
  const [selectedDeveloper, setSelectedDeveloper] = useState<Contributor | null>(null);
  const [matchResponse, setMatchResponse] = useState('');
  const [isMatching, setIsMatching] = useState(false);

  // Generate simulated tech-matching optimization analysis via Gemini simulation
  const handleMatchWithRepo = (dev: Contributor) => {
    setIsMatching(true);
    setMatchResponse('');
    setSelectedDeveloper(dev);

    // Simulated local matching diagnostics showing high tech-alignment
    setTimeout(() => {
      setMatchResponse(`[AI MATCH COMPLETED]
Successfully matched **${dev.name}** with your active repositories:
- Tech Stack Alignment: 98% (Synaptic Rust, Q-Python, Lattice Cryptography)
- Temporal Synergy Index: High (0.94)
- Recommended Assignment: Lead Architect for direct BCI signal-filtering and double-hash ledger protection structures.
- Optimal onboarding: Direct temporal-link merge request on branch "cortex-calibration".`);
      setIsMatching(false);
      triggerXpGain(120);
    }, 1200);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Column 1: AI-Curated Trending Projects */}
      <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center space-x-2 border-b border-white/5 pb-3">
          <Flame className="w-4 h-4 text-violet-400 animate-pulse" />
          <h3 className="text-xs font-bold font-sans text-slate-300 uppercase tracking-wider">
            AI-Curated Trending Projects
          </h3>
        </div>

        <div className="space-y-4">
          {TRENDING_PROJECTS.map((project, idx) => (
            <div
              key={idx}
              className="p-3.5 bg-white/5 border border-white/5 rounded-xl space-y-2.5 hover:border-violet-500/20 transition"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-sans font-bold text-violet-400">/{project.name}</h4>
                <span className="text-[10px] font-sans font-bold text-violet-400">{project.growth}</span>
              </div>
              <p className="text-[11px] font-sans text-slate-400 leading-relaxed">{project.description}</p>
              <div className="flex items-center justify-between text-[10px] font-sans text-slate-500 pt-1 border-t border-white/5">
                <span>Stars: {project.stars}</span>
                <span className="text-indigo-400 font-semibold">{project.tech}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Column 2: Smart Matchmaking Suggestion Profiles */}
      <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-5 space-y-4">
        <div className="flex items-center space-x-2 border-b border-white/5 pb-3">
          <Users className="w-4 h-4 text-violet-400" />
          <h3 className="text-xs font-bold font-sans text-slate-300 uppercase tracking-wider">
            Symmetrical Collaborators
          </h3>
        </div>

        <div className="space-y-4">
          {MATCHMAKING_CONTRIBUTORS.map(dev => (
            <div
              key={dev.id}
              onClick={() => handleMatchWithRepo(dev)}
              className={`p-3.5 border rounded-xl cursor-pointer transition space-y-3 ${
                selectedDeveloper && selectedDeveloper.id === dev.id
                  ? 'bg-violet-500/5 border-violet-500'
                  : 'bg-white/5 border border-white/5 hover:border-violet-500/30'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <img
                    src={dev.avatar}
                    alt={dev.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-xl object-cover border border-white/10 shrink-0"
                  />
                  <div>
                    <h4 className="text-xs font-sans font-bold text-slate-200">{dev.name}</h4>
                    <p className="text-[10px] font-sans text-slate-500 leading-normal">{dev.role}</p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[11px] text-emerald-400 font-sans font-black">
                    {dev.matchScore}% Match
                  </span>
                </div>
              </div>

              <p className="text-[11px] font-sans text-slate-400 leading-relaxed line-clamp-2">
                {dev.bio}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {dev.specialty.map((spec, idx) => (
                  <span
                    key={idx}
                    className="text-[9px] bg-[#0A0A0C] border border-white/10 text-slate-400 px-1.5 py-0.2 rounded font-sans"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Column 3: Symmetrical Alignment Analytics */}
      <div className="bg-[#0F0F12] border border-white/10 rounded-xl p-5 flex flex-col h-full min-h-[300px]">
        <div className="flex items-center space-x-2 border-b border-white/5 pb-3 mb-4">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <h3 className="text-xs font-bold font-sans text-indigo-400 uppercase tracking-wider">
            Symmetrical Match Analytics
          </h3>
        </div>

        <div className="flex-1 bg-[#0A0A0C] border border-white/5 p-4 rounded-xl flex items-center justify-center relative min-h-[220px]">
          {isMatching ? (
            <div className="flex flex-col items-center justify-center text-center space-y-3">
              <Cpu className="w-8 h-8 text-violet-400 animate-spin" />
              <p className="text-xs text-violet-400 font-bold">Aligning tech stacks...</p>
            </div>
          ) : matchResponse ? (
            <div className="w-full text-xs text-slate-300 space-y-3 leading-relaxed">
              <div className="flex items-center space-x-2 text-violet-400 font-bold border-b border-white/5 pb-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>ALIGNMENT DIAGNOSTICS LOGGED</span>
              </div>
              <p className="whitespace-pre-line text-slate-400 font-sans leading-relaxed">{matchResponse}</p>
            </div>
          ) : (
            <div className="text-center text-slate-500 font-sans text-xs max-w-sm space-y-2">
              <HelpCircle className="w-8 h-8 text-slate-700 mx-auto" />
              <span>Select any developer profile on the left to execute temporal-alignment matching analytics.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
