/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Brain, 
  Cpu, 
  Flame, 
  Mic, 
  MicOff, 
  Terminal, 
  Zap, 
  Wifi, 
  ShieldCheck 
} from 'lucide-react';
import { UserStats } from '../types';

interface HeaderProps {
  stats: UserStats;
  setStats: React.Dispatch<React.SetStateAction<UserStats>>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  quantumMode: boolean;
  setQuantumMode: (mode: boolean) => void;
}

export default function Header({
  stats,
  setStats,
  activeTab,
  setActiveTab,
  quantumMode,
  setQuantumMode,
}: HeaderProps) {
  const [isListening, setIsListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [showVoiceHelp, setShowVoiceHelp] = useState(false);
  const [recognition, setRecognition] = useState<any>(null);

  useEffect(() => {
    // Initialize Web Speech API if supported
    const SpeechClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechClass) {
      const rec = new SpeechClass();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        setSpokenText('Listening for commands...');
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        setSpokenText(`Detected: "${transcript}"`);
        handleVoiceCommand(transcript);
      };

      rec.onerror = (e: any) => {
        console.error('Speech error:', e);
        setIsListening(false);
        setSpokenText('Voice telemetry offline or permission denied.');
      };

      rec.onend = () => {
        setIsListening(false);
      };

      setRecognition(rec);
    }
  }, []);

  const handleVoiceCommand = (command: string) => {
    const text = command.trim().toLowerCase();
    
    // Command mapping
    if (text.includes('repository') || text.includes('repositories') || text.includes('code') || text.includes('files')) {
      setActiveTab('repositories');
    } else if (text.includes('board') || text.includes('issue') || text.includes('issues') || text.includes('kanban')) {
      setActiveTab('issues');
    } else if (text.includes('hologram') || text.includes('holographic') || text.includes('space') || text.includes('room')) {
      setActiveTab('hologram');
    } else if (text.includes('blockchain') || text.includes('ledger') || text.includes('security')) {
      setActiveTab('blockchain');
    } else if (text.includes('matchmaker') || text.includes('community') || text.includes('developer')) {
      setActiveTab('matchmaker');
    } else if (text.includes('market') || text.includes('plugin') || text.includes('marketplace')) {
      setActiveTab('marketplace');
    } else if (text.includes('neural') || text.includes('brain') || text.includes('connect')) {
      setStats(prev => ({ ...prev, neuralConnected: !prev.neuralConnected }));
    } else if (text.includes('quantum') || text.includes('timeline') || text.includes('ready')) {
      setQuantumMode(!quantumMode);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      recognition?.stop();
    } else {
      if (recognition) {
        try {
          recognition.start();
        } catch (e) {
          console.error(e);
        }
      } else {
        // Fallback simulation for unsupported browsers/environments
        setIsListening(true);
        setSpokenText('Simulating voice interface... Try typing standard commands.');
        const fakeCommands = [
          'go to board',
          'go to holographic room',
          'go to blockchain',
          'toggle neural link',
          'activate quantum mode',
          'go to repositories'
        ];
        const randomCommand = fakeCommands[Math.floor(Math.random() * fakeCommands.length)];
        
        setTimeout(() => {
          setSpokenText(`Simulated spoken: "${randomCommand}"`);
          handleVoiceCommand(randomCommand);
          setIsListening(false);
        }, 2200);
      }
    }
  };

  return (
    <header className="border-b border-white/10 bg-[#0F0F12] px-6 py-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Brand Logo & Core Status */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-blue-600 rounded-lg flex items-center justify-center font-bold text-white italic font-display">
              K
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl font-bold tracking-tight text-white font-display">
                  KAMOF
                </h1>
                <span className="text-[10px] bg-violet-500/20 border border-violet-500/30 text-violet-400 px-1.5 py-0.5 rounded font-mono font-bold tracking-wider">
                  v2.6-Beta
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-sans">Cortex-Assisted Git Ecosystem</p>
            </div>
          </div>
        </div>

        {/* Dynamic Voice Control Hub */}
        <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
          <div className="relative">
            <button
              onClick={toggleListening}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg border text-xs font-sans transition-all duration-300 ${
                isListening 
                  ? 'bg-red-500/20 border-red-500/50 text-red-400 animate-pulse' 
                  : 'bg-white/5 border-white/10 text-slate-300 hover:text-white hover:border-white/20'
              }`}
            >
              {isListening ? <Mic className="w-4 h-4 text-red-400" /> : <MicOff className="w-4 h-4 text-slate-400" />}
              <span>{isListening ? 'VOICE INGRESS ACTIVE' : 'VOICE NAV COMMANDS'}</span>
            </button>

            {spokenText && (
              <div className="absolute top-12 left-0 right-0 bg-[#0F0F12] border border-white/10 p-2 rounded text-[11px] font-mono text-violet-300 whitespace-nowrap z-50 shadow-xl shadow-black/80 animate-fade-in">
                {spokenText}
              </div>
            )}
          </div>

          <button 
            onClick={() => setShowVoiceHelp(!showVoiceHelp)}
            className="text-[11px] text-slate-400 hover:text-violet-400 font-mono transition"
          >
            [Command List]
          </button>
        </div>

        {/* Synaptic HUD & Telemetry Info */}
        <div className="flex items-center space-x-6 bg-white/5 border border-white/10 rounded-xl p-2.5">
          {/* User Level */}
          <div className="text-right">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">DEV LEVEL</div>
            <div className="text-lg font-bold text-violet-400 font-display flex items-center justify-end space-x-1">
              <Zap className="w-4 h-4 text-violet-400 inline" />
              <span>{stats.level}</span>
            </div>
          </div>

          {/* Contributions Streak */}
          <div className="text-right border-l border-white/10 pl-4">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">SYNAPSE STREAK</div>
            <div className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 font-display flex items-center justify-end space-x-1">
              <Flame className="w-4 h-4 text-orange-500 inline" />
              <span>{stats.streakDays}d</span>
            </div>
          </div>

          {/* Neural Sync Indicator */}
          <div className="text-right border-l border-white/10 pl-4 flex flex-col items-end">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">NEURAL STATUS</div>
            <div className="flex items-center space-x-1.5 mt-1">
              <Brain className={`w-4 h-4 ${stats.neuralConnected ? 'text-violet-400 animate-pulse' : 'text-slate-600'}`} />
              <span className={`text-xs font-bold ${stats.neuralConnected ? 'text-violet-300' : 'text-slate-500'}`}>
                {stats.neuralConnected ? 'CONNECTED' : 'STANDBY'}
              </span>
            </div>
          </div>

          {/* Quantum Mode status */}
          <div className="text-right border-l border-white/10 pl-4 flex flex-col items-end">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">QUANTUM COHERENCE</div>
            <button
              onClick={() => setQuantumMode(!quantumMode)}
              className="flex items-center space-x-1.5 mt-1 hover:brightness-125 transition"
            >
              <Cpu className={`w-4 h-4 ${quantumMode ? 'text-emerald-400 animate-spin-slow' : 'text-slate-600'}`} />
              <span className={`text-xs font-bold ${quantumMode ? 'text-emerald-300' : 'text-slate-500'}`}>
                {quantumMode ? `${stats.quantumSyncLevel}%` : 'OFFLINE'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Voice Assistant Help Guide */}
      {showVoiceHelp && (
        <div className="mt-4 p-4 bg-[#0F0F12] border border-white/10 rounded-xl max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-sans text-slate-300 animate-slide-down">
          <div>
            <h4 className="text-violet-400 font-bold mb-1 font-display uppercase tracking-wider">🧭 Navigation Commands</h4>
            <ul className="space-y-1 text-slate-400">
              <li>• "show repositories" / "go to code"</li>
              <li>• "show board" / "go to issues"</li>
              <li>• "show holographic room"</li>
            </ul>
          </div>
          <div>
            <h4 className="text-violet-400 font-bold mb-1 font-display uppercase tracking-wider">⚡ Dynamic System Controls</h4>
            <ul className="space-y-1 text-slate-400">
              <li>• "toggle neural link" (Sync neural activity)</li>
              <li>• "activate quantum mode" (Sync coherent timelines)</li>
              <li>• "show blockchain" (Verify cryptography ledger)</li>
            </ul>
          </div>
          <div>
            <h4 className="text-violet-400 font-bold mb-1 font-display uppercase tracking-wider">🛸 Ecosystem Navigation</h4>
            <ul className="space-y-1 text-slate-400">
              <li>• "show matchmaking" (AI Match contributor)</li>
              <li>• "show marketplace" (AI Extensions/Tools)</li>
              <li>• [Close via the [Command List] toggle]</li>
            </ul>
          </div>
        </div>
      )}
    </header>
  );
}
