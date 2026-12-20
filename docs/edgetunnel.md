# EdgeTunnel 节点部署

在线入口：[`/lab/edgetunnel/`](https://dearlicy.github.io/lab/edgetunnel/)

这是基于上游 [`0xkaka/cf-node-launcher`](https://github.com/0xkaka/cf-node-launcher)（MIT）改造、以 **EdgeTunnel** 为品牌名的安知鱼主题内嵌工具页。它把 EdgeTunnel 的 Cloudflare Pages 部署、项目恢复、KV 热更新、订阅导出和自定义域名绑定收进博客中的一个页面，不需要自己的 VPS，也不强制绑定自有域名。页面保留博客导航、背景、页脚、亮暗主题与 PJAX，不再作为独立 HTML 文档打开。

节点项目默认名为 `dearlicy-edge-kit`，用户可以自定义名称。工具会通过 Pages 环境变量 `EDGETUNNEL_MANAGED` 与 KV `meta.managed_by` 识别项目归属；同名但并非本工具创建的 Pages 项目不会被覆盖、恢复或写入 KV。

页面本体由 GitHub Pages 静态托管；需要访问 Cloudflare API 的请求由独立的无状态 **Cloudflare Pages Advanced Mode 函数（`_worker.js`）** 转发，和上游在线版的实现方式一致，不使用 `workers.dev` 的独立 Worker。Token 只在用户当前页面内存和单次 HTTPS 请求中出现，不写入仓库、KV、数据库、浏览器存储或应用日志。

## 架构与职责

```text
浏览器（GitHub Pages 上的安知鱼博客内嵌工具页）
  ├─ 本地完成：二维码、Clash / sing-box / Base64 导出、浏览器本地节点测速
  └─ 单次 HTTPS 请求（携带当前页面内存中的 Token）
        │
        ▼
无状态 Cloudflare Pages 函数 `_worker.js`（只做来源校验与 Cloudflare API 转发）
        │
        ▼
Cloudflare 官方 API
  ├─ 用户自己的 Pages 项目（上传 _worker.js 与 robots.txt）
  └─ 用户自己的 Workers KV（meta、优选入口、ProxyIP / 出口配置）
```

| 部分 | 位置 | 职责 |
| --- | --- | --- |
| 工具页 | `source/lab/edgetunnel/index.md` + `source/assets/edgetunnel*` | 作为 Hexo 页面渲染在安知鱼主题内，复用博客导航、背景、页脚、亮暗主题与原生 `.page-title`，采用与分类页、项目页一致的无整页背景框布局、20px 主题卡片与 12px 控件，并支持 PJAX；脚本和二维码生成器全部本地提供 |
| 部署 API | `workers/edgetunnel/` | Cloudflare Pages Advanced Mode `_worker.js`；校验来源、转发 Cloudflare API、检测项目归属、生成部署与恢复结果；无 KV / D1 / R2 绑定 |
| EdgeTunnel 模板 | `workers/edgetunnel/src/edgetunnel_worker.js` | 部署到用户自己 Pages 项目的 Worker 脚本 |
| 构建产物 | `workers/edgetunnel/worker.js`、`pages-dist/_worker.js` | `build.mjs` 生成 API 源码，`build-pages.mjs` 再生成 Pages 直传目录（`_worker.js` + `index.html` + `robots.txt`） |

节点最终运行在**用户自己的 Cloudflare 账户**里。博客只提供页面与 API 转发，不托管用户节点，也不持有用户 Cloudflare 凭据。

## 与上游能力的对应

| 能力 | 在线版处理 |
| --- | --- |
| Token 预填创建链接 | 保留。默认申请 `Account Settings: Read`、`Cloudflare Pages: Edit`、`Workers KV Storage: Edit`；勾选域名选项后追加 `Zone: Read` 和 `DNS: Edit` |
| Token 验证与账户切换 | 保留。校验 Token 状态、读取账户列表、托管域名与已有 Pages 项目 |
| 项目命名与归属检测 | 保留并增强。默认项目名 `dearlicy-edge-kit`，支持用户自定义；部署前通过 `POST /api/inspect-project` 检测项目是否存在、是否由本工具创建 |
| 一键部署 EdgeTunnel | 保留。创建或更新本工具拥有的 Pages 项目、创建 KV 命名空间、写入归属标记和环境变量并直传 `_worker.js`；同名普通 Pages 项目会被拒绝覆盖 |
| 已有项目恢复 | 保留。仅对本工具项目，从 Pages 环境变量和 KV `meta` 恢复 UUID、路径、后台密码、出口配置与订阅 |
| 订阅与导出 | 保留。生成通用订阅、Clash YAML、sing-box JSON、Base64、UUID、二维码，以及 Clash / 小火箭 / v2rayNG 深链 |
| KV 热更新 | 保留。可更新 ProxyIP、SOCKS5 / HTTP 全流量出口、自定义优选入口，以及本地测速后最快的 16 个入口，无需重新部署 Pages |
| 自定义域名 | 保留。为已托管在 Cloudflare 的域名绑定 Pages 域名并创建 CNAME，再检查 `/health` 连通性 |
| 已有节点快捷订阅 | 保留。输入域名与 UUID 即可离线生成订阅和二维码，不读取 Token |
| ProxyIP 快照筛选 | 保留。读取上游定时真探针快照并按地区筛选；页面明确标注共享出口风险 |
| 任意目标端口探测 | **在线版关闭** `POST /api/screen-proxyips`，避免把公共 Pages API 变成端口扫描或 SSRF 入口；需要检测自己的候选列表时，在本机运行上游项目 |
| 边缘节点测速 | **在线版关闭** `POST /api/test-nodes`；节点测速改由浏览器直接发起 HTTPS 可达性探测，更接近用户本地网络 |

本地节点测速并发为 6、单个超时 3.5 秒，使用 `fetch(..., { mode: 'no-cors' })` 只判断请求是否完成，因此可能受 IP 入口证书校验影响。它只是可达性参考，不代表节点协议一定可用；测速由浏览器直接连接节点入口，不经过本站 Pages API，也不携带 Token，但这些入口可以看到用户的网络 IP。

## Token 与隐私边界

- **只在页面内存中保存。** Token 仅存在于当前页面的 JavaScript 状态和密码输入框；刷新页面、点击「重新开始」、离开工具页或点击「仅清除本页内存中的 Token」后即被清空。工具页跟随博客的 `html[data-theme]`，不单独保存主题偏好，也不保存 Token、UUID 或节点配置。
- **不落盘、不记录、不回显。** Pages API 不绑定持久化存储，不记录请求体，错误响应也不会回显 Token。Token 随单次请求经 HTTPS 到达 Pages 函数后，由它放入 `Authorization: Bearer` 请求头转发给 Cloudflare 官方 API。
- **来源白名单。** 所有 `POST /api/*` 都要求允许的 `Origin` 和 JSON 请求体，默认只允许 `https://dearlicy.github.io`；没有通配符 CORS。`GET /api/health` 与订阅生成不读取 Token。
- **域名探测收敛。** `/api/check-domain` 对非 `*.pages.dev` 域名要求提供 Token，并先确认该域名属于指定 Pages 项目，再请求 `/health`，不提供任意主机探测入口。
- **部署完成提醒删除。** 部署成功后页面显示 Token 删除提醒卡，提供与创建 Token 相同的 [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) 官方入口、确认勾选和清除本页内存按钮。删除 Token 只撤销后续管理权限，不会停止已部署的节点。

即使实现不保存 Token，仍建议用独立 Cloudflare 小号部署，并在用完后立即删除一次性 Token。不要把 Token 写进仓库、Issue、聊天截图或浏览器书签。

公开 ProxyIP 是共享出口，只对套了 Cloudflare 的站点生效，且会轮换。它不适合登录银行、支付或高风控账号；需要稳定出口时，应配置自己的 SOCKS5 / HTTP 落地。

## 部署 Pages API

需要 Cloudflare 账号、Node 24 和可用的 Wrangler。首次部署：

```bash
# 从仓库根目录生成并测试 Pages API
node workers/edgetunnel/build.mjs
node workers/edgetunnel/build-pages.mjs
node --test workers/edgetunnel/test/worker.test.mjs

# 登录并部署
cd workers/edgetunnel
npx wrangler login
npx wrangler pages deploy
```

默认名称和地址：

```text
dearlicy-edgetunnel
https://dearlicy-edgetunnel.pages.dev
```

`tools/finalize.mjs` 会把以下元信息注入所有生成页面的 `<head>`，供主题内工具页在直接访问和 PJAX 进入时定位 Pages API：

```html
<meta name="edgetunnel-api" content="https://dearlicy-edgetunnel.pages.dev">
```

修改 Pages 项目名称或绑定自定义域名后，要同步修改 `tools/finalize.mjs` 中的这个地址。Pages API 与评论 Worker 是两个独立部署，地址和凭据互不共用。

Pages 项目的默认环境变量见 `workers/edgetunnel/wrangler.toml`：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ALLOWED_ORIGINS` | `https://dearlicy.github.io` | 允许调用 `POST /api/*` 的来源，多个来源用逗号分隔 |
| `PROXYIP_FEED_URL` | 上游 `proxyip-data` 分支的 `proxyips.json` | 定时真探针 ProxyIP 快照地址 |

如果以后给博客绑定自定义域名，把新来源追加到 `ALLOWED_ORIGINS`；本地调试不要修改线上默认值。

GitHub Actions 只执行构建、生成文件一致性检查和单元测试，不需要、也不持有 Cloudflare 部署凭据。Pages API 上线仍需维护者手动部署一次。

## 本地预览

先构建博客并启动静态服务器：

```bash
npm ci
npm run build
python3 -m http.server 4000 --directory public
```

再启动本地 Pages API，并把本地页面来源加入白名单：

```bash
node workers/edgetunnel/build-pages.mjs
cd workers/edgetunnel
npx wrangler pages dev pages-dist --port 8787 \
  --binding ALLOWED_ORIGINS=https://dearlicy.github.io,http://localhost:4000
```

本地 Pages API 默认监听 `http://localhost:8787`。验证本地接口时，可临时把页面中的 `meta[name="edgetunnel-api"]` 指向本地地址，或使用浏览器测试里的请求拦截；不要把临时地址提交到仓库。来源必须与浏览器地址栏的协议、主机和端口完全一致，使用 `file://` 或 `127.0.0.1` 不会匹配 `http://localhost:4000`。

## 验证命令

```bash
# Pages API 生成与接口契约
node workers/edgetunnel/build.mjs
node workers/edgetunnel/build-pages.mjs
node --test workers/edgetunnel/test/worker.test.mjs

# 博客构建、静态检查与站内导航测试
npm run build
npm run check

# 桌面与手机浏览器测试（本地可设置 CHROMIUM_PATH）
npm run test:browser
```

`tools/check.mjs` 会检查工具页入口、主题导航/页脚/文章容器结构、作用域限定的样式与动画名、Token 创建与删除链接、无第三方脚本、无评论/侧栏/打赏残留，以及前端不持久化 Token。`tools/browser-test.mjs` 使用模拟 Cloudflare API 覆盖主题亮暗切换、PJAX 进入与离开、弹窗 `inert` 清理、Token 隐私、项目归属检测与同名拒绝、部署、KV 热更新、域名绑定、快捷订阅、ProxyIP 筛选、手机布局、正常动画保留和减少动画降级。

## 嵌入与 PJAX 生命周期

- 页面是 `source/lab/edgetunnel/index.md`，由 Hexo 按普通页面渲染；`_config.yml` 不再对工具目录使用 `skip_render`。
- `tools/finalize.mjs` 为工具页添加 `edgetunnel-layout` 与 `edgetunnel-page` 类，保留主题生成的 `.page-title`，并把本地样式、部署 API 元信息和两个 `defer` 脚本注入所有生成页面的 `<head>`。正文首屏使用 `h2`，因此一页只有一个 `h1`。
- 脚本监听 `pjax:send` 与 `pjax:complete`。离开工具页时关闭弹窗、移除 `body.modal-open`、恢复背景 `inert`、清理 Toast 定时器、中止节点探测与 API 请求，并通过 `AbortController` 移除本次挂载的事件监听；重新进入时重新初始化。
- 工具样式只作用于 `#content-inner.layout #page.edgetunnel-page` 与 `#article-container #edgetunnel`（暗色主题同理）；`#page.edgetunnel-page` 按分类页、项目页的打开式布局移除背景、边框、阴影、圆角与内边距，内容直接铺在站点背景上，不另建独立视觉壳。动画 keyframes 统一使用 `edgetunnel-` 前缀，避免污染主题其他页面；唯一全局规则是弹窗滚动锁 `body.modal-open`。

## 常见问题

**页面显示「部署 API 离线」怎么办？**

说明浏览器无法访问 Pages API 的 `/api/health`。常见原因是 Pages 项目尚未部署、网络被拦截或默认地址与页面元信息不一致。离线时页面仍可使用「已有节点 · 生成订阅」、配置导出和二维码，但不能验证 Token 或部署新节点。

**提示 Token 权限不足或无法读取账户？**

确认创建的是「账户（Account）」类别的 API Token，而不是「用户（User）」类别，并包含 `Account Settings: Read`、`Cloudflare Pages: Edit`、`Workers KV Storage: Edit`。绑定自定义域名还需要 `Zone: Read` 和 `DNS: Edit`。刚登录 Cloudflare 后若令牌页为空白，切回工具页重新点击创建按钮。

**提示同名 Pages 项目已存在？**

可以点击「检测项目」。如果是本工具之前创建的节点项目，可以直接恢复订阅或继续更新；如果同名项目是普通 Pages 站点，工具会拒绝覆盖、恢复和 KV 写入。此时请换一个项目名。项目名默认是 `dearlicy-edge-kit`，只允许小写字母、数字和连字符，长度 3 到 58 位，且不能以连字符开头或结尾。

**部署 Pages API 时提示项目被拦截怎么办？**

如果 Cloudflare 返回 `8000119 Your Pages project has been blocked. Contact abusereply@cloudflare.com.`，说明平台已对当前 Pages 项目启用 Abuse 限制，需要按提示联系 Cloudflare Abuse 处理。不要通过改名、重建项目或混淆代码绕过限制；上游项目也建议为这类工具使用独立的 Cloudflare 账号隔离风险。

**刚部署或刚绑定域名，检测还不通？**

Pages 首次部署、DNS 记录和证书签发需要时间，通常等待 30 秒到 3 分钟再测。自定义域名必须先作为站点托管在同一个 Cloudflare 账户下；工具会尝试自动创建 CNAME。

**本地测速显示超时，但客户端能用？**

浏览器测速只是 HTTPS 可达性探测，IP 入口可能因证书校验失败显示超时，不代表节点协议不可用。请以客户端实际导入后的连接结果为准。测速请求由浏览器直接访问节点入口，会暴露你的网络 IP，但不经过本站 Pages API。

**删除 Token 后节点会停吗？**

不会。删除 Token 只撤销后续调用 Cloudflare API 的管理权限；已部署的 Pages 项目、KV 和节点继续运行。想彻底下线，请到 Cloudflare 控制台删除对应的 Pages 项目和 KV 命名空间。

**页面会保存我的 Token 吗？**

不会。Token 只在当前页面内存和单次请求中使用，刷新、重新开始或点击清除按钮即消失；Pages API 不持久化、不记录请求体。仍建议每次使用一次性 Token，并在部署完成后立即删除。

## 维护与许可

- 修改 `workers/edgetunnel/src/` 后必须重新运行 `node workers/edgetunnel/build.mjs` 和 `node workers/edgetunnel/build-pages.mjs`，并提交更新后的 `worker.js`。
- 上游项目为 MIT License，许可证和改造说明见 `workers/edgetunnel/LICENSE.upstream` 与 `workers/edgetunnel/THIRD_PARTY_NOTICES.md`。
- 页面样式规范见 [`docs/appearance.md`](appearance.md)，隐私说明见 [`source/privacy/index.md`](../source/privacy/index.md)，Pages API 接口细节见 [`workers/edgetunnel/README.md`](../workers/edgetunnel/README.md)。
