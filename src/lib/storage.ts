import { CardLoopCard, CardLoopPayload } from '../types/card';
import { getLocalDateString } from './date';
import { parseImportPayload } from './importer';

export const STORAGE_KEY = 'cardloop_v1_data';

export interface StorageLoadResult {
  cards: CardLoopCard[];
  corrupted: boolean;
  rawCorrupted?: string;
  errorMessage?: string;
}

/**
 * Safely load cards from localStorage (`cardloop_v1_data`).
 * Never crashes or overwrites corrupted data silently.
 */
export function loadCardsFromStorage(): StorageLoadResult {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null || raw.trim() === '') {
      return { cards: [], corrupted: false };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return {
        cards: [],
        corrupted: true,
        rawCorrupted: raw,
        errorMessage: '本地存储中的 JSON 数据已损坏，无法直接读取。',
      };
    }

    if (!parsed || typeof parsed !== 'object') {
      return {
        cards: [],
        corrupted: true,
        rawCorrupted: raw,
        errorMessage: '本地存储的数据格式异常（非对象结构）。',
      };
    }

    const obj = parsed as Record<string, unknown>;
    if (!Array.isArray(obj.cards)) {
      return {
        cards: [],
        corrupted: true,
        rawCorrupted: raw,
        errorMessage: '本地存储缺少有效的 cards 数组字段。',
      };
    }

    if (obj.cards.length === 0) {
      return { cards: [], corrupted: false };
    }

    const normalized = parseImportPayload(raw);
    if (!normalized.ok) {
      return {
        cards: [],
        corrupted: true,
        rawCorrupted: raw,
        errorMessage: normalized.errors[0] || '本地存储的卡片记录损坏，已安全降级为空状态。',
      };
    }

    return {
      cards: normalized.items.map((item) => item.card),
      corrupted: false,
    };
  } catch {
    return {
      cards: [],
      corrupted: true,
      errorMessage: '当前浏览器环境无法访问 localStorage（可能处于隐私模式或存储受限）。',
    };
  }
}

export function createExportPayload(cards: CardLoopCard[]): CardLoopPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    cards,
  };
}

export function saveCardsToStorage(cards: CardLoopCard[]): { ok: boolean; error?: string } {
  try {
    const payload = createExportPayload(cards);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '写入失败';
    return { ok: false, error: `保存到本地失败（${msg}），请及时导出 JSON 备份。` };
  }
}

export function clearCardsStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage access error
  }
}

export function downloadJsonFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCardsBackup(cards: CardLoopCard[]): void {
  const payload = createExportPayload(cards);
  const today = getLocalDateString();
  downloadJsonFile(JSON.stringify(payload, null, 2), `cardloop-backup-${today}.json`);
}
