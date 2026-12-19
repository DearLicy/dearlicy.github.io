---
sticky: 10
katex: true
main_color: "#243049"
title: "从 Markdown 到 GitHub Pages：本站怎样发布"
date: "2026-12-20 05:44:00"
categories: ["技术教程"]
tags: ["Hexo","GitHub Pages"]
description: "从一份 Markdown 到可访问的网页，弄清内容、构建和上线分别在哪里发生。"
cover: "/art/journal.svg"
swiper_index: 0
---

## 写作入口
文章放在仓库的 `source/_posts/`。每篇文章保留稳定的文件名，后续改标题也不会改变链接。文件开头写标题、日期、分类、标签和摘要，再写正文。

## 先检验，再上线
推送到 `main` 后，GitHub Actions 按锁文件恢复依赖、生成静态 HTML，并检查页面、图片和搜索索引。检查通过才发布；失败的构建不会覆盖上一次成功部署。

```bash
npm ci
npm run build
npm run check
```

## 发布流程一图读懂

{% mermaid %}
flowchart LR
    A[Markdown 草稿] --> B[Hexo 生成]
    B --> C[静态与浏览器验收]
    C -->|检查通过| D[GitHub Pages]
{% endmermaid %}

若一批有 Ｎ 次构建，Ｇ 次通过，则通过率用下面的公式表示。它用于解释工作流指标，不是本站统计值。

{% katex %}
\mathrm{Rate} = \frac{G}{N}\times 100\%, \quad N > 0
{% endkatex %}

## 如何查看结果
在[构建记录](https://github.com/DearLicy/dearlicy.github.io/actions)查看各步骤；发布成功后打开[首页](/)，在搜索框输入文章标题。喜欢用阅读器，也可以订阅 [Atom](/atom.xml)。
