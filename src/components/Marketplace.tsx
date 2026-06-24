/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  Puzzle, 
  Download, 
  CheckCircle, 
  Search, 
  Star, 
  Compass, 
  Sparkles 
} from 'lucide-react';
import { Extension } from '../types';
import { EXTENSIONS_MARKETPLACE } from '../data/initialData';

interface MarketplaceProps {
  triggerXpGain: (amount: number) => void;
}

export default function Marketplace({ triggerXpGain }: MarketplaceProps) {
  const [extensions, setExtensions] = useState<Extension[]>(EXTENSIONS_MARKETPLACE);
  const [activeSearch, setActiveSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const handleToggleInstall = (id: string) => {
    setExtensions(prev => prev.map(ext => {
      if (ext.id === id) {
        const nextState = !ext.installed;
        if (nextState) {
          triggerXpGain(100);
          alert(`INSTALLATION SUCCESS\n"${ext.name}" extension is now synchronized with KAMOF. Features are instantly bound!`);
        } else {
          alert(`REMOVED\n"${ext.name}" extension disconnected successfully.`);
        }
        return { ...ext, installed: nextState };
      }
      return ext;
    }));
  };

  const categories = ['All', 'AI Tools', 'Quantum Extensions', 'Neural Linking', 'Core Utilities'];

  const filteredExtensions = extensions.filter(ext => {
    const matchesSearch = ext.name.toLowerCase().includes(activeSearch.toLowerCase()) || 
                          ext.description.toLowerCase().includes(activeSearch.toLowerCase());
    const matchesCategory = activeCategory === 'All' || ext.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* Search and Category Filterbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-[#0F0F12] border border-white/10 p-4 rounded-xl">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-sans transition cursor-pointer ${
                activeCategory === cat
                  ? 'bg-violet-500/10 border-violet-500 text-violet-400 font-bold'
                  : 'bg-[#0A0A0C] border border-white/10 text-slate-400 hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search AI tools & extensions..."
            value={activeSearch}
            onChange={(e) => setActiveSearch(e.target.value)}
            className="bg-[#0A0A0C] border border-white/10 text-slate-100 placeholder-slate-600 pl-8 pr-3 py-1.5 rounded-lg font-sans text-xs focus:outline-none focus:border-violet-500 w-64"
          />
          <Search className="w-3.5 h-3.5 text-slate-600 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Grid listing */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {filteredExtensions.map(ext => (
          <div
            key={ext.id}
            className="bg-[#0F0F12] border border-white/10 hover:border-violet-500/30 rounded-xl p-5 flex flex-col justify-between h-full hover:shadow-lg transition space-y-4 animate-fade-in"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[9px] bg-white/5 border border-white/10 text-slate-400 px-1.5 py-0.2 rounded font-sans uppercase tracking-wider">
                    {ext.category}
                  </span>
                  <h3 className="text-sm font-sans font-bold text-slate-200 mt-2">{ext.name}</h3>
                </div>

                <div className="flex items-center space-x-1 font-sans text-[11px] text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{ext.rating.toFixed(1)}</span>
                </div>
              </div>

              <p className="text-xs font-sans text-slate-400 leading-relaxed">
                {ext.description}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs font-sans">
              <div className="space-y-0.5">
                <span className="text-[10px] text-slate-500 uppercase font-black block">Author</span>
                <span className="text-slate-300 font-bold">{ext.author}</span>
              </div>

              <div className="flex items-center space-x-3">
                <span className="text-slate-300 font-bold">{ext.price}</span>
                <button
                  onClick={() => handleToggleInstall(ext.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-sans font-bold transition flex items-center space-x-1.5 cursor-pointer ${
                    ext.installed
                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                      : 'bg-gradient-to-r from-violet-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white'
                  }`}
                >
                  {ext.installed ? <CheckCircle className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
                  <span>{ext.installed ? 'SYNCHRONIZED' : 'INSTALL'}</span>
                </button>
              </div>
            </div>
          </div>
        ))}

        {filteredExtensions.length === 0 && (
          <div className="text-center py-12 text-slate-500 font-sans text-xs col-span-2 bg-[#0F0F12] border border-dashed border-white/10 rounded-xl">
            No extensions or tools matched your filters.
          </div>
        )}
      </div>
    </div>
  );
}
