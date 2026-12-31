# Veylo UI 样式系统架构规范（`@veylo-ui/styles`）

> [!IMPORTANT]
> **文档定位**：本文档是 **Veylo UI**（`@veylo-ui/styles`）样式系统的最高架构契约，同时作为人类工程师与 AI Coding Agent 在样式开发、评审和自动化验收阶段的**执行铁律**。后续所有组件样式与主题实现必须严格遵守本文档约束。

## 文档元信息与规范约定

- **规范状态**：Phase 0 启动基线（v0.9-RFC Living Spec，允许在首批试金石组件碰撞中同步修订）
- **视觉基准与开源致敬**：坦荡承袭并致敬 HeroUI v3 现代克制美学体系（OKLCH 色彩模型、Surface / Overlay 分离层级、柔和阴影、细腻微动效及无专属前缀的语义 BEM 命名风格），代码坚持原生原创编写
- **行为底座对齐**：原生匹配 `@ui-sdk/core` 与 `@ui-sdk/vue` 的 Top Layer、`data-slot`、`data-*` 状态与 `data-starting-style` / `data-ending-style` 动效协议
- **浏览器兼容基线**：**严格以 Vue 3 与 `@ui-sdk` 官方兼容基线作为唯一上限与底线**（底座不兼容的老旧浏览器不纠结，自身新特性亦不越过底座兼容红线）
- **目标技术环境**：Tailwind CSS v4 生态、Nuxt SSR 首屏友好、响应式多输入设备
- **规范动词定义**：
  - **必须（MUST）**：强制执行的硬性规则，违反即判定验收不通过。
  - **禁止（MUST NOT）**：绝对红线，任何组件样式不得触碰。
  - **推荐（SHOULD）**：标准默认实践，偏离时必须在组件 RFC 中给出明确理由。

---

## 1. 设计总纲与核心原则

1. **拥有完整样式主权**：只吸收 HeroUI v3 经过验证的审美基准与设计方法论，不引入 `@heroui/styles` 作为运行时依赖，彻底消除与 React Aria 协议之间的适配胶水与上游破坏性变更风险。
2. **零 `@apply` 纯现代 CSS-first**：组件样式表内部统一使用标准现代原生 CSS，直接消费主题层暴露的 CSS 变量，彻底消灭 Tailwind 语法与原生 CSS 混搭造成的风格分裂与 AI 生成随机性。
3. **单点真相（Single Source of Truth）**：所有视觉表现规则 100% 收口于 CSS 样式文件；TypeScript 变体映射层仅负责把组件属性转换为纯净的语义类名集合，严禁分散书写视觉原子类。
4. **扁平权重与无痛覆写**：通过显式 CSS 级联层（`@layer`）与扁平选择器结构，确保业务方在模板中书写的 Tailwind v4 原子工具类永远天然覆盖组件库默认样式，杜绝 `!important`。
5. **交互模态一等公民**：响应式不只是屏幕宽度缩放，必须在样式底层同时区分“空间容器维度”与“输入指针能力维度（精准指针 vs 粗略触控）”。

---

## 2. 样式包拓扑与级联层架构

```mermaid
flowchart TD
    A["基础主题层 (themes/default)"] --> B["计算与映射层 (themes/shared)"]
    B --> C["基础重置层 (@layer base)"]
    B --> D["组件样式层 (@layer components)"]
    B --> E["微工具层 (@layer utilities)"]
    F["TS 变体映射层 (纯语义类名)"] -.->|"输出 BEM 类名"| D
    G["@ui-sdk/vue 原语"] -.->|"输出 data-slot 与 data-* 状态"| D
    C --> H["构建管线 (Lightning CSS 自动前缀与降级)"]
    D --> H
    E --> H
    H --> I["宿主应用 Tailwind v4 (用户原子类最高优先级)"]
```

### 2.1 目录职责划分

| 模块目录 | 职责定位 | 严格约束 |
| :--- | :--- | :--- |
| **主入口层** | 统一编排基础层、主题层、组件层与微工具层的导入顺序，并支持单组件按需导入 | **必须**显式声明全部 `@layer` 顺序，保证任意导入组合下层叠关系确定 |
| **基础主题层** | 声明明暗模式下最核心的基准色值（OKLCH）、基础圆角、基础间距与字体基准 | 只放基准源值，**禁止**混入复杂组件特例 |
| **计算与映射层** | 集中执行 `color-mix` 派生计算、生成多级表面与状态色、定义 Z-index 与动效标尺，并完成 Tailwind v4 `@theme` 变量映射 | 所有色彩派生与兼容兜底**必须**集中收口于此 |
| **基础重置层** | 全局盒模型约定、滚动条质感、默认文本选区色、无障碍焦点基线 | 保持极度克制，**禁止**污染宿主应用常规排版标签 |
| **组件样式层** | 一组件一文件，承载各组件的完整视觉规则、修饰符参数与状态反馈 | **禁止**使用 `@apply`，**必须**遵循六段式法典 |
| **微工具层** | 收口极少量跨组件复用的通用微模式（如统一聚焦环、屏幕阅读器视觉隐藏） | 严控数量，**禁止**演化为第二套原子 CSS 框架 |
| **TS 变体映射层** | 根据组件 Props 计算并返回对应根元素与各 Slot 的语义类名列表 | **禁止**在映射层出现任何颜色、间距、圆角等视觉原子类名 |

### 2.2 CSS 级联层（`@layer`）与 Top Layer 防误伤铁律

全库层叠优先级从低到高严格锁定为：**`ui-sdk` → `theme` → `base` → `components` → `utilities`**（最终由宿主应用的 Tailwind 原子类与无层用户样式覆盖）。
- **底座层严格垫底与 SSR 预水合职责**：
  - `@ui-sdk/core/layer.css` 声明了 `@layer ui-sdk`（承接 `@ui-sdk` 运行期动态注入的浮层/遮罩规则）以及 Nuxt SSR 水合前必需的结构兜底（隐藏 `hidden` 闭态面板且保留 `hidden="until-found"`、RTL `[data-mirror]` 图标镜像、隐藏 Checkbox/Radio/Switch/Select/Slider/OTP 内部辅助 `<input>`）；
  - `@veylo-ui/styles` 主入口首行**必须**声明 `@layer ui-sdk, theme, base, components, utilities;` 并包含 `@ui-sdk/core/layer.css`；同时单独导出 **`@veylo-ui/styles/layer.css`** 供 Tailwind v4 宿主置于 `@import "tailwindcss";` **之前**（避免 Tailwind 抢先声明 `theme/base/components/utilities` 把 `ui-sdk` 挤到最高优先级，同时保证 `@veylo-ui/styles` 仍在 `tailwindcss` 之后使 `@layer base` 重置覆盖 preflight），业务方无需直接安装 `@ui-sdk/core`；`@veylo-ui/nuxt` 自动将 `@veylo-ui/styles/layer.css` 置顶注入。
- **浏览器原生 `[popover]` 样式清理不对称注意**：`@ui-sdk` 的 `ui-sdk` 层仅清除 `Popover` / `Dialog` / `Drawer` / `Tooltip` / `HoverCard` 的浏览器原生 `[popover]` 边框、内边距与背景，**刻意保留**了 `Menu` / `Select` / `Combobox` / `DatePicker` 的默认样式；编写这 4 类组件样式时**必须**显式重设 `border`、`padding` 与 `background`。
- **必须**将所有组件样式声明在 `components` 层内。
- **禁止**在组件库任意 CSS 文件中使用 `!important`（极少数无障碍强制降级如动效关闭例外，且必须集中定义于全局基础层）。
- **覆写行为与禁用态免疫策略（沿用 HeroUI v3 实践）**：
  - 业务方直接用 Tailwind 工具类覆写布局或局部样式顺畅生效；若覆写背景色，引导优先覆写组件公开 CSS 变量（自动联动悬停态），或在使用工具类时自行配对 `hover:` 前缀；
  - 全库**禁用态必须采用透明度令牌（`--disabled-opacity`）+ 禁用指针**维度实现，严禁依赖重涂灰色背景色，从而确保即使用户覆写了自定义背景工具类，禁用态视觉依然 100% 生效。
- **Top Layer 原地渲染防误伤铁律**：`@ui-sdk/vue` 浮层原生基于浏览器 Top Layer 原地渲染在 DOM 树内（不默认 Teleport）。凡组件内部容器使用泛化子代结构选择器（如相邻间距、分割线、`& > *`），**必须**通过 `:not([popover])` 显式排除打开态的 Top Layer 浮层节点，防止产生多余间距或边框。
- **移动端 Sheet 视口变量与 CSP 兼容**：
  - `presentation="auto"` 在小屏触控设备切换为 Sheet 时，底座同样会在内容节点写入扣减软键盘高度后的 `--available-height`，组件样式统一使用 `max-height: var(--available-height)` 即可同时适配桌面 Popover 与移动 Sheet；
  - 若宿主启用了禁用 `unsafe-inline` 的严格 CSP（如 `nuxt-security`），`@ui-sdk` 支持通过 `<meta property="csp-nonce" nonce="...">` 注入 nonce，或无 `nonce` 属性时自动降级为 `adoptedStyleSheets`（文档与 Nuxt 指南需同步说明）。

---

## 3. 设计令牌与主题体系（Design Tokens）

### 3.1 三层令牌模型

| 令牌层级 | 作用域 | 核心职责 | 覆写面向人群 |
| :--- | :--- | :--- | :--- |
| **第一层：基准源令牌（Base Tokens）** | 全局与主题块 | 明暗模式基准色、基础圆角系数、基础字号与排版基准 | 品牌换肤、主题包作者 |
| **第二层：语义与计算令牌（Semantic & Computed Tokens）** | 全局与主题块 | 按设计意图抽象全部视觉含义，集中完成 `color-mix` 派生色计算 | 全站视觉定制、业务 Tailwind 消费 |
| **第三层：组件局部令牌（Component Tokens）** | 单个组件根节点 | 将具体组件的高度、内边距、背景、前景、圆角、图标尺寸参数化 | 单组件全局微调或单实例局部定制 |

### 3.2 核心语义色彩体系

- **配对命名铁律**：所有用作填充背景的语义色不带后缀，其上承载文字或图标的对比色**必须**采用成对的 `-foreground` 后缀，确保明暗模式下对比度成组联动。
- **双轨空间层级（Surface vs Overlay）**：
  - **背景画布（Background）**：页面最底层画布基准色。
  - **结构表面（Surface）**：用于非悬浮的结构容器（卡片、手风琴、输入域、侧边面板），在基准主题层按明暗模式显式定义三级阶梯（主表面 `--surface`、次级表面 `--surface-secondary`、三级表面 `--surface-tertiary`），并在计算层派生 `--surface-hover`。
  - **悬浮浮层（Overlay）**：专用于脱离文档流的悬浮元素（弹窗、抽屉、下拉菜单、气泡卡片、提示框），在暗黑模式下独立控制提亮与描边质感，不与普通 Surface 混用。
- **交互强调与状态语义（API 语义与色彩令牌解耦）**：
  - **中性默认色（`default`）**：无色相中性基础色（`--default` / `--default-foreground`），专指中性灰阶/表面色语义，**绝非“组件未传 `color` 时的默认占位符”**；同时承接常规信息提示视觉表现。
  - **主强调色（`accent`）**：全库品牌主交互色，自动派生悬停态、按压态与柔和底色（Soft）变体。
  - **三态业务语义色**：成功（`success`）、警告（`warning`）、危险（`danger`），每类均自动派生标准态、前景色、悬停/按压态、描边与柔和背景态。
  - **色彩令牌克制与 API 语义解耦铁律**：坚持 HeroUI v3 围绕语义意图构建、不堆砌视觉色板的哲学，**色彩令牌层不设 `--info` 色板**；但这**不影响**反馈类组件保留贴切的业务状态 API（例如 `toast.info()` 或 `Alert` 的信息提示态——它们承载信息图标与无障碍 `role="status"`，视觉令牌默认映射至中性 `--default`，不强制 API 状态词与色彩令牌 1:1 绑定）。
  - **辅助结构色**：次级文本（Muted）、常规边框（Border）、分割线（Separator）、键盘聚焦环（Focus）。

### 3.3 HeroUI v3 视觉基线精准对齐与 `color-mix`（`oklab`）铁律

- **Phase 0–1“视觉参数对齐、工程写法纠偏”双轨纪律（防反复纠结像素与色差）**：
  - **视觉参数层（零估算、直接核对）**：在核心逻辑架构收稳前，所有基础色值、明暗模式 `color-mix` 比例、尺寸高度、圆角阶梯（`--radius: 0.5rem` → `--radius-xs` ~ `--radius-4xl`）、阴影公式与动效时长/缓动曲线，**必须直接核对 HeroUI v3 源码精确对齐**，严禁凭记忆估算近似值，把研发精力集中于 Vue 架构与交互逻辑，品牌差异化打磨延至后期主题化阶段；
  - **CSS 工程写法层（主动纠偏、绝不照抄坏味道）**：坚决拒绝 HeroUI v3 源码中的工程漂移（如混用 `@apply`、将 `danger`/`danger-soft` 杂糅进 `variant`、组件内现场手写 `color-mix(in srgb, ...)`、硬编码物理方向与 React Aria 双写状态选择器），一律按本库零 `@apply` 纯现代 CSS、六段式顺序、正交 `Variant × Color`、逻辑属性与 `@ui-sdk` 状态协议独立重写。
- **第一层基准源令牌**统一采用感知亮度均匀的 **`oklch(...)`** 模型，保证不同色相在同一亮度档位下视觉重量一致；**所有无色相纯白/纯黑/纯灰（彩度 `0`）必须使用无色相关键字 `none`（如 `oklch(100% 0 none)`）**，严禁手写 `0` 色相导致插值偏红。
- **第二层 `color-mix` 计算**一律在笛卡尔感知空间 **`in oklab`** 中执行（**禁止**在极坐标 `in oklch` 中混色）：
  - **Hover 态按配对前景色混色**：每个语义色的 `--{color}-hover` 向**自身配对的 `--{color}-foreground`** 混合（`accent`/`danger`/`success`/`warning` 混 `10%`、`default` 混 `4%`）——由此浅字主色（`accent`/`danger`）悬停自然提亮、深字色（`success`/`warning`/`default`）悬停自然微深；按压态保持清爽悬停底色，按压反馈由缩放动效承载；
  - **柔和态（`-soft`）**：统一以 `color-mix(in oklab, var(--{color}) <weight>, transparent)` 派生（亮色 15%/20%，暗色 12%/16%，`danger` 15%/20%），并对柔和前景色按明暗模式独立压深/提亮保障可读性。
- **禁止**在单个组件样式文件内使用 `color-mix()`（由 Stylelint 硬门禁强制拦截；所有含透明度/混色的衍生色——包括 `outline` 悬停所需的 `--default-soft-hover`——一律收口在主题层定义标准令牌后由组件消费）。
- **主题源变量与 Tailwind `@theme inline` 严禁同名自循环**：在 CSS 中 `--foo: var(--foo)` 会在计算值阶段失效（IACVT），导致 `box-shadow` / `border-radius` 静默归零。`:root` 主题源令牌必须与 `@theme inline` 工具令牌保持命名区分（严格对齐 HeroUI v3：`:root` 声明 `--surface-shadow`、`--overlay-shadow`、`--radius`，`shared.css` 与 `tailwind.css` 的 `@theme inline` 将其映射为 `--shadow-surface: var(--surface-shadow)`、`--shadow-overlay: var(--overlay-shadow)`、`--radius-xs..4xl: calc(var(--radius) * ...)`）。

### 3.4 全局视觉标尺契约

1. **Z-index 五级阶梯**：禁止在组件内写任意魔法数字层级，全库统一消费 5 档语义层级令牌——**基础抬升（局部吸顶/徽标）→ 导航吸顶（页头/侧栏）→ 锚定浮层（Dropdown / Popover / Select）→ 模态遮罩（Modal / Drawer）→ 最高提示（Tooltip / 全局 Toast）**。
2. **动效分轨节奏（精准对齐 HeroUI v3）**：全库统一定义标准时长与缓动令牌——**快变色档（`--duration-fast: 100ms` + `--ease-out`：背景色、边框色、阴影即时响应）→ 阻尼回弹档（`--duration-spring: 250ms` + `--ease-smooth: ease`：按钮等控件按压缩放与柔和回弹）→ 微交互档（`--duration-micro: 150ms`）→ 浮层档（`--duration-overlay: 200ms`）→ 容器展开档（`--duration-panel: 280ms` + `--ease-out-fluid`）**，禁止组件各自杜撰贝塞尔曲线。
3. **明暗主题与局部作用域约定**：
   - 支持根节点类名/数据属性切换明暗主题，并支持系统配色方案自动跟随。
   - 依托 `@ui-sdk/vue` 原生 Top Layer 原地渲染特性，浮层在 DOM 树中保持原位，**天然 100% 继承祖先局部容器（无论是 `<ConfigProvider>` 还是裸 `.dark` / 局部 CSS 变量类）的全部主题变量**，无需脆弱的传送门主题同步黑魔法。

---

## 4. 编写范式与编译管线规范

### 4.1 零 `@apply` 铁律与变量消费

- 组件样式文件内部**禁止**使用 `@apply`。
- 组件样式**必须**优先引用主题层暴露的标准 CSS 变量（间距、圆角、字号、行高、阴影、语义色、动效曲线），仅在组件独有微调时允许使用相对单位或基于基础间距变量的数学计算。
- **CSS 逻辑属性铁律（零成本 RTL 支持）**：凡涉及水平方向的边距、内边距、边框、定位偏移与文本对齐，**必须**优先使用标准 CSS 逻辑属性（如 `inline-start` / `inline-end`、`margin-inline`、`padding-inline`、`inset-inline`），**禁止**硬编码物理方向 `left` / `right`（极少数与书写方向无关的纯物理几何定位除外），确保根节点切换 `dir="rtl"` 时全库自动镜像翻转。
- 业务使用侧依然全面支持 Tailwind v4 原子工具类，且可在项目 CSS 中直接读取本组件库暴露的所有语义主题变量。

### 4.2 构建管线与浏览器兼容保障

- 样式包构建管线**必须**内置 **Lightning CSS** 编译处理阶段。
- 浏览器内核前缀补全、现代 CSS 嵌套语法降级、媒体查询区间语法转换以及渐进增强兼容处理，**统一由构建管线自动完成**。
- 组件样式源码中**禁止**手写任何浏览器私有内核前缀（如 `-webkit-`、`-moz-`），以保持源码纯净与长期可维护性。

### 4.3 TS 变体映射层纯净性铁律与 `defineVariants` 编译期治理

- 变体映射层统一通过零运行时消耗的治理包装器 **`defineVariants`**（底层基于 `tailwind-variants/lite`，零 `tailwind-merge`）编写，唯一职责是将组件 Props 映射为稳定的语义类名列表。
- `defineVariants` 在编译期直接锁死设计系统词表防漂移：① 若声明 `size`，必须完整覆盖 `Size`（`sm | md | lg`）且拒绝多余键；② 若声明 `variant`，必须包含强制 `primary` 且仅允许受控 `Variant` 子集；③ 若声明 `color`，必须完整覆盖 `Color`（拒绝 `info` 等非法键）；④ 若声明 `orientation`，必须完整覆盖 `Orientation`（`horizontal | vertical`）且拒绝多余键；⑤ 类型层直接禁止填写 `defaultVariants.color`。
- **`*.variants.ts` 固定书写顺序与布尔变体防坑**：`base` → `variants`（内部键严格对齐 CSS 第 4 段顺序：**`size` → `variant` → `color` → `orientation` → 布尔布局修饰符**，如 `fullWidth`、`iconOnly`、`showSeparator`）→ `defaultVariants`（仅声明非 `color` 的默认值）。仅在 `true` 时输出类的布尔修饰符写 `true: '{component}--xxx'`（`tailwind-variants/lite` 原生接受 `boolean` 与 `undefined`，SFC 直接传 `props.xxx` 即可，无需手写 `|| undefined`）；若布尔修饰符**默认开启、仅在 `false` 时输出类**（如 `showSeparator` 默认 `true`，`false` 输出 `button-group--no-separator`），**必须**显式写出 `true: ''` 并在 `defaultVariants` 设为 `true`，防止 `tailwind-variants/lite` 将未传的 `undefined` 隐式转成 `'false'` 误触发修饰类。
- **禁止**在 TS 变体映射层书写任何具体视觉样式工具类，避免同一组件的样式真相割裂在 TS 与 CSS 两个文件中。

---

## 5. 命名约定与组件样式“六段式法典”

### 5.1 类名与变量命名规则

- **无专属前缀的 BEM 语义类名（坦荡对齐 HeroUI v3 风格）**：
  - 根块名直接对应组件规范名（不强加人工前缀），保持简洁直观与高可读性；
  - 子元素名采用双下划线连接，且**必须**与 `@ui-sdk` 输出的 `data-slot` 语义名称保持一一对应；
  - 修饰符采用双连字符连接，表达单一正交维度（尺寸、形态、外观变体、语义色）。
- **组件 CSS 变量命名空间**：
  - **公开可定制变量**：带组件专属前缀（如组件名加属性语义），在文件顶部显式声明，构成组件样式的公开定制契约。
  - **内部私有计算变量**：带组件专属前缀加下划线标识，仅供当前组件内部修饰符与子 Slot 联动参数化，不作为对外稳定契约承诺。

### 5.2 修饰符参数化原则与“Variant 自足 + Color 可选覆盖”铁律

- 组件根元素与子 Slot 的基础规则，**必须**将可变视觉维度（高度、水平内边距、字号、图标尺寸、背景、前景、边框、圆角）绑定到组件局部变量上。
- 各正交维度修饰符（尺寸、变体、语义色）的**主要职责是对对应维度的局部变量重新赋值**，而非反复重写同一组布局或颜色属性。
- **双层变量间接布线法则（公开 `--{c}-*` → 私有 `--_{c}-*`，Variant 与 Color 正交核心）**：
  1. **第 1 段分组声明**：在根块先声明**公开定制契约**（`--{c}-height`、`--{c}-padding-inline`、`--{c}-radius`、`--{c}-font-size`、`--{c}-gap`、`--{c}-icon-size`、`--{c}-bg`、`--{c}-bg-hover`、`--{c}-bg-active`、`--{c}-fg`、`--{c}-border`、`--{c}-shadow`），紧接声明**内部私有色板槽与行为参数**（`--_{c}-color*`、`--_{c}-color-soft*`、`--_{c}-color-border`、`--_{c}-outline-hover/active`、`--_{c}-ghost-hover/active`、`--_{c}-active-scale`、`--_{c}-touch-target`）；
  2. **第 4.3 段（Variant）负责“布线 + 默认私有色”**：每个 `.{component}--{variant}` 将公开 `--{c}-*` 映射到该变体对应的私有槽或 `transparent`（如 `outline` 固定 `--{c}-bg: transparent`、`--{c}-border: var(--_{c}-color-border)`），同时给该变体用到的私有槽赋默认值，做到“变体自足”；
  3. **第 4.4 段（Color）只改写私有槽，严禁直写公开 `--{c}-bg` / `--{c}-border`**：`.{component}--{color}` **只能**覆写 `--_{c}-*` 内部色板槽，绝不可直接改写公开 `--{c}-bg` 或 `--{c}-border`——借由第 4.4 段位于第 4.3 段之后的同权重级联，私有槽自动驱动 `primary`/`soft`/`outline`/`ghost` 等全部变体变色，既不破坏 `outline`/`ghost` 的透明底/边，也完整保留业务方通过内联 `style="--button-bg: ..."` 局部覆写的最高优先级。
- **Variant 自足与无默认 `color` 铁律**：
  1. **层级型变体（`primary` / `secondary` / `tertiary`）**表达贯穿整套 UI 的视觉权重阶梯，各组件按自身媒介特性合理诠释其视觉构成（例如按钮的 `primary` 为品牌强调实底反色字，而 `Alert` 的 `primary` 可为表面底 + 强调色标题 + 中性描述），**禁止**机械套用单一配色公式；**材质型变体（`soft` / `outline` / `ghost`）**表达跨组件一致的表面材质语言；
  2. 每个 `.{component}--{variant}` 规则**必须**自带该变体自身的默认视觉色彩变量赋值，做到“变体只做好自己，不依赖组件 JS 拼装默认 `color`”；
  3. 组件 Props 中的 `color` 未传时严格保持 `undefined`（TS `*.variants.ts` 统一使用 **`defineVariants`** 从类型层禁止设置 `defaultVariants.color`，不输出多余的 `.{component}--{color}` 类名）；仅当业务显式传入 `color` 时，才输出 `.{component}--{color}`。
- 通过正交参数化保持选择器权重极度扁平（原则上维持单一类权重），仅在极少数确实存在视觉耦合的交叉场景（如“小号且纯图标”）才允许编写复合修饰符规则。

### 5.3 组件样式文件“六段式强制顺序”

**每个组件样式文件从上到下必须严格遵循以下 6 个区块的排列顺序**，顺序即层叠优先级契约，禁止随意颠倒：

| 顺序 | 区块名称 | 必须包含的内容与内部强制排序规则 |
| :---: | :--- | :--- |
| **第 1 段** | **局部 Token 声明段** | 在组件根块分组声明：① 公开可覆写变量默认值 → ② 内部私有色板槽与交互参数（`--_{c}-*`） |
| **第 2 段** | **根容器基础结构段** | 根元素的定位与层叠隔离（可交互控件必须含 `position: relative` 以承接第 6 段触控热区伪元素，及 `isolation: isolate` 防层叠泄漏）、盒模型（**Surface 阴影容器铁律**：依赖 `--surface` + `--surface-shadow` 细描边环的块级反馈/内容容器如 `Alert`、`Card`、`Toast` **必须**声明 `border: 0`，严禁惯性写 `border: 1px solid transparent` 在背景填充与外层 `box-shadow` 之间夹出 1px 透明缝隙；仅 `.{c}--outline` 按需声明 `border: 1px solid var(--{c}-border)`）、布局、排版、默认视觉表现与**显式分轨 `transition`**（`transform` 走 `--duration-spring` + `--ease-smooth`，色彩/边框/阴影走 `--duration-fast` + `--ease-out`；**禁止** `transition: all`） |
| **第 3 段** | **子 Slot 基础结构段** | 按视觉结构从外到内、从上到下的顺序，定义各子 Slot（`.{c}__{slot}`，与 DOM `data-slot="{c}-{slot}"` 一一对应）的基础样式 |
| **第 4 段** | **维度修饰符段** | 严格按优先级递增排列：**4.1 尺寸（Size，移动优先基准高度与按压缩放）→ 4.2 形态/布局（Shape/Layout，如全宽、纯图标）→ 4.3 外观变体（Variant，负责公开变量布线与变体默认私有色）→ 4.4 语义色（Color/Intent，仅覆写私有色板槽）→ 4.5 交叉复合特例（Compound）** |
| **第 5 段** | **状态覆盖段** | 严格按交互优先级递增排列：**① 悬停态**（必须包裹在 `@media (hover: hover) and (pointer: fine)` 且用 `:hover:not([data-disabled], [data-loading], [data-pending])` 排除非交互态）→ **② 键盘聚焦可见态**（`:focus-visible`）→ **③ 按压激活态**（`:active:not([data-disabled], [data-loading], [data-pending])` 严格后置于悬停态；**禁止**在常态常驻 `will-change: transform` / `translateZ(0)` 浪费显存，也**禁止**在 `:hover`/`:active` 动态声明 `will-change: transform`——交互瞬间临时升/降 GPU 合成层会在高 DPI 缩放下触发亚像素到整像素对齐跳动，在 `ButtonGroup` 接缝与 `1px` 分割线上尤为刺眼；直接交由浏览器对 `transition: transform` 自动硬件合成）→ **④ 业务语义态**（选中、展开、高亮）→ **⑤ 校验错误态** → **⑥ 加载态（`[data-loading], [data-pending]`，`cursor: progress; transform: none;`）→ ⑦ 禁用态（`[data-disabled]`，`opacity: var(--disabled-opacity); cursor: not-allowed; transform: none;`，永远垫底压制全部前序交互态）** |
| **第 6 段** | **动效与自适应段** | 严格按 4 小节顺序排列：**① `@keyframes` 与浮层进出场动画**（严格绑定 `@ui-sdk` 原生 `data-starting-style` 与 `data-ending-style`，严禁错绑 `data-closed`）→ **② 移动优先桌面断点与容器查询**（如 `@media (width >= 48rem)` 紧凑高度覆写——**必须位于第 4 段尺寸修饰符之后**，借同权重后置覆盖移动端基准高度，严禁前置）→ **③ 粗略触控隐形热区**（`@media (pointer: coarse)` 下用 `::after` + `inset-block`/`inset-inline` 逻辑计算公式扩展至 `--_{c}-touch-target`）→ **④ 强制高对比度兜底**（`@media (forced-colors: active)` 使用系统关键字如 `ButtonBorder`） |

---

## 6. 多 Slot 复合组件协同与防污染规范

为了兼顾双轨 API 同源性与复杂嵌套场景（如卡片嵌套卡片、表单嵌套表单、手风琴嵌套手风琴）的绝对安全，多部件组件**必须**执行以下分层协同纪律：

| 传播的信息类型 | 传递机制 | 子 Slot 消费方式 | 解决的核心痛点 |
| :--- | :--- | :--- | :--- |
| **视觉与尺寸参数**（高度、间距、圆角、色彩、图标尺寸） | 根组件设置带专属命名空间的组件局部 CSS 变量 | 子 Slot 直接消费当前组件的局部 CSS 变量 | 避免每个子组件重复写一套尺寸/变体修饰符 |
| **结构与行为状态**（禁用、只读、校验失效、展开、方向、布局模式） | Vue 上下文（Provide / Inject）与 `@ui-sdk` 原语分发 | 子 Slot 在自身节点显式输出对应 `data-*` 属性并仅匹配自身属性 | 消除跨层级状态盲区，确保复合拆分模式下行为一致 |

### 防嵌套污染双防线

1. **命名空间隔离**：不同组件私有变量严格使用各自组件前缀，跨组件嵌套（如卡片内嵌按钮与输入框）绝对零变量冲突。
2. **同类嵌套截断**：任何支持嵌套的复合组件，其根块（第 1 段）**必须**显式重设全部本组件私有变量的默认值，从而天然截断外层同类组件的 CSS 继承链。
3. **严禁宽松后代选择器，容器协同走直系子代 + Level 4 位置选择器**：组件样式中**禁止**使用跨层级的宽松后代选择器去控制子 Slot 或子组件（例如 `.button-group .button` 在 `@ui-sdk` 原生 Top Layer 下会误伤打开态 `[popover]` 内的按钮）；子 Slot 样式只匹配自身类名与自身 `data-*` 属性。容器对直系原子子组件的拼接协同（如 `ButtonGroup` 控制子 `Button` 的圆角、自动 `::before` 分割线与 `outline` 去内边）**必须**遵守三条纪律：
   - 原子组件样式表（如 `button.css`）**严禁**反向提及容器类名，保持单向解耦；
   - 位置匹配一律使用直系子代 `>` + CSS Selectors Level 4 **`:nth-child(1 of .{child})` / `:nth-last-child(1 of .{child})`**（替代脆弱的 `:first-child` / `:last-child` / `:first-of-type`，同时免疫 Top Layer `[popover]` 兄弟节点与 `#render` 混排 `<button>`/`<a>` 标签），且单子节点须用 `:not(:nth-last-child(1 of .{child}))` 避免误剥边框；
   - 嵌套容器分组间距优先使用原生 **`:has(> .{container})`** 与 **`:not(:has(> .{container}))`** 自动区分“贴合组”与“嵌套外层分组容器”，零多余布局 Prop；
   - **扁平 CSS Grid 泛化子项列兜底零权重铁律**：采用无多余包装层的扁平 CSS Grid + `:has()` 布局时（如 `Alert`），所有针对泛化直系子代的默认列归位规则**必须**包裹在 **`:where(...)`** 中（如 `:where(.alert > :not([popover]))`、`:where(.alert:has(> [data-slot="alert-indicator"]) > :not([popover]))`，权重归零为 `0,0,0`），严禁以高权重泛化选择器踩踏专用子槽类名（`.alert__indicator` / `.alert__action` / `.alert__close` 等单类 `0,1,0` 规则）。

---

## 7. `@ui-sdk` 状态协议对齐规范

为彻底消除 React Aria 风格的双写冗余选择器，本库将所有状态划分为两类，来源**唯一且互斥**：

| 状态类别 | 典型状态示例 | 唯一合法的选择器来源 | 严格禁止事项 |
| :--- | :--- | :--- | :--- |
| **组件行为与业务状态** | 展开/关闭、选中、按压切换、列表高亮、弹出方向、水平/垂直方向、禁用、只读、校验无效 | **100% 唯一对齐 `@ui-sdk`（或防腐层统一输出）的 `data-*` 属性存在性选择器** | **禁止**模仿 React Aria 编写显式 `="true"` 判断或双写两套状态属性 |
| **浏览器物理交互态** | 鼠标悬停、物理按压、键盘聚焦可见 | **使用现代原生伪类**（悬停态必须配合设备悬停能力媒体查询；键盘聚焦使用原生聚焦可见伪类） | **禁止**在悬停态裸写无设备能力隔离的伪类，防止移动端粘滞悬停 |

---

## 8. 双轴自适应与无障碍交互规范

### 8.1 空间适配轴（Container-First + Viewport Macro）

- **组件内部响应式优先使用容器查询**：卡片排版、表单标签与输入区排布、工具栏折叠、AI 对话卡片布局等，优先根据组件自身所在容器宽度自适应，确保组件放入侧边栏、分屏或窄幅 AI 抽屉时依然优雅。
- **宏观弹层形态跟随视口断点**：锚定浮层与居中弹窗在窄屏环境下预留向底部抽屉平滑切换的样式支持（具体形态切换逻辑在组件封装规范中结合组件结构定义）。

### 8.2 输入模态适配轴（精准指针 vs 粗略触控）

- **悬停能力严格隔离**：全库所有悬停态视觉反馈（底色变化、阴影抬升、次级图标显隐），**必须**包裹在“主输入设备支持悬停”的媒体条件内。
- **无悬停降级纪律**：任何核心操作入口**禁止**设计为“仅悬停可见”；在无悬停设备上必须默认可见或提供显式触发入口。
- **粗略触控隐形热区补偿**：在粗略触控设备上，小尺寸交互控件（小号按钮、复选框、开关、关闭图标、标签删除键）**推荐**保持视觉外形精致克制，同时通过组件私有热区变量与透明扩展伪元素将实际可点击热区自动扩大至舒适触控目标（不低于 44px 基准）。
- **触控按压反馈强化**：在触控设备上，可点击控件**必须**具备清晰的瞬时按压视觉反馈（微缩或背景瞬时变化），弥补触控操作缺失悬停预反馈的交互落差。

### 8.3 系统无障碍偏好全局联动

- **减少动态效果**：在全局主题动效层统一响应系统“减少动态效果”偏好，自动将过渡与位移关键帧时长归零或降级为温和透明度切换，无需逐个组件重复编写。
- **键盘聚焦可见**：所有可交互控件**必须**提供高对比度、统一的键盘聚焦环（复用全局聚焦环令牌与微工具类），且鼠标点击不触发焦点框闪烁。
- **高对比度兜底**：依靠语义边框与清晰轮廓确保在系统强制高对比度模式下，无背景色块边界的幽灵/柔和变体依然可辨识。

---

## 9. AI Agent 开发与验收自检清单（Hard Gate）

> [!CAUTION]
> **AI Agent 执行指令**：每次新增或修改任意组件样式文件后，**必须**逐条核对以下 13 项验收门禁；任意一项为“否”，不得视为完成，必须立即修正。

1. **[零 `@apply` 校验]** 组件样式文件中是否完全不存在 `@apply` 指令？
2. **[级联层校验]** 组件样式是否完整包裹在 `@layer components` 中，且无非法 `!important`？
3. **[六段式与内部顺序校验]** 文件结构是否严格遵循六段式顺序（局部 Token 公开→私有；根基础显式分轨 `transition` 禁 `all`；子 Slot；维度修饰符 Size→Shape→Variant→Color→Compound；状态 Hover→Focus→Active→语义→校验→Loading→Disabled；第 6 段 Keyframes→桌面断点/容器查询后置→触控热区→高对比度）？
4. **[TS 映射层纯净与顺序校验]** 对应的 `*.variants.ts` 是否由 `defineVariants` 编写、仅输出语义类名（无视觉原子类、无 `defaultVariants.color`），且 `variants` 键按 `size → variant → color → 布尔修饰符` 排列？
5. **[主题计算收口校验]** 组件样式中是否不存在现场硬编码的 `color-mix` 比例、魔法色值或魔法 Z-index 数字？
6. **[浏览器前缀纯净校验]** 源码中是否不存在手写的私有内核前缀？
7. **[双层变量间接布线校验]** Variant 是否负责将公开 `--{c}-*` 布线到私有 `--_{c}-*` 并赋默认私有色，而 Color 修饰符**仅**覆写私有 `--_{c}-*` 槽位（不直写公开 `--{c}-bg`/`--{c}-border`）且选择器权重扁平？
8. **[防嵌套污染校验]** 复合组件根节点是否重设了自身私有变量默认值，且全文不存在跨层级的宽松后代选择器？
9. **[状态与动效协议校验]** 行为状态是否唯一对齐 `@ui-sdk` 的 `data-*` 协议（无 React Aria 双写冗余）？`:active` 是否排在 `:hover` 之后且既无常态也无 `:hover`/`:active` 动态 `will-change: transform`（防合成层升/降抖动与显存浪费）？加载/禁用态是否均复位 `transform: none`，且禁用态使用 `--disabled-opacity` 免疫背景覆盖？浮层进出场动画是否唯一绑定 `data-starting-style` / `data-ending-style`（严禁错绑 `data-closed`）？
10. **[悬停、Top Layer 与零权重兜底校验]** 所有悬停态样式是否均包裹在 `@media (hover: hover) and (pointer: fine)` 且排除非交互态（`:not([data-disabled], [data-loading], [data-pending])`），无核心操作仅悬停可见？父容器泛化子代选择器是否已用 `:not([popover])` 排除 Top Layer 浮层，且在扁平 CSS Grid 布局中包裹于 `:where(...)` 防止踩踏专用子槽类名？
11. **[触控与无障碍校验]** 小尺寸交互控件是否在粗略触控设备上有热区补偿与按压反馈？键盘聚焦环与减少动态效果降级是否完整生效？
12. **[明暗、层级与实渲染校验]** 控件在亮色与暗黑模式下是否均使用成对语义色（背景 + `-foreground`），且结构容器使用 `surface`、悬浮容器使用 `overlay`？`tailwind.css` `@theme inline` 是否零自循环引用？依赖 `--surface-shadow` 的块级容器基础样式是否为 `border: 0`（仅 `outline` 加实边框），且演练场预览容器底板是否使用 `bg-background`（避免 `bg-surface` 叠在 `bg-surface` 抹平阴影层次）？
13. **[逻辑属性与 RTL 校验]** 组件水平方向的间距、边框、定位与对齐是否全面使用 CSS 逻辑属性（无硬编码物理 `left` / `right`），在 `dir="rtl"` 下布局与图标方向是否正常镜像？
