import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const ORIGIN = 'https://dearlicy.github.io';
const TOKEN = 'cf_test_token_1234567890abcdef';
const ACCOUNT_ID = 'a'.repeat(32);
const KV_ID = 'k'.repeat(32);
const ZONE_ID = 'z'.repeat(32);
const UUID = '123e4567-e89b-12d3-a456-426614174000';
const ENV = {
  ALLOWED_ORIGINS: ORIGIN,
  PROXYIP_FEED_URL: 'https://feed.example/proxyips.json',
};

const cfOk = (result) => ({
  success: true,
  errors: [],
  messages: [],
  result,
});

const json = (payload, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

function makeHarness() {
  const calls = [];
  const kv = new Map();
  const state = {
    project: null,
    domainStatus: 'pending',
    healthStatus: 200,
    feed: {
      updated_at: '2026-12-20T16:10:17Z',
      updated_at_cst: '2026-12-21 00:10 CST',
      sources: ['fixture'],
      harvested_total: 5,
      results: [
        { raw: '1.1.1.1:443', host: '1.1.1.1', port: 443, country_code: 'HK', reachable: true, cf_proxy_ok: true, grade: 'RESIDENTIAL_STRONG', grade_label: '真反代·高置信家宽' },
        { raw: '2.2.2.2:443', host: '2.2.2.2', port: 443, country_code: 'US', reachable: true, cf_proxy_ok: true, grade: 'RESIDENTIAL_CANDIDATE', grade_label: '真反代·家宽候选' },
        { raw: '3.3.3.3:443', host: '3.3.3.3', port: 443, country_code: 'DE', reachable: true, cf_proxy_ok: true, grade: 'DATACENTER', grade_label: '真反代·机房 IP' },
        { raw: '4.4.4.4:443', host: '4.4.4.4', port: 443, country_code: 'JP', reachable: false, cf_proxy_ok: false, grade: 'UNREACHABLE', grade_label: '不可达' },
      ],
    },
  };

  const projectPayload = () => ({
    name: (state.project && state.project.name) || 'cfnode-test',
    subdomain: `${(state.project && state.project.name) || 'cfnode-test'}.pages.dev`,
    domains: [],
    deployment_configs: {
      production: {
        env_vars: {
          UUID: { value: UUID },
          WS_PATH: { value: '/' },
          PROXYIP: { value: '' },
        },
        kv_namespaces: { KV: { namespace_id: KV_ID } },
      },
    },
  });

  async function mockFetch(input, init = {}) {
    const url = typeof input === 'string' ? input : input.url;
    const method = String(init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    const headers = new Headers(init.headers || (typeof input === 'object' ? input.headers : undefined));
    const body = init.body;
    const parsed = new URL(url);
    const record = { url, method, headers, body };
    calls.push(record);

    if (url === ENV.PROXYIP_FEED_URL) return json(state.feed);

    if (parsed.hostname === 'cfnode-test.pages.dev' && parsed.pathname === '/health') {
      return new Response('ok', { status: state.healthStatus });
    }
    if (parsed.hostname === 'custom.example.com' && parsed.pathname === '/health') {
      return new Response('ok', { status: state.healthStatus });
    }
    if (parsed.hostname !== 'api.cloudflare.com') {
      throw new Error(`Unexpected external fetch: ${url}`);
    }

    const path = parsed.pathname.replace('/client/v4', '');
    if (path.startsWith('/pages/assets/')) {
      assert.equal(headers.get('Authorization'), 'Bearer upload-jwt', 'Pages asset uploads use the short-lived upload token');
    } else {
      assert.equal(headers.get('Authorization'), `Bearer ${TOKEN}`, 'only the user token is forwarded to Cloudflare');
    }

    if (method === 'GET' && path === '/user/tokens/verify') {
      return json(cfOk({ id: 'token-id', status: 'active' }));
    }
    if (method === 'GET' && path === '/accounts') {
      return json(cfOk([{ id: ACCOUNT_ID, name: 'Fixture Account' }]));
    }
    if (method === 'GET' && path === '/zones') {
      return json(cfOk([{ id: ZONE_ID, name: 'example.com', status: 'active' }]));
    }
    if (method === 'GET' && path === `/accounts/${ACCOUNT_ID}/pages/projects`) {
      return json(cfOk(state.project ? [projectPayload()] : []));
    }
    const currentProject = (state.project && state.project.name) || 'cfnode-test';
    const projectBase = `/accounts/${ACCOUNT_ID}/pages/projects/${currentProject}`;
    if (method === 'GET' && path === projectBase) {
      if (!state.project) return json({ success: false, errors: [{ code: 8000009, message: 'Project not found' }], result: null }, 404);
      return json(cfOk(projectPayload()));
    }
    if (method === 'POST' && path === `/accounts/${ACCOUNT_ID}/pages/projects`) {
      const payload = JSON.parse(body);
      state.project = { name: payload.name, subdomain: `${payload.name}.pages.dev`, deployment_configs: payload.deployment_configs };
      return json(cfOk({ name: payload.name, subdomain: `${payload.name}.pages.dev` }));
    }
    if (method === 'PATCH' && path === projectBase) {
      const payload = JSON.parse(body);
      state.project = { ...(state.project || projectPayload()), deployment_configs: payload.deployment_configs };
      return json(cfOk({ name: currentProject, subdomain: `${currentProject}.pages.dev` }));
    }
    if (method === 'GET' && path === `${projectBase}/upload-token`) {
      return json(cfOk({ jwt: 'upload-jwt' }));
    }
    if (method === 'POST' && path === '/pages/assets/upload') {
      return json(cfOk({}));
    }
    if (method === 'POST' && path === '/pages/assets/upsert-hashes') {
      return json(cfOk({}));
    }
    if (method === 'POST' && path === `${projectBase}/deployments`) {
      return json(cfOk({ id: 'dep-1', url: `https://${currentProject}.pages.dev` }));
    }
    if (method === 'POST' && path === `/accounts/${ACCOUNT_ID}/storage/kv/namespaces`) {
      return json(cfOk({ id: KV_ID, title: JSON.parse(body).title }));
    }
    if (path === `/accounts/${ACCOUNT_ID}/storage/kv/namespaces/${KV_ID}/values/meta`) {
      if (method === 'PUT') {
        kv.set('meta', String(body));
        return json(cfOk({}));
      }
      if (method === 'GET') {
        if (!kv.has('meta')) return json({ success: false, errors: [{ code: 1000, message: 'not found' }], result: null }, 404);
        return new Response(kv.get('meta'), { status: 200, headers: { 'content-type': 'text/plain' } });
      }
    }
    if (method === 'GET' && path === `${projectBase}/domains`) {
      return json(cfOk(state.domainStatus === 'active' ? [{ name: 'custom.example.com', status: 'active' }] : []));
    }
    if (method === 'POST' && path === `${projectBase}/domains`) {
      const payload = JSON.parse(body);
      return json(cfOk({ name: payload.name, status: 'pending' }));
    }
    if (method === 'GET' && path.startsWith(`${projectBase}/domains/`)) {
      const host = decodeURIComponent(path.split('/').pop());
      if (host !== 'custom.example.com') {
        return json({ success: false, errors: [{ code: 8000014, message: 'Domain not found on project' }], result: null }, 404);
      }
      return json(cfOk({ name: 'custom.example.com', status: state.domainStatus }));
    }
    if (method === 'GET' && path === `/zones/${ZONE_ID}/dns_records`) {
      return json(cfOk([]));
    }
    if (method === 'POST' && path === `/zones/${ZONE_ID}/dns_records`) {
      return json(cfOk({ id: 'rec-1', ...JSON.parse(body) }));
    }
    if (method === 'PUT' && path.startsWith(`/zones/${ZONE_ID}/dns_records/`)) {
      return json(cfOk({ id: 'rec-1', ...JSON.parse(body) }));
    }
    throw new Error(`Unhandled mock request: ${method} ${url}`);
  }

  return { calls, kv, state, fetch: mockFetch };
}

function request(path, { method = 'POST', body, origin = ORIGIN, headers = {} } = {}) {
  const init = { method, headers: new Headers(headers) };
  if (origin) init.headers.set('Origin', origin);
  if (body !== undefined) {
    init.headers.set('Content-Type', 'application/json');
    init.body = JSON.stringify(body);
  }
  return new Request(`https://launcher.example${path}`, init);
}

async function call(harness, path, options) {
  globalThis.fetch = harness.fetch;
  const response = await worker.fetch(request(path, options), ENV);
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { response, text, data };
}

test('CORS preflight allows only configured origins', async () => {
  const harness = makeHarness();
  globalThis.fetch = harness.fetch;
  const ok = await worker.fetch(
    new Request('https://launcher.example/api/deploy', {
      method: 'OPTIONS',
      headers: { Origin: ORIGIN, 'Access-Control-Request-Method': 'POST' },
    }),
    ENV,
  );
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  assert.match(ok.headers.get('Access-Control-Allow-Methods') || '', /POST/);

  const blocked = await worker.fetch(
    new Request('https://launcher.example/api/deploy', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    }),
    ENV,
  );
  assert.equal(blocked.status, 403);
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'), null);
});

test('GET health and subscription routes are public and stateless', async () => {
  const harness = makeHarness();
  const health = await call(harness, '/api/health', { method: 'GET', origin: null });
  assert.equal(health.response.status, 200);
  assert.equal(health.data.mode, 'worker');
  assert.equal(health.data.default_endpoints, 30);
  assert.equal(health.response.headers.get('Access-Control-Allow-Origin'), '*');

  const clash = await call(harness, `/api/sub?host=cfnode-test.pages.dev&uuid=${UUID}&target=clash`, { method: 'GET', origin: null });
  assert.equal(clash.response.status, 200);
  assert.match(clash.response.headers.get('Content-Type') || '', /yaml/);
  assert.equal((clash.text.match(/type: vless/g) || []).length, 31, '30 default endpoints plus the direct host');
  assert.match(clash.text, /servername: cfnode-test\.pages\.dev/);

  const singbox = await call(harness, `/api/sub?host=cfnode-test.pages.dev&uuid=${UUID}&target=singbox`, { method: 'GET', origin: null });
  const parsed = JSON.parse(singbox.text);
  assert.equal(parsed.outbounds.filter((item) => item.type === 'vless').length, 31);

  const base64 = await call(harness, `/api/sub?host=cfnode-test.pages.dev&uuid=${UUID}&target=base64`, { method: 'GET', origin: null });
  const decoded = Buffer.from(base64.text.trim(), 'base64').toString('utf8');
  assert.equal((decoded.match(/vless:\/\//g) || []).length, 31);

  const bad = await call(harness, `/api/sub?host=localhost&uuid=${UUID}`, { method: 'GET', origin: null });
  assert.equal(bad.response.status, 400);
  assert.equal(harness.calls.length, 0, 'subscription generation makes no outbound request');
});

test('POST endpoints reject missing or foreign origins', async () => {
  const harness = makeHarness();
  for (const origin of [null, 'https://evil.example']) {
    const result = await call(harness, '/api/verify-token', { body: { token: TOKEN }, origin });
    assert.equal(result.response.status, 403);
    assert.equal(result.data.ok, false);
  }
  assert.equal(harness.calls.length, 0);
});

test('verify-token forwards the token only to Cloudflare and never echoes it', async () => {
  const harness = makeHarness();
  const logs = [];
  const original = { log: console.log, warn: console.warn, error: console.error };
  console.log = console.warn = console.error = (...args) => logs.push(args.join(' '));
  try {
    const result = await call(harness, '/api/verify-token', { body: { token: TOKEN } });
    assert.equal(result.response.status, 200);
    assert.equal(result.data.ok, true);
    assert.equal(result.data.default_account_id, ACCOUNT_ID);
    assert.equal(result.data.has_dns_permission, true);
    assert.equal(result.data.zones[0].name, 'example.com');
    assert(!result.text.includes(TOKEN), 'response must not contain the token');
    assert.equal(logs.join('\n').includes(TOKEN), false, 'worker must not log the token');
    assert(harness.calls.every((c) => c.url.startsWith('https://api.cloudflare.com/') || c.url.startsWith('https://feed.example/') || c.url.startsWith('https://cfnode-test.pages.dev/') || c.url.startsWith('https://custom.example.com/')));
    assert(harness.calls.every((c) => !c.url.includes(TOKEN)), 'token must never be placed in a URL');
  } finally {
    Object.assign(console, original);
  }
});

test('deploy creates KV, Pages project, uploads EdgeTunnel worker and returns subscriptions', async () => {
  const harness = makeHarness();
  const result = await call(harness, '/api/deploy', {
    body: {
      token: TOKEN,
      account_id: ACCOUNT_ID,
      project_name: 'cfnode-test',
      admin_password: 'TestPass1234',
      uuid: UUID,
      proxy_ip: '1.2.3.4:443',
      outbound_proxy: '',
      ws_path: '/ws',
      node_prefix: '我的节点',
      custom_domain: 'example.com',
    },
  });
  assert.equal(result.response.status, 200, result.text);
  assert.equal(result.data.ok, true);
  assert.equal(result.data.project_name, 'cfnode-test');
  assert.equal(result.data.kv_namespace_id, KV_ID);
  assert.equal(result.data.active_host, 'node.example.com');
  assert.equal(result.data.subscription.nodes.length, 31);
  assert.equal(result.data.subscription.host, 'node.example.com');
  assert.equal(result.data.subscription.ws_path, '/ws');
  assert.match(result.data.subscription.universal_url, /^https:\/\/node\.example\.com\/sub\?token=/);
  assert.equal(result.data.subscription.deep_links.clash.startsWith('clash://install-config?url='), true);
  assert(!result.text.includes(TOKEN), 'deploy response must not contain the token');

  const meta = JSON.parse(harness.kv.get('meta'));
  assert.equal(meta.uuid, UUID);
  assert.equal(meta.admin_password, 'TestPass1234');
  assert.equal(meta.proxy_ip, '1.2.3.4:443');
  assert.equal(meta.endpoints.length, 30);
  assert(!harness.kv.get('meta').includes(TOKEN), 'KV meta must not contain the token');

  const upload = harness.calls.find((c) => c.url.endsWith('/deployments') && c.method === 'POST');
  assert(upload && upload.body instanceof FormData);
  const workerFile = upload.body.get('_worker.js');
  assert(workerFile instanceof Blob);
  const workerSource = await workerFile.text();
  assert.match(workerSource, /123e4567-e89b-12d3-a456-426614174000/);
  assert.match(workerSource, /TestPass1234/);
  assert.match(workerSource, /1\.2\.3\.4:443/);
  assert(!workerSource.includes(TOKEN));
});

test('deploy accepts an auto-generated project and rejects malformed input', async () => {
  const harness = makeHarness();
  const generated = await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID } });
  assert.equal(generated.response.status, 200, generated.text);
  assert.match(generated.data.project_name, /^cfnode-[0-9a-f]{8}$/);
  assert.equal(generated.data.admin_password.length, 12);
  assert.equal(generated.data.subscription.nodes.length, 31);

  const badAccount = await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: 'bad id' } });
  assert.equal(badAccount.response.status, 400);
  const badProject = await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID, project_name: 'Bad Project!' } });
  assert.equal(badProject.response.status, 400);
  const badUuid = await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID, uuid: 'not-a-uuid' } });
  assert.equal(badUuid.response.status, 400);
});

test('recover-pages rebuilds a subscription from project env and KV meta', async () => {
  const harness = makeHarness();
  harness.state.project = { name: 'cfnode-test' };
  await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test', uuid: UUID, admin_password: 'RecoverMe123' } });
  const recovered = await call(harness, '/api/recover-pages', { body: { token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test' } });
  assert.equal(recovered.response.status, 200, recovered.text);
  assert.equal(recovered.data.recovered, true);
  assert.equal(recovered.data.uuid, UUID);
  assert.equal(recovered.data.admin_password, 'RecoverMe123');
  assert.equal(recovered.data.subscription.host, 'cfnode-test.pages.dev');
  assert.equal(recovered.data.subscription.nodes.length, 31);
});

test('update-kv-config hot-updates outbound, endpoints and returns a refreshed subscription', async () => {
  const harness = makeHarness();
  await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test', uuid: UUID } });
  const updated = await call(harness, '/api/update-kv-config', {
    body: {
      token: TOKEN,
      account_id: ACCOUNT_ID,
      project_name: 'cfnode-test',
      kv_namespace_id: KV_ID,
      proxy_ip: '9.9.9.9:443',
      outbound_proxy: 'socks5://user:pass@proxy.example:1080',
      endpoints_text: '104.16.1.1:443#HK-A\n104.16.2.2:8443#US-B',
    },
  });
  assert.equal(updated.response.status, 200, updated.text);
  assert.equal(updated.data.proxy_ip, '9.9.9.9:443');
  assert.equal(updated.data.outbound_proxy, 'socks5://user:pass@proxy.example:1080');
  assert.equal(updated.data.endpoints_count, 2);
  assert.equal(updated.data.subscription.nodes.length, 3, 'direct host + 2 custom endpoints');
  const meta = JSON.parse(harness.kv.get('meta'));
  assert.equal(meta.proxy_ip, '9.9.9.9:443');
  assert.equal(meta.endpoints[0].label, 'HK-A');
  assert.equal(meta.endpoints[1].port, 8443);
  assert(!harness.kv.get('meta').includes(TOKEN));
});

test('bind-domain creates a CNAME, attaches the Pages domain and switches subscription host', async () => {
  const harness = makeHarness();
  await call(harness, '/api/deploy', { body: { token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test', uuid: UUID } });
  const bound = await call(harness, '/api/bind-domain', {
    body: {
      token: TOKEN,
      account_id: ACCOUNT_ID,
      project_name: 'cfnode-test',
      domain: 'example.com',
      uuid: UUID,
      ws_path: '/',
    },
  });
  assert.equal(bound.response.status, 200, bound.text);
  assert.equal(bound.data.hostname, 'node.example.com');
  assert.equal(bound.data.pages_target, 'cfnode-test.pages.dev');
  assert.equal(bound.data.subscription.host, 'node.example.com');
  const cname = harness.calls.find((c) => c.method === 'POST' && c.url.endsWith(`/zones/${ZONE_ID}/dns_records`));
  assert(cname);
  const payload = JSON.parse(cname.body);
  assert.deepEqual(payload, { type: 'CNAME', name: 'node.example.com', content: 'cfnode-test.pages.dev', ttl: 1, proxied: true });
  const meta = JSON.parse(harness.kv.get('meta'));
  assert.equal(meta.custom_domain, 'node.example.com');
});

test('check-domain only probes pages.dev or a domain verified against the project', async () => {
  const harness = makeHarness();
  const pages = await call(harness, '/api/check-domain', { body: { host: 'cfnode-test.pages.dev' } });
  assert.equal(pages.response.status, 200, pages.text);
  assert.equal(pages.data.ready, true);
  assert.equal(pages.data.http_code, 200);
  assert.equal(harness.calls.length, 1);
  assert.equal(harness.calls[0].url, 'https://cfnode-test.pages.dev/health');

  const noToken = await call(harness, '/api/check-domain', { body: { host: 'custom.example.com' } });
  assert.equal(noToken.response.status, 400);

  const verified = await call(harness, '/api/check-domain', {
    body: { host: 'custom.example.com', token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test' },
  });
  assert.equal(verified.response.status, 200, verified.text);
  assert.equal(verified.data.cf_domain_status, 'pending');
  assert.equal(verified.data.ready, true, 'HTTP 200 from /health is enough even before CF domain status flips');

  const arbitrary = await call(harness, '/api/check-domain', {
    body: { host: 'evil.example.net', token: TOKEN, account_id: ACCOUNT_ID, project_name: 'cfnode-test' },
  });
  assert.equal(arbitrary.response.status, 400, 'unverified custom domains are never probed');
  const local = await call(harness, '/api/check-domain', { body: { host: 'localhost' } });
  assert.equal(local.response.status, 400);
});

test('auto-hunt filters the cached feed by region and reports counts', async () => {
  const harness = makeHarness();
  const all = await call(harness, '/api/auto-hunt-proxyips', { body: { region: 'ALL' } });
  assert.equal(all.response.status, 200, all.text);
  assert.equal(all.data.mode, 'auto_cached');
  assert.equal(all.data.total, 4);
  assert.equal(all.data.cf_verified_count, 3);
  assert.equal(all.data.residential_count, 2);
  const hk = await call(harness, '/api/auto-hunt-proxyips', { body: { region: 'HK' } });
  assert.equal(hk.data.total, 1);
  assert.equal(hk.data.results[0].raw, '1.1.1.1:443');
  const eu = await call(harness, '/api/auto-hunt-proxyips', { body: { region: 'EU' } });
  assert.equal(eu.data.total, 1);
  assert.equal(eu.data.results[0].country_code, 'DE');
  assert.equal(harness.calls[0].url, ENV.PROXYIP_FEED_URL);
});

test('quick-sub works without a token and accepts custom endpoints', async () => {
  const harness = makeHarness();
  const quick = await call(harness, '/api/quick-sub', {
    body: {
      host: 'cfnode-demo.pages.dev',
      uuid: UUID,
      ws_path: '/',
      node_prefix: '离线节点',
      endpoints_text: '104.16.1.1:443#HK',
    },
  });
  assert.equal(quick.response.status, 200, quick.text);
  assert.equal(quick.data.subscription.nodes.length, 2);
  assert.equal(quick.data.subscription.nodes[1].label, 'HK');
  assert.equal(harness.calls.length, 0, 'quick-sub is computed in memory');
  const invalid = await call(harness, '/api/quick-sub', { body: { host: 'bad host', uuid: UUID } });
  assert.equal(invalid.response.status, 400);
});

test('manual probing endpoints remain disabled with honest guidance', async () => {
  const harness = makeHarness();
  const screen = await call(harness, '/api/screen-proxyips', { body: { candidates_text: '1.1.1.1:443' } });
  assert.equal(screen.response.status, 400);
  assert.match(screen.data.error, /在线版/);
  const testNodes = await call(harness, '/api/test-nodes', { body: { host: 'cfnode-test.pages.dev', nodes: [] } });
  assert.equal(testNodes.response.status, 400);
  assert.match(testNodes.data.error, /浏览器本地/);
  assert.equal(harness.calls.length, 0);
});

test('list-projects validates account id and uses the authenticated API', async () => {
  const harness = makeHarness();
  harness.state.project = { name: 'cfnode-test' };
  const listed = await call(harness, '/api/list-projects', { body: { token: TOKEN, account_id: ACCOUNT_ID } });
  assert.equal(listed.response.status, 200, listed.text);
  assert.equal(listed.data.projects[0].name, 'cfnode-test');
  assert.equal(listed.data.projects[0].is_managed, true);
  const bad = await call(harness, '/api/list-projects', { body: { token: TOKEN, account_id: '../../etc' } });
  assert.equal(bad.response.status, 400);
});

test('Pages mode serves static assets while API routes stay stateless', async () => {
  const requested = [];
  const env = {
    ALLOWED_ORIGINS: ORIGIN,
    ASSETS: {
      async fetch(request) {
        requested.push(request.url);
        return new Response('<h1>DearLicy Edge API</h1>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      },
    },
  };
  const asset = await worker.fetch(new Request('https://dearlicy-edge-kit.pages.dev/'), env);
  assert.equal(asset.status, 200);
  assert.equal(await asset.text(), '<h1>DearLicy Edge API</h1>');
  assert.equal(asset.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(asset.headers.get('x-frame-options'), 'DENY');
  assert.deepEqual(requested, ['https://dearlicy-edge-kit.pages.dev/']);

  const health = await worker.fetch(
    new Request('https://dearlicy-edge-kit.pages.dev/api/health', { headers: { Origin: ORIGIN } }),
    env,
  );
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('access-control-allow-origin'), ORIGIN);
  assert.equal(requested.length, 1, 'API routes never hit the static asset binding');
});
