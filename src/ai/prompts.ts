import type { Book, CognitionCluster, ReadingNote } from '../types/schema';

export function buildExtractCognitionPrompt(book: Book, notes: ReadingNote[]): string {
  const formattedNotes = notes
    .map((n, i) => {
      const parts = [
        `[${i + 1}] noteId: "${n.id}"`,
        n.chapter ? `章节: ${n.chapter}` : null,
        n.excerpt ? `原文摘录: ${n.excerpt}` : null,
        n.reflection ? `我的感悟: ${n.reflection}` : null,
        n.tags.length > 0 ? `标签: ${n.tags.join(', ')}` : null
      ].filter(Boolean);
      return parts.join('\n');
    })
    .join('\n\n---\n\n');

  return `你是一位擅长「知行合一」阅读复盘的认知分析顾问。
请分析我阅读《${book.title}》${book.author ? `（${book.author} 著）` : ''}期间记下的以下 ${notes.length} 条原文摘录与当下感悟：

${formattedNotes}

请你完成两件事：
1. **核心认知聚类与权重提炼**：将零散、重复触发的感悟合并为 3~5 条核心认知命题（按对我当下认知影响权重从高到低排序，所有 cluster 的 weight 总和为 100），每条需给出简短有力的标题（10~22字）、深度洞察说明（结合我的真实感悟），以及对应的 sourceNoteIds。
2. **高频认知词云**：提炼 10~16 个高频核心词/行动词/心智词，给出相对权重 weight（30~100）和共现次数 count。

【严格输出要求】
请**只返回一个合法 JSON 对象**，不要附带任何解释文字，结构严格如下：
\`\`\`json
{
  "summary": "一句话总结这本书对当前阶段我的核心认知重塑",
  "clusters": [
    {
      "title": "核心认知命题标题（10~22字）",
      "insight": "结合我的多条笔记解释为什么这条认知权重最高、对我的现实意义是什么",
      "weight": 45,
      "triggerCount": 2,
      "sourceNoteIds": ["填写真实存在的noteId"]
    }
  ],
  "keywords": [
    { "word": "关键词", "weight": 95, "count": 5, "category": "core" }
  ]
}
\`\`\`
其中 category 只能是 "core" | "action" | "mindset" 之一。`;
}

export function buildCritiqueActionPrompt(
  book: Book,
  cognition: Pick<CognitionCluster, 'title' | 'insight' | 'weight'>,
  userScenario: string,
  userPlan: string,
  steps: string[]
): string {
  return `你是一位奉行王阳明「知行合一」与精益验证的行动教练。
我已经针对阅读《${book.title}》提炼出的高权重认知，**先独立写出了自己的行动方案**。请你帮我做「思考补盲」，不要泛泛鼓励，而是直接指出盲区与更快的最小验证路径。

【核心认知（权重 ${cognition.weight}%）】
${cognition.title}
说明：${cognition.insight}

【我计划应用的真实场景】
${userScenario || '未特别限定，日常工作与个人项目'}

【我自己想的行动方案】
${userPlan}

【我列出的执行步骤】
${steps.length > 0 ? steps.map((s, i) => `${i + 1}. ${s}`).join('\n') : '暂未拆解具体步骤'}

【严格输出要求】
请**只返回一个合法 JSON 对象**，不要附带额外寒暄，结构如下：
\`\`\`json
{
  "blindSpots": [
    "直接点出当前方案的思考盲区或潜在拖延/完美主义陷阱（1~3条）"
  ],
  "sharpener": "给出一个更小、更快（48小时内可启动）的最小闭环验证动作建议",
  "metricsHint": "告诉我行动后应该重点观察什么真实反馈指标，而不是只看自我感觉"
}
\`\`\``;
}
