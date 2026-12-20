# 李初一的博客

[访问博客](https://dearlicy.github.io/) · [功能清单](docs/features.md) · [Actions](https://github.com/DearLicy/dearlicy.github.io/actions)

从空仓库构建的 Hexo + 官方 AnZhiYu 博客，配合 GitHub Pages、GitHub Discussions、独立 Cloudflare Worker 与静态工具单页。上游稳定版本为 [1.7.1](https://github.com/anzhiyu-c/hexo-theme-anzhiyu/releases/tag/1.7.1)，锁定到提交 `c0595c105794a008482cc28c8f4ca0126f4ded53`。未复制旧站或修改 `node_modules`，个人配置与内容分别位于 `_config.anzhiyu.yml` 和 `source/`。

## 文档导航

| 文档 | 内容 |
| --- | --- |
| [`docs/features.md`](docs/features.md) | 站点功能、互动能力、服务边界与工具实验室对照 |
| [`docs/cf-node-launcher.md`](docs/cf-node-launcher.md) | CF 节点部署工具的架构、Token 隐私、在线能力边界、部署、排障与本地验证 |
| [`docs/appearance.md`](docs/appearance.md) | 博客与工具页的配色、排版、卡片、动效、响应式与无障碍规范 |
| [`docs/comment-provider.md`](docs/comment-provider.md) | 评论服务的 `hosted` / `preview` / `worker` 切换、验收与回滚 |
| [`docs/friend-links.md`](docs/friend-links.md) | 友链申请、自动抓取预览、人工审核与失联复核 |
| [`docs/grokbot-shape-and-motion.md`](docs/grokbot-shape-and-motion.md) | Grok Bot 图标几何、页脚动画与减少动态策略 |
| [`workers/cf-node-launcher/README.md`](workers/cf-node-launcher/README.md) | 部署 API Worker 的环境变量、接口表、测试与许可 |

## 目录结构

| 路径 | 用途 |
| --- | --- |
| `source/_posts/` | Markdown 教程与项目文章；媒体放在 `source/art/` |
| `source/_data/` | 关于、站点短记、友人帐、朋友圈订阅与公开 GitHub 快照 |
| `source/lab/grokbot/` | 无依赖的 Grok Bot 交互实验室，可嵌入教程或被独立打开 |
| `source/lab/cf-node-launcher/` | CF 节点部署独立单页，由 `skip_render` 原样复制，不经过主题后处理 |
| `workers/cf-node-launcher/` | 无状态部署 API Worker、EdgeTunnel 模板、生成产物与测试 |
| `tools/` | 构建后处理、评论切换、静态检查、浏览器测试与友链审核 |
| `.github/workflows/` | Pages 构建验证与部署、友链申请审批、友链巡检 |

## 内容发布

新增 Markdown 到 `source/_posts/`，参考现有文章或 `scaffolds/post.md`；叙事、发布日期、分类、标签、封面均可独立修改。媒体放在 `source/art/`。维护者通过 GitHub 网页编辑或 Git 提交，无公开后台密码或部署凭据。工作流只部署通过静态检查和桌面 / 手机浏览器测试的 `main` 提交。

## 本地复现

使用 Node 24。首次安装依赖并构建：

```bash
npm ci
npm run build
npm run check
npx playwright install chromium
npm run test:browser
```

macOS 等环境若使用系统浏览器，可通过 `CHROMIUM_PATH` 指定可执行文件。生成结果在 `public/`，可用 `python3 -m http.server 8000 --directory public` 或任意静态文件服务器查看。

升级依赖时，有意识地更改精确版本并审查锁文件与主题差异，再跑全套测试。原主题许可证为 GPL-3.0；[上游源码](https://github.com/anzhiyu-c/hexo-theme-anzhiyu)。

## 工具与 Worker

CF 节点部署工具位于 `/lab/cf-node-launcher/`，源码在 `source/lab/cf-node-launcher/`。它使用独立完整文档，由 `_config.yml` 的 `skip_render` 原样复制到 `public/`，并在 `tools/finalize.mjs` 与 `tools/reading-formats.mjs` 中跳过主题后处理。入口配置在 `_config.anzhiyu.yml` 的顶部「工具」组与「探索」菜单。

部署 API 位于 `workers/cf-node-launcher/`，是与评论 Worker 分开的无状态 Cloudflare Worker。Token 只随单次请求从页面内存转发到 Cloudflare API，不保存、不记录；页面在部署完成后提醒用户前往 Cloudflare 官方令牌页删除一次性 Token。完整说明见 [`docs/cf-node-launcher.md`](docs/cf-node-launcher.md)。

```bash
# 重新生成、检查生成文件并测试 Worker
node workers/cf-node-launcher/build.mjs
git diff --exit-code -- workers/cf-node-launcher/worker.js
node --test workers/cf-node-launcher/test/worker.test.mjs

# 部署 Worker（需先完成 wrangler login 或配置 CI 凭据）
cd workers/cf-node-launcher
npx wrangler deploy --config wrangler.toml
```

默认 Worker 地址为 `https://dearlicy-cf-node-launcher.dearlicy.workers.dev`，与 `source/lab/cf-node-launcher/index.html` 的 `meta[name="cf-launcher-api"]` 对应。GitHub Actions 会构建并测试 Worker，但不会自动部署它；Worker 上线需维护者使用自己的 Cloudflare 账号执行一次。
