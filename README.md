# 李初一的博客

[访问博客](https://dearlicy.github.io/) · [功能清单](docs/features.md) · [Actions](https://github.com/DearLicy/dearlicy.github.io/actions)

从空仓库构建的 Hexo + 官方 AnZhiYu 博客。上游稳定版本为 [1.7.1](https://github.com/anzhiyu-c/hexo-theme-anzhiyu/releases/tag/1.7.1)，锁定到提交 c0595c105794a008482cc28c8f4ca0126f4ded53。未复制旧站或修改 node_modules。个人配置与内容分别位于 `_config.anzhiyu.yml` 和 `source/`。

## 内容发布

新增 Markdown 到 `source/_posts/`，参考现有文章或 `scaffolds/post.md`；叙事、发布日期、分类、标签、封面均可独立修改。媒体放在 `source/art/`。维护者通过 GitHub 网页编辑或 Git 提交。无公开后台密码或部署凭据。工作流仅部署通过静态检查和桌面/手机浏览器测试的 main 提交。

## 本地复现

Node 24，`npm ci` 后 `npm run build && npm run check`；首次运行浏览器测试需 `npx playwright install chromium`，再 `npm run test:browser`。浏览生成结果可使用 `npx --yes http-server public` 或任意通用静态文件服务器。

升级时有意识地更改精确版本并审查依赖锁与主题差异，再跑全套测试。原主题许可证为 GPL-3.0；[上游源码](https://github.com/anzhiyu-c/hexo-theme-anzhiyu)。
