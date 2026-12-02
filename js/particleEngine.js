// 2D 平滑伪噪声，用于昆仑重峦山脉轮廓
function hash2(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function ridgeHeight(x, z) {
  let h = 0;
  h += smoothNoise(x * 0.011 + 2.3, z * 0.014 + 1.1) * 185;
  h += smoothNoise(x * 0.025 + 8.7, z * 0.028 + 4.4) * 75;
  h += smoothNoise(x * 0.055 + 1.2, z * 0.052 + 9.3) * 28;
  return h - 115;
}

export class ParticleUniverse {
  constructor(canvas, realms) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.realms = realms;
    this.realmIndex = 0;
    this.time = 0;

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.pointer = {
      x: this.width * 0.5,
      y: this.height * 0.5,
      active: false,
      holding: false,
      holdCharge: 0,
    };

    this.camera = { rotX: 0, rotY: 0, targetRotX: 0, targetRotY: 0 };
    this.trail = [];
    this.ripples = [];
    this.burstSparks = [];
    this.meteors = [];
    this.nextMeteorTime = 2.0;

    this.count = this.width < 768 ? 1300 : 2300;
    this.particles = [];
    this.mountainRows = 14;
    this.mountainCols = 52;

    this._initParticles();
    this.resize(this.width, this.height);
    this.setRealm(0, true);
  }

  _initParticles() {
    this.particles = Array.from({ length: this.count }, (_, i) => ({
      x: (Math.random() - 0.5) * 900,
      y: (Math.random() - 0.5) * 600,
      z: (Math.random() - 0.5) * 600,
      vx: 0,
      vy: 0,
      vz: 0,
      tx: 0,
      ty: 0,
      tz: 0,
      size: 0.9 + Math.random() * 1.9,
      alpha: 0.35 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      colorIdx: Math.floor(Math.random() * 4),
      role: i,
      // 预分配静态随机参数，供不同意境复用
      u: Math.random(),
      v: Math.random(),
      w: Math.random(),
    }));
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(height * this.dpr));
  }

  setRealm(index, immediate = false) {
    this.realmIndex = index;
    this._computeTargets();
    if (immediate) {
      for (const p of this.particles) {
        p.x = p.tx;
        p.y = p.ty;
        p.z = p.tz;
      }
    }
  }

  _computeTargets() {
    const id = this.realms[this.realmIndex].id;
    const n = this.particles.length;

    if (id === 'canghai') {
      // 沧海：3D 辽阔波涛 + 远处水墨月轮 + 海天星辰
      const cols = Math.round(Math.sqrt(n * 1.55));
      for (let i = 0; i < n; i++) {
        const p = this.particles[i];
        if (i < n * 0.72) {
          const idx = i;
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const rows = Math.ceil((n * 0.72) / cols);
          p.tx = (col / cols - 0.5) * 860;
          p.tz = (row / rows - 0.5) * 560;
          p.ty = 80;
          p.colorIdx = p.w > 0.85 ? 3 : i % 3;
        } else if (i < n * 0.86) {
          // 远方悬月
          const angle = p.u * Math.PI * 2;
          const rad = Math.sqrt(p.v) * 68;
          p.tx = 165 + Math.cos(angle) * rad;
          p.ty = -145 + Math.sin(angle) * rad;
          p.tz = 260;
          p.colorIdx = 3;
        } else {
          // 苍穹星尘
          p.tx = (p.u - 0.5) * 920;
          p.ty = -250 + p.v * 180;
          p.tz = (p.w - 0.5) * 520;
          p.colorIdx = p.w > 0.7 ? 3 : 2;
        }
      }
    } else if (id === 'kunlun') {
      // 昆仑：3D 千里青绿重峦 + 山腰云雾带
      const gridTotal = this.mountainRows * this.mountainCols;
      for (let i = 0; i < n; i++) {
        const p = this.particles[i];
        if (i < gridTotal) {
          const r = Math.floor(i / this.mountainCols);
          const c = i % this.mountainCols;
          const x = (c / (this.mountainCols - 1) - 0.5) * 860;
          const z = (r / (this.mountainRows - 1) - 0.5) * 540;
          const h = ridgeHeight(x, z);
          p.tx = x;
          p.ty = 95 - h;
          p.tz = z;
          p.colorIdx = h > 55 ? 3 : h > 10 ? 0 : 1;
        } else if (i < gridTotal + 420) {
          // 环绕山腰流动云岚
          p.tx = (p.u - 0.5) * 920;
          p.ty = 25 + (p.v - 0.5) * 65;
          p.tz = (p.w - 0.5) * 520;
          p.colorIdx = 2;
        } else {
          // 山巅星辉
          p.tx = (p.u - 0.5) * 960;
          p.ty = -240 + p.v * 180;
          p.tz = (p.w - 0.5) * 540;
          p.colorIdx = 3;
        }
      }
    } else if (id === 'xingqiong') {
      // 星穹：双旋臂银河 + 三层浑天仪金色星轨环
      for (let i = 0; i < n; i++) {
        const p = this.particles[i];
        if (i < n * 0.62) {
          // 银河旋臂
          const arm = i % 2;
          const dist = Math.pow(p.u, 0.82) * 340;
          const angle = dist * 0.02 + arm * Math.PI + (p.v - 0.5) * 0.85;
          p.tx = Math.cos(angle) * dist;
          p.tz = Math.sin(angle) * dist;
          p.ty = (p.w - 0.5) * (85 * (1 - dist / 420) + 16);
          p.colorIdx = p.w > 0.82 ? 3 : i % 3;
        } else if (i < n * 0.9) {
          // 三层浑天仪星轨环
          const ringIdx = i % 3;
          const theta = p.u * Math.PI * 2;
          const r = 165 + ringIdx * 48;
          let x = Math.cos(theta) * r;
          let y = Math.sin(theta) * r;
          let z = 0;
          if (ringIdx === 0) {
            // 倾斜 35°
            const ny = y * Math.cos(0.6) - z * Math.sin(0.6);
            const nz = y * Math.sin(0.6) + z * Math.cos(0.6);
            y = ny;
            z = nz;
          } else if (ringIdx === 1) {
            const nx = x * Math.cos(0.8) - z * Math.sin(0.8);
            const nz = x * Math.sin(0.8) + z * Math.cos(0.8);
            x = nx;
            z = nz;
          } else {
            const ny = y * Math.cos(-0.55) - z * Math.sin(-0.55);
            const nz = y * Math.sin(-0.55) + z * Math.cos(-0.55);
            y = ny;
            z = nz;
          }
          p.tx = x;
          p.ty = y;
          p.tz = z;
          p.colorIdx = 3;
        } else {
          // 远景二十八宿星点
          const phi = Math.acos(2 * p.u - 1);
          const theta = p.v * Math.PI * 2;
          const r = 360 + p.w * 120;
          p.tx = r * Math.sin(phi) * Math.cos(theta);
          p.ty = r * Math.sin(phi) * Math.sin(theta);
          p.tz = r * Math.cos(phi);
          p.colorIdx = 2;
        }
      }
    } else {
      // 归墟：双螺旋引力漩涡 + 吸积盘 + 垂直喷流
      for (let i = 0; i < n; i++) {
        const p = this.particles[i];
        if (i < n * 0.78) {
          const arm = i % 3;
          const r = 42 + Math.pow(p.u, 0.9) * 320;
          const angle = arm * ((Math.PI * 2) / 3) + Math.log(r) * 2.2 + (p.v - 0.5) * 0.5;
          p.tx = Math.cos(angle) * r;
          p.tz = Math.sin(angle) * r;
          p.ty = (p.w - 0.5) * (24 + r * 0.08) + Math.exp(-r / 90) * 55 * (p.w > 0.5 ? 1 : -1);
          p.colorIdx = r < 110 ? 2 : i % 4;
        } else {
          // 归墟中心上下星尘喷流
          const sign = i % 2 === 0 ? 1 : -1;
          const dist = 20 + p.u * 250;
          const spread = 8 + dist * 0.16;
          const ang = p.v * Math.PI * 2;
          p.tx = Math.cos(ang) * spread * p.w;
          p.tz = Math.sin(ang) * spread * p.w;
          p.ty = sign * dist;
          p.colorIdx = p.w > 0.5 ? 3 : 0;
        }
      }
    }
  }

  onPointerMove(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;
    this.camera.targetRotY = ((x / Math.max(this.width, 1)) - 0.5) * 0.48;
    this.camera.targetRotX = ((y / Math.max(this.height, 1)) - 0.5) * 0.28;

    this.trail.push({
      x,
      y,
      life: 1.0,
      size: 2.2 + Math.random() * 2.6,
    });
    if (this.trail.length > 36) this.trail.shift();
  }

  onPointerLeave() {
    this.pointer.active = false;
    this.pointer.holding = false;
    this.camera.targetRotX = 0;
    this.camera.targetRotY = 0;
  }

  startHold(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.holding = true;
    this.pointer.holdCharge = 0;
  }

  endHold(x, y, wasClick) {
    const charge = this.pointer.holdCharge;
    this.pointer.holding = false;
    this.pointer.holdCharge = 0;

    if (charge > 0.22) {
      // 聚灵绽放：强力双层涟漪 + 超新星火花
      this.triggerRipple(x, y, true);
      this._spawnBurst(x, y, Math.min(72, Math.floor(28 + charge * 45)));
      return true;
    }
    if (wasClick) {
      this.triggerRipple(x, y, false);
      this._spawnBurst(x, y, 16);
    }
    return false;
  }

  triggerRipple(x, y, intense = false) {
    const palette = this.realms[this.realmIndex].palette;
    this.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: intense ? 300 : 170,
      alpha: intense ? 0.95 : 0.7,
      color: intense ? '#e8c47c' : palette[0],
      speed: intense ? 360 : 230,
    });
    if (intense) {
      this.ripples.push({
        x,
        y,
        radius: 10,
        maxRadius: 210,
        alpha: 0.75,
        color: palette[2],
        speed: 250,
      });
    }
  }

  _spawnBurst(x, y, count) {
    const palette = this.realms[this.realmIndex].palette;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 240;
      this.burstSparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1.0,
        size: 1.5 + Math.random() * 2.5,
        color: palette[i % palette.length],
      });
    }
  }

  render(dt) {
    this.time += dt;
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const realm = this.realms[this.realmIndex];
    const palette = realm.palette;
    const id = realm.id;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // 平滑视差角度
    this.camera.rotX += (this.camera.targetRotX - this.camera.rotX) * Math.min(1, dt * 4);
    this.camera.rotY += (this.camera.targetRotY - this.camera.rotY) * Math.min(1, dt * 4);

    if (this.pointer.holding) {
      this.pointer.holdCharge = Math.min(1.2, this.pointer.holdCharge + dt * 0.95);
    }

    const fov = 620;
    const cx = w * 0.5;
    const cy = h * 0.52;
    const autoSpin = id === 'xingqiong' ? this.time * 0.14 : id === 'guixu' ? this.time * 0.28 : this.time * 0.04;
    const cosY = Math.cos(this.camera.rotY + autoSpin);
    const sinY = Math.sin(this.camera.rotY + autoSpin);
    const baseTiltX = id === 'canghai' ? 0.26 : id === 'kunlun' ? 0.22 : id === 'guixu' ? 0.45 : 0.18;
    const cosX = Math.cos(this.camera.rotX + baseTiltX);
    const sinX = Math.sin(this.camera.rotX + baseTiltX);

    const projected = new Array(this.particles.length);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      let targetX = p.tx;
      let targetY = p.ty;
      let targetZ = p.tz;

      // 意境实时动态微调
      if (id === 'canghai' && i < this.particles.length * 0.72) {
        const wave1 = Math.sin(p.tx * 0.018 + this.time * 1.9) * 18;
        const wave2 = Math.cos(p.tz * 0.022 - this.time * 1.4) * 14;
        targetY = 85 + wave1 + wave2;
      } else if (id === 'kunlun') {
        const gridTotal = this.mountainRows * this.mountainCols;
        if (i >= gridTotal && i < gridTotal + 420) {
          targetX = ((p.tx + this.time * 24 + 460) % 920) - 460;
        }
      }

      // 缓动趋近目标位置
      const ease = Math.min(1, dt * 3.8);
      p.x += (targetX - p.x) * ease;
      p.y += (targetY - p.y) * ease;
      p.z += (targetZ - p.z) * ease;

      // 3D 旋转与透视投影
      const rx = p.x * cosY - p.z * sinY;
      const rz1 = p.x * sinY + p.z * cosY;
      const ry = p.y * cosX - rz1 * sinX;
      const rz = p.y * sinX + rz1 * cosX + 460;

      if (rz < 30) {
        projected[i] = null;
        continue;
      }

      const scale = fov / rz;
      let sx = cx + rx * scale;
      let sy = cy + ry * scale;

      // 指针聚灵或推斥
      if (this.pointer.active) {
        const dx = sx - this.pointer.x;
        const dy = sy - this.pointer.y;
        const dist = Math.hypot(dx, dy);
        if (this.pointer.holding && dist < 340) {
          const pull = (1 - dist / 340) * Math.min(0.65, this.pointer.holdCharge * 0.55);
          sx -= dx * pull;
          sy -= dy * pull;
        } else if (dist < 115 && dist > 1) {
          const push = (1 - dist / 115) * 18;
          sx += (dx / dist) * push;
          sy += (dy / dist) * push;
        }
      }

      projected[i] = { sx, sy, scale, depth: rz };
    }

    // 昆仑专属：绘制青绿与鎏金山脊等高光脉连线
    if (id === 'kunlun') {
      ctx.lineWidth = 0.8;
      for (let r = 0; r < this.mountainRows; r++) {
        ctx.beginPath();
        let started = false;
        for (let c = 0; c < this.mountainCols; c++) {
          const idx = r * this.mountainCols + c;
          const pt = projected[idx];
          if (!pt) {
            started = false;
            continue;
          }
          if (!started) {
            ctx.moveTo(pt.sx, pt.sy);
            started = true;
          } else {
            ctx.lineTo(pt.sx, pt.sy);
          }
        }
        ctx.strokeStyle = r % 3 === 0 ? 'rgba(232, 196, 124, 0.16)' : 'rgba(79, 209, 165, 0.14)';
        ctx.stroke();
      }
    }

    // 绘制全部粒子
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.particles.length; i++) {
      const pt = projected[i];
      if (!pt) continue;
      const p = this.particles[i];
      const twinkle = 0.7 + 0.3 * Math.sin(this.time * 2.2 + p.phase);
      const radius = Math.max(0.6, p.size * pt.scale * 0.72);
      ctx.globalAlpha = Math.min(0.95, p.alpha * twinkle * Math.min(1.1, pt.scale));
      ctx.fillStyle = palette[p.colorIdx];
      ctx.beginPath();
      ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 星穹专属：随机划过流星
    if (id === 'xingqiong') {
      this._updateMeteors(ctx, dt, w, h);
    }

    // 绘制长按蓄力鎏金星阵
    if (this.pointer.holding && this.pointer.holdCharge > 0.08) {
      this._drawChargeSeal(ctx, this.pointer.x, this.pointer.y, this.pointer.holdCharge);
    }

    // 绘制水墨流光指针尾迹
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const t = this.trail[i];
      t.life -= dt * 2.4;
      if (t.life <= 0) {
        this.trail.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = t.life * 0.45;
      ctx.fillStyle = '#e8c47c';
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.size * t.life, 0, Math.PI * 2);
      ctx.fill();
    }

    // 绘制水墨涟漪
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.radius += rp.speed * dt;
      rp.alpha -= dt * 0.85;
      if (rp.alpha <= 0 || rp.radius >= rp.maxRadius) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = rp.alpha;
      ctx.strokeStyle = rp.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 绘制星尘迸发火花
    for (let i = this.burstSparks.length - 1; i >= 0; i--) {
      const sp = this.burstSparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= 0.96;
      sp.vy *= 0.96;
      sp.life -= dt * 1.15;
      if (sp.life <= 0) {
        this.burstSparks.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = sp.life * 0.9;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _updateMeteors(ctx, dt, w, h) {
    this.nextMeteorTime -= dt;
    if (this.nextMeteorTime <= 0) {
      this.nextMeteorTime = 2.4 + Math.random() * 3.5;
      this.meteors.push({
        x: Math.random() * w * 0.8 + w * 0.1,
        y: Math.random() * h * 0.35,
        vx: 380 + Math.random() * 240,
        vy: 160 + Math.random() * 120,
        life: 1.0,
      });
    }

    for (let i = this.meteors.length - 1; i >= 0; i--) {
      const m = this.meteors[i];
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt * 1.25;
      if (m.life <= 0) {
        this.meteors.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.16, m.y - m.vy * 0.16);
      grad.addColorStop(0, `rgba(243, 206, 122, ${m.life})`);
      grad.addColorStop(1, 'rgba(243, 206, 122, 0)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(m.x - m.vx * 0.16, m.y - m.vy * 0.16);
      ctx.stroke();
    }
  }

  _drawChargeSeal(ctx, x, y, charge) {
    const r = 24 + charge * 36;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.time * 1.8);
    ctx.globalAlpha = Math.min(0.9, charge * 0.85);
    ctx.strokeStyle = '#e8c47c';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  exportWallpaper(bgCanvas, realm) {
    const out = document.createElement('canvas');
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    const octx = out.getContext('2d');

    // 合成底层 WebGL 云海 + 粒子宇宙
    octx.drawImage(bgCanvas, 0, 0, out.width, out.height);
    octx.drawImage(this.canvas, 0, 0, out.width, out.height);

    // 右下角绘制意境落款与朱砂印章「山海」
    const pad = Math.round(out.width * 0.036);
    const scale = Math.max(1, out.width / 1400);
    octx.save();
    octx.fillStyle = 'rgba(244, 240, 232, 0.88)';
    octx.font = `600 ${Math.round(28 * scale)}px "Source Han Serif SC", "Noto Serif SC", "Songti SC", serif`;
    octx.textAlign = 'right';
    octx.fillText(`山海 · ${realm.name}`, out.width - pad - 44 * scale, out.height - pad - 12 * scale);

    octx.fillStyle = 'rgba(232, 196, 124, 0.78)';
    octx.font = `${Math.round(13 * scale)}px Consolas, monospace`;
    octx.fillText('SHANHAI-CODE.GITHUB.IO', out.width - pad - 44 * scale, out.height - pad + 10 * scale);

    // 朱砂印章
    const sealSize = Math.round(32 * scale);
    const sx = out.width - pad - sealSize;
    const sy = out.height - pad - sealSize + 8 * scale;
    octx.fillStyle = '#c94038';
    octx.fillRect(sx, sy, sealSize, sealSize);
    octx.strokeStyle = 'rgba(249, 243, 231, 0.6)';
    octx.lineWidth = Math.max(1, scale);
    octx.strokeRect(sx + 2 * scale, sy + 2 * scale, sealSize - 4 * scale, sealSize - 4 * scale);
    octx.fillStyle = '#f9f3e7';
    octx.textAlign = 'center';
    octx.font = `bold ${Math.round(12 * scale)}px "Songti SC", serif`;
    octx.fillText('山', sx + sealSize / 2, sy + sealSize * 0.44);
    octx.fillText('海', sx + sealSize / 2, sy + sealSize * 0.84);
    octx.restore();

    const link = document.createElement('a');
    link.download = `shanhai-${realm.id}-wallpaper.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }
}
