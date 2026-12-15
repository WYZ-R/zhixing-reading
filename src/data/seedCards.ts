import { CardLoopCard } from '../types/card';
import { addDaysToDateString, getLocalDateString } from '../lib/date';

/**
 * 3 curated high-quality seed cards covering see / analyze / act:
 * - 《自私的基因》 (see: 看见·解释)
 * - 《心流》 (analyze: 分析·取舍)
 * - 《金字塔原理》 (act: 直接上手)
 */
export function createSeedCards(todayStr: string = getLocalDateString()): CardLoopCard[] {
  const twoDaysAgoIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
  const oneDayAgoIso = new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString();
  const yesterdayStr = addDaysToDateString(todayStr, -1);

  return [
    {
      id: 'seed_selfish_gene_001',
      title: '自私的基因 · 生存机器',
      category: 'see',
      plainExplanation:
        '别把所有情绪冲动都怪到“我意志力差”上——大脑和身体本质上是基因造出来用来延续自己的载体。面对高糖食物、即时反馈和群体排斥焦虑时，是远古生存程序在接管方向盘，先认出它是“出厂设置”，情绪就没那么容易牵着你走。',
      sourceBook: '自私的基因',
      tags: ['进化视角', '情绪觉察', '自控力'],
      examples: [
        {
          id: 'ex_seed_001_a',
          content:
            '深夜刷短视频停不下来时，不再骂自己“废柴”，而是默默贴个标签：这是远古大脑在贪婪地搜寻低成本信息奖励，接着把手机放到客厅充电。',
          createdAt: twoDaysAgoIso,
        },
        {
          id: 'ex_seed_001_b',
          content:
            '在群里发完观点没人回复就心里发毛，意识到这是远古部落时期“怕被孤立”的警报误触发，深呼吸两下就能恢复平静。',
          createdAt: oneDayAgoIso,
        },
      ],
      boundaries:
        '不能拿“基因决定的”当摆烂借口——道金斯原书也强调，人类有独特的“文化模因（Meme）”和前瞻意识，认清本能是为了跳出本能，而不是向本能投降。',
      originalQuote:
        '我们都是生存机器——作为运载工具的机器人，其程序是盲目编制的，为的是永久保存所谓基因这种自私的分子。',
      microAction: {
        task: '',
        done: false,
        feedback: '',
        doneAt: null,
      },
      review: {
        stage: 0,
        status: 'learning',
        nextReviewAt: todayStr,
        lastReviewedAt: null,
        reviewCount: 0,
      },
      createdAt: twoDaysAgoIso,
      updatedAt: oneDayAgoIso,
    },
    {
      id: 'seed_flow_channel_002',
      title: '心流通道 · 挑战与技能匹配',
      category: 'analyze',
      plainExplanation:
        '人之所以干活走神，通常卡在两个极端：任务远高于当前能力会焦虑拖延，任务远低于当前能力会无聊摸鱼。判断一件事值不值得调难度，就看它有没有落在“比现有水平稍微踮一点脚（约高 10%–15%）”的窄通道里。',
      sourceBook: '心流',
      tags: ['专注力', '任务拆解', '抗拖延'],
      examples: [
        {
          id: 'ex_seed_002_a',
          content:
            '写年度复盘一直拖着不动，用这个坐标一照发现是“挑战太高、目标太虚”导致焦虑；拆成“先只列 3 件最满意的事，限时 15 分钟”，立刻就进入状态了。',
          createdAt: twoDaysAgoIso,
        },
      ],
      boundaries:
        '不适用于纯机械重复且无法改造的行政琐事（如报销贴票），这类任务强求心流反而徒增挫败，更适合打包批处理或配合轻音乐快速清掉。',
      originalQuote:
        '最优体验往往发生在行动机会（挑战）与行动能力（技能）大致平衡且双双高于日常平均水平的时刻。',
      microAction: {
        task: '挑一件今天最不想开头的任务，花 2 分钟把它拆小到一个 15 分钟内能交付的子步骤再动手。',
        done: false,
        feedback: '',
        doneAt: null,
      },
      review: {
        stage: 1,
        status: 'learning',
        nextReviewAt: todayStr,
        lastReviewedAt: twoDaysAgoIso,
        reviewCount: 1,
      },
      createdAt: twoDaysAgoIso,
      updatedAt: oneDayAgoIso,
    },
    {
      id: 'seed_pyramid_conclusion_003',
      title: '金字塔原理 · 结论先行',
      category: 'act',
      plainExplanation:
        '说话写东西先把最终结论甩在第一句，再分点给理由，别让听众猜半天你想表达什么。',
      sourceBook: '金字塔原理',
      tags: ['沟通', '汇报', '写作'],
      examples: [
        {
          id: 'ex_seed_003_a',
          content:
            '给 leader 发测试进度时，第一句直接写“今日核心模块验收通过，可按期上线”，下面再列 3 条风险点。',
          createdAt: oneDayAgoIso,
        },
      ],
      boundaries:
        '不适合情绪倾诉和闲聊场景——朋友找你吐槽只是想被共情，一上来就给结论和方案会把天聊死。',
      originalQuote:
        '思想的表达应当自上而下，先说结论，后说论据，以上统下，归类分组。',
      microAction: {
        task: '明天发工作群长消息或写周报前，把最后一句结论挪到第一行。',
        done: false,
        feedback: '',
        doneAt: null,
      },
      review: {
        stage: 0,
        status: 'learning',
        nextReviewAt: yesterdayStr,
        lastReviewedAt: null,
        reviewCount: 0,
      },
      createdAt: oneDayAgoIso,
      updatedAt: oneDayAgoIso,
    },
  ];
}
