# 功能清单与边界

| 模块 | 本站配置 / 验证方式 |
|---|---|
| 首页与导航 | 官方 AnZhiYu 卡片、桌面 / 手机抽屉菜单、顶部站点切换、本地全文搜索、PJAX 和响应式布局。首页推荐在原生 TodayCard 上展示果幕与 JMora 两个真实项目，并保留文章推荐、站点短记与分类筛选。 |
| 阅读 | 文章目录、标题锚点、代码高亮及复制、字数 / 阅读时间、上下篇、相关文章、阅读模式、明暗与繁简切换；长文中的 Mermaid 和 KaTeX 按需加载。 |
| TDK 与机器可读 | 站点完整名称为 **DearLicy - 项目、技术教程与实用工具**；构建后统一补齐每页 title、description、keywords、canonical、robots、Open Graph、Twitter Card、文章发布/修改时间、标签与 JSON-LD。`llms.txt` 与 `llms-full.txt` 在每次构建时从公开 HTML 自动生成，不包含 noindex 页面或草稿。 |
| 索引与传播 | 按时间归档、分类与标签索引、本地全文搜索、Atom、RSS 2.0、`feed.xml` 别名、sitemap、`robots.txt`、404，以及每篇文章的 Markdown 副本、`llms.txt` 完整索引与 `llms-full.txt` 完整正文。 |
| 内容栏目 | 三篇文章、项目索引与果幕 / JMora 两个独立详情页、关于、站点短记、友人帐、朋友圈、留言板、隐私说明、[Grok Bot 交互实验室](/lab/grokbot/) 和 [EdgeTunnel 节点部署](/lab/edgetunnel/)。 |
| 发布与资产 | GitHub 仓库管理文章、配置、工具页与媒体；GitHub Actions 构建、静态检查、浏览器测试并部署 GitHub Pages，不使用自建服务器。 |
| 阅读动效 | 默认完整播放 PJAX 页面切换、卡片悬停与转场、项目封面轮播和页脚 Grok Bot 待机动画；仅在系统主动开启 `prefers-reduced-motion` 辅助功能时降级，离屏或后台标签页暂停页脚动画。文章与项目图片支持本地放大，不同时启用竞争灯箱。 |
| 互斥选项 | 使用本地搜索而非 Algolia / DocSearch；使用 medium-zoom 而非 Fancybox；首页采用原生 TodayCard 结构并仅加入两个真实项目；项目轮播不叠加第二个轮播库；不同时启用竞争评论系统或数学引擎。 |
| 讨论 | 每篇文章和 `/comments/` 加载本站自托管 Giscus 表单，按 pathname 严格匹配本仓库 `Announcements` 分类，评论、回复和反应仍保存在 GitHub Discussions。支持 `hosted`、`preview`、`worker` 三种模式，当前仓库配置为 `worker`；首页、分类和其他资料页不加载评论，嵌入失败时保留真实讨论区链接。仓库 `giscus.json` 只允许默认 Pages 域名。 |
| 友链与朋友圈 | 友人帐通过 GitHub Issue 表单收集申请，Actions 抓取公开站点元信息并生成待审预览，人工批准后才写入仓库；每周巡检只报告异常，不自动下架。朋友圈页面与 RSS / Atom 读取框架已存在，当前 `friend-circle.json` 为空，因此展示真实空态，不编造动态。 |
| EdgeTunnel 节点部署 | `/lab/edgetunnel/` 将上游 `cf-node-launcher` 的部署、恢复、KV 热更新、域名绑定、订阅导出、二维码、快捷订阅与 ProxyIP 快照筛选集成到安知鱼主题内的博客工具页，复用博客导航、背景、页脚、亮暗主题、原生页面标题与 PJAX，并采用与分类页、项目页一致的无整页背景框布局、20px 主题卡片与 12px 控件。默认项目名 `dearlicy-edge-kit`，支持自定义和项目归属检测；同名普通 Pages 项目不会被覆盖。Token 仅存当前页面内存，由与上游一致的无状态 Cloudflare Pages 函数（`_worker.js`）转发到 Cloudflare API；部署完成后提醒并给出官方入口删除 Token。详见 [`docs/edgetunnel.md`](edgetunnel.md)。 |
| 需要内容或账号 | 设备清单、番剧与个人音乐未开启；打赏仅使用站主提供的微信 / 支付宝收款码，并通过主题原生中控台和文章入口打开。广告、访问统计、访客画像、AI 摘要、在线 IM、对象存储未接通，不使用示例密钥。静态页面不代管 GitHub 用户或邮箱。 |

静态构建固定所有直接依赖，核心库、图片和图标本地提供。不可用的第三方写入服务不应阻止现有文章显示。构建后处理详见 `tools/finalize.mjs`：只处理上游硬编码 CDN、示例收款卡、空态与可访问性，不替换主题模板。

## 评论与讨论

评论界面保留安知鱼 1.7.1 的标题、图标与定位。`worker` 模式下，浏览器从独立评论 Worker 加载自托管 Giscus 表单，继续使用 GitHub 官方授权和 GitHub Discussions 存储；亮暗主题通过 Giscus 官方 `data-theme` 配置。评论 Worker 与节点部署 Pages API 相互独立，不共享存储或凭据。切换、验收和回滚见 [`docs/comment-provider.md`](comment-provider.md)。

## 首页对照清单

以作者运营的 [Hexo 参考站](https://hexo.anheyu.com/) 为准。它的导航将 [作者博客](https://blog.anheyu.com/) 另列为外链；二者不要混作同一个前端。对照的是参考站实际页面与[本站锁定的上游源码](https://github.com/anzhiyu-c/hexo-theme-anzhiyu/tree/c0595c105794a008482cc28c8f4ca0126f4ded53)，不复制样文、署名、肖像和收款信息。

| 参考站区块 | 本站处理 |
| --- | --- |
| 头像开屏、PJAX 出入场 | 原版 fullpage-loading，使用李初一的本地头像，随实际加载完成淡出，不加等待时间。慢资源有可视超时，系统主动开启减少动态效果或禁用脚本时不遮挡文章。 |
| 即刻短记位于第一行 | 保留原模板顺序：短记 → 项目推荐 → 分类标签与文章卡片，短记只展示本站真实条目。 |
| 随便逛逛、倾斜图标带、三个分类入口 | 保留原版标签与动画，用本站本地图标，分类对应技术教程、项目推荐、AI 相关。 |
| TodayCard、更多推荐 | 使用上游 banner 模板渲染大图与真实文章小卡；上层项目封面轮播果幕 / JMora，可手动前后、触摸与首尾循环。按钮可用键盘操作，焦点 / 悬停和系统辅助功能开启时暂停自动切换。 |
| 侧栏、文章索引 | 恢复原版作者卡问候语、更新时间；侧栏仅桌面显示。移动端仍可看项目推荐及文章。分类标签不跳整页，保留主题主色与 20px 圆角。 |
| 内容与服务边界 | 推荐、分类和短记数量以本站真实数据为准，不为凑足演示数量制造文章。云盘、音乐账号、番剧资料、他人捐赠账号和远程朋友圈聚合不照搬；不开访客画像或无数据的展示模块。 |

## 工具实验室

站点有两个工具入口，呈现方式不同：

- `/lab/grokbot/`：无第三方依赖的 Grok Bot 图标交互实验室，使用独立完整文档，不套用 Hexo 主题、PJAX、评论或打赏 UI；展示球面眼孔投影、轮廓凸包、表情与关键帧，可嵌入教程或独立打开。
- `/lab/edgetunnel/`：安知鱼主题内的 EdgeTunnel 节点部署工具页，导航入口位于顶部「工具」组与「探索」菜单，同标签打开并支持 PJAX。页面保留博客导航、背景、页脚、亮暗主题、原生 `.page-title`、主题变量、20px 主题卡片与 12px 控件，采用与分类页、项目页一致的无整页背景框布局，并与评论区和侧栏隔离；前端样式与逻辑全部本地提供，不加载第三方 CDN 脚本，二维码由本地零依赖 SVG 生成器绘制。在线版保留部署、恢复、自定义项目名与归属检测、KV 热更新、自定义域名、快捷订阅和 ProxyIP 定时快照筛选；任意目标端口扫描和边缘节点测速在在线版关闭，节点测速改为浏览器本地 HTTPS 探测。

完整架构、Token 隐私边界、Pages API 部署和常见问题见 [`docs/edgetunnel.md`](edgetunnel.md)、[`workers/edgetunnel/README.md`](../workers/edgetunnel/README.md) 与 [`source/privacy/index.md`](../source/privacy/index.md)。
