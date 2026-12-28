# Veylo UI AI-Native 与流式交互架构规范（`@veylo-ui/flux`）

> [!IMPORTANT]
> **文档定位**：本文档定义 **Veylo UI** 在 AI 时代的核心差异化架构，明确“AI 作为建造者（DX）、AI 作为被展示主角（`@veylo-ui/flux` 流式交互套件）、AI 作为运行期操作者（Agent-Ready）”三大支柱的工程边界、包拓扑与分阶段演进铁律。本规范与 [styles-architecture.md](./styles-architecture.md) 及 [component-architecture.md](./component-architecture.md) 共同构成完整工程基线。

## 文档元信息与规范约定

- **规范状态**：Phase 0 启动基线（v0.9-RFC Living Spec，允许在首批试金石组件碰撞中同步修订）
- **包拓扑策略**：Monorepo 独立子包拆界——核心基础包（`@veylo-ui/vue`）与流式 AI 交互扩展包（`@veylo-ui/flux`）同仓共源、按需安装
- **演进总原则**：先保底盘、精而不贪、协议中立、契约驱动
- **规范动词定义**：
  - **必须（MUST）**：强制执行的硬性规则，违反即判定验收不通过。
  - **禁止（MUST NOT）**：绝对红线，任何实现与文档产物不得触碰。
  - **推荐（SHOULD）**：标准默认实践，偏离时需在对应 RFC 中说明原因。

---

## 1. AI-Native 三支柱全景架构与分阶段边界

```mermaid
flowchart TD
    subgraph P1["支柱一：AI 作为建造者 (Build-Time DX)"]
        A1["组件契约元信息 + *.types.ts (唯一真相源)"]
        A2["随包分发渐进式 llms.txt + 单组件微卡片"]
        A3["专属 Agent Skill (操作规程 SOP)"]
        A4["5 道 AI 黑盒考题回归评测"]
        A1 -->|"构建期自动同步"| A2
        A2 --> A4
        A3 --> A4
    end

    subgraph P2["支柱二：AI 作为展示主角 (独立包 @veylo-ui/flux)"]
        B1["协议中立前端消息与状态契约"]
        B2["v1.0 MVP 四件套 (Conversation / Message / Reasoning / PromptInput)"]
        B3["v1.1 扩展 (ToolCall / 审批卡片 / Sources)"]
        B4["可选薄适配层 (AI SDK Vue / 自定义 SSE)"]
        B1 --> B2
        B1 --> B3
        B4 -.->|"零侵入桥接"| B1
    end

    subgraph P3["支柱三：AI 作为运行期操作者 (Agent-Ready 预留)"]
        C1["保留稳定 data-slot 与语义 data-* 通道"]
        C2["防腐层预留 @ui-sdk Agent Bridge / WebMCP 扩展位"]
    end

    P2 -->|"100% 复用主题令牌 + definePrimitive + #render"| P3
```

### 1.1 分阶段投入节奏表（防战线拉长）

| 演进阶段 | 支柱一（AI 建构者 DX） | 支柱二（AI 交互组件 `@veylo-ui/flux`） | 支柱三（运行期 Agent 操盘） |
| :--- | :--- | :--- | :--- |
| **v1.0（核心首秀）** | **100% 同步落地**：渐进式 `llms.txt`、单组件微卡片、专属 Skill、契约自动同步校验、AI 考题评测 | **精而透的 MVP 四件套**：`Conversation`、`Message`、`Reasoning`、`PromptInput` + 协议中立数据契约 | **零开发负担**：仅严守语义保护红线，不破坏 `@ui-sdk` 原生通道 |
| **v1.1（智能体协作）** | 补齐 AI 套件专属 Skill 与组合场景评测；按需提供轻量本地 MCP 文档检索服务 | 扩展 `ToolCall`、人机审批卡片（联动模板优先命令式引擎）、`Sources` / `Citation` 溯源预览 | 随 `@ui-sdk` Agent Bridge 稳定，提供实验性语义工具注册能力 |
| **v2.0（生成式 UI）** | 形成完整设计令牌 + 组件契约双向 AI 协同工作流 | 引入安全白名单 Generative UI 容器（支持 Partial JSON 流式骨架容错） | 全面支持 Agentic Web / WebMCP 语义操控 |

### 1.2 Monorepo 独立分包铁律

- **必须**将流式 AI 交互组件沉淀为独立子包（`@veylo-ui/flux`），**禁止**直接塞进核心基础包（`@veylo-ui/vue`），防止传统中后台/官网项目背负 Markdown、流式渲染等无关依赖与心智负担。
- `@veylo-ui/flux` **必须** 100% 共享核心包的设计令牌体系（`surface` / `overlay` / `accent` / 动效 / CSS 逻辑属性 RTL）与组件封装规范（`definePrimitive`、`#render`、`ConfigProvider`、i18n/RTL、Nuxt SSR 七大防线）。

---

## 2. 支柱一：AI 作为建造者（Build-Time DX 规范）

### 2.1 渐进式披露上下文体系（Progressive Disclosure）

- **禁止**仅提供单一的数万字巨型全量文档喂给大模型，避免上下文爆炸、Token 浪费与注意力涣散引发幻觉。
- **必须**构建两级渐进式 AI 文档结构，并**随 npm 包直接打包发布至包内文档目录**（确保 AI Agent 离线即可读取与当前安装版本 100% 一致的 API 事实）：
  1. **入口索引文件（`llms.txt`）**：严格保持极精简篇幅，仅包含：① 库核心定位与 Tailwind v4（顶置 `@veylo-ui/styles/layer.css`） / Nuxt 极速接入步骤（随首个多槽组件上线同步补齐可选 `IDE Setup` 节，提供 `slotClasses` 的 Tailwind CSS IntelliSense 与 `prettier-plugin-tailwindcss` 标准配置片段）；② **全库核心铁律摘要**（大驼峰无前缀、无 `is*` 前缀、尺寸仅 `sm/md/lg`、便捷主名 vs `Root` 复合根、无 `asChild` 用 `#render`、无 JSX 传参、原始键值绑定、原生 Top Layer `:not([popover])` 与 `data-starting-style`/`data-ending-style` 动效规则）；③ 全库组件索引表（组件名 → 一句话适用场景 → 对应微卡片相对路径）。
  2. **单组件高密度微卡片**：每个组件一份约 1KB 级别的精炼 Markdown，固定包含 4 个结构化区块：① 适用场景与双轨判定规则；② 核心 Props / Events / Slots 精简表；③ 便捷模式与复合模式最小正确范例各一；④ **反模式禁区清单**（明确列出大模型最常混淆的错误写法）。

### 2.2 专属 Agent Skill（岗位操作规程 SOP）

- 伴随组件库分发可一键安装的专属 Agent Skill，定义 AI Coding Agent 使用本库时的标准决策流程，**必须**重点拦截以下 5 类高频习惯性错误：
  1. **禁写 React / 异库迁移语法**：严禁生成 `isDisabled`、`isOpen`、`Select.Root`、`asChild`、`vaulProps` 等异构写法；
  2. **优先三层渐进命令式范式**：简单提示直接用纯数据 `toast.success/error/promise`（组件内用 `useToast()`、纯 TS 拦截器用客户端安全应用句柄）；页面级复杂确认框或富通知用局部 `<ToastContent>` / `<DialogContent>`；跨短命弹窗富通知用根部全局命名模板，避免在页面堆砌大量零散布尔显隐状态；
  3. **严守样式定制层级与多槽 `slotClasses` 赋能闭环**：改色优先覆写公开 CSS 变量（自动联动悬停态），使用 Tailwind 工具类改背景色时须自行配对 `hover:` 前缀，严禁使用 `!important` 或穿透覆写内部私有类名；随首个多槽组件发布后，Skill 须明确区分单槽（仅用原生 `class`）与多槽便捷组件（优先用 `:slot-classes="{ ... }"` 微调槽位样式，禁止生成 `ui`/`classNames`/`classes`/`pt`/`slotClass`，仅调整 DOM 结构时才切 `*Root`），并在首次初始化接入或首次生成 `slotClasses` 时，主动检查并引导/协助用户在 `.vscode/settings.json` 中补齐 Tailwind CSS IntelliSense（`editor.quickSuggestions.strings`、`tailwindCSS.classAttributes` 追加 `"slot-classes"`/`"slotClasses"`、`tailwindCSS.experimental.classRegex` 精准匹配冒号后值字符串，以及按需提示 `prettier-plugin-tailwindcss` 的 `tailwindAttributes`）；
  4. **强制查卡再下笔纪律**：不确定任何组件 Props、枚举值或插槽名时，**必须**先读取 `node_modules` 内对应组件微卡片，严禁凭记忆猜编；
  5. **双轨与 `#render` 选型纪律**：常规开箱场景用主名便捷组件（如 `Modal`、`Select`），深层结构重组切 `Root` 复合家族（如 `ModalRoot` + 子部件），自定义元素与路由链接一律走 `#render` 作用域插槽，多触发器合流统一使用 `composeProps`。

### 2.3 契约驱动防漂移与“AI 考题”回归验收

- **单一真相源同步**：**禁止**长期靠人工零散手写并单独维护 `llms.txt`；每个组件旁维护极轻量的结构化元信息契约，配合 `*.types.ts` 在构建期自动校验一致性并同步生成 `llms.txt` 索引与单组件微卡片，阻断代码演进与 AI 文档脱节。
- **黑盒 AI 考题回归评测**：仓库内维护一组固定（至少 5 道）覆盖典型真实业务的盲测考题（如：带筛选与命令式删除确认的数据管理页、带表单校验联动的多字段表单页、带思考折叠与流式回复的 AI 问答页）。在版本发布前，于全新空上下文窗口仅加载本库 `llms.txt` 与 Skill 让 AI 现场编写，统计一次编译与行为通过率；任何反复触发 AI 失误的 API 或文档盲区**必须**反向驱动优化。

---

## 3. 支柱二：AI 作为展示主角（`@veylo-ui/flux` 规范）

### 3.1 协议中立与重依赖隔离铁律

- **前后端协议解耦**：`@veylo-ui/flux` 组件**必须**仅消费一套极简、干净的纯前端状态与消息分片数据契约（文本分片、思考分片、附件项、流式状态枚举），**禁止**在组件核心内部强耦合任何特定后端接口协议或单一 AI SDK 运行时。
- **可选薄适配层**：另行提供极轻量的可选适配工具，供 Vercel AI SDK Vue（`@ai-sdk/vue`）用户开箱直连，同时保证对接自研 SSE / WebSocket 流的企业开发者零成本映射。
- **重型渲染依赖插拔**：Markdown 解析器、LaTeX 数学公式渲染与代码语法高亮引擎（如 Shiki）体积庞大，**禁止**强绑死为 `@veylo-ui/flux` 的硬性运行时依赖；必须通过标准化渲染插槽或独立可选轻量渲染适配器按需接入。
- **同源原语锻造**：所有 AI 交互组件的核心状态机**必须**基于 `@ui-sdk/core` 的 `definePrimitive` 按组件封装规范锻造，确保状态属性协议、`#render` 机制与跨框架资产完全统一。

### 3.2 v1.0 MVP 四件套核心交互与技术防线

| 组件名称 | 核心职责定位 | 必须攻破的流式物理特性与工程铁律 |
| :--- | :--- | :--- |
| **`Conversation`** | 流式对话智能粘底滚动容器 | **三态滚动状态机（`definePrimitive` 原语）**：<br>① **粘底态（Sticky）**：内容流式增高时平滑紧贴底部；<br>② **脱钩态（Detached）**：一旦检测到用户主动向上滚轮、拖动滚动条或触屏手指滑动，**必须**立即交出滚动权停止下拉，并浮现“回到底部”按钮；<br>③ **重吸态（Re-attach）**：用户滑回底部阈值内、点击回底按钮或发出新提问时恢复粘底。<br>**红线**：必须精准区分“内容增长引起的滚动高度变化”与“用户主动滚动交互”。 |
| **`Message`** | 流式角色消息气泡与操作栏 | ① **流式分段防闪烁**：采用“已完成历史段落冻结缓存 + 仅增量解析末活跃块”的分段策略，避免未闭合 Markdown / 代码块引发整条消息剧烈重绘与闪烁；<br>② **排版稳定与无障碍**：提供温和流式尾标与减动效降级，内置角色布局、复制/重试/分支切换操作区插槽，且 Markdown/代码高亮保持可插拔。 |
| **`Reasoning`** | 推理模型思考过程自动展合面板 | **阶段式自动展合状态机**：<br>① 流式思考启动时自动展开，呈现柔和呼吸动效与实时耗时计时；<br>② 思考结束转入正文输出时，若用户在思考期间**未主动点击锁定展开**，则延迟短暂缓冲后自动平滑折叠收起；<br>③ 完整支持键盘操作与屏幕阅读器状态播报，尊重系统“减少动态效果”偏好。 |
| **`PromptInput`** | 多模态提示词输入编排框 | ① **中文/东亚输入法防误发铁律**：实现 `Enter` 提交与 `Shift+Enter` 换行时，**必须**严格拦截 IME 合成态（`isComposing`），杜绝拼音/日文选词按回车直接误发消息；<br>② **自适应增高封顶滚动**：优先以现代 CSS 自适应增高渐进增强并配 JS 兜底，达到最大高度后转为内部滚动；<br>③ **多模态附件条**：支持粘贴剪贴板图片与拖拽文件，附件删除键复用同源无壳关闭原语；<br>④ **互斥提交/停止态**：空闲且无内容时禁用提交，流式生成中一键切换为“停止生成”并支持 `Escape` 快捷中止。 |

### 3.3 v1.1 与 v2.0 架构预留接口

- **v1.1 人机协同审批（`ToolCall` / 审批卡片）**：标准化工具调用五态（等待中、等待审批、执行中、已完成、已拒绝/失败），其阻塞式人工审批流与核心包的**模板优先命令式 UI 引擎**原生打通，确保复杂审批确认 UI 依然完整留在 Vue `<template>` 中编写。
- **v2.0 生成式 UI（Generative UI）**：预留“安全白名单组件注册表 + Partial JSON 流式半成品骨架容错”概念边界，严禁动态执行不可信脚本或任意未注册组件。

---

## 4. 支柱三：AI 作为运行期操作者（Agent-Ready 预留规范）

本阶段（v1.0）**禁止**分散精力自研重型运行期 Agent 引擎，但所有基础组件与 AI 组件在封装实现时**必须**严守以下 3 条“语义通道保护红线”，以零开发成本换取未来向 `@ui-sdk` Agent Bridge / WebMCP 的无缝演进：

1. **稳定语义结构不可破坏**：严守样式与组件封装规范确立的稳定 `data-slot` 部件标识与标准化 `data-*` 状态属性，不因样式包装而丢弃或随意改写 `@ui-sdk` 原语输出的语义属性。
2. **防腐层不封死语义注册通道**：凡通过 `usePrimitive` / `usePart` 或轻封装接入 `@ui-sdk` 的核心交互组件，防腐层架构需保留未来对接上游语义标识与工具动作注册钩子的透传扩展位。
3. **无障碍即机器可读（与 `@ui-sdk/vue/agent` 实装直通）**：坚持完整的 WAI-ARIA 角色、标签与状态契约——良好的无障碍语义本身就是浏览器 Agent 与运行期 Copilot 最低成本的机器可读协议。`@ui-sdk/vue/agent`（`createAgent` / `snapshot` / `act` / `query`）已在 `0.1.0-beta.26` 实装；尤其注意普通 `<a href>` / `<NuxtLink>` 不会被 Agent 快照识别，而通过 `<Button><template #render>...</template></Button>` 渲染的链接会自动附带 `press` 动作进入 `agent.snapshot()`，印证全库 `#render` 多态范式天然直通支柱三。

---

## 5. AI Agent 开发与验收自检清单（Hard Gate）

> [!CAUTION]
> **AI Agent 执行指令**：每次交付新组件（含基础组件与 AI 组件）或发布版本前，**必须**逐条核对以下 12 项 AI-Native 门禁；任意一项为“否”，不得视为完成。

1. **[独立分包纯净校验]** 所有 AI 交互组件是否严格归属 `@veylo-ui/flux`，核心基础包 `@veylo-ui/vue` 是否零 Markdown/流式重依赖污染？
2. **[设计基因同源校验]** `@veylo-ui/flux` 组件是否 100% 遵守样式系统规范（零 `@apply` 纯原生 CSS 与令牌）及组件封装规范（`definePrimitive` / `#render` / Nuxt SSR 铁律）？
3. **[渐进式文档结构校验]** 新组件是否同步产出约 1KB 级别的高密度微卡片（含场景、核心契约、双轨最小示例、反模式禁区），并自动注册进 `llms.txt` 索引（未堆砌巨型单一文档）？
4. **[随包分发与防漂移校验]** `llms.txt` 与组件微卡片是否纳入 npm 发布产物路径，且与 `*.types.ts` 契约经过构建期一致性校验？
5. **[Skill 规则同步校验]** 新增核心范式或常见误用是否同步更新至专属 Agent Skill 的 SOP 与禁区清单？
6. **[协议中立校验]** `@veylo-ui/flux` 组件是否仅依赖纯净前端状态与消息分片契约，未强耦合单一后端接口或特定 SDK？
7. **[重依赖插拔校验]** Markdown 解析、公式与代码高亮是否通过可插拔插槽或独立可选适配器接入，未硬编码捆绑重型库？
8. **[智能粘底状态机校验]** `Conversation` 是否精确区分内容增高与用户主动滑动，用户上滑后是否立即交出滚动权并呈现回底入口？
9. **[流式防闪烁校验]** `Message` 是否采用已完成段落缓存与末块增量渲染策略，流式输出未闭合语法时是否无整段闪烁与剧烈布局抖动？
10. **[Reasoning 展合校验]** `Reasoning` 是否实现思考自动展开计时、结束后未手动锁定则自动平滑折叠，且完整支持无障碍键盘与减动效降级？
11. **[IME 中文输入防误发校验]** `PromptInput` 的回车提交是否严格拦截输入法合成态（`isComposing`），且支持附件条无壳关闭与生成中切换停止态？
12. **[运行期语义通道与盲测校验]** 所有组件是否完整保留稳定 `data-slot` 与无障碍语义未包死？版本发布前是否通过 5 道空上下文 AI 黑盒考题回归校验？
