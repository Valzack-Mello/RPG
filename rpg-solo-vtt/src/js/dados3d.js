// Dados 3D (motor próprio em WebGL, sem bibliotecas): o resultado já vem sorteado de RPG.dados.rolar;
// aqui só se anima o lançamento, que termina exatamente com a face sorteada virada para cima.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const CHAVE = 'rpgsolo.dados3d';
  const modo = () => {
    try { const v = localStorage.getItem(CHAVE); return v === 'completo' || v === 'off' ? v : 'rapido'; } catch (e) { return 'rapido'; }
  };
  const setModo = (v) => { try { localStorage.setItem(CHAVE, v); } catch (e) {} };

  // ---------- matemática básica ----------
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  const m4mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
    return o;
  };
  const perspective = (fovy, asp, n, f) => {
    const t = 1 / Math.tan(fovy / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
  };
  const lookAt = (eye, tg, up) => {
    const z = nrm(sub(eye, tg)), x = nrm(cross(up, z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
  };
  // quaternions [x,y,z,w]
  const qAxis = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };
  const qMul = (a, b) => [
    a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
    a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
  ];
  const qNorm = (q) => { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; };
  const qSlerp = (a, b, t) => {
    let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    if (d < 0) { b = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }
    if (d > 0.9995) return qNorm([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)]);
    const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
    return [a[0] * wa + b[0] * wb, a[1] * wa + b[1] * wb, a[2] * wa + b[2] * wb, a[3] * wa + b[3] * wb];
  };
  const qRot = (q, v) => {
    const u = [q[0], q[1], q[2]], w = q[3];
    const t = mul(cross(u, v), 2);
    return add(add(v, mul(t, w)), cross(u, t));
  };
  const qMat = (q, p) => {
    const [x, y, z, w] = q;
    return new Float32Array([
      1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
      2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
      2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
      p[0], p[1], p[2], 1,
    ]);
  };
  // matriz de rotação 3x3 (linhas r[i][j]) -> quaternion
  const qDeMat = (r) => {
    const tr = r[0][0] + r[1][1] + r[2][2];
    let q;
    if (tr > 0) { const s = Math.sqrt(tr + 1) * 2; q = [(r[2][1] - r[1][2]) / s, (r[0][2] - r[2][0]) / s, (r[1][0] - r[0][1]) / s, s / 4]; }
    else if (r[0][0] > r[1][1] && r[0][0] > r[2][2]) { const s = Math.sqrt(1 + r[0][0] - r[1][1] - r[2][2]) * 2; q = [s / 4, (r[0][1] + r[1][0]) / s, (r[0][2] + r[2][0]) / s, (r[2][1] - r[1][2]) / s]; }
    else if (r[1][1] > r[2][2]) { const s = Math.sqrt(1 + r[1][1] - r[0][0] - r[2][2]) * 2; q = [(r[0][1] + r[1][0]) / s, s / 4, (r[1][2] + r[2][1]) / s, (r[0][2] - r[2][0]) / s]; }
    else { const s = Math.sqrt(1 + r[2][2] - r[0][0] - r[1][1]) * 2; q = [(r[0][2] + r[2][0]) / s, (r[1][2] + r[2][1]) / s, s / 4, (r[1][0] - r[0][1]) / s]; }
    return qNorm(q);
  };
  // rotação mais curta que leva o vetor a até o vetor b
  const qDeA_B = (a, b) => {
    a = nrm(a); b = nrm(b);
    const d = dot(a, b);
    if (d > 0.99999) return [0, 0, 0, 1];
    if (d < -0.99999) { const ax = Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0]); return qAxis(nrm(ax), Math.PI); }
    const c = cross(a, b);
    return qNorm([c[0], c[1], c[2], 1 + d]);
  };

  // ---------- formas dos dados ----------
  const PHI = (1 + Math.sqrt(5)) / 2;
  function vertices(tipo) {
    const P = [];
    const sg = [-1, 1];
    if (tipo === 'd4') return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    if (tipo === 'd6') { for (const x of sg) for (const y of sg) for (const z of sg) P.push([x, y, z]); return P; }
    if (tipo === 'd8') return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (tipo === 'd12') {
      for (const x of sg) for (const y of sg) for (const z of sg) P.push([x, y, z]);
      for (const a of sg) for (const b of sg) { P.push([0, a / PHI, b * PHI]); P.push([a / PHI, b * PHI, 0]); P.push([a * PHI, 0, b / PHI]); }
      return P;
    }
    if (tipo === 'd20') {
      for (const a of sg) for (const b of sg) { P.push([0, a, b * PHI]); P.push([a, b * PHI, 0]); P.push([a * PHI, 0, b]); }
      return P;
    }
    // d10: trapezoedro pentagonal
    const z0 = 0.105, ring = [];
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5; ring.push([Math.cos(a), k % 2 ? -z0 : z0, Math.sin(a)]); }
    const n = cross(sub(ring[1], ring[0]), sub(ring[2], ring[0]));
    const h = dot(n, ring[0]) / n[1];
    return [...ring, [0, h, 0], [0, -h, 0]];
  }
  const RAIO = { d4: 1.08, d6: 0.98, d8: 1.0, d10: 1.0, d12: 1.02, d20: 1.06 };
  const COR = { d4: '#2f8f4e', d6: '#b8323a', d8: '#2f6fb8', d10: '#d9822b', d12: '#7a3fb8', d20: '#8a2f6a', tens: '#1f8f8f' };

  // faces de um poliedro convexo a partir dos vértices
  function faces(P) {
    const n = P.length, eps = 1e-4, planos = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
      let nv = cross(sub(P[j], P[i]), sub(P[k], P[i]));
      const l = len(nv);
      if (l < 1e-9) continue;
      nv = mul(nv, 1 / l);
      let d = dot(nv, P[i]), pos = 0, neg = 0;
      for (let m = 0; m < n; m++) { const s = dot(nv, P[m]) - d; if (s > eps) pos++; else if (s < -eps) neg++; if (pos && neg) break; }
      if (pos && neg) continue;
      if (pos) { nv = mul(nv, -1); d = -d; }
      if (planos.some((p) => dot(p.n, nv) > 0.9999 && Math.abs(p.d - d) < 1e-4)) continue;
      planos.push({ n: nv, d });
    }
    return planos.map((pl) => {
      const idx = [];
      for (let m = 0; m < n; m++) if (Math.abs(dot(pl.n, P[m]) - pl.d) < eps) idx.push(m);
      const c = idx.reduce((s, m) => add(s, P[m]), [0, 0, 0]).map((x) => x / idx.length);
      // "cima" da face: direção do vértice mais distante do centro
      let far = idx[0], fd = -1;
      for (const m of idx) { const dd = len(sub(P[m], c)); if (dd > fd + 1e-6) { fd = dd; far = m; } }
      const up = nrm(sub(P[far], c));
      const right = cross(up, pl.n);
      const pts = idx.map((m) => { const v = sub(P[m], c); return { m, x: dot(v, right), y: dot(v, up) }; });
      pts.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
      return { n: pl.n, c, up, right, pts, raio: Math.max(...pts.map((p) => Math.hypot(p.x, p.y))) };
    });
  }

  // monta (e guarda) a geometria e a textura de um tipo de dado; `rotulos` = [{txt, val}] por face (ou por vértice no d4)
  const cache = {};
  let gl = null, prog = null, progSom = null, canvas = null, bufSom = null;

  function criarForma(chave, tipo, rotulos, corBase) {
    if (cache[chave]) return cache[chave];
    const base = vertices(tipo);
    const rc = Math.max(...base.map(len));
    const esc = (RAIO[tipo] || 1) / rc;
    const P = base.map((v) => mul(v, esc));
    const F = faces(P);
    const eh4 = tipo === 'd4';
    const nFaces = F.length;
    const cols = Math.ceil(Math.sqrt(nFaces));
    const TAM = 1024, cel = TAM / cols;
    const cv = document.createElement('canvas');
    cv.width = cv.height = TAM;
    const cx = cv.getContext('2d');
    cx.fillStyle = corBase;
    cx.fillRect(0, 0, TAM, TAM);
    const pos = [], nor = [], uv = [], idx = [];
    F.forEach((f, i) => {
      const col = i % cols, lin = Math.floor(i / cols);
      const px = (col + 0.5) * cel, py = (lin + 0.5) * cel;
      const s = (0.46 * cel) / f.raio;
      // textura da célula
      const grad = cx.createRadialGradient(px, py, cel * 0.05, px, py, cel * 0.6);
      grad.addColorStop(0, corBase);
      grad.addColorStop(1, '#000a');
      cx.fillStyle = corBase;
      cx.fillRect(col * cel, lin * cel, cel, cel);
      cx.beginPath();
      f.pts.forEach((p, k) => { const X = px + p.x * s, Y = py - p.y * s; k ? cx.lineTo(X, Y) : cx.moveTo(X, Y); });
      cx.closePath();
      cx.fillStyle = grad;
      cx.fill();
      cx.lineWidth = cel * 0.03;
      cx.strokeStyle = 'rgba(255,230,160,.65)';
      cx.stroke();
      cx.textAlign = 'center';
      cx.textBaseline = 'middle';
      cx.lineJoin = 'round';
      if (eh4) {
        const fs = cel * 0.2;
        cx.font = `700 ${fs}px Georgia, serif`;
        f.pts.forEach((p) => {
          const X = px + p.x * s * 0.62, Y = py - p.y * s * 0.62;
          cx.save();
          cx.translate(X, Y);
          cx.rotate(Math.atan2(p.x, p.y));
          cx.lineWidth = fs * 0.16; cx.strokeStyle = 'rgba(0,0,0,.75)'; cx.strokeText(rotulos[p.m].txt, 0, 0);
          cx.fillStyle = '#fff'; cx.fillText(rotulos[p.m].txt, 0, 0);
          cx.restore();
        });
      } else {
        const txt = String(rotulos[i].txt);
        const fs = cel * (txt.length > 2 ? 0.2 : txt.length > 1 ? 0.27 : 0.36) * Math.min(1, (f.raio < 0.7 ? 0.8 : 1));
        cx.font = `700 ${fs}px Georgia, serif`;
        cx.lineWidth = fs * 0.14; cx.strokeStyle = 'rgba(0,0,0,.8)'; cx.strokeText(txt, px, py);
        cx.fillStyle = '#fff'; cx.fillText(txt, px, py);
        if (/^[69]$/.test(txt) && nFaces > 6) { cx.fillRect(px - fs * 0.22, py + fs * 0.5, fs * 0.44, fs * 0.07); }
      }
      // geometria da face (leque de triângulos, sentido anti-horário visto de fora)
      const base0 = pos.length / 3;
      f.pts.forEach((p) => {
        const v = P[p.m];
        pos.push(v[0], v[1], v[2]);
        nor.push(f.n[0], f.n[1], f.n[2]);
        uv.push((px + p.x * s) / TAM, 1 - (py - p.y * s) / TAM);
      });
      for (let k = 1; k < f.pts.length - 1; k++) idx.push(base0, base0 + k, base0 + k + 1);
    });
    const buf = (dados, alvo) => { const b = gl.createBuffer(); gl.bindBuffer(alvo, b); gl.bufferData(alvo, dados, gl.STATIC_DRAW); return b; };
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    cache[chave] = {
      tipo, P, F, rotulos, tex, raio: RAIO[tipo] || 1, nIdx: idx.length,
      bPos: buf(new Float32Array(pos), gl.ARRAY_BUFFER), bNor: buf(new Float32Array(nor), gl.ARRAY_BUFFER),
      bUv: buf(new Float32Array(uv), gl.ARRAY_BUFFER), bIdx: buf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER),
    };
    return cache[chave];
  }

  // ---------- WebGL ----------
  let falhou = false;
  function iniciar() {
    if (gl) return true;
    if (falhou) return false;
    try {
      canvas = document.createElement('canvas');
      canvas.className = 'dados3d-tela';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483000;display:none';
      gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true });
      if (!gl) throw new Error('sem WebGL');
      document.body.append(canvas);
      const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const pg = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
      prog = pg(
        'attribute vec3 aPos;attribute vec3 aNor;attribute vec2 aUv;uniform mat4 uVP;uniform mat4 uModel;varying vec3 vN;varying vec2 vUv;varying vec3 vW;void main(){vec4 w=uModel*vec4(aPos,1.0);vW=w.xyz;vN=mat3(uModel)*aNor;vUv=aUv;gl_Position=uVP*w;}',
        'precision mediump float;varying vec3 vN;varying vec2 vUv;varying vec3 vW;uniform sampler2D uTex;uniform vec3 uEye;uniform float uAlpha;void main(){vec3 n=normalize(vN);vec3 L=normalize(vec3(-0.35,1.0,0.55));vec3 V=normalize(uEye-vW);vec3 H=normalize(L+V);float d=max(dot(n,L),0.0);float s=pow(max(dot(n,H),0.0),42.0)*0.5;vec3 t=texture2D(uTex,vUv).rgb;vec3 c=t*(0.4+0.8*d)+vec3(s);gl_FragColor=vec4(c*uAlpha,uAlpha);}'
      );
      progSom = pg(
        'attribute vec2 aP;uniform mat4 uVP;uniform vec3 uC;uniform float uS;varying vec2 vP;void main(){vP=aP;gl_Position=uVP*vec4(uC.x+aP.x*uS,0.01,uC.z+aP.y*uS,1.0);}',
        'precision mediump float;varying vec2 vP;uniform float uA;void main(){float a=smoothstep(1.0,0.15,length(vP))*uA;gl_FragColor=vec4(0.0,0.0,0.0,a);}'
      );
      bufSom = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bufSom);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    } catch (e) {
      falhou = true;
      gl = null;
      if (canvas && canvas.parentNode) canvas.remove();
      if (window.console) console.warn('Dados 3D indisponíveis:', e && e.message);
      return false;
    }
  }

  // ---------- cena ----------
  const dados = []; // dados em cena
  let rodando = false, fatia = 0;
  const EYE_BASE = [0, 11, 8.5];

  function camera() {
    const w = innerWidth, h = innerHeight, asp = w / h;
    const k = Math.max(1, 1.55 / asp);
    const eye = mul(EYE_BASE, k);
    const proj = perspective((38 * Math.PI) / 180, asp, 0.5, 80);
    const vp = m4mul(proj, lookAt(eye, [0, 0, 0.6], [0, 1, 0]));
    return { vp, eye, asp, meiaLargura: 7.2 * Math.max(1, 1.55 / asp) * Math.min(asp, 1.55) };
  }

  // cria a animação de um dado. alvo = valor que deve ficar para cima
  function novoDado(sp, valor, restX, restZ, inicio, rapido, sentido) {
    const forma = criarForma(sp.chave, sp.tipo, sp.rotulos, sp.cor);
    // face (ou vértice, no d4) correspondente ao valor
    let alvoQ, ok = false;
    if (forma.tipo === 'd4') {
      const m = Math.max(0, sp.rotulos.findIndex((r) => r.val === valor));
      alvoQ = qMul(qAxis([0, 1, 0], Math.random() * Math.PI * 2), qDeA_B(forma.P[m], [0, 1, 0]));
    } else {
      let fi = forma.F.findIndex((_, i) => sp.rotulos[i].val === valor);
      if (fi < 0) fi = 0;
      const f = forma.F[fi];
      const a = f.up, b = f.n, c = cross(a, b);
      const L = [a, b, c], W = [[0, 0, -1], [0, 1, 0], [1, 0, 0]];
      const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) R[i][j] += W[k][i] * L[k][j];
      alvoQ = qMul(qAxis([0, 1, 0], (Math.random() - 0.5) * 0.7), qDeMat(R));
    }
    let minY = 1e9;
    for (const v of forma.P) minY = Math.min(minY, qRot(alvoQ, v)[1]);
    const lado = sentido === -1 || sentido === 1 ? sentido : Math.random() < 0.5 ? -1 : 1; // -1 = sai da esquerda, 1 = sai da direita
    const eixo = nrm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]);
    return {
      forma, valor, sp, t0: performance.now() + inicio, dur: rapido ? 0.72 : 1.45, descanso: rapido ? 0.5 : 1.0, fade: rapido ? 0.2 : 0.35,
      ini: [lado * (9 + Math.random() * 2), 5.5 + Math.random() * 2, restZ + (Math.random() - 0.5) * 3], fim: [restX, restZ],
      yRepouso: -minY, qIni: qNorm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]),
      eixo, giro: (rapido ? 9 : 13) + Math.random() * 6, alvoQ, estado: [0, 1, 0, 1, 1], alfa: 1, pos: [0, 5, 0], q: [0, 0, 0, 1], pulado: false,
    };
  }

  function atualizar(d, agora) {
    let t = (agora - d.t0) / 1000;
    if (t < 0) { d.alfa = 0; return; }
    if (d.pulado) t = Math.max(t, d.dur);
    const u = Math.min(1, t / d.dur);
    const raio = d.forma.raio;
    const bl = sstep(0.55, 1, u);
    const chao = lerp(raio, d.yRepouso, sstep(0.6, 1, u));
    // quedas e quiques
    const seg = [[0.38, 0], [0.27, 1.9], [0.18, 0.8], [0.12, 0.3], [0.05, 0.1]];
    let y = chao, acc = 0;
    for (let i = 0; i < seg.length; i++) {
      const [fr, pico] = seg[i];
      if (u <= acc + fr + 1e-9 || i === seg.length - 1) {
        const w = Math.max(0, Math.min(1, (u - acc) / fr));
        y = i === 0 ? chao + (d.ini[1] - chao) * (1 - w * w) : chao + pico * 4 * w * (1 - w);
        break;
      }
      acc += fr;
    }
    const e = 1 - Math.pow(1 - u, 3);
    d.pos = [lerp(d.ini[0], d.fim[0], e), y, lerp(d.ini[2], d.fim[1], e)];
    const ang = d.giro * (1 - (1 - u) * (1 - u));
    const qs = qMul(qAxis(d.eixo, ang), d.qIni);
    d.q = u >= 1 ? d.alvoQ : qSlerp(qs, d.alvoQ, bl);
    d.alfa = 1;
    const apos = t - d.dur - d.descanso;
    if (apos > 0) d.alfa = Math.max(0, 1 - apos / d.fade);
    if (d.alfa <= 0) d.morto = true;
    d.u = u;
  }

  function desenhar() {
    const agora = performance.now();
    dados.forEach((d) => atualizar(d, agora));
    for (let i = dados.length - 1; i >= 0; i--) if (dados[i].morto) dados.splice(i, 1);
    if (!dados.length) { rodando = false; canvas.style.display = 'none'; return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.round(innerWidth * dpr), H = Math.round(innerHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const cam = camera();
    // sombras
    gl.useProgram(progSom);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufSom);
    const aP = gl.getAttribLocation(progSom, 'aP');
    gl.enableVertexAttribArray(aP);
    gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(progSom, 'uVP'), false, cam.vp);
    gl.depthMask(false);
    for (const d of dados) {
      if (d.alfa <= 0) continue;
      const alt = Math.max(0, d.pos[1] - d.yRepouso);
      gl.uniform3f(gl.getUniformLocation(progSom, 'uC'), d.pos[0], 0, d.pos[2]);
      gl.uniform1f(gl.getUniformLocation(progSom, 'uS'), d.forma.raio * (1.5 + alt * 0.12));
      gl.uniform1f(gl.getUniformLocation(progSom, 'uA'), Math.max(0.12, 0.55 - alt * 0.08) * d.alfa);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    gl.depthMask(true);
    gl.disableVertexAttribArray(aP);
    // dados
    gl.useProgram(prog);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uVP'), false, cam.vp);
    gl.uniform3fv(gl.getUniformLocation(prog, 'uEye'), cam.eye);
    const loc = { p: gl.getAttribLocation(prog, 'aPos'), n: gl.getAttribLocation(prog, 'aNor'), u: gl.getAttribLocation(prog, 'aUv') };
    for (const d of dados) {
      if (d.alfa <= 0) continue;
      const f = d.forma;
      gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uModel'), false, qMat(d.q, d.pos));
      gl.uniform1f(gl.getUniformLocation(prog, 'uAlpha'), d.alfa);
      gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.bindBuffer(gl.ARRAY_BUFFER, f.bPos); gl.enableVertexAttribArray(loc.p); gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, f.bNor); gl.enableVertexAttribArray(loc.n); gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, f.bUv); gl.enableVertexAttribArray(loc.u); gl.vertexAttribPointer(loc.u, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, f.bIdx);
      gl.drawElements(gl.TRIANGLES, f.nIdx, gl.UNSIGNED_SHORT, 0);
    }
    requestAnimationFrame(desenhar);
  }

  // ---------- especificação de cada tipo ----------
  function especificacao(lados, tipoDezenas) {
    const num = (n) => Array.from({ length: n }, (_, i) => ({ txt: String(i + 1), val: i + 1 }));
    if (lados === 4) return { chave: 'd4', tipo: 'd4', cor: COR.d4, rotulos: num(4) };
    if (lados === 6) return { chave: 'd6', tipo: 'd6', cor: COR.d6, rotulos: num(6) };
    if (lados === 8) return { chave: 'd8', tipo: 'd8', cor: COR.d8, rotulos: num(8) };
    if (lados === 10) return { chave: 'd10', tipo: 'd10', cor: COR.d10, rotulos: num(10) };
    if (lados === 12) return { chave: 'd12', tipo: 'd12', cor: COR.d12, rotulos: num(12) };
    if (lados === 20) return { chave: 'd20', tipo: 'd20', cor: COR.d20, rotulos: num(20) };
    if (lados === 100) {
      return tipoDezenas
        ? { chave: 'd100t', tipo: 'd10', cor: COR.tens, rotulos: Array.from({ length: 10 }, (_, i) => ({ txt: i ? String(i * 10) : '00', val: i })) }
        : { chave: 'd100u', tipo: 'd10', cor: COR.d10, rotulos: Array.from({ length: 10 }, (_, i) => ({ txt: String(i), val: i })) };
    }
    if (lados >= 2 && lados < 20) {
      // dados "incomuns": usa o menor dado de verdade que comporta (d2 e d3 num d6) e repete os números nas faces que sobram
      const base = lados <= 3 ? 6 : [10, 12, 20].find((n) => n >= lados);
      const rot = Array.from({ length: base }, (_, i) => {
        const v = lados === 3 ? Math.floor(i / 2) + 1 : (i % lados) + 1; // d3: 1 1 2 2 3 3
        return { txt: String(v), val: v };
      });
      return { chave: 'x' + lados, tipo: 'd' + base, cor: COR['d' + base], rotulos: rot };
    }
    return null;
  }

  // ---------- entrada: junta as rolagens do mesmo instante num lançamento só ----------
  let pendentes = [], timer = null;
  function mostrar(lista) {
    if (modo() === 'off' || !lista || !lista.length) return;
    const sentido = RPG.dados3d && RPG.dados3d.lado; // quem está rolando (definido pela Batalha)
    pendentes.push(...lista.map((x) => ({ ...x, sentido })));
    if (!timer) timer = setTimeout(lancar, 30);
  }
  function lancar() {
    timer = null;
    const lista = pendentes;
    pendentes = [];
    if (modo() === 'off' || document.hidden || !iniciar()) return;
    const rapido = modo() === 'rapido';
    // expande: d100 vira dois dados
    const itens = [];
    for (const it of lista) {
      if (it.lados === 100) {
        const v = it.valor === 100 ? 0 : it.valor;
        const spD = especificacao(100, true), spU = especificacao(100, false);
        itens.push({ sp: spD, valor: Math.floor(v / 10), sentido: it.sentido }, { sp: spU, valor: v % 10, sentido: it.sentido });
      } else { const sp = especificacao(it.lados, false); if (sp) itens.push({ sp, valor: it.valor, sentido: it.sentido }); }
    }
    if (!itens.length) return;
    const vivos = dados.filter((d) => !d.morto).length;
    const livre = Math.max(0, 14 - vivos);
    const usar = itens.slice(0, livre);
    if (!usar.length) return;
    // fila de lançamento: linhas de até 5 dados, centradas
    const linhasZ = [0.2, 2.8, -2.4, 5.2, -4.8];
    const nLinha = vivos ? 1 + (fatia = (fatia + 1) % linhasZ.length) : (fatia = 0, 0);
    const porLinha = 5;
    const geral = Math.ceil(usar.length / porLinha);
    usar.forEach((it, i) => {
      const lin = Math.floor(i / porLinha), noLinha = Math.min(porLinha, usar.length - lin * porLinha), k = i % porLinha;
      const x = (k - (noLinha - 1) / 2) * 2.5;
      const z = linhasZ[(nLinha + lin) % linhasZ.length];
      dados.push(novoDado(it.sp, it.valor, x, z, i * 45, rapido, it.sentido));
    });
    if (geral && !rodando) {
      rodando = true;
      canvas.style.display = 'block';
      requestAnimationFrame(desenhar);
    }
  }

  // Esc pula a animação
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && dados.length) dados.forEach((d) => { if (!d.pulado) { d.pulado = true; d.descanso = Math.min(d.descanso, 0.15); d.fade = Math.min(d.fade, 0.15); } });
  }, true);

  // para testes: qual face ficou para cima em cada dado (compara com o valor pedido)
  function lerTopo() {
    return dados.map((d) => {
      const f = d.forma;
      let melhor = -1, my = -9;
      if (f.tipo === 'd4') f.P.forEach((v, i) => { const y = qRot(d.q, v)[1]; if (y > my) { my = y; melhor = i; } });
      else f.F.forEach((fc, i) => { const y = qRot(d.q, fc.n)[1]; if (y > my) { my = y; melhor = i; } });
      return { pedido: d.valor, lido: d.sp.rotulos[melhor].val, tipo: d.sp.chave, u: d.u, y: d.pos[1] };
    });
  }

  // resolve quando os dados em cena já pousaram (ou na hora, se a animação está desligada); nunca trava
  function esperar() {
    return new Promise((ok) => {
      if (modo() === 'off' || !gl && !pendentes.length && !timer && falhou) return ok();
      const ini = performance.now();
      const ver = () => {
        const voando = !!timer || dados.some((d) => !d.morto && !d.pulado && (d.u === undefined || d.u < 1));
        if (!voando || performance.now() - ini > 3500) return setTimeout(ok, voando ? 0 : 220);
        setTimeout(ver, 40);
      };
      ver();
    });
  }

  RPG.dados3d = { esperar, mostrar, modo, setModo, lerTopo, _dados: dados, disponivel: () => !falhou };
})();
