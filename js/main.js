import { REALMS, ORACLE_SLIPS } from './realms.js';
import { ShaderBackground } from './shaderBg.js';
import { ParticleUniverse } from './particleEngine.js';
import { SoundscapeEngine } from './audioEngine.js';
import { fetchGitHubProfile } from './githubSync.js';

const GITHUB_USER = 'shanhai-code';
const PROFILE_STORAGE_KEY = 'shanhai_profile_custom_v1';
const DEFAULT_PROFILE = {
  name: '山海 · ShanHai',
  bio: '于山海之间写代码，在星辰之外造宇宙。探索前端图形、交互美学与无限可能。',
  tags: ['WebGL / Shaders', 'Creative Coding', '东方数字美学', 'Open Source'],
};

const FALLBACK_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' fill='%230c1422'/%3E%3Ccircle cx='60' cy='60' r='44' fill='none' stroke='%23e8c47c' stroke-width='2'/%3E%3Ctext x='60' y='69' text-anchor='middle' font-size='32' font-family='serif' fill='%23e8c47c'%3E%E5%B1%B1%E6%B5%B7%3C/text%3E%3C/svg%3E";

const bgCanvas = document.getElementById('bg-canvas');
const particleCanvas = document.getElementById('particle-canvas');
const introVeil = document.getElementById('intro-veil');

const shaderBg = new ShaderBackground(bgCanvas, REALMS[0]);
const universe = new ParticleUniverse(particleCanvas, REALMS);
const soundscape = new SoundscapeEngine(REALMS[0]);

let currentRealmIdx = 0;
let lastSwitchTime = 0;
let toastTimer = null;
let currentOracle = ORACLE_SLIPS[0];

// DOM 引用
const inscriptionEl = document.querySelector('.realm-inscription');
const realmIndexEl = document.getElementById('realm-index');
const realmEnEl = document.getElementById('realm-en');
const realmTitleEl = document.getElementById('realm-title');
const realmPoemEl = document.getElementById('realm-poem');
const dockItems = Array.from(document.querySelectorAll('.dock-item'));

const btnAudio = document.getElementById('btn-audio');
const waveCanvas = document.getElementById('wave-canvas');
const waveCtx = waveCanvas.getContext('2d');
const btnProfile = document.getElementById('btn-profile');
const btnCapture = document.getElementById('btn-capture');
const btnZen = document.getElementById('btn-zen');
const zenRestore = document.getElementById('zen-restore');
const toastEl = document.getElementById('toast');

// 名片抽屉 DOM
const drawerBackdrop = document.getElementById('drawer-backdrop');
const profileDrawer = document.getElementById('profile-drawer');
const btnCloseDrawer = document.getElementById('btn-close-drawer');
const profileAvatar = document.getElementById('profile-avatar');
const profileNameEl = document.getElementById('profile-name');
const profileBioEl = document.getElementById('profile-bio');
const profileTagsEl = document.getElementById('profile-tags');
const btnEditProfile = document.getElementById('btn-edit-profile');
const profileEditForm = document.getElementById('profile-edit-form');
const inputName = document.getElementById('input-name');
const inputBio = document.getElementById('input-bio');
const inputTags = document.getElementById('input-tags');
const btnResetProfile = document.getElementById('btn-reset-profile');
const statRepos = document.getElementById('stat-repos');
const statFollowers = document.getElementById('stat-followers');
const statStars = document.getElementById('stat-stars');
const repoListEl = document.getElementById('repo-list');

// 灵签弹窗 DOM
const btnOracle = document.getElementById('btn-oracle');
const oracleModal = document.getElementById('oracle-modal');
const oracleCard = oracleModal.querySelector('.oracle-card');
const btnCloseOracle = document.getElementById('btn-close-oracle');
const btnRedrawOracle = document.getElementById('btn-redraw-oracle');
const btnSaveOracle = document.getElementById('btn-save-oracle');
const oracleRankEl = document.getElementById('oracle-rank');
const oracleBeastEl = document.getElementById('oracle-beast');
const oracleTitleEl = document.getElementById('oracle-title');
const oraclePoemEl = document.getElementById('oracle-poem');
const oracleYiEl = document.getElementById('oracle-yi');
const oracleJiEl = document.getElementById('oracle-ji');
const oracleNoteEl = document.getElementById('oracle-note');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// 开场水墨序幕
function dismissIntro() {
  if (!introVeil.classList.contains('fade-out')) {
    introVeil.classList.add('fade-out');
  }
}
setTimeout(dismissIntro, 1500);
introVeil.addEventListener('click', dismissIntro);

// 意境切换
function switchRealm(idx) {
  const next = ((idx % REALMS.length) + REALMS.length) % REALMS.length;
  if (next === currentRealmIdx) return;
  currentRealmIdx = next;
  const realm = REALMS[next];

  shaderBg.setRealm(realm);
  universe.setRealm(next);
  soundscape.setRealm(realm);

  dockItems.forEach((btn, i) => btn.classList.toggle('active', i === next));

  inscriptionEl.classList.add('switching');
  setTimeout(() => {
    realmIndexEl.textContent = realm.index;
    realmEnEl.textContent = realm.en;
    realmTitleEl.textContent = realm.name;
    realmPoemEl.innerHTML = realm.poem.replace(/\n/g, '<br />');
    inscriptionEl.classList.remove('switching');
  }, 220);
}

dockItems.forEach((btn) => {
  btn.addEventListener('click', () => switchRealm(Number(btn.dataset.realm)));
});

// 滚轮切换意境（打开抽屉或弹窗时禁用）
window.addEventListener(
  'wheel',
  (e) => {
    if (!profileDrawer.classList.contains('hidden') || !oracleModal.classList.contains('hidden')) {
      return;
    }
    const now = performance.now();
    if (now - lastSwitchTime < 650) return;
    if (Math.abs(e.deltaY) > 22) {
      lastSwitchTime = now;
      switchRealm(currentRealmIdx + (e.deltaY > 0 ? 1 : -1));
    }
  },
  { passive: true }
);

// 指针交互（移动 + 轻点涟漪奏音 + 长按聚灵绽放）
let downPos = { x: 0, y: 0, time: 0 };

particleCanvas.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY, time: performance.now() };
  universe.onPointerMove(e.clientX, e.clientY);
  universe.startHold(e.clientX, e.clientY);
});

window.addEventListener('pointermove', (e) => {
  const nx = e.clientX / Math.max(window.innerWidth, 1);
  const ny = e.clientY / Math.max(window.innerHeight, 1);
  shaderBg.setPointer(nx, ny);
  universe.onPointerMove(e.clientX, e.clientY);
});

window.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  const elapsed = performance.now() - downPos.time;
  const wasClick = e.target === particleCanvas && moved < 14 && elapsed < 280;
  const didBurst = universe.endHold(e.clientX, e.clientY, wasClick);

  if (didBurst) {
    soundscape.releaseBurst();
  } else if (wasClick) {
    soundscape.playPluck(
      e.clientX / Math.max(window.innerWidth, 1),
      e.clientY / Math.max(window.innerHeight, 1)
    );
  }
});

particleCanvas.addEventListener('pointerleave', () => universe.onPointerLeave());

// 音景开关与顶部迷你声波
btnAudio.addEventListener('click', () => {
  const on = soundscape.toggle();
  btnAudio.classList.toggle('active', on);
  showToast(on ? '听澜已启 · 轻点画布可奏五音' : '听澜已歇');
});

function drawMiniWave(t) {
  const w = waveCanvas.width;
  const h = waveCanvas.height;
  waveCtx.clearRect(0, 0, w, h);
  waveCtx.strokeStyle = soundscape.enabled ? '#e8c47c' : 'rgba(244, 240, 232, 0.55)';
  waveCtx.lineWidth = 1.5;
  waveCtx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const amp = soundscape.enabled ? Math.sin(x * 0.35 + t * 5.5) * 4.2 : 0.4;
    const y = h * 0.5 + amp;
    if (x === 0) waveCtx.moveTo(x, y);
    else waveCtx.lineTo(x, y);
  }
  waveCtx.stroke();
}

// 留影导出壁纸
btnCapture.addEventListener('click', () => {
  universe.exportWallpaper(bgCanvas, REALMS[currentRealmIdx]);
  showToast('已导出带朱砂印章的高清壁纸');
});

// 禅境模式
function toggleZen(force) {
  const next = typeof force === 'boolean' ? force : !document.body.classList.contains('zen-mode');
  document.body.classList.toggle('zen-mode', next);
  btnZen.classList.toggle('active', next);
}

btnZen.addEventListener('click', () => toggleZen());
zenRestore.addEventListener('click', () => toggleZen(false));

// 个人名片逻辑
profileAvatar.addEventListener('error', () => {
  profileAvatar.src = FALLBACK_AVATAR;
});

function loadCustomProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    return raw ? { ...DEFAULT_PROFILE, ...JSON.parse(raw) } : { ...DEFAULT_PROFILE };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

function renderProfileInfo(profile) {
  profileNameEl.textContent = profile.name;
  profileBioEl.textContent = profile.bio;
  profileTagsEl.innerHTML = '';
  for (const tag of profile.tags) {
    const span = document.createElement('span');
    span.className = 'tag-chip';
    span.textContent = tag;
    profileTagsEl.appendChild(span);
  }
}

let customProfile = loadCustomProfile();
renderProfileInfo(customProfile);

let githubLoaded = false;
async function openProfileDrawer() {
  drawerBackdrop.classList.remove('hidden');
  profileDrawer.classList.remove('hidden');
  profileDrawer.setAttribute('aria-hidden', 'false');

  if (!githubLoaded) {
    githubLoaded = true;
    const gh = await fetchGitHubProfile(GITHUB_USER);
    if (gh.avatar) profileAvatar.src = gh.avatar;
    statRepos.textContent = String(gh.publicRepos);
    statFollowers.textContent = String(gh.followers);
    statStars.textContent = String(gh.totalStars);

    repoListEl.innerHTML = '';
    if (gh.repos.length > 0) {
      for (const r of gh.repos) {
        const a = document.createElement('a');
        a.className = 'repo-card';
        a.href = r.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        const top = document.createElement('div');
        top.className = 'repo-top';
        const nameSpan = document.createElement('span');
        nameSpan.className = 'repo-name';
        nameSpan.textContent = r.name;
        const starSpan = document.createElement('span');
        starSpan.className = 'repo-star';
        starSpan.textContent = `★ ${r.stars} · ${r.lang}`;
        top.append(nameSpan, starSpan);

        const desc = document.createElement('p');
        desc.className = 'repo-desc';
        desc.textContent = r.desc;

        a.append(top, desc);
        repoListEl.appendChild(a);
      }
    } else {
      const empty = document.createElement('div');
      empty.className = 'repo-empty';
      empty.textContent = '山海初辟，新章待书 —— 欢迎访问我的 GitHub 主页。';
      repoListEl.appendChild(empty);
    }
  }
}

function closeProfileDrawer() {
  drawerBackdrop.classList.add('hidden');
  profileDrawer.classList.add('hidden');
  profileDrawer.setAttribute('aria-hidden', 'true');
  profileEditForm.classList.add('hidden');
}

btnProfile.addEventListener('click', openProfileDrawer);
btnCloseDrawer.addEventListener('click', closeProfileDrawer);
drawerBackdrop.addEventListener('click', closeProfileDrawer);

btnEditProfile.addEventListener('click', () => {
  const isHidden = profileEditForm.classList.toggle('hidden');
  if (!isHidden) {
    inputName.value = customProfile.name;
    inputBio.value = customProfile.bio;
    inputTags.value = customProfile.tags.join(', ');
  }
});

profileEditForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = inputName.value.trim() || DEFAULT_PROFILE.name;
  const bio = inputBio.value.trim() || DEFAULT_PROFILE.bio;
  const tags = inputTags.value
    .split(/[,，]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  customProfile = { name, bio, tags: tags.length ? tags : DEFAULT_PROFILE.tags };
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(customProfile));
  renderProfileInfo(customProfile);
  profileEditForm.classList.add('hidden');
  showToast('名片已保存至本地浏览器');
});

btnResetProfile.addEventListener('click', () => {
  localStorage.removeItem(PROFILE_STORAGE_KEY);
  customProfile = { ...DEFAULT_PROFILE };
  renderProfileInfo(customProfile);
  profileEditForm.classList.add('hidden');
  showToast('已恢复默认山海名片');
});

// 山海灵签逻辑
function pickRandomSlip() {
  const candidates = ORACLE_SLIPS.filter((s) => s !== currentOracle);
  currentOracle = candidates[Math.floor(Math.random() * candidates.length)];
  oracleRankEl.textContent = currentOracle.rank;
  oracleBeastEl.textContent = currentOracle.beast;
  oracleTitleEl.textContent = currentOracle.title;
  oraclePoemEl.innerHTML = currentOracle.poem.replace(/\n/g, '<br />');
  oracleYiEl.textContent = currentOracle.yi;
  oracleJiEl.textContent = currentOracle.ji;
  oracleNoteEl.textContent = `今日灵感：${currentOracle.note}`;
}

function openOracleModal() {
  pickRandomSlip();
  oracleModal.classList.remove('hidden');
}

function closeOracleModal() {
  oracleModal.classList.add('hidden');
}

btnOracle.addEventListener('click', openOracleModal);
btnCloseOracle.addEventListener('click', closeOracleModal);
oracleModal.addEventListener('click', (e) => {
  if (e.target === oracleModal) closeOracleModal();
});

btnRedrawOracle.addEventListener('click', () => {
  oracleCard.classList.remove('shaking');
  void oracleCard.offsetWidth;
  oracleCard.classList.add('shaking');
  setTimeout(pickRandomSlip, 220);
});

btnSaveOracle.addEventListener('click', () => {
  const c = document.createElement('canvas');
  c.width = 720;
  c.height = 1040;
  const ctx = c.getContext('2d');

  // 黑金宣纸背景
  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, '#121826');
  grad.addColorStop(1, '#080b12');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  ctx.strokeStyle = 'rgba(232, 196, 124, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, c.width - 64, c.height - 64);
  ctx.strokeStyle = 'rgba(232, 196, 124, 0.16)';
  ctx.strokeRect(44, 44, c.width - 88, c.height - 88);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#c94038';
  ctx.fillRect(c.width / 2 - 58, 92, 116, 40);
  ctx.fillStyle = '#fff6ea';
  ctx.font = 'bold 20px "Songti SC", serif';
  ctx.fillText(currentOracle.rank, c.width / 2, 119);

  ctx.fillStyle = '#e8c47c';
  ctx.font = '22px "Songti SC", serif';
  ctx.fillText(currentOracle.beast, c.width / 2, 182);

  ctx.fillStyle = '#f4f0e8';
  ctx.font = 'bold 58px "Songti SC", serif';
  ctx.fillText(currentOracle.title, c.width / 2, 286);

  ctx.fillStyle = 'rgba(244, 240, 232, 0.85)';
  ctx.font = '28px "Songti SC", serif';
  const lines = currentOracle.poem.split('\n');
  lines.forEach((line, idx) => ctx.fillText(line, c.width / 2, 390 + idx * 54));

  ctx.fillStyle = '#7ee3b8';
  ctx.font = '22px sans-serif';
  ctx.fillText(`【宜】 ${currentOracle.yi}`, c.width / 2, 590);
  ctx.fillStyle = '#f08a82';
  ctx.fillText(`【忌】 ${currentOracle.ji}`, c.width / 2, 640);

  ctx.fillStyle = 'rgba(244, 240, 232, 0.65)';
  ctx.font = '20px sans-serif';
  const note = currentOracle.note;
  ctx.fillText(note.slice(0, 18), c.width / 2, 740);
  if (note.length > 18) ctx.fillText(note.slice(18), c.width / 2, 774);

  ctx.fillStyle = 'rgba(232, 196, 124, 0.6)';
  ctx.font = '18px Consolas, monospace';
  ctx.fillText('SHANHAI-CODE.GITHUB.IO · 山海灵签', c.width / 2, 950);

  const a = document.createElement('a');
  a.download = `shanhai-oracle-${currentOracle.title}.png`;
  a.href = c.toDataURL('image/png');
  a.click();
  showToast('山海灵签已保存为图片');
});

// 键盘快捷键
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;

  if (e.key >= '1' && e.key <= '4') {
    switchRealm(Number(e.key) - 1);
  } else if (e.key === 'ArrowRight') {
    switchRealm(currentRealmIdx + 1);
  } else if (e.key === 'ArrowLeft') {
    switchRealm(currentRealmIdx - 1);
  } else if (e.key.toLowerCase() === 'm') {
    btnAudio.click();
  } else if (e.key.toLowerCase() === 'p') {
    if (profileDrawer.classList.contains('hidden')) openProfileDrawer();
    else closeProfileDrawer();
  } else if (e.key.toLowerCase() === 'k') {
    if (oracleModal.classList.contains('hidden')) openOracleModal();
    else closeOracleModal();
  } else if (e.key.toLowerCase() === 's') {
    btnCapture.click();
  } else if (e.key.toLowerCase() === 'h') {
    toggleZen();
  } else if (e.key === 'Escape') {
    closeOracleModal();
    closeProfileDrawer();
    toggleZen(false);
  }
});

// 窗口尺寸响应
window.addEventListener('resize', () => {
  shaderBg.resize(window.innerWidth, window.innerHeight);
  universe.resize(window.innerWidth, window.innerHeight);
});

// 主渲染循环
let prevTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  shaderBg.render(dt);
  universe.render(dt);
  drawMiniWave(now / 1000);

  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
