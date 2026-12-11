/* 星空背景、闪烁繁星、随机流星、向左漂移流光粒子与点击生成流星彩蛋 */
(function () {
  const canvas = document.getElementById("stars");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReduced = reducedQuery.matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let meteors = [];
  let drifts = [];
  let rafId = null;
  let lastTime = 0;
  let nextMeteorTimer = 2.0;
  let isHidden = document.hidden;

  const STAR_COLORS = [
    { color: "#E8ECFF", weight: 0.72 },
    { color: "#7DF9FF", weight: 0.17 },
    { color: "#FFD98A", weight: 0.11 }
  ];

  function pickStarColor() {
    const r = Math.random();
    let acc = 0;
    for (const item of STAR_COLORS) {
      acc += item.weight;
      if (r <= acc) return item.color;
    }
    return "#E8ECFF";
  }

  function createStars() {
    const area = width * height;
    const count = Math.min(400, Math.max(60, Math.floor(area / 4000)));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height * 0.9,
        r: 0.3 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.8,
        baseAlpha: 0.35 + Math.random() * 0.65,
        color: pickStarColor()
      });
    }
  }

  function createDrifts() {
    const count = Math.min(28, Math.max(14, Math.floor(width / 55)));
    drifts = [];
    for (let i = 0; i < count; i++) {
      drifts.push(makeDriftParticle(true));
    }
  }

  function makeDriftParticle(randomX) {
    const isGold = Math.random() < 0.52;
    return {
      x: randomX ? Math.random() * width : width * (0.62 + Math.random() * 0.36),
      y: height * (0.16 + Math.random() * 0.72),
      vx: -(18 + Math.random() * 34),
      vy: -(1.5 + Math.random() * 6),
      len: 16 + Math.random() * 36,
      r: 0.8 + Math.random() * 1.4,
      alpha: 0.18 + Math.random() * 0.38,
      phase: Math.random() * Math.PI * 2,
      color: isGold ? "255, 217, 138" : "125, 249, 255"
    };
  }

  function spawnMeteor(startX, startY) {
    const x = typeof startX === "number" ? startX : width * (0.35 + Math.random() * 0.62);
    const y = typeof startY === "number" ? startY : height * (0.04 + Math.random() * 0.32);
    const angle = (Math.PI * 3) / 4 + (Math.random() - 0.5) * 0.18;
    const speed = 520 + Math.random() * 340;
    meteors.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length: 95 + Math.random() * 95,
      life: 0,
      maxLife: 0.75 + Math.random() * 0.45,
      hueColor: Math.random() > 0.35 ? "#7DF9FF" : "#FFD98A"
    });
  }

  function resize() {
    const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight };
    width = Math.max(1, Math.floor(rect.width));
    height = Math.max(1, Math.floor(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createStars();
    createDrifts();
    if (isReduced) {
      drawFrame(0, 0);
    }
  }

  function drawFrame(nowSec, dt) {
    ctx.clearRect(0, 0, width, height);

    // 1. 闪烁繁星
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = isReduced ? 1 : 0.48 + 0.52 * Math.sin(nowSec * s.speed + s.phase);
      const alpha = s.baseAlpha * twinkle;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.r > 1.35 && alpha > 0.72) {
        ctx.globalAlpha = alpha * 0.38;
        ctx.fillRect(s.x - s.r * 2.2, s.y - 0.35, s.r * 4.4, 0.7);
        ctx.fillRect(s.x - 0.35, s.y - s.r * 2.2, 0.7, s.r * 4.4);
      }
    }

    if (isReduced) {
      ctx.globalAlpha = 1;
      return;
    }

    // 2. 向左缓缓漂移的淡金/冷蓝流光粒子（与首屏人物流光拖尾融为一体）
    for (let i = 0; i < drifts.length; i++) {
      const p = drifts[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -60 || p.y < -20) {
        drifts[i] = makeDriftParticle(false);
        continue;
      }
      const pulse = 0.6 + 0.4 * Math.sin(nowSec * 1.4 + p.phase);
      const alpha = p.alpha * pulse;
      const tailX = p.x + p.len;
      const tailY = p.y - p.vy * 0.25;
      const grad = ctx.createLinearGradient(p.x, p.y, tailX, tailY);
      grad.addColorStop(0, "rgba(" + p.color + ", " + alpha.toFixed(3) + ")");
      grad.addColorStop(1, "rgba(" + p.color + ", 0)");

      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = p.r;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = "rgba(" + p.color + ", " + Math.min(1, alpha * 1.35).toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. 流星更新与绘制
    nextMeteorTimer -= dt;
    if (nextMeteorTimer <= 0) {
      spawnMeteor();
      nextMeteorTimer = 4 + Math.random() * 5;
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += dt;
      if (m.life >= m.maxLife) {
        meteors.splice(i, 1);
        continue;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      const progress = m.life / m.maxLife;
      const fade = Math.sin(progress * Math.PI);
      const speedMag = Math.hypot(m.vx, m.vy) || 1;
      const tailX = m.x - (m.vx / speedMag) * m.length;
      const tailY = m.y - (m.vy / speedMag) * m.length;

      const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      grad.addColorStop(0, "rgba(255, 255, 255, " + (0.95 * fade).toFixed(3) + ")");
      grad.addColorStop(0.25, m.hueColor === "#FFD98A" ? "rgba(255, 217, 138, " + (0.65 * fade).toFixed(3) + ")" : "rgba(125, 249, 255, " + (0.65 * fade).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(125, 249, 255, 0)");

      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.globalAlpha = fade;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    if (isHidden || isReduced) return;
    if (!lastTime) lastTime = ts;
    const dt = Math.min(0.05, (ts - lastTime) / 1000);
    lastTime = ts;
    drawFrame(ts / 1000, dt);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
    lastTime = 0;
    if (isReduced) {
      drawFrame(0, 0);
    } else if (!isHidden) {
      rafId = requestAnimationFrame(loop);
    }
  }

  // 点击天空区域生成流星彩蛋
  const heroSection = document.getElementById("home");
  if (heroSection) {
    heroSection.addEventListener("click", function (event) {
      if (isReduced) return;
      if (event.target.closest("a, button")) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (y < rect.height * 0.8) {
        spawnMeteor(x, y);
      }
    });
  }

  document.addEventListener("visibilitychange", function () {
    isHidden = document.hidden;
    if (!isHidden && !isReduced) {
      start();
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  });

  if (typeof reducedQuery.addEventListener === "function") {
    reducedQuery.addEventListener("change", function (e) {
      isReduced = e.matches;
      start();
    });
  }

  let resizeTimer = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  });

  resize();
  start();
})();
