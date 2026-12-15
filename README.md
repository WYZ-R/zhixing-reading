# CardLoop（知行索引卡）

移动端优先的实体索引卡式知识内化工具（PWA）——把「半小时拆书 / 书籍」拆成最小概念卡片，通过 **理解（费曼补例） → 记忆（固定间隔提取） → 行为（微动作实战）** 三步闭环，解决「听时很爽、用时全忘」的问题。

## 核心特性

- **按大脑用途 3 分类**：
  - `see` **看见 · 解释**（灰雾蓝）：概念、规律、效应——帮你认出某个现象，或懂它为什么发生。
  - `analyze` **分析 · 取舍**（暖陶土）：模型、理念、原则——帮你拆解乱局、定位卡点或做决策取舍。
  - `act` **直接上手**（鼠尾草绿）：方法、工具、步骤——告诉你下一步手具体怎么动。
- **10 秒渐进建卡 + 外挂 AI 快捷导入**：
  - 手工建卡只需「概念名称 + 大白话解释」即可保存，书名、例子、失效边界、微动作、参考金句均按需渐进补充。
  - 内置费曼学习教练 Prompt 一键复制；粘贴外挂 AI 生成的 JSON（自动兼容 Markdown 代码块、单对象、数组与缺省字段），校验预览后一键入库。
- **固定节拍间隔复习（1 / 3 / 7 / 15 / 30 天）**：
  - 全屏暖纸张 3D 翻卡模式，正面隐藏答案，背面支持复习途中顺手追加新生活例子，参考原文/金句默认折叠。
  - 底部二选一「卡壳了 / 稳了」：稳了按节拍推进直至 30 天内化；卡壳退一阶并安排次日重来。
- **待实战微动作区**：首页自动聚合未完成微动作，勾选完成时记录真实实战反馈并归档入卡。
- **纯本地优先 + PWA 离线运行**：数据仅保存在浏览器 `localStorage`（键名 `cardloop_v1_data`），支持全量 JSON 导出与合并去重/覆盖恢复。

## 本地开发与构建

```bash
npm install
npm run dev
```

生产构建（含 TypeScript 校验与 PWA Service Worker 生成）：

```bash
npm run build
npm run preview
```

## 静态部署指南

### 1. Vercel
1. 登录 [Vercel](https://vercel.com)，点击 **Add New Project** 并导入本仓库。
2. Framework Preset 保持 **Vite**，Build Command 为 `npm run build`，Output Directory 为 `dist`。
3. 点击 **Deploy** 即可获得 HTTPS 访问地址（支持 PWA 安装）。

### 2. Cloudflare Pages
1. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → 连接本仓库。
2. 构建命令填写 `npm run build`，输出目录填写 `dist`。
3. 部署完成后即可通过 `*.pages.dev` HTTPS 地址在手机端打开。

### 3. GitHub Pages
仓库已内置 `.github/workflows/deploy-pages.yml`（推送至 `main` 分支自动构建并部署）。

## iPhone 添加到主屏幕（PWA 全屏体验）

1. 在 iPhone 上用 **Safari** 打开已部署的 HTTPS 链接。
2. 点击底部工具栏中央的 **分享按钮**（方框带向上箭头）。
3. 向下滑动菜单，点击 **添加到主屏幕**。
4. 确认名称为「知行索引卡」并点击右上角 **添加**，即可从桌面全屏、离线使用。
