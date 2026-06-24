/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface RepoFile {
  id: string;
  name: string;
  path: string;
  content: string;
  language: string;
}

export interface Commit {
  id: string;
  hash: string;
  message: string;
  author: string;
  timestamp: string;
  branch: string;
  blockchainHash: string;
  blockchainVerified: boolean;
}

export interface Branch {
  name: string;
  base: string;
}

export interface AIReviewSuggestion {
  line: number;
  text: string;
  type: 'info' | 'warning' | 'error';
  fix?: string;
}

export interface AIReview {
  summary: string;
  suggestions: AIReviewSuggestion[];
  bugReport: string;
  qualityScore: number;
}

export interface PullRequest {
  id: string;
  title: string;
  description: string;
  sourceBranch: string;
  targetBranch: string;
  status: 'open' | 'merged' | 'closed';
  createdAt: string;
  author: string;
  aiReview?: AIReview;
}

export interface IssueAIAnalysis {
  complexity: 'Low' | 'Medium' | 'High' | 'Quantum';
  predictedDeadline: string;
  workflowOptimization: string;
  autoPriority: 'low' | 'medium' | 'high';
}

export interface Issue {
  id: string;
  title: string;
  description: string;
  status: 'backlog' | 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: string;
  createdAt: string;
  aiAnalysis?: IssueAIAnalysis;
}

export interface Repository {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  stars: number;
  forks: number;
  createdAt: string;
  files: RepoFile[];
  commits: Commit[];
  branches: Branch[];
  currentBranch: string;
  pullRequests: PullRequest[];
  issues: Issue[];
  neuralSyncScore: number; // 0 to 100
  quantumReady: boolean;
}

export interface Contributor {
  id: string;
  name: string;
  avatar: string;
  role: string;
  bio: string;
  matchScore: number; // percentage match
  specialty: string[];
}

export interface Extension {
  id: string;
  name: string;
  description: string;
  category: 'AI Tools' | 'Quantum Extensions' | 'Neural Linking' | 'Core Utilities';
  installed: boolean;
  rating: number;
  author: string;
  price: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconName: string;
  unlocked: boolean;
  xpReward: number;
  rarity: 'Common' | 'Rare' | 'Legendary' | 'Quantum';
}

export interface UserStats {
  level: number;
  xp: number;
  nextLevelXp: number;
  contributionsToday: number;
  streakDays: number;
  neuralConnected: boolean;
  quantumSyncLevel: number; // percentage
}
