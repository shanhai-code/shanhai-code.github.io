# 山海 · 星夜手记 (Shanhai's Starry Life Log)

一个暗黑流光星夜氛围的纯静态个人生活记录站，采用深空黑曜石配色、玻璃拟态卡片、Canvas 实时繁星/流光粒子与流星特效，并接入 **Firebase Firestore** 实现手机与电脑跨设备实时云端同步（离线或未连云端时优雅降级为本机存储）。

在线访问：<https://shanhai-code.github.io/>

## 站点功能

- **暗夜流光首屏**：Canvas 闪烁繁星、向左漂移的淡金/冷蓝微光粒子、随机流星与点击天空释放流星彩蛋。
- **日记手账 & 星光打卡**：支持关键词搜索、标签筛选、弹窗全文/配图阅读、**在线写日记（支持插入本地图片并云端实时同步）**，并在右侧「星光打卡」12 周热力图中自动点亮记录日。
- **时光相册 & 云端上传**：支持瀑布流浏览、大图灯箱（键盘左右切换/Esc关闭），以及**点击或拖拽上传图片**（前端自动压缩保存至云端）。
- **星夜留言板（跨设备实时）**：接入 Firebase Firestore `onSnapshot` 实时推送——手机发留言、点赞、回复，电脑端无需刷新即自动更新；同时兼容通过 **GitHub Issues（`guestbook` 标签）** 公开留言。
- **星夜随身听**：右下角悬浮氛围音乐胶囊，内置 Web Audio 实时合成「深夜细雨 + 柔光和弦」声景，也支持导入本地音频文件循环播放。
- **站长工作台（右上角 `⚙`）**：支持在线修改个人资料与「此刻 Now」状态（同步云端）、临时预览首屏壁纸，以及一键导出 `data.js` / JSON 备份。

## 目录结构

```text
├── index.html          # 页面结构、表单弹窗与灯箱骨架
├── favicon.svg         # 网站图标
├── .nojekyll           # 跳过 GitHub Pages Jekyll 处理
├── css/
│   └── style.css       # 暗夜星河样式、玻璃拟态与响应式布局
├── js/
│   ├── data.js         # 全站默认/兜底静态数据
│   ├── storage.js      # 本地降级存储、图片压缩与 data.js / JSON 导出
│   ├── cloud.js        # Firebase Firestore 云端实时同步层
│   ├── starfield.js    # Canvas 星空、流光粒子与流星特效
│   ├── audio.js        # Web Audio 雨夜氛围声景与本地歌单播放器
│   └── main.js         # 页面渲染与全部交互逻辑
└── assets/
    ├── hero.jpg        # 首屏暗夜星光人物背景图
    └── photos/         # 相册图片（01.jpg ~ 06.jpg）
```

## Firestore 安全规则建议（防 30 天测试模式过期）

在 Firebase 控制台 → **Firestore Database → 规则** 中替换为以下规则并发布，既可长期免过期运行，也能限制恶意超大文档写入：

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /guestbook/{id} {
      allow read: if true;
      allow create: if request.resource.data.author is string
                    && request.resource.data.author.size() <= 30
                    && request.resource.data.text is string
                    && request.resource.data.text.size() <= 500;
      allow update: if request.resource.data.diff(resource.data).affectedKeys().hasOnly(['likes', 'replies']);
      allow delete: if true;
    }
    match /posts/{id} {
      allow read: if true;
      allow write: if true;
    }
    match /photos/{id} {
      allow read: if true;
      allow write: if true;
    }
    match /meta/site {
      allow read, write: if true;
    }
  }
}
```

## 本地预览

```bash
python -m http.server 8080
```

浏览器打开 <http://localhost:8080> 即可预览。
