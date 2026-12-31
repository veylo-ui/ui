# Veylo UI 组件封装与 API 架构规范（`@veylo-ui/vue`）

> [!IMPORTANT]
> **文档定位**：本文档是 **Veylo UI**（`@veylo-ui/vue`）在 Vue 3.5+ 组件封装、状态管理、API 契约、TypeScript 类型工程与 Nuxt SSR 领域的最高架构铁律，同时作为人类工程师与 AI Coding Agent 进行组件设计、实现、代码评审与自动化验收的强制标准。本规范与 [styles-architecture.md](./styles-architecture.md) 共同构成组件库核心工程基线。

## 文档元信息与规范约定

- **规范状态**：Phase 0 启动基线（v0.9-RFC Living Spec，允许在首批试金石组件碰撞中同步修订）
- **目标技术栈**：Vue 3.5+、TypeScript（严格模式）、Nuxt 4+ SSR 一等支持、`@ui-sdk/core` 与 `@ui-sdk/vue`
- **兼容基线铁律**：严格以 Vue 3 与 `@ui-sdk` 官方兼容基线作为唯一上限与底线
- **规范动词定义**：
  - **必须（MUST）**：强制执行的硬性规则，违反即判定验收不通过。
  - **禁止（MUST NOT）**：绝对红线，任何组件实现不得触碰。
  - **推荐（SHOULD）**：标准默认实践，偏离时必须在组件 RFC 中给出明确理由。

---

## 1. 整体三层架构与 `@ui-sdk` 防腐接入策略

```mermaid
flowchart TD
    subgraph L3["第 3 层：极薄 Vue 视图与框架边界层 (*.vue)"]
        V1["泛型 defineProps / defineEmits / defineSlots"]
        V2["双轨模板编排 / #render 透传 / defineExpose"]
    end

    subgraph L2["第 2 层：组件库增值逻辑与防腐层 (内部纯 *.ts)"]
        M1["单一真相源受控代理 + 原生 form.reset 联动"]
        M2["双向 Value Codec 数据适配器"]
        M3["computed 两级惰性变体类名配方 (*.variants.ts)"]
        M4["属性分流 / useSlot / composeProps / @ui-sdk 原生 Presence 对接"]
        M5["ConfigProvider / Intl 本地化 / Dev 防呆诊断"]
    end

    subgraph L1["第 1 层：底层无头交互与无障碍原语层"]
        P1["@ui-sdk/core + @ui-sdk/vue 原语"]
        P2["自研无头原语 (definePrimitive / useRipple)"]
        P3["第三方专业引擎 (彻底隐藏上游身份)"]
    end

    L3 -->|"Getter + 纯 TS 回调 + 可选 attrs / 元素 Ref"| L2
    L2 -->|"扁平返回：*Bindings / is* 状态 Ref / 动作函数"| L3
    L2 -->|"三档接入：优先扁平直连 / 务实兜底 / 自研同源"| L1
```

### 1.1 严格防腐层边界（Anti-Corruption Layer）

- 对外**必须**仅暴露本组件库自有 API 契约、类型与语义词表。
- **禁止**将 `@ui-sdk` 的专有内部类型、内部属性结构直接裸露为对外公共契约，确保上游演进风险完全隔离在内部。
- 引入优秀第三方专业引擎（如手势抽屉 `vaul-vue`、虚拟滚动 `@tanstack/vue-virtual`、消息队列引擎等）补齐底座能力时，**必须**彻底隐藏上游身份并使用自有统一语义命名（如 `virtual` / `virtualOptions`），**禁止**对外暴露带第三方库名的配置属性（如 `vaulProps`、`tanstackVirtualProps`）。
- 列表型组件（Select、ComboBox、Listbox 等）**必须**在容器层统一普通列表与虚拟滚动的插槽、键盘导航和选中事件契约，业务方开启虚拟滚动时外部用法保持无缝一致。

- **开源协议红线（Apache-2.0 vs MIT）**：`@ui-sdk/core` / `@ui-sdk/vue` 为 Apache-2.0 协议，Veylo UI 为 MIT 协议。编写底层工具前**推荐先查阅 `@ui-sdk/vue` 源码吸取优秀设计模式与边界处理**（如 `WeakMap` 稳定 `ref` 合并、Fragment 节点探测、Part 级细粒度追踪），但**禁止**直接复制粘贴上游未导出源码，一律按 Veylo UI 严格 TS 契约独立原创 MIT 实现。

### 1.2 `@ui-sdk` 三档原语接入梯度（`usePrimitive` / `usePart` / `createParts`）

| 接入档位 | 适用组件范围 | 架构执行方式 | 核心目的 |
| :--- | :--- | :--- | :--- |
| **第一档 A：模板丰富的核心组件（`usePrimitive` + SFC）** | 内部具备多条件插槽或自定义增强交互的高频组件（如 `Button`、`Input`、`Field`、便捷一体版 `Modal` / `Select`） | 经 `usePrimitive` 接入原语，内部通过 `@internal useSlot(handle, slot, () => ({ attrs, slotProps, extend }))` 桥接 `handle.slot`（`extend.ref`/`class`/`style`/`on*` 前置合流给基座处理，后置跳过 `undefined` 覆写标量状态并完成三方空格 ARIA 去重拼接，同时兜住 Vue 3.5 空 `useAttrs()` 0→N 追踪），SFC `<template>` 通过 `:class="classes.root"` 声明式绑类并配合 `@internal Polymorphic`（`:bindings`）零重复承接 `#render` | 保持声明式纯 Vue 模板开发体验，彻底解耦无头行为与 CSS 类，消灭双份子节点维护与多余 `composeProps` |
| **第一档 B：薄复合子部件与高频列表项（优先 `usePart`）** | 无复杂内部模板的复合子部件与高频列表项（如 `DialogTrigger`、`DialogOverlay`、`DialogTitle`、`SelectItem`、`SelectValue`、`TabsList`、`TabsTrigger`、`TabsPanel`、`AccordionHeader`） | 优先评估直接基于 `@ui-sdk/vue` 的 **`usePart`**（`defineComponent` 返回 render 函数，`element` 支持 `tag` / `children` / `hidden` / `extend`）封装，配合自有 Context 注入类名与状态 | 免费获得 Part 级细粒度 `trackedState`（防 200 项列表全量重绘）、`present()` 退场保活、`hidden()` 表单伴生节点与 `vnodeHooks`/`attachRef` 强力 `#render` |
| **第二档：务实兜底封装** | `@ui-sdk/vue` 暂未稳定公开底层原语或内部封装了极复杂浮层细节的超复杂组件 | 轻封装 `@ui-sdk/vue` 成品组件，严格经由防腐层转发契约 | 不与上游演进稳定性对抗 |
| **第三档：同源原语自研** | 底座缺失的企业级复合控件，以及全套 AI 流式交互组件（详见 AI-Native 架构规范） | 严格使用 `@ui-sdk/core` 的 `definePrimitive` 编写框架无关交互状态机，配合 `@ui-sdk/vue` 的 `createParts` / `usePrimitive` / `usePart` 接入 | 保证自研组件与官方底座 100% 共享状态协议、`#render` 机制与 CSS 架构，并天然保留跨框架复用资产 |

> [!NOTE]
> **关于 `providePartAttributes` 的定位**：`@ui-sdk/vue` 的 `providePartAttributes` 在 `0.1.0-beta.26` 中仍标记为 `@experimental`。对于对外公开的复合组件家族（`*Root` + `*Part`），为守住防腐隔离边界（不裸露 `@ui-sdk` 原始事件名/孤立报错文案、支持 Veylo 专属 `#start`/`#end` 与开发期诊断）并保持与非 `@ui-sdk` 组件（如 `Card`、`@veylo-ui/flux`）一致，**仍坚持以自有 `@stable` Context + 薄封装为主干**；`providePartAttributes` 仅作为内部纯自产自销装配体的可选参考，待上游晋升 `@stable` 后再重新评估。
> **关于 Vue 3.6 Vapor 模式**：`@ui-sdk/vue` 当前为 VDOM 组件，在 Vapor 应用中需注册 `vaporInteropPlugin`，且内部原语组件不得使用 `<script setup vapor>`。

### 1.3 横向组件复用纪律：同源兄弟原语 vs 完整成品复用

- **附属微控件（禁止硬塞重型成品组件）**：Dialog/Drawer/Alert/Toast 关闭叉号、Input/Select 清空按钮、Tag 删除键、密码可见切换键等样式归属宿主组件且不需要独立变体/`loading`/`ButtonGroupContext` 的微控件，**必须**采用“同源兄弟原语”模式——直接组合 `@ui-sdk` `Part` 原语 + 独立无壳微交互行为（如 `useRipple` / `usePressFeedback`）+ 宿主自身语义 Slot 样式，确保 Vue DevTools 零套娃、手感同源且彼此零耦合。
- **独立业务操作件（直接复用完整成品）**：用户天然期望拥有完整变体、语义色与 `loading` 态的子操作件（如 `ConfirmDialog` 底部的确认/取消按钮），**必须**直接复用完整成品 `<Button>`，禁止重复手写按钮样式。
- **原语纯净红线**：**禁止**把包含完整视觉变体与业务上下文的成品组件反塞进 `definePrimitive`；`definePrimitive` 与无壳行为层仅承载纯无头交互基因。

---

## 2. 受控/非受控状态与双向数据适配（Value Codec）

### 2.1 单一状态真相源铁律（Single Source of Truth）

**禁止**包装层与底层 `@ui-sdk/vue` 同时运行两套非受控状态机并依赖 `watch` 互相追尾同步。按包装层是否需要干预状态分为两档：

1. **薄透传档（包装层不读写该状态）**：包装层不建立本地状态机，仅做契约名称映射与事件转发，由 `@ui-sdk` 担任唯一状态真相源。
2. **强接管档（包装层需读取或主动修改状态）**：包装层统一调用库内受控/非受控代理原语，成为对外唯一状态裁判；**向下传给 `@ui-sdk` 时必须强制以纯受控模式传入**，使底层退化为纯受控执行器。

### 2.2 Vue 受控模式两大隐藏防线

- **布尔属性未定义守卫**：受控与非受控的判定**必须**严格基于属性是否显式传入（不为 `undefined`），严禁基于真假值判断。凡可双向绑定的布尔型 Props，**必须**显式保留 `undefined` 作为未传入态，严防 Vue 默认将其编译为 `false` 导致非受控组件被误判锁定。
- **原生表单重置联动（`form.reset()`）**：`@ui-sdk/vue` 的表单原语（`Input`、`Checkbox`、`Select` 等）已原生内置 `<form>` 隐藏提交与 `form.reset()` 联动（触发 `details.reason === "reset"` 并按 `default-*` 复位），薄透传档直接复用底座能力即可；仅当包装层强接管非受控代理时，才需自行监听所属最近祖先 `<form>` 的原生 `reset` 事件恢复 `defaultValue`。
- **单向数据流尊重**：受控模式下外部业务拒绝变更绑定值时，内部**禁止**擅自抢先篡改状态再回滚，必须严格等待外部受控值回流驱动视图更新。

### 2.3 原始键值绑定决断与双向 Value Codec 层

- **原始键值绑定铁律**：所有录入与选择类组件的核心 `v-model` **必须**仅支持原始键值（`string | number` 及其数组），**禁止**将直接绑定复杂业务对象作为默认公开契约（以此捍卫原生 HTML 表单语义、彻底消除对象引用相等性泥潭、保障 SSR 序列化与 AI 低幻觉）。
- **完整对象业务补偿**：选择类组件在选中语义事件（如 `@select` / `@change`）以及自定义选项/已选值插槽作用域中，**必须**将匹配到的完整原始选项对象作为附带载荷同步提供给业务方。
- **独立无状态双向 Codec 层**：凡存在业务友好形态与底层高效结构之间的鸿沟，**必须**抽象为独立无状态编解码适配器（严禁在组件模板或分散 `watch` 里零散转换），系统覆盖以下场景：
  1. 外部数组与底层集合（`Array ↔ Set`）双向同步；
  2. 大数据量全选哨兵结构（如 `SelectAll` / 反向排除集合优化内存）；
  3. 单选标量与多选数组的同构契约及统一空值语义（配合泛型在编译期精准推导）；
  4. 异步远程搜索场景下的**已选项展示快照缓存**（防止翻页或切换关键词后已选项丢失标签退化为原始 ID）；
  5. 自定义交互控件对接原生表单提交的隐藏值序列化；
  6. 日期时间、范围二元元组与数值精度格式化的统一编解码模型。

---

## 3. 双轨 API 哲学与全库统一词表

### 3.1 命名、导出与 Nuxt 防冲突规范

- **纯 Vue 扁平大驼峰导出**：全库组件采用纯粹的 Vue 扁平具名导出（如 `Select`、`SelectTrigger`、`SelectContent`、`SelectItem`），**禁止**引入 React 风格的命名空间点语法（如 `Select.Root`）。
- **默认无前缀 + Nuxt 可选 `prefix`**：源码导出与普通 Vite 具名导入保持 100% 无前缀清爽体验；品牌名仅出现在包名（`@veylo-ui/*`）、文档与运行期控制台诊断来源标识（`[Veylo UI]`）中，**禁止**为对外导出的公共类型、常量及内部 `Symbol` 描述附加品牌前缀（命名严格聚焦领域语义，如 `Size`、`Variant`、`Color`、`Orientation`、`ConfigContext`、`Symbol('ButtonGroupContext')`、`StreamMessage`）；专属 Nuxt Module 提供可选 `prefix` 配置项（默认空字符串），供混用多套 UI 库的存量项目一键防冲突。
- **模板大驼峰铁律**：在文档与 AI Skill 中明确要求，无前缀模式下模板**必须**使用大驼峰（PascalCase）书写组件标签，防止与原生小写 HTML 标签（`<button>`、`<select>`、`<input>`、`<form>`、`<dialog>`）冲突；组件命名**禁止**占用 Nuxt 框架内置保留名（如 `ClientOnly`、`NuxtLink`、`Teleport` 等）。

### 3.2 双轨 API 清晰分名（便捷主名 + `Root` 复合根）与同包双入口

复合子组件拆分粒度参考 `shadcn/ui` 成熟范式。鉴于便捷装配模式与复合组装模式在职责分层与 TypeScript 类型契约上本质不同（混入同一顶层组件会导致默认插槽歧义与 Props 类型污染），针对中高复杂度双轨组件（如 `Modal`、`Dialog`、`Drawer`、`Select`、`Popover`、`Card`、`Tabs`、`Accordion`）执行**双轨清晰分名 + 逻辑 100% 共享**原则：

1. **命名与导出形态（同包双入口，不拆独立 npm 包）**：
   - **便捷一体版占用主名**（如 `Modal`、`Select`、`Card`）：面向 80% 开箱即用场景，暴露聚焦的快捷属性与高频具名插槽（具名插槽 100% 优先于对应快捷属性）；
   - **复合组装根统一加 `Root` 后缀**（如 `ModalRoot`、`SelectRoot`、`CardRoot`，搭配 `ModalTrigger`、`ModalContent`、`ModalHeader`、`ModalBody`、`ModalFooter`）：面向 20% 深度结构定制场景，拥有 100% 纯净独立的根部契约类型，绝不混入无效快捷 Props；
   - **同包双入口导出**：`@veylo-ui/vue` 总入口同时导出两轨组件（与 Nuxt 自动导入 100% 无冲突），同时提供组件族与功能子路径（如 `@veylo-ui/vue/modal`、`@veylo-ui/vue/composables`、`@veylo-ui/vue/types`）支持极致精细静态按需导入。
2. **平级双根、互不嵌套与零双份维护铁律**：
   - **平级双根（严禁 `<Xxx>` 内部嵌套 `<XxxRoot>`）**：便捷主名（如 `Alert`、`Modal`、`Select`）与复合根（如 `AlertRoot`、`ModalRoot`、`SelectRoot`）**必须**是平级兄弟根组件——严禁在 `<Xxx>` 模板里直接包一层 `<XxxRoot>` 造成 DevTools 套娃及双向绑定/事件/`defineExpose` 层层中转；
   - **共享领域逻辑 + 100% 复用子部件**：双根共享同一份底层变体配方、Context 下发与内部领域模型（如 `useModalModel` / `useSelectModel`），直接各自渲染根元素，便捷版在自身根内直接装配全部复合子部件（如 `AlertIndicator` / `AlertTitle` / `AlertDescription` / `AlertAction` / `AlertClose`），且多槽 `slotClasses` 仅暴露在便捷版上并作为原生 `:class` 透传给子部件，实现零双份 CSS、零双份逻辑与零嵌套套娃。

### 3.3 Props、Context 与 Events 黄金切分法则

- **Props 与 Context 归属**：
  - **顶层归根经 Context 下发**：尺寸、外观变体、语义色、排列方向、整体禁用/只读、主受控值、表单关联状态。
  - **允许子 Slot 独立接收**：仅作用于该子项的局部属性（如单项禁用、单项危险语义、内容区局部滚动策略）。
  - **冲突裁决与 `withDefaults` 视觉缺省/三态布尔守卫**：约束型状态（如 `disabled`）实行**逻辑或叠加**（根禁用则子必禁用，根未禁用子可单独禁用，未传时维持 `undefined` 以保护原生 `<fieldset disabled>`）；外观属性（如 `size`、`variant`、`color`、`fullWidth`）实行**就近覆盖**（子显式声明 > 父级 Context > 全局 `ConfigProvider` > 组件默认值）。因此所有组件遵守两条 `withDefaults` 铁律：① **可被组容器或全局 `ConfigProvider` 继承的非布尔视觉维度 Props（`size`、`variant`、`color`）一律从 `withDefaults` 省略**（Vue 默认即为 `undefined`，既不抢先赋 `'md'`/`'primary'` 截断未来 `SwitchGroup`/`ConfigProvider` 继承，也不冗余手写 `size: undefined`；视觉默认值统一收口在就近裁决链或 `*.variants.ts` 的 `defaultVariants`）；② **三态布尔 Props**（如受控 `modelValue`、`defaultValue`、`disabled`、`readonly`、`required`、`focusableWhenDisabled`、`fullWidth`、受控 `open`）**必须在 `withDefaults` 中显式声明 `xxx: undefined`**，防止 Vue 3 对 `type: Boolean` 执行缺省强转 `false` 从而锁死非受控模式或截断 Context/`<fieldset disabled>` 继承。
- **Events 归属**：
  - **内部消化（禁止暴露）**：子项挂载注册/注销、触发器请求切换展开态、遮罩点击关闭请求、键盘高亮指针移动等组件内部器官协同信号，全部在 Context 内部闭环。
  - **公开事件（严格收敛为三类）**：① 双向绑定协议事件（`update:*`）；② 语义业务意图事件（选中、确认、清空、搜索、触底加载）；③ 浮层/折叠动效生命周期事件（进场完成、离场完成）。

### 3.4 全库统一低幻觉词表

| 维度 | 全库唯一合法词表 | 绝对禁止项 |
| :--- | :--- | :--- |
| **布尔状态与显隐 Props** | 行为态：`disabled`、`readonly`、`loading`、`required`、`open`、`invalid`；能力开关：`*-able`（`closable`、`clearable`、`searchable`）；纯视觉显隐开关：肯定式 **`show*`**（`showSeparator`、`showIndicator`、`showArrow`、`showValue`、`showControls`） | **禁止**在公开 Props 与公开 `XxxSlotState` 中使用 `is*` 前缀（仅私有 `use*.ts` 派生布尔 `ComputedRef` 使用 `is*`）；**禁止**使用否定式布尔 Props（如 `hideIndicator`、`noSeparator`）或省略 `show*` 前缀的裸视觉名词（如 `separator`）导致同库记忆分裂 |
| **双向绑定与非受控初值** | 主值 `v-model` ↔ `defaultValue`；辅助状态 `v-model:*` ↔ `default*`（如 `v-model:open` ↔ `defaultOpen`） | **禁止**同一状态在受控与非受控下出现不对称命名 |
| **尺寸档位与适用边界** | 严格收敛为 **`sm` / `md` / `lg`**（必要时可扩展整体紧凑态 `compact`）。**适用判据**：① 行内交互/表单控件（需同轴锁步对齐高度：`Button`、`ButtonGroup`、`Input`、`Select`、`Checkbox`、`Radio`、`Switch`、`Tabs`、`Pagination`）与行内微装饰（`Badge`、`Tag`、`Avatar`、`Spinner`、`Kbd`）**应当提供 `size`**；② 流式块级反馈与内容容器（高度由内容自然撑开、存在 14px 正文可读性下限、避免与内部 `#action` 按钮产生伪上下文继承预期：`Alert`、`Toast`、`Card`、`Accordion`、`EmptyState`）**默认不提供 `size`**（单行紧凑靠省略标题自然实现，局部留白走公开 CSS 变量或外部工具类）；③ 视口宽度约束型浮层（`Modal`、`Dialog`、`Drawer`）按容器宽度策略独立设计，不与行高 `size` 混同 | **禁止**肆意膨胀过多内置尺寸档位；**禁止**为流式块级反馈容器强凑无人使用的 `lg` 死变体；精细间距调整交由组件局部 CSS 变量 |
| **外观变体（受控词表全集与适用边界）** | `primary` / `secondary` / `tertiary`（视觉层级三件套）+ `soft` / `outline` / `ghost`（表面材质扩展）。**适用判据**：仅当组件具备 **≥ 2 种**有设计意义的视觉变体时才声明 `variant`（且必含 `primary`）；若组件仅存在单一默认视觉形态（如 `Switch`、`Checkbox`、`Radio`、`Slider`、`Separator`、`Progress`），**强制省略 `variant` Prop** | **禁止**跨组件同义异名（如 `type="primary"`）；**禁止**为单一外观组件声明单值 `variant?: 'primary'` 制造伪自由度与冗余类名；新增全局变体词（如 `fade`/`shadow`）前必须先更新架构规范与公共 `VARIANTS` |
| **语义色与 `default` 定界** | `default`（中性基础色，对应 `--default`，**不是**未传 `color` 时的默认占位符）/ `accent`（品牌主强调色）/ `success` / `warning` / `danger` | **禁止**设 `--info` 色彩令牌（但反馈 API 如 `toast.info()` 可保留，视觉映射至 `--default`）；**禁止**在组件中强设默认 `color` Prop（未传时保持 `undefined`，由 `.{component}--{variant}` 自身决定默认色彩） |
| **方向轴** | 严格收敛为 **`horizontal` / `vertical`**（规范枚举 `ORIENTATIONS` / `Orientation`，已纳入 `defineVariants` 编译期治理） | **禁止**混用 `row`/`column` 或 `x`/`y` |
| **逻辑方位与语义插槽** | ① 无独立语义子部件的行内前后置装饰槽（如 `Button`、`Input`）：统一 **`#start` / `#end`**（对齐 `inline-start` / `inline-end` 与 RTL）；② 双轨便捷版对应复合子部件的语义槽（如 `Alert`、`Modal`）：**1:1 对齐子部件语义名与 `slotClasses` 键名**（`#indicator` / `#title` / `#action` / `#close`），主正文槽统一收口至 **`#default`**（直接覆写对应正文快捷 Prop，避免与 `#description`/`#body` 重复） | **禁止**使用物理方向 `#left` / `#right` 或混用 `#prefix`/`#suffix`/`#leading`/`#trailing`；**禁止**在双轨便捷版用泛方位名（如 `#end`）割裂已有语义子部件（如 `AlertAction`）与 `slotClasses.action` 的一一映射 |
| **多槽自定义样式类** | 多槽便捷组件统一通过强类型 **`slotClasses`**（模板中写作 `:slot-classes="{ root: '...', body: '...', footer: '...' }"`）按槽位追加外部类；单槽组件（如 `Button`）**不暴露** `slotClasses`，直接走原生 `class` | **禁止**使用异库命名（`ui`、`classNames`、`classes`、`pt`、`slotClass`）；**禁止**以自定义指令（如 `v-slot-class`）命令式操作内部槽位 DOM（会破坏 Nuxt SSR 水合、被 Vue `patchClass` 覆盖且丢失逐组件 Volar 槽位补全） |

#### 外观变体分层实施纪律与 Variant/Color 解耦约定
1. **三档实施梯度**：凡支持 `variant` 维度的组件，**必须（MUST）**实现 `primary`（不可跳过）；**推荐（SHOULD）**尽量完整提供 `primary` / `secondary` / `tertiary` 三件套以覆盖克制且够用的视觉层级；`soft` / `outline` / `ghost` 为**按需扩展（OPTIONAL）**，各组件在 TS 中通过 `Extract<Variant, ...>` 收窄自身实际支持的子集（不强迫每个组件凑齐全部 6 档）。
2. **Variant 自足、Color 显式覆盖**：`primary`/`secondary`/`tertiary` 表达贯穿全库的视觉权重层级，各组件按自身定位诠释外观（不要求不同组件死板套用同一色彩公式）；每个 `.{component}--{variant}` 在 CSS 中写入自身默认色彩，组件 `color` Prop 默认保持 `undefined`，仅在业务显式传入 `color` 时追加 `.{component}--{color}` 覆盖色板变量。

#### 动作触发异步加载范式（显式 `wait()` 上下文，不滞留按钮 `error` 态）
- Vue 事件是单向触发器模式，模板监听器返回值不会被组件消费；全库**禁止**模仿 React 把 `onClick` 声明为普通 Prop 去劫持异步返回值。
- 凡动作触发类组件（如 `Button`、对话框确认按钮）需要支持自动加载态，**必须**采用显式事件上下文回调模式：`@click="(event, { wait }) => wait(promise)"`——仅包裹在 `wait(...)` 中的异步任务驱动加载态，普通 fire-and-forget `async` 回调不误触发加载态，且 `wait()` 返回原 Promise 供调用方自行 `try / catch`。
- 动作触发组件本身**不滞留 `error` 状态**（避免业务已经 `try/catch` 弹完 Toast 后按钮仍残留错误态且无处清除），错误反馈统一交由调用方结合 `Toast` / `Alert` / `Field` 承接。

### 3.5 `Field` 零代码污染表单协同契约

- 非原生表单校验与错误状态管理**必须**收口于 `Field` 层，校验引擎交由外部第三方校验库（兼容 Standard Schema 生态如 Zod/Valibot 及 VeeValidate 等），**禁止**把非原生表单事件塞进 `Input`、`Select` 等录入控件内部。
- 自家基于 `@ui-sdk/vue` 封装的表单与录入控件（`Switch`、`Checkbox`、`Radio`、`Input`、`Textarea`、`Select`），统一在 **SFC 层**调用 `@ui-sdk/vue/field` 公开导出的 **`useFieldControl()`** 完成底座原生连线，包装层本身**禁止**额外发明第二套私有 `FieldContext` 污染控件：
  - `field.name()` 按就近覆盖合并（`props.name ?? field?.name()`），`field.disabled()` 按逻辑或叠加（`props.disabled || field?.disabled() ? true : props.disabled`）；
  - `field.props(controlBindings)` **必须作用在用户实际聚焦与屏幕阅读器朗读的主交互节点**（如 `Switch` 的 `<button role="switch">` `rootBindings`、`Input` 的内层 `<input>`，**绝非** `aria-hidden="true"` 的隐藏表单代理 `<input>` 或外层装饰壳 `<div>`），自动协商 `id`、拼接 `aria-describedby`、注入 `aria-invalid`/`data-invalid` 并保留原 `data-slot`。
- **`Field` 服务端错误复位契约**：当外部传入服务端校验错误时设置 `invalid: true`，用户重新编辑后**必须**将 `invalid` 复位为 `undefined`（而非 `false`）以将约束校验权交还给浏览器原生约束（`required` / `type="email"`）。
- `Field` **必须**对外公开作用域插槽（暴露 `controlProps`），使任何第三方组件或业务自研输入控件均可通过显式 `v-bind` 实现 100% 零代码污染接入。

---

## 4. 多态渲染（`#render`）、多层嵌套攻破与属性分流

### 4.1 唯一多态协议：`#render` 作用域插槽与适用边界

- 全库**禁止**实现或暴露 `as` 属性与 Radix/Reka 风格的 `asChild`（不自造脆弱的 `Primitive`/`Slot` VNode 克隆黑魔法）。
- **多态适用边界（按需克制，拒绝盲目全员套壳）**：
  - **提供 `#render`**：所有接入 `@ui-sdk` 原语的交互/触发器组件，以及确有原地替换根标签刚需的组件（例如 `<Button>` 需原地换为 `<NuxtLink>` / `<a>` / `<label>` 以规避非法交互元素嵌套）；
  - **默认不提供 `#render`**：纯布局/上下文包裹容器（如 `ButtonGroup`、`CardHeader`/`CardBody` 等无交互原语的静态结构容器），直接保持原生单根标签与 Vue 默认 `inheritAttrs` 透传（语义地标通过外包 `<nav>` 或直接透传 `role="toolbar"` 实现），避免引入无消费方的多态包装与属性合并层。
- 全库唯一多态渲染与自定义元素替换契约，是继承并增强 `@ui-sdk/vue` 的 **`#render` 作用域插槽**（显式暴露已合流本库 BEM 类名、状态属性、事件与内置 `ref` 的 `props`，以及 `state` 与 `children`），由使用者通过原生 `v-bind` 透明绑定到 `<a>`、`NuxtLink` 或任意单根组件。
- **库内零重复实现载体（`@internal Polymorphic`）**：采用 SFC `<template>` 的多态组件内部统一通过私有 `Polymorphic` 渲染载体消除默认标签与 `#render` 的双份模板/手写 `h()` 冗余——行为属性包通过具名 `:bindings` 传入（严禁直接 `<Polymorphic v-bind="rootBindings">`，避免 Vue 拦截 `ref` 导致 `#render` 丢失 `ref`、避免 `tag`/`state`/`render` 碰撞及每次渲染 `mergeProps` 开销），样式类通过常规 `:class` 经 Vue 原生数组语法 `[hostClass, userClass]` 合流；95% 未传 `#render` 的热路径走纯 `FunctionalComponent` 零实例直出单根标签（已实测完整保留 Vue 3.5 静态提升、内部 Block-Tree PatchFlag、`v-show` 与 `<Transition>`），仅在 5% 传入 `#render` 时惰性挂载极薄有状态宿主锁定 `children` 函数引用，防止状态变更时 `<component :is="children" />` 卸载重建 DOM。

### 4.2 攻破 `#render` 多层嵌套的三层递进策略与 `composeProps`

1. **日常 2 层嵌套（如 Tooltip 包 Button）**：通过便捷模式内置透明包装直接消除手动 `#render` 样板。
2. **80% 的 3 层触发器嵌套（如 Tooltip + Dialog/Drawer）**：引导通过模板优先命令式引擎（`useDialog` / `useDrawer`）或受控状态将内层 Trigger 从模板移除，直接降维为单层包裹。
3. **极端双无头触发器叠加场景（<5%）**：刻意保留透明可控的标准 2 层显式嵌套（不强搬 React `useInteractions` 破坏 Vue 模板哲学），并通过全库公开的增强合并原语 **`composeProps`** 彻底兜底合并可靠性。
- **`composeProps` 强制能力契约**：在 Vue 原生 `mergeProps`（已合并 `class`、`style` 与队列化 `on*` 事件）基础上，**必须**补齐两大关键能力：
  - **多 `ref` 扇出合并（`WeakMap` 稳定引用缓存）**：对函数 `ref` 与 `Ref` 对象均通过双层 `WeakMap` 缓存合并后的稳定函数引用，确保多层原语与业务方同时获得同一个真实 DOM 节点引用，且状态重算时不触发 Vue 3 `oldRef(null)` → `newRef(el)` 的无谓拆装；
  - **空格分隔型 ARIA 属性去重拼接**：对 `aria-describedby`、`aria-labelledby`、`aria-controls` 执行去重空格拼接，严禁后层覆写前层；
  - **事件执行序**：业务方事件处理器先执行，尊重 `event.preventDefault()` 拦截原语内部默认行为。
- 内部组件接入 `@ui-sdk` 原语槽位时统一经 `@internal useSlot` 桥接（无需重复手写 `composeProps`）；外部多触发器 `#render` 叠加合流（如 Tooltip + Dialog Trigger）强制通过公开 `composeProps` 兜底。

### 4.3 `inheritAttrs` 三分法与外壳式组件透明属性分流铁律

全库组件按 DOM 形态与原语接入方式严格分为三类，遵循唯一透明规则：
- **纯展示/布局零原语组件**（如无 `#render` 的静态结构与上下文容器 `ButtonGroup`、`Card` 等）：不调用 `useSlot` / `usePart`，直接保持 Vue 默认根透传（享受原生 `fallthroughAttrs` 合并与静态提升）。
- **接入 `useSlot` / `usePart` 的单根多态或交互组件**（如 `Button`、`Toggle`、`Switch`）：**必须**显式关闭默认根继承（`inheritAttrs: false`），将原生 `useAttrs()` 统一交由 `useSlot` / `usePart` 合并，防止 Vue 在根节点二次自动合并 `attrs` 造成事件双触发或属性重复。
- **外壳包裹型录入控件**（如带装饰容器的 `Input`、`Textarea`、`Checkbox`）：
  1. **必须**关闭默认根继承（`inheritAttrs: false`）；
  2. **`class` 与 `style` 严格留在视觉外壳根节点；其余全部原生 HTML 属性、ARIA 属性与原生事件精准路由到内部核心原生交互元素**；
  3. 高频核心语义属性（如 `placeholder`、`disabled`、`readonly`、`required`、`name`、`type`、`autocomplete`）显式声明于 Props 并附注释，同时组件公开 Props 类型**必须**显式继承对应原生交互元素的 HTML 属性类型，保证零盲猜的完整 TS 提示；
  4. 极少数需给外壳附加非样式属性的场景，由复合子组件模式自然承接。

---

## 5. 副作用周期、存在性控制与模板优先命令式引擎

### 5.1 响应式 DOM 副作用铁律（VueUse 范式）

- 凡依附于具体 DOM 元素的副作用（事件监听、`ResizeObserver`、滚动锁定、焦点控制、浮层定位、原生 `form.reset` 监听），**禁止**使用一次性 `onMounted`，**必须**采用“侦听元素引用（后置刷新时机）+ 清理回调自动回收”模型，天然免疫 Nuxt SSR、`v-if` 延迟渲染、Teleport 与动态节点替换。
- DOM 节点生命周期侦听**必须**与高频配置参数更新解耦，严防参数变化触发观察者反复销毁重建。
- 与具体 DOM 无关的纯浏览器环境全局订阅，统一收口于带客户端环境守卫的挂载原语内。

### 5.2 浮层渲染与动画协议（原生拥抱 `@ui-sdk` Top Layer + Presence）

全面以 `@ui-sdk/vue` 官方现代路线为准，不重复造轮子、不与底层对抗：
- **原生 Top Layer 优先，默认不套 `<Teleport>`**：`@ui-sdk/vue` 浮层原生基于浏览器 Top Layer 原地渲染，天然穿透 `overflow: hidden` 与 `z-index` 裁切、100% 自动继承祖先局部主题与裸 CSS 变量，并规避 SSR Teleport 节点错位风险；仅在极少数确需跨 DOM 移动挂载的特殊场景（如表单内嵌含独立 `<form>` 的 Dialog）按原语 `container` 配置显式指定容器。
  - **Top Layer 事件冒泡与 `<KeepAlive>` 特性**：Top Layer 浮层的 DOM 事件仍沿源码父节点冒泡，文档需提示避免将浮层嵌在可点击卡片或链接内部；`<KeepAlive>` 切离/切回时的浮层隐藏恢复与模态焦点还原已由 `@ui-sdk/vue` 原生接管。
- **底座 `Controller` 赋能命令式服务**：`@ui-sdk/vue` 原生提供 `createPopoverController<Payload>()`、`createDialogController()` 与 `createConfirm()`，支持多个外部触发器共享单个浮层实例（携带类型化 `payload`）且 `await controller.open()` 直接返回 `{ reason, returnValue }` Promise；构建三层命令式 `useDialog` / `useDrawer` / `useConfirm` 时应优先借力底座 Controller 与 `OverlayHost`，避免重复造轮子。
- **原生 Presence 动画协议（严禁冗余套 Vue `<Transition>`）**：`@ui-sdk/core` 已内置 `animateIn` / `animateOut` Presence 引擎，退场期间自动等待 CSS 过渡完成并提供 `inert` 防误点与防卡死超时保护。组件动画**必须**唯一绑定 `data-starting-style`（入场首帧）与 `data-ending-style`（退场等待态），**禁止**把退场动画错绑在 `data-closed` 上，也**禁止**在 `@ui-sdk` 浮层外层冗余套用 Vue `<Transition>` 造成状态打架。
- **挂载与保活两个正交维度**：
  - **挂载时机**：默认**惰性挂载**（首屏与 SSR 零关闭态 DOM 冗余）；提供显式预渲染开关（如 `forceMount`）满足 Tabs / Accordion 等 SEO 收录场景。
  - **关闭后策略**：Modal / Drawer / Popover / Select 默认**退场后销毁释放内存**（提供保活开关切换为视觉隐藏保活）；Tabs / Accordion 默认**首次激活惰性挂载且切换后保活**（提供销毁开关按需释放）。

### 5.3 模板优先命令式 UI 引擎（三层渐进 + 内外双入口）

- **零 JSX / 零 `h()` 红线**：全库**禁止**将 JSX 或手写虚拟节点渲染函数作为常规公开 API 参数推给业务开发者。
- **三层渐进式命令式架构（以 Toast 为标杆，覆盖 `Dialog` / `Confirm` / `Drawer` 及 AI 审批）**：
  1. **第一层：极简纯数据层（覆盖 85% 场景）**：支持一行式状态通知（成功/警告/错误/信息）、内置结构化操作按钮（`action` / `cancel`）与异步三态 `promise` 自动流转，简单消息绝不强迫写模板；
  2. **第二层：局部模板注册层（核心 Vue 王牌，覆盖 13% 页面级富 UI 场景）**：在组件内通过 `const { toast, ToastContent } = useToast()`（及同源 `useDialog` / `useDrawer`）声明，UI 完整写在 `<template>` 的 `<ToastContent v-slot="{ status, data, error, dismiss }">` 中，`<ToastContent>` 自身不渲染 DOM，仅向应用级全局容器注册唯一模板 ID 的插槽函数；
  3. **第三层：根布局全局命名模板层（覆盖跨短命弹窗/拦截器富通知）**：允许在根布局 `<Toaster>` 预注册可复用的具名业务模板，任意子弹窗或纯 TS 拦截器按模板名 + 载荷直接触发，彻底隔离短命组件卸载生命周期。
- **清晰区分组件内与组件外（纯 TS）双调用入口**：
  - **组件内部副作用调用**：通过 `useToast()` / `useDialog()` 绑定当前 Vue 组件与应用上下文，支持纯数据与局部模板；
  - **组件外部纯 TS 副作用调用（如 Axios / `$fetch` 拦截器、Pinia）**：提供独立语义的应用级客户端安全调用句柄（在应用初始化或 Nuxt 上下文自动绑定，**服务端调用自动静默 No-op**，严禁退回跨请求污染的模块级全局单例），支持纯数据、`action`、`promise` 与根部预注册的全局命名模板。
- **工程防线**：模板动态数据**必须**经 `v-slot` 载荷传入（避免无意识引用已卸载父组件的易逝局部状态）；注册表采用引用计数延迟回收防卸载闪崩；并发多条实例状态严格独立隔离；队列与注册表 100% 绑定 Vue 应用实例上下文。

---

## 6. Vue 3.5 + TypeScript 类型工程与代码拆分规范

### 6.1 零类型摩擦边界、四文件按需拆分与 `use*.ts` 三问判据

遵循**“类型摩擦即架构坏味道”**原则，组件标准四文件结构为 `*.types.ts` + `*.variants.ts` + `use*.ts` + `*.vue`（带上下文时增设 `*.context.ts`），**但是否拆分 `use*.ts` 必须严格依据以下 3 条客观判据**（满足任意 1 条即拆分；3 条均不满足时**严禁强凑 `use*.ts`** 制造浪费式透传包装）：
1. **接入底层行为原语或维护内部状态机**：调用 `@ui-sdk` `usePrimitive` / `definePrimitive`，或存在内部状态流转（如 `Button` 的 `pendingCount` + `wait()`）；
2. **存在跨组件横向复用的纯无头资产**：需要脱离当前 SFC 样式被宿主微控件单独复用（如 `useButton` → `DialogClose` / `AlertClose` / `InputClear`）；
3. **承载受控代理、Codec 编解码、命令式动作或 DOM 副作用**：如 `v-model` 双向编解码、`form.reset()`、键盘/指针交互、`focus()`/`blur()`。

不满足以上 3 条的纯 Vue 结构/展示容器组件（如 `ButtonGroup`、`Card`、`Badge`、`Kbd`、`Separator`）采用**3 文件精简结构**（`*.types.ts` + `*.variants.ts` + `*.vue`，有 Context 时加 `*.context.ts`），直接保持单根原生元素与 Vue 默认 `inheritAttrs` 透传，严禁强凑 `use*.ts` 或提前抽象无消费方的绑定合流层。

| 模块文件 | 职责边界 | 严格禁令 |
| :--- | :--- | :--- |
| **`*.types.ts`** | **纯对外公开契约**：按需导出实际存在的公开契约（`XxxProps`、`XxxEmits`、`XxxSlots`、`XxxExpose`；无自定义事件或无命令式句柄的纯容器组件直接省略，严禁定义 `Record<string, never>` 空壳类型），`#render` 统一复用公共泛型 `RenderSlotScope<State, Props>`；清晰区分领域状态（`XxxState`）与公开插槽载荷（`XxxSlotState`） | 禁止混入 `@internal` Context 类型（Context 接口归属 `*.context.ts`）；禁止混入运行时逻辑或反向依赖 `*.variants.ts` / `tailwind-variants` |
| **`*.variants.ts`** | 使用零运行时治理包装器 **`defineVariants`** 编写视觉维度 Props 到样式系统规范语义 BEM 类名的纯净映射配方 | 禁止出现具体视觉原子类或裸调用未治理 `tv` 绕过词表校验 |
| **`use*.ts`（内部私有）** | **纯无头行为层**：领域状态机、受控代理、Codec 编解码、`@ui-sdk` 原语接入（经 `@internal useSlot` 接收可选 `attrs`、`slotProps` 与 `extend`（含 `extend.ref` 稳定函数回调））与 `dataAttr`/`ariaAttr` 状态输出（**与样式变体及 Veylo Context 彻底解耦**，便于 `DialogClose` 等同源微控件安全复用） | **禁止**对外公共导出；**禁止**耦合 `*.variants.ts`、接收视觉 Props（`size`/`variant`/`color`）或拼接 BEM 样式类；**禁止**调用 Veylo `createContext` 的 `provide` 或 `inject`（全部依赖通过 `Options` 显式传入）；**禁止**组装模板 `slotState` 或预组装 `expose` 对象；**禁止**直接接收整包 `(props, emit)`；**禁止**偷调 `useSlots()` 或魔法字符串 `useTemplateRef` |
| **`*.constants.ts`（按需）** | 集中承载组件级有限枚举白名单（如公开导出的 `ALERT_VARIANTS`，供业务/校验/演练场复用）与 `@internal` 静态 O(1) 映射表（如 `ALERT_ROLES`、`ALERT_INDICATOR_ICONS`，在模板中直接查表并带默认值兜底，省去无谓的 `computed` 包装） | 禁止把非 Context 常量或映射函数塞进 `*.context.ts`；禁止将内部角色/图标映射表无故公开导出膨胀 SemVer API 面 |
| **`*.context.ts`（按需）** | 严格单一职责：仅定义内部 `XxxContext` 只读 Ref 字典接口与 `createContext` 产物 | 禁止混入无关工具函数、枚举数组或默认图标表 |
| **`*.vue`（极薄视图层）** | 泛型 `defineProps`、`defineEmits`、`defineSlots`、`useTemplateRef`、**唯一掌管 Veylo Context 的 `provide` 与 `useXxxContext` 消费及优先级裁决**、透传原生 `useAttrs()` 与纯行为参数给 `useXxx`、组合 `useVariants`（一级样式缓存并在模板 `:class` 声明式绑定）+ `@internal Polymorphic`（`:bindings` 零重复 `#render`）、显式 `reactive({ ... })` 映射 `XxxSlotState`、Dev 视觉枚举诊断与显式组装 `defineExpose` | 禁止堆积复杂状态机与数据编解码逻辑；禁止泛化暴露自定义 `el`（单根组件统一走 Vue 原生 `$el`）；`<template>` 省略冗余 `props.` 前缀（除非与局部绑定重名）；便捷版向带默认回退或判定 `slots.default` 的子部件透传可选插槽时，统一使用单实例条件插槽 `<template v-if="slots.xxx" #default>`（防双分支卸载重挂丢焦点，亦防 `<slot v-if>` 让子组件 `slots.default` 误判 truthy） |

### 6.2 内部逻辑 Composable 标准传参与返回契约（参考范本）

- **输入契约（单一强类型 `Options` 对象，3 个正交区）**：
  1. **响应式输入区**：统一使用公共短别名 **`Source<T>`**（`= MaybeRefOrGetter<T>`，优先箭头 Getter）与 **`ElementAttrs`**（`= Record<string, unknown>`，DOM 属性与事件字典）显式传入所需行为字段、可选透传属性 `attrs?: Source<ElementAttrs | undefined>`（SFC 直接传入原生 `useAttrs()`）及插槽存在性布尔 Getter，确保泛型 `<T>` 从 `.vue` 零损耗透传且支持秒级纯逻辑单测；
  2. **纯净回调区**：所有事件触发以标准 TS `on*` 回调函数传入，由 `.vue` 一行桥接 `emit`，彻底告别 Vue `EmitFn` 重载签名地狱；
  3. **DOM 引用两档所有权纪律**：
     - **纯 DOM 副作用 Composable 与内部非 `#render` 辅助节点**（如 `useRipple`、`usePressFeedback`、滚动容器）：**禁止**内部自建并返回新 `ref`，统一由调用方经 `element: Source<HTMLElement | null>` 传入单一来源（直接对接 SFC `useTemplateRef`），彻底杜绝多 Hook 手工合并 `ref`；
     - **承载 `#render` 与 `@ui-sdk` 原语的核心组件 Composable**（如 `useButton`）：因 `#render` 下默认标签不渲染且 `@ui-sdk` 底层自带 `partRef`，统一使用内部 `useElementRef`（返回只读二元组 `[el, setEl]` 便于多引用解构，底层采用 `shallowRef` + `shallowReadonly` + SSR/Fragment 安全 `unrefElement`），`el` 保持内部私有仅服务于 `actions`（如 `focus`/`blur`），`setEl` 直接交给内部 `useSlot` 与原语零抖动合流。
- **`@ui-sdk` 槽位桥接原语（`@internal useSlot`）**：
  - 全库所有 `@ui-sdk` 原语槽位（无论是否附带 `attrs`/`extend`）**统一**通过 `useSlot(handle, slot, options?)` 产出 `*Bindings`：省略第 3 个参数时内部走零开销快路径（`if (!options) return computed(() => handle.slot(slot))`），与直接编写 `computed(() => handle.slot(slot))` 运行时完全等价，同时保证未来 `useSlot` 演进可无缝惠及全部槽位；传入配置时采用与 `usePrimitive`、`useVariants` 一致的**单一配置 Getter 纯值契约**：`useSlot(handle, slot, () => ({ attrs, slotProps, extend }))`（getter 返回对象内全部为已解包纯值，不混用 `Source`/`toValue`；每次计算仅调用一次 `options()` 与一次 `handle.slot`，不回写源 `attrs`/`extend`；`extend` 的每个可枚举键仅分类并读取一次，后置键值暂存至 `post`，杜绝带 getter 的属性被重复读取）。
  - **两段固定合并序与边界契约**：
    1. **SDK 前置（`prepareSlotAttrs` → 拼入 `user` 交由 `handle.slot`）**：复制 `attrs` 中非 `undefined` 键（经 `void rawAttrs.class` 兜住 Vue 3.5 空 `useAttrs()` 0→N 响应式，无有效前置输入时保持 `user === undefined`）；将 `extend.ref`（严格 `SlotRefCallback`，编译期拒绝 Vue `Ref` 对象，当前约定覆盖手动 `attrs.ref`）、`extend.class` / `extend.style`（沿用真值判断，两侧有效时按 `[attrs[key], extend[key]]` 组合）与 `extend.on*`（匹配 `/^on[^a-z]/`，仅扩展侧存在该事件时进入归一化：按 Vue `0 → 1 → N` 模型递归拍平、首次出现序去重，单回调返回裸函数、多回调返回一维数组，`extend` 为 `null` 或合并为空时保留已复制旧值，单侧 `attrs.on*` 原样透传）前置合流进 `user`；
    2. **SDK 后置（`reconcileAria` + `applySlotExtensions`）**：按 `SPACE_DELIMITED_ARIA_KEYS` 协调 `attrs` 与 SDK 输出的空格分隔 ARIA（用户在前、不恢复 SDK 有意省略的键，保留 `yieldToAuthor`），再将暂存的 `post` 键值逐项应用（空格 ARIA 字符串去重追加且跳过纯空白、不拆分 `aria-label` 等普通文本；其余标量仅跳过 `undefined`，原样保留 `false`/`0`/`''`/`null`）。
- **输出契约（扁平直出 + 复杂组件按领域拆分子对象 + SFC 显式装配对外契约）**：
  1. **元素绑定（`*Bindings` 后缀）**：各关键节点经 `useSlot` 产出的顶层 `ComputedRef` 纯行为属性包（如 `rootBindings`、`triggerBindings`、`contentBindings`，含 `data-*`、`aria-*`、稳定组合 `ref` 回调、透传属性与事件监听，**不含**组件 BEM 样式类名），解构后直接在 `<template>` 自动解包，零“折返跑”；
  2. **响应式状态（独立顶层 `ComputedRef`）**：内部布尔派生状态统一使用 `is*` 前缀（如 `isDisabled`、`isLoading`、`isPending`、`isOpen`），与入参 `props.loading` 及同名动作函数（`open()`）清晰区隔，在 `<template>` 中可直接 `v-if="isLoading"` 自动解包（避免普通对象包裹 `ComputedRef` 时 `v-if="state.loading"` 恒为 truthy 的陷阱），且外部复用无头层可直接 `isLoading.value` 访问；
  3. **动作函数（纯函数）**：扁平导出行为方法（如 `focus`、`blur`、`open`、`close`）；
  4. **大型组件演进边界**：当复杂组件（如 `Select`、`DatePicker`、`Combobox`）内部状态与方法扩展至十余项、平铺解构过长时，**应按领域职责拆分为独立子 Composable 或领域子对象**，严禁退回“隐式 1:1 透传 `reactive(state)`”掩盖内部与公开契约的耦合；
  5. **SFC 显式防腐边界（`slotState` 与 `defineExpose` 唯一归属 `.vue`）**：
     - `use*.ts` **禁止**返回模板插槽态 `slotState` 或预组装的 `expose` 对象；
     - 由 `.vue` 显式通过 Vue 原生 `reactive` 映射公开 `XxxSlotState`（如 `const slotState: ButtonSlotState = reactive({ disabled: isDisabled, loading: isLoading, pending: isPending })`——零多余 `computed`、惰性按字段追踪、编译期与运行期双只读，且把内部命名变更与公开插槽契约彻底隔离）；
     - 由 `.vue` 显式选取所需方法组装 `defineExpose<XxxExpose>({ focus, blur })`。单根组件（如 `Button`、`Badge`、`Switch`）直接复用 Vue 3 原生 `$el`，**禁止**泛化暴露自定义 `el` 字段；仅外壳包裹型录入控件在确有操作内层原生节点刚需时，按领域角色评估具名字段（如 `inputEl`）。

```ts
// 标准内部行为 Composable 输入骨架范本（use-*.ts）
export interface UseExampleOptions {
  // 1. Reactive inputs
  disabled?: Source<boolean | undefined>
  loading?: Source<boolean>
  /** Optional consumer attrs forwarded into `@ui-sdk` `handle.slot` (`takeOwnId` & `yieldToAuthor`). */
  attrs?: Source<ElementAttrs | undefined>

  // 2. Pure TS callbacks
  onClick?: (event: MouseEvent) => void

  // 3. Optional external element source for pure DOM effects / non-#render auxiliary nodes
  // containerEl?: Source<HTMLElement | null>
}
```

#### 四文件内部标准书写顺序（防代码漂移法典）

为确保任意人类贡献者与 AI Agent 写出的同规格组件高度工整一致，各文件内部块级顺序强制遵循以下范式（不依赖零散注释临时提醒）：

1. **`*.types.ts`（5 段顺序 + `type` vs 空 `interface` 铁律）**：
   - ① 领域辅助类型（枚举、`Extract<Variant, ...>` 收窄变体、事件上下文如 `ButtonClickContext`）
   - ② `XxxProps`（按**视觉维度 `size`/`variant`/`color` → 原生语义属性 → 行为与状态属性 → 布局/辅助属性**排列，标注 `@default`）
   - ③ `XxxEmits` + 单源派生 `XxxEvents = EventHandlers<XxxEmits>` 与 `XxxEventProps = EventProps<XxxEmits>`
   - ④ `XxxState`（领域态）→ `XxxSlotState`（插槽态）→ `XxxSlots`（`#render` 用 `RenderSlotScope<XxxSlotState>`）
   - ⑤ `XxxExpose`
   - **类型别名铁律**：当 `XxxExpose` 或 `XxxSlotState` 无新增字段时，**必须**使用 `export type` 别名（如 `export type ButtonExpose = FocusableExpose`、`export type ButtonSlotState = ButtonState`），**禁止**书写空体单继承 `export interface X extends Y {}`（避免触发 `@typescript-eslint/no-empty-object-type` 并诚实表达无新增成员；未来新增字段时升级为 `interface extends` 零破坏）。
2. **`index.ts`（4 段导出顺序）**：`export type { ... }`（按字母序）→ `export { XXX_VARIANTS }`（仅公开收窄枚举白名单，按需）→ `export { xxxVariants }` → `export { default as Xxx }`（**严禁**导出内部 `useXxx` 与 `@internal` 映射表）。
3. **`use*.ts`（声明 + 函数体 6 步流水线）**：
   - 顶层声明顺序：`UseXxxOptions`（注释分 1/2/3 区）→ `UseXxxReturn`（扁平签名：`*Bindings` → `is*`/状态 `ComputedRef` → 动作函数）→ `export function useXxx(...)`；
   - 函数体固定 6 步：① 私有 `useElementRef` 与本地状态 `ref` → ② `usePrimitive(primitive, () => ({ ... }))`（getter 内全量 `toValue` 纯值）→ ③ 派生状态 `computed`（布尔值带 `is*` 前缀）→ ④ 全部 `@ui-sdk` 槽位统一走 `useSlot`：主交互槽用 `useSlot(handle, slot, () => ({ attrs: toValue(options.attrs), extend: { ref: setEl, ... } }))`（getter 内全量纯值，`extend` 用 `dataAttr`/`ariaAttr`），无 `attrs`/`extend` 的辅助槽（如 `thumb`/`input`）直接用 2 参零开销快路径 `useSlot(handle, slot)` → ⑤ 命令式动作函数 → ⑥ 扁平 `return`。
4. **`*.vue`（三范式固定顺序：4 文件交互组件 vs 3 文件纯容器组件 vs 双轨复合组件族）**：
   - **4 文件交互/多态组件**（如 `Button.vue`、`Switch.vue`）：
     - `<script setup>`：① `defineOptions({ name, inheritAttrs: false })` → ② 宏声明固定顺序：`withDefaults(defineProps<XxxProps>(), ...)`（仅需保留默认值的字段 + 防 Vue 布尔强转的三态布尔 `undefined`；可继承非布尔视觉 Props `size`/`variant`/`color` 及其他非布尔可选字段一律省略）→ `defineEmits<XxxEmits>()` → `defineSlots<XxxSlots>()` → `useAttrs()` → 可选 `useXxxContext()` / `useFieldControl()` → ③ 调用 `useXxx({ ... })`（全部响应式入参工整写 `() => ...`，含 `attrs: () => attrs`）并一步扁平解构；若接入了 `useFieldControl()`，紧接在 SFC 层完成零额外开销连线（`const buttonBindings = field ? computed(() => field.props(rootBindings.value)) : rootBindings`，保持 `useXxx` 零感知 `Field`）→ ④ 显式 `const slotState: XxxSlotState = reactive({ ... })` → ⑤ `const classes = useVariants(xxxVariants, () => ({ ... }))`（布尔变体直接传 `boolean`，无需冗余 `|| undefined`）→ ⑥ `if (isDev()) { watchEffect(() => { ... }) }` → ⑦ 显式 `defineExpose<XxxExpose>({ ... })`。
     - `<template>`：省略冗余 `props.` 前缀；`<Polymorphic>` 属性顺序固定为 `tag` → `:class` → `:bindings` → `:state` → `:render`；内部结构槽位统一携带 `class="{c}__{slot}"` 与 `data-slot="{c}-{slot}"`（与 CSS 第 3 段一一对应）并透传 `:state="slotState"`。
   - **3 文件纯容器/上下文组件**（如 `ButtonGroup.vue`，不拆分 `use*.ts`、不提供 `#render`）：
     - `<script setup>`：① `defineOptions({ name })`（保持 Vue 默认 `inheritAttrs: true` 透传）→ ② `withDefaults(defineProps<XxxProps>(), ...)` + `defineSlots<XxxSlots>()` → ③ Context 消费与级联下发（`useXxxContext()` + 3 类传播规则计算 + `provideXxxContext(...)`，直透 Prop 用 `toRef(props, 'key')` 零多余 `computed`）→ ④ 显式 `const slotState: XxxSlotState = reactive({ ... })` → ⑤ `useVariants(xxxVariants, () => ({ ... }))` → ⑥ `if (isDev()) { watchEffect(() => { ... }) }`。
     - `<template>`：省略冗余 `props.` 前缀，直接渲染语义原生单根标签（如 `<div role="group" data-slot="button-group" ... :class="classes.root"><slot :state="slotState" /></div>`），由 Vue 原生完成 `fallthroughAttrs` 合并与静态提升。
   - **双轨复合组件族**（如 `Alert` / `AlertRoot`，以及未来的 `Card` / `CardRoot`、`Modal` / `ModalRoot`、`Accordion` / `AccordionRoot`）：
     - **标准文件骨架**：`*.types.ts`（`XxxSlot` / `XxxSlotClasses`、`XxxRootProps`、`XxxProps extends XxxRootProps`）+ `*.constants.ts`（公开收窄枚举白名单如 `ALERT_VARIANTS` + `@internal` 静态 O(1) 映射表，不塞入 `*.context.ts`）+ `*.variants.ts`（多槽 `slots: { root, ... }`）+ `*.context.ts`（纯 `XxxContext` 只读 Ref 字典 + 严格模式 `createContext('XxxRoot', true)`）+ 平级双根 `XxxRoot.vue` & `Xxx.vue` + 纯复合子部件 `Xxx*.vue` + 同源无壳微控件（如 `AlertClose.vue`，直连 `useButton` 防 `ButtonGroupContext` 串台）。
     - **平级双根与装配纪律**：`Xxx.vue` 与 `XxxRoot.vue` 均直接渲染单根元素（`data-slot="{c}"`）、共享 `useVariants` + `provideXxxContext` + `validateEnum`，**严禁**在 `Xxx.vue` 内嵌套 `<XxxRoot>`；`Xxx.vue` 直接装配全部复合子部件并将 `slotClasses[slot]` 作为原生 `:class` 透传（根元素 `:class="[classes.root, slotClasses?.root]"` 确保外层 `class` 尾置优先），可选插槽透传统一采用单实例条件插槽 `<template v-if="slots.xxx" #default>`；纯复合子部件仅消费 `useXxxContext()` 并保持默认 `inheritAttrs: true`。
     - **全链路注册闭环**：必须同步补齐 `packages/vue/package.json` 子路径、`packages/vue/tsdown.config.ts` 入口、`packages/vue/src/components/index.ts`、`packages/nuxt/src/module.ts` 全量子部件自动导入、`packages/vue/llms/components/<name>.md` 与 `llms.txt`。
5. **真实挂载响应式单测、双轨等价断言与 Nuxt 演练场命名基线**：凡使用 `useSlot` / `attrs` / `defineExpose` / `#render` 或 Context 级联的组件单测，除 SSR `renderToString` 快照外，**必须**包含基于 Vue 3 `createRenderer` 的真实挂载响应式测试，验证 `0 → N → M → 0` 动态透传属性更新、`<Component ref>` 指向 `Expose` 且保留 Vue 原生 `$el`、以及受控/Context 状态往返切换零污染；双轨复合组件还**必须**验证：① 孤立子部件抛出 `[Veylo UI]` 严格 Context 错误；② 便捷版 `slotClasses` 与复合版 `class` 在 string/array/object/nested/falsy 五形态下输出字节等价；③ 附属微控件隔离外部 `ButtonGroupContext`；`apps/docs/app/pages/components/<name>.vue` 演练场页面**必须**显式声明 `defineOptions({ name: '<Name>DocsPage' })`，防止组件未重编/未注册时 Vue 同名隐式组件名触发 SSR 自递归栈溢出。

### 6.3 对外公开 `use*` 命名空间“三清边界”

为彻底避免三套平行 API 与命名冲突，对外公共入口导出的 `use*` 组合式函数**必须**严格收敛为两类（无状态底层工具如 `composeProps`、`defineVariants`、`unrefElement` 归属 `@veylo-ui/vue/utils`；内部响应式助手 `useVariants`、`useElementRef`、`useSlot` 按范式归位于 `packages/vue/src/composables/` 但保持 `@internal` 私有不从 `composables/index.ts` 导出，`dataAttr`/`ariaAttr`/`validateEnum`/`createContext` 同样保持内部私有，均不占用对外 `use*` 公共出口）：
1. **模板优先命令式 UI 服务**：`useToast`、`useDialog` / `useConfirm`、`useDrawer`；
2. **全局环境与主题消费**：`useTheme`、`useConfig`、`useLocale`。
- 业务方自定义元素与外观一律统一引导走 **复合子组件 + `#render` 作用域插槽**（即 React Aria `use*` Hook 的 Vue 模板原生等价形态）。

### 6.4 事件单源双派、公共类型契约与 Context 铁律

- **事件字典单源双派（纯 Vue `XxxEmits` 命名，按需导出不造空壳）**：有自定义事件的组件以纯净的 **`XxxEmits`** 载荷元组映射表（事件名 → 参数列表）作为唯一真相源，内部直接供 Vue `defineEmits<XxxEmits>()` 消费，外部可按需经公共工具类型自动派生 `EventHandlers<XxxEmits>` 与 `EventProps<XxxEmits>`；对外契约统一按 **`Props`、`Emits`、`Slots`、`Expose`** 命名，无自定义事件或无命令式句柄的纯容器组件直接省略对应空类型（严禁导出 `Record<string, never>` 空壳）。
- **事件名与句柄名走“类型级公共契约”，严禁运行时字符串常量**：全库统一的高频事件名与方法名（如 `focus`、`blur`、`open`、`close`、`clear`）在共享类型包中定义为可组合的标准 TS 契约接口（如 `FocusableEvents`、`OpenableEvents`、`FocusableExpose`、`OverlayExpose`），由编译期强制统一且保持 100% 字面量与 Volar 最佳体验。**仅**有限枚举校验数组（`as const` 一源派生类型、开发期校验与文档控件）及 `Symbol` 注入键允许作为运行时常量存在。
- **只读 Ref 字典 Context、SFC 独享归属与 `@internal createContext` 契约**：
  - **SFC 独享 `provide` / `inject` 与“一族一 Context”铁律**：所有由 `createContext` 创建的 Veylo 组件上下文（接口与实例统一内聚在 `*.context.ts`，不混入公开 `*.types.ts`），其 `provide` 与 `useXxxContext` 消费**100% 归属 `.vue` SFC 层**，**禁止**在内部私有 `use*.ts` 中调用 Veylo Context 的 `provide` 或 `inject`（`@ui-sdk` `usePrimitive` 内置的无头状态机 `provideHandle` 除外，其不含任何视觉属性）。每个组件族在 Veylo 层仅维护**单一 `*.context.ts`** 承接全部跨部件共享的视觉与约束态，不人为硬拆“视觉 Context”与“逻辑 Context”。由此彻底杜绝两类污染：① 原子微控件（如 `DialogClose`）复用 `useButton` 时偶然落入 `<ButtonGroup>` 不会意外继承分组状态；② 容器级无头 `use*.ts` 不会为了 `provide` 被迫吞入 `size`/`variant`/`color` 视觉 Props，且全部 `use*.ts` 保持显式入参、零隐式树依赖与零 `provide` 副作用。
  - **只读 Ref 字典铁律**：严禁用 `reactive` 或 `shallowReadonly(proxyRefs(...))` 伪装 `props` 自动解包（防解构静默丢响应、向 `Source<T>` 误传原始值及 `MaybeRef` 放行静态快照）；所有内部 Context 必须是不可变外层对象，响应式状态字段 100% 统一为只读 `Ref`/`ComputedRef`（安全解构不丢响应且编译期防子篡改），方法与常量为普通成员；
  - **`createContext<T extends object>(providerName, strict?)` 契约与同类嵌套级联规则**：
    - 返回 `readonly [provideXxxContext, useXxxContext, XXX_CONTEXT_KEY]` 领域语义元组；
    - 支持编译期 `strict` 重载（默认 `strict = true` 返回非空 `T`，脱离根自动通过 `getCurrentInstance()?.type.name` 识别调用组件名并抛出 `[Veylo UI] <Child> must be used inside <Root>.`；`strict = false` 返回 `T | undefined`），并同时提供 `useXxxContext(fallback)` 泛型重载兼顾双模式消费者（如 `Toolbar`）；
    - 内部 `Symbol` 描述采用去品牌纯领域语义 `Symbol(`${providerName}Context`)`；
    - **同类嵌套级联三分类**（支持嵌套的容器如 `ButtonGroup`）：在容器 SFC 中消费可选父级 `const parent = useXxxContext()`，并显式区分三类下发字段——① **就近覆盖**（`props.xxx ?? parent?.xxx.value`，如 `size`/`variant`/`color`）；② **逻辑或约束**（`props.disabled || parent?.disabled.value ? true : props.disabled`，子不可绕过父禁用且保留未传 `undefined`）；③ **局部作用域不继承**（`toRef(props, 'xxx')`，如 `orientation`/`fullWidth`，避免多余 `computed` 包装）。
- **`computed` 两级惰性样式运行时（零 `tailwind-merge` 负担，全库统一 `root` 键名与 `data-slot` 协议）**：一级根组件 `computed`（经内部 `useVariants` 封装）仅依赖视觉维度 Props（高频输入/高亮/滚动零重算），并将 `tailwind-variants` 的 `base` 约定统一归一化为全库标准 **`root`** 键名（与 `rootBindings`、`*Root` 及多槽 `slotClasses.root` 100% 一致；DOM `data-slot` 严格对齐 `@ui-sdk` 原生规则：根元素统一 `data-slot="{component}"`，子槽统一 `data-slot="{component}-{slot}"`）；因 TS 映射层只输出纯 BEM 语义类名，组件库运行时**彻底砍掉 `tailwind-merge` 强依赖**，多槽便捷版直接将 `slotClasses[slot]` 作为原生 `:class` 透传给子部件，由 Vue 原生类绑定与外部 `class` 零开销合并。

---

## 7. Nuxt SSR、内置图标、全球化与开发期诊断

### 7.1 Nuxt SSR 七大防线

1. **服务端零 DOM/BOM 假设**：同步初始化与 `setup` 阶段绝对禁止访问 `window`、`document`、`navigator`、`matchMedia`、`ResizeObserver`。
2. **严禁模块顶层可变全局状态**：所有全局配置、主题上下文、Toast/Dialog 队列、Z-index 状态必须绑定到 Vue 应用实例作用域，杜绝服务端多请求数据串台与内存泄漏。
3. **确定性 ID 生成**：凡无障碍关联 ID 100% 统一使用 Vue 3.5+ 原生 `useId`，严禁随机数或模块自增计数。
4. **Top Layer 原地渲染与惰性挂载**：依托 `@ui-sdk/vue` 原生 Top Layer，关闭态浮层首屏零冗余 DOM，打开态原地渲染天然免 Teleport 错位并自动继承局部主题作用域。
5. **零首屏闪烁与防布局抖动**：首屏响应式布局 100% 走 CSS 媒体查询/容器查询（严禁 JS 同步判断屏幕宽度切换首屏结构）；桌面 Popover 与移动 Bottom Sheet 的交互形态切换推迟至客户端打开瞬间判定；主题与偏好设置优先参考或复用 `@ui-sdk/vue/preferences` 体系（`data-allow-mismatch="attribute"`、CSP `nonce`、Nuxt `useRequestHeader('cookie')` 服务端直读 Cookie）实现零白闪首屏水合。
6. **一等 Nuxt Module**：提供官方 Nuxt Module，一行配置自动完成组件按需自动导入（支持 `prefix`）、样式入口注入与主题配置透传。
7. **纯 ES Module 与精准 `sideEffects`**：保证服务端与客户端构建极致 Tree-shaking。

### 7.2 内置无状态函数式图标三层体系

- **唯一实现范式（零 JSX、零手写 `h()`）**：内置图标统一以**纯 `.svg` 源文件**存放（如 `src/icons/svg/*.svg`），通过共享构建期插件（`@veylo-ui/internal-shared/svg-icon` 导出的 `svgIcon()`）借助 `@vue/compiler-dom`（开启 `hoistStatic: true`）直接编译为**无组件实例的 Vue 3 纯函数式组件**——子节点 100% 享受静态节点提升，根 `<svg>` 自动合并透传调用方 `class`、`style`、`aria-*` 与 `data-icon-*` 状态属性，且对外导出显式标注 `FunctionalComponent<SVGAttributes>` 保障 `.d.mts` 零泄漏。
- **三层可替换闭环**：① 默认内置纯函数 SVG 图标 → ② 通过 `ConfigProvider` 支持全库默认图标映射一键全局替换 → ③ 每个含内置图标的组件开放对应具名插槽支持单实例精准覆写。

### 7.3 全球化（i18n / Locale / RTL）与 `ConfigProvider`

- **原生 `Intl` 优先**：日期、月份、星期、数字、货币与排序规则 100% 依托浏览器与 Node 原生 `Intl` API，零庞大静态语言包负担。
- **极简微文案 + 可插拔桥接**：组件库仅维护极精简的无障碍与微交互固定文案（默认内置中英双语），支持按需扩展语种、单条文案局部覆写，以及通过 `ConfigProvider` 接收响应式 `locale` 标识与 `@nuxtjs/i18n` 无缝联动（零强依赖 `vue-i18n`）。
- **RTL 与嵌套作用域**：`ConfigProvider` 绑定应用上下文并支持局部嵌套覆写（含 `dir` 推导），配合样式系统规范的 **CSS 逻辑属性铁律** 实现零成本 RTL 镜像翻转。

### 7.4 开发期结构化防呆诊断（Dev-only Diagnostics）

- 全库统一通过开发期诊断工具输出带 **`[Veylo UI]` 来源标识**、组件名、触发原因与修复建议的结构化警告与严格模式异常（便于宿主多库项目快速定位来源；仅限运行期诊断文案，代码标识符与 `Symbol` 保持去品牌化），并在生产构建时**100% Tree-shaking 彻底剔除（零生产体积开销）**。
- 必须覆盖 4 类核心红线检测：① 复合子组件脱离所属根组件孤立使用；② 在便捷版与复合子组件误用混搭时发出清晰引导；③ 无障碍必填信息缺失（如纯图标按钮未提供 `aria-label`）；④ 传入非法视觉枚举值（基于 `as const` 运行时枚举数组校验）。

---

## 8. AI Agent 开发与验收自检清单（Hard Gate）

> [!CAUTION]
> **AI Agent 执行指令**：每次新增或修改任意组件实现后，**必须**逐条核对以下 16 项验收门禁；任意一项为“否”，不得视为完成，必须立即修正。

1. **[防腐与上游隔离校验]** 对外 Props/Events/Types 是否完全使用本库自有词表，未裸露 `@ui-sdk` 内部结构或带第三方库名（如 `vaulProps`）的属性？
2. **[扁平接入与同源复用校验]** 高频核心组件是否优先评估 `usePrimitive`/`usePart` 减少多层套娃？关闭/清空等附属微控件是否走同源兄弟无壳原语直连，未硬塞重型 `<Button>`？
3. **[单一状态真相源校验]** 包装层接管受控/非受控状态时，是否强制向下游传纯受控值（无双状态机 `watch` 互同步）？布尔受控 Prop 未传时是否严格保持 `undefined`？
4. **[表单重置与原始键值校验]** 非受控录入组件是否联动原生 `form.reset()`？核心 `v-model` 是否仅绑定原始键值（并在选中事件与插槽中附带完整选项对象）？
5. **[命名、词表与平级双轨校验]** 是否采用纯 Vue 扁平大驼峰命名（无点语法、无 `is*` 前缀、无 `hide*`/`no*` 否定式布尔 Prop、纯视觉显隐统一 `show*`、尺寸严格遵循适用边界并收敛于 `sm`/`md`/`lg`、单一外观组件强制省略 `variant` Prop）？双轨组件是否按“便捷主名（如 `Alert`）+ 复合根名（如 `AlertRoot`）”平级双根实现（严禁 `<Xxx>` 内部嵌套 `<XxxRoot>`），便捷版语义插槽 1:1 对齐子部件名与 `slotClasses` 键名（正文收口至 `#default`），可选插槽透传使用 `<template v-if="slots.xxx" #default>`，且 Nuxt 模块已全量注册全部子部件？
6. **[`Field` 零污染与 SFC 接线校验]** 录入控件内部是否无私有表单校验逻辑与自造 `FieldContext`？基于 `@ui-sdk/vue` 的录入控件是否在 **SFC 层**调用 `useFieldControl()`（保持 `useXxx` 零感知 `Field`）并将 `field.props(...)` 作用在可聚焦主交互节点（而非隐藏 `<input>` 代理）？`Field` 是否提供 `controlProps` 作用域插槽供第三方控件 0 污染接入？
7. **[`#render`、`useSlot` 与 `composeProps` 校验]** 多态渲染是否严格遵循按需适用边界并唯一走 `#render` 作用域插槽（无 `as` / `asChild`），且多态 SFC 内部通过 `@internal Polymorphic`（属性序 `tag` → `:class` → `:bindings` → `:state` → `:render`）承接？全部 `@ui-sdk` 原语槽位是否均经 `@internal useSlot(handle, slot, options?)` 桥接（无 `attrs`/`extend` 的辅助槽走 2 参零开销快路径；传入配置时零手写重复 `attrs` 拷贝、单次分类读取 `extend`、getter 返回纯值配置），外部多触发器叠加是否使用 `composeProps` 保护多 `ref` 扇出与空格 ARIA 属性拼接？
8. **[`inheritAttrs` 三分法与属性分流校验]** 纯展示/布局容器组件是否保持 Vue 默认根透传？接入 `useSlot`/`usePart` 的单根多态/交互组件与外壳包裹型录入控件是否均显式设置 `inheritAttrs: false`？外壳包裹型控件是否确保 `class`/`style` 留外壳、其余原生属性与事件精准路由至核心交互节点，且类型继承完整原生元素属性？
9. **[DOM 副作用与原生 Presence 校验]** DOM 依赖副作用是否采用“侦听元素引用 + 清理钩子”（非一次性 `onMounted`）？浮层组件是否原生使用 `@ui-sdk` Top Layer 与 `data-starting-style` / `data-ending-style` 动画协议（无多余 `<Teleport>` 与冗余 `<Transition>`，未错绑 `data-closed`）？
10. **[零 JSX 与三层命令式校验]** 公开 API 是否完全杜绝 JSX/`h()` 传参？命令式服务是否完整支持三层渐进（极简纯数据 / 局部模板 / 全局命名模板）、严格区分组件内 `use*` 与组件外纯 TS 客户端安全句柄（SSR 静默 No-op），且队列绑定 Vue 应用上下文？
11. **[零类型摩擦拆分与工整顺序校验]** 外部纯 `.ts` 逻辑模块是否完全不接收整包 `(props, emit)`、不接收视觉 Props（`size`/`variant`/`color`）或耦合 BEM 样式类、不调用 Veylo Context 的 `provide`/`inject`、不组装模板 `slotState` 或预组装 `expose`、不偷调 `useSlots()` 与魔法字符串 `useTemplateRef`，并严格遵循四文件内部标准书写顺序（`use*.ts` 6 步流水线、`*.vue` 7 段顺序、扁平返回、SFC 显式 `reactive({ ... })` 映射 `XxxSlotState` 并组装 `defineExpose`，无冗余自定义 `el`）？
12. **[类型契约与常量边界校验]** 是否按需导出实际存在的 `Props`/`Emits`/`Slots`/`Expose` 契约（无自定义事件或命令式句柄的纯容器组件省略空壳，事件字典单源双派），清晰区分 `XxxState` 与 `XxxSlotState`（无扩展成员时用 `export type` 而非空 `interface extends {}`），DOM 属性与绑定字典统一标注公共 `ElementAttrs`？`withDefaults` 是否省略可继承非布尔视觉 Props（`size`/`variant`/`color`）且仅对三态布尔显式声明 `undefined`（非布尔可选字段不写冗余 `undefined`）？事件名与句柄名是否使用公共 TS 类型契约而非运行时字符串常量？是否补齐了真实挂载响应式更新单测？
13. **[Context 与轻量样式运行时校验]** Veylo Context 的 `provide` 与 `useXxxContext` 消费是否 100% 留在 `.vue` SFC 层？内部 Context 是否为不可变外层 + 只读 `Ref`/`ComputedRef` 字典（无 `reactive` / `proxyRefs` 裸解构隐患）并由 `createContext` 创建？样式计算是否实现根部视觉依赖缓存且彻底不引入冗余 `tailwind-merge`？
14. **[Nuxt SSR 安全校验]** 是否彻底做到服务端零 DOM/BOM 同步访问、零模块顶层可变全局状态、确定性 `useId`、关闭态浮层惰性挂载、原生 Top Layer 局部主题继承及首屏零 JS 宽度分支？
15. **[图标与全球化校验]** 内置图标是否无 `h()`/JSX 繁琐手写且具备默认/全局/插槽三层替换？日期数字是否走原生 `Intl` 且兼容 `ConfigProvider` 局部作用域与 RTL？
16. **[开发期防呆诊断校验]** 是否为孤立子组件、双轨混传、缺失无障碍标签与非法枚举补齐开发期结构化警告（且生产构建自动剔除）？
