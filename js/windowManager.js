import { drawPixelMatrix } from './pixelArt.js';

export class WindowManager {
  constructor(layerEl, taskListEl, chiptune) {
    this.layerEl = layerEl;
    this.taskListEl = taskListEl;
    this.chiptune = chiptune;
    this.apps = new Map();
    this.windows = new Map();
    this.topZ = 20;
  }

  registerApp(appDef) {
    this.apps.set(appDef.id, appDef);
  }

  openApp(id) {
    const existing = this.windows.get(id);
    if (existing) {
      existing.minimized = false;
      existing.el.classList.remove('hidden');
      this.focusWindow(id);
      this._renderTaskbar();
      return;
    }

    const app = this.apps.get(id);
    if (!app) return;

    const winEl = document.createElement('article');
    winEl.className = 'px-window';
    winEl.dataset.appId = id;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(app.width || 400, vw - 16);
    const left = Math.max(8, Math.min(app.x ?? 120, vw - width - 8));
    const top = Math.max(8, Math.min(app.y ?? 36, vh - 240));

    winEl.style.width = `${width}px`;
    winEl.style.left = `${left}px`;
    winEl.style.top = `${top}px`;

    // 标题栏
    const titlebar = document.createElement('header');
    titlebar.className = 'win-titlebar';

    const titleLeft = document.createElement('div');
    titleLeft.className = 'win-title-left';
    const iconCanvas = document.createElement('canvas');
    drawPixelMatrix(iconCanvas, app.icon.matrix, app.icon.palette, 1);
    const titleSpan = document.createElement('span');
    titleSpan.className = 'win-title-text';
    titleSpan.textContent = app.title;
    titleLeft.append(iconCanvas, titleSpan);

    const ctrls = document.createElement('div');
    ctrls.className = 'win-controls';
    const btnMin = this._ctrlBtn('_', '最小化', () => this.minimizeWindow(id));
    const btnMax = this._ctrlBtn('□', '最大化/还原', () => this.toggleMaximize(id));
    const btnClose = this._ctrlBtn('×', '关闭', () => this.closeWindow(id));
    ctrls.append(btnMin, btnMax, btnClose);

    titlebar.append(titleLeft, ctrls);

    const body = document.createElement('div');
    body.className = 'win-body';

    winEl.append(titlebar, body);
    this.layerEl.appendChild(winEl);

    const record = {
      id,
      app,
      el: winEl,
      body,
      minimized: false,
      maximized: false,
      cleanup: null,
    };
    this.windows.set(id, record);

    // 挂载应用内容
    const cleanup = app.mount(body, {
      close: () => this.closeWindow(id),
      focus: () => this.focusWindow(id),
    });
    if (typeof cleanup === 'function') record.cleanup = cleanup;

    this._bindDrag(winEl, titlebar, id);
    winEl.addEventListener('pointerdown', () => this.focusWindow(id));

    this.focusWindow(id);
    this._renderTaskbar();
  }

  _ctrlBtn(label, title, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'px-btn win-ctrl-btn';
    btn.title = title;
    btn.textContent = label;
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.chiptune.playSfx('click');
      onClick();
    });
    return btn;
  }

  _bindDrag(winEl, titlebar, id) {
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let origLeft = 0;
    let origTop = 0;

    titlebar.addEventListener('pointerdown', (e) => {
      const rec = this.windows.get(id);
      if (!rec || rec.maximized) return;
      dragging = true;
      startX = e.clientX;
      startY = e.clientY;
      origLeft = parseFloat(winEl.style.left) || 0;
      origTop = parseFloat(winEl.style.top) || 0;
      titlebar.setPointerCapture(e.pointerId);
      this.focusWindow(id);
    });

    titlebar.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const maxX = Math.max(0, window.innerWidth - 80);
      const maxY = Math.max(0, window.innerHeight - 68);
      const nx = Math.max(-winEl.offsetWidth + 80, Math.min(maxX, origLeft + dx));
      const ny = Math.max(0, Math.min(maxY, origTop + dy));
      winEl.style.left = `${nx}px`;
      winEl.style.top = `${ny}px`;
    });

    titlebar.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  focusWindow(id) {
    this.topZ++;
    for (const [wid, rec] of this.windows) {
      if (wid === id) {
        rec.el.style.zIndex = String(this.topZ);
        rec.el.classList.add('active');
      } else {
        rec.el.classList.remove('active');
      }
    }
    this._renderTaskbar();
  }

  minimizeWindow(id) {
    const rec = this.windows.get(id);
    if (!rec) return;
    rec.minimized = true;
    rec.el.classList.add('hidden');
    rec.el.classList.remove('active');
    this._renderTaskbar();
  }

  toggleMaximize(id) {
    const rec = this.windows.get(id);
    if (!rec) return;
    rec.maximized = !rec.maximized;
    rec.el.classList.toggle('maximized', rec.maximized);
    this.focusWindow(id);
  }

  closeWindow(id) {
    const rec = this.windows.get(id);
    if (!rec) return;
    if (rec.cleanup) rec.cleanup();
    rec.el.remove();
    this.windows.delete(id);
    this._renderTaskbar();
  }

  resetLayout() {
    let offset = 0;
    for (const [, rec] of this.windows) {
      rec.minimized = false;
      rec.maximized = false;
      rec.el.classList.remove('hidden', 'maximized');
      rec.el.style.left = `${Math.min(window.innerWidth - 300, 110 + offset * 28)}px`;
      rec.el.style.top = `${22 + offset * 28}px`;
      offset++;
    }
    this._renderTaskbar();
  }

  _renderTaskbar() {
    this.taskListEl.innerHTML = '';
    for (const [id, rec] of this.windows) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = !rec.minimized && rec.el.classList.contains('active');
      btn.className = `task-btn${isActive ? ' active' : ''}`;

      const icon = document.createElement('canvas');
      drawPixelMatrix(icon, rec.app.icon.matrix, rec.app.icon.palette, 1);
      const span = document.createElement('span');
      span.textContent = rec.app.shortTitle || rec.app.title;
      btn.append(icon, span);

      btn.addEventListener('click', () => {
        this.chiptune.playSfx('click');
        if (rec.minimized) {
          rec.minimized = false;
          rec.el.classList.remove('hidden');
          this.focusWindow(id);
        } else if (isActive) {
          this.minimizeWindow(id);
        } else {
          this.focusWindow(id);
        }
      });

      this.taskListEl.appendChild(btn);
    }
  }
}
