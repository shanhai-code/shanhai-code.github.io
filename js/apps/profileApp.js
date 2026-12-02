import { APP_ICONS, drawPixelMatrix } from '../pixelArt.js';

const VISITOR_KEY = 'shanhai2000_visitors_v1';
const GH_CACHE_KEY = 'shanhai2000_gh_cache_v1';

async function loadGitHubData() {
  try {
    const cached = sessionStorage.getItem(GH_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Date.now() - parsed.ts < 600000) return parsed.data;
    }
    const [uRes, rRes] = await Promise.all([
      fetch('https://api.github.com/users/shanhai-code'),
      fetch('https://api.github.com/users/shanhai-code/repos?sort=updated&per_page=4'),
    ]);
    if (!uRes.ok) throw new Error('GH error');
    const user = await uRes.json();
    const repos = rRes.ok ? await rRes.json() : [];
    const data = {
      publicRepos: user.public_repos ?? 1,
      followers: user.followers ?? 0,
      repos: Array.isArray(repos) ? repos : [],
    };
    sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify({ ts: Date.now(), data }));
    return data;
  } catch {
    return { publicRepos: 1, followers: 0, repos: [] };
  }
}

export function createProfileApp(chiptune) {
  return {
    id: 'profile',
    title: '山海名帖.exe — 站长档案',
    shortTitle: '山海名帖',
    icon: APP_ICONS.profile,
    width: 430,
    x: 118,
    y: 24,
    mount(container) {
      let visits = Number(localStorage.getItem(VISITOR_KEY) || 2000) + 1;
      localStorage.setItem(VISITOR_KEY, String(visits));
      const visitText = String(visits).padStart(6, '0');

      container.innerHTML = `
        <div class="marquee-wrap">
          <div class="marquee-track">★ 欢迎光临 shanhai-code 的千禧数字小屋 ★ 纯手工硬边像素打造 ★ 推荐分辨率 1024×768 ★ 祝您网上冲浪愉快！</div>
        </div>
        <div class="profile-grid">
          <div class="px-inset avatar-box">
            <canvas id="profile-px-avatar" width="64" height="64"></canvas>
            <div style="font-size:11px;color:var(--win-muted);">第几位有缘人</div>
            <div class="counter-box">${visitText}</div>
          </div>
          <div class="px-inset" style="padding:8px;">
            <div style="font-weight:bold;font-size:14px;color:var(--accent);margin-bottom:4px;">站长：山海 (shanhai-code)</div>
            <div style="font-size:12px;margin-bottom:8px;">坐标：数字东海 · 2000年号机<br/>格言：于像素方寸间，造山海大宇宙。</div>
            <div class="stat-row"><span class="stat-label">代码力</span><div class="px-meter"><div class="px-meter-fill" style="width:95%"></div></div><span>95</span></div>
            <div class="stat-row"><span class="stat-label">审美力</span><div class="px-meter"><div class="px-meter-fill" style="width:92%"></div></div><span>92</span></div>
            <div class="stat-row"><span class="stat-label">摸鱼值</span><div class="px-meter"><div class="px-meter-fill" style="width:88%"></div></div><span>88</span></div>
            <div class="stat-row"><span class="stat-label">脑洞度</span><div class="px-meter"><div class="px-meter-fill" style="width:99%"></div></div><span>99</span></div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:bold;">▼ GitHub 实时星图 (<span id="gh-repo-count">--</span> 仓库)</span>
          <a class="px-btn" href="https://github.com/shanhai-code" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">访问 GitHub 主页 ↗</a>
        </div>
        <div id="gh-repo-list" class="px-inset repo-box">正在拨号连接 GitHub...</div>
      `;

      const avatarCanvas = container.querySelector('#profile-px-avatar');
      drawPixelMatrix(avatarCanvas, APP_ICONS.pet.matrix, APP_ICONS.pet.palette, 4);

      container.querySelector('a.px-btn').addEventListener('click', () => chiptune.playSfx('click'));

      loadGitHubData().then((gh) => {
        const countEl = container.querySelector('#gh-repo-count');
        const listEl = container.querySelector('#gh-repo-list');
        if (!countEl || !listEl) return;
        countEl.textContent = String(gh.publicRepos);
        listEl.innerHTML = '';
        if (gh.repos.length === 0) {
          listEl.textContent = '山海初辟，新章待书 —— 欢迎访问 GitHub。';
          return;
        }
        for (const r of gh.repos) {
          const a = document.createElement('a');
          a.className = 'repo-row';
          a.href = r.html_url;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const left = document.createElement('span');
          left.textContent = `📁 ${r.name}`;
          const right = document.createElement('span');
          right.textContent = `★${r.stargazers_count || 0}`;
          a.append(left, right);
          listEl.appendChild(a);
        }
      });
    },
  };
}
