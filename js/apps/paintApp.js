import { APP_ICONS } from '../pixelArt.js';

const PALETTE = [
  '#c8372d', '#d94f70', '#f2c14e', '#1e8f8a',
  '#4fd1c5', '#2d6a4f', '#141414', '#f6eedb',
  '#d4a243', '#274690', '#6d3b2e', 'ERASE',
];

const PRESETS = {
  lantern: {
    palette: { R: '#c8372d', Y: '#ffd166', K: '#1a1210', W: '#fff2cc' },
    rows: [
      '.......KK.......',
      '......YYYY......',
      '....RRRRRRRR....',
      '...RRRRYYRRRR...',
      '..RRRRYYYYRRRR..',
      '..RRRYYWWYYRRR..',
      '..RRRYYWWYYRRR..',
      '..RRRRYYYYRRRR..',
      '...RRRRYYRRRR...',
      '....RRRRRRRR....',
      '......YYYY......',
      '.......YY.......',
      '......R..R......',
      '......Y..Y......',
      '................',
      '................',
    ],
  },
  taiji: {
    palette: { K: '#141414', W: '#f6eedb', G: '#d4a243' },
    rows: [
      '.....GGGGGG.....',
      '...GGWWWWKKGG...',
      '..GWWWWWWKKKKG..',
      '.GWWWWWWKKKKKKG.',
      '.GWWWWKKWWKKKKG.',
      'GWWWWWKKWWKKKKKG',
      'GWWWWWWWWKKKKKKG',
      'GWWWWWWWWKKKKKKG',
      'GWWWWWWWWKKKKKKG',
      'GWWWWWWKKKKWWWWG',
      '.GWWWWWWKKWWWWG.',
      '.GWWWWWWWWWWWWG.',
      '..GWWWWWWWWWWG..',
      '...GGWWWWWWGG...',
      '.....GGGGGG.....',
      '................',
    ],
  },
  cat: {
    palette: { W: '#fff8ee', R: '#c8372d', Y: '#ffd166', K: '#1c1c1c', P: '#f28482' },
    rows: [
      '................',
      '..KK........KK..',
      '.KWWK......KWWK.',
      '.KWWWKWWWWKWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWKWWWWWWKWWK.',
      '.KWWWWPPPPWWWWK.',
      '..KWWWWWWWWWWK..',
      '..KRRRRYYRRRRK..',
      '.KWWWWYYYYWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '.KWWWWWWWWWWWWK.',
      '..KWWWWWWWWWWK..',
      '...KKK....KKK...',
      '................',
      '................',
    ],
  },
};

export function createPaintApp(chiptune, wallpaper) {
  return {
    id: 'paint',
    title: '像素丹青.exe — 16×16 画板',
    shortTitle: '像素丹青',
    icon: APP_ICONS.paint,
    width: 440,
    x: 170,
    y: 52,
    mount(container) {
      const GRID = 16;
      const CELL = 14;
      const pixels = Array.from({ length: GRID }, () => Array(GRID).fill('#122024'));
      let currentColor = '#c8372d';
      let showGrid = true;
      let drawing = false;

      container.innerHTML = `
        <div class="paint-layout">
          <div class="paint-canvas-wrap">
            <canvas id="paint-grid-canvas" width="${GRID * CELL}" height="${GRID * CELL}"></canvas>
          </div>
          <div class="paint-tools">
            <div style="font-weight:bold;font-size:12px;">传统中国色盘：</div>
            <div id="paint-palette" class="palette-grid"></div>
            <div style="font-weight:bold;font-size:12px;margin-top:4px;">快捷模板：</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
              <button class="px-btn" data-preset="lantern" type="button">🏮 红灯笼</button>
              <button class="px-btn" data-preset="taiji" type="button">☯ 太极图</button>
              <button class="px-btn" data-preset="cat" type="button">🐱 招财猫</button>
              <button id="btn-paint-clear" class="px-btn" type="button">🗑 清空</button>
            </div>
            <button id="btn-toggle-grid" class="px-btn" type="button">⊞ 开关网格线</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap;">
          <button id="btn-set-wall" class="px-btn px-btn-primary" type="button">★ 设为桌面壁纸</button>
          <button id="btn-restore-wall" class="px-btn" type="button">↺ 恢复山海夜景</button>
          <button id="btn-export-png" class="px-btn" type="button">💾 导出 PNG</button>
        </div>
      `;

      const canvas = container.querySelector('#paint-grid-canvas');
      const ctx = canvas.getContext('2d');
      const paletteEl = container.querySelector('#paint-palette');

      const render = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            ctx.fillStyle = pixels[y][x];
            ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
          }
        }
        if (showGrid) {
          ctx.strokeStyle = 'rgba(255,255,255,0.16)';
          ctx.lineWidth = 1;
          for (let i = 0; i <= GRID; i++) {
            ctx.beginPath();
            ctx.moveTo(i * CELL + 0.5, 0);
            ctx.lineTo(i * CELL + 0.5, canvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * CELL + 0.5);
            ctx.lineTo(canvas.width, i * CELL + 0.5);
            ctx.stroke();
          }
        }
      };

      const loadPreset = (key) => {
        const pre = PRESETS[key];
        if (!pre) return;
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            const ch = pre.rows[y][x];
            pixels[y][x] = ch === '.' ? '#122024' : pre.palette[ch] || '#122024';
          }
        }
        render();
      };

      PALETTE.forEach((col, i) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `color-cell${i === 0 ? ' active' : ''}`;
        if (col === 'ERASE') {
          cell.textContent = '擦';
          cell.style.background = '#e5e5e5';
          cell.style.fontSize = '10px';
        } else {
          cell.style.background = col;
        }
        cell.addEventListener('click', () => {
          chiptune.playSfx('click');
          currentColor = col === 'ERASE' ? '#122024' : col;
          paletteEl.querySelectorAll('.color-cell').forEach((b) => b.classList.remove('active'));
          cell.classList.add('active');
        });
        paletteEl.appendChild(cell);
      });

      const paintAt = (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = Math.floor(((e.clientX - rect.left) / rect.width) * GRID);
        const y = Math.floor(((e.clientY - rect.top) / rect.height) * GRID);
        if (x >= 0 && x < GRID && y >= 0 && y < GRID) {
          pixels[y][x] = currentColor;
          render();
        }
      };

      canvas.addEventListener('pointerdown', (e) => {
        drawing = true;
        canvas.setPointerCapture(e.pointerId);
        paintAt(e);
      });
      canvas.addEventListener('pointermove', (e) => {
        if (drawing) paintAt(e);
      });
      canvas.addEventListener('pointerup', () => (drawing = false));

      container.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          chiptune.playSfx('click');
          loadPreset(btn.dataset.preset);
        });
      });

      container.querySelector('#btn-paint-clear').addEventListener('click', () => {
        chiptune.playSfx('click');
        for (let y = 0; y < GRID; y++) pixels[y].fill('#122024');
        render();
      });

      container.querySelector('#btn-toggle-grid').addEventListener('click', () => {
        chiptune.playSfx('click');
        showGrid = !showGrid;
        render();
      });

      container.querySelector('#btn-set-wall').addEventListener('click', () => {
        chiptune.playSfx('oracle');
        const tile = document.createElement('canvas');
        tile.width = GRID * 2;
        tile.height = GRID * 2;
        const tctx = tile.getContext('2d');
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            tctx.fillStyle = pixels[y][x];
            tctx.fillRect(x * 2, y * 2, 2, 2);
          }
        }
        wallpaper.setCustomTile(tile);
      });

      container.querySelector('#btn-restore-wall').addEventListener('click', () => {
        chiptune.playSfx('click');
        wallpaper.setCustomTile(null);
      });

      container.querySelector('#btn-export-png').addEventListener('click', () => {
        chiptune.playSfx('click');
        const out = document.createElement('canvas');
        out.width = 256;
        out.height = 256;
        const octx = out.getContext('2d');
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            octx.fillStyle = pixels[y][x];
            octx.fillRect(x * 16, y * 16, 16, 16);
          }
        }
        const a = document.createElement('a');
        a.download = 'shanhai-pixel-art.png';
        a.href = out.toDataURL('image/png');
        a.click();
      });

      loadPreset('lantern');
    },
  };
}
