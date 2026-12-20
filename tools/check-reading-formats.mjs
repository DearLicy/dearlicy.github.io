import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { load } from 'cheerio';
import { XMLValidator } from 'fast-xml-parser';
import { buildReadingFormats, bodyMarkdown } from './reading-formats.mjs';

const publicDir = 'public';
const config = JSON.parse(fs.readFileSync('_config.yml', 'utf8'));
const base = new URL(config.url);
const siteTitle = String(config.title || '').trim();
const siteFullTitle = config.subtitle ? `${siteTitle} - ${config.subtitle}` : siteTitle;
const siteAuthor = String(config.author || siteTitle).trim();
const today = new Intl.DateTimeFormat('en-CA', {
  timeZone: config.timezone || 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());
const read = (rel) => fs.readFileSync(path.join(publicDir, rel), 'utf8');
const clean = (value) => String(value || '').replace(/\s+/g, ' ').trim();
const listFiles = (root) => fs.readdirSync(root, { recursive: true }).map(String).map((file) => file.split(path.sep).join('/'));
const hrefPath = (href) => decodeURIComponent(new URL(href, base).pathname).replace(/^\//, '');
const demoteHeadings = (markdown) => markdown.replace(/^(#{1,5}) /gm, '#$1 ');
const isNoIndex = ($) => $('meta[name="robots"]').toArray().some((node) => /\b(noindex|none)\b/i.test($(node).attr('content') || ''));

const $home = load(read('index.html'));
for (const [type, file, tag] of [
  ['application/atom+xml', 'atom.xml', 'feed'],
  ['application/rss+xml', 'rss.xml', 'rss'],
]) {
  const matched = $home('link[rel~="alternate"]').toArray().filter((node) =>
    $home(node).attr('type') === type && hrefPath($home(node).attr('href')) === file,
  );
  assert.equal(matched.length, 1, `homepage should advertise ${file} exactly once`);
  const xml = read(file);
  assert.equal(XMLValidator.validate(xml), true, `${file} valid XML`);
  const doc = load(xml, { xmlMode: true });
  assert.equal(doc(tag).length, 1, `${file} format`);
  for (const entry of (tag === 'rss' ? doc('channel > item > link') : doc('entry > link[rel="alternate"]')).toArray()) {
    const url = tag === 'rss' ? doc(entry).text() : doc(entry).attr('href');
    assert.equal(new URL(url).origin, base.origin);
    assert.ok(fs.existsSync(path.join(publicDir, hrefPath(url), 'index.md')), 'subscribed entry can open a Markdown article');
  }
}
assert.equal(read('feed.xml'), read('rss.xml'), 'alias returns the same RSS document');

const files = listFiles(publicDir);
const posts = [];
const hiddenPosts = [];
for (const file of files.filter((entry) => /^posts\/.+\/index\.html$/.test(entry))) {
  const $ = load(read(file));
  const title = clean($('#post-info .post-title').text());
  if (!title || !$('#article-container').length) continue;
  const url = new URL('/' + file.replace(/index\.html$/, ''), base);
  const md = new URL('index.md', url);
  const record = { file, title, url, md, $ };
  if (isNoIndex($)) {
    hiddenPosts.push(record);
    continue;
  }
  const categories = new Map();
  $('a.post-meta-categories[href^="/categories/"], #post-meta a[href^="/categories/"]').each((_, el) => {
    const name = clean($(el).text());
    const href = $(el).attr('href');
    if (name && href) categories.set(name + '|' + new URL(href, base).href, { name, url: new URL(href, base).href });
  });
  const tags = new Map();
  $('.article-meta.tags a[href^="/tags/"]').each((_, el) => {
    const name = clean($(el).text());
    const href = $(el).attr('href');
    if (name && href) tags.set(name + '|' + new URL(href, base).href, { name, url: new URL(href, base).href });
  });
  posts.push({
    ...record,
    desc: clean($('meta[name="description"]').first().attr('content') || ''),
    categories: [...categories.values()],
    tags: [...tags.values()],
  });
}
assert.ok(posts.length > 0, 'the built site should publish at least one public article');
assert.equal(posts.length, posts.filter((post) => fs.existsSync(path.join(publicDir, post.file.replace(/index\.html$/, 'index.md')))).length, 'every public article has a Markdown copy');

const taxonomyCounts = (key) => {
  const result = new Map();
  for (const post of posts) {
    for (const item of post[key]) {
      const current = result.get(item.name + '|' + item.url) || { name: item.name, url: item.url, count: 0 };
      current.count += 1;
      result.set(item.name + '|' + item.url, current);
    }
  }
  return [...result.values()];
};
const categories = taxonomyCounts('categories');
const tags = taxonomyCounts('tags');

for (const post of posts) {
  const mdRel = post.file.replace(/index\.html$/, 'index.md');
  const markdown = read(mdRel);
  assert.ok(markdown.startsWith(`# ${post.title}\n\n原文：<${post.url.href}>\n\n`), `Markdown title and source for ${mdRel}`);
  assert.ok(!markdown.includes('data:image/'), `Markdown copy ${mdRel} does not embed lazy-load placeholders`);
  const doc = load(read(post.file));
  assert.equal(new URL(doc('head link[type="text/markdown"]').attr('href'), base).href, post.md.href, `HTML links to Markdown copy for ${post.file}`);
}
for (const post of hiddenPosts) {
  assert.ok(!fs.existsSync(path.join(publicDir, post.file.replace(/index\.html$/, 'index.md'))), 'noindex article has no Markdown copy');
}

const index = read('llms.txt');
assert.ok(index.startsWith(`# ${siteFullTitle}\n\n> ${config.description}`), 'llms.txt starts with the full site title and description');
for (const fragment of [
  `- 站点：${base.href}`,
  `- 作者：${siteAuthor}（${siteTitle}）`,
  `- 语言：${config.language || 'zh-CN'}`,
  `- 索引自动生成：${today}`,
  '## 快速入口',
  '## 公开文章',
  '## 项目',
  '## 工具',
  '## 站点页面',
  '## 分类与标签',
  '### 分类',
  '### 标签',
  '## 订阅与索引',
  '## 阅读与引用说明',
  '引用文章请保留标题、作者、原文链接与日期',
  '不收集 Token',
  '不包含草稿、noindex 页面、私有配置或 Token',
]) {
  assert.ok(index.includes(fragment), `llms.txt contains ${fragment}`);
}
for (const route of ['/', '/projects/', '/lab/edgetunnel/', '/lab/grokbot/', '/archives/', '/comments/', '/about/', '/privacy/']) {
  assert.ok(index.includes(`(${new URL(route, base).href})`), `llms.txt quick link ${route}`);
}
for (const route of ['/projects/dramora/', '/projects/jmora/', '/link/', '/fcircle/', '/essay/', '/categories/', '/tags/']) {
  assert.ok(index.includes(`(${new URL(route, base).href})`), `llms.txt public page link ${route}`);
}
for (const post of posts) {
  assert.ok(index.includes(`[${post.title}](${post.md.href})`), `llms.txt links Markdown for ${post.title}`);
  assert.ok(index.includes(`[网页版](${post.url.href})`), `llms.txt links web version for ${post.title}`);
  if (post.desc) assert.ok(index.includes(post.desc), `llms.txt keeps description for ${post.title}`);
}
for (const post of hiddenPosts) {
  assert.ok(!index.includes(post.title), `llms.txt excludes noindex article ${post.title}`);
  assert.ok(!index.includes(post.url.href), `llms.txt excludes noindex URL ${post.url.href}`);
}
for (const [label, items] of [['分类', categories], ['标签', tags]]) {
  const section = index.split(`## 分类与标签`)[1].split('## 订阅与索引')[0];
  for (const item of items) {
    assert.ok(section.includes(`[${item.name}](${item.url})（${item.count} 篇）`), `llms.txt ${label} count for ${item.name}`);
  }
}
for (const rel of ['llms.txt', 'llms-full.txt', 'atom.xml', 'rss.xml', 'sitemap.xml', 'search.xml']) {
  assert.ok(index.includes(`(${new URL('/' + rel, base).href})`), `llms.txt subscription/index link to ${rel}`);
}
assert.ok(!index.includes('/_drafts/'), 'llms.txt excludes drafts');
assert.ok(!/undefined|\[object Object\]/.test(index), 'llms.txt has no broken serialization values');
for (const stale of ['Hello there!', '最新文章订阅']) assert.ok(!index.includes(stale), `llms.txt excludes stale placeholder ${stale}`);

const full = read('llms-full.txt');
assert.ok(full.startsWith(`# ${siteFullTitle} — 完整阅读版\n\n> ${config.description}`), 'llms-full.txt starts with the full site title and description');
for (const fragment of [
  `- 站点：${base.href}`,
  `- 作者：${siteAuthor}`,
  `- 生成日期：${today}`,
  '## 内容目录',
  '本文件是 llms.txt 的展开版本',
]) {
  assert.ok(full.includes(fragment), `llms-full.txt contains ${fragment}`);
}
assert.ok(!/undefined|\[object Object\]/.test(full), 'llms-full.txt has no broken serialization values');
for (const stale of ['Hello there!', '最新文章订阅']) assert.ok(!full.includes(stale), `llms-full.txt excludes stale placeholder ${stale}`);
const toc = full.split('## 内容目录\n')[1].split('\n---\n')[0];
const fullLines = full.split('\n');
const headingCount = (title) => fullLines.filter((line) => line === `## ${title}`).length;
for (const post of posts) {
  assert.ok(full.includes(`## ${post.title}\n\n原文：<${post.url.href}>`), `llms-full.txt contains ${post.title}`);
  assert.ok(toc.includes(`- [${post.title}](${post.url.href})`), `llms-full.txt table of contents contains ${post.title}`);
  const markdown = read(post.file.replace(/index\.html$/, 'index.md'));
  const body = markdown.replace(/^# [^\n]+\n\n原文：<[^\n]+>\n\n/, '').trim();
  assert.ok(full.includes(demoteHeadings(body)), `llms-full.txt contains the complete body of ${post.title}`);
}
for (const post of hiddenPosts) {
  assert.ok(!full.includes(post.title), `llms-full.txt excludes noindex article ${post.title}`);
  assert.ok(!full.includes(post.url.href), `llms-full.txt excludes noindex URL ${post.url.href}`);
}
const fullDocs = [
  {
    title: '果幕 · Dramora',
    url: new URL('/projects/dramora/', base).href,
    snippets: ['用起来有什么不同', '实现逻辑', '技术栈', '项目入口'],
  },
  {
    title: 'JMora',
    url: new URL('/projects/jmora/', base).href,
    snippets: ['用起来有什么不同', '实现逻辑', '技术栈', '项目入口'],
  },
  {
    title: '关于李初一',
    url: new URL('/about/', base).href,
    snippets: ['关于这个站点', '这里主要记录技术教程'],
  },
  {
    title: '隐私与评论',
    url: new URL('/privacy/', base).href,
    snippets: ['阅读本站', 'EdgeTunnel 节点部署工具', '一次性 Token'],
  },
];
for (const doc of fullDocs) {
  const target = path.join(publicDir, doc.url.slice(base.origin.length + 1));
  assert.ok(fs.existsSync(path.join(target, 'index.html')), `${doc.title} page exists in the build`);
  assert.equal(headingCount(doc.title), 1, `llms-full.txt lists ${doc.title} exactly once`);
  assert.ok(full.includes(`## ${doc.title}\n\n原文：<${doc.url}>`), `llms-full.txt contains ${doc.title}`);
  assert.ok(toc.includes(`- [${doc.title}](${doc.url})`), `llms-full.txt table of contents contains ${doc.title}`);
  for (const snippet of doc.snippets) assert.ok(full.includes(snippet), `llms-full.txt preserves ${doc.title} content: ${snippet}`);
}

const articleSample = load(
  '<article id="article-container"><p>Visible <strong>article</strong></p><figure class="highlight js"><table><tr><td class="gutter">12345</td><td class="code"><pre>one<br>two</pre></td></tr></table></figure><img data-lazy-src="/image.png" src="data:image/gif" alt="sample"><nav class="project-article-toc">目录噪音</nav><a class="project-article-back" href="/projects/">← 全部项目</a><div hidden>HiddenNotes</div><script>HiddenNotes</script><!--HiddenNotes--></article><footer>OutsideNotes</footer>',
);
const slim = bodyMarkdown(articleSample, base.href);
assert.ok(slim.includes('**article**'), 'Markdown keeps inline emphasis');
assert.ok(slim.includes('```js\none\ntwo\n```'), 'Markdown converts highlighted code blocks');
assert.ok(slim.includes('![sample](' + new URL('/image.png', base).href + ')'), 'Markdown upgrades lazy-load images to absolute URLs');
assert.ok(!/HiddenNotes|OutsideNotes|12345|目录噪音|全部项目/.test(slim), 'Markdown strips hidden, script, gutter, TOC and navigation UI');

const aboutSample = load(
  '<div id="about-page"><div class="create-site-post"><h2>关于这个站点</h2><p>这里主要记录 <strong>技术教程</strong>。</p></div></div>',
);
const aboutMarkdown = bodyMarkdown(aboutSample, base.href);
assert.ok(aboutMarkdown.includes('## 关于这个站点') && aboutMarkdown.includes('这里主要记录 **技术教程**'), 'About fallback content converts to Markdown');

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'dear-reading-'));
const writeScratchPost = (slug, { title, body, robots }) => {
  const dir = path.join(scratch, 'posts', slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    `<!doctype html><html><head><title>${title} | ${siteTitle}</title><meta name="description" content="${title}摘要"><meta name="robots" content="${robots}"><meta property="article:published_time" content="2026-12-20T10:00:00.000Z"></head><body><div id="post-info"><h1 class="post-title">${title}</h1></div><article id="article-container"><p>${body}</p></article></body></html>`,
  );
};
try {
  fs.writeFileSync(path.join(scratch, 'index.html'), '<html><head></head><body></body></html>');
  writeScratchPost('visible', { title: '公开文章', body: '公开正文', robots: 'index, follow' });
  writeScratchPost('hidden', { title: '私有文章', body: '私有正文', robots: 'noindex' });
  fs.mkdirSync(path.join(scratch, 'about'), { recursive: true });
  fs.writeFileSync(
    path.join(scratch, 'about', 'index.html'),
    `<!doctype html><html><head><title>关于测试 | ${siteTitle}</title><meta name="description" content="关于测试摘要"><meta name="robots" content="index, follow"></head><body><div id="about-page"><div class="create-site-post"><h2>关于这个站点</h2><p>这里主要记录技术教程</p></div></div></body></html>`,
  );
  fs.writeFileSync(
    path.join(scratch, 'rss.xml'),
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${siteTitle}</title><link>${base.href}</link><description>${config.description}</description><item><title>公开文章</title><link>${new URL('/posts/visible/', base).href}</link></item></channel></rss>`,
  );
  buildReadingFormats(scratch, config);
  const scratchIndex = fs.readFileSync(path.join(scratch, 'llms.txt'), 'utf8');
  const scratchFull = fs.readFileSync(path.join(scratch, 'llms-full.txt'), 'utf8');
  const scratchRss = fs.readFileSync(path.join(scratch, 'rss.xml'), 'utf8');
  assert.ok(scratchIndex.startsWith(`# ${siteFullTitle}\n\n> ${config.description}`));
  assert.ok(scratchIndex.includes('公开文章') && !scratchIndex.includes('私有文章'), 'llms.txt excludes noindex articles');
  assert.ok(scratchFull.includes('公开正文'), 'llms-full.txt keeps public article bodies');
  assert.ok(!scratchFull.includes('私有正文'), 'llms-full.txt excludes noindex article bodies');
  assert.ok(scratchFull.includes('这里主要记录技术教程'), 'llms-full.txt includes About fallback content');
  assert.ok(fs.existsSync(path.join(scratch, 'posts', 'visible', 'index.md')));
  assert.ok(!fs.existsSync(path.join(scratch, 'posts', 'hidden', 'index.md')), 'noindex article has no Markdown copy');
  assert.equal(XMLValidator.validate(scratchRss), true);
  assert.equal(fs.readFileSync(path.join(scratch, 'feed.xml'), 'utf8'), scratchRss);
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

console.log(`Reading formats checked: ${posts.length} public article(s), complete LLMS index/full text, Markdown copies, feeds and noindex exclusions.`);
