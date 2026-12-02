import { APP_ICONS, PET_SPRITES, drawPixelMatrix } from '../pixelArt.js';

const PET_KEY = 'shanhai2000_pet_v1';

export function createPetApp(chiptune) {
  return {
    id: 'pet',
    title: '电子神兽.exe — 掌上饲养',
    shortTitle: '电子神兽',
    icon: APP_ICONS.pet,
    width: 310,
    x: 565,
    y: 44,
    mount(container) {
      let state = { kind: 'kunpeng', hunger: 75, mood: 80, exp: 20 };
      try {
        const saved = localStorage.getItem(PET_KEY);
        if (saved) state = { ...state, ...JSON.parse(saved) };
      } catch {}

      const save = () => localStorage.setItem(PET_KEY, JSON.stringify(state));
      const getLevel = () => (state.exp >= 120 ? 'Lv.3 上古神兽' : state.exp >= 50 ? 'Lv.2 灵兽' : 'Lv.1 幼兽');

      container.innerHTML = `
        <div class="pet-screen">
          <div id="pet-speech" class="pet-speech">咕噜~ 欢迎回来，主人！</div>
          <canvas id="pet-sprite-canvas" width="80" height="80" style="margin-top:22px;"></canvas>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:6px;font-weight:bold;">
          <span id="pet-name-label">小鲲鹏</span>
          <span id="pet-lv-label" style="color:var(--accent);">Lv.1 幼兽</span>
        </div>
        <div class="stat-row"><span class="stat-label">灵气值</span><div class="px-meter"><div id="bar-hunger" class="px-meter-fill"></div></div><span id="val-hunger">75</span></div>
        <div class="stat-row"><span class="stat-label">心情值</span><div class="px-meter"><div id="bar-mood" class="px-meter-fill"></div></div><span id="val-mood">80</span></div>
        <div class="pet-actions">
          <button id="btn-feed" class="px-btn px-btn-primary" type="button">🍑 喂灵果</button>
          <button id="btn-train" class="px-btn" type="button">⚡ 打坐练功</button>
          <button id="btn-pat" class="px-btn" type="button">❤ 摸摸头</button>
          <button id="btn-swap" class="px-btn" type="button">⇄ 换神兽</button>
        </div>
      `;

      const spriteCanvas = container.querySelector('#pet-sprite-canvas');
      const speechEl = container.querySelector('#pet-speech');
      const nameEl = container.querySelector('#pet-name-label');
      const lvEl = container.querySelector('#pet-lv-label');
      const barHunger = container.querySelector('#bar-hunger');
      const valHunger = container.querySelector('#val-hunger');
      const barMood = container.querySelector('#bar-mood');
      const valMood = container.querySelector('#val-mood');

      let frame = 0;
      const syncUI = (msg) => {
        const sp = PET_SPRITES[state.kind];
        nameEl.textContent = sp.name;
        lvEl.textContent = getLevel();
        barHunger.style.width = `${state.hunger}%`;
        valHunger.textContent = String(state.hunger);
        barMood.style.width = `${state.mood}%`;
        valMood.textContent = String(state.mood);
        if (msg) speechEl.textContent = msg;
        drawPixelMatrix(spriteCanvas, sp.frames[frame % 2], sp.palette, 5);
      };

      syncUI();
      const animTimer = setInterval(() => {
        frame = (frame + 1) % 2;
        const sp = PET_SPRITES[state.kind];
        drawPixelMatrix(spriteCanvas, sp.frames[frame], sp.palette, 5);
      }, 520);

      container.querySelector('#btn-feed').addEventListener('click', () => {
        chiptune.playSfx('eat');
        state.hunger = Math.min(100, state.hunger + 15);
        state.exp += 8;
        save();
        syncUI('真香！灵果吃饱饱，修为+8！');
      });

      container.querySelector('#btn-train').addEventListener('click', () => {
        chiptune.playSfx('oracle');
        state.hunger = Math.max(10, state.hunger - 10);
        state.mood = Math.min(100, state.mood + 5);
        state.exp += 18;
        save();
        syncUI('吐纳周天完毕！修为+18！');
      });

      container.querySelector('#btn-pat').addEventListener('click', () => {
        chiptune.playSfx('click');
        state.mood = Math.min(100, state.mood + 15);
        state.exp += 5;
        save();
        syncUI('蹭蹭主人~ 心情大好！');
      });

      container.querySelector('#btn-swap').addEventListener('click', () => {
        chiptune.playSfx('click');
        state.kind = state.kind === 'kunpeng' ? 'jiuwei' : 'kunpeng';
        save();
        syncUI(`已召唤 ${PET_SPRITES[state.kind].name} 登场！`);
      });

      return () => clearInterval(animTimer);
    },
  };
}
