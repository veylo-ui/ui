# AGENTS.md — Veylo 顶层架构总纲与 AI Agent 执行指令

> [!IMPORTANT]
> **给所有人类贡献者与 AI Coding Agent（Cursor / Claude Code / Antigravity 等）的第一指令**：
> 在本仓库编写、修改或评审任何代码之前，**必须**先遵守本文件确立的 10 条核心红线，并按任务领域精确读取下方对应的架构规范文档。本架构体系当前为 **Phase 0 启动基线（v0.9-RFC Living Spec）**——在真实代码落地与工程碰撞中若发现更优融合方案，允许修订架构，但**必须同步更新对应架构文档与验收门禁**，严禁代码与规范脱节。

---

## 1. 项目身份、开源致敬与技术基线

- **项目定位**：**Veylo UI** —— 专注 Vue 3.5+ / Nuxt 4+ 生态的长期开源、高审美、开箱即用、AI-Native UI 组件库（MIT License）。
- **官方仓库与包作用域**：GitHub 仓库 `https://github.com/veylo-ui/ui` · npm 官方作用域 **`@veylo-ui`**。
- **品牌意象**：`Veylo` 融合烟熏光幕（Veil）、流动光影（Flow）与 Vue 生态徽章（`V`）；核心基础包为 **`@veylo-ui/vue`**，流式 AI 交互套件为 **`@veylo-ui/flux`**（光通量 / 流束）。
- **开源致敬与架构方法论（Credits & Independent Synthesis）**：
  - **视觉审美基线**：设计美学、OKLCH 令牌体系、尺寸比例与无前缀 BEM 风格坦荡致敬 **HeroUI v3**（全库样式坚持独立原创编写，纠偏上游工程漂移，不复制粘贴上游源码）；
  - **底层原语底座**：无头交互、无障碍、表单状态机与 Top Layer 原语底座构建于 **Vercel UI SDK（`@ui-sdk/core` / `@ui-sdk/vue`）**；
  - **组件拆分独立决策**：组件解剖结构与 Vue API 设计**严禁盲从单一上游**，综合以 `@ui-sdk/vue` 为交互与无障碍基准、吸收 `shadcn/ui` 等前沿库的极简扁平拆分与现代 CSS 布局巧思（如 `Alert` 扁平 Grid、`ButtonGroup` 嵌套簇、`Switch` 纯原子控件与 `Field` 解耦），并结合 Vue 3.5+ 惯用法独立拍板。
- **浏览器兼容基线**：**严格以 Vue 3 与 `@ui-sdk` 官方兼容基线作为唯一上限与底线**（不纠结底座不支持的老旧浏览器，自身特性亦不越过底座兼容红线）。
- **Monorepo 五包单向拓扑**：`@veylo-ui/styles` & `@veylo-ui/primitives` → `@veylo-ui/vue` → `@veylo-ui/flux` & `@veylo-ui/nuxt`（严禁反向依赖与循环依赖；不另拆公开的 `core`/`composables`/`icons`/`types`/`shared` 包，跨包共享的运行时 `Symbol` 注入键唯一归属 `@veylo-ui/vue`）。

---

## 2. 架构规范索引（按需精准读取）

| 负责领域 | 权威规范文档 | 触发读取时机 |
| :--- | :--- | :--- |
| **样式、主题令牌、动效与设备适配** | [styles-architecture.md](./docs/architecture/styles-architecture.md) | 修改主题变量、新增或调整任意组件 CSS / 变体映射 / 动效 / RTL / 触控热区时 |
| **Vue 组件封装、API 词表、TS 与 SSR** | [component-architecture.md](./docs/architecture/component-architecture.md) | 开发任意 Vue 组件、Composable、命令式服务、类型契约或 Nuxt SSR 集成时 |
| **AI-Native DX、`@veylo-ui/flux` 与 Skill** | [ai-native-architecture.md](./docs/architecture/ai-native-architecture.md) | 编写 `llms.txt`、单组件微卡片、Agent Skill、AI 考题或 `@veylo-ui/flux` 流式组件时 |
| **工程路线图、质量防线与开源治理** | [engineering-roadmap.md](./docs/architecture/engineering-roadmap.md) | 立项新组件 RFC、调整依赖升级窗口、配置自动化检查或规划发版里程碑时 |

---

## 3. 全库 10 条绝对不可逾越的核心红线（Non-Negotiables）

1. **零 `@apply` 纯现代 CSS + 逻辑属性**：组件样式文件全部包裹在 `@layer components`（级联层严格锁定 `ui-sdk` → `theme` → `base` → `components` → `utilities`，Tailwind v4 宿主顶置 `@veylo-ui/styles/layer.css`），**禁止**使用 `@apply`、手写浏览器前缀、硬编码物理方向 `left`/`right` 与非法 `!important`；严格执行六段式文件顺序与 `--disabled-opacity` 禁用态；TS 变体映射层统一通过零运行时治理包装器 `defineVariants` 输出纯 BEM 类名，运行时**禁止**引入 `tailwind-merge`。
2. **原生拥抱 `@ui-sdk` Top Layer 与 Presence 动画**：浮层默认利用 `@ui-sdk/vue` 原生 Top Layer 原地渲染（自动继承局部主题，容器子代选择器须用 `:not([popover])` 防误伤）；进出场动画**唯一**绑定 `data-starting-style` 与 `data-ending-style`，**禁止**错绑 `data-closed`，**禁止**冗余套用 `<Teleport>` 与 Vue `<Transition>`。
3. **纯 Vue 扁平命名与低幻觉词表**：组件、公共类型与常量均无品牌前缀（品牌名仅限包名 `@veylo-ui/*` 与文档，命名聚焦领域语义）、模板强制大驼峰、**禁止** React 点语法（`Select.Root`），公开 Props 与公开插槽状态**禁止** `is*` 布尔前缀（仅私有 `use*.ts` 内部派生布尔 `ComputedRef` 使用 `is*` 与入参 `props` / 动作动词区分）且**禁止** `hide*`/`no*` 否定式布尔 Props（纯视觉显隐统一 `show*`，能力开关用 `*-able`）；尺寸收敛为 `sm`/`md`/`lg`（按适用边界按需提供），单一外观组件（如 `Switch`）强制省略 `variant` Prop；纯方位行内前后置插槽统一 `#start`/`#end`，双轨便捷版语义插槽 1:1 对齐子部件名与 `slotClasses` 键名（正文收口至 `#default`）；多槽自定义样式类统一为 `slotClasses`（单槽走原生 `class`，禁用自定义指令）；双轨组件按“便捷主名（`Modal`）+ 复合根名（`ModalRoot`）”平级双根分名（严禁 `<Xxx>` 内部嵌套 `<XxxRoot>`），底层逻辑与子部件 100% 共享。
4. **防腐隔离与原始键值铁律**：彻底隐藏 `@ui-sdk` 内部细节与第三方引擎身份（**禁止** `vaulProps` 等上游命名）；核心 `v-model` 仅绑定原始键值（选中事件与插槽附带完整选项对象）；包装层接管状态时强制向下游传纯受控值并联动原生 `form.reset()`。
5. **按需 `#render` 多态、`useSlot` 桥接与 `composeProps` 合流**：全库**禁止** `as` 与 `asChild`；凡接入 `@ui-sdk` 原语或确有原地替换根标签刚需的组件统一提供 `#render` 作用域插槽（SFC 内部经 `@internal Polymorphic` `:bindings` 零重复承接），纯布局/上下文包裹容器（如 `ButtonGroup`）保持原生单根与 Vue 默认透传；全部 `@ui-sdk` 原语槽位统一经 `@internal useSlot(handle, slot, options?)` 桥接（无 `attrs`/`extend` 时省略第 3 参走零开销快路径；传入时走单 getter 纯值配置，`extend.ref`/`class`/`style`/`on*` 前置交由基座、后置做标量覆写与三方空格 ARIA 去重拼接），DOM 属性与绑定字典统一标注 `ElementAttrs`，外部多触发器嵌套合流强制通过 `composeProps`；接入 `useSlot`/`usePart` 的单根组件与外壳式录入控件统一 `inheritAttrs: false` 执行透明属性管控。
6. **零类型摩擦拆分与纯净边界**：泛型 `defineProps` / `defineEmits` / `defineSlots` / `useTemplateRef`、Veylo Context 的 `provide`/`inject` 协同与优先级裁决、插槽作用域状态显式映射（`reactive({ ... })` 对接 `XxxSlotState`）与 `defineExpose` 组装必须留在 `.vue`（单根组件走 Vue 原生 `$el`，不泛化暴露自定义 `el`）；外部私有 `use*.ts` 逻辑模块**禁止**接收整包 `(props, emit)`、接收视觉 Props / 耦合样式类、调用 Veylo Context `provide`/`inject`、组装 `slotState`/`expose` 或偷调 `useSlots()`，默认采用“单一 Options（Getter + 纯回调）→ 扁平返回（`*Bindings` / `is*` 等状态 Ref / 动作函数；复杂组件按领域拆分子对象）”契约；事件名与句柄名走公共 TS 类型契约，**禁止**提炼为运行时字符串常量。
7. **模板优先三层命令式引擎（零 JSX / `h()`）**：公开 API **禁止** JSX 与手写 `h()` 传参；Toast / Dialog / Drawer 统一提供极简纯数据、局部 `<*Content>` 模板与全局命名模板三层能力，并严格区分组件内 `use*` 与组件外纯 TS 客户端安全句柄（SSR 自动静默 No-op）。
8. **Nuxt SSR 与响应式 DOM 副作用铁律**：服务端同步阶段零 DOM/BOM 访问、零模块顶层可变全局状态、100% 使用 `useId`；DOM 依赖副作用一律采用“侦听元素引用 + 清理钩子”替代一次性 `onMounted`。
9. **AI-Native 同步交付铁律**：每个公开组件**必须**同步产出约 1KB 渐进式微卡片并注册进包内 `llms.txt`；`@veylo-ui/flux` 严格独立分包、协议中立、重型 Markdown/高亮可插拔，且 `PromptInput` 强制拦截中文 IME `isComposing` 防止选词误发。
10. **先 RFC、后编码、活文档同步**：新增组件或修改公开契约前先过轻量 RFC；每次真实代码落地若反向修正了既有架构约定，**必须**同步修订对应架构规范与 Hard Gate。

---

## 4. 新组件开发标准 5 步交付闭环

1. **Step 1 — 轻量 RFC 对齐**：确认组件层级（L0–L4）、便捷主名与 `Root` 复合根边界、`@ui-sdk` 接入档位（优先扁平直连 / 兜底封装 / `definePrimitive` 自研）、四件套类型契约与反模式清单。
2. **Step 2 — 样式与契约先行**：按 [styles-architecture.md](./docs/architecture/styles-architecture.md) 完成组件 CSS（六段式法典）、`*.types.ts`（四件套单源双派）与纯净 `*.variants.ts`。
3. **Step 3 — 无摩擦逻辑与极薄视图**：按 [component-architecture.md](./docs/architecture/component-architecture.md) 完成内部私有 `use*.ts` 与极薄 `.vue` 视图（附属微控件走同源兄弟无壳原语）。
4. **Step 4 — Hard Gate 逐条门禁与自动化检验**：
   - 核对样式系统规范（13 条）+ 组件封装规范（16 条）+ AI-Native 架构规范（12 条，涉及 AI 组件时）Hard Gate；
   - 通过 Phase 0 四道轻盈防线（TS/Volar + 样式 Lint、纯逻辑单测、浏览器交互与 A11y、Nuxt 4 `apps/docs` 真实水合零警告）。
5. **Step 5 — AI 资产与文档同步**：产出约 1KB 单组件微卡片、刷新 `llms.txt` 索引、补齐 `apps/docs`（Nuxt 4 + Nuxt Content）演练场示例（亮暗换肤 + 双轨对照 + AI 复制卡）。
