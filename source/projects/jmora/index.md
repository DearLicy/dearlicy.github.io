---
aside: false
comments: false
title: "JMora"
description: "JMora 是禁漫天堂的非官方 Flutter 客户端，提供漫画双阅读模式、页码续读与手机桌面自适应布局。"
keywords: [JMora, 漫画客户端, Flutter, 阅读器, 开源项目, DearLicy]
---

<div class="project-detail-hero project-card--jmora">
  <img class="project-poster" src="/art/project-posters/jmora-editorial.webp" alt="" width="1440" height="810" decoding="async">
  <div class="project-detail-summary">
    <p class="project-eyebrow">02 / 漫画客户端</p>
    <p class="project-lead">JMora 是禁漫天堂的非官方 Flutter 客户端。重点是找到作品、读完一章，再从上次那一页接上。手机和桌面共享作品与进度，但不用同一套导航硬撑所有屏幕。</p>
    <ul class="project-tags" aria-label="特点"><li>纵向连读</li><li>单页翻页</li><li>页码续读</li><li>桌面快捷键</li></ul>
  </div>
</div>

## 用起来有什么不同

- **从几种线索都能找作品。** 可以按标题、作者或作品编号搜索，也能从分类、标签和榜单浏览；作品详情集中放封面、信息和章节列表。
- **读法由内容决定。** 纵向连续滚动适合条漫，单页翻页适合看版面；触屏可双指缩放，桌面支持键盘导航。换阅读模式时尽量留在当前页，不把人送回章节开头。
- **不用记读到哪儿。** 近期阅读和续读位置保存在本机。漫画按作品、章节和页码恢复；小说与专栏提供各自适用的阅读进度，避免不同类型的内容互相覆盖。
- **窄屏做减法，宽屏保留上下文。** 手机上的详情和阅读以单栏为主，桌面使用图标侧栏和宽屏双栏；顶层页面切换保留浏览状态。常用入口还可从桌面命令面板进入。
- **阅读偏好不用每次重设。** 支持跟随系统、浅色与深色；小说和专栏另有字号、行距等排版设置。登录相关功能仍受对应服务的账户状态限制。

## 实现逻辑

1. **共享内容状态，按宽度选布局。** 手机和桌面都从相同的应用状态读取作品、章节和进度，视图按屏幕宽度选择导航和详情的摆放方式，而不是维护两套互不相通的阅读记录。
2. **页码是两种漫画阅读模式的共同坐标。** 连续滚动根据已进入视口的页面更新当前页，单页模式直接记录翻到哪一页；切换布局或恢复阅读时，先找页码，再换算成当前布局的位置。
3. **把预加载花在最可能读到的地方。** 阅读器优先准备相邻页和下一话，而不是打开作品就加载全部章节；处于列表时则先加载当前视口附近的封面。
4. **将阅读偏好和内容分开保存。** 主题、排版和阅读模式属于偏好，作品和章节属于内容状态。复用设置不会迫使读者重新从第一章开始。

## 技术栈

| 层 | 技术与职责 |
| --- | --- |
| 界面 | Flutter / Dart、Material 3：手机导航、宽屏侧栏与自适应详情 |
| 状态 | Provider / ChangeNotifier：跨页面的作品、导航、阅读与设置状态 |
| 阅读定位 | `scrollable_positioned_list` 和阅读器布局：按索引定位并恢复可见页 |
| 网络与本地 | Dio 用于请求；SharedPreferences 持久化设置与本机进度 |
| 多媒体 | `video_player`，Windows 构建使用 `video_player_win` 适配 |
| 构建 | GitHub Actions / GitHub Pages；仓库覆盖 Android、iOS、Web、Windows、macOS 构建，安装要求以版本说明为准 |

## 项目入口

- [项目仓库和 README](https://github.com/DearLicy/JMora)
- [构建运行记录](https://github.com/DearLicy/JMora/actions)
- [返回项目页](/projects/)

> 海报中的分镜为原创主题插画，不是站内作品或应用截图。JMora 不是禁漫天堂官方应用。
