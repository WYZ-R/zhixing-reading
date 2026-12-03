export type BookStatus = 'reading' | 'finished' | 'archived';

export interface Book {
  id: string;
  title: string;
  author: string;
  coverColor?: string;
  status: BookStatus;
  createdAt: string;
  updatedAt: string;
}

export interface NoteImage {
  id: string;
  dataUrl: string;
  caption?: string;
}

export interface ReadingNote {
  id: string;
  bookId: string;
  chapter?: string;
  excerpt: string;
  reflection: string;
  tags: string[];
  images?: NoteImage[];
  createdAt: string;
  updatedAt: string;
}

export type CognitionStage = 'unacted' | 'practicing' | 'verified';

export interface CognitionCluster {
  id: string;
  title: string;
  insight: string;
  weight: number;
  triggerCount: number;
  sourceNoteIds: string[];
  stage: CognitionStage;
  evolutionLevel: number;
}

export interface KeywordWeight {
  word: string;
  weight: number;
  count: number;
  category?: 'core' | 'action' | 'mindset';
}

export interface CognitionSnapshot {
  id: string;
  bookId: string;
  version: number;
  sourceNoteIds: string[];
  summary: string;
  clusters: CognitionCluster[];
  keywords: KeywordWeight[];
  createdAt: string;
}

export interface ActionStep {
  id: string;
  text: string;
  done: boolean;
}

export interface AiCritique {
  blindSpots: string[];
  sharpener: string;
  metricsHint: string;
  generatedAt: string;
}

export interface FeedbackEntry {
  id: string;
  content: string;
  metrics?: string;
  revisedCognition?: string;
  createdAt: string;
}

export type ActionStatus = 'planning' | 'practicing' | 'verified';

export interface ActionCard {
  id: string;
  bookId: string;
  cognitionId: string;
  cognitionTitle: string;
  userScenario: string;
  userPlan: string;
  steps: ActionStep[];
  aiCritique?: AiCritique;
  feedbacks: FeedbackEntry[];
  status: ActionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface BackupBundle {
  schemaVersion: '1.0';
  exportedAt: string;
  books: Book[];
  notes: ReadingNote[];
  snapshots: CognitionSnapshot[];
  actions: ActionCard[];
  deletedIds?: Record<string, string>;
}

export type ThemeStyle = 'paper' | 'craft' | 'jade';
export type ThemeMode = 'light' | 'dark';
export type ViewTab = 'notes' | 'cognition' | 'action';

export type AiProvider = 'openai_compatible' | 'gemini';

export interface AiSettings {
  provider: AiProvider;
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface GistSyncSettings {
  token: string;
  gistId: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface AppPreferences {
  themeStyle: ThemeStyle;
  themeMode: ThemeMode;
  activeBookId?: string;
  ai: AiSettings;
  sync: GistSyncSettings;
}
