# Blog appearance

- The footer mark is the same SVG used in the header of [GrokBot 解剖](https://grokbot.yin.wiki/index.html), from its [public brand asset](https://grokbot.yin.wiki/design-system/brand.svg). It is served locally; the footer button still returns to the top. Its foreground `#0a0a0c` is the light-mode theme accent, with charcoal controls and light text in dark mode.
- Reward pictures are configured once in `_config.anzhiyu.yml`. The About page reuses the theme console's actual two-code card as a centered dialog; articles reuse the theme reward card in an anchored dialog above the trigger when there is room. Native dialog handles keyboard focus and Escape, independent of hover and mobile scrolling. The QR files are the owner's unchanged site assets.
