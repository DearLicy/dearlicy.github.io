---
aside: false
comments: false
top_img: false
title: EdgeTunnel 节点部署
description: 不用 VPS、不用买域名，用自己的 Cloudflare 账号免费部署 EdgeTunnel 节点。支持订阅、二维码、项目检测、KV 热更新与本地测速。
keywords: [EdgeTunnel, Cloudflare Pages, Workers KV, VLESS, 节点部署, 订阅, DearLicy]
---

{% raw %}
<div id="edgetunnel" class="edgetunnel">
  <div class="edgetunnel-main">
    <section class="et-hero" aria-labelledby="hero-title">
      <div class="et-hero-copy">
        <p class="et-eyebrow"><span class="et-eyebrow-dot" aria-hidden="true"></span>探索 / 工具 · EdgeTunnel × Cloudflare Pages</p>
        <h2 id="hero-title">把 Cloudflare 节点，<span class="et-grad-text">部署到自己的账号里。</span></h2>
        <p class="et-lede">不用 VPS，不用买域名，也不用写代码。准备一个 Cloudflare 账号，按三步操作，就能得到可直接导入 Clash、sing-box、小火箭或 v2rayNG 的节点订阅。</p>
        <div class="et-hero-actions">
          <a class="btn btn-anzhiyu btn-primary btn-lg" href="#step-rail" id="heroStart">开始免费部署 <span aria-hidden="true">↓</span></a>
          <button class="btn btn-anzhiyu btn-ghost" type="button" id="btnOpenQuickSub">已有节点 · 生成订阅</button>
        </div>
        <ul class="et-hero-points" aria-label="使用承诺">
          <li><span class="et-tick" aria-hidden="true">✓</span>Token 只在当前页面内存中</li>
          <li><span class="et-tick" aria-hidden="true">✓</span>部署完成提醒删除 Token</li>
          <li><span class="et-tick" aria-hidden="true">✓</span>节点运行在你自己的账号下</li>
        </ul>
        <p class="et-hero-guide"><a href="#guide">第一次使用？先看准备事项和常见问题 <span aria-hidden="true">↓</span></a></p>
      </div>
      <div class="et-hero-visual">
        <div class="et-flow-card">
          <span class="et-bloom et-bloom-a" aria-hidden="true"></span>
          <span class="et-bloom et-bloom-b" aria-hidden="true"></span>
          <div class="et-flow-head"><span>你会经历什么</span><span class="et-flow-live"><i></i>约 3 分钟</span></div>
          <div class="et-flow-steps">
            <div class="et-flow-step"><span class="et-flow-icon">01</span><div><strong>连接 Cloudflare</strong><small>用一次性 Token 授权</small></div></div>
            <div class="et-flow-connector"><i></i></div>
            <div class="et-flow-step"><span class="et-flow-icon">02</span><div><strong>创建专属节点</strong><small>自动准备 Pages + KV</small></div></div>
            <div class="et-flow-connector"><i></i></div>
            <div class="et-flow-step et-flow-result"><span class="et-flow-icon">03</span><div><strong>导入订阅</strong><small>二维码 / Clash / sing-box</small></div></div>
          </div>
          <div class="et-flow-foot"><span>不收集 Token</span><b>内存直传 · 0 持久化</b></div>
        </div>
      </div>
    </section>

    <div class="et-toolbar" role="group" aria-label="工具状态与快捷入口">
      <span id="apiStatus" class="et-status-pill" data-state="checking" title="正在检查部署服务状态"><i aria-hidden="true"></i><span id="apiStatusText">连接部署服务…</span></span>
      <div class="et-toolbar-actions">
        <button id="btnOpenScreener" class="et-tool-link" type="button">ProxyIP 筛选</button>
        <a class="et-tool-link" href="#guide">使用说明</a>
        <a class="et-tool-link" href="https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/edgetunnel.md" target="_blank" rel="noopener noreferrer">完整文档 ↗</a>
      </div>
    </div>

    <section class="et-trust-strip" aria-label="节点工具能力">
      <div class="et-trust-item"><span class="et-trust-icon">◇</span><div><strong>不用 VPS</strong><small>节点运行在你的 Cloudflare 账号</small></div></div>
      <div class="et-trust-item"><span class="et-trust-icon">◎</span><div><strong>不用买域名</strong><small>默认使用免费的 *.pages.dev</small></div></div>
      <div class="et-trust-item"><span class="et-trust-icon">↻</span><div><strong>后续可调整</strong><small>换出口、换入口、绑域名</small></div></div>
      <div class="et-trust-item"><span class="et-trust-icon">✦</span><div><strong>客户端通用</strong><small>Clash · sing-box · 小火箭 · v2rayNG</small></div></div>
    </section>

    <nav id="step-rail" class="et-step-rail" aria-label="部署步骤">
      <button id="rail1" class="et-step active" type="button" aria-current="step"><span class="et-step-num">01</span><span>连接账号</span></button>
      <span class="et-step-line" aria-hidden="true"><i id="railFill1"></i></span>
      <button id="rail2" class="et-step" type="button" disabled><span class="et-step-num">02</span><span>创建节点</span></button>
      <span class="et-step-line" aria-hidden="true"><i id="railFill2"></i></span>
      <button id="rail3" class="et-step" type="button" disabled><span class="et-step-num">03</span><span>导入订阅</span></button>
    </nav>

    <section id="step1View" class="et-step-panel" aria-labelledby="step1-title">
      <div id="apiNotice" class="note warning modern et-note" hidden>
        <span id="apiNoticeText">正在检查部署服务…</span>
        <button id="btnRetryApi" class="btn btn-anzhiyu btn-ghost btn-xs" type="button">重新检测</button>
      </div>
      <div class="et-split-grid">
        <article class="et-card et-instruction-card">
          <p class="et-kicker">第 1 步 · 获取授权</p>
          <h2 id="step1-title">先准备一个一次性 Token</h2>
          <ol class="et-mini-steps">
            <li><span class="et-mini-num">1</span><span>登录 <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare 控制台 ↗</a>。建议专门注册一个免费小号，不要使用存放主站或重要业务的主力账号。</span></li>
            <li><span class="et-mini-num">2</span><span>点下方按钮打开官方预填页，滑到底点击 <strong>Continue to summary</strong>，再点击 <strong>Create Token → Copy</strong>。</span></li>
            <li><span class="et-mini-num">3</span><span>回到本页粘贴 Token。它只用于这一次部署，验证通过后也只保留在页面内存里。</span></li>
          </ol>
          <a id="cfTokenLink" href="https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_kv_storage%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=*&name=EdgeTunnel%20%E8%8A%82%E7%82%B9%E9%83%A8%E7%BD%B2-%E5%9F%BA%E7%A1%80" target="_blank" rel="noopener noreferrer" class="btn btn-anzhiyu btn-primary btn-block">打开 Cloudflare 创建 Token ↗</a>
          <label class="et-check-row">
            <input id="chkIncludeDns" type="checkbox">
            <span>我打算绑定自己的域名，同时申请 DNS 权限</span>
          </label>
          <div class="note info modern et-note et-inline-note">
            <p>默认只申请部署所需的 3 项权限：Account Settings: Read、Cloudflare Pages: Edit、Workers KV Storage: Edit。刚登录 Cloudflare 后如果令牌页是空白，切回本页再点一次按钮即可。</p>
          </div>
          <div class="et-inline-links">
            <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">管理已有 Token ↗</a>
            <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">上游项目 cf-node-launcher ↗</a>
          </div>
        </article>

        <article class="et-card et-token-card">
          <p class="et-kicker">第 1 步 · 连接账户</p>
          <h2>粘贴 Token，连接 Cloudflare</h2>
          <div id="step1Err" class="note danger modern et-note" role="alert" hidden></div>
          <form id="tokenForm" novalidate>
            <div class="et-field">
              <div class="et-field-head">
                <label for="cfTokenInput">Cloudflare API Token</label>
                <span class="et-field-badge">仅存内存 · 刷新即清空</span>
              </div>
              <div class="et-input-box">
                <input id="cfTokenInput" type="password" autocomplete="off" spellcheck="false" placeholder="粘贴刚创建的一次性 Token" required>
                <button id="btnToggleEye" class="et-eye-btn" type="button" aria-label="显示 Token" aria-pressed="false">显示</button>
              </div>
            </div>
            <button id="btnVerify" class="btn btn-anzhiyu btn-primary btn-block" type="submit">连接并继续 <span aria-hidden="true">→</span></button>
          </form>
          <div id="step1PrivacyNote" class="note success modern et-note et-inline-note">
            <strong>我们不收集你的 Token。</strong>Token 只随本次请求发送给部署 API，再转发到 Cloudflare 官方接口；不会写入浏览器存储、日志或数据库。刷新页面、重新开始或手动清除后立即消失。
          </div>
          <div class="et-security-links">
            <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">创建 / 删除 Token 的官方入口 ↗</a>
            <a href="/privacy/">隐私说明</a>
          </div>
        </article>
      </div>
      <aside class="note danger modern et-note et-important-note" role="note">
        <strong>重要提醒：</strong>请使用专门注册的 Cloudflare 免费小号，不要把节点部署在存放重要网站、主域名、付费订阅或生产业务的主力账号上。部署完成后，请先保存订阅，再前往 <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">Cloudflare 令牌页</a> 删除本次创建的一次性 Token；删除不会影响节点继续运行。
      </aside>
    </section>

    <section id="step2View" class="et-step-panel" aria-labelledby="step2-title" hidden>
      <div class="et-card et-step2-card">
        <div class="et-section-heading">
          <div>
            <p class="et-kicker">第 2 步 · 确认设置</p>
            <h2 id="step2-title">给节点起个名字，然后开始部署</h2>
          </div>
          <button id="btnBack1" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">← 返回上一步</button>
        </div>
        <div id="step2Ok" class="note success modern et-note" role="status" hidden></div>
        <div id="step2Err" class="note danger modern et-note" role="alert" hidden></div>

        <div id="recoverBox" class="et-recover-box" hidden>
          <div class="et-field-head">
            <label>账号里已有 EdgeTunnel 节点</label>
            <span class="et-field-badge">可直接恢复订阅</span>
          </div>
          <div id="recoverChips" class="et-chips"></div>
          <p id="otherProjectsHint" class="et-hint" hidden></p>
        </div>

        <form id="deployForm">
          <div id="accountRow" class="et-field" hidden>
            <label for="accountSelect">选择 Cloudflare 账户</label>
            <select id="accountSelect"></select>
          </div>

          <div class="et-field et-project-field">
            <div class="et-field-head">
              <label for="projectNameInput">节点项目名称</label>
              <span class="et-field-badge">可自定义</span>
            </div>
            <div class="et-project-row">
              <input id="projectNameInput" type="text" autocomplete="off" spellcheck="false" value="dearlicy-edge-kit" placeholder="dearlicy-edge-kit">
              <button id="btnInspectProject" class="btn btn-anzhiyu btn-ghost" type="button">检测项目</button>
              <button id="btnRecoverDetected" class="btn btn-anzhiyu btn-soft" type="button" hidden>恢复此项目</button>
            </div>
            <div id="projectInspectStatus" class="note info modern et-note et-inline-note" hidden></div>
            <p class="et-hint">默认使用 <code>dearlicy-edge-kit</code>。如果你改过名称，也可以填写自己的名称；检测按钮会告诉我们它是不是本工具创建的节点项目。</p>
          </div>

          <div class="et-field">
            <div class="et-field-head">
              <label for="customDomainInput">绑定自己的域名（可选）</label>
              <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer">Cloudflare 域名管理 ↗</a>
            </div>
            <input id="customDomainInput" type="text" autocomplete="off" placeholder="留空即可使用免费的 *.pages.dev">
            <div id="dnsHint" class="et-hint"></div>
          </div>

          <details class="folding-tag et-fold" blue>
            <summary>高级设置（可选）</summary>
            <div class="content">
              <p class="et-fold-lead">不填写也可以正常部署。这里适合需要自定义出口、UUID 或节点名称的用户。</p>
              <div class="et-grid-2">
                <div class="et-field">
                  <div class="et-field-head">
                    <label for="proxyIpInput">ProxyIP 借道落地</label>
                    <button id="btnOpenScreenerFromStep2" class="btn btn-anzhiyu btn-ghost btn-xs" type="button">筛选家宽</button>
                  </div>
                  <input id="proxyIpInput" type="text" autocomplete="off" placeholder="可选，如 IP:443（多个用逗号隔开）">
                </div>
                <div class="et-field">
                  <div class="et-field-head">
                    <label for="outboundProxyInput">全流量落地出口</label>
                    <span class="et-field-badge">可选</span>
                  </div>
                  <input id="outboundProxyInput" type="text" autocomplete="off" placeholder="可选，如 socks5://user:pass@ip:1080">
                </div>
              </div>
              <div class="et-grid-2">
                <div class="et-field">
                  <label for="adminPasswordInput">管理后台密码</label>
                  <input id="adminPasswordInput" type="text" autocomplete="off" placeholder="默认自动生成 12 位随机密码">
                </div>
                <div class="et-field">
                  <label for="customUuidInput">UUID</label>
                  <input id="customUuidInput" type="text" autocomplete="off" placeholder="默认自动生成 UUIDv4">
                </div>
              </div>
              <div class="et-grid-2">
                <div class="et-field">
                  <label for="wsPathInput">WebSocket 路径</label>
                  <input id="wsPathInput" type="text" autocomplete="off" value="/">
                </div>
                <div class="et-field">
                  <label for="nodePrefixInput">节点名称前缀</label>
                  <input id="nodePrefixInput" type="text" autocomplete="off" value="CF节点">
                </div>
              </div>
            </div>
          </details>

          <div class="et-deploy-actions">
            <button id="btnDeploy" class="btn btn-anzhiyu btn-primary btn-lg" type="submit"><span class="btn-label">一键部署 EdgeTunnel</span><span class="btn-meta">约 5~10 秒</span></button>
            <p class="et-hint">节点会部署在你自己的 Cloudflare 账户下。公开 ProxyIP 是共享出口，请勿用于登录银行、支付或高风控账号。部署完成后请立即删除本次 Token。</p>
          </div>
        </form>
      </div>
    </section>

    <section id="step3View" class="et-step-panel" aria-labelledby="step3-title" hidden>
      <div class="et-card result-card">
        <div class="et-result-split">
          <div class="et-result-main">
            <div class="et-result-title-row">
              <div>
                <p class="et-kicker">第 3 步 · 可以使用了</p>
                <h2 id="step3-title">节点已部署，导入订阅就能用</h2>
              </div>
              <div class="et-result-actions">
                <button id="btnCheckReady" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">检测节点连通性</button>
                <button id="btnReset" class="btn btn-anzhiyu btn-ghost btn-sm" type="button" hidden>重新开始</button>
              </div>
            </div>
            <div id="quickSubNote" class="note info modern et-note" hidden>这是离线生成的订阅结果，不需要 Cloudflare Token，也不会创建新的节点项目。</div>
            <div id="readyMsg" class="note info modern et-note" role="status" hidden></div>
            <div class="et-sub-bar">
              <code id="resSubUrl" class="et-sub-url">-</code>
              <button class="btn btn-anzhiyu btn-primary btn-sm" type="button" data-copy="resSubUrl">复制通用订阅</button>
            </div>
            <div class="et-quick-clients">
              <a id="btnDeepClash" class="btn btn-anzhiyu btn-ghost btn-sm" href="#">⚡ 一键导入 Clash</a>
              <a id="btnDeepRocket" class="btn btn-anzhiyu btn-ghost btn-sm" href="#">🚀 小火箭导入</a>
              <a id="btnDeepV2ray" class="btn btn-anzhiyu btn-ghost btn-sm" href="#">📦 v2rayNG</a>
            </div>
            <div class="et-info-strip">
              <span>域名：<strong id="resHost">-</strong></span>
              <span>后台：<a id="resAdminLink" href="#" target="_blank" rel="noopener noreferrer">打开管理面板 ↗</a></span>
              <span id="resPwdWrap">密码：<strong id="resAdminPwd">-</strong> <button class="btn btn-anzhiyu btn-ghost btn-xs" type="button" data-copy="resAdminPwd">复制</button></span>
            </div>
          </div>
          <div class="et-qr-side">
            <div id="inlineQrPad" class="et-qr-pad" aria-label="订阅二维码"></div>
            <div class="et-qr-label">手机扫码直接导入订阅</div>
          </div>
        </div>
      </div>

      <section id="tokenReminder" class="et-card et-token-reminder" aria-labelledby="token-reminder-title">
        <div class="et-reminder-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.4c0 4.5 3.1 7.8 7.5 9.6 4.4-1.8 7.5-5.1 7.5-9.6V6L12 3Z"/><path d="m8.6 12.2 2.2 2.2 4.6-4.8"/></svg>
        </div>
        <div class="et-reminder-body">
          <p class="et-kicker">安全提醒 · 必做</p>
          <h2 id="token-reminder-title">部署完成，请立即删除本次 Token</h2>
          <p>节点配置和订阅已经写入你的 Cloudflare 账户，删除这把一次性 Token 不会影响节点继续运行。删除后，即使页面或网络环境发生变化，也不再有可用的部署凭据。</p>
          <ol class="et-reminder-steps">
            <li>先复制订阅链接，或导入你的客户端并确认可用。</li>
            <li>打开 Cloudflare 官方令牌页，找到本次创建的 Token 并删除。</li>
          </ol>
          <div class="et-reminder-actions">
            <a id="btnDeleteToken" class="btn btn-anzhiyu btn-primary" href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">打开 Cloudflare 令牌页删除 Token ↗</a>
            <button id="btnForgetToken" class="btn btn-anzhiyu btn-ghost" type="button">仅清除本页内存中的 Token</button>
            <label class="et-check-row et-check-row-inline"><input id="chkTokenDeleted" type="checkbox"><span>我已保存订阅并删除 Token</span></label>
          </div>
        </div>
      </section>

      <div class="et-fold-stack">
        <details class="folding-tag et-fold" id="exportDrawer">
          <summary>导出配置与 UUID <span class="et-summary-note">Clash / sing-box / Base64</span></summary>
          <div class="content">
            <div class="et-seg-row">
              <div class="et-seg-tabs" role="tablist" aria-label="配置格式">
                <button class="et-seg-tab active" data-fmt="clash" type="button" role="tab" aria-selected="true">Clash YAML</button>
                <button class="et-seg-tab" data-fmt="singbox" type="button" role="tab" aria-selected="false">sing-box JSON</button>
                <button class="et-seg-tab" data-fmt="base64" type="button" role="tab" aria-selected="false">Base64</button>
                <button class="et-seg-tab" data-fmt="uuid" type="button" role="tab" aria-selected="false">UUID</button>
              </div>
              <div class="et-btn-row">
                <button id="btnCopyFmt" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">复制内容</button>
                <button id="btnDownloadFmt" class="btn btn-anzhiyu btn-soft btn-sm" type="button">下载文件</button>
              </div>
            </div>
            <pre id="fmtPreview" class="et-code-box" tabindex="0"></pre>
          </div>
        </details>

        <details class="folding-tag et-fold" id="nodesDrawer">
          <summary>优选入口与本地测速 <span id="nodeCount" class="et-summary-note">31 个入口</span></summary>
          <div class="content">
            <div class="et-drawer-toolbar">
              <span class="et-hint">测速由当前浏览器直接访问入口，结果只代表 HTTPS 可达性；IP 入口可能受证书校验影响。</span>
              <div class="et-btn-row">
                <button id="btnTestNodes" class="btn btn-anzhiyu btn-primary btn-sm" type="button">⚡ 本地测速</button>
                <button id="btnSaveFastestKv" class="btn btn-anzhiyu btn-soft btn-sm" type="button" hidden>写入最快 16 个到 KV</button>
                <button id="btnToggleCustomEps" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">粘贴自定义入口</button>
                <button id="btnCopyAllNodes" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">复制全部链接</button>
              </div>
            </div>
            <div id="customEpsBox" class="et-subpanel" hidden>
              <div class="et-field">
                <label for="customEpsInput">自定义入口（每行一个：IP或域名:端口#备注）</label>
                <textarea id="customEpsInput" rows="4" placeholder="104.16.132.229:443#香港自选1&#10;visa.cn:443#官方优选"></textarea>
              </div>
              <div class="et-btn-row">
                <button id="btnApplyCustomEps" class="btn btn-anzhiyu btn-primary btn-sm" type="button">热写入 KV 并刷新订阅</button>
                <span id="customEpsHint" class="et-hint">直接更新 Workers KV，不会重新部署 Pages</span>
              </div>
            </div>
            <div id="testMsg" class="note info modern et-note" role="status" hidden></div>
            <div id="nodeList" class="et-node-list"></div>
          </div>
        </details>

        <details class="folding-tag et-fold" id="outboundDrawer">
          <summary>更换落地出口 <span class="et-summary-note">ProxyIP / SOCKS5 · 不重新部署</span></summary>
          <div class="content">
            <div id="outboundMsg" class="note info modern et-note" role="status" hidden></div>
            <form id="outboundForm">
              <div class="et-grid-2">
                <div class="et-field">
                  <label for="kvProxyIpInput">ProxyIP 借道落地（对套 CF 站点生效）</label>
                  <input id="kvProxyIpInput" type="text" autocomplete="off" placeholder="如筛选出的家宽 IP:443（留空关闭）">
                </div>
                <div class="et-field">
                  <label for="kvOutboundProxyInput">SOCKS5 / HTTP 全流量落地</label>
                  <input id="kvOutboundProxyInput" type="text" autocomplete="off" placeholder="如 socks5://user:pass@ip:1080（留空不启用）">
                </div>
              </div>
              <div class="et-btn-row">
                <button id="btnSaveOutboundKv" class="btn btn-anzhiyu btn-primary btn-sm" type="submit">热写入 KV 立即生效</button>
                <button id="btnOpenScreenerFromStep3" class="btn btn-anzhiyu btn-soft btn-sm" type="button">打开 ProxyIP 筛选器</button>
              </div>
            </form>
          </div>
        </details>

        <details class="folding-tag et-fold" id="bindDomainDrawer">
          <summary>绑定自定义域名 <span class="et-summary-note">自动创建 CNAME</span></summary>
          <div class="content">
            <div id="bindMsg" class="note info modern et-note" role="status" hidden></div>
            <form id="bindForm">
              <div class="et-grid-2">
                <div class="et-field">
                  <label for="bindDomainInput">已托管在 Cloudflare 的域名</label>
                  <input id="bindDomainInput" type="text" autocomplete="off" placeholder="如 example.com 或 node.example.com" required>
                </div>
                <div class="et-field">
                  <label for="bindTokenInput">含 DNS 权限的 Token（可复用当前 Token）</label>
                  <input id="bindTokenInput" type="password" autocomplete="off" placeholder="当前 Token 含 DNS 权限时可留空">
                </div>
              </div>
              <div class="et-btn-row">
                <button id="btnBindDomain" class="btn btn-anzhiyu btn-primary btn-sm" type="submit">立即绑定域名</button>
                <a id="cfDnsLink" href="https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=%5B%7B%22key%22%3A%22account_settings%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22page%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22workers_kv_storage%22%2C%22type%22%3A%22edit%22%7D%2C%7B%22key%22%3A%22zone%22%2C%22type%22%3A%22read%22%7D%2C%7B%22key%22%3A%22dns%22%2C%22type%22%3A%22edit%22%7D%5D&accountId=*&zoneId=all&name=EdgeTunnel%20%E8%8A%82%E7%82%B9%E9%83%A8%E7%BD%B2-%E5%90%AB%E5%9F%9F%E5%90%8D" target="_blank" rel="noopener noreferrer" class="btn btn-anzhiyu btn-ghost btn-sm">生成含 DNS 权限的 Token ↗</a>
              </div>
            </form>
          </div>
        </details>
      </div>
    </section>

    <section id="guide" class="et-guide" aria-labelledby="guide-title">
      <div class="et-section-heading et-guide-heading">
        <div>
          <p class="et-kicker">使用说明</p>
          <h2 id="guide-title">开始前，先看这四件事</h2>
        </div>
        <a class="btn btn-anzhiyu btn-ghost btn-sm" href="#step-rail">回到部署 ↑</a>
      </div>
      <div class="et-guide-grid">
        <article class="et-card et-guide-card">
          <span class="et-guide-index" aria-hidden="true">01</span>
          <h3>需要准备什么</h3>
          <p>一个 Cloudflare 账号和一个一次性 API Token 就够了，不需要 VPS，也不强制购买域名。建议使用专门注册的免费小号；默认权限只包含部署所需的最小范围。</p>
        </article>
        <article class="et-card et-guide-card">
          <span class="et-guide-index" aria-hidden="true">02</span>
          <h3>三步就能完成</h3>
          <p>创建 Token → 连接账号 → 确认节点项目名称并部署。部署后可复制订阅、扫码导入客户端；最后记得删除本次 Token。</p>
        </article>
        <article class="et-card et-guide-card">
          <span class="et-guide-index" aria-hidden="true">03</span>
          <h3>部署后还能调整</h3>
          <p>可以导出 Clash、sing-box、Base64 或 UUID，测速后写入最快入口，更换 ProxyIP / SOCKS5 出口，或绑定自己的域名。多数调整不需要重新部署 Pages。</p>
        </article>
        <article class="et-card et-guide-card">
          <span class="et-guide-index" aria-hidden="true">04</span>
          <h3>使用边界</h3>
          <p>公开 ProxyIP 是共享出口，只适合一般浏览，不要用于银行、支付或高风控账号。节点部署在你自己的账号下，本站不托管节点流量，也不保存你的 Token。</p>
        </article>
      </div>
      <div class="et-card et-faq-card">
        <p class="et-kicker">常见问题</p>
        <h3>部署与排障</h3>
        <details class="folding-tag et-fold et-faq">
          <summary>页面显示「部署服务离线」怎么办？</summary>
          <div class="content"><p>说明浏览器暂时连不上部署服务，常见原因是服务尚未部署、网络被拦截或地址不一致。离线时仍可使用「已有节点 · 生成订阅」与本地导出，但不能验证 Token 或部署新节点；稍后点击「重新检测」即可。</p></div>
        </details>
        <details class="folding-tag et-fold et-faq">
          <summary>提示 Token 权限不足或读不到账户？</summary>
          <div class="content"><p>请确认创建的是「账户（Account）」类别的 Token，并包含 Account Settings: Read、Cloudflare Pages: Edit、Workers KV Storage: Edit。绑定自定义域名还需要 Zone: Read 和 DNS: Edit。刚登录后令牌页空白时，切回本页重新点击创建按钮。</p></div>
        </details>
        <details class="folding-tag et-fold et-faq">
          <summary>项目名称提示已被占用？</summary>
          <div class="content"><p>先点击「检测项目」。如果结果显示「不是本工具创建的节点项目」，说明这个名称属于其他 Pages 项目，本工具不会覆盖它，请换一个名称。如果显示「EdgeTunnel 节点项目」，可以恢复订阅或继续更新。</p></div>
        </details>
        <details class="folding-tag et-fold et-faq">
          <summary>刚部署或刚绑域名，为什么检测不通？</summary>
          <div class="content"><p>Pages 首次部署、DNS 记录和 SSL 证书生效需要时间，通常等待 30 秒到 3 分钟再测。自定义域名必须先托管在同一个 Cloudflare 账户下；缺少 DNS 权限时，请重新创建含域名权限的 Token。</p></div>
        </details>
        <details class="folding-tag et-fold et-faq">
          <summary>本地测速超时，但客户端能连？</summary>
          <div class="content"><p>浏览器测速只是带证书校验的 HTTPS 可达性探测，IP 入口可能因此超时，不代表节点协议不可用，请以客户端实际导入结果为准。测速由你的浏览器直接访问节点入口，会暴露本机网络 IP，但不经过本站部署 API。</p></div>
        </details>
        <details class="folding-tag et-fold et-faq">
          <summary>删除 Token 后，已经部署的节点会停吗？</summary>
          <div class="content"><p>不会。删除 Token 只撤销后续调用 Cloudflare API 的管理权限，Pages 项目、KV 和节点继续运行。想彻底下线，请到 Cloudflare 控制台删除对应的 Pages 项目和 KV 命名空间。</p></div>
        </details>
      </div>
    </section>

    <footer class="et-footer">
      <p>EdgeTunnel 是 <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">cf-node-launcher</a> 的博客集成版。工具页与博客共用导航、背景、页脚与亮暗主题，部署服务由无状态 Cloudflare Pages 函数提供。</p>
      <p><a href="#guide">使用说明</a> · <a href="/privacy/">隐私说明</a> · <a href="https://github.com/DearLicy/dearlicy.github.io/blob/main/docs/edgetunnel.md" target="_blank" rel="noopener noreferrer">完整文档</a> · <a href="https://dash.cloudflare.com/profile/api-tokens" target="_blank" rel="noopener noreferrer">Cloudflare API Tokens</a> · <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">上游源码</a></p>
      <p>用完请及时删除 Token；删除不会影响已部署节点继续运行。</p>
    </footer>
  </div>

  <div id="quickModal" class="et-modal-mask" role="dialog" aria-modal="true" aria-labelledby="quick-title" hidden>
    <div class="et-modal-box">
      <div class="et-modal-head">
        <div><p class="et-kicker">快捷订阅</p><h3 id="quick-title">已有节点 · 生成订阅</h3></div>
        <button id="btnCloseQuick" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <p class="et-modal-desc">不需要 Cloudflare Token。填入已有 EdgeTunnel 域名和 UUID，即可在本地生成订阅与二维码。</p>
      <div id="quickErr" class="note danger modern et-note" role="alert" hidden></div>
      <form id="quickForm">
        <div class="et-field">
          <label for="qsHost">节点域名</label>
          <input id="qsHost" type="text" autocomplete="off" placeholder="如 your-node.pages.dev" required>
        </div>
        <div class="et-field">
          <label for="qsUuid">UUID</label>
          <input id="qsUuid" type="text" autocomplete="off" placeholder="36 位标准 UUID" required>
        </div>
        <div class="et-grid-2">
          <div class="et-field">
            <label for="qsPath">WebSocket 路径</label>
            <input id="qsPath" type="text" autocomplete="off" value="/">
          </div>
          <div class="et-field">
            <label for="qsPrefix">节点名称前缀</label>
            <input id="qsPrefix" type="text" autocomplete="off" value="CF节点">
          </div>
        </div>
        <button id="btnQuickSubmit" class="btn btn-anzhiyu btn-primary btn-block" type="submit">生成订阅与二维码 →</button>
      </form>
    </div>
  </div>

  <div id="screenerModal" class="et-modal-mask" role="dialog" aria-modal="true" aria-labelledby="screener-title" hidden>
    <div class="et-modal-box et-wide-box">
      <div class="et-modal-head">
        <div><p class="et-kicker">ProxyIP 筛选器</p><h3 id="screener-title">一键自动淘家宽</h3></div>
        <button id="btnCloseScreener" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <p id="screenerDesc" class="et-modal-desc">读取上游定时真探针快照：Cloudflare TLS 反代验证 + 双库归属复核，快速给出结果，不经你的本机 IP 探测。</p>
      <div class="et-region-bar">
        <div id="regionPills" class="et-region-pills" role="group" aria-label="地区筛选">
          <button class="et-region-pill active" data-region="ALL" type="button">全球全池</button>
          <button class="et-region-pill" data-region="HK" type="button">香港 HK</button>
          <button class="et-region-pill" data-region="TW" type="button">台湾 TW</button>
          <button class="et-region-pill" data-region="JP" type="button">日本 JP</button>
          <button class="et-region-pill" data-region="SG" type="button">新加坡 SG</button>
          <button class="et-region-pill" data-region="KR" type="button">韩国 KR</button>
          <button class="et-region-pill" data-region="US" type="button">美国 US</button>
          <button class="et-region-pill" data-region="EU" type="button">欧洲 EU</button>
        </div>
        <button id="btnAutoHunt" class="btn btn-anzhiyu btn-primary btn-sm" type="button">🔍 一键自动淘家宽</button>
      </div>
      <div class="et-filter-row">
        <label class="et-check-row et-check-row-inline"><input id="chkOnlyRes" type="checkbox"><span>只看家宽候选</span></label>
        <label class="et-check-row et-check-row-inline"><input id="chkOnlyValid" type="checkbox" checked><span>隐藏失效与非反代</span></label>
        <span class="et-hint">ProxyIP 仅对套 CF 站点生效</span>
      </div>
      <div id="screenerMsg" class="note info modern et-note" role="status" hidden></div>
      <div id="screenerResults" class="et-screen-list"></div>
      <div class="note warning modern et-note et-guide-strip">公开 ProxyIP 仅对套 Cloudflare 的站点生效且随时可能轮换；如需稳定独享出口，请使用自有 SOCKS5 / HTTP 落地。手动粘贴候选或自定义列表检测请在本机运行上游 <a href="https://github.com/0xkaka/cf-node-launcher" target="_blank" rel="noopener noreferrer">cf-node-launcher ↗</a>。</div>
    </div>
  </div>

  <div id="qrModal" class="et-modal-mask" role="dialog" aria-modal="true" aria-labelledby="qrTitle" hidden>
    <div class="et-modal-box et-qr-box">
      <div class="et-modal-head">
        <h3 id="qrTitle">扫码导入</h3>
        <button id="btnCloseQr" class="btn btn-anzhiyu btn-ghost btn-sm" type="button">关闭</button>
      </div>
      <div id="qrPad" class="et-qr-pad"></div>
      <div class="et-btn-row et-btn-row-center">
        <button id="btnCopyQr" class="btn btn-anzhiyu btn-primary btn-sm" type="button">复制链接</button>
      </div>
    </div>
  </div>

  <div id="toast" class="et-toast" role="status" aria-live="polite" hidden></div>
  <noscript><div class="et-noscript">本页面需要开启 JavaScript 才能完成 Token 验证与一键部署；你仍可直接访问 <a href="https://github.com/0xkaka/cf-node-launcher">上游项目</a>。</div></noscript>
</div>
{% endraw %}
