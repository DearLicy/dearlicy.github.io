---
aside: false
title: 隐私与评论
comments: false
---

## 阅读本站
文章、项目说明、工具页和搜索索引均为静态文件，由 GitHub Pages 提供。站内搜索在浏览器本地运行。本站没有接入广告或额外的访问统计服务。

## 参与讨论
文章和留言板使用 [giscus](https://giscus.app/zh-CN) 加载 GitHub Discussions。查看评论时，浏览器会连接 giscus 和 GitHub；点击登录后，由你自行决定是否授权。本站不会读取你的 GitHub 密码，也没有独立的用户或邮箱数据库。

发布的评论、回复和表情会保存在[本站公开的 GitHub Discussions](https://github.com/DearLicy/dearlicy.github.io/discussions)。请勿提交私人联系方式或其他不希望公开的信息。管理参与记录和通知，请使用自己的 GitHub 账号。若不想加载评论或嵌入不可用，仍可正常阅读文章并访问原讨论区。

## 文章来源
文章可通过原文链接引用。整篇转载、图片再发布等用途请通过讨论区联系；第三方软件与主题的许可由各自的上游项目说明。

## 节点部署工具

工具页 `/lab/cf-node-launcher/` 是由 GitHub Pages 提供的静态页面。只有你主动打开该页面时，浏览器才会连接本站自托管的无状态 Cloudflare Worker（`dearlicy-cf-node-launcher.dearlicy.workers.dev`）检查接口状态；健康检查不携带 Token。页面只在本机 `localStorage` 保存亮暗主题偏好，不保存 Token、UUID 或节点配置。

使用一键部署、恢复项目、热更新 KV 或绑定域名时，你粘贴的 Cloudflare API Token 仅保留在当前页面内存中，并随单次 HTTPS 请求发送给该 Worker，再由 Worker 转发到 Cloudflare 官方 API。本站不会将 Token 写入 localStorage、sessionStorage、URL、KV、数据库或访问日志，也不会在错误信息中回显 Token。刷新页面、点击「重新开始」或「仅清除本页内存中的 Token」后，页面内存中的 Token 即被清空。部署完成后，请按页面提示前往 [Cloudflare API Tokens](https://dash.cloudflare.com/profile/api-tokens) 删除本次创建的一次性 Token；删除 Token 不会影响已部署节点继续运行。

快捷订阅与 ProxyIP 快照筛选不需要 Token。本地节点测速会由你的浏览器直接向所选节点入口发起 HTTPS 可达性请求，这些入口可能看到你的网络 IP；该测速不经过本站 Worker。公开 ProxyIP 是共享出口，仅适合一般浏览，请勿用于登录银行、支付或高风控账号。

完整实现、在线版关闭的能力和常见问题见 [CF 节点部署工具说明](https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/cf-node-launcher.md)。
