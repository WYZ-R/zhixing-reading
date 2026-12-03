import type {
  ActionCard,
  AppPreferences,
  BackupBundle,
  Book,
  CognitionSnapshot,
  ReadingNote
} from '../types/schema';
import { createSeedData } from '../data/seed';

const DB_NAME = 'zhixing_reading_db';
const DB_VERSION = 1;
const PREFS_KEY = 'zhixing_reading_prefs_v1';
const SEED_FLAG_KEY = 'zhixing_reading_seeded_v1';
const TOMBSTONES_KEY = 'zhixing_reading_tombstones_v1';

const STORES = ['books', 'notes', 'snapshots', 'actions'] as const;
type StoreName = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: 'id' });
        }
      });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function getAll<T>(storeName: StoreName): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result as T[]);
    req.onerror = () => reject(req.error);
  });
}

async function putItem<T>(storeName: StoreName, item: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(storeName: StoreName, id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function clearStore(storeName: StoreName): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export interface WorkspaceState {
  books: Book[];
  notes: ReadingNote[];
  snapshots: CognitionSnapshot[];
  actions: ActionCard[];
}

export async function loadWorkspace(): Promise<WorkspaceState> {
  const [books, notes, snapshots, actions] = await Promise.all([
    getAll<Book>('books'),
    getAll<ReadingNote>('notes'),
    getAll<CognitionSnapshot>('snapshots'),
    getAll<ActionCard>('actions')
  ]);

  // Seed demo data once on first launch
  const alreadySeeded = localStorage.getItem(SEED_FLAG_KEY);
  if (!alreadySeeded && books.length === 0) {
    const seed = createSeedData();
    await replaceAllData(seed);
    localStorage.setItem(SEED_FLAG_KEY, '1');
    return seed;
  }

  return {
    books: books.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    notes: notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    snapshots: snapshots.sort((a, b) => b.version - a.version),
    actions: actions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  };
}

export async function replaceAllData(data: WorkspaceState): Promise<void> {
  const db = await openDB();
  await Promise.all(STORES.map((s) => clearStore(s)));
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORES as unknown as string[], 'readwrite');
    data.books.forEach((b) => tx.objectStore('books').put(b));
    data.notes.forEach((n) => tx.objectStore('notes').put(n));
    data.snapshots.forEach((s) => tx.objectStore('snapshots').put(s));
    data.actions.forEach((a) => tx.objectStore('actions').put(a));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export const dbApi = {
  saveBook: (book: Book) => putItem('books', book),
  deleteBookCascade: async (bookId: string, state: WorkspaceState) => {
    await deleteItem('books', bookId);
    const noteIds = state.notes.filter((n) => n.bookId === bookId).map((n) => n.id);
    const snapIds = state.snapshots.filter((s) => s.bookId === bookId).map((s) => s.id);
    const actIds = state.actions.filter((a) => a.bookId === bookId).map((a) => a.id);
    await Promise.all([
      ...noteIds.map((id) => deleteItem('notes', id)),
      ...snapIds.map((id) => deleteItem('snapshots', id)),
      ...actIds.map((id) => deleteItem('actions', id))
    ]);
  },
  saveNote: (note: ReadingNote) => putItem('notes', note),
  deleteNote: (id: string) => deleteItem('notes', id),
  saveSnapshot: (snap: CognitionSnapshot) => putItem('snapshots', snap),
  saveAction: (action: ActionCard) => putItem('actions', action),
  deleteAction: (id: string) => deleteItem('actions', id),
  resetToDemo: async (): Promise<WorkspaceState> => {
    const seed = createSeedData();
    await replaceAllData(seed);
    localStorage.setItem(SEED_FLAG_KEY, '1');
    return seed;
  },
  clearAll: async (): Promise<WorkspaceState> => {
    const empty: WorkspaceState = { books: [], notes: [], snapshots: [], actions: [] };
    await replaceAllData(empty);
    localStorage.setItem(SEED_FLAG_KEY, '1');
    return empty;
  }
};

export function createBackupBundle(state: WorkspaceState): BackupBundle {
  return {
    schemaVersion: '1.0',
    exportedAt: new Date().toISOString(),
    books: state.books,
    notes: state.notes,
    snapshots: state.snapshots,
    actions: state.actions
  };
}

export function validateBackupBundle(raw: unknown): BackupBundle {
  if (!raw || typeof raw !== 'object') {
    throw new Error('备份文件格式无效');
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.books) || !Array.isArray(obj.notes)) {
    throw new Error('备份文件缺少 books 或 notes 数组');
  }
  return {
    schemaVersion: '1.0',
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    books: obj.books as Book[],
    notes: obj.notes as ReadingNote[],
    snapshots: Array.isArray(obj.snapshots) ? (obj.snapshots as CognitionSnapshot[]) : [],
    actions: Array.isArray(obj.actions) ? (obj.actions as ActionCard[]) : [],
    deletedIds:
      obj.deletedIds && typeof obj.deletedIds === 'object'
        ? (obj.deletedIds as Record<string, string>)
        : undefined
  };
}

export function exportBookToMarkdown(
  book: Book,
  notes: ReadingNote[],
  snapshot?: CognitionSnapshot,
  actions: ActionCard[] = []
): string {
  const lines: string[] = [];
  lines.push(`# 《${book.title}》阅读认知与知行复盘`);
  if (book.author) lines.push(`> 作者：${book.author}`);
  lines.push(`> 导出时间：${new Date().toLocaleString('zh-CN')}`);
  lines.push('');

  if (snapshot) {
    lines.push(`## 一、核心认知权重（v${snapshot.version}）`);
    lines.push(snapshot.summary);
    lines.push('');
    snapshot.clusters.forEach((c, idx) => {
      const stageLabel =
        c.stage === 'verified'
          ? `已验证 v${c.evolutionLevel}`
          : c.stage === 'practicing'
            ? '践行中'
            : '待行动';
      lines.push(`### ${idx + 1}. ${c.title}（权重 ${c.weight}% · 共振 ${c.triggerCount} 次 · ${stageLabel}）`);
      lines.push(c.insight);
      lines.push('');
    });
    if (snapshot.keywords.length > 0) {
      lines.push(
        `**高频关键词**：${snapshot.keywords.map((k) => `${k.word}(${k.count})`).join(' · ')}`
      );
      lines.push('');
    }
  }

  if (actions.length > 0) {
    lines.push('## 二、知行合一行动与反哺');
    actions.forEach((a, idx) => {
      lines.push(`### 行动 ${idx + 1}：${a.cognitionTitle}`);
      if (a.userScenario) lines.push(`- **使用场景**：${a.userScenario}`);
      lines.push(`- **我的方案**：${a.userPlan}`);
      if (a.steps.length > 0) {
        lines.push('- **行动步骤**：');
        a.steps.forEach((s) => lines.push(`  - [${s.done ? 'x' : ' '}] ${s.text}`));
      }
      if (a.aiCritique) {
        lines.push(`- **AI 盲区提示**：${a.aiCritique.blindSpots.join('；')}`);
        lines.push(`- **最小验证建议**：${a.aiCritique.sharpener}`);
      }
      if (a.feedbacks.length > 0) {
        lines.push('- **实践反馈反哺**：');
        a.feedbacks.forEach((f) => {
          lines.push(`  - ${f.content}${f.metrics ? `（指标：${f.metrics}）` : ''}`);
          if (f.revisedCognition) lines.push(`    - 升级认知：${f.revisedCognition}`);
        });
      }
      lines.push('');
    });
  }

  lines.push(`## 三、原文摘录与当下感悟（共 ${notes.length} 条）`);
  notes.forEach((n, idx) => {
    lines.push(`### ${idx + 1}. ${n.chapter || '随感摘录'}`);
    if (n.excerpt) lines.push(`> ${n.excerpt}`);
    if (n.reflection) lines.push(n.reflection);
    if (n.tags.length > 0) lines.push(`标签：${n.tags.map((t) => `#${t}`).join(' ')}`);
    lines.push('');
  });

  return lines.join('\n');
}

export const DEFAULT_PREFS: AppPreferences = {
  themeStyle: 'paper',
  themeMode: 'light',
  ai: {
    provider: 'openai_compatible',
    apiKey: '',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat'
  },
  sync: {
    token: '',
    gistId: '',
    autoSync: true
  }
};

export function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      ai: { ...DEFAULT_PREFS.ai, ...(parsed.ai || {}) },
      sync: { ...DEFAULT_PREFS.sync, ...(parsed.sync || {}) }
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: AppPreferences): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

export function loadTombstones(): Record<string, string> {
  try {
    const raw = localStorage.getItem(TOMBSTONES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveTombstones(map: Record<string, string>): void {
  localStorage.setItem(TOMBSTONES_KEY, JSON.stringify(map));
}

export function recordDeletions(ids: string[]): Record<string, string> {
  const map = loadTombstones();
  const now = new Date().toISOString();
  ids.forEach((id) => {
    map[id] = now;
  });
  saveTombstones(map);
  return map;
}

export function compressImageFile(file: File, maxWidth = 1280, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('图片解析失败'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
