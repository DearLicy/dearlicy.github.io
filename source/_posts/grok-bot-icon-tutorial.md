---
title: 从零制作 Grok Bot 图标：球面眼孔、轮廓算法与待机动画
date: 2026-12-20 21:03:44
toc: true
comments: true
categories:
  - 技术教程
tags:
  - SVG
  - JavaScript
  - 动画
  - Grok Bot
description: 从空白 SVG 做一个 Grok Bot 风格图标：拆解凸包、挤出与放样，用可操作实验验证球面眼孔、转头遮挡、眨眼和待机动画，附代码、导出与网站接入方法。
cover: /art/grok-tutorial/cover.jpg
top_img: /art/grok-tutorial/header.svg
---

做这个图标时，我第一版把两只白眼一起平移，再给圆形加上轻弹。它确实动了，但一转头就像两张贴纸在滑。最有用的改动不是再加几段动画，而是把眼睛变成**球面上的透明孔**：朝向你的一只更宽，转远的一只变细，再转一点会被球体本身挡住。

这篇从一个只有圆和两个眼孔的 SVG 开始，讲清楚造型、投影、裁剪、表情、动画和网站接入。全程用浏览器原生能力，不需要装动画库。想先看效果，可以直接玩实验室；想把图标用进自己的页面，则从最小 SVG 做起。

<!-- more -->

## 0. 先玩一遍：看看差别，不要先背公式

[独立打开交互实验室](/lab/grokbot/) · [直接看轮廓实验](/lab/grokbot/#shapes) · [查看本站页脚动画源码](/assets/grok-footer.js)

<iframe src="/lab/grokbot/" title="Grok Bot 图标交互实验室：姿态、眼孔、轮廓与关键帧" width="100%" height="810" loading="lazy" sandbox="allow-scripts allow-downloads" referrerpolicy="no-referrer" style="display:block;width:100%;max-width:100%;height:clamp(810px,calc(1250px - 40vw),1100px);border:0;border-radius:16px;"></iframe>

按这个顺序跑四个实验：

1. **转头**：把左右转角从 0 往两边拉，并排比较「平面贴眼」与「球面挖孔」。平面上的两眼等宽，球面上的近眼和远眼会交换宽窄。再把球转得更侧一点，观察眼孔怎样消失，而不是缩成一条白线贴在边上。
2. **看透明**：在实验里的条纹背景上看球面的眼孔。眼孔应该露出背景自身的颜色，不能一直是白色；背部不应透出另一侧的眼孔。
3. **放慢眨眼**：暂停，用时间轴和逐帧按钮观察。先合眼，再在合眼时换表情，然后重新睁开。不要只看动画是否会播，要看切换的一瞬有没有“四只眼”。
4. **检查轮廓**：切到「凹口为什么会消失」，选择星形，查看右侧凸包对照。星形的尖顶仍在，但尖顶之间的凹口被连平了。这与眼孔透明是两种完全不同的几何问题。

手机上可用上面的独立页面链接全屏操作；只读 Markdown 时，演示也可以通过这个链接打开。

## 1. 把图标拆成四层，而不是一张素材

| 层 | 输入 | 输出 | 容易弄混的事 |
| --- | --- | --- | --- |
| 身体轮廓 | 形状参数、头部姿态 | 一个二维剪影 | 轮廓是外边界，不等同于表面 |
| 眼睛落座 | 球面中心、局部方向和眼形 | 两条空间曲线 | 眼睛不该先在二维平面上定死 |
| 表情与动作 | 眼睑、微笑、转头、压缩 | 每一帧的连续参数 | 动画不是每个表情各一张图 |
| 组合与播放 | 裁剪后的路径、时间、可见状态 | 浏览器中的 SVG | 遮罩、降低动态和离屏暂停应独立于绘图 |

上手时把球半径归一化为 **1**，让世界坐标的 +Z 朝着观众。在 SVG 里用 `viewBox="-1 -1 2 2"`，X 向右、Y 向下。你可以选择数学上的 Y 向上，但需要规定只在最终输出时反号一次。角度滑杆给人看的是度，传给 `Math.sin()` 与 `Math.cos()` 的则是弧度。

## 2. 先做静态原型：真的挖两个孔

把下面内容存成 `badge.svg`，或者直接内嵌在 HTML 中。圆本体没有白眼路径；白色遮罩区域让圆可见，黑色区域把圆抹掉。务必把 `maskUnits` 与 `maskContentUnits` 说清，否则移动坐标系后容易把遮罩缩成一小块。

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 2 2" width="50" height="50">
  <defs>
    <mask id="bot-holes" x="-1" y="-1" width="2" height="2"
          maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse"
          style="mask-type:luminance">
      <rect x="-1" y="-1" width="2" height="2" fill="white"/>
      <rect x="-.33" y="-.28" width=".13" height=".38" rx=".065" fill="black"/>
      <rect x=".20" y="-.28" width=".13" height=".38" rx=".065" fill="black"/>
    </mask>
  </defs>
  <circle r="1" fill="#0a0a0c" mask="url(#bot-holes)"/>
</svg>
```

把它放到深灰、浅灰、棋盘格上试一次。若黑色矩形没有挖穿，先查遮罩是 `luminance` 还是 `alpha`：两者不是一回事。亮度模式里黑色不显示圆；透明度模式里不透明的黑色仍有不透明度。页面上准备放多个实例时，每个遮罩 ID 都得唯一，`url(#...)` 要引用相应实例。导出成独立 SVG 后，应保留 `xmlns`、`viewBox` 与对应的 `defs`。

## 3. 从平面眼到球面眼：知道眼睛落在哪

用 `a` 表示每只眼睛在球面上的经度。球面上的中心方向与水平切向分别是：

- 中心方向：`N = (sin a, 0, cos a)`
- 水平切向：`T = (cos a, 0, −sin a)`
- 竖直切向：`V = (0, 1, 0)`

选择 `a = −0.27` 和 `a = +0.31` 弧度作为起点。眼孔内部仍可以在局部坐标 `(u, v)` 里绘制：小椭圆、胶囊或上弯的笑眼都可以。区别在于，每个边界点先在切平面上偏移，再**归一化回单位球面**：

`P = normalize(N + u·T + v·V)`

```js
function pointOnEye(longitude, u, v) {
  const s = Math.sin(longitude);
  const c = Math.cos(longitude);
  const x = s + u * c;
  const z = c - u * s;
  const r = Math.hypot(x, v, z);
  return [x / r, v / r, z / r];
}

function yawPitchRoll([x, y, z], yaw, pitch, roll) {
  // +Z 指向观众。这里固定按 yaw → pitch → roll 旋转。
  const a = Math.cos(yaw), b = Math.sin(yaw);
  const X = x * a + z * b, Z = -x * b + z * a;
  const c = Math.cos(pitch), d = Math.sin(pitch);
  const Y = y * c + Z * d, W = Z * c - y * d;
  const p = Math.cos(roll), q = Math.sin(roll);
  return [X * p - Y * q, X * q + Y * p, W];
}
```

不需要透视相机才能出现近宽远窄。只考虑水平转头时，眼中心在屏幕上的 X 近似为 `sin(a + yaw)`；对经度求导得 `cos(a + yaw)`。这就是为什么眼孔正对你时更宽，绕到球边时变窄。左右两只分别算，绝不能拿同一个缩放去套两个眼孔。

这里使用的是切平面归一化，易懂且足够适合 50px 小标；如果要用标准球面指数映射，可用 `cos(r)·N + sin(r)/r·(u·T + v·V)`，其中 `r = hypot(u,v)`，在 `r=0` 时取极限。小眼型两者接近，大眼型或边缘特写时差异更容易看见。

![三个转头方向：同一个球形角色，近侧眼变宽，远侧眼变窄](/art/grok-tutorial/eye-projection.svg)

## 4. 为什么不能只用一个圆形 clipPath

把眼睛裁进圆内，只能阻止它跑到圆外。它不能判断眼睛在球的**前面还是背面**：一个背面点投影后同样可以处在圆内。每个采样点需要保留转动后的 Z 值，到裁剪完成才丢弃它。

做最小实现时，用折线近似眼孔边界，按 `z >= 0` 对多边形裁剪。遇到穿过地平线的一条边，在 Z 等于零的位置补交点。两只眼分别裁，不够三个点就不要生成闭合路径。

```js
function frontOnly(polygon) {
  const visible = [];
  for (let i = 0; i < polygon.length; ++i) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    const keepA = a[2] >= 0;
    const keepB = b[2] >= 0;
    if (keepA) visible.push(a);
    if (keepA !== keepB) {
      const t = a[2] / (a[2] - b[2]);
      visible.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        0
      ]);
    }
  }
  return visible;
}

function svgPath(points) {
  if (points.length < 3) return "";
  const xy = points.map(([x, y]) =>
    `${x.toFixed(4)} ${y.toFixed(4)}`);
  return "M" + xy.join("L") + "Z";
}
```

在实验室里调好姿态后，点「下载当前 SVG」，拿到的就是带眼孔遮罩的当前帧。也可以切到轮廓页，用「下载轮廓对照」保存原形与凸包。

组合时，顺序必须是：**局部形状采样 → 放回球面 → 转头 → 前半球裁剪 → 正交投影 → 用遮罩挖孔**。本站页脚小尺寸版在地平线附近采用采样边的线性裁交；若做大头像，贴球边的部分最好沿地平圆补弧，或者进一步提升采样密度。否则在极端侧转时会看见一小段直切边。可先试 32～48 个眼轮廓点，然后对着 50px 像素预览，而不是默认把采样翻倍。

### 4.1 把代码串起来：让滑杆真的控制两个眼孔

把第 2 节遮罩中的两个黑色矩形换成 `<path id="left-hole" fill="black"/>` 和 `<path id="right-hole" fill="black"/>`。在 SVG 后面放一个 `<label>左右转头 <input id="turn" type="range" min="-100" max="100" value="0"></label>`，将前两节的四个函数与下段代码放进同一个脚本。这里用椭圆眼便于看懂；把局部椭圆换成胶囊或笑眼，不必改投影函数。

```js
const holes = [
  document.querySelector("#left-hole"),
  document.querySelector("#right-hole")
];
const turn = document.querySelector("#turn");
const longitudes = [-0.27, 0.31];

function draw() {
  const yaw = Number(turn.value) * Math.PI / 180;
  longitudes.forEach((longitude, i) => {
    const samples = Array.from({ length: 40 }, (_, j) => {
      const t = 2 * Math.PI * j / 40;
      const point = pointOnEye(longitude, 0.080 * Math.cos(t), 0.20 * Math.sin(t));
      return yawPitchRoll(point, yaw, -0.15, -0.20);
    });
    holes[i].setAttribute("d", svgPath(frontOnly(samples)));
  });
}

turn.addEventListener("input", draw);
draw();
```

如果滑杆到 100° 时某只眼不见了，那正是裁剪在工作，不是路径报错。若到两侧 35° 时两眼仍一样宽，检查是不是误用了同一组投影后的点，或者把转头写成了两个 SVG 路径一起平移。

## 5. 变形工作台：轮廓决定身体，落座决定眼睛

这一节对应参考站的 [形状系统](https://grokbot.yin.wiki/shapes.html) 和 [形状工作台](https://grokbot.yin.wiki/workshop.html)。如果你只想做圆形页脚，前四节就够；但想把它改成星形、圆角方或云朵，需要先挑轮廓算法。

| 我想做的形状 | 可用生成方法 | 典型轮廓处理 | 眼睛最好落在哪 |
| --- | --- | --- | --- |
| 球、蛋、盾 | 椭圆、参数路径、平滑闭合曲线 | 凸形可用投影点的凸包；球体有更简单的解析圆 | 曲面包裹；按当地半径重算 |
| 圆角方、六边形、宝石 | 正多边形、圆角多边形、超椭圆 | 可以凸包，也可以挤出以获得厚度；取决于是否要侧面 | 平坦正面，或单独指定正面的深度 |
| 齿轮、带凹口的星 | 多边形，逐顶点设圆角 | 保留凹口；可把多个截面环挤出并且连接侧面 | 正脸或按实体测深，不可假定是球面 |
| 心、云、鼓起来的花 | Bézier / 平滑曲线、圆的并集 | 放样：在中间定义完整轮廓，再向两端收小 | 贴到随截面变化的鼓形表面 |
| 豆、胶囊、长片 | 沿长轴排列多个球，或 2D 圆与胶囊曲线 | 投影后用射线和圆求交可得到并集外边缘；需要凹口时不能事后用凸包抹掉 | 用局部截面半径，别直接套单球经纬 |

### 5.1 一个容易验证的边界：凸包会连平凹口

凸包像围住一组点的橡皮筋。星形的内凹顶点在橡皮筋里面，不会进最终轮廓。用如下方式量化：

`凸包增加比例 = [面积(凸包) − 面积(原形)] / 面积(原形)`

面积可以用鞋带公式计算。实验室用原形为分母，回答「增加了多少」。若用凸包面积当分母，回答的是「新填的部分占整个凸包多少」；两个数字不能混着比较。实验室里将原轮廓叠在凸包上，比仅看百分比更容易理解“补掉了哪里”。

![实验室实拍：花瓣原轮廓保留凹口，凸包在顶点之间连直线，并列出面积差和点数](/art/grok-tutorial/shape-lab.jpg)

下面是单调链凸包的独立实现。输入是已采样的一圈点，算法会先按 X、Y 排序，再从左右两个方向各扫描一次。它会丢弃凹进去的点，也会去掉贴着边的中间共线点；若你在做编辑器，原轮廓的采样点仍要另存。

```js
function convexHull(points) {
  const sorted = points.slice().sort(([ax, ay], [bx, by]) => ax - bx || ay - by);
  const p = sorted.filter(([x, y], i) =>
    i === 0 || x !== sorted[i - 1][0] || y !== sorted[i - 1][1]);
  if (p.length < 3) return p;
  const cross = ([ax, ay], [bx, by], [cx, cy]) =>
    (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  function chain(vertices) {
    const h = [];
    for (const v of vertices) {
      while (h.length > 1 && cross(h.at(-2), h.at(-1), v) <= 0) h.pop();
      h.push(v);
    }
    return h.slice(0, -1); // 两段连接时不要重复端点
  }
  return chain(p).concat(chain(p.slice().reverse()));
}
```

互动页可以[独立打开](/lab/grokbot/)，并在浏览器里另存 HTML。它不需要网络资源，适合离线实验；导出去的 SVG 则只是当前帧，不包含播放器。

### 5.2 四个图元和两个截面方法

- **圆角多边形**：先确定顶点与相邻边上的切点，再用二次 Bézier 绕过角。圆角大于邻边能容纳的长度时可能自交；缩小后重新验证轮廓。
- **平滑闭合曲线**：适合手绘轮廓，检查首尾切线是否接得上。采样时直段不必和高曲率段一样密。
- **极坐标轮廓**：通过角度计算半径。超椭圆 `|x/a|^n + |y/b|^n = 1` 的 `n` 从 2 往上变圆角方，往 1 靠近则更像菱形。要在两个星形轮廓之间混合半径，可先确保从共同原点沿各个角度都有明确交点；非星形轮廓可能一条射线穿过多次，简单单半径数组不能表达孔和多段交点。
- **圆并集**：适合云与软团。不要拼一堆重叠圆再用凸包收尾，那会抹掉云肩的凹口。
- **挤出和放样**：前者像给剪影一块板的厚度，可增加倒角；后者用一系列逐渐收小的截面给形状塑造体积。两者都要从各自表面的深度算眼睛位置，不应该为了让眼睛别跑出去，只加一个 2D 遮挡层蒙混过去。

工作台的注册流程也值得借用：先写参数路径，再采样，建包含 `silhouette` 和 `seat` 的描述，设眼宽、眼高、间距与纵向偏移，最后加入 UI 的可选形状。仅做普通 SVG 不需要额外建软件光照实体。若你采用白名单驱动的下拉选项，一个形状代码写对、却总是显示成默认圆球，先核对注册名与 UI 值是否一致。

## 6. 时间轴：先眨眼，再换表情

从一套最小时间轴开始，把下列东西分开调：

| 轨道 | 建议做法 |
| --- | --- |
| 左右/上下转头 | 侧望时停半拍再回来，别持续匀速摆动 |
| 歪头 | 不必和左右转头同一个起止时刻 |
| 身体位移、压缩与伸展 | 修饰重心和回弹，幅度比预想的小；转眼不必每次都弹 |
| 眼睑开合 | 睁眼 → 合眼 → 睁眼；闭合阶段可用窄胶囊保留一丝轮廓 |
| 表情 | 在眼睑接近关闭时切换路径，再睁眼；没有途中叠两套眼的时刻 |

一个可用的实验起点是 **总长约 250ms** 的眨眼，闭合和重开不必对半。双眨是两次完整动作之间夹一个短停顿，不是把一条眨眼快放两次。闭眼时让眼孔高度接近零，但至少留少量厚度，避免 SVG 边界数值退化。逐帧按 60fps 看，一次步进约 16.7ms；这只是实验分辨率，不代表页面一定以 60fps 播放。

待机用几条短片段轮换：**安静呼吸、侧望双眨、困意点头、闭眼换笑眼**。排序可用洗牌袋：本轮用完再洗，且新一轮第一段不和上段重复。不同片段的起止姿态若不同，补一个短过桥；本站采用兼容的起止姿态加柔和插值，不需要每段硬切。预先编排的眨眼用关键帧；只有遇到不可预知的目标变化（例如交互驱动的转身或拖拽），才考虑需要速度连续的阻尼弹簧。这版页脚**没有**鼠标跟随。

## 7. 做成可发布的小图标

### 7.1 最小项目怎么组织

1. 保留一张可静态渲染的 SVG。让一只普通按钮包住它，按钮有文字或 `aria-label`；图标若只是装饰，可标 `aria-hidden="true"`。不要给 SVG 自己加点击监听却漏掉键盘。
2. 把算眼孔的函数、插值和状态调度单独放到脚本里。只更新已有路径的 `d` 和主体的 `transform`，不要在循环里反复重建 DOM。
3. 用 `requestAnimationFrame` 的时间戳做进度。页面后台、元素离屏或启用「减少动态效果」时不安排新帧；回到屏幕时用新的时间基准，避免一下跳过隐藏期间的全部时间。
4. 把一帧导出为自包含 SVG：固化当前路径和变换，保留 `defs` 和 `viewBox`，不依赖父页面的 CSS、脚本或网络。把导出的文件拖到另一个空白标签页，分别用明/暗背景检查。
5. 如果网站有 PJAX 或其他局部导航，离开时取消动画和观察器，进入再绑定一次，否则每次换页都会多开一套动画。

### 7.2 验收表：用失败信号定位问题

| 看见的问题 | 先检查 | 验收方法 |
| --- | --- | --- |
| 眼睛一直是白的 | 是真遮罩还是涂白路径；是否误用 alpha | 换灰、彩色与透明背景，眼孔应露底 |
| 转头像滑贴纸 | 两眼是否各自投影；是否只有整体 X 平移 | 正负转角互换，远侧眼应交替变细 |
| 背后的眼睛浮出来 | 是否仅做圆形 clipPath，没按 Z 裁剪 | 转到近侧边缘，再转到侧背，眼孔不能穿脸 |
| 眨眼时突然冒出两组眼 | 是否叠两套路径做淡入淡出 | 暂停逐帧，换表情的帧应落在闭眼区间 |
| 图标时不时跳回初始位置 | 片段端点、时间戳和 offscreen 恢复 | 反复滚出滚入与切换标签页，回来应接着原姿态 |
| 有些页面两个图标互相挖孔 | 遮罩 ID 是否撞名 | 在同一页放两份不同姿态，互不改变 |
| 在手机上灵动感反而差 | 过度细节、发光或更宽的外壳盖住轮廓 | 用真实 50px 看，分别试触屏、横屏和深色底 |

本站的实现可直接查看 [页脚渲染代码](/assets/grok-footer.js)。演示数据是独立编排的，不来自 xAI 原程序。部署在静态站点即可；无需登录、API 或 WebGL。

## 参考资料

- [GrokBot 解剖：形状系统](https://grokbot.yin.wiki/shapes.html)、[形状工作台](https://grokbot.yin.wiki/workshop.html)、[动画总览](https://grokbot.yin.wiki/index.html)、[时间轴编辑器](https://grokbot.yin.wiki/editor.html)、[Glow Lab](https://grokbot.yin.wiki/glow.html)。这是第三方公开研究站，不是 xAI 官方教程或授权。本文借鉴可公开阅读的设计思路，不打包原应用、播放器或提取的动画数据。
- SVG 与浏览器接口：[SVG 2 遮罩规范](https://www.w3.org/TR/css-masking-1/#MaskElement)、[MDN SVG mask](https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Element/mask)、[requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)、[Intersection Observer](https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API)、[prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)。
