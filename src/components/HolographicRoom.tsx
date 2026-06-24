/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { 
  Sparkles, 
  Tv, 
  Activity, 
  Layers, 
  Users, 
  RefreshCw,
  Maximize2,
  Minimize2,
  MessageSquare
} from 'lucide-react';

export default function HolographicRoom() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeFrequency, setActiveFrequency] = useState('8.4 Hz Alpha');
  const [holoFocus, setHoloFocus] = useState<'Structure' | 'Syntax' | 'Security'>('Structure');
  const [fullscreen, setFullscreen] = useState(false);
  const [activeSpeech, setActiveSpeech] = useState<string | null>(
    'Select a floating developer hologram node to bridge temporal collaboration audio.'
  );

  // Simulated holographic team members present in the room
  const virtualTeam = [
    {
      name: 'Dr. Evelyn Sterling',
      specialty: 'Quantum Physicist',
      avatar: 'ES',
      color: 'border-violet-500 text-violet-400',
      speech: 'Reviewing branch chronology. The lattice structure is 99.4% stable, but monitor Grover quantum interference patterns on lines 15-28.'
    },
    {
      name: 'Kaelen Vance',
      specialty: 'Synaptic Engineer',
      avatar: 'KV',
      color: 'border-blue-500 text-blue-400',
      speech: 'Cortex telemetry signals are looking extremely crisp today. Sync rates are peaking around 94% on the main compile path.'
    },
    {
      name: 'Aria Takahashi',
      specialty: 'Decentralized Architect',
      avatar: 'AT',
      color: 'border-emerald-500 text-emerald-400',
      speech: 'Commit blockchain verification is completed on blocks 4208 through 4212. Decentralized double hashing ledger secured.'
    }
  ];

  // Particle simulation loop on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let width = canvas.width = canvas.parentElement?.clientWidth || 600;
    let height = canvas.height = 360;

    // Resizing
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        width = canvas.width = entry.contentRect.width;
        height = canvas.height = 360;
      }
    });
    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const particles: { x: number; y: number; z: number; size: number; text: string; color: string }[] = [];
    const sampleWords = ['impl', 'fn', 'struct', 'cortex_sync', 'quantum', 'let_mut', 'verify', 'blockchain', 'sync_rate', 'sha_double', 'Timeline', 'Grover'];

    // Populate particles representing elements of code in space
    for (let i = 0; i < 60; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 350,
        y: (Math.random() - 0.5) * 350,
        z: (Math.random() - 0.5) * 350,
        size: Math.random() * 2 + 1,
        text: sampleWords[i % sampleWords.length],
        color: i % 3 === 0 ? 'rgba(139, 92, 246, ' : i % 3 === 1 ? 'rgba(99, 102, 241, ' : 'rgba(16, 185, 129, '
      });
    }

    let angleY = 0.004;
    let angleX = 0.002;

    const render = () => {
      ctx.fillStyle = 'rgba(10, 10, 12, 0.2)'; // semi-transparent background for trails
      ctx.fillRect(0, 0, width, height);

      // Render futuristic tracking grid in background
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Draw center focus rings
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.15)';
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 80, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 140, 0, Math.PI * 2);
      ctx.stroke();

      // Project and draw particles
      const cosY = Math.cos(angleY);
      const sinY = Math.sin(angleY);
      const cosX = Math.cos(angleX);
      const sinX = Math.sin(angleX);

      particles.forEach(p => {
        // Rotate around Y axis
        let x1 = p.x * cosY - p.z * sinY;
        let z1 = p.z * cosY + p.x * sinY;

        // Rotate around X axis
        let y2 = p.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.y * sinX;

        p.x = x1;
        p.y = y2;
        p.z = z2;

        // Perspective projection
        const d = 300; // focal length
        const scale = d / (d + z2);
        const projX = width / 2 + x1 * scale;
        const projY = height / 2 + y2 * scale;

        if (projX >= 0 && projX <= width && projY >= 0 && projY <= height) {
          const alpha = Math.min(1, Math.max(0.1, (300 - z2) / 450));
          ctx.fillStyle = p.color + alpha + ')';
          ctx.font = `${Math.max(6, Math.round(9 * scale))}px monospace`;
          ctx.fillText(p.text, projX, projY);

          // Draw small link lines to create constellation feel
          if (Math.abs(z2) < 50) {
            ctx.strokeStyle = `rgba(139, 92, 246, ${alpha * 0.05})`;
            ctx.beginPath();
            ctx.moveTo(width / 2, height / 2);
            ctx.lineTo(projX, projY);
            ctx.stroke();
          }
        }
      });

      // Ambient brainwave sine wave in bottom right
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let x = 0; x < 150; x++) {
        const y = height - 30 + Math.sin(x * 0.15 + Date.now() * 0.01) * 12;
        if (x === 0) ctx.moveTo(width - 170 + x, y);
        else ctx.lineTo(width - 170 + x, y);
      }
      ctx.stroke();

      ctx.fillStyle = 'rgba(139, 92, 246, 0.6)';
      ctx.font = '8px monospace';
      ctx.fillText('CEREBRAL SYNC RATE', width - 170, height - 50);

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Visual Workspace Canvas section */}
      <div className="bg-[#0F0F12] border border-white/10 rounded-xl overflow-hidden relative">
        {/* Visual Titlebar */}
        <div className="bg-white/5 backdrop-blur-md px-4 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Tv className="w-4 h-4 text-violet-400" />
            <span className="font-sans text-xs text-slate-300 font-bold uppercase tracking-wider">
              Immersive Spatial Code visualizer (Holographic Link)
            </span>
          </div>

          <div className="flex items-center space-x-3 text-[10px] font-sans text-slate-400">
            <span className="flex items-center space-x-1">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-ping inline-block" />
              <span>STABLE SYNC</span>
            </span>
          </div>
        </div>

        {/* Spatial canvas */}
        <div className="relative">
          <canvas ref={canvasRef} className="w-full block" />
          
          {/* Spatial controls floating panel */}
          <div className="absolute top-4 left-4 bg-[#0A0A0C]/90 backdrop-blur-md border border-white/10 p-3.5 rounded-xl space-y-2.5 max-w-xs font-sans text-[10px] text-slate-300 shadow-2xl">
            <div className="flex items-center space-x-1 border-b border-white/10 pb-1.5 mb-1.5 text-violet-400 font-bold uppercase">
              <Activity className="w-3.5 h-3.5" />
              <span>HUD Diagnostics</span>
            </div>
            
            <div className="flex justify-between">
              <span>HOLO GRID FOCUS:</span>
              <button 
                onClick={() => setHoloFocus(holoFocus === 'Structure' ? 'Syntax' : holoFocus === 'Syntax' ? 'Security' : 'Structure')}
                className="text-violet-400 font-bold cursor-pointer hover:underline"
              >
                [{holoFocus}]
              </button>
            </div>
            
            <div className="flex justify-between">
              <span>BRAIN COGNITIVE BAND:</span>
              <button
                onClick={() => setActiveFrequency(activeFrequency === '8.4 Hz Alpha' ? '14.2 Hz Beta' : '8.4 Hz Alpha')}
                className="text-indigo-400 font-bold hover:underline"
              >
                {activeFrequency}
              </button>
            </div>

            <div className="flex justify-between">
              <span>Timeline Coherence:</span>
              <span className="text-emerald-400 font-bold">100% Corrective</span>
            </div>
          </div>
        </div>
      </div>

      {/* Realtime collaboration & Holographic avatar nodes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Holographic meeting room avatars */}
        <div className="lg:col-span-1 bg-[#0F0F12] border border-white/10 rounded-xl p-5 space-y-4">
          <div className="flex items-center space-x-2 border-b border-white/5 pb-3">
            <Users className="w-4 h-4 text-violet-400" />
            <h3 className="text-xs font-bold font-sans text-slate-300 uppercase tracking-wider">
              Active Floating Holograms
            </h3>
          </div>

          <p className="text-[11px] font-sans text-slate-500 leading-relaxed">
            Click any active team node to sync chronological spatial feedback from alternate development timelines.
          </p>

          <div className="space-y-3 pt-1">
            {virtualTeam.map((member, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSpeech(`[${member.name}]: "${member.speech}"`)}
                className="w-full flex items-center space-x-3 p-3 bg-white/5 border border-white/5 hover:border-violet-500/30 hover:bg-violet-500/5 rounded-xl text-left transition cursor-pointer"
              >
                <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center font-sans font-bold text-xs shrink-0 animate-pulse ${member.color}`}>
                  {member.avatar}
                </div>
                <div>
                  <h4 className="text-xs font-sans font-bold text-slate-200">{member.name}</h4>
                  <p className="text-[10px] font-sans text-slate-500">{member.specialty}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Temporal Audio feed bubble */}
        <div className="lg:col-span-2 bg-[#0F0F12] border border-white/10 rounded-xl p-5 flex flex-col h-full min-h-[220px]">
          <div className="flex items-center space-x-2 border-b border-white/5 pb-3 mb-4">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            <h3 className="text-xs font-bold font-sans text-indigo-400 uppercase tracking-wider">
              Synaptic Communication Audio Feed
            </h3>
          </div>

          <div className="flex-1 bg-[#0A0A0C] border border-white/5 p-4 rounded-xl flex items-center justify-center relative">
            <p className="font-sans text-xs text-slate-300 leading-relaxed max-w-xl text-center italic">
              {activeSpeech}
            </p>

            <div className="absolute bottom-3 right-4 text-[9px] font-sans text-slate-500">
              ⚡ Decrypting neural audio stream...
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
