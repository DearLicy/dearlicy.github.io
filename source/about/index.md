---
aside: false
comments: false
type: about
title: 关于李初一
description: DearLicy 的个人介绍、开源项目、技术教程与实用工具索引。
keywords: [李初一, DearLicy, 关于本站, 个人博客, 开源项目, 技术教程]
---

## 关于这个站点

这里主要记录技术教程、个人项目和 AI 笔记。写作时尽量把过程、来源和验证方式一起留下：不只放一张结果截图，也说明这件事是怎么做出来、又该怎么检查的。

## 这里有什么

- **技术教程**：从零搭建静态博客、制作球面眼孔图标等可复现步骤，文章同时提供 Markdown 副本和目录。
- **项目现场**：[果幕 Dramora](/projects/dramora/) 与 [JMora](/projects/jmora/) 的功能、实现逻辑和技术栈说明。
- **工具实验室**：[EdgeTunnel 节点部署](/lab/edgetunnel/) 是安知鱼主题内的工具页，用博客内嵌页面加无状态 Pages API 完成 Cloudflare 节点部署；[Grok Bot 交互实验室](/lab/grokbot/) 可以直接拖动姿态、查看轮廓凸包和关键帧。
- **站点记录**：[站点短记](/essay/) 记录本站实际采用的设计和工具；[友人帐](/link/) 与[朋友圈](/fcircle/) 用来连接其他博客。
- **讨论与订阅**：文章和[留言板](/comments/)通过 GitHub Discussions 交流，也可以订阅 [Atom](/atom.xml) 或 [RSS](/rss.xml)。

## 站点怎么运行

博客由 Hexo 和安知鱼主题生成静态文件，通过 GitHub Actions 检查后发布到 GitHub Pages。评论保存在公开的 GitHub Discussions；页面通过独立的 Cloudflare Worker 加载自托管 Giscus 表单。节点部署工具使用独立的无状态 Pages API，只转发当前页面内存中的一次性 Token，不保存、不记录；部署完成会提醒立即删除 Token。

完整边界见[隐私与评论](/privacy/)，搭建过程见[建站手记](/posts/building-this-blog/)。
