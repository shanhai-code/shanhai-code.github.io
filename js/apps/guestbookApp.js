import { APP_ICONS } from '../pixelArt.js';

const BBS_KEY = 'shanhai2000_bbs_v1';

const DEFAULT_POSTS = [
  { date: '2000-08-18', author: '轻舞飞扬', text: '网吧包夜中，这个山海像素站太有内味儿了，顶一个！' },
  { date: '2001-03-04', author: '大侠霍元甲', text: '刚在青龙吞珠打了 180 分，谁敢来战？' },
  { date: '2002-11-11', author: 'QQ8848', text: '小鲲鹏太可爱了，已经练成 Lv.3 上古神兽！' },
  { date: '2026-12-02', author: 'shanhai-code', text: '欢迎各位游侠在客栈留下你的千禧印记！' },
];

const SLIPS = [
  { rank: '上上签', title: '神兽鲲鹏 · 扶摇直上', yi: '上线发布、大胆重构', ji: '熬夜硬扛', note: '大风起兮云飞扬，今日写啥都一次过！' },
  { rank: '上吉签', title: '瑞兽白泽 · 洞若观火', yi: '排查 Bug、梳理思路', ji: '盲目复制', note: '困扰许久的难题即将迎刃而解。' },
  { rank: '中吉签', title: '灵狐九尾 · 妙想生花', yi: '画像素画、调配新色', ji: '墨守成规', note: '天马行空的点子今天特别灵验。' },
  { rank: '上上签', title: '神龙应龙 · 一鸣惊人', yi: '展示作品、结交同好', ji: '过度完美主义', note: '先跑起来再说，世界在等你发布！' },
  { rank: '中吉签', title: '精卫填海 · 日拱一卒', yi: '持续提交、整理笔记', ji: '半途而废', note: '每一行踏实代码都在积攒福报。' },
  { rank: '上吉签', title: '火鸟毕方 · 星火燎原', yi: '开新坑、听 8-bit 音乐', ji: '犹豫拖延', note: '趁着灵感还在，立刻动手做个小玩具！' },
];

export function createGuestbookApp(chiptune) {
  return {
    id: 'guestbook',
    title: '山海客栈.exe — 求签与留言簿',
    shortTitle: '山海客栈',
    icon: APP_ICONS.guestbook,
    width: 390,
    x: 340,
    y: 72,
    mount(container) {
      let posts = DEFAULT_POSTS;
      try {
        const saved = localStorage.getItem(BBS_KEY);
        if (saved) posts = JSON.parse(saved);
      } catch {}

      container.innerHTML = `
        <div class="tab-bar">
          <button id="tab-oracle" class="px-btn px-btn-primary" type="button">🏮 庙会求签</button>
          <button id="tab-bbs" class="px-btn" type="button">📜 客栈留言簿</button>
        </div>
        <div id="pane-oracle">
          <div class="px-inset" style="padding:12px;text-align:center;margin-bottom:8px;">
            <div id="gk-rank" style="display:inline-block;padding:2px 8px;background:var(--accent);color:#fff6e5;font-weight:bold;margin-bottom:6px;">上上签</div>
            <div id="gk-title" style="font-size:15px;font-weight:bold;margin-bottom:6px;">神兽鲲鹏 · 扶摇直上</div>
            <div id="gk-yiji" style="font-size:12px;margin-bottom:6px;">【宜】上线发布、大胆重构 &nbsp; 【忌】熬夜硬扛</div>
            <div id="gk-note" style="font-size:12px;color:var(--win-muted);">大风起兮云飞扬，今日写啥都一次过！</div>
          </div>
          <button id="btn-shake-slip" class="px-btn px-btn-primary" type="button" style="width:100%;">🎲 摇一摇像素签筒</button>
        </div>
        <div id="pane-bbs" class="hidden">
          <div id="bbs-list" class="px-inset bbs-table"></div>
          <form id="bbs-form" style="display:flex;flex-direction:column;gap:6px;">
            <input id="bbs-author" type="text" maxlength="16" placeholder="留名（如：风清扬）" required />
            <textarea id="bbs-text" rows="2" maxlength="80" placeholder="写句千禧寄语..." required></textarea>
            <button class="px-btn px-btn-primary" type="submit">✍ 张贴留言</button>
          </form>
        </div>
      `;

      const paneOracle = container.querySelector('#pane-oracle');
      const paneBbs = container.querySelector('#pane-bbs');
      const tabOracle = container.querySelector('#tab-oracle');
      const tabBbs = container.querySelector('#tab-bbs');
      const bbsList = container.querySelector('#bbs-list');

      const renderPosts = () => {
        bbsList.innerHTML = '';
        for (const p of posts) {
          const row = document.createElement('div');
          row.className = 'bbs-msg';
          const meta = document.createElement('div');
          meta.className = 'bbs-meta';
          meta.textContent = `[${p.date}] ${p.author} 说：`;
          const body = document.createElement('div');
          body.textContent = p.text;
          row.append(meta, body);
          bbsList.appendChild(row);
        }
      };

      tabOracle.addEventListener('click', () => {
        chiptune.playSfx('click');
        paneOracle.classList.remove('hidden');
        paneBbs.classList.add('hidden');
        tabOracle.classList.add('px-btn-primary');
        tabBbs.classList.remove('px-btn-primary');
      });

      tabBbs.addEventListener('click', () => {
        chiptune.playSfx('click');
        paneBbs.classList.remove('hidden');
        paneOracle.classList.add('hidden');
        tabBbs.classList.add('px-btn-primary');
        tabOracle.classList.remove('px-btn-primary');
        renderPosts();
      });

      container.querySelector('#btn-shake-slip').addEventListener('click', () => {
        chiptune.playSfx('oracle');
        const slip = SLIPS[Math.floor(Math.random() * SLIPS.length)];
        container.querySelector('#gk-rank').textContent = slip.rank;
        container.querySelector('#gk-title').textContent = slip.title;
        container.querySelector('#gk-yiji').textContent = `【宜】${slip.yi}  【忌】${slip.ji}`;
        container.querySelector('#gk-note').textContent = slip.note;
      });

      container.querySelector('#bbs-form').addEventListener('submit', (e) => {
        e.preventDefault();
        chiptune.playSfx('click');
        const author = container.querySelector('#bbs-author').value.trim();
        const text = container.querySelector('#bbs-text').value.trim();
        if (!author || !text) return;
        const today = new Date().toISOString().slice(0, 10);
        posts = [{ date: today, author, text }, ...posts].slice(0, 30);
        localStorage.setItem(BBS_KEY, JSON.stringify(posts));
        container.querySelector('#bbs-text').value = '';
        renderPosts();
      });
    },
  };
}
