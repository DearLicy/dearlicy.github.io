import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

await import('./build.mjs');

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'pages-dist');

fs.mkdirSync(dist, { recursive: true });
fs.copyFileSync(path.join(here, 'worker.js'), path.join(dist, '_worker.js'));

fs.writeFileSync(
  path.join(dist, 'index.html'),
  `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>DearLicy EdgeTunnel API</title>
<style>
  :root{color-scheme:light dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f7f9;color:#363636;font:16px/1.7 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  main{max-width:34rem;padding:2rem;text-align:center}
  p{color:#666}
  a{color:inherit}
</style>
</head>
<body>
<main>
  <h1>DearLicy EdgeTunnel API</h1>
  <p>这是博客工具页使用的无状态边缘 API，不提供独立界面。</p>
  <p><a href="https://dearlicy.github.io/lab/edgetunnel/">打开博客中的工具页 →</a></p>
</main>
</body>
</html>
`,
  'utf8',
);

fs.writeFileSync(path.join(dist, 'robots.txt'), 'User-agent: *\nDisallow: /\n', 'utf8');

console.log(`Built Pages bundle in ${path.relative(process.cwd(), dist)} (${['_worker.js', 'index.html', 'robots.txt'].join(', ')})`);
