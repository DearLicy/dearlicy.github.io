import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (name) => fs.readFileSync(path.join(here, name), 'utf8');

const template = read('src/worker.template.js');
const edgetunnel = read('src/edgetunnel_worker.js');
const endpoints = JSON.parse(read('src/endpoints.json'));
const robots = Buffer.from('User-agent: *\nDisallow: /\n', 'utf8');
const robotsMd5 = crypto.createHash('md5').update(robots).digest('hex');
const robotsB64 = robots.toString('base64');

const output = template
  .replaceAll('__DEFAULT_ENDPOINTS_JSON__', () => JSON.stringify(endpoints))
  .replaceAll('__EDGETUNNEL_TEMPLATE_JSON__', () => JSON.stringify(edgetunnel))
  .replaceAll('__ROBOTS_MD5_JSON__', () => JSON.stringify(robotsMd5))
  .replaceAll('__ROBOTS_B64_JSON__', () => JSON.stringify(robotsB64));

if (/__(?:DEFAULT_ENDPOINTS|EDGETUNNEL_TEMPLATE|ROBOTS_MD5|ROBOTS_B64)_JSON__/.test(output)) {
  throw new Error('Unreplaced build placeholder remains in worker.js');
}

const target = path.join(here, 'worker.js');
fs.writeFileSync(target, output);
console.log(`Built ${path.relative(process.cwd(), target)} (${Buffer.byteLength(output)} bytes, ${endpoints.length} default endpoints)`);
