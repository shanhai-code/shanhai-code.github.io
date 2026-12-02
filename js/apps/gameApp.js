import { APP_ICONS } from '../pixelArt.js';

const HIGH_KEY = 'shanhai2000_snake_best_v1';

export function createGameApp(chiptune) {
  return {
    id: 'snake',
    title: '青龙吞珠.exe — 贪吃青龙',
    shortTitle: '青龙吞珠',
    icon: APP_ICONS.snake,
    width: 340,
    x: 310,
    y: 42,
    mount(container) {
      const COLS = 20;
      const ROWS = 16;
      const CELL = 14;
      let best = Number(localStorage.getItem(HIGH_KEY) || 0);
      let score = 0;
      let snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 8 }];
      let dir = { x: 1, y: 0 };
      let nextDir = { x: 1, y: 0 };
      let pearl = { x: 15, y: 8 };
      let running = false;
      let timer = null;

      container.innerHTML = `
        <div class="snake-stage">
          <div style="width:100%;display:flex;justify-content:space-between;font-weight:bold;">
            <span>得分: <span id="sk-score">0</span></span>
            <span style="color:var(--accent);">最高: <span id="sk-best">${best}</span></span>
          </div>
          <canvas id="snake-canvas" width="${COLS * CELL}" height="${ROWS * CELL}"></canvas>
          <div style="display:flex;gap:6px;width:100%;">
            <button id="sk-start" class="px-btn px-btn-primary" type="button" style="flex:1;">▶ 开始 / 暂停</button>
            <button id="sk-reset" class="px-btn" type="button">↺ 重开</button>
          </div>
          <div class="dpad">
            <span></span>
            <button class="px-btn" data-dir="0,-1" type="button">▲</button>
            <span></span>
            <button class="px-btn" data-dir="-1,0" type="button">◀</button>
            <button class="px-btn" data-dir="0,1" type="button">▼</button>
            <button class="px-btn" data-dir="1,0" type="button">▶</button>
          </div>
        </div>
      `;

      const canvas = container.querySelector('#snake-canvas');
      const ctx = canvas.getContext('2d');
      const scoreEl = container.querySelector('#sk-score');
      const bestEl = container.querySelector('#sk-best');

      const placePearl = () => {
        while (true) {
          const px = Math.floor(Math.random() * COLS);
          const py = Math.floor(Math.random() * ROWS);
          if (!snake.some((s) => s.x === px && s.y === py)) {
            pearl = { x: px, y: py };
            break;
          }
        }
      };

      const draw = (gameOver = false) => {
        ctx.fillStyle = '#081214';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // 微弱像素网格
        ctx.strokeStyle = 'rgba(79, 209, 197, 0.08)';
        for (let x = 0; x < COLS; x++) {
          for (let y = 0; y < ROWS; y++) {
            ctx.strokeRect(x * CELL, y * CELL, CELL, CELL);
          }
        }

        // 金珠
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(pearl.x * CELL + 2, pearl.y * CELL + 2, CELL - 4, CELL - 4);
        ctx.fillStyle = '#fff8dc';
        ctx.fillRect(pearl.x * CELL + 4, pearl.y * CELL + 4, 3, 3);

        // 青龙身体
        snake.forEach((seg, idx) => {
          ctx.fillStyle = idx === 0 ? '#70e000' : idx % 2 === 0 ? '#38b000' : '#248232';
          ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
          if (idx === 0) {
            ctx.fillStyle = '#111111';
            ctx.fillRect(seg.x * CELL + 4, seg.y * CELL + 4, 2, 2);
            ctx.fillRect(seg.x * CELL + 8, seg.y * CELL + 4, 2, 2);
          }
        });

        if (gameOver) {
          ctx.fillStyle = 'rgba(0,0,0,0.72)';
          ctx.fillRect(24, 72, canvas.width - 48, 72);
          ctx.strokeStyle = '#ffd166';
          ctx.strokeRect(24, 72, canvas.width - 48, 72);
          ctx.fillStyle = '#ffd166';
          ctx.font = 'bold 14px SimSun, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('青龙撞壁！点击重开再战', canvas.width / 2, 112);
        }
      };

      const step = () => {
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (
          head.x < 0 ||
          head.x >= COLS ||
          head.y < 0 ||
          head.y >= ROWS ||
          snake.some((s) => s.x === head.x && s.y === head.y)
        ) {
          running = false;
          clearInterval(timer);
          chiptune.playSfx('gameover');
          draw(true);
          return;
        }
        snake.unshift(head);
        if (head.x === pearl.x && head.y === pearl.y) {
          chiptune.playSfx('eat');
          score += 10;
          scoreEl.textContent = String(score);
          if (score > best) {
            best = score;
            bestEl.textContent = String(best);
            localStorage.setItem(HIGH_KEY, String(best));
          }
          placePearl();
        } else {
          snake.pop();
        }
        draw();
      };

      const reset = () => {
        clearInterval(timer);
        running = false;
        score = 0;
        scoreEl.textContent = '0';
        snake = [{ x: 10, y: 8 }, { x: 9, y: 8 }, { x: 8, y: 8 }];
        dir = { x: 1, y: 0 };
        nextDir = { x: 1, y: 0 };
        placePearl();
        draw();
      };

      const toggleRun = () => {
        chiptune.playSfx('click');
        if (running) {
          running = false;
          clearInterval(timer);
        } else {
          running = true;
          timer = setInterval(step, 145);
        }
      };

      const setDir = (nx, ny) => {
        if (nx === -dir.x && ny === -dir.y) return;
        nextDir = { x: nx, y: ny };
        if (!running) toggleRun();
      };

      container.querySelector('#sk-start').addEventListener('click', toggleRun);
      container.querySelector('#sk-reset').addEventListener('click', () => {
        chiptune.playSfx('click');
        reset();
      });
      container.querySelectorAll('[data-dir]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [dx, dy] = btn.dataset.dir.split(',').map(Number);
          setDir(dx, dy);
        });
      });

      const onKey = (e) => {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        const map = {
          ArrowUp: [0, -1],
          w: [0, -1],
          ArrowDown: [0, 1],
          s: [0, 1],
          ArrowLeft: [-1, 0],
          a: [-1, 0],
          ArrowRight: [1, 0],
          d: [1, 0],
        };
        const m = map[e.key];
        if (m) setDir(m[0], m[1]);
      };
      window.addEventListener('keydown', onKey);

      draw();
      return () => {
        clearInterval(timer);
        window.removeEventListener('keydown', onKey);
      };
    },
  };
}
