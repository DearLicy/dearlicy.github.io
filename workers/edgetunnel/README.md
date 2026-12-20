# DearLicy EdgeTunnel Pages API

博客工具页 `/lab/edgetunnel/` 的无状态 Cloudflare API 转发服务。页面静态托管在 GitHub Pages；API 与上游在线版一致，部署为 **Cloudflare Pages Advanced Mode 函数（`_worker.js`）**，不使用 `workers.dev` 的独立 Worker。

上游能力来自 [0xkaka/cf-node-launcher](https://github.com/0xkaka/cf-node-launcher)（MIT），本目录保留其许可证与改造说明。

完整架构、在线能力边界、部署步骤与排障见 [`docs/edgetunnel.md`](../../docs/edgetunnel.md)。

## 安全边界

- **不收集 Token**：Token 仅存在于用户当前页面内存和单次 HTTPS 请求体中，不写入 KV、日志、localStorage、sessionStorage 或 URL。
- **不保存 Token**：部署完成后，页面会提醒用户前往 [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) 删除本次创建的一次性 Token；删除不会影响已部署节点。
- **严格识别项目归属**：默认节点项目名为 `dearlicy-edge-kit`，也支持自定义。部署时会写入 `EDGETUNNEL_MANAGED=dearlicy-edgetunnel-v1` 与 KV `meta.managed_by=dearlicy-edgetunnel`；同名但并非本工具创建的 Pages 项目会被拒绝覆盖、恢复和热更新。
- **来源白名单**：`ALLOWED_ORIGINS` 默认只允许 `https://dearlicy.github.io`，所有 `POST /api/*` 都会校验 `Origin`。
- **在线版收敛高风险能力**：
  - `/api/screen-proxyips` 关闭任意目标端口探测，避免 SSRF / 端口扫描滥用；页面使用上游定时真探针快照 `/api/auto-hunt-proxyips`。
  - `/api/test-nodes` 关闭边缘测速；节点测速改由浏览器本地发起 HTTPS 可达性探测，不经过 Pages API。
- **域名探测限制**：`/api/check-domain` 只探测 `*.pages.dev` 或经 Cloudflare API 确认属于指定 Pages 项目的自定义域名。
- **无持久化数据**：Pages API 不绑定 KV、D1 或 R2，也不记录请求体。每个请求独立处理。

公开 ProxyIP 属于共享出口，仅对套 Cloudflare 的站点生效；请使用独立 Cloudflare 小号部署，不要用于登录银行、支付或高风控账号。

## 目录

| 文件 | 用途 |
| --- | --- |
| `src/worker.template.js` | Pages API 源码模板，包含 API 转发、部署、恢复、KV 热更新、域名绑定与代理快照筛选 |
| `src/edgetunnel_worker.js` | 部署到用户 Pages 项目的 EdgeTunnel 核心脚本 |
| `src/endpoints.json` | 30 个默认优选入口 |
| `build.mjs` | 将模板、EdgeTunnel、入口和 robots 占位符替换后生成 `worker.js` |
| `build-pages.mjs` | 生成 `pages-dist/`，包含 `_worker.js`、`index.html` 和 `robots.txt` |
| `worker.js` | 生成的 API 源码，也是 `pages-dist/_worker.js` 的来源 |
| `test/worker.test.mjs` | 不访问真实 Cloudflare 的接口契约与安全边界测试 |
| `wrangler.toml` | Pages 项目名称、构建目录、兼容日期和默认环境变量 |

修改 `src/` 后必须重新构建：

```bash
node workers/edgetunnel/build.mjs
node workers/edgetunnel/build-pages.mjs
node --test workers/edgetunnel/test/worker.test.mjs
```

Pages 工作流会执行上述构建、`worker.js` 生成一致性检查和测试，但不会自动部署 API；上线仍需维护者使用自己的 Cloudflare 账号部署。

## 部署

需要 Cloudflare 账号，并登录 Wrangler：

```bash
cd workers/edgetunnel
npx wrangler login
npx wrangler pages deploy
```

CI 或非交互环境可使用 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`，不要把凭据写入仓库。默认 Pages 项目名称：

```text
dearlicy-edgetunnel
```

默认地址：

```text
https://dearlicy-edgetunnel.pages.dev
```

`tools/finalize.mjs` 会把以下元信息注入每个生成页面的 `<head>`，供主题内工具页在直接访问和 PJAX 进入时定位 Pages API：

```html
<meta name="edgetunnel-api" content="https://dearlicy-edgetunnel.pages.dev">
```

如果更换 Pages 项目名称或绑定自定义域名，请同步修改 `tools/finalize.mjs` 中的该地址。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `ALLOWED_ORIGINS` | `https://dearlicy.github.io` | 允许调用 POST API 的页面来源，多个来源用逗号分隔 |
| `PROXYIP_FEED_URL` | 上游 `proxyip-data` 分支的 `proxyips.json` | 定时真探针快照地址 |

本地预览博客时，可将本地地址加入白名单：

```bash
node workers/edgetunnel/build-pages.mjs
cd workers/edgetunnel
npx wrangler pages dev pages-dist --port 8787 \
  --binding ALLOWED_ORIGINS=https://dearlicy.github.io,http://localhost:4000
```

上线时保持只允许 `https://dearlicy.github.io`。如未来绑定自定义博客域名，再在 Pages 项目的环境变量中追加允许来源。

## API 概览

| 方法与路径 | 是否读取 Token | 说明 |
| --- | --- | --- |
| `GET /api/health` | 否 | 健康检查，返回运行模式、版本和默认入口数量 |
| `GET /api/sub` | 否 | 根据 host、UUID、WS 路径生成 Clash / sing-box / Base64 订阅 |
| `POST /api/verify-token` | 是 | 校验 Token 并读取账户、DNS 权限、托管域名与已有项目 |
| `POST /api/list-projects` | 是 | 切换账户后读取 Pages 项目列表 |
| `POST /api/inspect-project` | 是 | 检测项目是否存在、是否由本工具创建，并返回归属类型与原因 |
| `POST /api/deploy` | 是 | 仅创建或更新本工具拥有的 Pages 项目、KV、环境变量并上传 EdgeTunnel |
| `POST /api/recover-pages` | 是 | 仅从本工具创建的 Pages 项目恢复订阅与配置 |
| `POST /api/update-kv-config` | 是 | 校验项目归属后热更新 ProxyIP、SOCKS5/HTTP 出口、自定义优选入口 |
| `POST /api/bind-domain` | 是 | 校验项目归属后绑定自定义域名并自动建 CNAME |
| `POST /api/check-domain` | 视域名而定 | 检查节点 `/health` 可达性；非 `pages.dev` 需 Token 确认项目归属 |
| `POST /api/quick-sub` | 否 | 为已有节点离线生成订阅、二维码与深链 |
| `POST /api/auto-hunt-proxyips` | 否 | 按地区读取上游定时真探针 ProxyIP 快照 |
| `POST /api/screen-proxyips` | 否 | 在线版禁用，返回安全说明 |
| `POST /api/test-nodes` | 否 | 在线版禁用，改由浏览器本地探测 |

所有 `POST` 接口均要求 `Content-Type: application/json` 和允许的 `Origin`。错误响应不会回显请求中的 Token。

## 测试覆盖

`test/worker.test.mjs` 使用模拟的 Cloudflare API 验证：

- CORS 预检与来源拒绝；
- Token 只发送给 Cloudflare API、响应与错误不泄露 Token；
- 健康检查、订阅生成、Token 校验、项目归属检测、默认与自定义项目名、部署、恢复、KV 热更新、域名绑定、连通性检测；
- 同名普通 Pages 项目拒绝覆盖、恢复和 KV 写入；
- 快捷订阅与 ProxyIP 快照筛选；
- 在线版关闭任意端口探测和边缘测速；
- 自定义域名探测的归属校验。

## 许可

上游项目为 MIT License，原许可证见 `LICENSE.upstream`，改造说明见 `THIRD_PARTY_NOTICES.md`。
