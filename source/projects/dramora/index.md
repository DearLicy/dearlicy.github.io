---
aside: false
comments: false
title: "果幕 · Dramora"
description: "果幕是黄果短剧的非官方 Flutter 客户端，专注竖屏切集、本机续播和弱网观看。"
keywords: [果幕, Dramora, 黄果短剧, Flutter, 客户端, 开源项目, DearLicy]
---

<div class="project-detail-hero project-card--dramora">
  <img class="project-poster" src="/art/project-posters/dramora-editorial.webp" alt="" width="1440" height="810" decoding="async">
  <div class="project-detail-summary">
    <p class="project-eyebrow">01 / 短剧客户端</p>
    <p class="project-lead">果幕是黄果短剧的非官方 Flutter 客户端。它把找剧、挑集、观看和回到上次进度放进同一套界面，不是在 App 里套一个网页播放器。</p>
    <ul class="project-tags" aria-label="特点"><li>竖屏切集</li><li>本机续播</li><li>深浅主题</li><li>Android / iOS</li></ul>
  </div>
</div>

## 用起来有什么不同

- **找剧不用在几个页面之间反复跳转。** 首页、分类、专题、榜单和搜索都能进入剧集详情；继续观看则从历史直接回到那一集。
- **切集和看剧是同一个动作。** 竖屏上下滑切集，正片也可横屏观看。选集和评论用半屏面板，不必先退出播放器；想专心看时可以清屏。
- **进度记录到秒。** 换集、退出播放或切到后台时保存位置。再次进入已看过的剧集，可以从保存的时间点续看，不只是回到剧名。
- **弱网时愿意等多久，由你决定。** 播放器显示缓冲状态；项目也提供离线缓存和下载进度。后台行为受系统权限及调度限制，不承诺应用退出后仍会持续执行。
- **细节服从观看场景。** 长按临时加速、浅色与深色主题、系统减少动态效果设置；iOS 可使用实时活动在锁屏上呈现播放状态。

## 实现逻辑

1. **先定位到集，再决定起播时间。** 页面交给播放器剧集标识；有可用的本地进度时，从记录的时间点进入，没有记录就从头播放。来源页面不同，不需要各自实现一套续播。
2. **播放状态和控件状态分开。** 暂停、缓冲和播放位置属于播放器；面板开合、控制栏显隐和清屏属于界面。遮住按钮不等于暂停视频。拖动进度时先记住原来的播放状态，结束后只恢复当前剧集。
3. **在场景切换时保存，而不是等用户手动收藏。** 切集、返回与后台事件更新本地进度；相邻集的预取是为了缩短切换等待，不影响当前集的进度记录。
4. **预览和客户端构建是两件事。** GitHub Pages 是界面预览，不提供播放。原生能力要在对应设备和受支持的版本上验证，网页预览不能替代真机。

## 技术栈

| 层 | 技术与职责 |
| --- | --- |
| 界面 | Flutter / Dart：内容发现、剧集详情、播放页面和跨页面交互 |
| 状态 | Provider：把界面状态与播放、账户、本地数据状态分开 |
| 网络 | Dio：客户端请求、错误状态与重试的基础 |
| 播放与存储 | `video_player` 负责播放；SharedPreferences 与本地文件承担偏好、进度和缓存 |
| 系统集成 | iOS ActivityKit、本地通知与后台任务；能力随平台权限和版本而变 |
| 构建 | GitHub Actions；GitHub Pages 承载界面预览 |

## 项目入口

- [项目仓库和 README](https://github.com/DearLicy/Dramora)
- [构建运行记录](https://github.com/DearLicy/Dramora/actions)
- [返回项目页](/projects/)

> 海报中的屏幕为主题插画，不是应用实机截图。果幕不是黄果短剧官方应用。
