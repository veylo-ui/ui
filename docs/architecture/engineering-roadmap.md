# Veylo UI 工程拓扑、演进路线与开源治理规范

> [!IMPORTANT]
> **文档定位**：本文档将样式系统、组件封装与 AI-Native 架构铁律转化为 **Veylo UI** 面向**长期开源演进、欢迎社区多贡献者与各类 AI Coding Agent 共同协作**的可执行施工蓝图，锁定 Monorepo 包拓扑、组件分层边界、敏捷迭代节奏、质量门禁与开源治理规范。本规范与 [styles-architecture.md](./styles-architecture.md)、[component-architecture.md](./component-architecture.md) 及 [ai-native-architecture.md](./ai-native-architecture.md) 共同构成 Veylo UI 完整架构总纲。

## 文档元信息与核心约束

- **规范状态**：Phase 0 启动基线（v0.9-RFC Living Spec，欢迎在首批试金石组件真实代码碰撞中持续融合修订）
- **官方仓库与作用域**：GitHub `https://github.com/veylo-ui/ui` · npm Scope `@veylo-ui`
- **项目愿景与协作模式**：非营利长期开源 UI 组件库——初期由核心作者深度协同 AI Coding Agent 启动打样，架构与治理从第一天起即面向开放社区多贡献者共建设计
- **兼容基线与上游纪律**：严格以 Vue 3 与 `@ui-sdk` 官方兼容基线为唯一上限与底线；v1.0 核心组件对齐 `@ui-sdk/vue` 原生能力 + 必要纯视觉基础件，拒绝过早引入重叠第三方交互库
- **交付模式**：坚持公开小步迭代发版（`v0.1` 架构试金石 Alpha → `v0.2–v0.9` 按组件家族渐进 Beta/RC → `v1.0` 完整公开稳定版）

---

## 1. 极简 Monorepo 包拓扑与单向依赖铁律

坚持清晰克制的包边界，既让初期核心作者 + AI 高效流转，又能在未来轻松承载十余名开源贡献者并行开发而不陷入跨包版本矩阵泥潭。整个仓库严格收敛为 **5 个可发布核心包 + 内部验证区 + Skill 资产区**，保持绝对单向依赖、零循环依赖：

```mermaid
flowchart TD
    S["@veylo-ui/styles (纯 CSS 主题令牌 + 组件样式 + Lightning CSS)"]
    P["@veylo-ui/primitives (基于 @ui-sdk/core 的自研框架无关原语)"]
    V["@veylo-ui/vue (核心 Vue 3.5+ 基础组件 + 命令式引擎 + llms.txt)"]
    A["@veylo-ui/flux (独立流式 AI 交互扩展包 + AI 微卡片)"]
    N["@veylo-ui/nuxt (官方极薄 Nuxt Module)"]

    S --> V
    P --> V
    S --> A
    P --> A
    V --> A
    V --> N
    S --> N
    A -.->|"可选自动探测集成"| N

    subgraph Internal["内部私有模块、自举官网与分发区 (不公开发布 npm)"]
        SH["internal/shared (private: true 纯无状态工具，严禁含跨包 Symbol)"]
        D["apps/docs (Nuxt 4 + Nuxt Content 自举官网、交互演练场与真实 SSR 验证场)"]
        SK["skills/ (可一键安装的官方 Agent Skill 资产)"]
    end
```

### 1.1 各包职责与“公开 5 包 vs 内部模块化”边界表

> **拆包黄金铁律**：代码整洁靠目录与内部私有模块，拆分公开 npm 包只看有没有独立的外部消费场景或必须隔离的运行时依赖。本库**绝不**对外另拆公开的 `core`、`composables`、`icons`、`types`、`shared` 包；其内部职责按清晰目录收敛在 `@veylo-ui/vue` 子路径与 `internal/shared` 私有模块中。

| 包 / 目录 | 核心职责 | 严格边界约束 |
| :--- | :--- | :--- |
| **`@veylo-ui/styles`** | 样式系统全部资产：双层主题变量、计算层、基础层、组件 CSS、微工具层、Lightning CSS 预处理产物 | **零 JS 运行时依赖**、零 Vue 耦合，支持全量或单组件按需导入 |
| **`@veylo-ui/primitives`** | 基于 `@ui-sdk/core` 的 `definePrimitive` 自研框架无关状态机（如 `Conversation` 智能粘底、`Reasoning` 自动展合及缺失原语） | **纯 TypeScript、零 Vue 依赖**，沉淀可长期复用的底层原语资产 |
| **`@veylo-ui/vue`** | 核心基础组件、L0 基础设施（`ConfigProvider`、`composeProps`、受控代理、Codec、无壳微交互、内置函数式图标、三层模板优先命令式引擎）、以及包内随发的 `llms.txt` 与基础微卡片 | 内部清晰拆分 `components/`、`composables/`、`icons/`、`types/`、`utils/` 目录并暴露对应子路径；**零重型 Markdown/流式依赖**；纯 ES Module + 精准 `sideEffects` 声明；**唯一持有跨包共享的运行时 `Symbol` 注入键** |
| **`@veylo-ui/flux`** | 支柱二流式 AI 交互套件（v1.0 MVP 四件套及后续智能体协作组件）、协议中立数据契约、可选薄适配层、以及 AI 组件微卡片 | 显式声明对 `@veylo-ui/vue` 的同源依赖（直接消费其导出的公共类型与运行时上下文 `Symbol`），Markdown 与代码高亮保持可插拔 |
| **`@veylo-ui/nuxt`** | 官方一等 Nuxt Module：组件按需自动导入、可选 `prefix` 防冲突、样式入口注入与首屏防主题闪烁辅助 | 保持极薄零重度运行时，自动兼容仅装 `@veylo-ui/vue` 或同时装 `@veylo-ui/flux` 两种场景 |
| **`internal/shared`** | 仓内私有（`private: true`）纯无状态辅助函数与构建脚本 | **绝不公开发布 npm**；**严禁存放任何跨包运行时 `Symbol` 注入键**（防止内联打包出双份 `Symbol` 实例导致 Vue `provide/inject` 跨包断链！） |
| **`apps/docs`** | 基于 **Nuxt 4 + Nuxt Content（MDC）** 100% 自举搭建的官方门户、文档站、实时演练场与**真实 Nuxt SSR 水合验证场**（兼并原独立沙盒，减少双份维护） | 官网营销动效（如 `motion-v`）仅限 `apps/docs` 内部消费，**严禁**泄露至任意发布包；每个新增组件合并前**必须**在此通过零水合警告校验 |
| **`skills/`** | 官方 Agent Skill 技能包（SOP 规程、反模式禁区、样式与封装决策流） | 随版本同步更新，支持社区与个人项目一键安装 |

### 1.2 发版节奏与 `@ui-sdk` 上游演进止血纪律

- **固定步进统一发版**：所有发布包在 v0.x 及 v1.0 阶段采用**同步版本号（Synchronized Versioning）**配合自动化变更日志工具（如 Changesets）统一发版，保持生态依赖清晰一致。
- **`@ui-sdk` 版本锁定与定期升级窗口**：
  1. 常规组件开发期内**必须锁定 `@ui-sdk/core` 与 `@ui-sdk/vue` 版本**，严禁在开发新组件中途随手升级上游导致排查维度爆炸；
  2. 每完成一个里程碑的一定组件规模后，设立**独立的上游版本升级自查窗口**，集中验证适配并更新依赖；
  3. 遇到上游 Bug 仅允许在防腐层打**带过期标记与上游 Issue 链接的临时补丁**，上游修复后立刻清理，严禁演变为永久分叉；
  4. 进入 `v1.0+` 正式稳定期后，严格按上游变更对本库公开契约的实际破坏程度决定自身 SemVer 版本步进。

---

## 2. 组件全景五层地图（严格单向依赖，对齐 `@ui-sdk/vue`）

全库组件按抽象依赖划分为 **5 个严格单向层级**（严禁下层组件反向依赖上层组件），v1.0 范围精准对齐 `@ui-sdk/vue` 原生能力 + 必要纯视觉原子件：

| 层级 | 层级名称 | 包含组件与核心模块清单 | 架构约束要点 |
| :---: | :--- | :--- | :--- |
| **L0** | **基础设施与无壳原语层** | `ConfigProvider`、`composeProps`、受控/非受控代理（含 `form.reset`）、Value Codec、无壳微交互（`useRipple`）、纯函数式 SVG 图标、Dev 防呆诊断 | 全库共同底座，必须具备极高纯逻辑单测覆盖率；动画存在性直接对接 `@ui-sdk` 原生 Presence |
| **L1** | **原子与纯视觉基础层** | `Button`、`IconButton`、`Badge`、`Avatar`、`Separator`、`Skeleton`、`Spinner`、`Card`、`Alert`、`Kbd` | 视觉基准严守 HeroUI v3 质感；附属微控件（如 `Alert` 关闭键）走同源无壳原语 |
| **L2** | **表单与数据录入层** | `Field`（Label / Description / Error）、`Input`、`Textarea`、`NumberInput`、`Checkbox`（含 Group）、`RadioGroup`、`Switch`、`Slider`、`Toggle`（含 Group）、`Select`（单选/多选 + Codec） | 外壳式控件统一执行透明属性分流；`v-model` 仅绑原始键值；`Field` 零污染双赢机制 |
| **L3** | **浮层、导航与命令式层** | `Dialog`（含 `AlertDialog` 及命令式 `useDialog` / `useConfirm`）、`Drawer`（含命令式 `useDrawer`）、`Popover`、`Tooltip`、`Menu`（含 `ContextMenu`）、`Tabs`、`Accordion`、`Toast`（三层渐进式 `useToast` + 纯 TS 句柄） | 优先对接 `@ui-sdk/vue` 原生 Top Layer 与 `data-starting-style`/`data-ending-style` 动效（不提前引入 `vaul-vue`/`vue-sonner`） |
| **L4** | **AI 流式扩展层（`@veylo-ui/flux`）** | **v1.0 MVP 四件套**：`Conversation`、`Message`、`Reasoning`、`PromptInput`；<br>**v1.1 扩展**：`ToolCall`、审批卡片（联动命令式引擎）、`Sources`；<br>**v2.0 远期**：Generative UI 安全容器 | 独立分包、协议中立、重依赖可插拔、底层原语沉淀至 `@veylo-ui/primitives` |

### 第三方重型引擎延迟引入红线

- 凡 `@ui-sdk/vue` 已原生覆盖的交互域（如浮层、抽屉、Toast、下拉、菜单、标签、树形等），v1.0 **必须**优先基于 `@ui-sdk/vue` 构建，**禁止**提前引入同类第三方重型交互库造成上游演进冲突。
- 仅在 v1.x 真正落地 `@ui-sdk` 明确缺席的专业能力（例如万级数据虚拟滚动接入 `@tanstack/vue-virtual`、复杂多日历日期范围选择等）时，再严格按组件封装规范的防腐层铁律封装引入（对外完全隐藏第三方库名）。

---

## 3. 敏捷迭代发版路线图（小步快跑、每步可验）

开发全周期坚持**公开迭代发版**，每个阶段设定清晰的**出口门禁（Exit Gate）**，达标即发版本验收，不把风险攒到最后：

| 迭代阶段 | 目标版本 | 交付范围 | 硬性出口门禁（Exit Gate） |
| :--- | :---: | :--- | :--- |
| **Phase 0：架构试金石与代码碰撞期** | **`v0.1.x` (Alpha)** | Monorepo 骨架 + `@veylo-ui/styles` 双层主题 + 全部 L0 基础设施 + **5 个试金石组件**：`Button`、`Field` + `Input`、`Select`/`SelectRoot`、`Dialog`/`DialogRoot`、`Toast`（三层渐进命令式）+ `apps/docs`（Nuxt 4 极简文档与 SSR 验证骨架）+ `llms.txt` / Skill 雏形 | 100% 跑通：零 `@apply` 构建、双轨分名复用、Codec、`form.reset`、`#render` + `composeProps`、原生 Top Layer 与 `data-starting-style`/`data-ending-style`、三层 Toast 内外入口、Nuxt 4 SSR 零水合警告、首轮 AI 盲测，**并完成首批代码与既有实践的深度碰撞融合** |
| **Phase 1：基础家族分批迭代** | **`v0.2.x` – `v0.4.x` (Beta)** | 按家族高频发版：<br>• `v0.2`：补齐 L1 全部原子件与 L2 表单录入家族；<br>• `v0.3`：补齐 L3 全部浮层与导航家族（`Popover`、`Tooltip`、`Menu`、`Tabs`、`Accordion`、`Drawer`）；<br>• `v0.4`：交付 `@veylo-ui/nuxt` 正式模块，并启动 `apps/docs` HeroUI v2 级门面落地页雕琢 | 每个组件同步交付 1KB AI 微卡片 + 单测 + `apps/docs` Nuxt SSR 冒烟校验 + 明暗双主题与 RTL 镜像校验；每阶段末执行一次 `@ui-sdk` 升级窗口自查 |
| **Phase 2：AI 亮剑与 RC 冻结** | **`v0.5.x` – `v0.9.x` (Beta → RC)** | 交付独立包 `@veylo-ui/flux` MVP 四件套（`Conversation`、`Message`、`Reasoning`、`PromptInput`）及协议适配示例；官网上线 `@veylo-ui/flux` 浮光流式演练场与实时 OKLCH 换肤台；冻结全部公开 API 契约进入 RC | 完成 **5 道空上下文 AI 考题盲测**、无障碍键盘与中文 IME 审计、产物体积与 Tree-shaking 审计；**`v0.8+` 稳定节点按需接入固定 Docker 环境的视觉截图回归锁定基线** |
| **Phase 3：正式发布与进阶** | **`v1.0.0` → `v1.x`** | **`v1.0.0` 正式稳定版发布**（对齐 `@ui-sdk/vue` 完整核心 + AI 四件套 + Nuxt 模块 + 官方 Skill）；<br>**`v1.1+`**：视真实反馈演进 `ToolCall` / 审批流、`Tree`、`ComboBox` + 虚拟滚动、日期选择及跟进 `@ui-sdk` Agent Bridge | 严格遵守语义化版本（SemVer），任何破坏性变更必须提供废弃预警期与迁移指引 |

---

## 4. 分阶段自动化质量防线（轻盈启动、稳定期加固）

为了在高速迭代期保持极高正反馈、杜绝因重型测试误报耗干研发热情，质量防线按阶段清晰分层：

### Phase 0 – Phase 2（`v0.1` – `v0.7`）轻盈必建四道生命线（零误报、高收益）
1. **第一道：静态规范与契约门禁（秒级反馈）**
   - 严格 TypeScript 与 Vue Volar 类型校验；
   - 样式规范静态检查（自动拦截 `@apply`、物理方向 `left`/`right`、非法 `!important`、手写浏览器内核前缀）；
   - 构建期契约一致性校验（确保导出组件、Props 枚举与 `llms.txt` 索引及微卡片同步无漂移）。
2. **第二道：纯领域逻辑极速单测（毫秒级）**
   - 借助组件封装规范的“零类型摩擦拆分”，直接对外部纯 `.ts` 模块（受控代理、Value Codec、`composeProps`、`Conversation` 粘底状态机、`Reasoning` 展合状态机）运行无 DOM 极速单测。
3. **第三道：真实浏览器交互与无障碍自动化校验**
   - 在真实浏览器测试环境中验证键盘导航（Tab / 方向键 / Escape / Enter）、焦点陷阱与关闭归还、中文输入法 IME `isComposing` 拦截、触控热区行为，以及自动化 WAI-ARIA 规则扫描。
4. **第四道：Nuxt SSR 真实水合冒烟 + 5 道 AI 黑盒盲测（一票否决）**
   - 每个组件在 `apps/docs`（真实 Nuxt 4 应用）中运行服务端渲染 + 客户端接管检查，出现任意 Hydration Mismatch 警告即判定不通过；
   - 里程碑发版前执行 AI-Native 架构规范确立的 **5 道空上下文 AI 考题盲测**，验证 AI 一次写对率。

### `v0.8+` 稳定期（RC 节点）按需加装重型防线
5. **第五道：像素级视觉截图回归（Visual Regression）**
   - 刻意推迟至 `v0.8+` UI 定型与项目进入稳定期后再按需开启；开启时**必须**使用固定版本的 Docker Linux 渲染容器统一生成与比对基准图，彻底规避 Windows/macOS/Linux 跨系统字体渲染 1px 误报问题。

---

## 5. 长期开源治理、文档演练场与“活文档”修订机制

### 5.1 开源协议与坦荡致敬边界
- **许可证**：采用企业与社区最友好的 **MIT License**。
- **公开致谢（Credits / Acknowledgments）**：在仓库首页 README 与设计体系文档中坦荡公开致敬 **HeroUI v3**（设计美学与令牌体系灵感来源）及 **Vercel UI SDK**（底层无头行为底座）。
- **原创实现红线**：全库样式与组件代码坚持按本项目架构铁律独立原创编写，不直接复制粘贴上游受版权归属的源码文件，也不借用其品牌商标。

### 5.2 多人开源共建防腐化准入机制
- **先轻量 RFC、后提代码**：所有社区新增组件或公开 API 变更，贡献者需先提交 1 页纸的 **轻量 RFC Issue**（明确定位、Props/Events/Slots、双轨分名、接入 `@ui-sdk` 档位），达成共识后再开发，减少返工并守住词表纯洁度。
- **统一总纲对齐**：通过仓库根目录的 `AGENTS.md` 与 `CONTRIBUTING.md`，确保不同贡献者及其使用的任意 AI Coding Agent 均按同一套规范与 Hard Gate 自动对齐。

### 5.3 公共契约 vs 内部私有的 SemVer 演进红线
- **神圣公开契约（`v1.0.0+` 严格受 SemVer 保护）**：公开导出的组件名、`Props` / `Events` / `Slots` / `Expose` 类型、公开主题与组件 CSS 变量、稳定 `data-slot` 及 `llms.txt` 公开范式；任何废弃必须经历**开发期废弃警告 + 至少一个次版本过渡期**。
- **内部私有资产（明示随时可重构，不构成破坏性变更）**：内部 `use*Model.ts` 逻辑模块、内部私有计算 CSS 变量、内部 Context 结构及对 `@ui-sdk` 的底层接入档位。

### 5.4 官方门户与 HeroUI v2 级交互演练场（`apps/docs`）
- **核心技术栈锁定**：**Nuxt 4 + Nuxt Content（MDC 组件化 Markdown）+ Tailwind CSS v4 + 100% 自举 `@veylo-ui/vue` / `@veylo-ui/flux` / `@veylo-ui/nuxt` + `motion-v`**（放弃会束缚落地页上限的 VitePress，也绝不采用强绑竞品 Nuxt UI 的 Docus）。
- **营销动效边界红线**：`motion-v` 与背景浮光渐变网格仅用于 `apps/docs` 官网落地页展示，**严禁**引入任何发版的组件库 npm 包，并严格遵守系统“减少动态效果”偏好。
- **五大核心吸引力配方**：
  1. **100% 吃自己狗粮**：顶栏、内置命令面板搜索、弹窗、标签页、复制 Toast 全由自家 `@veylo-ui/vue` 搭建，官网本身即最硬核的 Nuxt 4 SSR 实战样板；
  2. **Hero 首屏活组件矩阵 + 暗夜浮光质感**：首屏呈现真实可交互组件墙与极克制暗夜弥散光晕/1px 高光边，呼应黑白主标与 `@veylo-ui/flux` 浮光视觉的双形态品牌体系；
  3. **`@veylo-ui/flux` 零后端可玩 AI 流式演练场**：首页直接提供前端模拟流式吐字的交互体验台，5 秒亲测智能粘底、思考自动展合与微光光标；
  4. **实时 OKLCH 换肤与紧凑度控制台**：首页与文档页支持一键切换主色、圆角、亮/暗与 LTR/RTL，直观展现纯 CSS 变量换肤魅力；
  5. **双轨对照 + AI 资产直达**：每页标配“便捷模式 vs `Root` 复合模式”切换与“一键复制 1KB AI 微卡片”，并由 Nitro 托管在线 `llms.txt` 与未来可选的官网 AI 文档问答助手 / MCP 端点。
- **两阶段防烂尾节奏**：Phase 0–`v0.3` 仅建极简 Nuxt 4 文档与 SSR 验证骨架，绝不在首批组件完成前沉迷精雕落地页；待 `v0.4+` 核心组件齐备后再集中打造 HeroUI v2 级震撼门面。

### 5.5 “活架构（Living Architecture）”碰撞修订条款
- 本套 `v0.9-RFC` 架构规范是 Phase 0 启动前的**高质量基准假设，而非僵化教条**。
- 在开发首批试金石组件（如第一份 Hello World 级核心组件）并与既有工程实践进行真实代码深度碰撞时，**鼓励并欢迎产生架构摩擦**——任何经过真实代码检验、证明更优的融合实践，**必须**同步回写修订对应架构规范与 Hard Gate 门禁，确保架构文档与真实代码永远保持 100% 同步演进。

---

## 6. AI 协同开发标准 5 步闭环

每开发一个新组件，严格按以下闭环推进：
1. **轻量 RFC 对齐**：明确该组件所属层级、便捷主名与 `Root` 复合根边界、接入 `@ui-sdk` 档位、Props/Events/Slots/Expose 契约与反模式清单；
2. **样式与类型契约先行**：先按样式系统规范落位组件 CSS（六段式法典）与 `*.types.ts`、`*.variants.ts`；
3. **无摩擦逻辑与极薄视图实现**：按组件封装规范落位内部纯 `.ts` 逻辑模块与极薄 `.vue` 视图；
4. **阶段自动化防线 + 三份 Hard Gate 逐条打勾**：逐项核验样式系统规范（13 条）、组件封装规范（16 条）及 AI-Native 架构规范（12 条，涉及 AI 组件时）硬门禁，全部通过才允许合入；
5. **AI 资产同步闭环**：更新单组件微卡片、刷新 `llms.txt` 索引并在 `apps/docs`（真实 Nuxt 4 环境）完成水合与盲测验证。
