/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  ShieldCheck, 
  Layers, 
  Compass, 
  Lock, 
  Cpu, 
  CheckCircle,
  Database,
  Search,
  Key
} from 'lucide-react';
import { Repository } from '../types';

interface BlockchainSecurityProps {
  repositories: Repository[];
  selectedRepoId: string;
}

export default function BlockchainSecurity({
  repositories,
  selectedRepoId,
}: BlockchainSecurityProps) {
  const [activeSearch, setActiveSearch] = useState('');
  const currentRepo = repositories.find(r => r.id === selectedRepoId) || repositories[0];
  const commits = currentRepo.commits || [];

  const filteredCommits = commits.filter(c => 
    c.message.toLowerCase().includes(activeSearch.toLowerCase()) ||
    c.hash.toLowerCase().includes(activeSearch.toLowerCase()) ||
    c.blockchainHash.toLowerCase().includes(activeSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Titlebar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-[#0F0F12] border border-white/10 p-4 rounded-xl">
        <div>
          <h2 className="text-base font-bold font-sans text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400 uppercase tracking-wider flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-violet-400" />
            <span>Decentralized Git Ledger Audit</span>
          </h2>
          <p className="text-xs font-sans text-slate-400">Verifying timeline integrity on repository: {currentRepo.name}</p>
        </div>

        {/* Audit Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search verified block hash..."
            value={activeSearch}
            onChange={(e) => setActiveSearch(e.target.value)}
            className="bg-[#0A0A0C] border border-white/10 text-slate-100 placeholder-slate-600 pl-8 pr-3 py-1.5 rounded-lg font-sans text-xs focus:outline-none focus:border-violet-500 w-64"
          />
          <Search className="w-3.5 h-3.5 text-slate-600 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Network Health Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-[#0F0F12] border border-white/10 p-4 rounded-xl space-y-1">
          <Database className="w-5 h-5 text-violet-400" />
          <div className="text-[10px] font-sans text-slate-500 font-bold uppercase">LEDGER HEIGHT</div>
          <div className="text-sm font-bold font-sans text-slate-200">
            Block #{4200 + commits.length}
          </div>
        </div>

        <div className="bg-[#0F0F12] border border-white/10 p-4 rounded-xl space-y-1">
          <Layers className="w-5 h-5 text-indigo-400" />
          <div className="text-[10px] font-sans text-slate-500 font-bold uppercase">CONSENSUS NODES</div>
          <div className="text-sm font-bold font-sans text-slate-200">
            12 active quantum arrays
          </div>
        </div>

        <div className="bg-[#0F0F12] border border-white/10 p-4 rounded-xl space-y-1">
          <Key className="w-5 h-5 text-violet-400" />
          <div className="text-[10px] font-sans text-slate-500 font-bold uppercase">SIGNATURE TYPE</div>
          <div className="text-sm font-bold font-sans text-slate-200 truncate" title="Crystals-Dilithium Lattice Signature">
            Crystal-Dilithium
          </div>
        </div>

        <div className="bg-[#0F0F12] border border-white/10 p-4 rounded-xl space-y-1">
          <Cpu className="w-5 h-5 text-emerald-400" />
          <div className="text-[10px] font-sans text-slate-500 font-bold uppercase">QUANTUM SYNC RATE</div>
          <div className="text-sm font-bold font-sans text-emerald-400">
            100.0% Verified Coherent
          </div>
        </div>
      </div>

      {/* Block Audit Stream */}
      <div className="space-y-4">
        <h3 className="text-xs font-bold font-sans text-slate-400 tracking-wider uppercase">Block Verification Stream</h3>

        <div className="space-y-4">
          {filteredCommits.map((commit, index) => (
            <div
              key={commit.id}
              className="bg-[#0F0F12] border border-white/10 hover:border-violet-500/30 rounded-xl overflow-hidden shadow-md transition animate-fade-in"
            >
              {/* Block Header */}
              <div className="bg-white/5 px-4 py-2.5 flex flex-wrap items-center justify-between border-b border-white/10 gap-2">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-sans font-bold text-violet-400">BLOCK #{4200 + commits.length - index}</span>
                  <span className="text-[10px] font-sans text-slate-600">•</span>
                  <span className="text-[10px] font-sans text-slate-400">Timestamp: {new Date(commit.timestamp).toLocaleString()}</span>
                </div>

                <div className="flex items-center space-x-1.5 text-[10px] font-sans font-bold text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded border border-violet-500/20">
                  <Lock className="w-3.5 h-3.5" />
                  <span>SEALED BY LATTICE KEY</span>
                </div>
              </div>

              {/* Block Details */}
              <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-6 font-sans text-xs">
                {/* Git Metadata */}
                <div className="space-y-1.5 lg:col-span-1 border-r border-white/5 pr-4">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">GIT METADATA</span>
                  <div className="space-y-1 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Commit Hash:</span>
                      <span className="text-violet-400 font-bold">{commit.hash}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Author:</span>
                      <span className="text-slate-300 truncate w-32" title={commit.author}>{commit.author.split('@')[0]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Branch Path:</span>
                      <span className="text-indigo-400">{commit.branch}</span>
                    </div>
                  </div>
                </div>

                {/* Ledger Payload */}
                <div className="space-y-1.5 lg:col-span-1 border-r border-white/5 pr-4">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">LEDGER PAYLOAD DESCRIPTION</span>
                  <p className="text-slate-300 text-[11px] leading-relaxed line-clamp-2 font-mono">
                    {commit.message}
                  </p>
                </div>

                {/* Ledger Proof & double hash */}
                <div className="space-y-1.5 lg:col-span-1 font-mono">
                  <span className="text-[9px] text-slate-500 uppercase font-bold">DOUBLE-VAULT CRYPTOGRAPHIC HASH</span>
                  <div className="bg-[#0A0A0C] border border-white/10 p-2.5 rounded-lg space-y-1">
                    <div className="text-[9px] text-slate-500 uppercase font-sans">Sealed Verification:</div>
                    <div className="text-[10px] text-violet-400 font-bold truncate select-all">{commit.blockchainHash}</div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filteredCommits.length === 0 && (
            <div className="text-center py-12 text-slate-500 font-sans text-xs bg-[#0F0F12] border border-dashed border-white/10 rounded-xl">
              No audited ledger blocks matched your search criteria.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
