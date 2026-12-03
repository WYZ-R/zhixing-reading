import type { AiCritique, CognitionCluster, KeywordWeight } from '../types/schema';
import { generateId } from '../storage/db';

/**
 * Extracts a JSON object from messy LLM outputs (code fences, prose wrappers, etc.).
 */
export function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('粘贴内容为空，请先粘贴 AI 返回的 JSON 结果');
  }

  // 1. Try fenced ```json ... ``` or ``` ... ```
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to brace scanning
  }

  // 2. Scan outermost { ... }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    const slice = trimmed.slice(firstBrace, lastBrace + 1);
    try {
      const parsed = JSON.parse(slice);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch (e) {
      throw new Error(`JSON 解析失败：${(e as Error).message}`);
    }
  }

  throw new Error('未检测到有效的 JSON 对象，请确认已完整复制 AI 输出内容');
}

export interface ParsedCognitionResult {
  summary: string;
  clusters: CognitionCluster[];
  keywords: KeywordWeight[];
}

export function parseCognitionResponse(
  rawText: string,
  validNoteIds: string[]
): ParsedCognitionResult {
  const obj = extractJsonObject(rawText);
  const rawClusters = Array.isArray(obj.clusters) ? obj.clusters : [];
  if (rawClusters.length === 0) {
    throw new Error('JSON 中缺少 clusters（核心认知聚类数组）');
  }

  const validSet = new Set(validNoteIds);

  const clustersDraft = rawClusters
    .filter((item) => item && typeof item === 'object')
    .map((item) => {
      const c = item as Record<string, unknown>;
      const sourceIds = Array.isArray(c.sourceNoteIds)
        ? c.sourceNoteIds.map(String).filter((id) => validSet.has(id))
        : [];
      const weightNum = Math.max(1, Number(c.weight) || 20);
      const triggerCount = Math.max(1, Number(c.triggerCount) || sourceIds.length || 1);
      return {
        id: generateId('cog'),
        title: String(c.title || '未命名核心认知').trim(),
        insight: String(c.insight || '').trim(),
        weight: weightNum,
        triggerCount,
        sourceNoteIds: sourceIds.length > 0 ? sourceIds : validNoteIds.slice(0, 2),
        stage: 'unacted' as const,
        evolutionLevel: 1
      };
    })
    .sort((a, b) => b.weight - a.weight);

  // Normalize weights so they cleanly sum to 100
  const totalWeight = clustersDraft.reduce((acc, c) => acc + c.weight, 0) || 1;
  let running = 0;
  const clusters: CognitionCluster[] = clustersDraft.map((c, idx) => {
    if (idx === clustersDraft.length - 1) {
      return { ...c, weight: Math.max(1, 100 - running) };
    }
    const normalized = Math.max(1, Math.round((c.weight / totalWeight) * 100));
    running += normalized;
    return { ...c, weight: normalized };
  });

  const rawKeywords = Array.isArray(obj.keywords) ? obj.keywords : [];
  const keywords: KeywordWeight[] = rawKeywords
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((k): KeywordWeight => {
      const cat = k.category;
      const category: KeywordWeight['category'] =
        cat === 'core' || cat === 'action' || cat === 'mindset' ? cat : 'core';
      return {
        word: String(k.word || '').trim(),
        weight: Math.min(100, Math.max(20, Number(k.weight) || 60)),
        count: Math.max(1, Number(k.count) || 1),
        category
      };
    })
    .filter((k) => k.word.length > 0)
    .sort((a, b) => b.weight - a.weight);

  return {
    summary:
      typeof obj.summary === 'string' && obj.summary.trim()
        ? obj.summary.trim()
        : `已从 ${validNoteIds.length} 条阅读笔记中提炼出 ${clusters.length} 项核心认知。`,
    clusters,
    keywords
  };
}

export function parseCritiqueResponse(rawText: string): AiCritique {
  const obj = extractJsonObject(rawText);
  const blindSpots = Array.isArray(obj.blindSpots)
    ? obj.blindSpots.map((s) => String(s).trim()).filter(Boolean)
    : typeof obj.blindSpots === 'string' && obj.blindSpots.trim()
      ? [obj.blindSpots.trim()]
      : [];

  const sharpener = typeof obj.sharpener === 'string' ? obj.sharpener.trim() : '';
  const metricsHint = typeof obj.metricsHint === 'string' ? obj.metricsHint.trim() : '';

  if (blindSpots.length === 0 && !sharpener) {
    throw new Error('JSON 中缺少 blindSpots 或 sharpener 字段');
  }

  return {
    blindSpots: blindSpots.length > 0 ? blindSpots : ['建议将验证周期进一步缩短，尽早获取外部反馈。'],
    sharpener: sharpener || '先用一个 48 小时内能交付的最小切片完成首次真实验证。',
    metricsHint: metricsHint || '重点关注他人的真实行动与提问反馈，而不仅是口头赞美。',
    generatedAt: new Date().toISOString()
  };
}
