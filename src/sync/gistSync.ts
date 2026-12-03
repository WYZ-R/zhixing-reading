import type {
  ActionCard,
  BackupBundle,
  Book,
  CognitionSnapshot,
  GistSyncSettings,
  ReadingNote
} from '../types/schema';
import type { WorkspaceState } from '../storage/db';

export const SYNC_FILENAME = 'zhixing-reading-sync.json';
const SYNC_DESCRIPTION = '知行书房 · ZhiXing Reading 私有云同步数据（请勿手动删除）';
const GITHUB_API = 'https://api.github.com';

interface GistFilePayload {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GistResponse {
  id: string;
  public: boolean;
  updated_at: string;
  files: Record<string, GistFilePayload>;
}

function authHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'Content-Type': 'application/json'
  };
}

function getEntityTimestamp(item: { updatedAt?: string; createdAt: string }): string {
  return item.updatedAt || item.createdAt || '1970-01-01T00:00:00.000Z';
}

function mergeById<T extends { id: string; createdAt: string; updatedAt?: string }>(
  localItems: T[],
  remoteItems: T[],
  tombstones: Record<string, string>,
  sortFn: (a: T, b: T) => number
): T[] {
  const map = new Map<string, T>();

  const consider = (item: T) => {
    const deletedAt = tombstones[item.id];
    const itemTs = getEntityTimestamp(item);
    if (deletedAt && deletedAt >= itemTs) {
      return;
    }
    const existing = map.get(item.id);
    if (!existing || itemTs > getEntityTimestamp(existing)) {
      map.set(item.id, item);
    }
  };

  localItems.forEach(consider);
  remoteItems.forEach(consider);

  return Array.from(map.values()).sort(sortFn);
}

export function mergeWorkspaces(
  local: WorkspaceState,
  localTombstones: Record<string, string>,
  remote: WorkspaceState,
  remoteTombstones: Record<string, string>
): { state: WorkspaceState; tombstones: Record<string, string> } {
  const mergedTombstones: Record<string, string> = { ...localTombstones };
  Object.entries(remoteTombstones).forEach(([id, ts]) => {
    if (!mergedTombstones[id] || ts > mergedTombstones[id]) {
      mergedTombstones[id] = ts;
    }
  });

  const books = mergeById<Book>(local.books, remote.books, mergedTombstones, (a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  );
  const bookIds = new Set(books.map((b) => b.id));

  const notes = mergeById<ReadingNote>(local.notes, remote.notes, mergedTombstones, (a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  ).filter((n) => bookIds.has(n.bookId));

  const snapshots = mergeById<CognitionSnapshot>(
    local.snapshots,
    remote.snapshots,
    mergedTombstones,
    (a, b) => b.version - a.version
  ).filter((s) => bookIds.has(s.bookId));

  const actions = mergeById<ActionCard>(local.actions, remote.actions, mergedTombstones, (a, b) =>
    b.updatedAt.localeCompare(a.updatedAt)
  ).filter((a) => bookIds.has(a.bookId));

  return {
    state: { books, notes, snapshots, actions },
    tombstones: mergedTombstones
  };
}

async function fetchGistById(token: string, gistId: string): Promise<GistResponse | null> {
  const res = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(gistId)}`, {
    headers: authHeaders(token)
  });
  if (res.status === 404) return null;
  if (res.status === 401 || res.status === 403) {
    throw new Error('GitHub Token 无效或缺少 gist 权限，请检查后重试');
  }
  if (!res.ok) {
    throw new Error(`读取 Gist 失败 (${res.status})`);
  }
  return (await res.json()) as GistResponse;
}

async function discoverSyncGist(token: string): Promise<GistResponse | null> {
  const res = await fetch(`${GITHUB_API}/gists?per_page=50`, {
    headers: authHeaders(token)
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error('GitHub Token 无效或缺少 gist 权限，请确认勾选了 gist 权限');
  }
  if (!res.ok) {
    throw new Error(`查询 Gist 列表失败 (${res.status})`);
  }
  const list = (await res.json()) as GistResponse[];
  const found = list.find((g) => Boolean(g.files && g.files[SYNC_FILENAME]));
  if (!found) return null;
  // Fetch full gist payload (list endpoint omits file content)
  return fetchGistById(token, found.id);
}

async function readGistBundle(gist: GistResponse): Promise<BackupBundle | null> {
  const file = gist.files?.[SYNC_FILENAME];
  if (!file) return null;

  let rawContent = file.content || '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetch(file.raw_url);
    if (!rawRes.ok) {
      throw new Error(`下载完整同步文件失败 (${rawRes.status})`);
    }
    rawContent = await rawRes.text();
  }

  if (!rawContent.trim()) return null;
  const parsed = JSON.parse(rawContent) as Partial<BackupBundle>;
  return {
    schemaVersion: '1.0',
    exportedAt: parsed.exportedAt || new Date().toISOString(),
    books: Array.isArray(parsed.books) ? parsed.books : [],
    notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : [],
    actions: Array.isArray(parsed.actions) ? parsed.actions : [],
    deletedIds:
      parsed.deletedIds && typeof parsed.deletedIds === 'object' ? parsed.deletedIds : {}
  };
}

async function createPrivateSyncGist(token: string, bundle: BackupBundle): Promise<string> {
  const res = await fetch(`${GITHUB_API}/gists`, {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({
      description: SYNC_DESCRIPTION,
      public: false,
      files: {
        [SYNC_FILENAME]: {
          content: JSON.stringify(bundle, null, 2)
        }
      }
    })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`创建私有 Gist 失败 (${res.status})：${text.slice(0, 140)}`);
  }
  const created = (await res.json()) as GistResponse;
  return created.id;
}

async function updateSyncGist(
  token: string,
  gistId: string,
  bundle: BackupBundle
): Promise<void> {
  const res = await fetch(`${GITHUB_API}/gists/${encodeURIComponent(gistId)}`, {
    method: 'PATCH',
    headers: authHeaders(token),
    body: JSON.stringify({
      description: SYNC_DESCRIPTION,
      files: {
        [SYNC_FILENAME]: {
          content: JSON.stringify(bundle, null, 2)
        }
      }
    })
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`更新私有 Gist 失败 (${res.status})：${text.slice(0, 140)}`);
  }
}

export interface SyncResult {
  mergedState: WorkspaceState;
  mergedTombstones: Record<string, string>;
  gistId: string;
  syncedAt: string;
  createdNewGist: boolean;
}

/**
 * Bidirectional Private Gist sync:
 * 1. Locate existing private sync Gist (by saved gistId or auto-discovery by filename).
 * 2. If none exists, create a new Secret (private) Gist with local data.
 * 3. Otherwise pull remote bundle, LWW-merge with local + tombstones, and push merged bundle.
 */
export async function syncWithPrivateGist(
  settings: GistSyncSettings,
  localState: WorkspaceState,
  localTombstones: Record<string, string>
): Promise<SyncResult> {
  const token = settings.token.trim();
  if (!token) {
    throw new Error('请先填写 GitHub Personal Access Token（需勾选 gist 权限）');
  }

  let remoteGist: GistResponse | null = null;
  if (settings.gistId.trim()) {
    remoteGist = await fetchGistById(token, settings.gistId.trim());
  }
  if (!remoteGist) {
    remoteGist = await discoverSyncGist(token);
  }

  const now = new Date().toISOString();

  // First-ever sync: create private gist
  if (!remoteGist) {
    const initialBundle: BackupBundle = {
      schemaVersion: '1.0',
      exportedAt: now,
      ...localState,
      deletedIds: localTombstones
    };
    const newId = await createPrivateSyncGist(token, initialBundle);
    return {
      mergedState: localState,
      mergedTombstones: localTombstones,
      gistId: newId,
      syncedAt: now,
      createdNewGist: true
    };
  }

  // Pull & merge
  const remoteBundle = await readGistBundle(remoteGist);
  const remoteState: WorkspaceState = remoteBundle
    ? {
        books: remoteBundle.books,
        notes: remoteBundle.notes,
        snapshots: remoteBundle.snapshots,
        actions: remoteBundle.actions
      }
    : { books: [], notes: [], snapshots: [], actions: [] };

  const remoteTombstones = remoteBundle?.deletedIds || {};

  // If local only has untouched demo book and remote already has real non-demo data,
  // don't pollute remote with fresh demo data from a brand-new second device.
  const localIsFreshDemoOnly =
    localState.books.length === 1 &&
    localState.books[0].id === 'book-demo-works' &&
    Object.keys(localTombstones).length === 0 &&
    remoteState.books.length > 0 &&
    !remoteState.books.some((b) => b.id === 'book-demo-works');

  const effectiveLocal: WorkspaceState = localIsFreshDemoOnly
    ? { books: [], notes: [], snapshots: [], actions: [] }
    : localState;

  const { state: mergedState, tombstones: mergedTombstones } = mergeWorkspaces(
    effectiveLocal,
    localTombstones,
    remoteState,
    remoteTombstones
  );

  const mergedBundle: BackupBundle = {
    schemaVersion: '1.0',
    exportedAt: now,
    ...mergedState,
    deletedIds: mergedTombstones
  };

  await updateSyncGist(token, remoteGist.id, mergedBundle);

  return {
    mergedState,
    mergedTombstones,
    gistId: remoteGist.id,
    syncedAt: now,
    createdNewGist: false
  };
}
