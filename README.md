# 山海 · 星夜手记 (Shanhai's Starry Life Log)

一个二次元星空与黄昏氛围的纯静态个人生活记录站，采用深靛蓝夜空、玻璃拟态卡片、Canvas 实时星空与流星特效，不依赖任何构建工具或外部字体 CDN，支持直接托管在 GitHub Pages。

在线访问：<https://shanhai-code.github.io/>

## 目录结构

```text
├── index.html          # 页面结构与弹窗/灯箱骨架
├── favicon.svg         # 网站图标
├── .nojekyll           # 跳过 GitHub Pages Jekyll 处理
├── css/
│   └── style.css       # 星空视觉风格、玻璃拟态与响应式样式
├── js/
│   ├── data.js         # ★ 所有可编辑内容（资料、此刻状态、日记、相册、足迹）
│   ├── starfield.js    # Canvas 星空闪烁、随机流星与点击彩蛋
│   └── main.js         # 内容渲染、Scrollspy、弹窗、灯箱与打卡热力图
└── assets/
    ├── hero.jpg        # 首屏星夜天台背景图
    └── photos/         # 相册图片（01.jpg ~ 06.jpg）
```

## 如何更新内容

所有文字、日记、照片和足迹都集中在 [`js/data.js`](js/data.js) 中：

1. **修改个人资料与「此刻 Now」**：编辑 `window.SITE.profile`（昵称、标语、简介、头像、GitHub、邮箱）和 `window.SITE.now`。
2. **新增日记**：在 `window.SITE.posts` 数组最前面添加一条对象：
   ```js
   {
     id: "2026-12-15-night",
     date: "2026-12-15",
     title: "你的日记标题",
     tag: "漫步",
     mood: "🌙",
     weather: "晴 11°C",
     location: "城市或角落",
     excerpt: "首页卡片上显示的一两句摘要……",
     content: [
       "第一段正文。",
       "第二段正文。"
     ]
   }
   ```
   日记添加后，右上角「星光打卡」热力图会自动点亮对应日期。
3. **新增照片**：把图片放入 `assets/photos/`，然后在 `window.SITE.photos` 中追加 `{ src: "assets/photos/07.jpg", caption: "照片说明", date: "2026.12" }`。
4. **新增足迹**：在 `window.SITE.footprints` 中添加 `{ date: "2026.12", place: "地点", note: "一句话记录" }`。

## 本地预览

不需要安装任何依赖，在项目根目录运行任意静态服务器即可预览：

```bash
python -m http.server 8080
```

然后浏览器打开 <http://localhost:8080>，或直接双击 `index.html` 在本地打开。
