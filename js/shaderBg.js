const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;

  uniform vec2 u_res;
  uniform float u_time;
  uniform vec2 u_mouse;
  uniform vec3 u_col0;
  uniform vec3 u_col1;
  uniform vec3 u_col2;
  uniform vec3 u_glow;
  uniform float u_speed;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return val;
  }

  void main() {
    vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
    vec2 p = (v_uv - 0.5) * aspect * 2.1;
    float t = u_time * u_speed;

    // 域扭曲 FBM 水墨云海
    vec2 q = vec2(
      fbm(p + vec2(0.0, t * 0.45)),
      fbm(p + vec2(5.2, -t * 0.35))
    );
    vec2 r = vec2(
      fbm(p + 2.4 * q + vec2(1.7, 9.2) + 0.18 * t),
      fbm(p + 2.4 * q + vec2(8.3, 2.8) - 0.14 * t)
    );
    float f = fbm(p + 2.1 * r);

    // 三色水墨晕染层次
    vec3 col = mix(u_col0, u_col1, clamp(f * 1.45, 0.0, 1.0));
    col = mix(col, u_col2, clamp(dot(q, r) * 0.85, 0.0, 0.72));

    // 极微细宣纸纤维暗纹
    float grain = (hash(v_uv * u_res * 0.45 + fract(u_time * 0.01)) - 0.5) * 0.025;
    col += grain;

    // 鼠标跟随暖金灵光
    vec2 mPos = (u_mouse - 0.5) * aspect * 2.1;
    float mDist = length(p - mPos);
    float mGlow = exp(-mDist * mDist * 2.4) * 0.16;
    col += u_glow * mGlow;

    // 四周水墨暗角
    float vig = smoothstep(1.38, 0.25, length(v_uv - 0.5) * 1.35);
    col *= mix(0.45, 1.0, vig);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class ShaderBackground {
  constructor(canvas, initialRealm) {
    this.canvas = canvas;
    this.time = 0;
    this.mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    this.current = {
      col0: [...initialRealm.bgColors[0]],
      col1: [...initialRealm.bgColors[1]],
      col2: [...initialRealm.bgColors[2]],
      glow: [...initialRealm.accentGlow],
      speed: initialRealm.flowSpeed,
    };
    this.target = {
      col0: [...initialRealm.bgColors[0]],
      col1: [...initialRealm.bgColors[1]],
      col2: [...initialRealm.bgColors[2]],
      glow: [...initialRealm.accentGlow],
      speed: initialRealm.flowSpeed,
    };

    this.useWebGL = this._initWebGL();
    if (!this.useWebGL) {
      this.ctx2d = this.canvas.getContext('2d');
    }
    this.resize(window.innerWidth, window.innerHeight);
  }

  _initWebGL() {
    try {
      const gl = this.canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true,
      });
      if (!gl) return false;

      const vs = this._compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = this._compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      if (!vs || !fs) return false;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;

      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      this.gl = gl;
      this.prog = prog;
      this.u = {
        res: gl.getUniformLocation(prog, 'u_res'),
        time: gl.getUniformLocation(prog, 'u_time'),
        mouse: gl.getUniformLocation(prog, 'u_mouse'),
        col0: gl.getUniformLocation(prog, 'u_col0'),
        col1: gl.getUniformLocation(prog, 'u_col1'),
        col2: gl.getUniformLocation(prog, 'u_col2'),
        glow: gl.getUniformLocation(prog, 'u_glow'),
        speed: gl.getUniformLocation(prog, 'u_speed'),
      };
      return true;
    } catch {
      return false;
    }
  }

  _compile(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  setRealm(realm) {
    this.target.col0 = [...realm.bgColors[0]];
    this.target.col1 = [...realm.bgColors[1]];
    this.target.col2 = [...realm.bgColors[2]];
    this.target.glow = [...realm.accentGlow];
    this.target.speed = realm.flowSpeed;
  }

  setPointer(normX, normY) {
    this.mouse.tx = normX;
    this.mouse.ty = 1.0 - normY;
  }

  resize(width, height) {
    const scale = Math.min(window.devicePixelRatio || 1, 1.5) * 0.75;
    this.canvas.width = Math.max(1, Math.floor(width * scale));
    this.canvas.height = Math.max(1, Math.floor(height * scale));
    if (this.useWebGL) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  _lerpVec3(cur, tgt, k) {
    cur[0] += (tgt[0] - cur[0]) * k;
    cur[1] += (tgt[1] - cur[1]) * k;
    cur[2] += (tgt[2] - cur[2]) * k;
  }

  render(dt) {
    this.time += dt;
    const k = Math.min(1, dt * 2.4);
    this._lerpVec3(this.current.col0, this.target.col0, k);
    this._lerpVec3(this.current.col1, this.target.col1, k);
    this._lerpVec3(this.current.col2, this.target.col2, k);
    this._lerpVec3(this.current.glow, this.target.glow, k);
    this.current.speed += (this.target.speed - this.current.speed) * k;

    this.mouse.x += (this.mouse.tx - this.mouse.x) * Math.min(1, dt * 5);
    this.mouse.y += (this.mouse.ty - this.mouse.y) * Math.min(1, dt * 5);

    if (this.useWebGL) {
      const gl = this.gl;
      gl.uniform2f(this.u.res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.u.time, this.time);
      gl.uniform2f(this.u.mouse, this.mouse.x, this.mouse.y);
      gl.uniform3fv(this.u.col0, this.current.col0);
      gl.uniform3fv(this.u.col1, this.current.col1);
      gl.uniform3fv(this.u.col2, this.current.col2);
      gl.uniform3fv(this.u.glow, this.current.glow);
      gl.uniform1f(this.u.speed, this.current.speed);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    } else if (this.ctx2d) {
      this._renderFallback2D();
    }
  }

  _renderFallback2D() {
    const ctx = this.ctx2d;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const toRgb = (c) =>
      `rgb(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)})`;

    const grad = ctx.createRadialGradient(
      w * (0.5 + Math.sin(this.time * 0.2) * 0.08),
      h * (0.45 + Math.cos(this.time * 0.16) * 0.08),
      w * 0.05,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.8
    );
    grad.addColorStop(0, toRgb(this.current.col2));
    grad.addColorStop(0.5, toRgb(this.current.col1));
    grad.addColorStop(1, toRgb(this.current.col0));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }
}
