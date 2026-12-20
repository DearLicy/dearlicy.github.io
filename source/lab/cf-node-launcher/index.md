---
aside: false
comments: false
top_img: false
title: Cloudflare 节点一键部署
description: 基于 EdgeTunnel 的 Cloudflare Pages 一键部署教程与工具。Token 仅随请求内存透传，不落盘、不记录，部署完成后提醒立即删除。
---

{% raw %}
<div id="cf-launcher" class="cf-launcher">
  <div class="backdrop" aria-hidden="true"><span class="bloom bloom-a"></span><span class="bloom bloom-b"></span></div>
  <div class="cf-launcher-main">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>探索 / 工具 · Cloudflare Pages × EdgeTunnel</p>
        <h2 id="hero-title">把 Cloudflare <span class="hero-keep">节点部署</span>，<span class="grad-text">收进一个页面。</span></h2>
        <p class="lede">基于 EdgeTunnel 的一键部署工具。零费用部署到你自己的 Cloudflare Pages，自动创建 KV、上传 Worker、生成订阅与二维码，全程无需 VPS、域名或代码基础。</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#step-rail" id="heroStart">开始部署 <span aria-hidden="true">↓</span></a>
          <button class="btn btn-soft" type="button" id="btnOpenQuickSub">已有节点 · 生成订阅</button>
        </div>
        <ul class="hero-points" aria-label="安全承诺">
          <li><span class="tick" aria-hidden="true">✓</span>Token 只存在当前页面内存</li>
          <li><span class="tick" aria-hidden="true">✓</span>Pages API 无状态透传，不落盘不记录</li>
          <li><span class="tick" aria-hidden="true">✓</span>部署完成提醒立即删除 Token</li>
        </ul>
        <p class="hero-guide-link"><a href="#guide">第一次使用？先看使用说明与常见问题 <span aria-hidden="true">↓</span></a></p>
      </div>
      <div class="hero-visual" aria-hidden="true">
        <div class="flow-card">
          <div class="flow-head"><span>部署流程</span><span class="flow-live"><i></i>3 步完成</span></div>
          <div class="flow-steps">
            <div class="flow-step"><span class="flow-icon">01</span><div><strong>浏览器</strong><small>输入一次性 Token</small></div></div>
            <div class="flow-connector"><i></i></div>
            <div class="flow-step"><span class="flow-icon">02</span><div><strong>无状态部署 API</strong><small>仅转发官方 API</small></div></div>
            <div class="flow-connector"><i></i></div>
            <div class="flow-step"><span class="flow-icon">03</span><div><strong>Cloudflare</strong><small>Pages + Workers KV</small></div></div>
            <div class="flow-connector"><i></i></div>
            <div class="flow-step flow-step-result"><span class="flow-icon">04</span><div><strong>订阅与二维码</strong><small>Clash / sing-box / Base64</small></div></div>
          </div>
          <div class="flow-foot"><span>Token 持久化</span><b>0 bytes</b></div>
        </div>
      </div>
    </section>

    <div class="tool-bar" role="group" aria-label="工具状态与快捷入口">
      <span id="apiStatus" class="status-pill" data-state="checking" title="正在检查部署 API 状态"><i aria-hidden="true"></i><span id="apiStatusText">连接部署 API…</span></span>
      <div class="tool-actions">
        <button id="btnOpenScreener" class="tool-link" type="button">ProxyIP 筛选</button>
        <a class="tool-link" href="#guide">使用说明</a>
        <a class="tool-link" href="https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/cf-node-launcher.md" target="_blank" rel="noopener noreferrer">部署文档 ↗</a>
      </div>
    </div>

    <section class="trust-strip" aria-label="能力与边界">
      <div class="trust-item"><span class="trust-ico">◇</span><div><strong>1:1 部署能力</strong><small>EdgeTunnel · KV 热更新 · 域名绑定</small></div></div>
      <div class="trust-item"><span class="trust-ico">◎</span><div><strong>Token 零留存</strong><small>不写入 KV / 日志 / 浏览器存储</small></div></div>
      <div class="trust-item"><span class="trust-ico">↻</span><div><strong>部署后提醒删除</strong><small>创建与吊销入口都在本页</small></div></div>
      <div class="trust-item"><span class="trust-ico">✦</span><div><strong>客户端全格式</strong><small>Clash · sing-box · 小火箭 · v2rayNG</small></div></div>
    </section>

    <nav id="step-rail" class="step-rail" aria-label="部署步骤">
      <button id="rail1" class="rail-step active" type="button" aria-current="step"><span class="rail-num">01</span><span class="rail-label">获取授权</span></button>
      <span class="rail-line" aria-hidden="true"><i id="railFill1"></i></span>
      <button id="rail2" class="rail-step" type="button" disabled><span class="rail-num">02</span><span class="rail-label">一键部署</span></button>
      <span class="rail-line" aria-hidden="true"><i id="railFill2"></i></span>
      <button id="rail3" class="rail-step" type="button" disabled><span class="rail-num">03</span><span class="rail-label">订阅连接</span></button>
    </nav>

    <section id="step1View" class="step-panel" aria-labelledby="step1-title">
      <div id="apiNotice" class="notice notice-warn" hidden>
        <span class="notice-badge">连接提示</span>
        <span id="apiNoticeText">正在检查部署 API…</span>
        <button id="btnRetryApi" class="btn btn-ghost btn-xs" type="button">重新检测</button>
      </div>
      <div class="split-grid">
        <article class="card instruction-card">
          <p class="card-kicker">STEP 01 · 获取授权</p>
          <h2 id="step1-title">打开 Cloudflare 预填权限</h2>
          <ol class="mini-steps">
            <li><span class="mini-num">1</span><span>先用<strong>独立小号</strong>登录 <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare 控制台 ↗</a>（不要使用存放主域名或生产业务的主力账号 · <a href="https://dash.cloudflare.com/sign-up" target="_blank" rel="noopener noreferrer">免费注册小号</a>）</span></li>
            <li><span class="mini-num">2</span><span>点下方按钮打开官方预填页，滑到底点击 <strong>Continue to summary</strong></span></li>
            <li><span class="mini-num">3</span><span>点击 <strong>Create Token → Copy</strong>，把一次性 Token 粘贴到右侧输入框</span></li>
          </ol>
          <a id="cfTokenLink" href="https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_kv_storage%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=*&name=%E4%B8%80%E9%94%AE%E9%83%A8%E7%BD%B2%E5%B7%A5%E5%85%B7-%E5%9F%BA%E7%A1%80" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-block">打开 Cloudflare 创建 Token ↗</a>
          <label class="check-row">
            <input id="chkIncludeDns" type="checkbox">
            <span>同时附带域名 DNS 权限（打算绑定免费 / 自有域名时勾选）</span>
          </label>
          <p class="fine">默认只申请最小 3 项账户权限：Account Settings: Read、Cloudflare Pages: Edit、Workers KV Storage: Edit。若刚登录 Cloudflare 后停在空白令牌页，切回这里再点一次上方按钮即可。</p>
          <div class="inline-links">
            <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">管理已有 Token ↗</a>
            <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">上游项目 cf-node-launcher ↗</a>
          </div>
        </article>

        <article class="card token-card">
          <p class="card-kicker">STEP 01 · 连接账户</p>
          <h2>粘贴 Token，验证账户</h2>
          <div id="step1Err" class="msg msg-err" role="alert" hidden></div>
          <form id="tokenForm" novalidate>
            <div class="field">
              <div class="field-head">
                <label for="cfTokenInput">Cloudflare 小号 API Token</label>
                <span class="field-badge">仅存内存 · 刷新即清空</span>
              </div>
              <div class="input-box">
                <input id="cfTokenInput" type="password" autocomplete="off" spellcheck="false" placeholder="粘贴一次性 API Token" required>
                <button id="btnToggleEye" class="eye-btn" type="button" aria-label="显示 Token" aria-pressed="false">显示</button>
              </div>
            </div>
            <button id="btnVerify" class="btn btn-primary btn-block" type="submit">验证并下一步 <span aria-hidden="true">→</span></button>
          </form>
          <div id="step1PrivacyNote" class="security-note">
            <strong>我们不收集你的 Token。</strong>Token 只随本次请求经本站无状态 Cloudflare Pages 函数转发到 Cloudflare 官方 API，不落盘、不记录、不回显；刷新页面或点击「重新开始」立即清空。
          </div>
          <div class="security-links">
            <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">创建 / 删除 Token 的官方入口 ↗</a>
            <a href="/privacy/">隐私说明</a>
          </div>
        </article>
      </div>
      <aside class="notice notice-danger" role="note">
        <span class="notice-badge">重要提醒</span>
        <span><strong>务必使用专门注册的 Cloudflare 免费小号</strong>，不要把节点部署在存放重要网站、主域名、付费订阅或生产业务的主力账号上。部署完成后，请先保存订阅，再前往 <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">Cloudflare 令牌页</a> 删除本次创建的一次性 Token；删除不会影响节点继续运行。</span>
      </aside>
    </section>

    <section id="step2View" class="step-panel" aria-labelledby="step2-title" hidden>
      <div class="card step2-card">
        <div class="section-heading">
          <div>
            <p class="card-kicker">STEP 02 · 确认参数</p>
            <h2 id="step2-title">一键部署 EdgeTunnel</h2>
          </div>
          <button id="btnBack1" class="btn btn-ghost btn-sm" type="button">← 返回上一步</button>
        </div>
        <div id="step2Ok" class="msg msg-ok" role="status"></div>
        <div id="step2Err" class="msg msg-err" role="alert" hidden></div>

        <div id="recoverBox" class="recover-box" hidden>
          <div class="field-head">
            <label>检测到账号已有节点项目（点击直接恢复订阅，无需重装）</label>
            <span class="field-badge">可恢复</span>
          </div>
          <div id="recoverChips" class="chips"></div>
        </div>

        <form id="deployForm">
          <div id="accountRow" class="field" hidden>
            <label for="accountSelect">选择 Cloudflare 账户</label>
            <select id="accountSelect"></select>
          </div>

          <div class="field">
            <div class="field-head">
              <label for="customDomainInput">绑定自定义域名（可选，留空免费使用 *.pages.dev）</label>
              <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare 域名管理 ↗</a>
            </div>
            <input id="customDomainInput" type="text" autocomplete="off" placeholder="已托管进 Cloudflare 的域名，如 node.example.com">
            <div id="dnsHint" class="hint"></div>
          </div>

          <details class="drawer advanced-drawer">
            <summary><span>自定义高级参数（ProxyIP / SOCKS5 落地 / UUID / 密码，留空自动生成）</span><span class="summary-note">可选</span></summary>
            <div class="grid-2">
              <div class="field">
                <div class="field-head">
                  <label for="proxyIpInput">ProxyIP 借道落地（对套 CF 站点生效）</label>
                  <button id="btnOpenScreenerFromStep2" class="btn btn-ghost btn-xs" type="button">筛选家宽</button>
                </div>
                <input id="proxyIpInput" type="text" autocomplete="off" placeholder="可选，如筛选出的家宽 IP:443（多个用逗号隔开）">
              </div>
              <div class="field">
                <div class="field-head">
                  <label for="outboundProxyInput">全流量落地出站（SOCKS5 / HTTP）</label>
                  <span class="field-badge">可选</span>
                </div>
                <input id="outboundProxyInput" type="text" autocomplete="off" placeholder="可选，如 socks5://user:pass@ip:1080">
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="projectNameInput">Pages 项目名</label>
                <input id="projectNameInput" type="text" autocomplete="off" placeholder="默认自动生成 cfnode-xxxxxxxx">
              </div>
              <div class="field">
                <label for="adminPasswordInput">管理后台密码</label>
                <input id="adminPasswordInput" type="text" autocomplete="off" placeholder="默认自动生成 12 位随机密码">
              </div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="customUuidInput">UUID</label>
                <input id="customUuidInput" type="text" autocomplete="off" placeholder="默认自动生成 UUIDv4">
              </div>
              <div class="field">
                <label for="wsPathInput">WebSocket 路径</label>
                <input id="wsPathInput" type="text" autocomplete="off" value="/">
              </div>
            </div>
            <div class="field field-last">
              <label for="nodePrefixInput">节点名称前缀</label>
              <input id="nodePrefixInput" type="text" autocomplete="off" value="CF节点">
            </div>
          </details>

          <div class="deploy-actions">
            <button id="btnDeploy" class="btn btn-primary btn-lg" type="submit"><span class="btn-label">一键部署 EdgeTunnel</span><span class="btn-meta">约 5~10 秒</span></button>
            <p class="fine">点击部署即表示你了解：节点部署在你自己的 Cloudflare 账户下；公开 ProxyIP 属于共享出口，请勿用于登录银行、支付或高风控主力账号。部署完成后请立即删除本次 Token。</p>
          </div>
        </form>
      </div>
    </section>

    <section id="step3View" class="step-panel" aria-labelledby="step3-title" hidden>
      <div class="card result-card">
        <div class="result-split">
          <div class="result-main">
            <div class="result-title-row">
              <div>
                <p class="card-kicker">STEP 03 · 已就绪</p>
                <h2 id="step3-title">节点已部署，立即使用</h2>
              </div>
              <div class="result-actions">
                <button id="btnCheckReady" class="btn btn-ghost btn-sm" type="button">检测节点连通性</button>
                <button id="btnReset" class="btn btn-ghost btn-sm" type="button" hidden>重新开始</button>
              </div>
            </div>
            <div id="quickSubNote" class="notice notice-info" hidden>这是离线生成的订阅结果，不需要 Cloudflare Token，也不会创建新的节点项目。</div>
            <div id="readyMsg" class="msg" role="status" hidden></div>
            <div class="sub-bar">
              <code id="resSubUrl" class="sub-url-text">-</code>
              <button class="btn btn-primary btn-sm" type="button" data-copy="resSubUrl">复制通用订阅</button>
            </div>
            <div class="quick-clients">
              <a id="btnDeepClash" class="btn btn-ghost btn-sm" href="#">⚡ 一键导入 Clash</a>
              <a id="btnDeepRocket" class="btn btn-ghost btn-sm" href="#">🚀 小火箭导入</a>
              <a id="btnDeepV2ray" class="btn btn-ghost btn-sm" href="#">📦 v2rayNG</a>
            </div>
            <div class="info-strip">
              <span>域名：<strong id="resHost">-</strong></span>
              <span>后台：<a id="resAdminLink" href="#" target="_blank" rel="noopener noreferrer">打开管理面板 ↗</a></span>
              <span id="resPwdWrap">密码：<strong id="resAdminPwd">-</strong> <button class="btn btn-ghost btn-xs" type="button" data-copy="resAdminPwd">复制</button></span>
            </div>
          </div>
          <div class="qr-side">
            <div id="inlineQrPad" class="qr-pad" aria-label="订阅二维码"></div>
            <div class="qr-label">手机扫码直接导入订阅</div>
          </div>
        </div>
      </div>

      <section id="tokenReminder" class="card token-reminder" aria-labelledby="token-reminder-title">
        <div class="reminder-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.4c0 4.5 3.1 7.8 7.5 9.6 4.4-1.8 7.5-5.1 7.5-9.6V6L12 3Z"/><path d="m8.6 12.2 2.2 2.2 4.6-4.8"/></svg>
        </div>
        <div class="reminder-body">
          <p class="card-kicker">SECURITY CHECK · 必做</p>
          <h2 id="token-reminder-title">部署完成，请立即删除本次 Token</h2>
          <p>节点配置和订阅已经写入你的 Cloudflare 账户，删除这把一次性 Token 不会影响节点继续运行。删除后，即使页面或网络环境发生变化，也不再有可用的部署凭据。</p>
          <ol class="reminder-steps">
            <li>先复制订阅链接，或导入你的客户端并确认可用。</li>
            <li>打开 Cloudflare 官方令牌页，找到本次创建的 Token 并删除。</li>
          </ol>
          <div class="reminder-actions">
            <a id="btnDeleteToken" class="btn btn-primary" href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">打开 Cloudflare 令牌页删除 Token ↗</a>
            <button id="btnForgetToken" class="btn btn-ghost" type="button">仅清除本页内存中的 Token</button>
            <label class="check-row check-row-inline"><input id="chkTokenDeleted" type="checkbox"><span>我已保存订阅并删除 Token</span></label>
          </div>
        </div>
      </section>

      <div class="drawer-stack">
        <details class="card drawer" id="exportDrawer">
          <summary><span>导出 Clash YAML / sing-box JSON / Base64 配置与 UUID</span><span class="summary-note">展开查看</span></summary>
          <div class="seg-row">
            <div class="seg-tabs" role="tablist" aria-label="配置格式">
              <button class="seg-tab active" data-fmt="clash" type="button" role="tab" aria-selected="true">Clash YAML</button>
              <button class="seg-tab" data-fmt="singbox" type="button" role="tab" aria-selected="false">sing-box JSON</button>
              <button class="seg-tab" data-fmt="base64" type="button" role="tab" aria-selected="false">Base64</button>
              <button class="seg-tab" data-fmt="uuid" type="button" role="tab" aria-selected="false">UUID</button>
            </div>
            <div class="btn-row">
              <button id="btnCopyFmt" class="btn btn-ghost btn-sm" type="button">复制内容</button>
              <button id="btnDownloadFmt" class="btn btn-soft btn-sm" type="button">下载文件</button>
            </div>
          </div>
          <pre id="fmtPreview" class="code-box" tabindex="0"></pre>
        </details>

        <details class="card drawer" id="nodesDrawer">
          <summary><span>优选入口列表（<span id="nodeCount">31</span> 个）与本地测速</span><span class="summary-note">可自定义入口 / 写回 KV</span></summary>
          <div class="drawer-toolbar">
            <span class="hint">由当前浏览器发起 HTTPS 探测；IP 入口可能受证书校验影响，结果仅作可达性参考。</span>
            <div class="btn-row">
              <button id="btnTestNodes" class="btn btn-primary btn-sm" type="button">⚡ 本地测速</button>
              <button id="btnSaveFastestKv" class="btn btn-soft btn-sm" type="button" hidden>写入最快 16 个到 KV</button>
              <button id="btnToggleCustomEps" class="btn btn-ghost btn-sm" type="button">粘贴自定义入口</button>
              <button id="btnCopyAllNodes" class="btn btn-ghost btn-sm" type="button">复制全部链接</button>
            </div>
          </div>
          <div id="customEpsBox" class="subpanel" hidden>
            <div class="field">
              <label for="customEpsInput">自定义优选入口（每行一个：IP或域名:端口#备注，支持批量粘贴）</label>
              <textarea id="customEpsInput" rows="4" placeholder="104.16.132.229:443#香港自选1&#10;visa.cn:443#官方优选"></textarea>
            </div>
            <div class="btn-row">
              <button id="btnApplyCustomEps" class="btn btn-primary btn-sm" type="button">热写入 KV 并刷新订阅</button>
              <span id="customEpsHint" class="hint">直接更新 Workers KV，不会重新部署 Pages</span>
            </div>
          </div>
          <div id="testMsg" class="msg" role="status" hidden></div>
          <div id="nodeList" class="node-list"></div>
        </details>

        <details class="card drawer" id="outboundDrawer">
          <summary><span>更换落地出口（家宽 ProxyIP / SOCKS5 · KV 热更新）</span><span class="summary-note">不重发 Pages</span></summary>
          <div id="outboundMsg" class="msg" role="status" hidden></div>
          <form id="outboundForm">
            <div class="grid-2">
              <div class="field">
                <label for="kvProxyIpInput">ProxyIP 借道落地（对套 CF 站点生效）</label>
                <input id="kvProxyIpInput" type="text" autocomplete="off" placeholder="如筛选出的家宽 IP:443（留空则关闭）">
              </div>
              <div class="field">
                <label for="kvOutboundProxyInput">SOCKS5 / HTTP 全流量落地</label>
                <input id="kvOutboundProxyInput" type="text" autocomplete="off" placeholder="如 socks5://user:pass@ip:1080（留空不启用）">
              </div>
            </div>
            <div class="btn-row">
              <button id="btnSaveOutboundKv" class="btn btn-primary btn-sm" type="submit">热写入 KV 立即生效</button>
              <button id="btnOpenScreenerFromStep3" class="btn btn-soft btn-sm" type="button">打开 ProxyIP 筛选器</button>
            </div>
          </form>
        </details>

        <details class="card drawer" id="bindDomainDrawer">
          <summary><span>绑定自定义域名</span><span class="summary-note">自动建 CNAME</span></summary>
          <div id="bindMsg" class="msg" role="status" hidden></div>
          <form id="bindForm">
            <div class="grid-2">
              <div class="field">
                <label for="bindDomainInput">已托管在 Cloudflare 的域名</label>
                <input id="bindDomainInput" type="text" autocomplete="off" placeholder="如 example.com 或 node.example.com" required>
              </div>
              <div class="field">
                <label for="bindTokenInput">含 DNS 权限的 Token（留空复用当前内存 Token）</label>
                <input id="bindTokenInput" type="password" autocomplete="off" placeholder="若前面已勾选 DNS 权限可直接留空">
              </div>
            </div>
            <div class="btn-row">
              <button id="btnBindDomain" class="btn btn-primary btn-sm" type="submit">立即绑定域名</button>
              <a id="cfDnsLink" href="https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_kv_storage%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22zone%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22dns%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=*&zoneId=all&name=%E4%B8%80%E9%94%AE%E9%83%A8%E7%BD%B2%E5%B7%A5%E5%85%B7-%E5%90%AB%E5%9F%9F%E5%90%8D" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">去生成含 DNS 权限的 Token ↗</a>
            </div>
          </form>
        </details>
      </div>
    </section>

    <section id="guide" class="guide-section" aria-labelledby="guide-title">
      <div class="section-heading guide-heading">
        <div>
          <p class="card-kicker">使用说明 · GUIDE</p>
          <h2 id="guide-title">开始前，先看这四件事</h2>
        </div>
        <a class="btn btn-ghost btn-sm" href="#step-rail">回到部署 ↑</a>
      </div>
      <div class="guide-grid">
        <article class="card guide-card">
          <span class="guide-index" aria-hidden="true">01</span>
          <h3>需要准备什么</h3>
          <p>一个 Cloudflare 账号和一次性 API Token 即可，不需要 VPS 或自有域名。建议专门注册免费小号；只部署默认使用最小 3 项权限，绑定自有域名时再勾选 DNS 权限。</p>
        </article>
        <article class="card guide-card">
          <span class="guide-index" aria-hidden="true">02</span>
          <h3>三步完成部署</h3>
          <p>打开预填页创建 Token → 粘贴验证账户 → 一键部署或恢复已有项目。保存订阅和二维码后，马上通过本页官方入口删除 Token；刷新、重新开始或清除按钮也会清空页面内存。</p>
        </article>
        <article class="card guide-card">
          <span class="guide-index" aria-hidden="true">03</span>
          <h3>部署后还能调整</h3>
          <p>可导出 Clash YAML、sing-box JSON、Base64 或 UUID，本地测速后把最快的 16 个入口热写入 KV，更新 ProxyIP / SOCKS5 / HTTP 出口或绑定自定义域名；已有节点也能免 Token 生成订阅。</p>
        </article>
        <article class="card guide-card">
          <span class="guide-index" aria-hidden="true">04</span>
          <h3>在线版的边界</h3>
          <p>Pages API 只做无状态转发并校验本站来源。任意端口扫描与边缘测速已关闭，改用定时 ProxyIP 快照和浏览器本地 HTTPS 探测；公开 ProxyIP 仅适合一般浏览，不要用于银行、支付或高风控账号。</p>
        </article>
      </div>
      <div class="card faq-card">
        <p class="card-kicker">常见问题 · FAQ</p>
        <h3>部署与排障</h3>
        <details class="faq-item">
          <summary>页面显示「部署 API 离线」怎么办？</summary>
          <p>说明浏览器暂时连不上部署 API。常见原因是服务尚未部署、网络被拦截或默认地址不一致。离线时仍可使用「已有节点 · 生成订阅」与本地导出，但不能验证 Token 或部署新节点；稍后点击「重新检测」即可。</p>
        </details>
        <details class="faq-item">
          <summary>提示 Token 权限不足或读不到账户？</summary>
          <p>请确认创建的是「账户（Account）」类别的 Token，而不是「用户（User）」类别，并包含 Account Settings: Read、Cloudflare Pages: Edit、Workers KV Storage: Edit。绑定自定义域名还需要 Zone: Read 和 DNS: Edit。刚登录后令牌页空白时，切回本页重新点击创建按钮。</p>
        </details>
        <details class="faq-item">
          <summary>提示项目已存在，或想继续管理旧节点？</summary>
          <p>第 2 步会自动列出账号里的现有项目，点击带「可恢复」标记的项目即可取回订阅，不需要重装。自定义项目名只允许 3~58 位小写字母、数字和连字符，且不能以连字符开头或结尾。</p>
        </details>
        <details class="faq-item">
          <summary>刚部署或刚绑域名，为什么检测不通？</summary>
          <p>Pages 首次部署、DNS 记录与 SSL 证书生效需要时间，通常等待 30 秒到 3 分钟再测。自定义域名必须先托管在同一个 Cloudflare 账户下；缺少 DNS 权限时，请重新创建含域名权限的 Token。</p>
        </details>
        <details class="faq-item">
          <summary>本地测速超时，但客户端能连？</summary>
          <p>浏览器测速只是带证书校验的 HTTPS 可达性探测，IP 入口可能因此超时，不代表节点协议不可用，请以客户端实际导入结果为准。测速由你的浏览器直接访问节点入口，会暴露本机网络 IP，但不经过本站部署 API。</p>
        </details>
        <details class="faq-item">
          <summary>删除 Token 后，已经部署的节点会停吗？</summary>
          <p>不会。删除 Token 只撤销后续调用 Cloudflare API 的管理权限，Pages 项目、KV 和节点继续运行。想彻底下线，请到 Cloudflare 控制台删除对应的 Pages 项目和 KV 命名空间。</p>
        </details>
      </div>
    </section>

    <footer class="tool-foot">
      <p>DearLicy · CF Node Launcher 是 <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">cf-node-launcher</a> 的博客集成版。工具页与博客共用导航、背景、页脚与亮暗主题，部署 API 由无状态 Cloudflare Pages 函数透传。</p>
      <p><a href="#guide">使用说明</a> · <a href="/privacy/">隐私说明</a> · <a href="https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/cf-node-launcher.md" target="_blank" rel="noopener noreferrer">部署文档</a> · <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">Cloudflare API Tokens</a> · <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">上游源码</a></p>
      <p>用完请及时删除 Token；删除不会影响已部署节点继续运行。</p>
    </footer>
  </div>

  <div id="quickModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="quick-title" hidden>
    <div class="modal-box">
      <div class="modal-head">
        <div><p class="card-kicker">快捷订阅 · QUICK SUB</p><h3 id="quick-title">已有节点 · 快捷生成订阅</h3></div>
        <button id="btnCloseQuick" class="btn btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <p class="modal-desc">无需 Cloudflare Token，填入已有 EdgeTunnel 域名和 UUID 即可离线生成订阅与二维码。</p>
      <div id="quickErr" class="msg msg-err" role="alert" hidden></div>
      <form id="quickForm">
        <div class="field">
          <label for="qsHost">节点域名</label>
          <input id="qsHost" type="text" autocomplete="off" placeholder="如 cfnode-demo.pages.dev" required>
        </div>
        <div class="field">
          <label for="qsUuid">UUID</label>
          <input id="qsUuid" type="text" autocomplete="off" placeholder="36 位标准 UUID" required>
        </div>
        <div class="grid-2">
          <div class="field">
            <label for="qsPath">WS 路径</label>
            <input id="qsPath" type="text" autocomplete="off" value="/">
          </div>
          <div class="field">
            <label for="qsPrefix">节点前缀</label>
            <input id="qsPrefix" type="text" autocomplete="off" value="CF节点">
          </div>
        </div>
        <button id="btnQuickSubmit" class="btn btn-primary btn-block" type="submit">生成订阅与二维码 →</button>
      </form>
    </div>
  </div>

  <div id="screenerModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="screener-title" hidden>
    <div class="modal-box wide-box">
      <div class="modal-head">
        <div><p class="card-kicker">ProxyIP 筛选器 · SCREENER</p><h3 id="screener-title">一键自动淘家宽（ProxyIP 筛选器）</h3></div>
        <button id="btnCloseScreener" class="btn btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <p id="screenerDesc" class="modal-desc">读取上游定时真探针快照：Cloudflare TLS 反代验证 + 双库归属复核，秒出结果，不经你的本机 IP 探测。</p>
      <div class="region-bar">
        <div id="regionPills" class="region-pills" role="group" aria-label="地区筛选">
          <button class="region-pill active" data-region="ALL" type="button">全球全池</button>
          <button class="region-pill" data-region="HK" type="button">香港 HK</button>
          <button class="region-pill" data-region="TW" type="button">台湾 TW</button>
          <button class="region-pill" data-region="JP" type="button">日本 JP</button>
          <button class="region-pill" data-region="SG" type="button">新加坡 SG</button>
          <button class="region-pill" data-region="KR" type="button">韩国 KR</button>
          <button class="region-pill" data-region="US" type="button">美国 US</button>
          <button class="region-pill" data-region="EU" type="button">欧洲 EU</button>
        </div>
        <button id="btnAutoHunt" class="btn btn-primary btn-sm" type="button">🔍 一键自动淘家宽</button>
      </div>
      <div class="filter-row">
        <label class="check-row check-row-inline"><input id="chkOnlyRes" type="checkbox"><span>只看家宽候选</span></label>
        <label class="check-row check-row-inline"><input id="chkOnlyValid" type="checkbox" checked><span>隐藏失效与非反代</span></label>
        <span class="hint">注：ProxyIP 仅对套 CF 站点生效</span>
      </div>
      <div id="screenerMsg" class="msg" role="status" hidden></div>
      <div id="screenerResults" class="screen-list"></div>
      <div class="guide-strip">公开 ProxyIP 仅对套 Cloudflare 的站点生效且随时可能轮换；如需稳定独享出口，请使用自有 SOCKS5 / HTTP 落地。手动粘贴候选或自定义列表检测请在本机运行上游 <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">cf-node-launcher ↗</a>。</div>
    </div>
  </div>

  <div id="qrModal" class="modal-mask" role="dialog" aria-modal="true" aria-labelledby="qrTitle" hidden>
    <div class="modal-box qr-box">
      <div class="modal-head">
        <h3 id="qrTitle">扫码导入</h3>
        <button id="btnCloseQr" class="btn btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <div id="qrPad" class="qr-pad"></div>
      <div class="btn-row btn-row-center">
        <button id="btnCopyQr" class="btn btn-primary btn-sm" type="button">复制链接</button>
      </div>
    </div>
  </div>

  <div id="toast" class="toast" role="status" aria-live="polite" hidden></div>
  <noscript><div class="noscript">本页面需要开启 JavaScript 才能完成 Token 验证与一键部署；你仍可直接访问 <a href="https://github.com/0xkaka/cf-node-launcher">上游项目</a>。</div></noscript>
</div>
{% endraw %}
