import { APP_ICONS } from '../pixelArt.js';
import { CHIPTUNE_TRACKS } from '../chiptune.js';

const PIANO_NOTES = [
  { key: 'A', label: '宫 D', freq: 293.66 },
  { key: 'S', label: '商 E', freq: 329.63 },
  { key: 'D', label: '角 F#', freq: 369.99 },
  { key: 'F', label: '徴 A', freq: 440.0 },
  { key: 'G', label: '羽 B', freq: 493.88 },
  { key: 'H', label: '清宫', freq: 587.33 },
  { key: 'J', label: '清商', freq: 659.25 },
  { key: 'K', label: '清角', freq: 739.99 },
];

export function createMusicApp(chiptune) {
  return {
    id: 'music',
    title: '千禧点唱.exe — 8-Bit 随身听',
    shortTitle: '千禧点唱',
    icon: APP_ICONS.music,
    width: 360,
    x: 240,
    y: 88,
    mount(container) {
      container.innerHTML = `
        <div class="winamp-lcd">
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
            <span id="mp-status">READY · 8-BIT STEREO</span>
            <span>44kHz</span>
          </div>
          <div id="mp-title" style="font-size:13px;font-weight:bold;color:#ffe066;margin-bottom:6px;">01 沧海千禧夜 (8-bit)</div>
          <canvas id="mp-spec" width="316" height="52" style="width:100%;height:52px;display:block;"></canvas>
        </div>
        <div style="display:flex;gap:5px;margin-bottom:8px;">
          <button id="mp-prev" class="px-btn" type="button">⏮ 上一首</button>
          <button id="mp-play" class="px-btn px-btn-primary" type="button" style="flex:1;">▶ 播放 / 暂停</button>
          <button id="mp-next" class="px-btn" type="button">⏭ 下一首</button>
        </div>
        <div id="mp-list" class="px-inset" style="padding:4px;"></div>
        <div style="font-size:11px;color:var(--win-muted);margin-top:8px;">▼ 五声像素小电子琴（点击或按键盘 A-K 弹奏）：</div>
        <div id="mp-piano" class="piano-keys"></div>
      `;

      const statusEl = container.querySelector('#mp-status');
      const titleEl = container.querySelector('#mp-title');
      const listEl = container.querySelector('#mp-list');
      const pianoEl = container.querySelector('#mp-piano');
      const specCanvas = container.querySelector('#mp-spec');
      const sctx = specCanvas.getContext('2d');

      const syncTrackUI = () => {
        titleEl.textContent = CHIPTUNE_TRACKS[chiptune.trackIndex].name;
        statusEl.textContent = chiptune.playing ? 'PLAYING · 8-BIT' : 'PAUSED · 8-BIT';
        listEl.querySelectorAll('.repo-row').forEach((el, idx) => {
          el.style.background = idx === chiptune.trackIndex ? 'var(--title-a)' : 'transparent';
          el.style.color = idx === chiptune.trackIndex ? 'var(--title-text)' : 'var(--win-text)';
        });
      };

      CHIPTUNE_TRACKS.forEach((t, idx) => {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'repo-row';
        row.style.width = '100%';
        row.style.border = 'none';
        row.style.textAlign = 'left';
        row.style.cursor = 'pointer';
        row.style.fontFamily = 'var(--font-px)';
        row.textContent = `♪ ${t.name}`;
        row.addEventListener('click', () => {
          chiptune.playTrack(idx);
          syncTrackUI();
        });
        listEl.appendChild(row);
      });

      PIANO_NOTES.forEach((n) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-btn piano-key';
        btn.innerHTML = `<span style="font-size:10px;color:var(--accent);">${n.key}</span><span>${n.label}</span>`;
        btn.addEventListener('click', () => chiptune.playNote(n.freq));
        pianoEl.appendChild(btn);
      });

      container.querySelector('#mp-play').addEventListener('click', () => {
        if (chiptune.playing) chiptune.pause();
        else chiptune.playTrack(chiptune.trackIndex);
        syncTrackUI();
      });

      container.querySelector('#mp-prev').addEventListener('click', () => {
        chiptune.playTrack(chiptune.trackIndex - 1);
        syncTrackUI();
      });

      container.querySelector('#mp-next').addEventListener('click', () => {
        chiptune.playTrack(chiptune.trackIndex + 1);
        syncTrackUI();
      });

      const onKey = (e) => {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        const found = PIANO_NOTES.find((n) => n.key === e.key.toUpperCase());
        if (found) chiptune.playNote(found.freq);
      };
      window.addEventListener('keydown', onKey);

      let raf = 0;
      const drawSpec = () => {
        const bars = chiptune.getSpectrum();
        sctx.fillStyle = '#070b0d';
        sctx.fillRect(0, 0, specCanvas.width, specCanvas.height);
        const bw = 16;
        const gap = 3.7;
        for (let i = 0; i < bars.length; i++) {
          const bh = Math.max(3, Math.floor(bars[i] * 46));
          const x = Math.floor(i * (bw + gap) + 2);
          sctx.fillStyle = bh > 34 ? '#ffd166' : '#4af672';
          sctx.fillRect(x, specCanvas.height - bh, bw, bh);
        }
        raf = requestAnimationFrame(drawSpec);
      };
      raf = requestAnimationFrame(drawSpec);
      syncTrackUI();

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
      };
    },
  };
}
