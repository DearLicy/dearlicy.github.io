# 站点外观与排版

## 主题与色彩

博客沿用 AnZhiYu 1.7.1 的卡片结构与系统字体栈，不引入额外 UI 框架。亮色主色为 `#0a0a0c`，暗色主色为 `#454548`；正文与次要信息通过 `--anzhiyu-fontcolor`、`--anzhiyu-secondtext` 和卡片边框建立层级。页面级样式集中在 `source/assets/`，通过 `tools/finalize.mjs` 注入，避免覆盖主题模板。

工具页 `/lab/cf-node-launcher/` 按博客正文页面设计，不另起独立应用壳，也不添加整页背景框：

- 与分类页、项目页一致，工具页移除 `#page` 的背景、边框、阴影、圆角与内边距，让原生 `.page-title` 和正文直接铺在博客背景上；标题字号与留白沿用站内打开式页面。
- 内容卡片、流程卡与步骤导轨使用 `--anzhiyu-secondbg`、`--anzhiyu-fontcolor`、`--anzhiyu-secondtext` 与 `--anzhiyu-card-border`，亮暗模式由 `html[data-theme]` 统一驱动。
- 主要操作沿用 `--anzhiyu-main` 与 `--anzhiyu-lighttext`，渐变和柔光仅作局部点缀；工具页不单独保存主题偏好，也不保存 Token、UUID 或节点配置。

工具专属样式只作用于 `#content-inner.layout #page.cf-node-launcher-page` 与 `#article-container #cf-launcher`（暗色主题同理），不会改写博客其他页面；唯一全局规则是弹窗打开时的 `body.modal-open` 滚动锁。

## 排版与布局

- **字体**：工具页继承博客正文的中文字体设置，不单独声明另一套正文家族；代码与数字使用等宽字体栈。
- **字号与行高**：工具页正文基准 16px / 1.8，导语约 15.5px / 1.85，区域标题使用 `clamp()` 自适应，辅助说明保持在 11.5–13px 并保证对比度。
- **容器与留白**：工具内容铺满 `#article-container` 的博客正文宽度，沿用 `#content-inner` 的响应式留白；不再设置独立应用容器或白色页面背景框。卡片、流程卡、状态条和步骤导轨统一使用 12px 圆角、主题细边框与柔和阴影，主要按钮使用 10px 圆角。
- **响应式**：主要断点为 980px、720px 和 460px。桌面采用左右分栏，平板转为单列，手机端卡片内边距收紧、操作按钮换行；390px 视口不允许出现横向滚动。
- **主题内嵌与 PJAX**：工具页由 `source/lab/cf-node-launcher/index.md` 作为 Hexo 页面渲染，复用博客导航、背景、页脚、亮暗主题、原生页面标题与 PJAX；页面主标题保留在主题的 `.page-title` 中，正文首屏使用 `h2`，避免重复的一级标题。样式和脚本位于 `source/assets/cf-node-launcher.css`、`source/assets/cf-node-launcher.js` 和 `source/assets/cf-node-launcher-qrcode.js`。`tools/finalize.mjs` 为页面添加布局类，并向所有生成页注入样式、部署 API 元信息和延迟脚本；站内入口同标签打开，不使用 `target="_blank"` 或 `data-no-instant`。

## 动效

- 首页项目封面使用原生 Swiper 轮播，支持触摸、键盘按钮、循环切换与减少动画暂停。
- 卡片悬停使用轻微上浮和阴影变化；工具页保留首屏与卡片入场 `cf-launcher-rise-in`、步骤切换 `cf-launcher-panel-in`、弹窗 `cf-launcher-fade-in` 与 `cf-launcher-modal-in`、状态光点 `cf-launcher-pulse-dot`、流程连线 `cf-launcher-flow-travel`、渐变标题与流程顶部 `cf-launcher-gradient-shift`，以及缓慢漂移的柔光 `cf-launcher-bloom-drift`。所有工具动画 keyframes 均带 `cf-launcher-` 前缀，且不使用影响阅读的大幅动画。
- 默认模式下完整保留上述动画，不为普通访问削弱动效。只有系统主动开启 `prefers-reduced-motion: reduce` 辅助功能时，才关闭工具页的漂移、光点、渐变与过渡动画，并暂停首页轮播和页脚动画；内容与交互保持可用。
- 页脚 Grok Bot 是 [GrokBot 解剖品牌图形](https://grokbot.yin.wiki/design-system/brand.svg) 的本地改编，采用 [球面眼孔投影与独立待机片段](grokbot-shape-and-motion.md)，不读取鼠标位置，离屏或后台标签页停止刷新，减少动画时保留静态图标。按钮仍负责返回顶部。

## 交互与无障碍

- 工具页保留博客导航与键盘访问，提供可见焦点环、语义化标题、表单标签、`aria-live` 状态提示与 `aria-current` 步骤指示。
- 弹窗打开时工具主体、博客导航、页脚、侧栏和悬浮控件设为 `inert`，焦点限制在弹窗内；支持 `Escape` 关闭并把焦点还给触发按钮。PJAX 离开时恢复背景 `inert` 并解除 `body.modal-open` 滚动锁。
- 状态不只用颜色区分：API 状态、测速延迟、ProxyIP 等级和 Token 提醒都同时提供文字或图标。
- 打赏收款码只在 `_config.anzhiyu.yml` 配置一次，关于页和文章入口打开同一个原生 AnZhiYu 中控台；二维码保留原图白边，弹层支持键盘关闭并跨 PJAX 工作。
