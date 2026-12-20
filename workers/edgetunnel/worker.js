/**
 * DearLicy · EdgeTunnel Pages API.
 *
 * Adapted from 0xkaka/cf-node-launcher (MIT, https://github.com/0xkaka/cf-node-launcher)
 * for the DearLicy blog single-page console. The UI is served by GitHub Pages; this
 * Pages Function only exposes stateless JSON API routes and serves its static
 * assets via env.ASSETS when deployed to Cloudflare Pages.
 *
 * Security & privacy invariants:
 * - Zero persistence: Cloudflare API tokens are forwarded in-memory directly to
 *   `https://api.cloudflare.com/client/v4` and never logged, stored, or echoed.
 * - Origin allowlist on all POST /api/* endpoints via the ALLOWED_ORIGINS env var.
 * - Zero SSRF / zero port-scanning: custom feed URLs, arbitrary IP screening,
 *   and server-side endpoint TCP sweeps are disabled online. Auto-hunt reads ONLY
 *   the pre-verified upstream snapshot with edge caching.
 */

const CF_API_BASE = 'https://api.cloudflare.com/client/v4';
const DEFAULT_PROXYIP_FEED_URL = 'https://raw.githubusercontent.com/0xkaka/cf-node-launcher/proxyip-data/proxyips.json';
const DEFAULT_ALLOWED_ORIGINS = 'https://dearlicy.github.io';
const MAX_JSON_BODY = 262144;
const DEFAULT_PROJECT_NAME = 'dearlicy-edge-kit';
const MANAGED_ENV_KEY = 'EDGETUNNEL_MANAGED';
const MANAGED_MARKER = 'dearlicy-edgetunnel-v1';
const MANAGED_META_BY = 'dearlicy-edgetunnel';

const DEFAULT_ENDPOINTS = [{"host":"visa.cn","port":443,"label":"优选节点-01","region":"官方优选"},{"host":"www.visa.com.sg","port":443,"label":"优选节点-02","region":"新加坡入口"},{"host":"www.visa.com.hk","port":443,"label":"优选节点-03","region":"香港入口"},{"host":"www.visa.com.tw","port":443,"label":"优选节点-04","region":"台湾入口"},{"host":"www.visakorea.com","port":443,"label":"优选节点-05","region":"韩国入口"},{"host":"www.visa.co.jp","port":443,"label":"优选节点-06","region":"日本入口"},{"host":"usa.visa.com","port":443,"label":"优选节点-07","region":"美国入口"},{"host":"myanmar.visa.com","port":443,"label":"优选节点-08","region":"亚太入口"},{"host":"www.visa.com","port":443,"label":"优选节点-09","region":"欧美入口"},{"host":"africa.visa.com","port":443,"label":"优选节点-10","region":"全球入口"},{"host":"icook.hk","port":443,"label":"优选节点-11","region":"香港入口"},{"host":"icook.tw","port":443,"label":"优选节点-12","region":"台湾入口"},{"host":"shopify.com","port":443,"label":"优选节点-13","region":"全球Anycast"},{"host":"time.is","port":443,"label":"优选节点-14","region":"全球Anycast"},{"host":"www.gov.ua","port":443,"label":"优选节点-15","region":"欧洲入口"},{"host":"www.csgo.com","port":443,"label":"优选节点-16","region":"欧美入口"},{"host":"japan.com","port":443,"label":"优选节点-17","region":"日本入口"},{"host":"singapore.com","port":443,"label":"优选节点-18","region":"新加坡入口"},{"host":"skk.moe","port":443,"label":"优选节点-19","region":"亚太优选"},{"host":"www.shopify.com","port":443,"label":"优选节点-20","region":"全球Anycast"},{"host":"www.udemy.com","port":443,"label":"优选节点-21","region":"美国入口"},{"host":"www.wto.org","port":443,"label":"优选节点-22","region":"欧洲入口"},{"host":"www.who.int","port":443,"label":"优选节点-23","region":"欧洲入口"},{"host":"www.ipget.net","port":443,"label":"优选节点-24","region":"亚太入口"},{"host":"www.digitalocean.com","port":443,"label":"优选节点-25","region":"欧美入口"},{"host":"www.cloudflare.com","port":443,"label":"优选节点-26","region":"官方入口"},{"host":"cloudflare.182682.xyz","port":443,"label":"优选节点-27","region":"社区优选"},{"host":"cdn.xn--b6gac.eu.org","port":443,"label":"优选节点-28","region":"社区优选"},{"host":"edgetunnel.anycast.eu.org","port":443,"label":"优选节点-29","region":"社区优选"},{"host":"bestcf.top","port":443,"label":"优选节点-30","region":"社区优选"}];
const EDGETUNNEL_TEMPLATE = "// DearLicy EdgeTunnel — Cloudflare Pages _worker.js 模板（上游基于 cf-node-launcher）\n// 支持：VLESS over WebSocket (cloudflare:sockets)、PROXYIP 借道落地、原生 SOCKS5 / HTTP 全流量落地出站、\n// Workers KV 实时热更新（修改配置无需重新部署 Pages）、多格式 /sub 订阅与中文 /admin 后台。\nimport { connect } from 'cloudflare:sockets';\n\nconst DEFAULT_UUID = '__YUNFAN_UUID__';\nconst DEFAULT_PROXYIP = '__YUNFAN_PROXYIP__';\nconst DEFAULT_OUTBOUND_PROXY = '__YUNFAN_OUTBOUND_PROXY__';\nconst DEFAULT_WS_PATH = '__YUNFAN_WS_PATH__';\nconst DEFAULT_ADMIN_PASSWORD = '__YUNFAN_ADMIN_PASSWORD__';\nconst DEFAULT_NODE_PREFIX = '__YUNFAN_NODE_PREFIX__';\n\nconst DEFAULT_ENDPOINTS = [\n  { host: 'visa.cn', port: 443, label: '优选节点-01' },\n  { host: 'www.visa.com.sg', port: 443, label: '优选节点-02' },\n  { host: 'www.visa.com.hk', port: 443, label: '优选节点-03' },\n  { host: 'www.visa.com.tw', port: 443, label: '优选节点-04' },\n  { host: 'www.visakorea.com', port: 443, label: '优选节点-05' },\n  { host: 'www.visa.co.jp', port: 443, label: '优选节点-06' },\n  { host: 'usa.visa.com', port: 443, label: '优选节点-07' },\n  { host: 'myanmar.visa.com', port: 443, label: '优选节点-08' },\n  { host: 'www.visa.com', port: 443, label: '优选节点-09' },\n  { host: 'africa.visa.com', port: 443, label: '优选节点-10' },\n  { host: 'icook.hk', port: 443, label: '优选节点-11' },\n  { host: 'icook.tw', port: 443, label: '优选节点-12' },\n  { host: 'shopify.com', port: 443, label: '优选节点-13' },\n  { host: 'time.is', port: 443, label: '优选节点-14' },\n  { host: 'www.gov.ua', port: 443, label: '优选节点-15' },\n  { host: 'www.csgo.com', port: 443, label: '优选节点-16' },\n  { host: 'japan.com', port: 443, label: '优选节点-17' },\n  { host: 'singapore.com', port: 443, label: '优选节点-18' },\n  { host: 'skk.moe', port: 443, label: '优选节点-19' },\n  { host: 'www.shopify.com', port: 443, label: '优选节点-20' },\n  { host: 'www.udemy.com', port: 443, label: '优选节点-21' },\n  { host: 'www.wto.org', port: 443, label: '优选节点-22' },\n  { host: 'www.who.int', port: 443, label: '优选节点-23' },\n  { host: 'www.ipget.net', port: 443, label: '优选节点-24' },\n  { host: 'www.digitalocean.com', port: 443, label: '优选节点-25' },\n  { host: 'www.cloudflare.com', port: 443, label: '优选节点-26' },\n  { host: 'cloudflare.182682.xyz', port: 443, label: '优选节点-27' },\n  { host: 'cdn.xn--b6gac.eu.org', port: 443, label: '优选节点-28' },\n  { host: 'edgetunnel.anycast.eu.org', port: 443, label: '优选节点-29' },\n  { host: 'bestcf.top', port: 443, label: '优选节点-30' },\n];\n\nconst WS_READY_STATE_OPEN = 1;\nconst WS_READY_STATE_CLOSING = 2;\n\nexport default {\n  async fetch(request, env, ctx) {\n    try {\n      const url = new URL(request.url);\n      const cfg = await loadConfig(env, url.hostname);\n      const upgradeHeader = request.headers.get('Upgrade');\n\n      if (upgradeHeader && upgradeHeader.toLowerCase() === 'websocket') {\n        return await handleVlessOverWS(request, cfg);\n      }\n\n      if (url.pathname === '/sub' || url.pathname === `/sub/${cfg.uuid}`) {\n        const token = url.searchParams.get('token') || (url.pathname.startsWith('/sub/') ? url.pathname.slice(5) : '');\n        if (!token || token.toLowerCase() !== cfg.uuid.toLowerCase()) {\n          return new Response('Unauthorized', { status: 403 });\n        }\n        return buildSubscriptionResponse(request, url, cfg);\n      }\n\n      if (url.pathname === '/admin') {\n        return new Response(renderAdminHtml(url.hostname), {\n          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' },\n        });\n      }\n\n      if (url.pathname === '/admin/api') {\n        return await handleAdminApi(request, env, cfg);\n      }\n\n      if (url.pathname === '/health') {\n        return Response.json({\n          ok: true,\n          service: 'dearlicy-edgetunnel',\n          host: url.hostname,\n          outbound_mode: cfg.outboundProxy ? 'chained-proxy' : (cfg.proxyIP ? 'proxyip' : 'direct'),\n        });\n      }\n\n      return new Response(renderDecoyHtml(url.hostname), {\n        headers: { 'content-type': 'text/html; charset=utf-8' },\n      });\n    } catch (err) {\n      return new Response(`Edge error: ${err && err.message ? err.message : String(err)}`, { status: 500 });\n    }\n  },\n};\n\nasync function loadConfig(env, hostname) {\n  let kvMeta = {};\n  if (env && env.KV) {\n    try {\n      const raw = await env.KV.get('meta');\n      if (raw) kvMeta = JSON.parse(raw);\n    } catch (_) {\n      kvMeta = {};\n    }\n  }\n  const uuid = (kvMeta.uuid || (env && env.UUID) || DEFAULT_UUID).trim();\n  const proxyIP = (kvMeta.proxy_ip !== undefined ? kvMeta.proxy_ip : ((env && env.PROXYIP) || DEFAULT_PROXYIP)).trim();\n  const outboundProxy = (\n    kvMeta.outbound_proxy !== undefined\n      ? kvMeta.outbound_proxy\n      : ((env && env.OUTBOUND_PROXY) || DEFAULT_OUTBOUND_PROXY)\n  ).trim();\n  const wsPath = normalizePath(kvMeta.ws_path || (env && env.WS_PATH) || DEFAULT_WS_PATH || '/');\n  const adminPassword = (kvMeta.admin_password || (env && env.ADMIN_PASSWORD) || DEFAULT_ADMIN_PASSWORD).trim();\n  const nodePrefix = (kvMeta.node_prefix || DEFAULT_NODE_PREFIX || 'CF节点').trim();\n  const customHost = (kvMeta.custom_domain || '').trim();\n  const endpoints = Array.isArray(kvMeta.endpoints) && kvMeta.endpoints.length > 0 ? kvMeta.endpoints : DEFAULT_ENDPOINTS;\n\n  return {\n    uuid,\n    proxyIP,\n    outboundProxy,\n    wsPath,\n    adminPassword,\n    nodePrefix,\n    host: customHost || hostname,\n    endpoints,\n  };\n}\n\nfunction normalizePath(p) {\n  if (!p) return '/';\n  const s = String(p).trim();\n  if (!s) return '/';\n  return s.startsWith('/') ? s : `/${s}`;\n}\n\nfunction verifyAdminAuth(request, cfg) {\n  const auth = request.headers.get('Authorization') || '';\n  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';\n  return Boolean(cfg.adminPassword && token && token === cfg.adminPassword);\n}\n\nasync function handleAdminApi(request, env, cfg) {\n  if (request.method === 'POST') {\n    let body = {};\n    try {\n      body = await request.json();\n    } catch (_) {\n      return Response.json({ ok: false, error: '无效的 JSON 请求体' }, { status: 400 });\n    }\n    if (body.action === 'login') {\n      if (body.password && body.password === cfg.adminPassword) {\n        return Response.json({\n          ok: true,\n          config: {\n            host: cfg.host,\n            uuid: cfg.uuid,\n            ws_path: cfg.wsPath,\n            proxy_ip: cfg.proxyIP,\n            outbound_proxy: cfg.outboundProxy,\n            node_prefix: cfg.nodePrefix,\n            endpoints: cfg.endpoints,\n            kv_bound: Boolean(env && env.KV),\n          },\n        });\n      }\n      return Response.json({ ok: false, error: '管理密码不正确' }, { status: 401 });\n    }\n    if (!verifyAdminAuth(request, cfg)) {\n      return Response.json({ ok: false, error: '未授权，请先登录' }, { status: 401 });\n    }\n    if (body.action === 'save') {\n      if (!env || !env.KV) {\n        return Response.json({ ok: false, error: '当前项目未绑定 KV，无法在线保存配置' }, { status: 400 });\n      }\n      let existing = {};\n      try {\n        const raw = await env.KV.get('meta');\n        if (raw) existing = JSON.parse(raw);\n      } catch (_) {}\n\n      const nextEndpoints = parseEndpointsText(body.endpoints_text);\n      const updated = {\n        ...existing,\n        uuid: cfg.uuid,\n        admin_password: body.new_password ? String(body.new_password).trim() : cfg.adminPassword,\n        proxy_ip: typeof body.proxy_ip === 'string' ? body.proxy_ip.trim() : cfg.proxyIP,\n        outbound_proxy: typeof body.outbound_proxy === 'string' ? body.outbound_proxy.trim() : cfg.outboundProxy,\n        ws_path: typeof body.ws_path === 'string' ? normalizePath(body.ws_path) : cfg.wsPath,\n        node_prefix: typeof body.node_prefix === 'string' && body.node_prefix.trim() ? body.node_prefix.trim() : cfg.nodePrefix,\n        endpoints: nextEndpoints.length > 0 ? nextEndpoints : cfg.endpoints,\n        updated_at: new Date().toISOString(),\n      };\n      await env.KV.put('meta', JSON.stringify(updated));\n      return Response.json({ ok: true, message: '配置已热写入 Workers KV，无需重新部署即可立即生效', config: updated });\n    }\n  }\n  return Response.json({ ok: false, error: '不支持的操作' }, { status: 405 });\n}\n\nfunction parseEndpointsText(text) {\n  if (typeof text !== 'string' || !text.trim()) return [];\n  const out = [];\n  for (const rawLine of text.split(/\\r?\\n/)) {\n    const line = rawLine.trim();\n    if (!line || line.startsWith('#')) continue;\n    const [addrPart, labelPart] = line.split('#');\n    const addr = (addrPart || '').trim();\n    if (!addr) continue;\n    let host = addr;\n    let port = 443;\n    const idx = addr.lastIndexOf(':');\n    if (idx > 0 && !addr.endsWith(']')) {\n      const p = Number(addr.slice(idx + 1));\n      if (Number.isInteger(p) && p > 0 && p <= 65535) {\n        host = addr.slice(0, idx);\n        port = p;\n      }\n    }\n    out.push({\n      host,\n      port,\n      label: (labelPart || '').trim() || `优选-${String(out.length + 1).padStart(2, '0')}`,\n    });\n  }\n  return out;\n}\n\nfunction buildVlessLinks(cfg) {\n  const pathParam = encodeURIComponent(cfg.wsPath === '/' ? '/?ed=2048' : `${cfg.wsPath}?ed=2048`);\n  const list = [{ host: cfg.host, port: 443, label: `${cfg.nodePrefix}-默认直连` }, ...cfg.endpoints];\n  return list.map((ep, idx) => {\n    const name = ep.label || `${cfg.nodePrefix}-${idx + 1}`;\n    const hostFormatted = ep.host.includes(':') && !ep.host.startsWith('[') ? `[${ep.host}]` : ep.host;\n    return `vless://${cfg.uuid}@${hostFormatted}:${ep.port || 443}?encryption=none&security=tls&sni=${encodeURIComponent(cfg.host)}&fp=chrome&type=ws&host=${encodeURIComponent(cfg.host)}&path=${pathParam}#${encodeURIComponent(name)}`;\n  });\n}\n\nfunction buildClashYaml(cfg) {\n  const wsPath = cfg.wsPath === '/' ? '/?ed=2048' : `${cfg.wsPath}?ed=2048`;\n  const list = [{ host: cfg.host, port: 443, label: `${cfg.nodePrefix}-默认直连` }, ...cfg.endpoints];\n  const proxies = [];\n  const names = [];\n  for (let i = 0; i < list.length; i++) {\n    const ep = list[i];\n    const name = (ep.label || `${cfg.nodePrefix}-${i + 1}`).replace(/[\"\\r\\n]/g, '');\n    names.push(name);\n    proxies.push([\n      `  - name: \"${name}\"`,\n      `    type: vless`,\n      `    server: ${ep.host}`,\n      `    port: ${ep.port || 443}`,\n      `    uuid: ${cfg.uuid}`,\n      `    udp: true`,\n      `    tls: true`,\n      `    servername: ${cfg.host}`,\n      `    client-fingerprint: chrome`,\n      `    network: ws`,\n      `    ws-opts:`,\n      `      path: \"${wsPath}\"`,\n      `      headers:`,\n      `        Host: ${cfg.host}`,\n    ].join('\\n'));\n  }\n  const nameYaml = names.map((n) => `      - \"${n}\"`).join('\\n');\n  return [\n    'port: 7890',\n    'socks-port: 7891',\n    'allow-lan: false',\n    'mode: rule',\n    'log-level: info',\n    'dns:',\n    '  enable: true',\n    '  enhanced-mode: fake-ip',\n    '  nameserver:',\n    '    - 223.5.5.5',\n    '    - 119.29.29.29',\n    'proxies:',\n    proxies.join('\\n'),\n    'proxy-groups:',\n    '  - name: \"节点选择\"',\n    '    type: select',\n    '    proxies:',\n    '      - \"自动优选\"',\n    nameYaml,\n    '  - name: \"自动优选\"',\n    '    type: url-test',\n    '    url: \"https://www.gstatic.com/generate_204\"',\n    '    interval: 300',\n    '    tolerance: 50',\n    '    proxies:',\n    nameYaml,\n    'rules:',\n    '  - GEOIP,CN,DIRECT',\n    '  - MATCH,节点选择',\n    '',\n  ].join('\\n');\n}\n\nfunction buildSingboxJson(cfg) {\n  const wsPath = cfg.wsPath === '/' ? '/?ed=2048' : `${cfg.wsPath}?ed=2048`;\n  const list = [{ host: cfg.host, port: 443, label: `${cfg.nodePrefix}-默认直连` }, ...cfg.endpoints];\n  const tags = [];\n  const outbounds = [];\n  for (let i = 0; i < list.length; i++) {\n    const ep = list[i];\n    const tag = ep.label || `${cfg.nodePrefix}-${i + 1}`;\n    tags.push(tag);\n    outbounds.push({\n      type: 'vless',\n      tag,\n      server: ep.host,\n      server_port: ep.port || 443,\n      uuid: cfg.uuid,\n      tls: {\n        enabled: true,\n        server_name: cfg.host,\n        utls: { enabled: true, fingerprint: 'chrome' },\n      },\n      transport: {\n        type: 'ws',\n        path: wsPath,\n        headers: { Host: cfg.host },\n      },\n    });\n  }\n  return JSON.stringify({\n    log: { level: 'info' },\n    outbounds: [\n      { type: 'selector', tag: '节点选择', outbounds: ['自动优选', ...tags], default: '自动优选' },\n      { type: 'urltest', tag: '自动优选', outbounds: tags, url: 'https://www.gstatic.com/generate_204', interval: '5m' },\n      ...outbounds,\n      { type: 'direct', tag: 'direct' },\n    ],\n  }, null, 2);\n}\n\nfunction buildSubscriptionResponse(request, url, cfg) {\n  const ua = (request.headers.get('User-Agent') || '').toLowerCase();\n  let target = (url.searchParams.get('target') || '').toLowerCase();\n  if (!target) {\n    if (ua.includes('clash') || ua.includes('mihomo') || ua.includes('meta') || ua.includes('flclash')) {\n      target = 'clash';\n    } else if (ua.includes('sing-box') || ua.includes('singbox') || ua.includes('sfa') || ua.includes('sfi')) {\n      target = 'singbox';\n    } else {\n      target = 'base64';\n    }\n  }\n  if (target === 'clash') {\n    return new Response(buildClashYaml(cfg), {\n      headers: {\n        'content-type': 'text/yaml; charset=utf-8',\n        'content-disposition': 'attachment; filename=\"edgetunnel-clash.yaml\"',\n        'profile-update-interval': '12',\n      },\n    });\n  }\n  if (target === 'singbox' || target === 'sing-box') {\n    return new Response(buildSingboxJson(cfg), {\n      headers: {\n        'content-type': 'application/json; charset=utf-8',\n        'content-disposition': 'attachment; filename=\"edgetunnel-singbox.json\"',\n        'profile-update-interval': '12',\n      },\n    });\n  }\n  const links = buildVlessLinks(cfg).join('\\n');\n  const encoded = btoa(unescape(encodeURIComponent(links)));\n  return new Response(encoded, {\n    headers: {\n      'content-type': 'text/plain; charset=utf-8',\n      'profile-update-interval': '12',\n    },\n  });\n}\n\n// ---------------- Outbound Chaining: SOCKS5 & HTTP CONNECT ----------------\n\nfunction parseOutboundProxy(raw) {\n  if (!raw || !raw.trim()) return null;\n  let str = raw.trim();\n  if (!/^[a-z0-9]+:\\/\\//i.test(str)) {\n    str = 'socks5://' + str;\n  }\n  let u;\n  try {\n    u = new URL(str);\n  } catch (_) {\n    return null;\n  }\n  const scheme = u.protocol.replace(':', '').toLowerCase();\n  if (!['socks5', 'socks5h', 'http', 'https'].includes(scheme)) return null;\n  const host = u.hostname;\n  const port = Number(u.port) || (scheme.startsWith('socks') ? 1080 : (scheme === 'https' ? 443 : 80));\n  if (!host) return null;\n  return {\n    type: scheme.startsWith('socks') ? 'socks5' : 'http',\n    tls: scheme === 'https',\n    host,\n    port,\n    username: decodeURIComponent(u.username || ''),\n    password: decodeURIComponent(u.password || ''),\n  };\n}\n\nasync function readExact(reader, count, carryRef) {\n  while (carryRef.buf.length < count) {\n    const { value, done } = await reader.read();\n    if (done || !value) throw new Error('proxy closed during handshake');\n    const chunk = new Uint8Array(value);\n    const merged = new Uint8Array(carryRef.buf.length + chunk.length);\n    merged.set(carryRef.buf, 0);\n    merged.set(chunk, carryRef.buf.length);\n    carryRef.buf = merged;\n  }\n  const out = carryRef.buf.slice(0, count);\n  carryRef.buf = carryRef.buf.slice(count);\n  return out;\n}\n\nasync function connectViaSocks5(proxyCfg, addressType, targetHost, targetPort) {\n  const sock = connect({ hostname: proxyCfg.host, port: proxyCfg.port });\n  const writer = sock.writable.getWriter();\n  const reader = sock.readable.getReader();\n  const carry = { buf: new Uint8Array(0) };\n\n  try {\n    const hasAuth = Boolean(proxyCfg.username || proxyCfg.password);\n    await writer.write(hasAuth ? new Uint8Array([5, 2, 0, 2]) : new Uint8Array([5, 1, 0]));\n    const greet = await readExact(reader, 2, carry);\n    if (greet[0] !== 5 || greet[1] === 0xff) throw new Error('socks5 greeting rejected');\n\n    if (greet[1] === 2) {\n      const enc = new TextEncoder();\n      const uBytes = enc.encode(proxyCfg.username);\n      const pBytes = enc.encode(proxyCfg.password);\n      const authReq = new Uint8Array(3 + uBytes.length + pBytes.length);\n      authReq[0] = 1;\n      authReq[1] = uBytes.length;\n      authReq.set(uBytes, 2);\n      authReq[2 + uBytes.length] = pBytes.length;\n      authReq.set(pBytes, 3 + uBytes.length);\n      await writer.write(authReq);\n      const authResp = await readExact(reader, 2, carry);\n      if (authResp[1] !== 0) throw new Error('socks5 auth failed');\n    }\n\n    let addrBytes;\n    let atyp = 3;\n    if (addressType === 1) {\n      atyp = 1;\n      addrBytes = new Uint8Array(targetHost.split('.').map(Number));\n    } else {\n      atyp = 3;\n      const hostBytes = new TextEncoder().encode(targetHost);\n      addrBytes = new Uint8Array(1 + hostBytes.length);\n      addrBytes[0] = hostBytes.length;\n      addrBytes.set(hostBytes, 1);\n    }\n\n    const req = new Uint8Array(4 + addrBytes.length + 2);\n    req[0] = 5;\n    req[1] = 1; // CONNECT\n    req[2] = 0;\n    req[3] = atyp;\n    req.set(addrBytes, 4);\n    req[4 + addrBytes.length] = (targetPort >> 8) & 0xff;\n    req[5 + addrBytes.length] = targetPort & 0xff;\n    await writer.write(req);\n\n    const head = await readExact(reader, 4, carry);\n    if (head[0] !== 5 || head[1] !== 0) throw new Error(`socks5 connect failed (${head[1]})`);\n    if (head[3] === 1) await readExact(reader, 6, carry);\n    else if (head[3] === 4) await readExact(reader, 18, carry);\n    else if (head[3] === 3) {\n      const lenB = await readExact(reader, 1, carry);\n      await readExact(reader, lenB[0] + 2, carry);\n    }\n  } finally {\n    writer.releaseLock();\n    reader.releaseLock();\n  }\n  return { socket: sock, leftover: carry.buf };\n}\n\nasync function connectViaHttpProxy(proxyCfg, targetHost, targetPort) {\n  const opts = { hostname: proxyCfg.host, port: proxyCfg.port };\n  if (proxyCfg.tls) opts.secureTransport = 'on';\n  const sock = connect(opts);\n  const writer = sock.writable.getWriter();\n  const reader = sock.readable.getReader();\n  const carry = { buf: new Uint8Array(0) };\n\n  try {\n    const dest = targetHost.includes(':') ? `[${targetHost}]:${targetPort}` : `${targetHost}:${targetPort}`;\n    const lines = [`CONNECT ${dest} HTTP/1.1`, `Host: ${dest}`];\n    if (proxyCfg.username || proxyCfg.password) {\n      const creds = btoa(`${proxyCfg.username}:${proxyCfg.password}`);\n      lines.push(`Proxy-Authorization: Basic ${creds}`);\n    }\n    lines.push('Proxy-Connection: Keep-Alive', '', '');\n    await writer.write(new TextEncoder().encode(lines.join('\\r\\n')));\n\n    // Read until \\r\\n\\r\\n\n    let sepIdx = -1;\n    while (sepIdx === -1) {\n      const { value, done } = await reader.read();\n      if (done || !value) throw new Error('http proxy closed');\n      const chunk = new Uint8Array(value);\n      const merged = new Uint8Array(carry.buf.length + chunk.length);\n      merged.set(carry.buf, 0);\n      merged.set(chunk, carry.buf.length);\n      carry.buf = merged;\n      if (carry.buf.length > 8192) throw new Error('http proxy header too large');\n      for (let i = 0; i <= carry.buf.length - 4; i++) {\n        if (carry.buf[i] === 13 && carry.buf[i + 1] === 10 && carry.buf[i + 2] === 13 && carry.buf[i + 3] === 10) {\n          sepIdx = i;\n          break;\n        }\n      }\n    }\n    const statusLine = new TextDecoder().decode(carry.buf.slice(0, sepIdx)).split('\\r\\n')[0] || '';\n    if (!/\\s200\\b/.test(statusLine)) throw new Error(`http proxy rejected: ${statusLine}`);\n    carry.buf = carry.buf.slice(sepIdx + 4);\n  } finally {\n    writer.releaseLock();\n    reader.releaseLock();\n  }\n  return { socket: sock, leftover: carry.buf };\n}\n\n// ---------------- VLESS over WebSocket Core ----------------\n\nasync function handleVlessOverWS(request, cfg) {\n  const wsPair = new WebSocketPair();\n  const [client, webSocket] = Object.values(wsPair);\n  webSocket.accept();\n\n  let remoteSocketWrapper = { value: null };\n  let isDns = false;\n  let udpStreamWrite = null;\n  const earlyDataHeader = request.headers.get('sec-websocket-protocol') || '';\n\n  const readableStream = makeReadableWebSocketStream(webSocket, earlyDataHeader);\n\n  readableStream.pipeTo(new WritableStream({\n    async write(chunk) {\n      if (isDns && udpStreamWrite) {\n        return udpStreamWrite(chunk);\n      }\n      if (remoteSocketWrapper.value) {\n        const writer = remoteSocketWrapper.value.writable.getWriter();\n        await writer.write(chunk);\n        writer.releaseLock();\n        return;\n      }\n      const parsed = parseVlessHeader(chunk, cfg.uuid);\n      if (parsed.hasError) {\n        throw new Error(parsed.message);\n      }\n      const vlessResponseHeader = new Uint8Array([parsed.vlessVersion[0], 0]);\n      const rawClientData = chunk.slice(parsed.rawDataIndex);\n\n      if (parsed.isUDP) {\n        if (parsed.portRemote === 53) {\n          isDns = true;\n          const { write } = await handleUDPOutBound(webSocket, vlessResponseHeader);\n          udpStreamWrite = write;\n          udpStreamWrite(rawClientData);\n          return;\n        }\n        throw new Error('UDP proxy is only enabled for DNS port 53');\n      }\n\n      await handleTCPOutBound(\n        remoteSocketWrapper,\n        parsed.addressType,\n        parsed.addressRemote,\n        parsed.portRemote,\n        rawClientData,\n        webSocket,\n        vlessResponseHeader,\n        cfg,\n      );\n    },\n    close() {},\n    abort() {},\n  })).catch(() => {\n    safeCloseWebSocket(webSocket);\n  });\n\n  return new Response(null, { status: 101, webSocket: client });\n}\n\nfunction makeReadableWebSocketStream(webSocketServer, earlyDataHeader) {\n  let cancelled = false;\n  return new ReadableStream({\n    start(controller) {\n      webSocketServer.addEventListener('message', (event) => {\n        if (cancelled) return;\n        controller.enqueue(event.data);\n      });\n      webSocketServer.addEventListener('close', () => {\n        safeCloseWebSocket(webSocketServer);\n        if (!cancelled) controller.close();\n      });\n      webSocketServer.addEventListener('error', (err) => {\n        controller.error(err);\n      });\n      const { earlyData, error } = base64ToArrayBuffer(earlyDataHeader);\n      if (error) {\n        controller.error(error);\n      } else if (earlyData) {\n        controller.enqueue(earlyData);\n      }\n    },\n    cancel() {\n      cancelled = true;\n      safeCloseWebSocket(webSocketServer);\n    },\n  });\n}\n\nfunction parseVlessHeader(vlessBuffer, userUUID) {\n  if (vlessBuffer.byteLength < 24) {\n    return { hasError: true, message: 'invalid data' };\n  }\n  const version = new Uint8Array(vlessBuffer.slice(0, 1));\n  const rawUuid = stringifyUUID(new Uint8Array(vlessBuffer.slice(1, 17)));\n  if (rawUuid.toLowerCase() !== userUUID.toLowerCase()) {\n    return { hasError: true, message: 'invalid user' };\n  }\n  const optLength = new Uint8Array(vlessBuffer.slice(17, 18))[0];\n  const command = new Uint8Array(vlessBuffer.slice(18 + optLength, 19 + optLength))[0];\n  let isUDP = false;\n  if (command === 1) {\n    isUDP = false;\n  } else if (command === 2) {\n    isUDP = true;\n  } else {\n    return { hasError: true, message: `unsupported command ${command}` };\n  }\n\n  const portIndex = 19 + optLength;\n  const portRemote = new DataView(vlessBuffer.slice(portIndex, portIndex + 2)).getUint16(0);\n\n  let addressIndex = portIndex + 2;\n  const addressType = new Uint8Array(vlessBuffer.slice(addressIndex, addressIndex + 1))[0];\n  let addressLength = 0;\n  let addressValueIndex = addressIndex + 1;\n  let addressValue = '';\n\n  switch (addressType) {\n    case 1:\n      addressLength = 4;\n      addressValue = new Uint8Array(vlessBuffer.slice(addressValueIndex, addressValueIndex + addressLength)).join('.');\n      break;\n    case 2:\n      addressLength = new Uint8Array(vlessBuffer.slice(addressValueIndex, addressValueIndex + 1))[0];\n      addressValueIndex += 1;\n      addressValue = new TextDecoder().decode(vlessBuffer.slice(addressValueIndex, addressValueIndex + addressLength));\n      break;\n    case 3: {\n      addressLength = 16;\n      const view = new DataView(vlessBuffer.slice(addressValueIndex, addressValueIndex + addressLength));\n      const parts = [];\n      for (let i = 0; i < 8; i++) parts.push(view.getUint16(i * 2).toString(16));\n      addressValue = parts.join(':');\n      break;\n    }\n    default:\n      return { hasError: true, message: `invalid addressType ${addressType}` };\n  }\n\n  if (!addressValue) {\n    return { hasError: true, message: 'empty remote address' };\n  }\n  return {\n    hasError: false,\n    addressType,\n    addressRemote: addressValue,\n    portRemote,\n    rawDataIndex: addressValueIndex + addressLength,\n    vlessVersion: version,\n    isUDP,\n  };\n}\n\nfunction pickProxyIpTarget(proxyIPStr, fallbackPort) {\n  const candidates = String(proxyIPStr || '')\n    .split(/[,\\n]/)\n    .map((s) => s.trim())\n    .filter(Boolean);\n  if (!candidates.length) return null;\n  const picked = candidates[Math.floor(Math.random() * candidates.length)];\n  const idx = picked.lastIndexOf(':');\n  if (idx > 0 && !picked.endsWith(']')) {\n    const p = Number(picked.slice(idx + 1));\n    if (Number.isInteger(p) && p > 0 && p <= 65535) {\n      return { host: picked.slice(0, idx), port: p };\n    }\n  }\n  return { host: picked, port: fallbackPort || 443 };\n}\n\nasync function handleTCPOutBound(remoteSocket, addressType, addressRemote, portRemote, rawClientData, webSocket, vlessResponseHeader, cfg) {\n  // 1. If a full-traffic SOCKS5/HTTP outbound proxy is configured, chain ALL TCP traffic through it\n  const outboundCfg = parseOutboundProxy(cfg.outboundProxy);\n  if (outboundCfg) {\n    const conn = outboundCfg.type === 'socks5'\n      ? await connectViaSocks5(outboundCfg, addressType, addressRemote, portRemote)\n      : await connectViaHttpProxy(outboundCfg, addressRemote, portRemote);\n    remoteSocket.value = conn.socket;\n    const writer = conn.socket.writable.getWriter();\n    await writer.write(rawClientData);\n    writer.releaseLock();\n    let header = vlessResponseHeader;\n    if (conn.leftover && conn.leftover.length > 0 && webSocket.readyState === WS_READY_STATE_OPEN) {\n      const merged = new Uint8Array(header.length + conn.leftover.length);\n      merged.set(header, 0);\n      merged.set(conn.leftover, header.length);\n      webSocket.send(merged.buffer);\n      header = null;\n    }\n    await remoteSocketToWS(conn.socket, webSocket, header, null);\n    return;\n  }\n\n  // 2. Otherwise: direct connect, falling back to PROXYIP (for CF-fronted sites / borrowed exit)\n  async function connectAndWrite(address, port) {\n    const tcpSocket = connect({ hostname: address, port });\n    remoteSocket.value = tcpSocket;\n    const writer = tcpSocket.writable.getWriter();\n    await writer.write(rawClientData);\n    writer.releaseLock();\n    return tcpSocket;\n  }\n\n  async function retryWithProxyIP() {\n    const target = pickProxyIpTarget(cfg.proxyIP, portRemote);\n    if (!target) {\n      safeCloseWebSocket(webSocket);\n      return;\n    }\n    const tcpSocket = await connectAndWrite(target.host, target.port);\n    tcpSocket.closed.catch(() => {}).finally(() => safeCloseWebSocket(webSocket));\n    await remoteSocketToWS(tcpSocket, webSocket, vlessResponseHeader, null);\n  }\n\n  try {\n    const tcpSocket = await connectAndWrite(addressRemote, portRemote);\n    await remoteSocketToWS(tcpSocket, webSocket, vlessResponseHeader, retryWithProxyIP);\n  } catch (_) {\n    await retryWithProxyIP();\n  }\n}\n\nasync function remoteSocketToWS(remoteSocket, webSocket, vlessResponseHeader, retry) {\n  let header = vlessResponseHeader;\n  let hasIncomingData = false;\n  await remoteSocket.readable.pipeTo(new WritableStream({\n    async write(chunk) {\n      hasIncomingData = true;\n      if (webSocket.readyState !== WS_READY_STATE_OPEN) {\n        throw new Error('WebSocket closed');\n      }\n      if (header) {\n        const merged = new Uint8Array(header.length + chunk.byteLength);\n        merged.set(header, 0);\n        merged.set(new Uint8Array(chunk), header.length);\n        webSocket.send(merged.buffer);\n        header = null;\n      } else {\n        webSocket.send(chunk);\n      }\n    },\n    close() {},\n    abort() {},\n  })).catch(() => {\n    safeCloseWebSocket(webSocket);\n  });\n\n  if (!hasIncomingData && retry) {\n    await retry();\n  }\n}\n\nasync function handleUDPOutBound(webSocket, vlessResponseHeader) {\n  let headerSent = false;\n  const transformStream = new TransformStream({\n    transform(chunk, controller) {\n      for (let index = 0; index < chunk.byteLength;) {\n        const lengthBuffer = chunk.slice(index, index + 2);\n        const udpPacketLength = new DataView(lengthBuffer).getUint16(0);\n        const udpData = new Uint8Array(chunk.slice(index + 2, index + 2 + udpPacketLength));\n        index += 2 + udpPacketLength;\n        controller.enqueue(udpData);\n      }\n    },\n  });\n\n  transformStream.readable.pipeTo(new WritableStream({\n    async write(chunk) {\n      const resp = await fetch('https://1.1.1.1/dns-query', {\n        method: 'POST',\n        headers: { 'content-type': 'application/dns-message' },\n        body: chunk,\n      });\n      const dnsResult = new Uint8Array(await resp.arrayBuffer());\n      const lenBuf = new Uint8Array([(dnsResult.byteLength >> 8) & 0xff, dnsResult.byteLength & 0xff]);\n      if (webSocket.readyState === WS_READY_STATE_OPEN) {\n        if (!headerSent) {\n          const packet = new Uint8Array(vlessResponseHeader.length + lenBuf.length + dnsResult.length);\n          packet.set(vlessResponseHeader, 0);\n          packet.set(lenBuf, vlessResponseHeader.length);\n          packet.set(dnsResult, vlessResponseHeader.length + lenBuf.length);\n          webSocket.send(packet.buffer);\n          headerSent = true;\n        } else {\n          const packet = new Uint8Array(lenBuf.length + dnsResult.length);\n          packet.set(lenBuf, 0);\n          packet.set(dnsResult, lenBuf.length);\n          webSocket.send(packet.buffer);\n        }\n      }\n    },\n  })).catch(() => {});\n\n  const writer = transformStream.writable.getWriter();\n  return {\n    write(chunk) {\n      writer.write(chunk);\n    },\n  };\n}\n\nfunction base64ToArrayBuffer(base64Str) {\n  if (!base64Str) return { earlyData: null, error: null };\n  try {\n    const normalized = base64Str.replace(/-/g, '+').replace(/_/g, '/');\n    const binary = atob(normalized);\n    const bytes = new Uint8Array(binary.length);\n    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);\n    return { earlyData: bytes.buffer, error: null };\n  } catch (error) {\n    return { earlyData: null, error };\n  }\n}\n\nconst BYTE_TO_HEX = Array.from({ length: 256 }, (_, i) => (i + 0x100).toString(16).slice(1));\nfunction stringifyUUID(arr) {\n  return (\n    BYTE_TO_HEX[arr[0]] + BYTE_TO_HEX[arr[1]] + BYTE_TO_HEX[arr[2]] + BYTE_TO_HEX[arr[3]] + '-' +\n    BYTE_TO_HEX[arr[4]] + BYTE_TO_HEX[arr[5]] + '-' +\n    BYTE_TO_HEX[arr[6]] + BYTE_TO_HEX[arr[7]] + '-' +\n    BYTE_TO_HEX[arr[8]] + BYTE_TO_HEX[arr[9]] + '-' +\n    BYTE_TO_HEX[arr[10]] + BYTE_TO_HEX[arr[11]] + BYTE_TO_HEX[arr[12]] + BYTE_TO_HEX[arr[13]] +\n    BYTE_TO_HEX[arr[14]] + BYTE_TO_HEX[arr[15]]\n  ).toLowerCase();\n}\n\nfunction safeCloseWebSocket(socket) {\n  try {\n    if (socket.readyState === WS_READY_STATE_OPEN || socket.readyState === WS_READY_STATE_CLOSING) {\n      socket.close();\n    }\n  } catch (_) {}\n}\n\nfunction renderDecoyHtml(host) {\n  return `<!doctype html><html lang=\"zh-CN\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Edge Service Online</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b101b;color:#cbd5e1;font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}.card{padding:28px 36px;border-radius:14px;background:#111827;border:1px solid #1f2937;text-align:center}.dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#10b981;margin-right:8px}h1{margin:0 0 8px;font-size:18px;color:#f8fafc}p{margin:0;font-size:13px;color:#94a3b8}</style></head><body><div class=\"card\"><h1><span class=\"dot\"></span>Edge Runtime Active</h1><p>${host} · HTTP/3 &amp; TLS 1.3 Ready</p></div></body></html>`;\n}\n\nfunction renderAdminHtml(host) {\n  return `<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\" />\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n<title>节点管理后台 — ${host}</title>\n<style>\n  body { margin:0; background:#070a12; color:#e2e8f0; font-family:-apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Segoe UI\",sans-serif; padding:24px; }\n  .wrap { max-width:720px; margin:24px auto; background:#0f1624; border:1px solid #1e293b; border-radius:16px; padding:28px; }\n  h1 { margin:0 0 6px; font-size:20px; color:#fff; }\n  p.sub { margin:0 0 20px; color:#94a3b8; font-size:13px; }\n  label { display:block; font-size:13px; color:#cbd5e1; margin:14px 0 6px; }\n  input, textarea { width:100%; box-sizing:border-box; padding:10px 12px; border-radius:10px; border:1px solid #334155; background:#090e18; color:#f8fafc; font-size:14px; }\n  textarea { min-height:140px; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:12px; }\n  button { margin-top:16px; background:#f97316; color:#fff; border:none; border-radius:10px; padding:10px 18px; font-size:14px; font-weight:600; cursor:pointer; }\n  button:hover { background:#ea580c; }\n  .msg { margin-top:12px; font-size:13px; color:#34d399; }\n  .err { color:#f87171; }\n  .box { margin-top:16px; padding:12px; border-radius:10px; background:#090e18; border:1px solid #1e293b; font-size:13px; word-break:break-all; }\n  .hidden { display:none; }\n</style>\n</head>\n<body>\n  <div class=\"wrap\">\n    <h1>一键部署工具 · 节点管理后台</h1>\n    <p class=\"sub\">当前域名：${host} · 所有修改热写入 Workers KV，无需重新部署 Pages</p>\n    <div id=\"loginBox\">\n      <label>管理密码</label>\n      <input id=\"pwd\" type=\"password\" placeholder=\"输入部署时生成的管理密码\" />\n      <button onclick=\"doLogin()\">登录后台</button>\n      <div id=\"loginMsg\" class=\"msg err\"></div>\n    </div>\n    <div id=\"panelBox\" class=\"hidden\">\n      <div class=\"box\">\n        <div><strong>通用订阅地址：</strong><span id=\"subUrl\"></span></div>\n      </div>\n      <label>全流量落地出站（SOCKS5 / HTTP，支持家宽代理或独立 VPS，留空不启用）</label>\n      <input id=\"outboundProxy\" type=\"text\" placeholder=\"如 socks5://user:pass@ip:1080 或 http://user:pass@host:8080\" />\n      <label>ProxyIP 借道落地（仅对套 CF 站点生效，多个可用逗号分隔）</label>\n      <input id=\"proxyIp\" type=\"text\" placeholder=\"如筛选出的家宽 ProxyIP:443\" />\n      <label>WebSocket 路径</label>\n      <input id=\"wsPath\" type=\"text\" />\n      <label>节点名称前缀</label>\n      <input id=\"nodePrefix\" type=\"text\" />\n      <label>优选入口列表（每行一个：域名或IP:端口#节点备注）</label>\n      <textarea id=\"endpointsText\"></textarea>\n      <label>修改管理密码（可选，留空不改）</label>\n      <input id=\"newPwd\" type=\"password\" placeholder=\"留空保持当前密码\" />\n      <button onclick=\"doSave()\">热保存到 KV（立即生效）</button>\n      <div id=\"saveMsg\" class=\"msg\"></div>\n    </div>\n  </div>\n<script>\nlet token = '';\nasync function doLogin() {\n  const pwd = document.getElementById('pwd').value.trim();\n  const r = await fetch('/admin/api', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ action:'login', password: pwd }) });\n  const d = await r.json();\n  if (!d.ok) { document.getElementById('loginMsg').textContent = d.error || '登录失败'; return; }\n  token = pwd;\n  document.getElementById('loginBox').classList.add('hidden');\n  document.getElementById('panelBox').classList.remove('hidden');\n  const c = d.config;\n  document.getElementById('subUrl').textContent = location.origin + '/sub?token=' + encodeURIComponent(c.uuid);\n  document.getElementById('outboundProxy').value = c.outbound_proxy || '';\n  document.getElementById('proxyIp').value = c.proxy_ip || '';\n  document.getElementById('wsPath').value = c.ws_path || '/';\n  document.getElementById('nodePrefix').value = c.node_prefix || 'CF节点';\n  document.getElementById('endpointsText').value = (c.endpoints || []).map(e => e.host + ':' + (e.port || 443) + '#' + (e.label || '')).join('\\\\n');\n}\nasync function doSave() {\n  const msg = document.getElementById('saveMsg');\n  msg.className = 'msg';\n  msg.textContent = '正在热写入 KV...';\n  const r = await fetch('/admin/api', {\n    method: 'POST',\n    headers: { 'content-type': 'application/json', 'Authorization': 'Bearer ' + token },\n    body: JSON.stringify({\n      action: 'save',\n      outbound_proxy: document.getElementById('outboundProxy').value,\n      proxy_ip: document.getElementById('proxyIp').value,\n      ws_path: document.getElementById('wsPath').value,\n      node_prefix: document.getElementById('nodePrefix').value,\n      endpoints_text: document.getElementById('endpointsText').value,\n      new_password: document.getElementById('newPwd').value,\n    }),\n  });\n  const d = await r.json();\n  if (!d.ok) { msg.className = 'msg err'; msg.textContent = d.error || '保存失败'; return; }\n  if (document.getElementById('newPwd').value.trim()) token = document.getElementById('newPwd').value.trim();\n  msg.textContent = d.message || '保存成功';\n}\n</script>\n</body>\n</html>`;\n}\n";
const ROBOTS_MD5 = "f71d20196d4caf35b6a670db8c70b03d";
const ROBOTS_B64 = "VXNlci1hZ2VudDogKgpEaXNhbGxvdzogLwo=";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const PROJECT_NAME_RE = /^[a-z0-9][a-z0-9-]{1,56}[a-z0-9]$/;
const IPV4_LITERAL_RE = /^\d{1,3}(?:\.\d{1,3}){3}$/;
const ACCOUNT_ID_RE = /^[a-zA-Z0-9_-]{16,64}$/;
const KV_ID_RE = /^[a-zA-Z0-9_-]{8,96}$/;

const FREE_SECOND_LEVEL_SUFFIXES = new Set([
  'ccwu.cc', 'cc.cd', 'us.ci', 'de5.net', 'us.kg',
  'dpdns.org', 'eu.org', 'qzz.io', 'xx.kg',
]);

const EU_COUNTRIES = new Set([
  'DE', 'GB', 'UK', 'FR', 'NL', 'CH', 'SE', 'IT',
  'ES', 'PL', 'FI', 'NO', 'IE', 'AT', 'BE', 'DK',
]);

const REGION_LABELS = {
  ALL: '全球全池',
  HK: '香港',
  TW: '台湾',
  JP: '日本',
  SG: '新加坡',
  KR: '韩国',
  US: '美国',
  EU: '欧洲',
};

class AppError extends Error {
  constructor(message, status = 400, code = null) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function baseHeaders(extra = {}) {
  return {
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    ...extra,
  };
}

function jsonResp(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: baseHeaders({ 'Content-Type': 'application/json; charset=utf-8' }),
  });
}

function textResp(status, text, contentType, filename = '') {
  const extra = { 'Content-Type': contentType };
  if (filename) extra['Content-Disposition'] = `attachment; filename="${filename}"`;
  return new Response(text, { status, headers: baseHeaders(extra) });
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function jsEscape(val) {
  return String(val || '')
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '');
}

function validateTokenFormat(token) {
  const t = String(token || '').trim();
  if (!t || t.length < 20 || /[\s\x00-\x20\x7f-\uffff]/.test(t)) {
    throw new AppError('Cloudflare API Token 格式不正确，请确认已完整复制（不要包含空格或换行）。', 400);
  }
  return t;
}

function normalizeHost(value) {
  let s = String(value || '').trim();
  if (s.includes('://')) {
    try {
      s = new URL(s).hostname || '';
    } catch {
      s = '';
    }
  }
  s = s.split('/')[0].split(':')[0].trim().toLowerCase().replace(/\.+$/, '');
  if (!s || !HOST_RE.test(s) || IPV4_LITERAL_RE.test(s)) {
    throw new AppError('请输入合法的域名（例如 demo.pages.dev 或 node.example.com）', 400);
  }
  if (s === 'localhost' || s.endsWith('.local') || s.endsWith('.internal') || s.endsWith('.localhost')) {
    throw new AppError('不允许填写本机或内网域名。', 400);
  }
  return s;
}

function normalizeUuid(value) {
  const s = String(value || '').trim().toLowerCase();
  if (!UUID_RE.test(s)) {
    throw new AppError('UUID 格式不正确，应为 36 位标准 UUID（如 xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx）', 400);
  }
  return s;
}

function normalizeWsPath(value) {
  let s = String(value || '/').trim();
  if (!s) return '/';
  if (!s.startsWith('/')) s = '/' + s;
  if (/[\s\x00-\x1f\x7f"'<>]/.test(s)) {
    throw new AppError('WebSocket 路径不能包含空格或特殊控制字符', 400);
  }
  return s;
}

function normalizeAccountId(value) {
  const s = String(value || '').trim();
  if (!ACCOUNT_ID_RE.test(s)) {
    throw new AppError('Cloudflare Account ID 格式不正确。', 400);
  }
  return s;
}

function normalizeProjectName(value) {
  const name = String(value || '').trim().toLowerCase();
  if (!PROJECT_NAME_RE.test(name)) {
    throw new AppError('项目名称仅支持小写字母、数字和连字符（3~58位，且不能以连字符开头或结尾）。', 400);
  }
  return name;
}

function normalizeKvId(value) {
  if (value === null || value === undefined || value === '') return null;
  const id = String(value).trim();
  if (!KV_ID_RE.test(id)) throw new AppError('Workers KV 命名空间 ID 格式不正确。', 400);
  return id;
}

function getAllowedOrigins(env) {
  const raw = env && env.ALLOWED_ORIGINS ? String(env.ALLOWED_ORIGINS) : DEFAULT_ALLOWED_ORIGINS;
  return new Set(
    raw
      .split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter(Boolean),
  );
}

function resolveCors(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return { origin: null, allowed: false };
  return { origin, allowed: getAllowedOrigins(env).has(origin.replace(/\/+$/, '')) };
}

function applyCors(response, request, env, url) {
  const headers = new Headers(response.headers);
  const { origin, allowed } = resolveCors(request, env);
  const isPublicGet = request.method === 'GET' && (url.pathname === '/api/health' || url.pathname === '/api/sub');
  if (allowed) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
    headers.set('Access-Control-Max-Age', '86400');
    headers.set('Vary', 'Origin');
  } else if (isPublicGet) {
    headers.set('Access-Control-Allow-Origin', '*');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function fullWsPath(wsPath) {
  const p = normalizeWsPath(wsPath);
  if (p.includes('ed=')) return p;
  return `${p}${p.includes('?') ? '&' : '?'}ed=2048`;
}

function parseEndpointsText(rawText, maxItems = 80) {
  const out = [];
  const seen = new Set();
  for (const rawLine of String(rawText || '').split(/\r?\n/)) {
    let line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    let label = '';
    const hashIdx = line.indexOf('#');
    if (hashIdx >= 0) {
      label = line.slice(hashIdx + 1).trim();
      line = line.slice(0, hashIdx).trim();
    }
    if (!line) continue;
    let host = line;
    let port = 443;
    const colonParts = line.split(':');
    if (colonParts.length === 2 && !line.endsWith(']')) {
      const pNum = Number(colonParts[1]);
      if (Number.isInteger(pNum) && pNum >= 1 && pNum <= 65535) {
        host = colonParts[0].trim();
        port = pNum;
      }
    }
    host = host.replace(/^\[|\]$/g, '').trim();
    if (!host || /\s/.test(host)) continue;
    const key = `${host.toLowerCase()}:${port}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      host,
      port,
      label: label || `自选优选-${String(out.length + 1).padStart(2, '0')}`,
      region: '自定义入口',
    });
    if (out.length >= maxItems) break;
  }
  return out;
}

function buildNodeList(host, userUuid, wsPath = '/', nodePrefix = 'CF节点', endpoints = null) {
  const eps = Array.isArray(endpoints) && endpoints.length ? endpoints : DEFAULT_ENDPOINTS;
  const allEps = [{ host, port: 443, label: `${nodePrefix}-默认直连`, region: '默认入口' }, ...eps];
  const encodedPath = encodeURIComponent(fullWsPath(wsPath));
  const encodedHost = encodeURIComponent(host);
  return allEps.map((ep, idx) => {
    const epHost = String(ep.host || '').trim();
    const epPort = Number(ep.port) || 443;
    const label = String(ep.label || `${nodePrefix}-${String(idx + 1).padStart(2, '0')}`).trim();
    const hostFmt = epHost.includes(':') && !epHost.startsWith('[') ? `[${epHost}]` : epHost;
    const uri =
      `vless://${userUuid}@${hostFmt}:${epPort}` +
      `?encryption=none&security=tls&sni=${encodedHost}&fp=chrome` +
      `&type=ws&host=${encodedHost}&path=${encodedPath}` +
      `#${encodeURIComponent(label)}`;
    return {
      id: idx + 1,
      label,
      server: epHost,
      port: epPort,
      region: ep.region || '优选入口',
      uri,
    };
  });
}

function buildClashYaml(host, userUuid, wsPath = '/', nodePrefix = 'CF节点', endpoints = null) {
  const nodes = buildNodeList(host, userUuid, wsPath, nodePrefix, endpoints);
  const pathStr = fullWsPath(wsPath);
  const names = [];
  const proxiesLines = nodes.map((n) => {
    const safeName = n.label.replace(/["\r\n]/g, '');
    names.push(safeName);
    return [
      `  - name: "${safeName}"`,
      '    type: vless',
      `    server: ${n.server}`,
      `    port: ${n.port}`,
      `    uuid: ${userUuid}`,
      '    udp: true',
      '    tls: true',
      `    servername: ${host}`,
      '    client-fingerprint: chrome',
      '    network: ws',
      '    ws-opts:',
      `      path: "${pathStr}"`,
      '      headers:',
      `        Host: ${host}`,
    ].join('\n');
  });
  const nameYaml = names.map((nm) => `      - "${nm}"`).join('\n');
  return [
    'port: 7890',
    'socks-port: 7891',
    'allow-lan: false',
    'mode: rule',
    'log-level: info',
    'dns:',
    '  enable: true',
    '  enhanced-mode: fake-ip',
    '  nameserver:',
    '    - 223.5.5.5',
    '    - 119.29.29.29',
    'proxies:',
    proxiesLines.join('\n'),
    'proxy-groups:',
    '  - name: "节点选择"',
    '    type: select',
    '    proxies:',
    '      - "自动优选"',
    nameYaml,
    '  - name: "自动优选"',
    '    type: url-test',
    '    url: "https://www.gstatic.com/generate_204"',
    '    interval: 300',
    '    tolerance: 50',
    '    proxies:',
    nameYaml,
    'rules:',
    '  - GEOIP,CN,DIRECT',
    '  - MATCH,节点选择',
    '',
  ].join('\n');
}

function buildSingboxJson(host, userUuid, wsPath = '/', nodePrefix = 'CF节点', endpoints = null) {
  const nodes = buildNodeList(host, userUuid, wsPath, nodePrefix, endpoints);
  const pathStr = fullWsPath(wsPath);
  const tags = nodes.map((n) => n.label);
  const outbounds = nodes.map((n) => ({
    type: 'vless',
    tag: n.label,
    server: n.server,
    server_port: n.port,
    uuid: userUuid,
    tls: {
      enabled: true,
      server_name: host,
      utls: { enabled: true, fingerprint: 'chrome' },
    },
    transport: {
      type: 'ws',
      path: pathStr,
      headers: { Host: host },
    },
  }));
  return JSON.stringify(
    {
      log: { level: 'info' },
      outbounds: [
        { type: 'selector', tag: '节点选择', outbounds: ['自动优选', ...tags], default: '自动优选' },
        {
          type: 'urltest',
          tag: '自动优选',
          outbounds: tags,
          url: 'https://www.gstatic.com/generate_204',
          interval: '5m',
        },
        ...outbounds,
        { type: 'direct', tag: 'direct' },
      ],
    },
    null,
    2,
  );
}

function buildBase64Sub(host, userUuid, wsPath = '/', nodePrefix = 'CF节点', endpoints = null) {
  const nodes = buildNodeList(host, userUuid, wsPath, nodePrefix, endpoints);
  return utf8ToBase64(nodes.map((n) => n.uri).join('\n'));
}

function buildSubscriptionBundle(host, userUuid, wsPath = '/', nodePrefix = 'CF节点', endpoints = null) {
  const h = normalizeHost(host);
  const u = normalizeUuid(userUuid);
  const wp = normalizeWsPath(wsPath);
  const nodes = buildNodeList(h, u, wp, nodePrefix, endpoints);
  const universalUrl = `https://${h}/sub?token=${encodeURIComponent(u)}`;
  const clashUrl = `${universalUrl}&target=clash`;
  const singboxUrl = `${universalUrl}&target=singbox`;
  const base64Url = `${universalUrl}&target=base64`;
  const subB64Url = utf8ToBase64(base64Url);
  return {
    host: h,
    uuid: u,
    ws_path: wp,
    admin_url: `https://${h}/admin`,
    universal_url: universalUrl,
    clash_url: clashUrl,
    singbox_url: singboxUrl,
    base64_url: base64Url,
    deep_links: {
      clash: `clash://install-config?url=${encodeURIComponent(clashUrl)}&name=${encodeURIComponent('CF节点')}`,
      shadowrocket: `shadowrocket://add/sub://${subB64Url}?remark=${encodeURIComponent('CF节点')}`,
      v2rayng: `v2rayng://install-sub?url=${encodeURIComponent(base64Url)}&name=${encodeURIComponent('CF节点')}`,
    },
    clash_yaml: buildClashYaml(h, u, wp, nodePrefix, endpoints),
    singbox_json: buildSingboxJson(h, u, wp, nodePrefix, endpoints),
    base64_content: buildBase64Sub(h, u, wp, nodePrefix, endpoints),
    nodes,
  };
}

function randomHex(bytesLen) {
  const arr = new Uint8Array(bytesLen);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generatePassword(length = 12) {
  const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => alphabet[b % alphabet.length]).join('');
}

function sanitizeProjectName(rawName) {
  if (!rawName || !String(rawName).trim()) {
    return DEFAULT_PROJECT_NAME;
  }
  const name = String(rawName).trim().toLowerCase();
  if (!PROJECT_NAME_RE.test(name)) {
    throw new AppError('项目名称仅支持小写字母、数字和连字符（3~58位，且不能以连字符开头或结尾）。', 400);
  }
  return name;
}

function friendlyCfError(status, payload, defaultMsg) {
  const errors = payload && Array.isArray(payload.errors) ? payload.errors : null;
  let code = null;
  let msg = defaultMsg;
  if (errors && errors[0] && typeof errors[0] === 'object') {
    code = errors[0].code ?? null;
    const rawMsg = String(errors[0].message || '').trim();
    if (status === 401 || status === 403 || code === 9109 || code === 10000) {
      msg = `Cloudflare 权限不足或 Token 无效（${rawMsg || `HTTP ${status}`}）。请确认已按指引勾选 Account 级 Pages、Workers KV、Account Settings 权限。`;
    } else if (code === 8000007) {
      msg = '同名 Pages 项目已存在。请先检测它是否为本工具的节点项目，或换一个项目名。';
    } else if (code === 8000015) {
      msg = '该自定义域名已绑定到当前或其它 Pages 项目。';
    } else if (rawMsg) {
      msg = `Cloudflare API 返回错误：${rawMsg}`;
    }
  }
  return new AppError(msg, status || 502, code);
}

async function cfRequest(method, path, token, opts = {}) {
  const url = `${CF_API_BASE}${path}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    'User-Agent': 'dearlicy-edgetunnel/1.1',
  };
  let body;
  if (opts.jsonBody !== undefined) {
    body = JSON.stringify(opts.jsonBody);
    headers['Content-Type'] = 'application/json';
  } else if (opts.formData !== undefined) {
    body = opts.formData;
  } else if (opts.rawBody !== undefined) {
    body = opts.rawBody;
    if (opts.contentType) headers['Content-Type'] = opts.contentType;
  }

  let resp;
  try {
    resp = await fetch(url, { method: method.toUpperCase(), headers, body });
  } catch (err) {
    throw new AppError(`无法连接 Cloudflare API（${err && err.name ? err.name : 'NetworkError'}），请稍后重试。`, 502);
  }

  if (opts.expectRawText) {
    const text = await resp.text();
    if (!resp.ok) {
      let parsed = {};
      try { parsed = JSON.parse(text); } catch {}
      throw friendlyCfError(resp.status, parsed, `Cloudflare 接口返回 HTTP ${resp.status}`);
    }
    return text;
  }

  let payload = {};
  try {
    payload = await resp.json();
  } catch {
    payload = {};
  }
  if (!resp.ok || (payload && payload.success === false)) {
    throw friendlyCfError(resp.status, payload, `Cloudflare 接口返回 HTTP ${resp.status}`);
  }
  return payload;
}

function getProductionConfig(p) {
  return (p && p.deployment_configs && p.deployment_configs.production) || {};
}

function envVarValue(envVars, key) {
  const item = envVars && envVars[key];
  if (!item) return '';
  if (typeof item === 'string') return item;
  return item.value === undefined || item.value === null ? '' : String(item.value);
}

function projectKvId(p) {
  const kvBindings = getProductionConfig(p).kv_namespaces || {};
  const binding = kvBindings.KV;
  return binding && binding.namespace_id ? String(binding.namespace_id) : null;
}

function summarizeProject(p) {
  const prodCfg = (p.deployment_configs && p.deployment_configs.production) || {};
  const kvBindings = prodCfg.kv_namespaces || {};
  const envVars = prodCfg.env_vars || {};
  const name = String(p.name || '');
  const marker = envVarValue(envVars, MANAGED_ENV_KEY);
  const uuidValue = envVarValue(envVars, 'UUID').trim();
  const wsPathValue = envVarValue(envVars, 'WS_PATH').trim();
  const hasKvBinding = Boolean(kvBindings.KV && kvBindings.KV.namespace_id);
  const hasMarker = marker === MANAGED_MARKER;
  const hasLegacyShape = UUID_RE.test(uuidValue) && Boolean(wsPathValue) && hasKvBinding;
  const isManaged = hasMarker || hasLegacyShape;
  return {
    name,
    subdomain: p.subdomain || `${name}.pages.dev`,
    domains: Array.isArray(p.domains) ? p.domains : [],
    created_on: p.created_on || '',
    is_managed: isManaged,
    managed_kind: hasMarker ? 'edgetunnel' : hasLegacyShape ? 'legacy' : null,
  };
}

async function getPagesProject(token, acct, projectName) {
  try {
    const res = await cfRequest('GET', `/accounts/${acct}/pages/projects/${encodeURIComponent(projectName)}`, token);
    return res.result || null;
  } catch (err) {
    if (err instanceof AppError && err.status === 404) return null;
    throw err;
  }
}

async function requireManagedProject(token, acct, projectName) {
  const proj = await getPagesProject(token, acct, projectName);
  if (!proj) {
    throw new AppError(`未找到 Pages 项目「${projectName}」，请检查项目名称或 Cloudflare 账户。`, 404);
  }
  const summary = summarizeProject(proj);
  if (!summary.is_managed) {
    throw new AppError(
      `项目「${projectName}」不是 EdgeTunnel 节点项目，本工具不会读取或修改它。请核对项目名，或换一个名称部署。`,
      409,
    );
  }
  return { proj, summary };
}

async function inspectPagesProject(body) {
  const token = validateTokenFormat(body.token);
  const acct = normalizeAccountId(body.account_id);
  const projectName = normalizeProjectName(body.project_name || DEFAULT_PROJECT_NAME);
  const proj = await getPagesProject(token, acct, projectName);
  if (!proj) {
    return {
      ok: true,
      exists: false,
      project_name: projectName,
      is_managed: false,
      managed_kind: null,
      reason: 'not_found',
      message: `未找到名为「${projectName}」的 Pages 项目，可以使用这个名称部署新节点。`,
    };
  }
  const summary = summarizeProject(proj);
  return {
    ok: true,
    exists: true,
    project_name: projectName,
    is_managed: summary.is_managed,
    managed_kind: summary.managed_kind,
    reason: summary.is_managed ? 'managed' : 'not_managed',
    project: summary,
    message: summary.is_managed
      ? '这是本工具创建的 EdgeTunnel 节点项目，可直接恢复订阅或继续更新部署。'
      : '该项目已存在，但不是本工具创建的节点项目，本工具不会修改它。请换一个项目名。',
  };
}

async function verifyTokenAndInspect(rawToken) {
  const token = validateTokenFormat(rawToken);
  const verifyRes = await cfRequest('GET', '/user/tokens/verify', token);
  const tokenStatus = verifyRes.result && verifyRes.result.status;
  if (tokenStatus !== 'active') {
    throw new AppError('该 API Token 未处于激活状态，请重新创建。', 401);
  }

  const acctRes = await cfRequest('GET', '/accounts?per_page=50', token);
  const rawAccounts = Array.isArray(acctRes.result) ? acctRes.result : [];
  if (!rawAccounts.length) {
    throw new AppError(
      '无法读取 Cloudflare 账户列表。请确认 Token 分类选择了「账户（Account）」而非「用户（User）」，且包含 Account Settings: Read 权限。',
      403,
    );
  }
  const accounts = rawAccounts
    .filter((a) => a && a.id)
    .map((a) => ({ id: a.id, name: a.name || a.id }));

  let hasDnsPermission = false;
  let zones = [];
  try {
    const zRes = await cfRequest('GET', '/zones?per_page=50', token);
    const rawZones = Array.isArray(zRes.result) ? zRes.result : [];
    hasDnsPermission = true;
    zones = rawZones
      .filter((z) => z && z.id && z.name)
      .map((z) => ({ id: z.id, name: z.name, status: z.status || '' }));
  } catch {
    hasDnsPermission = false;
  }

  const primaryAccountId = accounts[0].id;
  let existingProjects = [];
  try {
    const pRes = await cfRequest('GET', `/accounts/${encodeURIComponent(primaryAccountId)}/pages/projects`, token);
    existingProjects = (Array.isArray(pRes.result) ? pRes.result : [])
      .filter((p) => p && p.name)
      .map(summarizeProject);
  } catch (err) {
    if (err instanceof AppError && (err.status === 401 || err.status === 403)) {
      throw new AppError('该 Token 缺少 Cloudflare Pages 权限，请按第 1 步指引勾选 Account -> Cloudflare Pages -> Edit。', 403);
    }
  }

  return {
    ok: true,
    token_status: tokenStatus,
    accounts,
    default_account_id: primaryAccountId,
    has_dns_permission: hasDnsPermission,
    zones,
    existing_projects: existingProjects,
  };
}

async function listAccountProjects(rawToken, accountId) {
  const token = validateTokenFormat(rawToken);
  const acct = normalizeAccountId(accountId);
  const pRes = await cfRequest('GET', `/accounts/${encodeURIComponent(acct)}/pages/projects`, token);
  return (Array.isArray(pRes.result) ? pRes.result : [])
    .filter((p) => p && p.name)
    .map(summarizeProject);
}

async function ensureKvNamespace(token, accountId, title) {
  const acct = encodeURIComponent(accountId);
  try {
    const res = await cfRequest('POST', `/accounts/${acct}/storage/kv/namespaces`, token, {
      jsonBody: { title },
    });
    if (res.result && res.result.id) return String(res.result.id);
  } catch (err) {
    if (err instanceof AppError && (err.status === 401 || err.status === 403)) {
      throw new AppError('创建 Workers KV 失败：Token 缺少 Workers KV Storage: Edit 权限。', 403);
    }
    const listRes = await cfRequest('GET', `/accounts/${acct}/storage/kv/namespaces?per_page=100`, token);
    for (const ns of Array.isArray(listRes.result) ? listRes.result : []) {
      if (ns && ns.title === title && ns.id) return String(ns.id);
    }
    throw err;
  }
  throw new AppError('创建 Workers KV 空间失败，未返回命名空间 ID。', 502);
}

async function kvPutJson(token, accountId, kvId, key, value) {
  const acct = encodeURIComponent(accountId);
  const kv = encodeURIComponent(kvId);
  await cfRequest(
    'PUT',
    `/accounts/${acct}/storage/kv/namespaces/${kv}/values/${encodeURIComponent(key)}`,
    token,
    {
      rawBody: JSON.stringify(value),
      contentType: 'text/plain; charset=utf-8',
    },
  );
}

async function kvGetJson(token, accountId, kvId, key) {
  const acct = encodeURIComponent(accountId);
  const kv = encodeURIComponent(kvId);
  try {
    const text = await cfRequest(
      'GET',
      `/accounts/${acct}/storage/kv/namespaces/${kv}/values/${encodeURIComponent(key)}`,
      token,
      { expectRawText: true },
    );
    const data = JSON.parse(text);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

function normalizeBindHostname(rawDomain) {
  const host = normalizeHost(rawDomain);
  const parts = host.split('.');
  if (parts.length === 2) return `node.${host}`;
  if (parts.length === 3 && FREE_SECOND_LEVEL_SUFFIXES.has(parts.slice(-2).join('.'))) {
    return `node.${host}`;
  }
  return host;
}

async function bindCustomDomain({ token: rawToken, accountId, projectName, domain, kvId = null }) {
  const token = validateTokenFormat(rawToken);
  const acct = normalizeAccountId(accountId);
  const proj = normalizeProjectName(projectName);
  const hostname = normalizeBindHostname(domain);
  const { proj: projectRecord } = await requireManagedProject(token, acct, proj);
  const pagesTarget = projectRecord.subdomain || `${proj}.pages.dev`;
  const targetKvId = projectKvId(projectRecord);

  const zRes = await cfRequest('GET', '/zones?per_page=50', token);
  const zones = Array.isArray(zRes.result) ? zRes.result : [];
  let matchedZone = null;
  let bestLen = -1;
  for (const z of zones) {
    const zName = String(z.name || '').toLowerCase().replace(/\.+$/, '');
    if (!zName) continue;
    if (hostname === zName || hostname.endsWith('.' + zName)) {
      if (zName.length > bestLen) {
        bestLen = zName.length;
        matchedZone = z;
      }
    }
  }
  if (!matchedZone) {
    throw new AppError(
      `当前 Cloudflare 账号下未找到与 ${hostname} 匹配的托管域名（Zone）。请先将域名的 NS 托管进 Cloudflare，并确保 Token 具有 Zone:Read 和 DNS:Edit 权限。`,
      400,
    );
  }
  const zoneId = matchedZone.id;

  const recRes = await cfRequest('GET', `/zones/${zoneId}/dns_records?name=${encodeURIComponent(hostname)}`, token);
  const existingRecords = Array.isArray(recRes.result) ? recRes.result : [];
  const cnamePayload = { type: 'CNAME', name: hostname, content: pagesTarget, ttl: 1, proxied: true };
  if (existingRecords.length) {
    await cfRequest('PUT', `/zones/${zoneId}/dns_records/${existingRecords[0].id}`, token, { jsonBody: cnamePayload });
  } else {
    await cfRequest('POST', `/zones/${zoneId}/dns_records`, token, { jsonBody: cnamePayload });
  }

  let domainStatus = 'pending';
  try {
    const dRes = await cfRequest('POST', `/accounts/${acct}/pages/projects/${proj}/domains`, token, {
      jsonBody: { name: hostname },
    });
    domainStatus = String((dRes.result && dRes.result.status) || 'pending');
  } catch (err) {
    if (err instanceof AppError && err.code === 8000015) {
      domainStatus = 'active';
    } else {
      throw err;
    }
  }

  if (targetKvId) {
    const meta = (await kvGetJson(token, acct, targetKvId, 'meta')) || {};
    meta.managed_by = MANAGED_META_BY;
    meta.custom_domain = hostname;
    meta.updated_at = new Date().toISOString();
    try {
      await kvPutJson(token, acct, targetKvId, 'meta', meta);
    } catch {}
  }

  return {
    ok: true,
    hostname,
    pages_target: pagesTarget,
    zone_name: matchedZone.name,
    status: domainStatus,
  };
}

function renderEdgetunnelWorker({ userUuid, proxyIp = '', outboundProxy = '', wsPath = '/', adminPassword = '', nodePrefix = 'CF节点' }) {
  return EDGETUNNEL_TEMPLATE
    .replaceAll('__YUNFAN_UUID__', jsEscape(userUuid))
    .replaceAll('__YUNFAN_PROXYIP__', jsEscape(proxyIp))
    .replaceAll('__YUNFAN_OUTBOUND_PROXY__', jsEscape(outboundProxy))
    .replaceAll('__YUNFAN_WS_PATH__', jsEscape(wsPath))
    .replaceAll('__YUNFAN_ADMIN_PASSWORD__', jsEscape(adminPassword))
    .replaceAll('__YUNFAN_NODE_PREFIX__', jsEscape(nodePrefix));
}

async function deployEdgetunnelPages(body) {
  const token = validateTokenFormat(body.token);
  const accountId = normalizeAccountId(body.account_id);
  const acct = encodeURIComponent(accountId);

  const projName = sanitizeProjectName(body.project_name);
  const finalUuid = body.uuid && String(body.uuid).trim() ? normalizeUuid(body.uuid) : crypto.randomUUID();
  const finalPwd = String(body.admin_password || '').trim() || generatePassword(12);
  const finalWsPath = normalizeWsPath(body.ws_path || '/');
  const finalProxyIp = String(body.proxy_ip || '').trim();
  const finalOutbound = String(body.outbound_proxy || '').trim();
  const finalPrefix = (String(body.node_prefix || 'CF节点').trim() || 'CF节点').slice(0, 32);

  // 1. Never overwrite a Pages project that was not created by EdgeTunnel.
  const existingProject = await getPagesProject(token, acct, projName);
  if (existingProject && !summarizeProject(existingProject).is_managed) {
    throw new AppError(
      `项目「${projName}」已存在，但不是 EdgeTunnel 节点项目。为避免覆盖其他 Pages 项目，本次不会修改它，请换一个项目名。`,
      409,
    );
  }

  // 2. Ensure the node has a KV namespace without touching unrelated projects.
  const kvId = (existingProject && projectKvId(existingProject)) ||
    await ensureKvNamespace(token, accountId, `${projName}-kv`);

  // 3. Create or update Pages project only after ownership is confirmed.
  const prodConfig = {
    compatibility_date: '2024-09-23',
    env_vars: {
      UUID: { type: 'plain_text', value: finalUuid },
      ADMIN_PASSWORD: { type: 'secret_text', value: finalPwd },
      PROXYIP: { type: 'plain_text', value: finalProxyIp },
      OUTBOUND_PROXY: { type: 'secret_text', value: finalOutbound },
      WS_PATH: { type: 'plain_text', value: finalWsPath },
      [MANAGED_ENV_KEY]: { type: 'plain_text', value: MANAGED_MARKER },
    },
    kv_namespaces: {
      KV: { namespace_id: kvId },
    },
  };
  let pagesSubdomain = (existingProject && existingProject.subdomain) || `${projName}.pages.dev`;
  if (existingProject) {
    const patchRes = await cfRequest('PATCH', `/accounts/${acct}/pages/projects/${encodeURIComponent(projName)}`, token, {
      jsonBody: { deployment_configs: { production: prodConfig, preview: prodConfig } },
    });
    pagesSubdomain = (patchRes.result && patchRes.result.subdomain) || pagesSubdomain;
  } else {
    try {
      const projRes = await cfRequest('POST', `/accounts/${acct}/pages/projects`, token, {
        jsonBody: {
          name: projName,
          production_branch: 'main',
          deployment_configs: { production: prodConfig, preview: prodConfig },
        },
      });
      pagesSubdomain = (projRes.result && projRes.result.subdomain) || pagesSubdomain;
    } catch (err) {
      if (err instanceof AppError && err.code === 8000007) {
        const racedProject = await getPagesProject(token, acct, projName);
        if (!racedProject || !summarizeProject(racedProject).is_managed) {
          throw new AppError(
            `项目「${projName}」已存在，但不是 EdgeTunnel 节点项目。为避免覆盖其他 Pages 项目，本次不会修改它，请换一个项目名。`,
            409,
          );
        }
        const patchRes = await cfRequest('PATCH', `/accounts/${acct}/pages/projects/${encodeURIComponent(projName)}`, token, {
          jsonBody: { deployment_configs: { production: prodConfig, preview: prodConfig } },
        });
        pagesSubdomain = (patchRes.result && patchRes.result.subdomain) || pagesSubdomain;
      } else {
        throw err;
      }
    }
  }

  // 4. Write KV meta only after ownership is established.
  await kvPutJson(token, accountId, kvId, 'meta', {
    managed_by: MANAGED_META_BY,
    schema_version: 2,
    project_name: projName,
    uuid: finalUuid,
    admin_password: finalPwd,
    ws_path: finalWsPath,
    proxy_ip: finalProxyIp,
    outbound_proxy: finalOutbound,
    node_prefix: finalPrefix,
    custom_domain: '',
    endpoints: DEFAULT_ENDPOINTS,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  });

  // 5. Direct upload minimal placeholder asset + _worker.js
  const tokRes = await cfRequest(
    'GET',
    `/accounts/${acct}/pages/projects/${encodeURIComponent(projName)}/upload-token`,
    token,
  );
  const uploadJwt = tokRes.result && tokRes.result.jwt;
  if (!uploadJwt) throw new AppError('未能获取 Cloudflare Pages Direct Upload 临时凭证。', 502);

  await cfRequest('POST', '/pages/assets/upload', uploadJwt, {
    jsonBody: [
      {
        key: ROBOTS_MD5,
        value: ROBOTS_B64,
        metadata: { contentType: 'text/plain; charset=utf-8' },
        base64: true,
      },
    ],
  });
  await cfRequest('POST', '/pages/assets/upsert-hashes', uploadJwt, {
    jsonBody: { hashes: [ROBOTS_MD5] },
  });

  const workerSrc = renderEdgetunnelWorker({
    userUuid: finalUuid,
    proxyIp: finalProxyIp,
    outboundProxy: finalOutbound,
    wsPath: finalWsPath,
    adminPassword: finalPwd,
    nodePrefix: finalPrefix,
  });
  const form = new FormData();
  form.append('manifest', JSON.stringify({ '/robots.txt': ROBOTS_MD5 }));
  form.append('branch', 'main');
  form.append('_worker.js', new Blob([workerSrc], { type: 'application/javascript' }), '_worker.js');

  const depRes = await cfRequest('POST', `/accounts/${acct}/pages/projects/${encodeURIComponent(projName)}/deployments`, token, {
    formData: form,
  });
  const deploymentId = (depRes.result && depRes.result.id) || '';
  const deploymentUrl = (depRes.result && depRes.result.url) || `https://${pagesSubdomain}`;

  // 6. Optional custom domain
  let domainBindInfo = null;
  let activeHost = pagesSubdomain;
  if (body.custom_domain && String(body.custom_domain).trim()) {
    try {
      domainBindInfo = await bindCustomDomain({
        token,
        accountId,
        projectName: projName,
        domain: String(body.custom_domain).trim(),
        kvId,
      });
      activeHost = domainBindInfo.hostname;
    } catch (err) {
      domainBindInfo = {
        ok: false,
        error: err.message || '域名绑定失败',
        hostname: String(body.custom_domain).trim(),
      };
    }
  }

  return {
    ok: true,
    account_id: accountId,
    project_name: projName,
    kv_namespace_id: kvId,
    deployment_id: deploymentId,
    deployment_url: deploymentUrl,
    pages_host: pagesSubdomain,
    active_host: activeHost,
    custom_domain_result: domainBindInfo,
    uuid: finalUuid,
    admin_password: finalPwd,
    ws_path: finalWsPath,
    proxy_ip: finalProxyIp,
    outbound_proxy: finalOutbound,
    subscription: buildSubscriptionBundle(activeHost, finalUuid, finalWsPath, finalPrefix),
  };
}

async function updateKvMeta(body) {
  const token = validateTokenFormat(body.token);
  const accountId = normalizeAccountId(body.account_id);
  const acct = encodeURIComponent(accountId);
  const projectName = normalizeProjectName(body.project_name);
  const { proj } = await requireManagedProject(token, acct, projectName);
  let kvId = projectKvId(proj);
  if (!kvId) throw new AppError('未找到该项目绑定的 Workers KV，无法热更新配置。', 400);
  kvId = normalizeKvId(kvId);

  const meta = (await kvGetJson(token, acct, kvId, 'meta')) || { project_name: projectName };
  meta.managed_by = MANAGED_META_BY;
  if ('proxy_ip' in body && body.proxy_ip !== null) meta.proxy_ip = String(body.proxy_ip).trim();
  if ('outbound_proxy' in body && body.outbound_proxy !== null) meta.outbound_proxy = String(body.outbound_proxy).trim();

  let endpoints = body.endpoints;
  if (typeof body.endpoints_text === 'string' && body.endpoints_text.trim()) {
    endpoints = parseEndpointsText(body.endpoints_text);
  }
  if (Array.isArray(endpoints) && endpoints.length) {
    meta.endpoints = endpoints
      .map((ep, idx) => ({
        host: String(ep.host || ep.server || '').trim(),
        port: Number(ep.port) || 443,
        label: String(ep.label || `优选-${String(idx + 1).padStart(2, '0')}`).trim(),
        region: String(ep.region || '实测优选').trim(),
      }))
      .filter((ep) => ep.host);
  }
  meta.updated_at = new Date().toISOString();
  await kvPutJson(token, acct, kvId, 'meta', meta);

  const activeHost = meta.custom_domain || `${projectName}.pages.dev`;
  const subBundle = meta.uuid
    ? buildSubscriptionBundle(
        activeHost,
        String(meta.uuid),
        String(meta.ws_path || '/'),
        String(meta.node_prefix || 'CF节点'),
        Array.isArray(meta.endpoints) ? meta.endpoints : null,
      )
    : null;

  return {
    ok: true,
    kv_namespace_id: kvId,
    proxy_ip: meta.proxy_ip || '',
    outbound_proxy: meta.outbound_proxy || '',
    endpoints_count: Array.isArray(meta.endpoints) ? meta.endpoints.length : 0,
    subscription: subBundle,
  };
}

async function recoverPagesProject(body) {
  const token = validateTokenFormat(body.token);
  const accountId = normalizeAccountId(body.account_id);
  const acct = encodeURIComponent(accountId);
  const projectName = normalizeProjectName(body.project_name);

  const { proj } = await requireManagedProject(token, acct, projectName);
  const pagesHost = proj.subdomain || `${projectName}.pages.dev`;
  const prodCfg = (proj.deployment_configs && proj.deployment_configs.production) || {};
  const envVars = prodCfg.env_vars || {};
  const kvBindings = prodCfg.kv_namespaces || {};
  const kvId = (kvBindings.KV || {}).namespace_id || null;

  const meta = (kvId ? await kvGetJson(token, acct, kvId, 'meta') : null) || {};
  const recoveredUuid = String(meta.uuid || (envVars.UUID && envVars.UUID.value) || '').trim();
  if (!recoveredUuid) {
    throw new AppError(`节点项目 ${projectName} 缺少 UUID 配置，无法恢复订阅。请重新部署该项目。`, 400);
  }
  const recoveredPwd = String(meta.admin_password || '').trim();
  const recoveredWsPath = normalizeWsPath(meta.ws_path || (envVars.WS_PATH && envVars.WS_PATH.value) || '/');
  const recoveredProxyIp = String(meta.proxy_ip || (envVars.PROXYIP && envVars.PROXYIP.value) || '').trim();
  const recoveredOutbound = String(meta.outbound_proxy || '').trim();
  const recoveredPrefix = String(meta.node_prefix || 'CF节点').trim() || 'CF节点';
  const recoveredEndpoints = Array.isArray(meta.endpoints) ? meta.endpoints : null;

  let activeHost = pagesHost;
  try {
    const domRes = await cfRequest('GET', `/accounts/${acct}/pages/projects/${projectName}/domains`, token);
    for (const d of Array.isArray(domRes.result) ? domRes.result : []) {
      if (d && d.name && d.status === 'active') {
        activeHost = String(d.name);
        break;
      }
    }
  } catch {
    if (meta.custom_domain) activeHost = String(meta.custom_domain);
  }

  return {
    ok: true,
    recovered: true,
    account_id: accountId,
    project_name: projectName,
    kv_namespace_id: kvId || '',
    pages_host: pagesHost,
    active_host: activeHost,
    uuid: recoveredUuid,
    admin_password: recoveredPwd,
    ws_path: recoveredWsPath,
    proxy_ip: recoveredProxyIp,
    outbound_proxy: recoveredOutbound,
    subscription: buildSubscriptionBundle(activeHost, recoveredUuid, recoveredWsPath, recoveredPrefix, recoveredEndpoints),
  };
}

async function checkDomainReadiness(body) {
  const host = normalizeHost(body.host);
  let cfDomainStatus = null;
  const isPagesDev = host.endsWith('.pages.dev');
  if (!isPagesDev) {
    if (!body.token || !body.account_id || !body.project_name) {
      throw new AppError('检测自定义域名需要提供部署时的 Token、账户和项目信息；也可以直接导入客户端后实测。', 400);
    }
    const token = validateTokenFormat(body.token);
    const accountId = normalizeAccountId(body.account_id);
    const projectName = normalizeProjectName(body.project_name);
    try {
      const dRes = await cfRequest(
        'GET',
        `/accounts/${encodeURIComponent(accountId)}/pages/projects/${projectName}/domains/${encodeURIComponent(host)}`,
        token,
      );
      cfDomainStatus = (dRes.result && dRes.result.status) || null;
    } catch (err) {
      const status = err && err.status === 404 ? 400 : (err && err.status) || 400;
      throw new AppError(`无法确认该域名属于项目 ${projectName}：${err.message || '查询失败'}`, status);
    }
  }

  let httpCode = 0;
  let latencyMs = null;
  let probeError = null;
  const start = Date.now();
  try {
    const r = await fetch(`https://${host}/health`, {
      headers: { 'User-Agent': 'dearlicy-edgetunnel/1.1' },
      redirect: 'manual',
    });
    httpCode = r.status;
    latencyMs = Date.now() - start;
  } catch (err) {
    probeError = err && err.name ? err.name : 'FetchError';
  }

  const ready = (httpCode >= 200 && httpCode < 400) || cfDomainStatus === 'active';
  return {
    ok: true,
    host,
    ready,
    cf_domain_status: cfDomainStatus,
    http_code: httpCode,
    latency_ms: latencyMs,
    error: probeError,
  };
}

function matchesRegion(cc, region) {
  const reg = String(region || 'ALL').toUpperCase();
  if (reg === 'ALL') return true;
  const code = String(cc || '').toUpperCase();
  if (reg === 'EU') return EU_COUNTRIES.has(code);
  return code === reg;
}

async function fetchCachedProxyIps(regionInput, env) {
  const reg = REGION_LABELS[String(regionInput || 'ALL').toUpperCase()]
    ? String(regionInput || 'ALL').toUpperCase()
    : 'ALL';
  const feedUrl = (env && env.PROXYIP_FEED_URL) || DEFAULT_PROXYIP_FEED_URL;

  let resp;
  try {
    resp = await fetch(feedUrl, {
      headers: { 'User-Agent': 'dearlicy-edgetunnel/1.1' },
      cf: { cacheTtl: 180, cacheEverything: true },
    });
  } catch {
    throw new AppError('无法拉取定时家宽快照，请稍后重试。', 502);
  }
  if (!resp.ok) {
    throw new AppError(`实时家宽快照暂不可用（HTTP ${resp.status}），请稍后重试。`, 502);
  }
  const feed = await resp.json();
  const allRows = Array.isArray(feed.results) ? feed.results : [];
  const filtered = allRows.filter((r) => matchesRegion(r.country_code, reg));
  const cfVerifiedCount = filtered.filter((r) => r.cf_proxy_ok === true).length;
  const residentialCount = filtered.filter(
    (r) => r.cf_proxy_ok === true && (r.grade === 'RESIDENTIAL_STRONG' || r.grade === 'RESIDENTIAL_CANDIDATE'),
  ).length;

  return {
    ok: true,
    mode: 'auto_cached',
    region: reg,
    region_label: REGION_LABELS[reg],
    updated_at: feed.updated_at || '',
    updated_at_cst: feed.updated_at_cst || '',
    elapsed_sec: 0.2,
    sources: feed.sources || [],
    harvested_total: feed.harvested_total || allRows.length,
    total: filtered.length,
    reachable: filtered.filter((r) => r.reachable).length,
    cf_verified_count: cfVerifiedCount,
    residential_count: residentialCount,
    results: filtered,
  };
}

function verifyAllowedOrigin(request, env) {
  const { origin, allowed } = resolveCors(request, env);
  if (!origin) throw new AppError('缺少 Origin 请求头，请求已拒绝。', 403);
  if (!allowed) throw new AppError('仅允许从本站页面发起接口调用。', 403);
}

async function readJsonBody(request) {
  const len = Number(request.headers.get('Content-Length') || '0');
  if (len > MAX_JSON_BODY) throw new AppError('请求体超过大小限制。', 413);
  const text = await request.text();
  if (text.length > MAX_JSON_BODY) throw new AppError('请求体超过大小限制。', 413);
  if (!text.trim()) return {};
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppError('请求体不是合法的 JSON 格式。', 400);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError('请求体必须为 JSON 对象。', 400);
  }
  return data;
}

async function handleApi(request, url, env) {
  const path = url.pathname;

  if (request.method === 'GET') {
    if (path === '/api/health') {
      return jsonResp(200, {
        ok: true,
        mode: 'worker',
        app: 'DearLicy EdgeTunnel',
        version: '1.1.0',
        default_endpoints: DEFAULT_ENDPOINTS.length,
        upstream_repo: 'https://github.com/0xkaka/cf-node-launcher',
        site: 'https://dearlicy.github.io',
      });
    }
    if (path === '/api/sub') {
      try {
        const host = normalizeHost(url.searchParams.get('host') || '');
        const userUuid = normalizeUuid(url.searchParams.get('uuid') || '');
        const wsPath = normalizeWsPath(url.searchParams.get('path') || '/');
        const target = (url.searchParams.get('target') || 'clash').toLowerCase();
        const prefix = (url.searchParams.get('name') || 'CF节点').slice(0, 32) || 'CF节点';
        if (target === 'clash') {
          return textResp(200, buildClashYaml(host, userUuid, wsPath, prefix), 'text/yaml; charset=utf-8', 'edgetunnel-clash.yaml');
        }
        if (target === 'singbox' || target === 'sing-box') {
          return textResp(200, buildSingboxJson(host, userUuid, wsPath, prefix), 'application/json; charset=utf-8', 'edgetunnel-singbox.json');
        }
        return textResp(200, buildBase64Sub(host, userUuid, wsPath, prefix), 'text/plain; charset=utf-8', 'edgetunnel-base64.txt');
      } catch (err) {
        return jsonResp(err.status || 400, { ok: false, error: err.message });
      }
    }
    return jsonResp(404, { ok: false, error: '未知接口路径' });
  }

  if (request.method !== 'POST') {
    return jsonResp(405, { ok: false, error: '仅支持 GET / POST 请求' });
  }

  try {
    verifyAllowedOrigin(request, env);
    const body = await readJsonBody(request);

    if (path === '/api/verify-token') {
      return jsonResp(200, await verifyTokenAndInspect(body.token));
    }
    if (path === '/api/list-projects') {
      const projects = await listAccountProjects(body.token, body.account_id);
      return jsonResp(200, { ok: true, projects });
    }
    if (path === '/api/inspect-project') {
      return jsonResp(200, await inspectPagesProject(body));
    }
    if (path === '/api/deploy') {
      return jsonResp(200, await deployEdgetunnelPages(body));
    }
    if (path === '/api/update-kv-config') {
      return jsonResp(200, await updateKvMeta(body));
    }
    if (path === '/api/recover-pages') {
      return jsonResp(200, await recoverPagesProject(body));
    }
    if (path === '/api/bind-domain') {
      const bindRes = await bindCustomDomain({
        token: body.token,
        accountId: String(body.account_id || '').trim(),
        projectName: String(body.project_name || '').trim(),
        domain: String(body.domain || '').trim(),
        kvId: body.kv_namespace_id || null,
      });
      if (body.uuid) {
        bindRes.subscription = buildSubscriptionBundle(
          bindRes.hostname,
          String(body.uuid),
          String(body.ws_path || '/'),
          String(body.node_prefix || 'CF节点'),
        );
      }
      return jsonResp(200, bindRes);
    }
    if (path === '/api/check-domain') {
      return jsonResp(200, await checkDomainReadiness(body));
    }
    if (path === '/api/quick-sub') {
      const customEps = body.endpoints_text ? parseEndpointsText(body.endpoints_text) : null;
      const sub = buildSubscriptionBundle(
        body.host,
        body.uuid,
        body.ws_path || '/',
        body.node_prefix || 'CF节点',
        customEps && customEps.length ? customEps : null,
      );
      return jsonResp(200, { ok: true, subscription: sub });
    }
    if (path === '/api/auto-hunt-proxyips') {
      return jsonResp(200, await fetchCachedProxyIps(body.region, env));
    }
    if (path === '/api/screen-proxyips') {
      return jsonResp(400, {
        ok: false,
        error: '在线版为防端口扫描/SSRF 滥用已关闭任意目标探测，请直接点「一键自动淘家宽」读取预验证快照；如需检测自定义候选列表，请在本地按文档自行筛选。',
      });
    }
    if (path === '/api/test-nodes') {
      return jsonResp(400, {
        ok: false,
        error: '节点测速由浏览器本地发起（HTTPS 探测），不经过本站部署 API；请使用页面内的「本机测速」按钮。',
      });
    }
    return jsonResp(404, { ok: false, error: '未知接口路径' });
  } catch (err) {
    if (err instanceof AppError) {
      return jsonResp(err.status, { ok: false, error: err.message, code: err.code });
    }
    return jsonResp(500, { ok: false, error: `边缘服务处理异常：${err && err.name ? err.name : 'Error'}` });
  }
}

export default {
  async fetch(request, env = {}) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      const { origin, allowed } = resolveCors(request, env);
      if (!allowed) {
        return new Response(null, { status: 403, headers: baseHeaders() });
      }
      return new Response(null, {
        status: 204,
        headers: baseHeaders({
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        }),
      });
    }

    if (!url.pathname.startsWith('/api/')) {
      if (env && env.ASSETS) {
        const asset = await env.ASSETS.fetch(request);
        const headers = new Headers(asset.headers);
        headers.set('X-Content-Type-Options', 'nosniff');
        headers.set('X-Frame-Options', 'DENY');
        headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
        return new Response(asset.body, {
          status: asset.status,
          statusText: asset.statusText,
          headers,
        });
      }
      return jsonResp(404, {
        ok: false,
        error: '这是 DearLicy 博客的 EdgeTunnel 部署 API；页面位于 https://dearlicy.github.io/lab/edgetunnel/',
      });
    }
    const response = await handleApi(request, url, env);
    return applyCors(response, request, env, url);
  },
};
