export function drawPixelMatrix(canvas, matrix, palette, scale = 2) {
  const rows = matrix.length;
  const cols = matrix[0].length;
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < rows; y++) {
    const row = matrix[y];
    for (let x = 0; x < cols; x++) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

export const SEAL_ICON = {
  palette: { R: '#c8372d', W: '#fff4dc', D: '#781711' },
  matrix: [
    '................',
    '.RRRRRRRRRRRRRR.',
    '.RWWWWWWWWWWWWR.',
    '.RWWRRRRRRRRWRR.',
    '.RWRWWWWWWWWWRR.',
    '.RWRRWWWRRWWWRR.',
    '.RWRRWWWRRWWWRR.',
    '.RWRWWWWWWWWWRR.',
    '.RWRRWWWRRWWWRR.',
    '.RWRWWWWWWWWWRR.',
    '.RWWRRRRRRRRWRR.',
    '.RWWWWWWWWWWWWR.',
    '.RRRRRRRRRRRRRR.',
    '.DDDDDDDDDDDDDD.',
    '................',
    '................',
  ],
};

// 6 个桌面 16x16 像素图标
export const APP_ICONS = {
  profile: {
    palette: { G: '#d4a243', B: '#1e8f8a', W: '#f7efd8', K: '#1e1e1e', R: '#c8372d' },
    matrix: [
      '..GGGGGGGGGGGG..',
      '.GWWWWWWWWWWWWG.',
      '.GWBBBBBBBBBBWG.',
      '.GWBBWWKKWWBBWG.',
      '.GWBBWKKKKWBBWG.',
      '.GWBBWWKKWWBBWG.',
      '.GWWWWWWWWWWWWG.',
      '.GWKKKKKKKKKKWG.',
      '.GWWWWWWWWWWWWG.',
      '.GWKKKKKKWWWWWG.',
      '.GWWWWWWWWWRWWG.',
      '.GWKKKKKKWRRRWG.',
      '.GWWWWWWWWWRWWG.',
      '.GWWWWWWWWWWWWG.',
      '..GGGGGGGGGGGG..',
      '................',
    ],
  },
  pet: {
    palette: { C: '#4fd1c5', D: '#1b6b6b', W: '#ffffff', G: '#ffd166', K: '#111111' },
    matrix: [
      '................',
      '....CCCCCCCC....',
      '..CCWWWWWWWWCC..',
      '.CWWCCCCCCCCWWC.',
      '.CWCCKCCCCKCCWC.',
      '.CWCCCCCCCCCCWC.',
      '.CWCCCCGGCCCCWC.',
      '..CCDDDDDDDDCC..',
      '.CCDDDDDDDDDDCC.',
      'CDDDDDGGGGDDDDDC',
      'CDDDDGGGGGGDDDDC',
      '.CDDDDDDDDDDDDC.',
      '..CCDDDDDDDDCC..',
      '....CC....CC....',
      '...GGG....GGG...',
      '................',
    ],
  },
  paint: {
    palette: { W: '#f6eedb', K: '#222222', R: '#c8372d', Y: '#f2c14e', B: '#2a9d8f', G: '#2b580c' },
    matrix: [
      '................',
      '..KKKKKKKKKKKK..',
      '.KWWWWWWWWWWWWK.',
      '.KWRRRWWWWBBBWK.',
      '.KWRRRWWWWBBBWK.',
      '.KWWWWYYYYWWWWK.',
      '.KWWWWYYYYWWWWK.',
      '.KWWGGGGWWWWWWK.',
      '.KWWWWWWWWWWKKK.',
      '.KWWWWWWWWKKYYK.',
      '.KWWWWWWKKYYKK..',
      '.KWWWWKKRRKK....',
      '.KWWKKRRKK......',
      '..KKRRKK........',
      '..KKKK..........',
      '................',
    ],
  },
  music: {
    palette: { K: '#1c2329', G: '#4af672', Y: '#f2c14e', S: '#9fb0ba', W: '#ffffff' },
    matrix: [
      '................',
      '.KKKKKKKKKKKKKK.',
      '.KSSSSSSSSSSSSK.',
      '.KSKKKKKKKKKKSK.',
      '.KSKGGGGGGGGKSK.',
      '.KSKGKKGGKKGKSK.',
      '.KSKKKKKKKKKKSK.',
      '.KSSSSSSSSSSSSK.',
      '.KSKKWWKKWWKKSK.',
      '.KSKWWWWWWWWKSK.',
      '.KSKKWWKKWWKKSK.',
      '.KSSSSSSSSSSSSK.',
      '.KSYYYYSSYYYYKS.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
    ],
  },
  snake: {
    palette: { G: '#38b000', L: '#70e000', D: '#006400', Y: '#ffd166', R: '#ff4d4d', K: '#111111' },
    matrix: [
      '................',
      '....GGGGGGGG....',
      '...GLLLLLLLLG...',
      '..GLKLLLLLLKLG..',
      '..GLLLLLLLLLLG..',
      '..GLLRRLLRRLLG..',
      '...GGGGGGGGGG...',
      '......DDDD......',
      '..GGGGDDDD......',
      '.GLLLLDDDD..YY..',
      '.GLLLLDDDD.YYYY.',
      '..GGGGDDDD..YY..',
      '......DDDD......',
      '..GGGGGGGG......',
      '.GLLLLLLLLG.....',
      '................',
    ],
  },
  guestbook: {
    palette: { Y: '#e8b949', R: '#c8372d', D: '#781711', W: '#fff4dc', K: '#221814' },
    matrix: [
      '......KKKK......',
      '.....YYYYYY.....',
      '....RRRRRRRR....',
      '...RRRRYYRRRR...',
      '..RRRRYYYYRRRR..',
      '..RRRYYWWYYRRR..',
      '..RRRYYWWYYRRR..',
      '..RRRRYYYYRRRR..',
      '...RRRRYYRRRR...',
      '....DDDDDDDD....',
      '.....YYYYYY.....',
      '......YYYY......',
      '......R..R......',
      '......Y..Y......',
      '................',
      '................',
    ],
  },
};

// 电子神兽 16x16 精灵帧
export const PET_SPRITES = {
  kunpeng: {
    name: '小鲲鹏',
    palette: { C: '#4fd1c5', L: '#a6f4ec', D: '#155e63', G: '#ffd166', K: '#0b181c', W: '#ffffff' },
    frames: [
      [
        '................',
        '.....CCCCCC.....',
        '...CCLLLLLLCC...',
        '..CLLLLLLLLLLC..',
        '.CLLKLLLLLLKLLC.',
        '.CLLLLWWWWLLLLC.',
        '.CLLLLGGGGLLLLC.',
        '..CCDDDDDDDDCC..',
        'CCDDDDGGGGDDDDCC',
        'CDDDDDGGGGDDDDDC',
        '.CDDDDDDDDDDDDC.',
        '..CCDDDDDDDDCC..',
        '....CC....CC....',
        '...GGG....GGG...',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '.....CCCCCC.....',
        '...CCLLLLLLCC...',
        '..CLLKLLLLKLLC..',
        '..CLLLWWWWLLLC..',
        '..CLLLGGGGLLLC..',
        '.CCCDDDDDDDDCCC.',
        'CDDDDDGGGGDDDDDC',
        'CCDDDDGGGGDDDDCC',
        '..CDDDDDDDDDDC..',
        '...CCDDDDDDCC...',
        '....CC....CC....',
        '...GGG....GGG...',
        '................',
        '................',
      ],
    ],
  },
  jiuwei: {
    name: '小九尾',
    palette: { R: '#f28482', W: '#fff8ee', G: '#ffd166', K: '#2b1b17', P: '#c8372d' },
    frames: [
      [
        '................',
        '..RR........RR..',
        '.RWRR......RRWR.',
        '.RWWWRRRRRRWWWR.',
        '..RWWWWWWWWWWWR.',
        '..RWWKWWWWKWWWR.',
        '..RWWWWPPWWWWWR.',
        '...RWWWWWWWWWR..',
        '..GGGGWWWWGGGG..',
        '.GWWWWWWWWWWWWG.',
        '.GWWWRRRRRRWWWG.',
        '..GWWWRRRRWWWG..',
        '...WW......WW...',
        '...PP......PP...',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '..RR........RR..',
        '.RWRR......RRWR.',
        '.RWWWRRRRRRWWWR.',
        '..RWWKWWWWKWWWR.',
        '..RWWWWPPWWWWWR.',
        '...RWWWWWWWWWR..',
        '.GGGGGWWWWGGGGG.',
        'GWWWWWWWWWWWWWWG',
        '.GWWWRRRRRRWWWG.',
        '..GWWWRRRRWWWG..',
        '...WW......WW...',
        '...PP......PP...',
        '................',
        '................',
      ],
    ],
  },
};

// 动态中式像素千禧夜景壁纸
export class PixelWallpaper {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
    this.customTile = null;
    this.theme = 'celadon';

    this.stars = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
    }));
    this.clouds = [
      { x: 0.15, y: 0.22, w: 34, speed: 0.012 },
      { x: 0.62, y: 0.16, w: 42, speed: 0.009 },
      { x: 0.82, y: 0.3, w: 28, speed: 0.015 },
    ];
    this.resize();
  }

  setTheme(theme) {
    this.theme = theme;
  }

  setCustomTile(canvasOrNull) {
    this.customTile = canvasOrNull;
  }

  resize() {
    const w = window.innerWidth;
    const h = Math.max(120, window.innerHeight - 36);
    const scale = w < 768 ? 3 : 4;
    this.lw = Math.max(160, Math.floor(w / scale));
    this.lh = Math.max(100, Math.floor(h / scale));
    this.canvas.width = this.lw;
    this.canvas.height = this.lh;
    this.ctx.imageSmoothingEnabled = false;
  }

  render(dt) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.lw;
    const h = this.lh;

    if (this.customTile) {
      const pattern = ctx.createPattern(this.customTile, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, w, h);
        return;
      }
    }

    const isTemple = this.theme === 'temple';
    const skyColors = isTemple
      ? ['#1d080c', '#361015', '#581c1d', '#7d2f24']
      : ['#06131a', '#0c232d', '#153a45', '#1d545c'];

    // 分段像素夜空
    const bandH = Math.ceil(h * 0.72 / skyColors.length);
    skyColors.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, w, bandH + 1);
    });

    // 闪烁像素星辰
    for (const s of this.stars) {
      const on = Math.sin(this.time * 2.1 + s.phase) > 0;
      ctx.fillStyle = on ? '#fff5c8' : '#7ea8b0';
      ctx.fillRect(Math.floor(s.x * w), Math.floor(s.y * h), 1, 1);
    }

    // 像素满月与晕圈
    const mx = Math.floor(w * 0.76);
    const my = Math.floor(h * 0.23);
    this._pxCircle(mx, my, 16, 'rgba(255, 232, 163, 0.16)');
    this._pxCircle(mx, my, 12, 'rgba(255, 232, 163, 0.3)');
    this._pxCircle(mx, my, 9, '#fff0b8');

    // 漂浮像素祥云
    for (const c of this.clouds) {
      c.x = (c.x + c.speed * dt) % 1.2;
      const cx = Math.floor((c.x - 0.1) * w);
      const cy = Math.floor(c.y * h);
      ctx.fillStyle = isTemple ? 'rgba(244, 194, 150, 0.25)' : 'rgba(176, 230, 228, 0.25)';
      ctx.fillRect(cx, cy, c.w, 3);
      ctx.fillRect(cx + 6, cy - 2, c.w - 12, 2);
      ctx.fillRect(cx + 4, cy + 3, c.w - 10, 2);
    }

    // 三层像素远山
    this._drawMountainLayer(0.68, 22, 0.032, isTemple ? '#431517' : '#10343b', 0.4);
    this._drawMountainLayer(0.73, 18, 0.048, isTemple ? '#2c0d10' : '#0b262c', 1.8);
    this._drawMountainLayer(0.78, 13, 0.065, isTemple ? '#180608' : '#07181d', 3.1);

    // 山巅像素古亭剪影
    const px = Math.floor(w * 0.34);
    const py = Math.floor(h * 0.65);
    ctx.fillStyle = '#070c0f';
    ctx.fillRect(px - 8, py, 16, 2);
    ctx.fillRect(px - 6, py - 2, 12, 2);
    ctx.fillRect(px - 3, py - 4, 6, 2);
    ctx.fillRect(px - 5, py + 2, 2, 7);
    ctx.fillRect(px + 3, py + 2, 2, 7);
    ctx.fillRect(px - 7, py + 9, 14, 3);

    // 像素水面与月光波纹
    const waterY = Math.floor(h * 0.78);
    ctx.fillStyle = isTemple ? '#170709' : '#051116';
    ctx.fillRect(0, waterY, w, h - waterY);
    for (let y = waterY + 2; y < h; y += 3) {
      const shift = Math.floor(Math.sin(this.time * 2 + y * 0.6) * 3);
      const barW = Math.max(4, 14 - Math.floor((y - waterY) * 0.3));
      ctx.fillStyle = 'rgba(255, 240, 184, 0.42)';
      ctx.fillRect(mx - Math.floor(barW / 2) + shift, y, barW, 1);
    }

    // 右上角微摇像素红灯笼
    const sway = Math.round(Math.sin(this.time * 1.8) * 1.2);
    this._drawLantern(w - 26 + sway, 10);
    this._drawLantern(w - 46 - sway, 16);
  }

  _pxCircle(cx, cy, r, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r) {
          ctx.fillRect(cx + x, cy + y, 1, 1);
        }
      }
    }
  }

  _drawMountainLayer(baseRatio, amp, freq, color, seed) {
    const ctx = this.ctx;
    const w = this.lw;
    const h = this.lh;
    const baseY = Math.floor(h * baseRatio);
    ctx.fillStyle = color;
    for (let x = 0; x < w; x++) {
      const n =
        Math.sin(x * freq + seed) * 0.55 +
        Math.sin(x * freq * 2.1 + seed * 2) * 0.3 +
        Math.cos(x * freq * 0.5 + seed) * 0.15;
      const y = baseY - Math.floor((n * 0.5 + 0.5) * amp);
      ctx.fillRect(x, y, 1, h - y);
    }
  }

  _drawLantern(x, y) {
    const ctx = this.ctx;
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x + 2, 0, 1, y);
    ctx.fillStyle = 'rgba(255, 160, 64, 0.18)';
    ctx.fillRect(x - 2, y + 1, 9, 10);
    ctx.fillStyle = '#c8372d';
    ctx.fillRect(x, y + 2, 5, 7);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(x + 1, y + 1, 3, 1);
    ctx.fillRect(x + 1, y + 9, 3, 1);
    ctx.fillRect(x + 2, y + 10, 1, 3);
  }
}
