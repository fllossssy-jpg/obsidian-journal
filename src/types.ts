export type Direction = 'Long' | 'Short';
export type Outcome = 'Win' | 'Breakeven' | 'Loss';
export type PlanStatus = 'Followed' | 'Off plan' | null;
export type Grade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' | null;
export type Mood = 'Calm' | 'Focused' | 'Confident' | 'Grateful' | 'Anxious' | 'Tilted';
export type PeriodFilter = 'today' | 'week' | 'month' | 'year' | 'all';
export type NavTab = 'home' | 'journal' | 'stats' | 'news' | 'notes' | 'settings';
export type ThemeId = 'ember' | 'mercury' | 'signature' | 'midnight' | 'aurora' | 'rose' | 'void';
export type PnlColorMode = 'monochrome' | 'classic';
export type NoteCategory = 'Thought' | 'Rule' | 'Lesson' | 'To-do' | 'Mantra' | 'Letter';

export interface Trade {
  id: string;
  externalId?: string; // for Vantage/MT5 dedup
  symbol: string;
  direction: Direction;
  size: number; // lots or contracts
  entryPrice: number;
  exitPrice: number;
  entryTime: string; // ISO string
  exitTime: string; // ISO string
  commissions: number;
  swap?: number;
  pointValue: number;
  stopLoss?: number | null;
  target?: number | null;
  riskOverride?: number | null;
  grossPnlOverride?: number | null; // from broker CSV import
  source: 'Manual' | 'Vantage MT5';
  reviewed: boolean;
  resultOverride?: Outcome | null;
  plan: PlanStatus;
  grade: Grade;
  mood?: Mood | null;
  tags: Record<string, string[]>; // tagGroupId -> selected options
  notes: string;
  screenshotUrl?: string | null;
}

export interface TagGroup {
  id: string;
  name: string;
  mode: 'single' | 'multi';
  options: string[];
}

export interface Note {
  id: string;
  title: string;
  body: string;
  category: NoteCategory;
  mood?: Mood | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  done?: boolean; // for To-do items
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface DailyPlan {
  date: string; // YYYY-MM-DD
  bias: string;
  keyLevels: string;
  ruleReminders: string;
  avoid: string;
  checklistDate: string;
}

export interface JournalSettings {
  baseCurrency: 'USD' | 'EUR' | 'AUD';
  breakevenWinThreshold: number;
  breakevenLossThreshold: number;
  monthlyGoal: number;
  dailyLossLimit: number;
  weeklyMaxLossR: number;
  defaultRiskUsd: number;
  maxTradesPerDay: number;
  appearance: 'dark' | 'light';
  themeId: ThemeId;
  accentColor: string;
  pnlColorMode: PnlColorMode;
  cardRoundness: number;
  cardOpacity: number;
  hideAmounts: boolean;
  traderName: string;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  description: string;
  bg: string;
  glow1: string;
  glow2: string;
  accent: string;
  cardDark: string;
  cardLight: string;
  defaultPnlMode?: PnlColorMode;
}

export interface NewsItem {
  id: string;
  title: string;
  currency: 'USD' | 'EUR' | 'GBP' | 'JPY' | 'GLOBAL';
  impact: 'High' | 'Medium' | 'Low';
  time: string; // ISO string
  forecast?: string;
  previous?: string;
  actual?: string;
  summary: string;
  instruments: string[];
}

export interface JournalStore {
  trades: Trade[];
  tagGroups: TagGroup[];
  notes: Note[];
  plan: DailyPlan;
  checklist: ChecklistItem[];
  settings: JournalSettings;
}
