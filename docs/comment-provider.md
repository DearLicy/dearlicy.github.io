# 评论服务切换

支持 `hosted`、`preview`、`worker` 三种模式与两个预定义服务商，不接受任意主机或外部脚本地址。当前仓库的 `comments.config.json` 为 `"provider":"worker"`，正式站加载本站自托管表单；文档中的 `hosted` 仍是无 Worker 时的默认起步方案。安知鱼主题版本、主域名、GitHub 登录由 GitHub 提供、文章链接和既有 Discussions 不变。不要在此文件、Pages 或 GitHub 变量中放令牌或密钥。

- `hosted`：现有 giscus.app 与博客自定义亮暗 CSS。
- `preview`：普通访问仍使用 hosted；只在现有留言板或文章的规范地址临时加 `?comments-preview=1`，在同一标签页预验正式 Worker。使用精确的 `?comments-preview=0` 清除；其他查询参数组合不能开启。首次处理立即去掉控制参数，保留原有 fragment 和规范链接，标签页只在 sessionStorage 记录布尔选择。因此从 OAuth 回到规范地址、PJAX 切页仍接同一家；普通新标签页无此选择。仓库页面、站点地图、搜索与 feed 不发布预览链接。此选择只是显示哪套组件，不是认证、隐藏路径或写入授权；写入权限由 Worker 独立控制。
- `worker`：只连接 `https://dearlicy-comments.dearlicy.workers.dev`，不能指向 canary。使用自托管编辑器的 light/dark 模式。只在既有文章和留言板切换，不改变 repo、Announcements 分类、严格 pathname 或结尾斜线。本模式的静态隐私说明会披露 Cloudflare，并保留直达 GitHub Discussions 的链接。
- 不会在服务失败时自动加载另一套写入组件。文章和 GitHub 链接独立于 Widget。当前文章评论来源仍是 GitHub Discussions；这里不宣称失去所有网络时仍能加载已有评论。
- 评论 Worker 与 CF 节点部署 API（Cloudflare Pages 项目 `dearlicy-edge-kit`）是两套独立服务，地址、用途和凭据互不共用；节点部署工具的 Token 边界见 [`cf-node-launcher.md`](cf-node-launcher.md)。

本地预演（Node 24，已安装 Chromium，按需设置 CHROMIUM_PATH）：

    npm ci
    BLOG_COMMENTS_MODE=hosted npm run build
    BLOG_COMMENTS_MODE=hosted npm run check
    BLOG_COMMENTS_MODE=hosted npm run test:browser
    BLOG_COMMENTS_MODE=preview npm run build
    BLOG_COMMENTS_MODE=preview npm run check
    BLOG_COMMENTS_MODE=preview npm run test:browser
    BLOG_COMMENTS_MODE=worker npm run build
    BLOG_COMMENTS_MODE=worker npm run check
    BLOG_COMMENTS_MODE=worker npm run test:browser

覆盖值只选择模式；同一次构建和检查务必使用同一模式。浏览器测试使用模拟供应方检查宿主集成、主题消息、PJAX 和不可用降级；不能充当外部账号、评论写入或 iOS 实机验证。

需在正式域名上验收时，可先把配置改为 preview 并部署，普通访问不变。在真实 GitHub 登录、首次/既有讨论、访客署名评论和回复、移动浏览器、失败恢复都验收后，再把配置改为 worker 并通过既有 GitHub Actions 部署。回滚时改回 hosted 并重新构建/部署同一静态站点；不要动评论数据或删除讨论。常规 CI 和线上构建均不引入额外环境权限。
