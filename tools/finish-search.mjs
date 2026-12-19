import fs from 'node:fs';
const search=fs.readFileSync('public/js/search/local-search.js','utf8');
const start=search.indexOf('  const search = () => {'),end=search.indexOf('  searchClickFn();',start);if(start<0||end<0)throw Error('Review upstream search adapter before upgrading');
// Keep the theme dialog, activation, keyboard handling and lazy loading; render result snippets as literal text.
const render=fs.readFileSync('tools/search-render.js','utf8');fs.writeFileSync('public/js/search/local-search.js',search.slice(0,start)+render+'\n'+search.slice(end));
