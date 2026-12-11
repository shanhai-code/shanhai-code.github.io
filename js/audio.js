/* 右下角星夜氛围音乐胶囊：Web Audio 雨夜和弦声景 + 本地歌单导入 */
(function () {
  const widget = document.getElementById("music-widget");
  if (!widget) return;

  const fab = document.getElementById("music-fab");
  const fabLabel = document.getElementById("music-fab-label");
  const panel = document.getElementById("music-panel");
  const closeBtn = document.getElementById("music-close");
  const playBtn = document.getElementById("music-play");
  const prevBtn = document.getElementById("music-prev");
  const nextBtn = document.getElementById("music-next");
  const volInput = document.getElementById("music-vol");
  const trackNameEl = document.getElementById("music-track-name");
  const importInput = document.getElementById("music-import");
  const modeAmbientBtn = document.getElementById("music-mode-ambient");

  let audioCtx = null;
  let masterGain = null;
  let rainNode = null;
  let chordTimer = null;
  let isPlaying = false;
  let mode = "ambient"; // 'ambient' | 'local'
  let localTracks = []; // [{ name, url }]
  let trackIndex = 0;
  let volume = 0.45;

  const htmlAudio = new Audio();
  htmlAudio.loop = false;
  htmlAudio.volume = volume;
  htmlAudio.addEventListener("ended", () => {
    if (localTracks.length > 0) {
      trackIndex = (trackIndex + 1) % localTracks.length;
      playLocalTrack();
    }
  });

  // 柔光夜间五声音阶和弦（D小调/F大调柔和频率）
  const CHORD_SETS = [
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 392.0],
    [164.81, 220.0, 261.63, 349.23]
  ];
  let chordStep = 0;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = volume * 0.5;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    return audioCtx;
  }

  function startAmbient() {
    const ctx = ensureAudioCtx();
    if (!ctx) return;

    stopAmbientNodes();

    // 1. 细腻夜雨声（低通 + 带通滤波粉红感白噪音）
    const bufferSize = ctx.sampleRate * 3;
    const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.03) * 0.25;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1150;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.35;

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(masterGain);
    noise.start();
    rainNode = noise;

    // 2. 缓慢呼吸感的星空钢琴泛音和弦
    const playSoftChord = () => {
      if (!isPlaying || mode !== "ambient" || !audioCtx) return;
      const chord = CHORD_SETS[chordStep % CHORD_SETS.length];
      chordStep += 1;
      const now = audioCtx.currentTime;

      chord.forEach((freq, idx) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;

        const startAt = now + idx * 0.35;
        g.gain.setValueAtTime(0.0001, startAt);
        g.gain.linearRampToValueAtTime(0.055, startAt + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0001, startAt + 4.8);

        osc.connect(g);
        g.connect(masterGain);
        osc.start(startAt);
        osc.stop(startAt + 5.0);
      });
    };

    playSoftChord();
    chordTimer = setInterval(playSoftChord, 5200);
  }

  function stopAmbientNodes() {
    if (chordTimer) {
      clearInterval(chordTimer);
      chordTimer = null;
    }
    if (rainNode) {
      try {
        rainNode.stop();
        rainNode.disconnect();
      } catch (_) {}
      rainNode = null;
    }
  }

  function playLocalTrack() {
    if (!localTracks.length) return;
    trackIndex = (trackIndex + localTracks.length) % localTracks.length;
    const item = localTracks[trackIndex];
    if (htmlAudio.src !== item.url) {
      htmlAudio.src = item.url;
    }
    htmlAudio.volume = volume;
    htmlAudio.play().catch(() => {});
    updateUI();
  }

  function startPlay() {
    isPlaying = true;
    if (mode === "local" && localTracks.length > 0) {
      stopAmbientNodes();
      playLocalTrack();
    } else {
      mode = "ambient";
      htmlAudio.pause();
      startAmbient();
    }
    updateUI();
  }

  function pausePlay() {
    isPlaying = false;
    stopAmbientNodes();
    htmlAudio.pause();
    updateUI();
  }

  function updateUI() {
    if (fab) fab.classList.toggle("playing", isPlaying);
    if (playBtn) {
      playBtn.textContent = isPlaying ? "⏸" : "▶";
      playBtn.setAttribute("aria-label", isPlaying ? "暂停" : "播放");
    }
    let title = "深夜细雨 · 柔光和弦";
    if (mode === "local" && localTracks[trackIndex]) {
      title = localTracks[trackIndex].name;
    }
    if (trackNameEl) trackNameEl.textContent = title;
    if (fabLabel) fabLabel.textContent = isPlaying ? "星夜聆听中" : "星夜氛围音";
    if (prevBtn) prevBtn.disabled = mode !== "local" || localTracks.length < 2;
    if (nextBtn) nextBtn.disabled = mode !== "local" || localTracks.length < 2;
    if (modeAmbientBtn) modeAmbientBtn.hidden = mode === "ambient";
  }

  if (fab && panel) {
    fab.addEventListener("click", () => {
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      fab.setAttribute("aria-expanded", String(willOpen));
    });
  }

  if (closeBtn && panel && fab) {
    closeBtn.addEventListener("click", () => {
      panel.hidden = true;
      fab.setAttribute("aria-expanded", "false");
    });
  }

  if (playBtn) {
    playBtn.addEventListener("click", () => {
      if (isPlaying) pausePlay();
      else startPlay();
    });
  }

  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      if (mode === "local" && localTracks.length > 0) {
        trackIndex = (trackIndex - 1 + localTracks.length) % localTracks.length;
        isPlaying = true;
        playLocalTrack();
      }
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      if (mode === "local" && localTracks.length > 0) {
        trackIndex = (trackIndex + 1) % localTracks.length;
        isPlaying = true;
        playLocalTrack();
      }
    });
  }

  if (volInput) {
    volInput.addEventListener("input", () => {
      volume = Math.max(0, Math.min(1, Number(volInput.value) / 100));
      htmlAudio.volume = volume;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(volume * 0.5, audioCtx.currentTime, 0.05);
      }
    });
  }

  if (modeAmbientBtn) {
    modeAmbientBtn.addEventListener("click", () => {
      mode = "ambient";
      htmlAudio.pause();
      if (isPlaying) startAmbient();
      updateUI();
    });
  }

  if (importInput) {
    importInput.addEventListener("change", () => {
      const files = Array.from(importInput.files || []);
      if (!files.length) return;
      localTracks.forEach((t) => URL.revokeObjectURL(t.url));
      localTracks = files.map((f) => ({
        name: f.name.replace(/\.[^.]+$/, ""),
        url: URL.createObjectURL(f)
      }));
      trackIndex = 0;
      mode = "local";
      startPlay();
      importInput.value = "";
    });
  }

  updateUI();
})();
