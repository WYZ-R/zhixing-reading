import type { ActionCard, Book, CognitionSnapshot, ReadingNote } from '../types/schema';

export interface SeedData {
  books: Book[];
  notes: ReadingNote[];
  snapshots: CognitionSnapshot[];
  actions: ActionCard[];
}

export function createSeedData(): SeedData {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600 * 1000).toISOString();

  const bookId = 'book-demo-works';

  const books: Book[] = [
    {
      id: bookId,
      title: '作品与反馈',
      author: '烟囱',
      coverColor: '#D95D39',
      status: 'reading',
      createdAt: hoursAgo(72),
      updatedAt: hoursAgo(2)
    }
  ];

  const notes: ReadingNote[] = [
    {
      id: 'note-demo-1',
      bookId,
      chapter: '第 4 章 · 市场反馈',
      excerpt:
        '当你发出一个真正有价值的作品，市场给你的反馈是极度直接、迅速的。你不需要猜对不对，市场会用数据告诉你。',
      reflection:
        '别闷头追求完美，先做出最小作品扔进市场试错。**反馈不是对错判决，而是检验想法是否适应当下的试金石**。很多人死在迟迟不发布的完美主义里。',
      tags: ['先做事拿反馈', '作品思维'],
      createdAt: hoursAgo(3),
      updatedAt: hoursAgo(3)
    },
    {
      id: 'note-demo-2',
      bookId,
      chapter: '第 6 章 · 持续交付',
      excerpt:
        '与其在脑海里反复推演十个计划，不如用两周交付一个真实可用的小作品，再把过程分享出去。',
      reflection:
        '把正在构思的「知行书房」当作第一个作品，先自己用起来，顺手录成实操视频发小红书，跑通后再根据真实评论迭代界面与功能。先建立最小交付习惯，不要把作品神圣化。',
      tags: ['两周最小作品', '知行闭环'],
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(18)
    },
    {
      id: 'note-demo-3',
      bookId,
      chapter: '第 2 章 · 作品思维',
      excerpt:
        '没有载体，你的思考只是消耗掉的卡路里；只有凝结成别人能看见、能使用的作品，思考才开始产生复利。',
      reflection:
        '过去读了很多书、划了很多线，过两周全忘。因为笔记只停留在“收集”，没有转化成**看得见的认知图谱和具体行动**。',
      tags: ['作品思维', '复利'],
      createdAt: hoursAgo(36),
      updatedAt: hoursAgo(36)
    },
    {
      id: 'note-demo-4',
      bookId,
      chapter: '第 8 章 · 复盘与修正',
      excerpt:
        '高手与普通人的差距，不在第一次出手有多漂亮，而在能否把每一次真实反馈吸收成下一版的直觉。',
      reflection:
        '书本里的只是别人的“知”，唯有经过实践撞上真实世界的反馈，再回来修正笔记，才算长成自己的**真知**。',
      tags: ['反哺认知', '持续迭代'],
      createdAt: hoursAgo(50),
      updatedAt: hoursAgo(50)
    }
  ];

  const snapshots: CognitionSnapshot[] = [
    {
      id: 'snap-demo-1',
      bookId,
      version: 1,
      sourceNoteIds: notes.map((n) => n.id),
      summary: '这本书正在推动你从「脑内完美主义推演」转向「两周交付最小作品 + 用真实市场反馈升级认知」。',
      clusters: [
        {
          id: 'cog-demo-1',
          title: '先做事拿反馈，用真实市场检验想法',
          insight:
            '你在第 4 章与第 6 章反复强调打破完美主义、尽早发布最小作品。说明当下最关键的跃迁不是继续收集方法论，而是把想法变成可被真实检验的实体。',
          weight: 44,
          triggerCount: 2,
          sourceNoteIds: ['note-demo-1', 'note-demo-2'],
          stage: 'practicing',
          evolutionLevel: 1
        },
        {
          id: 'cog-demo-2',
          title: '必须有看得见的作品，让思考产生复利',
          insight:
            '你对“读完就忘”的痛点高度共鸣，核心解法是把零散阅读笔记显性化为作品（工具、卡片、内容），让思考留痕并可被传播。',
          weight: 31,
          triggerCount: 2,
          sourceNoteIds: ['note-demo-2', 'note-demo-3'],
          stage: 'unacted',
          evolutionLevel: 1
        },
        {
          id: 'cog-demo-3',
          title: '用真实数据复盘，反哺升级原有认知',
          insight:
            '阅读只是起点，真正的认知升级发生在“行动 → 真实反馈 → 修正旧认知”的第二次循环中。',
          weight: 25,
          triggerCount: 2,
          sourceNoteIds: ['note-demo-1', 'note-demo-4'],
          stage: 'unacted',
          evolutionLevel: 1
        }
      ],
      keywords: [
        { word: '作品思维', weight: 98, count: 6, category: 'core' },
        { word: '快速反馈', weight: 90, count: 5, category: 'action' },
        { word: '最小作品', weight: 86, count: 4, category: 'action' },
        { word: '知行合一', weight: 82, count: 4, category: 'mindset' },
        { word: '反哺认知', weight: 76, count: 3, category: 'core' },
        { word: '打破完美主义', weight: 72, count: 3, category: 'mindset' },
        { word: '真实市场', weight: 68, count: 3, category: 'action' },
        { word: '持续交付', weight: 64, count: 2, category: 'action' },
        { word: '复利', weight: 58, count: 2, category: 'core' },
        { word: '小红书实操', weight: 55, count: 2, category: 'action' },
        { word: '数据校准', weight: 48, count: 2, category: 'mindset' },
        { word: '真知', weight: 44, count: 1, category: 'core' }
      ],
      createdAt: hoursAgo(2)
    }
  ];

  const actions: ActionCard[] = [
    {
      id: 'act-demo-1',
      bookId,
      cognitionId: 'cog-demo-1',
      cognitionTitle: '先做事拿反馈，用真实市场检验想法',
      userScenario: '开发个人阅读认知工具「知行书房」并分享到小红书的整个过程',
      userPlan:
        '不等界面做到 100 分完美，先把 1.0 MVP 真正用起来，记录自己读下一本书的完整闭环，再把“从笔记到认知图谱再到行动”的真实体验发到小红书，收集真实评论反馈后再迭代 UI 和功能。',
      steps: [
        { id: 'step-1', text: '先用上 1.0 MVP，亲自录入 5 条真实读书感悟', done: true },
        { id: 'step-2', text: '用 AI 零 Key / API 模式跑通一次完整认知可视化提炼', done: false },
        { id: 'step-3', text: '导出一张 3:4 认知分享卡发小红书，收集前 20 条真实互动', done: false }
      ],
      aiCritique: {
        blindSpots: [
          '容易把“工具还没做好看”当成延迟发布的借口，从而拖延第一次市场检验。',
          '只发成品截图容易显得像广告，分享「我读书为什么总忘 → 自己做工具的过程」共鸣感强得多。'
        ],
        sharpener:
          '今晚录入 3 条你最触动的真实书摘，直接生成第一张 3:4 认知卡片，配 200 字个人思考先发一篇测试笔记，观察收藏与评论率。',
        metricsHint: '重点看「收藏/点赞比」以及评论区是否有读者主动问“这是什么工具 / 求方法”。',
        generatedAt: hoursAgo(1)
      },
      feedbacks: [],
      status: 'practicing',
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(1)
    }
  ];

  return { books, notes, snapshots, actions };
}
