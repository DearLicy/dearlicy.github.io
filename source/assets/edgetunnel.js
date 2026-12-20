// Embedded EdgeTunnel console for the Anzhiyu blog page. Loaded by tools/finalize.mjs with PJAX support.
(function () {
  'use strict';

  if (window.__dearlicyEdgeTunnelLoaded) return;
  window.__dearlicyEdgeTunnelLoaded = true;

  const API_BASE = (
    document.querySelector('meta[name="edgetunnel-api"]')?.getAttribute('content') || ''
  ).replace(/\/+$/, '');

  const CF_TOKEN_BASIC_URL =
    'https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=' +
    encodeURIComponent(
      JSON.stringify([
        { key: 'account_settings', type: 'read' },
        { key: 'page', type: 'edit' },
        { key: 'workers_kv_storage', type: 'edit' },
      ]),
    ) +
    '&accountId=*&name=' +
    encodeURIComponent('EdgeTunnel 节点部署-基础');

  const CF_TOKEN_FULL_URL =
    'https://dash.cloudflare.com/profile/api-tokens?permissionGroupKeys=' +
    encodeURIComponent(
      JSON.stringify([
        { key: 'account_settings', type: 'read' },
        { key: 'page', type: 'edit' },
        { key: 'workers_kv_storage', type: 'edit' },
        { key: 'zone', type: 'read' },
        { key: 'dns', type: 'edit' },
      ]),
    ) +
    '&accountId=*&zoneId=all&name=' +
    encodeURIComponent('EdgeTunnel 节点部署-含域名');

  const TOKEN_DELETE_URL = 'https://dash.cloudflare.com/profile/api-tokens';
  const MODAL_IDS = ['quickModal', 'screenerModal', 'qrModal'];
  const NODE_PROBE_TIMEOUT_MS = 3500;
  const NODE_PROBE_CONCURRENCY = 6;
  const BACKGROUND_INERT_SELECTORS = [
    '.edgetunnel-main',
    '#page-header',
    '#footer',
    '#rightside',
    '#sidebar',
    '#sidebar-menus',
    '#rightMenu',
    '#local-search',
    '#search-mask',
  ];

  const state = {
    mounted: false,
    disposed: true,
    instanceController: null,
    requestController: null,
    busyButtons: new Map(),
    step: 1,
    apiOnline: false,
    token: '',
    accounts: [],
    accountId: '',
    hasDnsPermission: false,
    zones: [],
    projects: [],
    deployment: null,
    fmt: 'clash',
    qrText: '',
    lastTestedSorted: [],
    lastLatencyMap: null,
    screenerData: null,
    screenerRegion: 'ALL',
    activeModal: null,
    lastFocus: null,
    toastTimer: null,
    toastHideTimer: null,
    activeProbes: new Set(),
    recovering: false,
    inspecting: false,
    inspectedProject: null,
  };

  const $ = (id) => document.getElementById(id);

  function setText(id, value) {
    const el = $(id);
    if (el) el.textContent = value;
  }

  function setMessage(el, kind, text) {
    if (!el) return;
    const noteKind = {
      'msg-ok': 'success',
      'msg-err': 'danger',
      'msg-info': 'info',
      'msg-warn': 'warning',
    }[kind] || 'info';
    el.className = `note ${noteKind} modern et-note`;
    el.textContent = text;
    el.hidden = false;
  }

  function hideMessage(el) {
    if (!el) return;
    el.hidden = true;
    el.textContent = '';
  }

  function isAlive() {
    return state.mounted && !state.disposed && Boolean($('edgetunnel'));
  }

  function cancelledError() {
    const error = new Error('cancelled');
    error.cancelled = true;
    return error;
  }

  function isCancelled(error) {
    return Boolean(error && error.cancelled);
  }

  function listen(target, type, handler, options) {
    if (!target || !state.instanceController) return;
    target.addEventListener(type, handler, {
      ...(options || {}),
      signal: state.instanceController.signal,
    });
  }

  async function withBusy(btn, busyText, task) {
    if (!isAlive()) return;
    if (!btn) return task();
    const originalHtml = btn.innerHTML;
    const wasDisabled = btn.disabled;
    if (!state.busyButtons.has(btn)) {
      state.busyButtons.set(btn, { originalHtml, wasDisabled });
    }
    btn.disabled = true;
    btn.textContent = busyText;
    try {
      return await task();
    } finally {
      state.busyButtons.delete(btn);
      if (btn.isConnected) {
        btn.disabled = wasDisabled;
        btn.innerHTML = originalHtml;
      }
    }
  }

  function showToast(message) {
    if (!isAlive()) return;
    const el = $('toast');
    if (!el) return;
    clearTimeout(state.toastTimer);
    clearTimeout(state.toastHideTimer);
    el.textContent = message;
    el.hidden = false;
    el.classList.remove('is-show');
    void el.offsetWidth;
    el.classList.add('is-show');
    state.toastTimer = setTimeout(() => {
      el.classList.remove('is-show');
      state.toastHideTimer = setTimeout(() => {
        if (!el.classList.contains('is-show')) el.hidden = true;
      }, 230);
    }, 2500);
  }

  async function copyText(text, label) {
    if (!text) return;
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch (_) {}
    if (!isAlive()) return;
    if (!copied) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none';
      document.body.appendChild(area);
      area.select();
      try {
        copied = document.execCommand('copy');
      } catch (_) {
        copied = false;
      }
      area.remove();
    }
    showToast(copied ? `已复制${label || ''}` : '复制失败，请手动选择文本复制');
  }

  function downloadFile(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已下载 ${name}`);
  }

  function apiUrl(path) {
    return `${API_BASE}${path}`;
  }

  async function apiRequest(path, { method = 'GET', body = null, timeout = 20000 } = {}) {
    if (!isAlive() || !state.requestController || state.requestController.signal.aborted) {
      throw cancelledError();
    }
    const controller = new AbortController();
    let parentAborted = false;
    const onParentAbort = () => {
      parentAborted = true;
      controller.abort();
    };
    state.requestController.signal.addEventListener('abort', onParentAbort, { once: true });
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const options = {
        method,
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
        headers: {},
      };
      if (body !== null) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
      const response = await fetch(apiUrl(path), options);
      let data = null;
      try {
        data = await response.json();
      } catch (_) {
        data = null;
      }
      if (!response.ok || !data || data.ok === false) {
        const error = new Error((data && data.error) || `部署 API 返回 HTTP ${response.status}`);
        error.status = response.status;
        throw error;
      }
      if (parentAborted || !isAlive()) {
        throw cancelledError();
      }
      return data;
    } catch (error) {
      if (isCancelled(error)) throw error;
      if (parentAborted || !isAlive()) throw cancelledError();
      if (error && error.name === 'AbortError') {
        throw new Error('请求超时，请稍后重试。');
      }
      if (error instanceof TypeError) {
        throw new Error('无法连接部署 API，请检查网络或稍后重试。');
      }
      throw error;
    } finally {
      clearTimeout(timer);
      state.requestController?.signal.removeEventListener('abort', onParentAbort);
    }
  }

  function apiPost(path, payload, timeout = 30000) {
    return apiRequest(path, { method: 'POST', body: payload, timeout });
  }

  function syncTokenLinks() {
    const full = Boolean($('chkIncludeDns')?.checked);
    const createLink = $('cfTokenLink');
    const dnsLink = $('cfDnsLink');
    if (createLink) createLink.href = full ? CF_TOKEN_FULL_URL : CF_TOKEN_BASIC_URL;
    if (dnsLink) dnsLink.href = CF_TOKEN_FULL_URL;
  }

  async function checkApiHealth() {
    if (!isAlive()) return false;
    const pill = $('apiStatus');
    const text = $('apiStatusText');
    const notice = $('apiNotice');
    const noticeText = $('apiNoticeText');
    if (pill) {
      pill.dataset.state = 'checking';
      pill.title = '正在检查部署 API 状态';
    }
    if (text) text.textContent = '连接部署 API…';
    try {
      const data = await apiRequest('/api/health', { timeout: 8000 });
      if (!isAlive()) return false;
      if (!data || data.mode !== 'worker') {
        throw new Error('部署 API 返回了未知状态。');
      }
      state.apiOnline = true;
      if (pill) {
        pill.dataset.state = 'ok';
        pill.title = `部署 API 在线${data.version ? ` · v${data.version}` : ''}`;
      }
      if (text) text.textContent = '部署 API 在线';
      if (notice) notice.hidden = true;
      return true;
    } catch (error) {
      if (!isAlive() || isCancelled(error)) return false;
      state.apiOnline = false;
      if (pill) {
        pill.dataset.state = 'error';
        pill.title = error.message;
      }
      if (text) text.textContent = '部署 API 离线';
      if (notice && noticeText) {
        notice.className = 'note warning modern et-note';
        notice.hidden = false;
        noticeText.textContent = `无法连接部署 API：${error.message} 页面仍可离线生成订阅，但验证 Token 和创建节点需要部署 API 在线。`;
      }
      return false;
    }
  }

  function nodeKey(node) {
    return `${String(node?.server || '')}:${Number(node?.port) || 443}`;
  }

  function inferNodePrefix(subscription) {
    const first = Array.isArray(subscription?.nodes) && subscription.nodes[0]
      ? String(subscription.nodes[0].label || '')
      : '';
    if (first.endsWith('-默认直连')) {
      const prefix = first.slice(0, -5).trim();
      return prefix || 'CF节点';
    }
    return 'CF节点';
  }

  function renderQr(container, value, size) {
    if (!container) return;
    try {
      if (!window.EdgeTunnelQR || typeof window.EdgeTunnelQR.toSvg !== 'function') {
        throw new Error('二维码组件尚未加载。');
      }
      container.innerHTML = window.EdgeTunnelQR.toSvg(String(value || ''), size);
    } catch (error) {
      container.textContent = error.message || '二维码生成失败';
    }
  }

  function setStep(step, { scroll = true } = {}) {
    state.step = step;
    $('step1View').hidden = step !== 1;
    $('step2View').hidden = step !== 2;
    $('step3View').hidden = step !== 3;
    $('btnReset').hidden = step === 1;

    [1, 2, 3].forEach((number) => {
      const button = $(`rail${number}`);
      if (!button) return;
      button.classList.toggle('active', number === step);
      button.classList.toggle('done', number < step);
      if (number === step) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
    $('rail2').disabled = !state.token;
    $('rail3').disabled = !state.deployment;
    $('railFill1').classList.toggle('filled', step >= 2);
    $('railFill2').classList.toggle('filled', step >= 3);

    if (scroll) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function renderAccounts() {
    const select = $('accountSelect');
    select.replaceChildren();
    for (const account of state.accounts) {
      const option = document.createElement('option');
      option.value = account.id;
      option.textContent = `${account.name || account.id} (${String(account.id || '').slice(0, 8)}…)`;
      select.appendChild(option);
    }
    select.value = state.accountId;
    $('accountRow').hidden = state.accounts.length <= 1;
  }

  function updateAccountSummary() {
    const account = state.accounts.find((item) => item.id === state.accountId) || state.accounts[0];
    const name = (account && account.name) || state.accountId || 'Cloudflare';
    const summary = $('step2Ok');
    const suffix = state.hasDnsPermission
      ? ` · 已含域名 DNS 权限（${state.zones.length} 个托管域名）`
      : ' · 最小 3 项权限模式';
    setMessage(summary, 'msg-ok', `已连接 Cloudflare 账户「${name}」${suffix}`);
  }

  function syncDnsUI() {
    const input = $('customDomainInput');
    const hint = $('dnsHint');
    if (state.hasDnsPermission) {
      input.disabled = false;
      hint.textContent = state.zones.length
        ? `检测到托管域名：${state.zones.map((zone) => zone.name).slice(0, 4).join('、')}（填根域名会自动用 node.<域名>）`
        : '已具备 DNS 权限；若要绑域名，请先在 Cloudflare 添加站点。';
    } else {
      input.value = '';
      input.disabled = true;
      hint.textContent = '当前为最小 3 项权限，默认使用 *.pages.dev 免费域名；部署完可随时补绑自有域名。';
    }
  }

  function renderProjects() {
    const box = $('recoverBox');
    const chips = $('recoverChips');
    const otherHint = $('otherProjectsHint');
    chips.replaceChildren();
    const projects = Array.isArray(state.projects) ? state.projects : [];
    const managed = projects.filter((project) => project && project.is_managed);
    const others = projects.filter((project) => project && !project.is_managed);
    if (!projects.length) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    for (const project of managed) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip btn-anzhiyu';
      chip.title = `恢复 ${project.name} 的订阅`;
      const label = document.createElement('span');
      label.textContent = project.name;
      chip.appendChild(label);
      const tag = document.createElement('span');
      tag.className = 'chip-tag';
      tag.textContent = project.managed_kind === 'legacy' ? '旧版节点 · 可恢复' : 'EdgeTunnel · 可恢复';
      chip.appendChild(tag);
      listen(chip, 'click', () => recoverProject(project.name));
      chips.appendChild(chip);
    }
    if (otherHint) {
      otherHint.hidden = !others.length;
      if (others.length) {
        const names = others.slice(0, 3).map((project) => project.name).join('、');
        otherHint.textContent = `账号中还有 ${others.length} 个其他 Pages 项目${names ? `（${names}${others.length > 3 ? '…' : ''}）` : ''}，本工具不会读取或修改它们。`;
      }
    }
  }

  function clearProjectInspection() {
    state.inspectedProject = null;
    const status = $('projectInspectStatus');
    if (status) {
      status.hidden = true;
      status.textContent = '';
    }
    const recover = $('btnRecoverDetected');
    if (recover) recover.hidden = true;
  }

  function normalizeProjectNameInput() {
    const input = $('projectNameInput');
    if (!input) return '';
    const value = input.value.trim().toLowerCase();
    if (value !== input.value) input.value = value;
    return value;
  }

  function buildProjectInspectionFromList(name, projects) {
    const project = (Array.isArray(projects) ? projects : []).find(
      (item) => String((item && item.name) || '').trim().toLowerCase() === name,
    );
    if (!project) {
      return {
        ok: true,
        exists: false,
        project_name: name,
        is_managed: false,
        managed_kind: null,
        reason: 'not_found',
        message: `未找到名为「${name}」的 Pages 项目，可以使用这个名称部署新节点。`,
        compat: true,
      };
    }
    const managed = Boolean(project.is_managed);
    return {
      ok: true,
      exists: true,
      project_name: name,
      is_managed: managed,
      managed_kind: project.managed_kind || (managed ? 'legacy' : null),
      reason: managed ? 'managed' : 'not_managed',
      project,
      message: managed
        ? '这是本工具创建的 EdgeTunnel 节点项目，可直接恢复订阅或继续更新部署。'
        : '该项目已存在，但不是本工具创建的节点项目，本工具不会修改它。请换一个项目名。',
      compat: true,
    };
  }

  async function inspectProjectName({ announce = true } = {}) {
    if (!isAlive()) return null;
    const input = $('projectNameInput');
    const status = $('projectInspectStatus');
    const recover = $('btnRecoverDetected');
    const name = normalizeProjectNameInput();
    if (!name) {
      setMessage(status, 'msg-err', '请先填写节点项目名称。');
      if (recover) recover.hidden = true;
      return null;
    }
    if (!/^[a-z0-9][a-z0-9-]{1,56}[a-z0-9]$/.test(name)) {
      setMessage(status, 'msg-err', '项目名称需要 3~58 位，只能使用小写字母、数字和连字符，且首尾不能是连字符。');
      if (recover) recover.hidden = true;
      return null;
    }
    if (!state.token || !state.accountId) {
      setMessage(status, 'msg-err', '请先返回上一步，用 Token 连接 Cloudflare 账户。');
      if (recover) recover.hidden = true;
      return null;
    }
    if (state.inspecting) return null;
    state.inspecting = true;
    if (announce) setMessage(status, 'msg-info', `正在检测项目「${name}」…`);
    try {
      let data;
      try {
        data = await apiPost('/api/inspect-project', {
          token: state.token,
          account_id: state.accountId,
          project_name: name,
        }, 20000);
      } catch (error) {
        if (isCancelled(error) || !error || error.status !== 404) throw error;
        const listed = await apiPost('/api/list-projects', {
          token: state.token,
          account_id: state.accountId,
        }, 20000);
        data = buildProjectInspectionFromList(name, listed.projects);
      }
      if (!isAlive()) return null;
      state.inspectedProject = data;
      if (data.is_managed) {
        setMessage(
          status,
          'msg-ok',
          `${data.message}${data.managed_kind === 'legacy' ? '（识别为旧版节点项目）' : ''}`,
        );
      } else if (data.exists) {
        setMessage(status, 'msg-err', data.message);
      } else {
        setMessage(status, 'msg-info', data.message);
      }
      if (recover) recover.hidden = !data.is_managed;
      return data;
    } catch (error) {
      if (!isAlive() || isCancelled(error)) return null;
      state.inspectedProject = null;
      setMessage(status, 'msg-err', `检测失败：${error.message}`);
      if (recover) recover.hidden = true;
      return null;
    } finally {
      if (isAlive()) state.inspecting = false;
    }
  }

  async function recoverProject(name) {
    if (!isAlive()) return;
    if (!state.token || !name) {
      setMessage($('step2Err'), 'msg-err', '当前内存中没有可用 Token，请返回上一步重新验证。');
      return;
    }
    if (state.recovering) return;
    state.recovering = true;
    hideMessage($('step2Err'));
    showToast(`正在恢复 ${name}…`);
    try {
      const data = await apiPost('/api/recover-pages', {
        token: state.token,
        account_id: state.accountId,
        project_name: name,
      });
      if (!isAlive()) return;
      showResult(data, { quick: false });
      showToast(`已恢复项目 ${name}`);
    } catch (error) {
      if (!isAlive() || isCancelled(error)) return;
      setMessage($('step2Err'), 'msg-err', error.message);
    } finally {
      if (isAlive()) state.recovering = false;
    }
  }

  function showResult(dep, { quick = false, scroll = true } = {}) {
    if (!isAlive()) return;
    if (!dep || !dep.subscription) {
      setMessage($('step2Err'), 'msg-err', '部署接口未返回有效的订阅配置。');
      return;
    }
    const sub = dep.subscription;
    state.deployment = dep;
    state.deployment._node_prefix = inferNodePrefix(sub);
    state.lastTestedSorted = [];
    state.lastLatencyMap = null;
    state.fmt = 'clash';

    $('quickSubNote').hidden = !quick;
    $('step3-title').textContent = quick ? '订阅已生成，立即使用' : '节点已部署，立即使用';
    const kicker = document.querySelector('#step3View .result-card .et-kicker');
    if (kicker) kicker.textContent = quick ? '快捷订阅 · 已就绪' : 'STEP 03 · 已就绪';

    setText('resSubUrl', sub.universal_url || '-');
    setText('resHost', sub.host || '-');
    $('resAdminLink').href = sub.admin_url || '#';
    $('resPwdWrap').hidden = !dep.admin_password;
    setText('resAdminPwd', dep.admin_password || '');

    const deepLinks = sub.deep_links || {};
    const deepMap = [
      ['btnDeepClash', deepLinks.clash],
      ['btnDeepRocket', deepLinks.shadowrocket],
      ['btnDeepV2ray', deepLinks.v2rayng],
    ];
    for (const [id, href] of deepMap) {
      const link = $(id);
      link.href = href || '#';
      link.hidden = !href;
    }

    renderQr($('inlineQrPad'), sub.universal_url, 166);

    const hasToken = Boolean(state.token) && !quick;
    const reminder = $('tokenReminder');
    reminder.hidden = !hasToken;
    reminder.classList.remove('is-confirmed', 'is-forgotten');
    $('chkTokenDeleted').checked = false;
    $('btnForgetToken').disabled = false;
    $('btnForgetToken').textContent = '仅清除本页内存中的 Token';
    $('btnDeleteToken').href = TOKEN_DELETE_URL;

    const hasKv = Boolean(dep.project_name && state.token);
    $('bindDomainDrawer').hidden = !hasKv;
    $('outboundDrawer').hidden = !hasKv;
    $('btnToggleCustomEps').hidden = false;
    $('btnApplyCustomEps').textContent = hasKv
      ? '热写入 KV 并刷新订阅'
      : '应用自定义入口并刷新订阅';
    $('customEpsHint').textContent = hasKv
      ? '直接更新 Workers KV，不会重新部署 Pages'
      : '免 Token 模式下将立即刷新本地 Clash / sing-box / Base64 与测速列表';
    $('btnSaveFastestKv').hidden = true;
    $('customEpsBox').hidden = true;
    $('kvProxyIpInput').value = dep.proxy_ip || '';
    $('kvOutboundProxyInput').value = dep.outbound_proxy || '';
    $('bindTokenInput').value = '';
    $('bindDomainInput').value =
      dep.active_host && !String(dep.active_host).endsWith('.pages.dev') ? dep.active_host : '';

    hideMessage($('outboundMsg'));
    hideMessage($('bindMsg'));
    hideMessage($('testMsg'));
    hideMessage($('readyMsg'));

    if (dep.custom_domain_result && dep.custom_domain_result.ok === false) {
      setMessage(
        $('readyMsg'),
        'msg-err',
        `节点已部署到 ${dep.pages_host || sub.host}，但自定义域名绑定失败：${dep.custom_domain_result.error || '未知错误'}`,
      );
    } else if (dep.custom_domain_result && dep.custom_domain_result.ok) {
      setMessage(
        $('readyMsg'),
        'msg-ok',
        `已自动建 CNAME 并绑定 ${dep.custom_domain_result.hostname || sub.host}（状态：${dep.custom_domain_result.status || 'pending'}），SSL 约 1~3 分钟生效。`,
      );
    }

    renderFmtPreview();
    renderNodes(Array.isArray(sub.nodes) ? sub.nodes : [], null);
    setStep(3, { scroll });
  }

  function renderFmtPreview() {
    if (!state.deployment || !state.deployment.subscription) return;
    const sub = state.deployment.subscription;
    document.querySelectorAll('.seg-tab[data-fmt]').forEach((tab) => {
      const active = tab.getAttribute('data-fmt') === state.fmt;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    const map = {
      clash: sub.clash_yaml,
      singbox: sub.singbox_json,
      base64: sub.base64_content,
      uuid: sub.uuid,
    };
    $('fmtPreview').textContent = map[state.fmt] || '';
    $('btnDownloadFmt').hidden = state.fmt === 'uuid';
  }

  function renderNodes(nodes, latMap) {
    $('nodeCount').textContent = String(nodes.length);
    const list = $('nodeList');
    list.replaceChildren();
    const fragment = document.createDocumentFragment();

    for (const node of nodes) {
      const row = document.createElement('div');
      row.className = 'node-row';

      const info = document.createElement('div');
      const name = document.createElement('strong');
      name.className = 'node-name';
      name.textContent = node.label || '节点';
      const address = document.createElement('div');
      address.className = 'node-sub';
      address.textContent = `${node.server}:${Number(node.port) || 443}`;
      info.append(name, address);

      const actions = document.createElement('div');
      actions.className = 'et-btn-row';
      const result = latMap ? latMap.get(nodeKey(node)) : null;
      if (result) {
        const pill = document.createElement('span');
        const latency = Number(result.latency_ms) || 0;
        const tone = !result.ok
          ? 'ms-bad'
          : latency <= 250
            ? 'ms-good'
            : latency <= 800
              ? 'ms-mid'
              : 'ms-bad';
        pill.className = `ms-pill ${tone}`;
        pill.textContent = result.ok ? `${latency} ms` : '超时';
        actions.appendChild(pill);
      }

      const qrButton = document.createElement('button');
      qrButton.type = 'button';
      qrButton.className = 'btn btn-anzhiyu btn-ghost btn-sm';
      qrButton.textContent = '扫码';
      listen(qrButton, 'click', () => openQr(node.label || '节点', node.uri));

      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'btn btn-anzhiyu btn-ghost btn-sm';
      copyButton.textContent = '复制';
      listen(copyButton, 'click', () => copyText(node.uri, ` ${node.label || '节点'}`));

      actions.append(qrButton, copyButton);
      row.append(info, actions);
      fragment.appendChild(row);
    }
    list.appendChild(fragment);
  }

  function setBackgroundInert(inert) {
    for (const selector of BACKGROUND_INERT_SELECTORS) {
      document.querySelectorAll(selector).forEach((el) => {
        el.inert = inert;
      });
    }
  }

  function trapFocus(event, modal) {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(
      modal.querySelectorAll(
        'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => !el.hidden && el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(id, focusSelector) {
    if (!isAlive()) return;
    if (state.activeModal && state.activeModal !== id) {
      closeModal(state.activeModal, { restoreFocus: false });
    }
    const modal = $(id);
    if (!modal) return;
    if (!state.activeModal) {
      state.lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    }
    state.activeModal = id;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    setBackgroundInert(true);
    const target = (focusSelector && modal.querySelector(focusSelector)) ||
      modal.querySelector('button, input, a[href]');
    if (target) setTimeout(() => target.focus(), 0);
  }

  function closeModal(id, { restoreFocus = true } = {}) {
    const modalId = id || state.activeModal;
    const modal = modalId ? $(modalId) : null;
    if (!modal) return;
    modal.hidden = true;
    if (!id || id === state.activeModal) {
      state.activeModal = null;
      document.body.classList.remove('modal-open');
      setBackgroundInert(false);
      if (restoreFocus && state.lastFocus && document.contains(state.lastFocus)) {
        const target = state.lastFocus;
        state.lastFocus = null;
        target.focus({ preventScroll: true });
      } else {
        state.lastFocus = null;
      }
    }
  }

  function openQr(title, text) {
    state.qrText = text;
    $('qrTitle').textContent = title;
    renderQr($('qrPad'), text, 220);
    openModal('qrModal', '#btnCloseQr');
  }

  function openQuickModal() {
    hideMessage($('quickErr'));
    openModal('quickModal', '#qsHost');
  }

  function openScreenerModal() {
    hideMessage($('screenerMsg'));
    openModal('screenerModal', '#btnCloseScreener');
    if (state.apiOnline && !state.screenerData && !$('btnAutoHunt').disabled) {
      runAutoHunt();
    } else if (!state.apiOnline && !state.screenerData) {
      setMessage(
        $('screenerMsg'),
        'msg-info',
        '部署 API 当前显示离线，可点击「一键自动淘家宽」重试；若仍失败请检查 Pages API 是否已部署。',
      );
    } else {
      renderScreenerResults();
    }
  }

  async function runAutoHunt() {
    if (!isAlive()) return;
    const button = $('btnAutoHunt');
    const message = $('screenerMsg');
    const results = $('screenerResults');
    await withBusy(button, '拉取快照中…', async () => {
      if (!isAlive()) return;
      setMessage(message, 'msg-info', '正在读取上游定时真探针快照并筛选地区…');
      results.replaceChildren();
      try {
        const data = await apiPost(
          '/api/auto-hunt-proxyips',
          { region: state.screenerRegion },
          20000,
        );
        if (!isAlive()) return;
        state.screenerData = data;
        const region = data.region_label || state.screenerRegion;
        const text = data.updated_at_cst
          ? `实时家宽池已加载（更新于 ${data.updated_at_cst} · ${region}）：拉取 ${data.harvested_total ?? 0} 个候选 → 真 CF 反代可用 ${data.cf_verified_count ?? 0} 个，其中实测家宽 ${data.residential_count ?? 0} 个。`
          : `自动淘池完成（${data.elapsed_sec ?? '?'}s · ${region}）：拉取 ${data.harvested_total ?? 0} 个候选 → 精测 ${data.total ?? 0} 个 → 真 CF 反代可用 ${data.cf_verified_count ?? 0} 个，其中实测家宽 ${data.residential_count ?? 0} 个。`;
        setMessage(message, Number(data.residential_count) > 0 ? 'msg-ok' : 'msg-info', text);
        renderScreenerResults();
      } catch (error) {
        if (!isAlive() || isCancelled(error)) return;
        setMessage(message, 'msg-err', error.message);
      }
    });
  }

  async function applyScreenerProxy(raw) {
    if (!isAlive()) return;
    const canHotWrite = Boolean(state.deployment && state.deployment.project_name && state.token);
    if (canHotWrite) {
      try {
        const data = await apiPost('/api/update-kv-config', {
          token: state.token,
          account_id: state.deployment.account_id || state.accountId,
          project_name: state.deployment.project_name,
          kv_namespace_id: state.deployment.kv_namespace_id || null,
          proxy_ip: raw,
        });
        if (!isAlive()) return;
        state.deployment.proxy_ip = data.proxy_ip ?? raw;
        $('kvProxyIpInput').value = state.deployment.proxy_ip;
        $('proxyIpInput').value = state.deployment.proxy_ip;
        closeModal('screenerModal');
        showToast(`已将 ${raw} 热写入 KV`);
      } catch (error) {
        if (!isAlive() || isCancelled(error)) return;
        setMessage($('screenerMsg'), 'msg-err', `写入失败：${error.message}`);
        showToast('写入 KV 失败');
      }
      return;
    }
    if (!isAlive()) return;
    $('proxyIpInput').value = raw;
    closeModal('screenerModal');
    showToast(`已填入部署 ProxyIP：${raw}`);
  }

  function renderScreenerResults() {
    if (!isAlive()) return;
    const box = $('screenerResults');
    box.replaceChildren();
    if (!state.screenerData) return;
    const rows = Array.isArray(state.screenerData.results) ? state.screenerData.results : [];
    const onlyResidential = $('chkOnlyRes').checked;
    const onlyValid = $('chkOnlyValid').checked;
    const list = rows.filter((row) => {
      if (
        onlyValid &&
        (row.grade === 'UNREACHABLE' || row.grade === 'NOT_CF_PROXY' || row.cf_proxy_ok === false)
      ) {
        return false;
      }
      if (
        onlyResidential &&
        row.grade !== 'RESIDENTIAL_STRONG' &&
        row.grade !== 'RESIDENTIAL_CANDIDATE'
      ) {
        return false;
      }
      return true;
    });

    if (!list.length) {
      const empty = document.createElement('div');
      empty.className = 'screen-empty';
      empty.textContent =
        '当前过滤条件下没有匹配结果，可取消勾选「只看家宽候选」或切换地区后重新筛选。';
      box.appendChild(empty);
      return;
    }

    const canHotWrite = Boolean(state.deployment && state.deployment.project_name && state.token);
    const fragment = document.createDocumentFragment();
    for (const rowData of list) {
      const raw = rowData.raw || `${rowData.host || ''}:${rowData.port || 443}`;
      const row = document.createElement('div');
      row.className = 'screen-row';

      const meta = document.createElement('div');
      meta.className = 'screen-meta';
      const titleLine = document.createElement('div');
      const address = document.createElement('strong');
      address.textContent = raw;
      titleLine.appendChild(address);

      const isResidential =
        rowData.grade === 'RESIDENTIAL_STRONG' || rowData.grade === 'RESIDENTIAL_CANDIDATE';
      const isUsable = rowData.reachable && rowData.cf_proxy_ok === true;
      const grade = document.createElement('span');
      grade.className = `grade-badge ${isResidential ? 'grade-res' : isUsable ? 'grade-warn' : 'grade-bad'}`;
      grade.textContent = rowData.grade_label || rowData.grade || '未知';
      titleLine.appendChild(grade);
      if (rowData.cf_colo) {
        const colo = document.createElement('span');
        colo.className = 'colo-badge';
        colo.textContent = `CF·${rowData.cf_colo}`;
        titleLine.appendChild(colo);
      }

      const detail = document.createElement('div');
      detail.className = 'node-sub';
      const parts = [];
      if (rowData.reachable) {
        const location = `${rowData.country_code || '??'}${rowData.city ? '·' + rowData.city : ''}`;
        parts.push(location);
        parts.push(rowData.isp || '未知运营商');
        if (rowData.latency_ms != null) parts.push(`${rowData.latency_ms}ms`);
      } else {
        parts.push(`连接失败（${rowData.conn_error || '超时'}）`);
        if (rowData.reverse_dns) parts.push(`PTR: ${rowData.reverse_dns}`);
      }
      if (rowData.reachable && rowData.cf_proxy_ok === false && rowData.conn_error) {
        parts.push(rowData.conn_error);
      }
      if (rowData.reachable && rowData.reverse_dns) parts.push(`PTR: ${rowData.reverse_dns}`);
      detail.textContent = parts.join(' · ');
      meta.append(titleLine, detail);

      const actions = document.createElement('div');
      actions.className = 'et-btn-row';
      const copyButton = document.createElement('button');
      copyButton.type = 'button';
      copyButton.className = 'btn btn-anzhiyu btn-ghost btn-sm';
      copyButton.textContent = '复制';
      listen(copyButton, 'click', () => copyText(raw, ' ProxyIP'));

      const useButton = document.createElement('button');
      useButton.type = 'button';
      useButton.className = 'btn btn-anzhiyu btn-soft btn-sm';
      useButton.textContent = canHotWrite ? '热写 KV' : '填入部署';
      listen(useButton, 'click', () => applyScreenerProxy(raw));
      actions.append(copyButton, useButton);

      row.append(meta, actions);
      fragment.appendChild(row);
    }
    box.appendChild(fragment);
  }

  async function probeNode(node) {
    if (!isAlive()) return { ok: false, error: 'Cancelled' };
    const server = String(node?.server || '').trim();
    const port = Number(node?.port) || 443;
    if (!server) return { ok: false, error: 'EmptyHost' };
    const host = server.includes(':') && !server.startsWith('[') ? `[${server}]` : server;
    const url = `https://${host}${port === 443 ? '' : ':' + port}/`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), NODE_PROBE_TIMEOUT_MS);
    state.activeProbes.add(controller);
    const started = performance.now();
    try {
      await fetch(url, {
        mode: 'no-cors',
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal,
      });
      return { ok: true, latency_ms: Math.max(1, Math.round(performance.now() - started)) };
    } catch (error) {
      return { ok: false, error: error && error.name ? error.name : 'Error' };
    } finally {
      clearTimeout(timer);
      state.activeProbes.delete(controller);
    }
  }

  async function probeNodes(nodes) {
    const results = new Map();
    let index = 0;
    const runners = Array.from(
      { length: Math.min(NODE_PROBE_CONCURRENCY, nodes.length) },
      async () => {
        while (index < nodes.length && isAlive()) {
          const node = nodes[index++];
          results.set(nodeKey(node), await probeNode(node));
        }
      },
    );
    await Promise.all(runners);
    return results;
  }

  async function testNodesLocal() {
    if (!isAlive() || !state.deployment || !state.deployment.subscription) return;
    const nodes = Array.isArray(state.deployment.subscription.nodes)
      ? state.deployment.subscription.nodes
      : [];
    if (!nodes.length) return;
    const message = $('testMsg');
    const button = $('btnTestNodes');
    state.lastTestedSorted = [];
    state.lastLatencyMap = null;
    $('btnSaveFastestKv').hidden = true;

    await withBusy(button, '本地测速中…', async () => {
      setMessage(
        message,
        'msg-info',
        `正在本机并发探测 ${nodes.length} 个入口（并发 ${NODE_PROBE_CONCURRENCY}，超时 ${NODE_PROBE_TIMEOUT_MS / 1000} 秒）…`,
      );
      const started = performance.now();
      const latencyMap = await probeNodes(nodes);
      if (!isAlive()) return;
      state.lastLatencyMap = latencyMap;
      const sorted = [...nodes].sort((a, b) => {
        const ra = latencyMap.get(nodeKey(a));
        const rb = latencyMap.get(nodeKey(b));
        const la = ra && ra.ok ? ra.latency_ms : Number.POSITIVE_INFINITY;
        const lb = rb && rb.ok ? rb.latency_ms : Number.POSITIVE_INFINITY;
        return la - lb;
      });
      const host = state.deployment.subscription.host;
      state.lastTestedSorted = sorted.filter((node) => {
        const result = latencyMap.get(nodeKey(node));
        return (
          result &&
          result.ok &&
          !(node.server === host && (Number(node.port) || 443) === 443)
        );
      });
      if (state.deployment.project_name && state.token && state.lastTestedSorted.length > 0) {
        $('btnSaveFastestKv').hidden = false;
      }
      renderNodes(sorted, latencyMap);
      const reachable = sorted.filter((node) => latencyMap.get(nodeKey(node))?.ok).length;
      const seconds = Math.max(0.1, (performance.now() - started) / 1000).toFixed(1);
      setMessage(
        message,
        reachable > 0 ? 'msg-ok' : 'msg-err',
        `测速完成：${reachable}/${nodes.length} 个入口可达（约 ${seconds}s），已按延迟由快到慢排序。IP 入口可能受证书校验影响，结果仅作可达性参考。`,
      );
    });
  }

  async function saveFastestToKv() {
    if (
      !isAlive() ||
      !state.deployment ||
      !state.deployment.project_name ||
      !state.token ||
      !state.lastTestedSorted.length
    ) {
      return;
    }
    const button = $('btnSaveFastestKv');
    const message = $('testMsg');
    await withBusy(button, '写入 KV 中…', async () => {
      try {
        const top16 = state.lastTestedSorted.slice(0, 16).map((node, index) => ({
          host: node.server,
          port: Number(node.port) || 443,
          label: `实测最快-${String(index + 1).padStart(2, '0')}`,
          region: '实测优选',
        }));
        const data = await apiPost('/api/update-kv-config', {
          token: state.token,
          account_id: state.deployment.account_id || state.accountId,
          project_name: state.deployment.project_name,
          kv_namespace_id: state.deployment.kv_namespace_id || null,
          endpoints: top16,
        });
        if (!isAlive()) return;
        if (data.subscription) {
          state.deployment.subscription = data.subscription;
          state.deployment._node_prefix = inferNodePrefix(data.subscription);
          renderFmtPreview();
          renderNodes(Array.isArray(data.subscription.nodes) ? data.subscription.nodes : [], null);
        }
        state.lastTestedSorted = [];
        state.lastLatencyMap = null;
        button.hidden = true;
        setMessage(
          message,
          'msg-ok',
          `已将最快的 ${data.endpoints_count || top16.length} 个入口热写入 Workers KV（未重新部署 Pages），客户端刷新订阅即可生效。`,
        );
        showToast('已热写入 KV');
      } catch (error) {
        if (!isAlive() || isCancelled(error)) return;
        setMessage(message, 'msg-err', error.message);
      }
    });
  }

  async function applyCustomEndpoints() {
    if (!isAlive() || !state.deployment || !state.deployment.subscription) return;
    const input = $('customEpsInput');
    const text = input.value.trim();
    if (!text) {
      setMessage($('testMsg'), 'msg-err', '请先粘贴至少一条自定义优选入口。');
      return;
    }
    const button = $('btnApplyCustomEps');
    const hasKv = Boolean(state.deployment.project_name && state.token);
    await withBusy(button, hasKv ? '写入 KV 中…' : '刷新订阅中…', async () => {
      try {
        let data;
        if (hasKv) {
          data = await apiPost('/api/update-kv-config', {
            token: state.token,
            account_id: state.deployment.account_id || state.accountId,
            project_name: state.deployment.project_name,
            kv_namespace_id: state.deployment.kv_namespace_id || null,
            endpoints_text: text,
          });
        } else {
          const sub = state.deployment.subscription;
          data = await apiPost('/api/quick-sub', {
            host: sub.host,
            uuid: sub.uuid,
            ws_path: sub.ws_path || '/',
            node_prefix: state.deployment._node_prefix || inferNodePrefix(sub),
            endpoints_text: text,
          });
        }
        if (!isAlive()) return;
        if (data.subscription) {
          state.deployment.subscription = data.subscription;
          state.deployment._node_prefix = inferNodePrefix(data.subscription);
          renderFmtPreview();
          renderNodes(Array.isArray(data.subscription.nodes) ? data.subscription.nodes : [], null);
        }
        $('customEpsBox').hidden = true;
        state.lastTestedSorted = [];
        state.lastLatencyMap = null;
        $('btnSaveFastestKv').hidden = true;
        const count =
          data.endpoints_count ||
          Math.max((Array.isArray(data.subscription?.nodes) ? data.subscription.nodes.length : 1) - 1, 0);
        setMessage(
          $('testMsg'),
          'msg-ok',
          hasKv
            ? `已将 ${count} 个自定义优选入口热写入 KV，客户端更新订阅后生效。`
            : `已应用 ${count} 个自定义优选入口，下方测速列表与所有导出配置已同步更新。`,
        );
        showToast(hasKv ? '自定义入口已热写入 KV' : '本地自定义入口已刷新');
      } catch (error) {
        if (!isAlive() || isCancelled(error)) return;
        setMessage($('testMsg'), 'msg-err', error.message);
      }
    });
  }

  function clearTokenMemory({ silent = false } = {}) {
    if (!isAlive()) return;
    const hadToken = Boolean(state.token || $('cfTokenInput').value || $('bindTokenInput').value);
    state.token = '';
    $('cfTokenInput').value = '';
    $('bindTokenInput').value = '';
    $('cfTokenInput').type = 'password';
    $('btnToggleEye').textContent = '显示';
    $('btnToggleEye').setAttribute('aria-pressed', 'false');
    $('btnToggleEye').setAttribute('aria-label', '显示 Token');
    $('rail2').disabled = true;

    if (state.deployment) {
      $('bindDomainDrawer').hidden = true;
      $('outboundDrawer').hidden = true;
      $('btnSaveFastestKv').hidden = true;
      $('btnApplyCustomEps').textContent = '应用自定义入口并刷新订阅';
      $('customEpsHint').textContent = '免 Token 模式下将立即刷新本地 Clash / sing-box / Base64 与测速列表';
      if (state.step === 3 && !$('tokenReminder').hidden) {
        $('tokenReminder').classList.remove('is-confirmed');
        $('tokenReminder').classList.add('is-forgotten');
        $('btnForgetToken').disabled = true;
        $('btnForgetToken').textContent = '本页内存 Token 已清除';
        $('chkTokenDeleted').checked = false;
      }
    }
    if (!silent && hadToken) {
      showToast('已清除本页内存中的 Token，订阅仍可继续使用');
    }
  }

  function resetLauncher({ silent = false } = {}) {
    for (const controller of state.activeProbes) controller.abort();
    state.activeProbes.clear();
    for (const id of MODAL_IDS) closeModal(id, { restoreFocus: false });
    document.body.classList.remove('modal-open');
    setBackgroundInert(false);
    clearTimeout(state.toastTimer);
    clearTimeout(state.toastHideTimer);
    state.toastTimer = null;
    state.toastHideTimer = null;
    const toast = $('toast');
    if (toast) {
      toast.hidden = true;
      toast.classList.remove('is-show');
    }

    state.token = '';
    state.accounts = [];
    state.accountId = '';
    state.hasDnsPermission = false;
    state.zones = [];
    state.projects = [];
    state.deployment = null;
    state.fmt = 'clash';
    state.qrText = '';
    state.lastTestedSorted = [];
    state.lastLatencyMap = null;
    state.screenerData = null;
    state.screenerRegion = 'ALL';
    state.recovering = false;
    state.inspecting = false;
    state.inspectedProject = null;

    $('tokenForm').reset();
    $('deployForm').reset();
    $('outboundForm').reset();
    $('bindForm').reset();
    $('quickForm').reset();
    $('chkIncludeDns').checked = false;
    $('chkOnlyRes').checked = false;
    $('chkOnlyValid').checked = true;
    $('chkTokenDeleted').checked = false;
    $('cfTokenInput').type = 'password';
    $('btnToggleEye').textContent = '显示';
    $('btnToggleEye').setAttribute('aria-pressed', 'false');
    $('btnToggleEye').setAttribute('aria-label', '显示 Token');

    $('accountSelect').replaceChildren();
    $('recoverChips').replaceChildren();
    $('recoverBox').hidden = true;
    $('accountRow').hidden = true;
    clearProjectInspection();
    if ($('otherProjectsHint')) $('otherProjectsHint').hidden = true;
    hideMessage($('step1Err'));
    hideMessage($('step2Err'));
    hideMessage($('step2Ok'));
    hideMessage($('outboundMsg'));
    hideMessage($('bindMsg'));
    hideMessage($('testMsg'));
    hideMessage($('readyMsg'));

    setText('resSubUrl', '-');
    setText('resHost', '-');
    setText('resAdminPwd', '-');
    $('resAdminLink').href = '#';
    $('resPwdWrap').hidden = true;
    $('inlineQrPad').replaceChildren();
    $('qrPad').replaceChildren();
    $('nodeList').replaceChildren();
    $('screenerResults').replaceChildren();
    $('fmtPreview').textContent = '';
    setText('nodeCount', '0');
    $('dnsHint').textContent = '';
    $('customDomainInput').disabled = false;
    $('customEpsBox').hidden = true;
    $('btnSaveFastestKv').hidden = true;
    $('bindDomainDrawer').hidden = false;
    $('outboundDrawer').hidden = false;
    $('btnDeepClash').href = '#';
    $('btnDeepRocket').href = '#';
    $('btnDeepV2ray').href = '#';
    $('quickSubNote').hidden = true;

    const reminder = $('tokenReminder');
    reminder.hidden = true;
    reminder.classList.remove('is-confirmed', 'is-forgotten');
    $('btnForgetToken').disabled = false;
    $('btnForgetToken').textContent = '仅清除本页内存中的 Token';
    $('btnDeleteToken').href = TOKEN_DELETE_URL;
    for (const id of [
      'btnVerify',
      'btnDeploy',
      'btnQuickSubmit',
      'btnBindDomain',
      'btnSaveOutboundKv',
      'btnCheckReady',
      'btnTestNodes',
      'btnApplyCustomEps',
      'btnAutoHunt',
      'btnRetryApi',
    ]) {
      const button = $(id);
      if (button) button.disabled = false;
    }

    document.querySelectorAll('#regionPills .region-pill').forEach((pill) => {
      pill.classList.toggle('active', pill.getAttribute('data-region') === 'ALL');
    });

    syncTokenLinks();
    setStep(1, { scroll: false });
    if (!silent) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      $('cfTokenInput').focus({ preventScroll: true });
      showToast('已重新开始，本页内存中的 Token 已清空');
    }
  }

  function bindEvents() {
    listen($('chkIncludeDns'), 'change', syncTokenLinks);
    listen($('btnRetryApi'), 'click', () => {
      withBusy($('btnRetryApi'), '检测中…', checkApiHealth);
    });

    listen($('rail1'), 'click', () => setStep(1));
    listen($('rail2'), 'click', () => {
      if (state.token) setStep(2);
    });
    listen($('rail3'), 'click', () => {
      if (state.deployment) setStep(3);
    });
    listen($('btnBack1'), 'click', () => setStep(1));
    listen($('btnReset'), 'click', () => resetLauncher());
    listen($('btnForgetToken'), 'click', () => clearTokenMemory());
    listen($('btnInspectProject'), 'click', () => {
      withBusy($('btnInspectProject'), '检测中…', () => inspectProjectName());
    });
    listen($('btnRecoverDetected'), 'click', () => {
      const project = state.inspectedProject;
      if (project && project.is_managed) recoverProject(project.project_name);
    });
    listen($('projectNameInput'), 'input', clearProjectInspection);
    listen($('projectNameInput'), 'blur', normalizeProjectNameInput);

    listen($('btnToggleEye'), 'click', () => {
      const input = $('cfTokenInput');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      $('btnToggleEye').textContent = show ? '隐藏' : '显示';
      $('btnToggleEye').setAttribute('aria-pressed', show ? 'true' : 'false');
      $('btnToggleEye').setAttribute('aria-label', show ? '隐藏 Token' : '显示 Token');
    });

    listen($('cfTokenInput'), 'input', () => {
      if (state.token && $('cfTokenInput').value.trim() !== state.token) {
        state.token = '';
        $('rail2').disabled = true;
        $('bindDomainDrawer').hidden = true;
        $('outboundDrawer').hidden = true;
        $('btnSaveFastestKv').hidden = true;
      }
    });

    listen($('tokenForm'), 'submit', async (event) => {
      event.preventDefault();
      if (!isAlive()) return;
      hideMessage($('step1Err'));
      const token = $('cfTokenInput').value.trim();
      if (!token) {
        setMessage($('step1Err'), 'msg-err', '请先粘贴 Cloudflare API Token。');
        $('cfTokenInput').focus();
        return;
      }
      if (token.length < 20 || /[\s\x00-\x20\x7f-\uffff]/.test(token)) {
        setMessage(
          $('step1Err'),
          'msg-err',
          'Cloudflare API Token 格式不正确，请确认已完整复制（不要包含空格或换行）。',
        );
        $('cfTokenInput').focus();
        return;
      }

      await withBusy($('btnVerify'), '校验中…', async () => {
        try {
          const data = await apiPost('/api/verify-token', { token }, 30000);
          if (!isAlive()) return;
          const accounts = Array.isArray(data.accounts) ? data.accounts : [];
          if (!accounts.length) {
            throw new Error('未找到可用的 Cloudflare 账户，请检查 Token 权限。');
          }
          state.token = token;
          state.accounts = accounts;
          state.accountId = data.default_account_id || accounts[0].id;
          state.hasDnsPermission = Boolean(data.has_dns_permission);
          state.zones = Array.isArray(data.zones) ? data.zones : [];
          state.projects = Array.isArray(data.existing_projects) ? data.existing_projects : [];

          renderAccounts();
          syncDnsUI();
          updateAccountSummary();
          renderProjects();
          hideMessage($('step2Err'));
          setStep(2);
          showToast('Token 验证成功，仅保留在当前页面内存');
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage($('step1Err'), 'msg-err', error.message);
        }
      });
    });

    listen($('accountSelect'), 'change', async (event) => {
      if (!isAlive() || !state.token) return;
      const select = event.currentTarget;
      state.accountId = select.value;
      state.projects = [];
      renderProjects();
      clearProjectInspection();
      updateAccountSummary();
      hideMessage($('step2Err'));
      select.disabled = true;
      try {
        const data = await apiPost('/api/list-projects', {
          token: state.token,
          account_id: state.accountId,
        });
        if (!isAlive()) return;
        state.projects = Array.isArray(data.projects) ? data.projects : [];
        renderProjects();
      } catch (error) {
        if (!isAlive() || isCancelled(error)) return;
        setMessage($('step2Err'), 'msg-err', `读取项目列表失败：${error.message}`);
      } finally {
        if (isAlive()) select.disabled = false;
      }
    });

    listen($('deployForm'), 'submit', async (event) => {
      event.preventDefault();
      if (!isAlive()) return;
      hideMessage($('step2Err'));
      if (!state.token || !state.accountId) {
        setMessage($('step1Err'), 'msg-err', 'Token 已失效或已清除，请重新验证。');
        setStep(1);
        return;
      }
      const projectName = normalizeProjectNameInput() || 'dearlicy-edge-kit';
      if (!/^[a-z0-9][a-z0-9-]{1,56}[a-z0-9]$/.test(projectName)) {
        setMessage($('step2Err'), 'msg-err', '项目名称需要 3~58 位，只能使用小写字母、数字和连字符，且首尾不能是连字符。');
        $('projectNameInput').focus();
        return;
      }
      const payload = {
        token: state.token,
        account_id: state.accountId,
        project_name: projectName,
        admin_password: $('adminPasswordInput').value.trim() || null,
        uuid: $('customUuidInput').value.trim() || null,
        proxy_ip: $('proxyIpInput').value.trim(),
        outbound_proxy: $('outboundProxyInput').value.trim(),
        ws_path: $('wsPathInput').value.trim() || '/',
        node_prefix: $('nodePrefixInput').value.trim() || 'CF节点',
        custom_domain: state.hasDnsPermission
          ? $('customDomainInput').value.trim() || null
          : null,
      };

      await withBusy($('btnDeploy'), '正在创建 KV 并上传 EdgeTunnel…', async () => {
        try {
          let inspection = state.inspectedProject;
          if (!inspection || inspection.project_name !== projectName) {
            inspection = await inspectProjectName({ announce: false });
          }
          if (!inspection) throw new Error('项目检测未完成，请稍后重试。');
          if (inspection.exists && !inspection.is_managed) {
            throw new Error(`项目「${projectName}」已被其他 Pages 项目占用。为避免覆盖，它不是本工具的节点项目，请换一个名称。`);
          }
          const data = await apiPost('/api/deploy', payload, 60000);
          if (!isAlive()) return;
          showResult(data, { quick: false });
          showToast('部署成功！请保存订阅并立即删除本次 Token');
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage($('step2Err'), 'msg-err', error.message);
        }
      });
    });

    document.querySelectorAll('[data-copy]').forEach((button) => {
      listen(button, 'click', () => {
        const target = $(button.getAttribute('data-copy'));
        if (!target) return;
        const label = button.getAttribute('data-copy') === 'resSubUrl' ? '订阅链接' : '密码';
        copyText(target.textContent.trim(), label);
      });
    });

    document.querySelectorAll('.seg-tab[data-fmt]').forEach((tab) => {
      listen(tab, 'click', () => {
        state.fmt = tab.getAttribute('data-fmt') || 'clash';
        renderFmtPreview();
      });
    });

    listen($('btnCopyFmt'), 'click', () => {
      copyText($('fmtPreview').textContent, '配置内容');
    });

    listen($('btnDownloadFmt'), 'click', () => {
      if (!state.deployment || !state.deployment.subscription) return;
      const sub = state.deployment.subscription;
      if (state.fmt === 'clash') {
        downloadFile('edgetunnel-clash.yaml', sub.clash_yaml, 'text/yaml;charset=utf-8');
      } else if (state.fmt === 'singbox') {
        downloadFile('edgetunnel-singbox.json', sub.singbox_json, 'application/json;charset=utf-8');
      } else if (state.fmt === 'base64') {
        downloadFile('edgetunnel-base64.txt', sub.base64_content, 'text/plain;charset=utf-8');
      }
    });

    listen($('btnCheckReady'), 'click', async () => {
      if (!isAlive() || !state.deployment || !state.deployment.subscription) return;
      const box = $('readyMsg');
      const host = state.deployment.subscription.host;
      await withBusy($('btnCheckReady'), '检测中…', async () => {
        setMessage(box, 'msg-info', `正在检测 https://${host}/health …`);
        try {
          const data = await apiPost(
            '/api/check-domain',
            {
              host,
              token: state.token || null,
              account_id: state.deployment.account_id || null,
              project_name: state.deployment.project_name || null,
            },
            15000,
          );
          if (!isAlive()) return;
          if (data.ready) {
            setMessage(
              box,
              'msg-ok',
              `节点已连通：HTTP ${data.http_code || 200}${data.latency_ms != null ? `（${data.latency_ms} ms）` : ''}`,
            );
          } else {
            setMessage(
              box,
              'msg-err',
              `暂未连通（HTTP ${data.http_code || 0}${data.error ? ` / ${data.error}` : ''}），刚部署或刚绑域名请等 30~90 秒再测。`,
            );
          }
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage(box, 'msg-err', error.message);
        }
      });
    });

    listen($('btnTestNodes'), 'click', testNodesLocal);
    listen($('btnSaveFastestKv'), 'click', saveFastestToKv);
    listen($('btnCopyAllNodes'), 'click', () => {
      if (!state.deployment || !state.deployment.subscription) return;
      const nodes = Array.isArray(state.deployment.subscription.nodes)
        ? state.deployment.subscription.nodes
        : [];
      copyText(nodes.map((node) => node.uri).join('\n'), '全部 VLESS 链接');
    });

    listen($('btnToggleCustomEps'), 'click', () => {
      const box = $('customEpsBox');
      box.hidden = !box.hidden;
      if (!box.hidden) $('customEpsInput').focus();
    });
    listen($('btnApplyCustomEps'), 'click', applyCustomEndpoints);

    listen($('outboundForm'), 'submit', async (event) => {
      event.preventDefault();
      if (!isAlive()) return;
      if (!state.deployment || !state.deployment.project_name || !state.token) {
        setMessage(
          $('outboundMsg'),
          'msg-err',
          '当前内存中没有 Token，无法热更新 KV。请返回重新验证或重新开始。',
        );
        return;
      }
      await withBusy($('btnSaveOutboundKv'), '写入 KV 中…', async () => {
        hideMessage($('outboundMsg'));
        try {
          const data = await apiPost('/api/update-kv-config', {
            token: state.token,
            account_id: state.deployment.account_id || state.accountId,
            project_name: state.deployment.project_name,
            kv_namespace_id: state.deployment.kv_namespace_id || null,
            proxy_ip: $('kvProxyIpInput').value.trim(),
            outbound_proxy: $('kvOutboundProxyInput').value.trim(),
          });
          if (!isAlive()) return;
          state.deployment.proxy_ip = data.proxy_ip ?? $('kvProxyIpInput').value.trim();
          state.deployment.outbound_proxy =
            data.outbound_proxy ?? $('kvOutboundProxyInput').value.trim();
          $('proxyIpInput').value = state.deployment.proxy_ip;
          $('outboundProxyInput').value = state.deployment.outbound_proxy;
          setMessage(
            $('outboundMsg'),
            'msg-ok',
            '落地出口已热写入 Workers KV，立即生效（未触发 Pages 重新部署）。',
          );
          showToast('落地配置已热更新');
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage($('outboundMsg'), 'msg-err', error.message);
        }
      });
    });

    listen($('bindForm'), 'submit', async (event) => {
      event.preventDefault();
      if (!isAlive()) return;
      if (!state.deployment || !state.deployment.project_name) {
        setMessage($('bindMsg'), 'msg-err', '快捷订阅模式无法绑定域名，请先部署节点。');
        return;
      }
      const domain = $('bindDomainInput').value.trim();
      if (!domain) {
        setMessage($('bindMsg'), 'msg-err', '请填写要绑定的域名。');
        $('bindDomainInput').focus();
        return;
      }
      const extraToken = $('bindTokenInput').value.trim();
      const token = extraToken || state.token;
      if (!token) {
        setMessage($('bindMsg'), 'msg-err', '当前内存中没有 Token，请粘贴含 DNS 权限的 Token。');
        return;
      }
      await withBusy($('btnBindDomain'), '绑定中…', async () => {
        hideMessage($('bindMsg'));
        try {
          const data = await apiPost(
            '/api/bind-domain',
            {
              token,
              account_id: state.deployment.account_id || state.accountId,
              project_name: state.deployment.project_name,
              kv_namespace_id: state.deployment.kv_namespace_id || null,
              domain,
              uuid: state.deployment.subscription.uuid,
              ws_path: state.deployment.subscription.ws_path,
              node_prefix:
                state.deployment._node_prefix || inferNodePrefix(state.deployment.subscription),
            },
            30000,
          );
          if (!isAlive()) return;
          $('bindTokenInput').value = '';
          if (!data.subscription) throw new Error('绑定成功但未返回新的订阅配置。');
          state.deployment.subscription = data.subscription;
          state.deployment.active_host = data.hostname || domain;
          state.deployment.custom_domain_result = data;
          state.deployment._node_prefix = inferNodePrefix(data.subscription);
          showResult(state.deployment, { quick: false, scroll: false });
          const suffix = extraToken
            ? ' 若本次粘贴了额外 Token，也请前往令牌页删除。'
            : '';
          setMessage(
            $('bindMsg'),
            'msg-ok',
            `已绑定 ${data.hostname || domain}${data.pages_target ? `（CNAME → ${data.pages_target}）` : ''}，订阅链接已切换。${suffix}`,
          );
          showToast('自定义域名已绑定');
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage($('bindMsg'), 'msg-err', error.message);
        }
      });
    });

    listen($('chkTokenDeleted'), 'change', (event) => {
      const card = $('tokenReminder');
      const checked = event.currentTarget.checked;
      card.classList.toggle('is-confirmed', checked);
      if (checked) {
        card.classList.remove('is-forgotten');
        showToast('请确认已前往 Cloudflare 令牌页删除本次 Token');
      }
    });

    listen($('btnOpenQuickSub'), 'click', openQuickModal);
    listen($('btnCloseQuick'), 'click', () => closeModal('quickModal'));
    listen($('quickForm'), 'submit', async (event) => {
      event.preventDefault();
      if (!isAlive()) return;
      hideMessage($('quickErr'));
      const host = $('qsHost').value.trim();
      const uuid = $('qsUuid').value.trim();
      if (!host || !uuid) {
        setMessage($('quickErr'), 'msg-err', '请填写节点域名和 UUID。');
        return;
      }
      await withBusy($('btnQuickSubmit'), '生成中…', async () => {
        try {
          const data = await apiPost(
            '/api/quick-sub',
            {
              host,
              uuid,
              ws_path: $('qsPath').value.trim() || '/',
              node_prefix: $('qsPrefix').value.trim() || 'CF节点',
            },
            20000,
          );
          if (!isAlive()) return;
          if (!data.subscription) throw new Error('未返回订阅配置。');
          clearTokenMemory({ silent: true });
          closeModal('quickModal', { restoreFocus: false });
          showResult(
            {
              project_name: '',
              pages_host: '',
              admin_password: '',
              subscription: data.subscription,
            },
            { quick: true },
          );
          showToast('订阅与二维码已生成');
        } catch (error) {
          if (!isAlive() || isCancelled(error)) return;
          setMessage($('quickErr'), 'msg-err', error.message);
        }
      });
    });

    listen($('btnOpenScreener'), 'click', openScreenerModal);
    listen($('btnOpenScreenerFromStep2'), 'click', openScreenerModal);
    listen($('btnOpenScreenerFromStep3'), 'click', openScreenerModal);
    listen($('btnCloseScreener'), 'click', () => closeModal('screenerModal'));
    listen($('btnAutoHunt'), 'click', runAutoHunt);
    listen($('chkOnlyRes'), 'change', renderScreenerResults);
    listen($('chkOnlyValid'), 'change', renderScreenerResults);

    document.querySelectorAll('#regionPills .region-pill').forEach((pill) => {
      listen(pill, 'click', () => {
        state.screenerRegion = pill.getAttribute('data-region') || 'ALL';
        document.querySelectorAll('#regionPills .region-pill').forEach((item) => {
          item.classList.toggle('active', item === pill);
        });
        if (state.apiOnline && !$('btnAutoHunt').disabled) runAutoHunt();
        else if (state.screenerData) renderScreenerResults();
      });
    });

    listen($('btnCloseQr'), 'click', () => closeModal('qrModal'));
    listen($('btnCopyQr'), 'click', () => copyText(state.qrText, '节点链接'));

    for (const id of MODAL_IDS) {
      const modal = $(id);
      if (!modal) continue;
      listen(modal, 'click', (event) => {
        if (event.target === modal) closeModal(id);
      });
      listen(modal, 'keydown', (event) => trapFocus(event, modal));
    }
    listen(document, 'keydown', (event) => {
      if (event.key === 'Escape' && state.activeModal) {
        event.preventDefault();
        closeModal();
      }
    });
  }

  function teardown() {
    if (!state.mounted && state.disposed) return;
    state.disposed = true;
    state.mounted = false;
    for (const id of MODAL_IDS) {
      const modal = $(id);
      if (modal) modal.hidden = true;
    }
    state.activeModal = null;
    state.lastFocus = null;
    document.body.classList.remove('modal-open');
    setBackgroundInert(false);
    clearTimeout(state.toastTimer);
    clearTimeout(state.toastHideTimer);
    state.toastTimer = null;
    state.toastHideTimer = null;
    for (const [button, snapshot] of state.busyButtons) {
      if (button && button.isConnected) {
        button.disabled = snapshot.wasDisabled;
        button.innerHTML = snapshot.originalHtml;
      }
    }
    state.busyButtons.clear();
    for (const controller of state.activeProbes) controller.abort();
    state.activeProbes.clear();
    if (state.requestController) state.requestController.abort();
    if (state.instanceController) state.instanceController.abort();
    state.requestController = null;
    state.instanceController = null;
    state.token = '';
    state.accounts = [];
    state.accountId = '';
    state.hasDnsPermission = false;
    state.zones = [];
    state.projects = [];
    state.deployment = null;
    state.fmt = 'clash';
    state.qrText = '';
    state.lastTestedSorted = [];
    state.lastLatencyMap = null;
    state.screenerData = null;
    state.screenerRegion = 'ALL';
    state.recovering = false;
    state.inspecting = false;
    state.inspectedProject = null;
    state.apiOnline = false;
    state.step = 1;
  }

  function mount() {
    if (!document.getElementById('edgetunnel')) return;
    if (state.mounted && !state.disposed) return;
    if (!state.disposed) teardown();
    state.instanceController = new AbortController();
    state.requestController = new AbortController();
    state.disposed = false;
    state.mounted = true;
    bindEvents();
    resetLauncher({ silent: true });
    checkApiHealth();
  }

  function boot() {
    if (document.getElementById('edgetunnel')) mount();
  }

  document.addEventListener('pjax:send', teardown);
  document.addEventListener('pjax:complete', boot);
  window.addEventListener('pagehide', teardown);
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) boot();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
