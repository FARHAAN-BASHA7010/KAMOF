/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Repository, Contributor, Extension, Badge, UserStats } from '../types';

export const INITIAL_USER_STATS: UserStats = {
  level: 42,
  xp: 8400,
  nextLevelXp: 10000,
  contributionsToday: 14,
  streakDays: 124,
  neuralConnected: true,
  quantumSyncLevel: 87,
};

export const INITIAL_REPOSITORIES: Repository[] = [
  {
    id: 'repo-1',
    name: 'neural-uplink-driver',
    description: 'Direct-to-cortex telemetry systems and synaptic keyboard simulators for high-bandwidth developers.',
    isPrivate: false,
    stars: 1240,
    forks: 312,
    createdAt: '2026-01-12',
    currentBranch: 'main',
    neuralSyncScore: 94,
    quantumReady: true,
    branches: [
      { name: 'main', base: '' },
      { name: 'cortex-calibration', base: 'main' },
      { name: 'hotfix-synaptic-latency', base: 'main' },
    ],
    files: [
      {
        id: 'f-1-1',
        name: 'synaptic_sync.rs',
        path: 'synaptic_sync.rs',
        language: 'rust',
        content: `// KAMOF Synaptic Synapse Telemetry Sync Module
// Conceptual Brain-Computer Interface (BCI) Keyboard simulation
use std::sync::atomic::{AtomicU32, Ordering};

pub struct CortexCalibrator {
    calibration_index: AtomicU32,
    alpha_threshold: f64,
}

impl CortexCalibrator {
    pub fn new(alpha_threshold: f64) -> Self {
        CortexCalibrator {
            calibration_index: AtomicU32::new(0),
            alpha_threshold,
        }
    }

    /// Read raw synaptic signals and map them to direct virtual key inputs
    pub fn process_cerebral_impulses(&self, channel_data: &[f64]) -> Result<String, &'static str> {
        if channel_data.is_empty() {
            return Err("No cognitive impulses detected. Ensure neural headband is calibrated.");
        }

        let mean_amplitude: f64 = channel_data.iter().sum::<f64>() / channel_data.len() as f64;
        
        // Check for elevated focus bands (12Hz - 30Hz Beta waves)
        if mean_amplitude > self.alpha_threshold {
            self.calibration_index.fetch_add(1, Ordering::SeqCst);
            Ok(String::from("SYS_STABLE: Brainwaves mapped with 0.12ms neural latency."))
        } else {
            // WARNING: Brainwave latency spike detected
            Err("ERR_LATENCY: Cognitive fatigue detected. Auto-activating micro-dose relaxation prompts.")
        }
    }
}`
      },
      {
        id: 'f-1-2',
        name: 'latency_tuner.ts',
        path: 'latency_tuner.ts',
        language: 'typescript',
        content: `// Cognitive balancing and brainwave frequency optimizer
export interface NeuralWaveforms {
  alpha: number; // 8-12 Hz (Relaxation)
  beta: number;  // 12-30 Hz (Active/Focus)
  theta: number; // 4-8 Hz (Flow state)
}

export function calculateFlowStateIndex(waves: NeuralWaveforms): number {
  if (waves.beta === 0) return 0;
  
  // Synthesize optimal flow ratio (theta combined with active beta)
  const flowIndex = (waves.theta * 1.5 + waves.alpha * 0.8) / waves.beta;
  
  // Return flow score mapped between 0 and 100%
  return Math.min(100, Math.max(0, Math.round(flowIndex * 100)));
}

export function autoTuneCompilerPriority(flowIndex: number): string {
  if (flowIndex > 80) {
    return "QUANTUM_MODE: Synaptic focus optimal. Suppressing secondary code-lint warnings to sustain flow.";
  } else if (flowIndex < 30) {
    return "SUGGEST_COFFEE: Cognitive fatigue detected. Injecting auto-documentation comments to guide navigation.";
  }
  return "STANDARD_COMPILER: Smooth telemetry.";
}`
      },
      {
        id: 'f-1-3',
        name: 'README.md',
        path: 'README.md',
        language: 'markdown',
        content: `# KAMOF Neural Uplink Driver

Futuristic brainwave control system mapped to automated code compiling and navigation.

## Features
- **Synaptic Mapping**: Connects to EEG bands using conceptual Bluetooth Neural Links.
- **Auto-Linter tuning**: Tunes lint alert strictness in real-time based on cognitive flow.
- **Quantum ready**: Bundled to run on holographic quantum arrays.

## Instructions
Calibration is performed automatically when you focus on the central telemetry ring in the holographic workspace.`
      }
    ],
    commits: [
      {
        id: 'c-1-1',
        hash: 'a9f2bc3d',
        message: 'Optimize cognitive mapping for Rust cerebral event listeners',
        author: 'farhaanbasha7871@gmail.com',
        timestamp: '2026-06-22T14:32:00Z',
        branch: 'main',
        blockchainHash: '0000x89fc928bbdf9c28892d11cd38fabc988ef110bc82eeaa98b98fbc188f',
        blockchainVerified: true
      },
      {
        id: 'c-1-2',
        hash: 'b1f0c2e3',
        message: 'Add synaptic latency tuner and flow index algorithms',
        author: 'ai-architect@kamof.io',
        timestamp: '2026-06-20T10:15:00Z',
        branch: 'main',
        blockchainHash: '0000x92fca339bdcc92812d11bc999abc38fdff110bf82ccaa91a98aac122d',
        blockchainVerified: true
      },
      {
        id: 'c-1-3',
        hash: '77fcfd8c',
        message: 'Initial workspace framework for direct cortex interaction',
        author: 'kamof-agent@kamof.io',
        timestamp: '2026-06-18T09:00:00Z',
        branch: 'main',
        blockchainHash: '0000x12fbc982aef9c28812d11cd38fabc188ef110bc82eeaa98b98fbc111e',
        blockchainVerified: true
      }
    ],
    pullRequests: [
      {
        id: 'pr-1-1',
        title: 'Calibrate focus waves and optimize motor-cortex feedback',
        description: 'This pull request refactors the beta/theta band processor to minimize synaptic backpressure on rapid code generation. Integrates AI-curated neural thresholds.',
        sourceBranch: 'cortex-calibration',
        targetBranch: 'main',
        status: 'open',
        createdAt: '2026-06-23T08:12:00Z',
        author: 'neuro-coder@kamof.io',
        aiReview: {
          summary: 'Reviewing cerebral signals telemetry. The algorithm is syntactically correct, but latency tuning reveals a edge-case scenario where hyper-focus might trigger compiler suppression thresholds incorrectly.',
          qualityScore: 91,
          suggestions: [
            {
              line: 12,
              text: 'Consider adding a hard safety cap on compilation suppressions to protect developers from accidental infinite loops during extreme flow states.',
              type: 'warning',
              fix: 'flowIndex = Math.min(flowIndex, 98);'
            },
            {
              line: 22,
              text: 'Optimized Rust synchronization mutex for cognitive telemetry streams to avoid memory leak.',
              type: 'info',
              fix: 'use std::sync::Arc;'
            }
          ],
          bugReport: 'No major memory leaks or critical overflows detected. Synaptic sync is 94% verified.'
        }
      },
      {
        id: 'pr-1-2',
        title: 'Synaptic latency hotfix for Bluetooth Neural headwear',
        description: 'Addresses feedback loops that cause minor muscle twitches when code compiling fails.',
        sourceBranch: 'hotfix-synaptic-latency',
        targetBranch: 'main',
        status: 'merged',
        createdAt: '2026-06-21T18:40:00Z',
        author: 'farhaanbasha7871@gmail.com'
      }
    ],
    issues: [
      {
        id: 'iss-1-1',
        title: 'Cerebral twitch feedback loop on compiler syntax error',
        description: 'When the linter outputs an error, the neural feedback loop echoes a high-voltage impulse. This can cause minor physical eye-twitches. We need to soft-clamp synaptic warnings.',
        status: 'todo',
        priority: 'high',
        assignee: 'farhaanbasha7871@gmail.com',
        createdAt: '2026-06-22T19:30:00Z',
        aiAnalysis: {
          complexity: 'High',
          predictedDeadline: '2026-06-24 (24 hours)',
          workflowOptimization: 'Inject an isolation-gate filter in the telemetry parser to suppress output if error states exceed 480 millivolts.',
          autoPriority: 'high'
        }
      },
      {
        id: 'iss-1-2',
        title: 'Incorporate quantum key distribution into commit authentication',
        description: 'Transition from ECDSA signatures to post-quantum crystal-dilithium signatures to prevent quantum decryption of repository history.',
        status: 'in_progress',
        priority: 'medium',
        assignee: 'quantum-eng@kamof.io',
        createdAt: '2026-06-20T11:00:00Z',
        aiAnalysis: {
          complexity: 'Quantum',
          predictedDeadline: '2026-06-28 (5 days)',
          workflowOptimization: 'Integrate the Lattice Cryptography SDK inside the blockchain validator component.',
          autoPriority: 'medium'
        }
      }
    ]
  },
  {
    id: 'repo-2',
    name: 'quantum-ledger-core',
    description: 'A futuristic blockchain ledger engineered for instantaneous commit hashing and cryptographic validation on quantum processors.',
    isPrivate: false,
    stars: 843,
    forks: 119,
    createdAt: '2025-11-04',
    currentBranch: 'main',
    neuralSyncScore: 78,
    quantumReady: true,
    branches: [
      { name: 'main', base: '' },
      { name: 'dilithium-keys', base: 'main' }
    ],
    files: [
      {
        id: 'f-2-1',
        name: 'blockchain_ledger.py',
        path: 'blockchain_ledger.py',
        language: 'python',
        content: `# KAMOF Quantum-Proof Cryptographic Ledger Validator
import hashlib
import json
import time

class QuantumBlock:
    def __init__(self, index, previous_hash, timestamp, commit_data, quantum_sig):
        self.index = index
        self.previous_hash = previous_hash
        self.timestamp = timestamp
        self.commit_data = commit_data
        self.quantum_sig = quantum_sig
        self.hash = self.calculate_hash()

    def calculate_hash(self):
        # Emulate post-quantum double hashing routine
        block_string = json.dumps({
            "index": self.index,
            "prev": self.previous_hash,
            "time": self.timestamp,
            "data": self.commit_data,
            "sig": self.quantum_sig
        }, sort_keys=True).encode()
        
        # Double hash to mitigate quantum-state Grover search decryption
        sha = hashlib.sha256(block_string).hexdigest()
        sha_double = hashlib.sha256(sha.encode()).hexdigest()
        return "0000x" + sha_double[5:]

    def verify_quantum_state(self):
        # Concept validation of qubits alignment
        if len(self.quantum_sig) > 16 and self.quantum_sig.startswith("qubit-align:"):
            return True
        return False`
      },
      {
        id: 'f-2-2',
        name: 'README.md',
        path: 'README.md',
        language: 'markdown',
        content: `# Quantum Ledger Core

Secures the entire KAMOF timeline against malicious state tampering using decentralized ledger technology.

Every single commit represents a Block in the quantum ledger, validated by consensus nodes.`
      }
    ],
    commits: [
      {
        id: 'c-2-1',
        hash: 'fa1298cb',
        message: 'Implement Grover-resistant post-quantum double hashing',
        author: 'quantum-architect@kamof.io',
        timestamp: '2026-06-15T15:20:00Z',
        branch: 'main',
        blockchainHash: '0000xbc789dfbc12300bcdf9919f9f8faecdf90bc289aeefaaeaa88dbbc919f',
        blockchainVerified: true
      }
    ],
    pullRequests: [],
    issues: []
  }
];

export const TRENDING_PROJECTS = [
  {
    name: 'neuro-canvas-v4',
    stars: '18.4k',
    growth: '+142% this cycle',
    tech: 'Holographic JS / Rust',
    description: 'Immersive 3D coordinate code layout framework.'
  },
  {
    name: 'quantum-scheduler',
    stars: '12.9k',
    growth: '+88% this cycle',
    tech: 'Qubit DSL',
    description: 'Optimizing build sequences across alternate timelines.'
  },
  {
    name: 'cerebral-copilot',
    stars: '45.1k',
    growth: '+310% this cycle',
    tech: 'Synaptic LLM',
    description: 'Generates algorithms directly in visual neural models.'
  }
];

export const MATCHMAKING_CONTRIBUTORS: Contributor[] = [
  {
    id: 'cont-1',
    name: 'Dr. Evelyn Sterling',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&h=150&fit=crop',
    role: 'Quantum Information Physicist',
    bio: 'Pioneered temporal git branch theories. Specializes in multi-timeline merge resolution and high-density qubit storage.',
    matchScore: 98,
    specialty: ['Quantum Computing', 'Git Alternate Timelines', 'Q-Python']
  },
  {
    id: 'cont-2',
    name: 'Kaelen Vance',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop',
    role: 'Neural Synchronization Engineer',
    bio: 'Ex-Neuralink. Designed motor-cortex code translators. Enjoys debugging phantom synaptic interrupts over virtual coffee.',
    matchScore: 94,
    specialty: ['Synaptic Mapping', 'Rust BCI Drivers', 'Neural UI/UX']
  },
  {
    id: 'cont-3',
    name: 'Aria Takahashi',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop',
    role: 'Decentralized Security Architect',
    bio: 'Advocate for blockchain-enforced repository histories. Believes keypairs should reside entirely in synaptic memory.',
    matchScore: 89,
    specialty: ['Lattice Security', 'Smart Contracts', 'Quantum Ledgers']
  }
];

export const EXTENSIONS_MARKETPLACE: Extension[] = [
  {
    id: 'ext-1',
    name: 'Synaptic Autocomplete',
    description: 'Fuses neural telemetry with LLM generation to predict blocks of code before you formulate the variables.',
    category: 'Neural Linking',
    installed: true,
    rating: 4.9,
    author: 'Neuralis Systems',
    price: 'Free'
  },
  {
    id: 'ext-2',
    name: 'Multi-Timeline Merge Engine',
    description: 'Simulates merges across parallel branches to predict logical runtime collision states before they occur.',
    category: 'Quantum Extensions',
    installed: false,
    rating: 4.8,
    author: 'QuantumGit Foundation',
    price: '1.2 Q-Credits'
  },
  {
    id: 'ext-3',
    name: 'Holographic Code Visualizer',
    description: 'Transforms regular directory charts into beautifully floating 3D particle rings for spatial review.',
    category: 'Core Utilities',
    installed: false,
    rating: 4.6,
    author: 'KAMOF Labs',
    price: 'Free'
  },
  {
    id: 'ext-4',
    name: 'Grover Security Shield',
    description: 'Injects military-grade post-quantum cryptographic salting into standard commit verification signatures.',
    category: 'AI Tools',
    installed: false,
    rating: 5.0,
    author: 'CyberLattice Group',
    price: '0.8 Q-Credits'
  }
];

export const SYSTEM_BADGES: Badge[] = [
  {
    id: 'b-1',
    name: 'Neural Link Established',
    description: 'Successfully connected cerebral headband to KAMOF dashboard workspace.',
    iconName: 'Brain',
    unlocked: true,
    xpReward: 500,
    rarity: 'Common'
  },
  {
    id: 'b-2',
    name: 'Grover-Proof Commit',
    description: 'Hashed a repository snapshot in double-vault quantum-secure ledger block.',
    iconName: 'ShieldAlert',
    unlocked: true,
    xpReward: 1000,
    rarity: 'Rare'
  },
  {
    id: 'b-3',
    name: 'Temporal Merge Lord',
    description: 'Created and merged 5 alternate timeline pull requests with zero cognitive failures.',
    iconName: 'GitMerge',
    unlocked: false,
    xpReward: 3000,
    rarity: 'Legendary'
  },
  {
    id: 'b-4',
    name: 'Quantum Synchronization',
    description: 'Attained a flawless 100% coherence score on holographic neural calibration.',
    iconName: 'Cpu',
    unlocked: false,
    xpReward: 5000,
    rarity: 'Quantum'
  }
];
