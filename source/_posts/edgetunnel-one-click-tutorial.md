---
title: 零 VPS 部署 Cloudflare 节点：EdgeTunnel 一键部署图文教程
date: 2026-12-21 05:50:00
toc: true
comments: true
categories:
  - 技术教程
tags:
  - EdgeTunnel
  - Cloudflare Pages
  - Workers KV
  - 节点部署
  - ProxyIP
description: 从创建一次性 Cloudflare API Token 开始，用博客内嵌的 EdgeTunnel 工具把节点一键部署到自己的 Cloudflare Pages，包含项目检测、订阅导入、二维码、KV 热更新、ProxyIP 筛选、自定义域名，以及部署后立即删除 Token 的完整图文教程。
cover: /art/edgetunnel-tutorial/cover.jpg
top_img: /art/edgetunnel-tutorial/header.jpg
---

昨天刷到 [@0xjackkk 的这篇推文](https://x.com/0xjackkk/status/2134580475738095822)，核心其实就一句话：**不用买 VPS，也不用先买域名，把 EdgeTunnel 部署到自己的 Cloudflare 账号，再把订阅导进客户端。**

这个思路很适合做成博客里的内嵌工具。我把上游项目 [cf-node-launcher](https://github.com/0xkaka/cf-node-launcher) 按本站的安知鱼主题重新做了一遍，入口在 [EdgeTunnel 节点部署](/lab/edgetunnel/)：和博客共用导航、背景、页脚与亮暗主题，不是另一个独立站点。整个流程可以压缩成 3 步——**创建一次性 Token → 一键部署 → 导入订阅**，最后再把 Token 删掉。

这篇把每一步拆开讲清楚，并标出容易踩坑的地方。工具界面里的域名、UUID、密码和 IP 都是演示数据；Cloudflare 控制台截图来自真实页面，但不会展示任何 Token 明文。

<!-- more -->

## 一、先看全貌：3 步，约 3 分钟

| 步骤 | 你要做什么 | 工具帮你做什么 |
| --- | --- | --- |
| 1. 连接账号 | 在 Cloudflare 创建一个一次性 API Token | 打开预填页，自动带入名称和 3 项最小权限 |
| 2. 创建节点 | 确认项目名，点击「一键部署」 | 创建 Pages 项目、KV 命名空间，上传 `_worker.js` 并写入配置 |
| 3. 导入订阅 | 复制订阅、扫码，或点客户端一键导入 | 生成通用订阅、Clash YAML、sing-box JSON、Base64、UUID 和二维码 |

开始之前只需要准备三样东西：

- 一个 **Cloudflare 账号**，建议专门注册一个免费小号，不要用存放主站或重要业务的主力账号；
- 一个现代浏览器；
- 一个你常用的客户端，例如 Clash Verge / Mihomo、sing-box、小火箭或 v2rayNG。

不需要 VPS，不需要先买域名，也不需要在本机安装 Python 或运行任何脚本。

![EdgeTunnel 工具页：与博客共用导航、背景和主题](/art/edgetunnel-tutorial/tool-hero.jpg)
*图：本站内嵌的 EdgeTunnel 工具页。它不是独立站点，而是安知鱼博客里的一个普通页面。*

## 二、开始前，先说清楚三个边界

**第一，建议用独立的 Cloudflare 免费小号。** 这不是客套：节点会运行在你自己的账号下，Pages、KV 和域名权限都在这个账号里。和小号隔离，后续清理、迁移或遇到平台限制时都更省心。

**第二，公开 ProxyIP 是共享出口。** 上游的定时真探针池和工具里的「一键自动淘家宽」都只是从公开候选里筛选，不能等同于「独享静态家宽」。它适合日常查资料、看视频或当备用节点，**不要用来登录银行、支付、Wise、PayPal 或主力高风控账号**。需要稳定独享出口时，应该配置自己的 SOCKS5 / HTTP 落地。

**第三，平台规则仍然适用。** 如果 Cloudflare 返回 `8000119 Your Pages project has been blocked`，说明当前项目触发了 Abuse 限制，应按提示联系 Cloudflare 官方处理，不要通过改名、重建项目或混淆代码去绕过。工具只负责把你的操作转发到 Cloudflare 官方 API。

## 三、第一步：创建一个一次性 Token

### 1. 打开工具页，点「打开 Cloudflare 创建 Token」

进入 [EdgeTunnel 节点部署](/lab/edgetunnel/)，在「第 1 步 · 获取授权」卡片里点击 **打开 Cloudflare 创建 Token**。

![第 1 步：工具页的授权说明与 Token 输入区](/art/edgetunnel-tutorial/step1-connect.jpg)
*图：工具页第 1 步。左边是操作说明，右边是 Token 输入框；Token 只保存在当前页面内存中。*

此时如果你还没有登录 Cloudflare，页面会先跳到登录页。登录后如果令牌页是空白，不要慌，切回工具页再点一次按钮即可。

### 2. 登录小号，进入 API 令牌页

登录完成后会进入 Cloudflare 的 **API 令牌** 页面。第一次使用的小号通常显示「无 API 令牌」，直接点右上角的蓝色 **创建令牌** 按钮也能手动开始。

![Cloudflare API 令牌入口页](/art/edgetunnel-tutorial/cf-tokens-entry.jpg)
*图：Cloudflare API 令牌页面。空账号会直接显示「无 API 令牌」和创建入口。*

更省事的做法是直接用工具页的预填链接。它会自动填入：

- Token 名称：`EdgeTunnel 节点部署-基础`
- 帐户设置：读取
- Cloudflare Pages：编辑
- Workers KV 存储：编辑

如果你打算在这一步一次性搞定自定义域名，**先在工具页勾选「我打算绑定自己的域名，同时申请 DNS 权限」**，再点创建按钮。这样会额外带上 `Zone: Read` 和 `DNS: Edit`，共 5 项权限；第一次只是想体验默认的 `*.pages.dev`，保持默认 3 项就够了。

![工具预填的 3 项最小权限](/art/edgetunnel-tutorial/cf-permissions.jpg)
*图：预填模板自动勾选的三项权限，截图来自 Cloudflare 中文控制台。不需要手动扩权，也不使用全局 API Key。*

### 3. 滚到底部，继续到摘要，再创建令牌

权限确认无误后，滑到页面底部，点击蓝色的 **继续以显示摘要**（英文界面是 **Continue to summary**）。这时会进入令牌摘要页，再核对一次名称、权限和范围。

![Cloudflare 令牌摘要页](/art/edgetunnel-tutorial/cf-token-summary.jpg)
*图：令牌摘要页会列出 3 项权限和「允许所有 IP 地址」。确认后点击右下角的「创建令牌」。*

点击 **创建令牌** 后，Cloudflare 会生成一串 Token，并且**只显示这一次**。立即复制下来，不要截图、不要发到聊天窗口，也不要写进仓库或浏览器书签。

### 4. 粘贴回工具页，连接账号

回到博客的工具页，把刚才复制的 Token 粘贴到「Cloudflare API Token」输入框，点击 **连接并继续**。

Token 只存在于当前页面的 JavaScript 状态和单次 HTTPS 请求里：

- 不写入浏览器存储、Cookie、数据库或应用日志；
- 部署 API 是无状态的 Cloudflare Pages 函数，只把请求转发给 Cloudflare 官方接口；
- 刷新页面、重新开始或点击「仅清除本页内存中的 Token」后立即消失。

## 四、第二步：确认项目名，一键部署

验证通过后进入「第 2 步 · 确认设置」。这里最重要的是 **节点项目名称**。

默认名称是 `dearlicy-edge-kit`，对应的默认地址是 `https://dearlicy-edge-kit.pages.dev`。你也可以改成自己的名称，规则是小写字母、数字和连字符，长度 3 到 58 位，不能以连字符开头或结尾。

![第二步：项目名称、项目检测与一键部署](/art/edgetunnel-tutorial/step2-deploy.jpg)
*图：第二步界面演示（模拟数据）。实际使用时，顶部会显示你连接的 Cloudflare 账号和已有项目。*

改名之前建议先点一次 **检测项目**：

- 如果提示「未找到同名 Pages 项目」，可以使用这个名称部署新节点；
- 如果提示「这是本工具创建的 EdgeTunnel 节点项目」，可以直接恢复订阅，或者继续更新部署；
- 如果提示「不是本工具创建的节点项目」，说明这个名称已经被其他 Pages 项目占用，工具会拒绝覆盖，请换一个名字。

**自定义域名是可选项。** 留空就会使用免费的 `*.pages.dev`。如果要绑定域名，域名必须先托管在同一个 Cloudflare 账号下；工具会尝试自动创建 CNAME 记录，并检查 `/health` 连通性。缺少 DNS 权限时，可以重新创建一个带 DNS 权限的 Token，再回到这里填写。

「高级设置」里还有 ProxyIP、SOCKS5 / HTTP 全流量出口、后台密码、UUID、WebSocket 路径和节点名称前缀。第一次部署可以先不填，工具会自动生成随机密码和 UUID；等节点跑起来以后，还可以通过 KV 热更新修改出口，不需要重新部署 Pages。

确认无误后，点击 **一键部署 EdgeTunnel**。工具会依次完成：

1. 创建或更新属于你的 Pages 项目；
2. 创建 Workers KV 命名空间；
3. 写入项目归属标记、环境变量和节点配置；
4. 上传 `_worker.js`；
5. 返回订阅地址、后台入口和部署结果。

整个过程通常几秒到几十秒。首次部署或刚绑定域名后，DNS 记录和 TLS 证书可能还需要 30 秒到 3 分钟生效。

## 五、第三步：导入订阅，马上能用

部署完成后进入「第 3 步 · 已就绪」，工具会展示一个结果卡片：

![部署完成后的订阅卡片与二维码](/art/edgetunnel-tutorial/step3-subscription.jpg)
*图：部署完成后的界面演示（模拟数据）。真实域名、UUID、后台密码和二维码以你自己的部署结果为准。*

你可以按客户端习惯选择导入方式：

- **通用订阅**：复制输入框里的订阅链接，粘贴到支持 VLESS / EdgeTunnel 的客户端；
- **Clash Verge / Mihomo**：点「一键导入 Clash」，或者展开「导出配置与 UUID」复制 Clash YAML；
- **sing-box**：切换到 sing-box JSON，复制或下载配置文件；
- **小火箭 / v2rayNG**：直接扫右侧二维码，或使用对应的一键导入按钮；
- **手动配置**：展开「导出配置与 UUID」，可以分别复制 Base64、UUID 和节点链接。

如果客户端没有识别到一键导入链接，复制通用订阅手动添加即可。手机扫码前，建议先确认二维码对应的域名是你刚才部署的 `*.pages.dev`，而不是截图里的演示地址。

部署完成后，还可以点 **检测节点连通性** 检查 `/health` 是否返回正常。刚部署完检测不通时先等半分钟到三分钟；如果客户端能连上，但网页测速超时，多数是入口 IP 的证书校验问题，不代表节点协议一定不可用，以客户端实际连接结果为准。

## 六、做完先别走：立刻删除这次 Token

这是整篇教程里最容易被跳过、也最应该做的一步。

部署成功后，工具页会自动显示一张「安全提醒」卡片：

![部署完成后的 Token 删除提醒卡片](/art/edgetunnel-tutorial/token-reminder.jpg)
*图：工具会在部署完成后提醒删除本次 Token，并提供与创建时相同的官方入口。*

按这个顺序操作：

1. **先复制订阅链接，或导入客户端并确认能用**；
2. 点击 **打开 Cloudflare 令牌页删除 Token**，进入 Cloudflare 的 [API Tokens](https://dash.cloudflare.com/profile/api-tokens) 页面；
3. 找到这次创建的 `EdgeTunnel 节点部署-基础`（或你自己命名的 Token），点击删除 / 撤销（Delete / Roll）；
4. 回到工具页，点击「仅清除本页内存中的 Token」，并勾选「我已保存订阅并删除 Token」。

**删除 Token 不会让节点下线。** 它只撤销之后调用 Cloudflare API 的管理权限。已经部署的 Pages 项目、KV 配置和节点订阅会继续运行。想彻底下线，请到 Cloudflare 控制台删除对应的 Pages 项目和 KV 命名空间。

## 七、部署后还能调什么

EdgeTunnel 工具不只负责「首次部署」。节点跑起来以后，大多数调整都可以在结果页的折叠面板里完成。

| 能力 | 入口 | 说明 |
| --- | --- | --- |
| KV 热更新 | 「更换落地出口」 | 修改 ProxyIP、SOCKS5 / HTTP 全流量出口，立即生效，不重新部署 Pages |
| 优选入口与本地测速 | 「优选入口与本地测速」 | 浏览器直接测试入口的 HTTPS 可达性，可把最快的 16 个入口写入 KV |
| ProxyIP 筛选 | 工具栏「ProxyIP 筛选」或结果页按钮 | 读取上游定时真探针快照，按地区、家宽候选筛选，一键写入 KV |
| 自定义域名 | 「绑定自定义域名」 | 为托管在同一账号下的域名创建 CNAME，并检查连通性 |
| 已有节点快捷订阅 | 首页「已有节点 · 生成订阅」 | 不需要 Token，输入域名和 UUID 就能离线生成订阅和二维码 |
| 多格式导出 | 「导出配置与 UUID」 | Clash YAML、sing-box JSON、Base64、UUID，支持复制和下载 |

![ProxyIP 筛选器界面演示](/art/edgetunnel-tutorial/proxyip-screener.jpg)
*图：ProxyIP 筛选器界面演示（模拟数据）。它读取上游定时快照，不会从你的本机发起端口扫描；公开池 IP 随时可能轮换。*

关于 ProxyIP 筛选器，有两点需要知道：

- 它读取的是上游项目定时维护的真探针快照，本工具在线版**关闭了任意目标端口探测**和**边缘节点测速**两个接口，避免公共 Pages API 被滥用；
- 列表里标记「家宽候选」只代表归属库和反代检测通过，不代表这个出口只属于你。公开池 IP 谁都能扫到，不要把它当成独享家宽。

本地测速由浏览器直接访问入口，并发 6 个、单个超时 3.5 秒，只判断 HTTPS 请求是否完成。请求不经过本站部署 API，也不携带 Token，但目标入口会看到你的网络 IP；结果仅供排序参考，最终仍以客户端实际导入为准。

## 八、上线后检查这两件事

推文最后提醒了两项检查，这里也保留：

1. **出口 IP 与分流一致性**：导入订阅后，查看当前出口 IP 的归属地、ISP 和常用服务的分流结果是否符合预期；
2. **DNS / WebRTC 泄漏**：确认浏览器或系统的 DNS 请求没有绕过代理，WebRTC 没有暴露真实网络 IP。

推文里给出的两个第三方检测页是 [vpsding.com/ip/claude/](https://vpsding.com/ip/claude/) 和 [vpsding.com/dns/](https://vpsding.com/dns/)。它们只是可选工具，是否使用、是否信任由你自行判断；**不要在第三方页面输入 Cloudflare Token、账号密码或其他敏感信息**。

再强调一次：免费 Cloudflare 节点 + 公开池 ProxyIP 适合日常浏览和备用，不适合登录主力高风控账号。把「免费」当成方便，而不是当成绝对安全。

## 九、常见问题

| 问题 | 处理方式 |
| --- | --- |
| 页面显示「部署服务离线」 | 通常是部署 API 暂时不可达或地址不一致。离线时仍可用「已有节点 · 生成订阅」和本地导出；稍后点「重新检测」。 |
| 提示 Token 权限不足 / 读不到账户 | 确认创建的是「帐户（Account）」类 Token，且包含 `Account Settings: Read`、`Cloudflare Pages: Edit`、`Workers KV Storage: Edit`。绑定域名还需要 `Zone: Read` 和 `DNS: Edit`。 |
| 刚登录 Cloudflare 后令牌页是空白 | 切回工具页，再点一次「打开 Cloudflare 创建 Token」。 |
| 项目名称提示已被占用 | 先点「检测项目」。不是本工具创建的项目不会被覆盖，换一个项目名即可。 |
| 刚部署或刚绑域名检测不通 | 等待 30 秒到 3 分钟，让 DNS 和证书生效；自定义域名必须先托管在同一 Cloudflare 账号下。 |
| 删除 Token 后节点会停吗 | 不会。删除 Token 只撤销管理权限；想彻底下线，需要删除对应 Pages 项目和 KV 命名空间。 |
| 页面会保存我的 Token 吗 | 不会。Token 只在当前页面内存和单次请求中出现，不写入浏览器存储、日志或数据库。 |

## 写在最后

这篇教程是根据 [@0xjackkk 的推文](https://x.com/0xjackkk/status/2134580475738095822) 的流程改写，结合本站 [EdgeTunnel 工具页](/lab/edgetunnel/) 和上游 [cf-node-launcher](https://github.com/0xkaka/cf-node-launcher)（MIT）的公开文档整理。工具页的截图使用模拟 API 数据，Cloudflare 控制台截图来自真实页面；创建后的 Token 只显示一次，因此文中没有展示 Token 明文。

如果你只想记住三件事：

1. 用独立 Cloudflare 小号，打开 [工具页](/lab/edgetunnel/) 创建一次性 Token；
2. 默认项目名 `dearlicy-edge-kit`，确认后点「一键部署 EdgeTunnel」；
3. 导入订阅，然后立刻删除 Token。

更多实现细节、接口说明和隐私边界可以看 [完整文档](https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/edgetunnel.md) 和 [隐私说明](/privacy/)。
