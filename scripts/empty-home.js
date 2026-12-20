// Hexo's paginated index generator intentionally emits nothing when there are no posts.
hexo.extend.generator.register('empty-site-index', function (locals) {
  if (locals.posts.length > 0) return;
  return {
    path: 'index.html',
    layout: ['index'],
    data: { __index: true, posts: locals.posts, current: 1, total: 1, prev: 0, next: 0, base: '' },
  };
});
