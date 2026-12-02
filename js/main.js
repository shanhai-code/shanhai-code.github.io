import { SEAL_ICON, PixelWallpaper, drawPixelMatrix } from './pixelArt.js';
import { ChiptuneEngine } from './chiptune.js';
import { WindowManager } from './windowManager.js';
import { createProfileApp } from './apps/profileApp.js';
import { createPetApp } from './apps/petApp.js';
import { createPaintApp } from './apps/paintApp.js';
import { createMusicApp } from './apps/musicApp.js';
import { createGameApp } from './apps/gameApp.js';
import { createGuestbookApp } from './apps/guestbookApp.js';

const THEME_KEY = 'shanhai2000_theme_v1';

// BIOS 开机屏
const bootScreen = document.getElementById('boot-screen');
const dismissBoot = () => {
  if (!bootScreen.classList.contains('fade-out')) {
    bootScreen.classList.add('fade-out');
  }
};
setTimeout(dismissBoot, 1100);
bootScreen.addEventListener('click', dismissBoot);
window.addEventListener('keydown', dismissBoot, { once: true });

// 核心引擎初始化
const wallpaperCanvas = document.getElementById('wallpaper-canvas');
const wallpaper = new PixelWallpaper(wallpaperCanvas);
const chiptune = new ChiptuneEngine();
const winMgr = new WindowManager(
  document.getElementById('window-layer'),
  document.getElementById('taskbar-tasks'),
  chiptune
);

// 开始菜单朱砂印章小图标
drawPixelMatrix(document.getElementById('start-seal-canvas'), SEAL_ICON.matrix, SEAL_ICON.palette, 1);

// 注册 6 大千禧像素应用
const apps = [
  createProfileApp(chiptune),
  createPetApp(chiptune),
  createPaintApp(chiptune, wallpaper),
  createMusicApp(chiptune),
  createGameApp(chiptune),
  createGuestbookApp(chiptune),
];

const desktopIconsEl = document.getElementById('desktop-icons');
const startAppListEl = document.getElementById('start-app-list');

apps.forEach((app) => {
  winMgr.registerApp(app);

  // 桌面像素图标
  const iconBtn = document.createElement('button');
  iconBtn.type = 'button';
  iconBtn.className = 'desktop-icon';
  const c = document.createElement('canvas');
  drawPixelMatrix(c, app.icon.matrix, app.icon.palette, 2);
  const label = document.createElement('span');
  label.textContent = `${app.shortTitle}.exe`;
  iconBtn.append(c, label);

  iconBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    chiptune.playSfx('click');
    desktopIconsEl.querySelectorAll('.desktop-icon').forEach((b) => b.classList.remove('selected'));
    iconBtn.classList.add('selected');
    winMgr.openApp(app.id);
  });
  desktopIconsEl.appendChild(iconBtn);

  // 开始菜单程序项
  const menuItem = document.createElement('button');
  menuItem.type = 'button';
  menuItem.className = 'start-item';
  const mc = document.createElement('canvas');
  drawPixelMatrix(mc, app.icon.matrix, app.icon.palette, 1);
  const mLabel = document.createElement('span');
  mLabel.textContent = `${app.shortTitle}.exe`;
  menuItem.append(mc, mLabel);
  menuItem.addEventListener('click', () => {
    chiptune.playSfx('click');
    closeStartMenu();
    winMgr.openApp(app.id);
  });
  startAppListEl.appendChild(menuItem);
});

// 开始菜单与托盘交互
const startMenu = document.getElementById('start-menu');
const btnStart = document.getElementById('btn-start');
const trayPopup = document.getElementById('tray-popup');

function closeStartMenu() {
  startMenu.classList.add('hidden');
  btnStart.classList.remove('open');
  btnStart.setAttribute('aria-expanded', 'false');
}

btnStart.addEventListener('click', (e) => {
  e.stopPropagation();
  chiptune.playSfx('click');
  const hidden = startMenu.classList.toggle('hidden');
  btnStart.classList.toggle('open', !hidden);
  btnStart.setAttribute('aria-expanded', String(!hidden));
  trayPopup.classList.add('hidden');
});

document.getElementById('btn-modem').addEventListener('click', (e) => {
  e.stopPropagation();
  chiptune.playSfx('click');
  trayPopup.classList.toggle('hidden');
  closeStartMenu();
});

const btnMute = document.getElementById('btn-mute');
const muteIcon = document.getElementById('mute-icon');
btnMute.addEventListener('click', () => {
  const muted = chiptune.toggleMute();
  muteIcon.textContent = muted ? '✕' : '♪';
});

document.addEventListener('click', (e) => {
  if (!startMenu.contains(e.target) && e.target !== btnStart) closeStartMenu();
  if (!trayPopup.contains(e.target) && !document.getElementById('btn-modem').contains(e.target)) {
    trayPopup.classList.add('hidden');
  }
});

// 三套情怀主题切换
function applyTheme(theme) {
  document.body.dataset.theme = theme;
  wallpaper.setTheme(theme);
  localStorage.setItem(THEME_KEY, theme);
}

const savedTheme = localStorage.getItem(THEME_KEY);
if (savedTheme && ['celadon', 'temple', 'lcd'].includes(savedTheme)) {
  applyTheme(savedTheme);
}

document.querySelectorAll('[data-theme-set]').forEach((btn) => {
  btn.addEventListener('click', () => {
    chiptune.playSfx('click');
    applyTheme(btn.dataset.themeSet);
    closeStartMenu();
  });
});

document.getElementById('btn-toggle-crt').addEventListener('click', () => {
  chiptune.playSfx('click');
  document.getElementById('crt-overlay').classList.toggle('off');
  closeStartMenu();
});

document.getElementById('btn-reset-layout').addEventListener('click', () => {
  chiptune.playSfx('click');
  winMgr.resetLayout();
  closeStartMenu();
});

// 实时复古时钟
const clockEl = document.getElementById('tray-clock');
function updateClock() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  clockEl.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
updateClock();
setInterval(updateClock, 1000);

// 窗口尺寸适配 & 像素壁纸主循环
window.addEventListener('resize', () => wallpaper.resize());

let prev = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  wallpaper.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 默认打开核心窗口：桌面端双开「山海名帖」+「电子神兽」，移动端开「山海名帖」
winMgr.openApp('profile');
if (window.innerWidth >= 820) {
  winMgr.openApp('pet');
  winMgr.focusWindow('profile');
}
