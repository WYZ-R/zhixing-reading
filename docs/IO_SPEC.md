# 知行书房 · 输入输出数据结构与 AI 双模式规格 (`IO_SPEC`)

> 本文档定义「知行书房 · ZhiXing Reading」1.0 MVP 的核心数据模型、本地存储与备份策略，以及 **AI 双模式（API 直连 + 零 Key 桥接）** 的标准输入输出协议。业务逻辑与 UI 样式彻底解耦，后续可随时迭代界面而不迁移数据。

---

## 1. 核心闭环数据流

```text
[记] ReadingNote (原文摘录 + 当下感悟 + 书页插图)
  │
  ▼  AI 分析（API 直连 / 零 Key 复制粘贴）
[聚] CognitionSnapshot (核心认知聚类与权重 + 高频词云 + 关联笔记索引)
  │
  ▼  用户先独立思考行动方案 → AI 补盲点评
[行] ActionCard (我的方案 + 行动步骤 + AI 盲区提示)
  │
  ▼  真实实践与市场反馈记录
[反哺] FeedbackEntry (真实数据/体感 → 更新认知演化版本 v1 -> v2)
```

---

## 2. 核心实体 Schema（TypeScript 接口定义）

### 2.1 `Book`（书籍档案）
```ts
export interface Book {
  id: string;                 // UUID
  title: string;              // 书名，如《作品与反馈》
  author: string;             // 作者
  coverColor?: string;        // 书脊/封面标识色（可选）
  status: 'reading' | 'finished' | 'archived';
  createdAt: string;          // ISO 8601
  updatedAt: string;          // ISO 8601
}
```

### 2.2 `ReadingNote`（单条摘录与感悟）
```ts
export interface ReadingNote {
  id: string;
  bookId: string;
  chapter?: string;           // 章节或页码，如 "第 4 章 · P142"
  excerpt: string;            // 原文摘录 / 金句（允许为空，支持纯感悟）
  reflection: string;         // 当下触动与感悟（支持 Markdown）
  tags: string[];             // 用户自定义或 AI 建议标签
  images?: NoteImage[];       // 书页实拍划线图（压缩后存 IndexedDB）
  createdAt: string;
  updatedAt: string;
}

export interface NoteImage {
  id: string;
  dataUrl: string;            // WebP/JPEG 压缩后的 DataURL（建议单图 <= 400KB）
  caption?: string;
}
```

### 2.3 `CognitionSnapshot`（AI 认知提炼快照）
每次针对某本书运行 AI 认知提炼后，生成一份最新快照（保留历史版本号，便于对比认知演化）：
```ts
export interface CognitionSnapshot {
  id: string;
  bookId: string;
  version: number;            // 第几次提炼，从 1 递增
  sourceNoteIds: string[];    // 参与本次提炼的笔记 ID 列表
  summary: string;            // 一句话总览这本书对当前阶段的核心影响
  clusters: CognitionCluster[]; // 按 weight 降序排列的 3~6 个核心认知
  keywords: KeywordWeight[];  // 高频词云（10~20 个词）
  createdAt: string;
}

export interface CognitionCluster {
  id: string;
  title: string;              // 核心认知命题（简短有力，10~22 字）
  insight: string;            // 综合提炼说明（为什么这条对你权重高）
  weight: number;             // 权重百分比 0~100（所有 cluster 之和约等于 100）
  triggerCount: number;       // 触发/共振笔记条数
  sourceNoteIds: string[];    // 支撑该认知的原笔记 ID
  stage: 'unacted' | 'practicing' | 'verified'; // 认知演化阶段
  evolutionLevel: number;     // 初始为 1，每次真实反馈反哺后 +1
}

export interface KeywordWeight {
  word: string;               // 关键词
  weight: number;             // 相对权重 1~100
  count: number;              // 出现/语义共现次数
  category?: 'core' | 'action' | 'mindset';
}
```

### 2.4 `ActionCard`（知行合一行动卡）
严格遵循 **「先自己想 → AI 再补盲 → 实践反馈反哺」** 三段式结构：
```ts
export interface ActionCard {
  id: string;
  bookId: string;
  cognitionId: string;        // 绑定的 CognitionCluster.id
  cognitionTitle: string;     // 冗余快照，防止原认知重算后丢失上下文

  // Stage 1: 我先思考（必填，完成后才可解锁 AI 补盲）
  userScenario: string;       // 准备在什么具体生活/工作场景使用
  userPlan: string;           // 我自己想出来的行动方案
  steps: ActionStep[];        // 可勾选的最小行动步骤

  // Stage 2: AI 补盲（可选，通过 API 或零 Key 粘贴填入）
  aiCritique?: {
    blindSpots: string[];     // 思考盲区提醒
    sharpener: string;        // 更小、更快的最小验证动作建议
    metricsHint: string;      // 建议观察什么真实反馈指标
    generatedAt: string;
  };

  // Stage 3: 现实实践与反馈反哺
  feedbacks: FeedbackEntry[];
  status: 'planning' | 'practicing' | 'verified';
  createdAt: string;
  updatedAt: string;
}

export interface ActionStep {
  id: string;
  text: string;
  done: boolean;
}

export interface FeedbackEntry {
  id: string;
  content: string;            // 真实行动结果与市场/生活反馈
  metrics?: string;           // 量化记录，如 "小红书曝光 1200 / 收藏 48"
  revisedCognition?: string;  // 反馈后对原认知的修正或升级表述
  createdAt: string;
}
```

---

## 3. 本地优先存储与导入导出规范

- **主存储引擎**：浏览器 `IndexedDB`（数据库名 `zhixing_reading_db`），避免 `localStorage` 5MB 上限导致插入书页实拍图后崩溃。
- **配置存储**：`localStorage` 存储轻量偏好设置（当前主题风格、浅色/深色模式、AI 配置与 API Key，纯本地不上传任何第三方服务器）。
- **整库备份与恢复 (`BackupBundle`)**：
  ```ts
  export interface BackupBundle {
    schemaVersion: '1.0';
    exportedAt: string;
    books: Book[];
    notes: ReadingNote[];
    snapshots: CognitionSnapshot[];
    actions: ActionCard[];
    deletedIds?: Record<string, string>; // 删除墓碑，用于跨端双向合并
  }
  ```
- **GitHub 私有 Gist 多端双向同步（v1.1）**：
  - 使用仅含 `gist` 权限的 GitHub Personal Access Token（仅存本地浏览器 `localStorage`）。
  - 首次同步自动在用户账号下创建私有（`public: false`）Gist，文件名为 `zhixing-reading-sync.json`。
  - 第二台设备只需填入同一个 Token、留空 Gist ID 即可自动发现并拉取；采用基于 `updatedAt` 的 LWW 合并 + `deletedIds` 墓碑同步，支持超长文件 `truncated/raw_url` 完整拉取，避免离线多端编辑互相覆盖。
- **单书导出**：支持一键导出整本书的 Markdown 复盘文档（包含原文摘录、核心认知权重、行动方案与反馈记录），以及 3:4 小红书认知分享卡片 PNG/截图视图。

---

## 4. AI 双模式协议（API 直连 + 零 Key 桥接）

两种模式共享**同一套 Prompt 模板与同一套 JSON 校验/容错解析器**。

### 4.1 模式 A：零 Key 桥接模式（默认开箱即用）
1. 用户点击 **「复制 AI 提炼提示词」**，系统自动将当前书籍的全部笔记（带 `noteId`、章节、原文、感悟）组装为结构化 Prompt 写入剪贴板。
2. 用户粘贴至任意网页版大模型（Gemini Pro / DeepSeek / ChatGPT / Claude 等）。
3. 用户将模型返回的文本完整复制，粘贴回「知行书房」的导入框。
4. 客户端**容错解析器**自动提取 JSON（兼容 ` ```json ... ``` ` 代码块包裹、前后寒暄文字、缺失可选字段自动补全、权重自动归一化至 100%），校验通过后直接写入 `IndexedDB` 并实时渲染可视化。

### 4.2 模式 B：API 直连模式（一键完成）
支持用户在「AI 设置」中配置以下任一 Provider（密钥仅存本地浏览器）：
- **OpenAI 兼容接口**：`baseUrl`（默认 `https://api.deepseek.com/v1` 或自定义）、`apiKey`、`model`（如 `deepseek-chat` / `gpt-4o-mini`）。
- **Google Gemini REST API**：`apiKey`、`model`（如 `gemini-2.5-flash` / `gemini-2.5-pro`），前端直连 `generativelanguage.googleapis.com`。

### 4.3 任务 1：`extract_cognition`（认知聚类 + 词云提炼）标准输出 JSON
```json
{
  "summary": "这本书正在推动你从完美主义构想转向最小作品与真实市场验证。",
  "clusters": [
    {
      "title": "先做事拿反馈，用真实市场检验想法",
      "insight": "你在多条笔记中反复强调打破完美主义、两周交付最小作品，说明当下最核心的突破口是将想法尽早实体化。",
      "weight": 42,
      "triggerCount": 5,
      "sourceNoteIds": ["note-1", "note-2"]
    }
  ],
  "keywords": [
    { "word": "作品思维", "weight": 96, "count": 8, "category": "core" },
    { "word": "快速反馈", "weight": 82, "count": 6, "category": "action" }
  ]
}
```

### 4.4 任务 2：`critique_action`（知行行动 AI 补盲）标准输出 JSON
仅在用户写完「我的使用场景 + 我的行动方案」后触发，防止 AI 替代用户独立思考：
```json
{
  "blindSpots": [
    "等待 1.0 全部功能做完再发布周期偏长，可能推迟第一次市场反馈。"
  ],
  "sharpener": "先将核心认知可视化界面做成 1 分钟实操演示视频发第一篇内容，用评论区真实痛点决定下一周开发优先级。",
  "metricsHint": "观察评论区主动询问“怎么用/求链接”的比例，而不仅仅是点赞数。"
}
```
