// Sinuca (bola 8) contra um NPC: física própria de bolas (colisão elástica, atrito, tabelas e caçapas) desenhada num canvas.
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const h = (t, p, ...k) => RPG.h(t, p, ...k.filter((x) => x != null && x !== false));
  const L = { x0: 30, y0: 30, x1: 690, y1: 350 }, R = 9, SUB = 4, ATRITO = 0.9935, W = 720, H = 380;
  const MX = (L.x0 + L.x1) / 2, MY = (L.y0 + L.y1) / 2;
  const BOCAS = [[L.x0 - 8, L.y0 - 8, 26], [L.x1 + 8, L.y0 - 8, 26], [L.x0 - 8, L.y1 + 8, 26], [L.x1 + 8, L.y1 + 8, 26], [MX, L.y0 - 10, 22], [MX, L.y1 + 10, 22]];
  const grupoDe = (n) => (n === 8 ? 'oito' : n < 8 ? 'lisa' : 'listrada');
  const NOME_G = { lisa: 'lisas', listrada: 'listradas' };
  const COR = ['#f4efe3', '#e8c21b', '#1f5fbf', '#c5282f', '#5b2a86', '#e8731b', '#1d7a3d', '#7a1f1f', '#111'];
  const corDe = (n) => COR[n === 8 ? 8 : ((n - 1) % 8) + 1] || COR[0];
  const NIVEIS = { facil: { nome: 'Fácil', sigma: 0.026 }, medio: { nome: 'Médio', sigma: 0.012 }, dificil: { nome: 'Difícil', sigma: 0.004 } };
  const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- o jogo (sem tela) ----------
  function Jogo(nivelNpc, nivelHumano) {
    const g = { bolas: [], vez: 0, grupo: [null, null], fase: 'mirar', vencedor: -1, msg: '', tiros: 0, primeiro: null, afund: [], limpoAntes: false, nivel: [nivelHumano || null, nivelNpc] };
    g.cue = () => g.bolas[0];
    g.novo = () => {
      const nums = []; for (let n = 1; n <= 15; n++) if (n !== 8) nums.push(n);
      for (let i = nums.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [nums[i], nums[j]] = [nums[j], nums[i]]; }
      nums.splice(4, 0, 8);
      g.bolas = [{ n: 0, x: 190, y: MY, vx: 0, vy: 0, on: true }];
      let k = 0;
      for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) g.bolas.push({ n: nums[k++], x: 500 + r * (R * 1.74 + 0.4), y: MY + (i - r / 2) * (2 * R + 0.6), vx: 0, vy: 0, on: true });
      g.vez = Math.random() < 0.5 ? 0 : 1; g.grupo = [null, null]; g.fase = 'mirar'; g.vencedor = -1; g.tiros = 0;
      g.msg = 'Abertura: ' + (g.vez === 0 ? 'você' : 'o adversário') + ' começa.';
    };
    g.restam = (grp) => g.bolas.filter((b) => b.on && b.n && b.n !== 8 && grupoDe(b.n) === grp).length;
    g.tacada = (ang, pot) => {
      const c = g.cue(), v = Math.max(5, Math.min(100, pot)) * 0.3;
      c.vx = Math.cos(ang) * v; c.vy = Math.sin(ang) * v;
      g.primeiro = null; g.afund = []; g.tiros++; g.fase = 'rolando';
      const meu = g.grupo[g.vez];
      g.limpoAntes = !!meu && g.restam(meu) === 0;
    };
    // um passo de física; devolve true se ainda há movimento
    g.passo = () => {
      const B = g.bolas;
      for (let s = 0; s < SUB; s++) {
        for (const b of B) if (b.on) { b.x += b.vx / SUB; b.y += b.vy / SUB; b.vx *= ATRITO; b.vy *= ATRITO; }
        for (let i = 0; i < B.length; i++) {
          const a = B[i]; if (!a.on) continue;
          for (let j = i + 1; j < B.length; j++) {
            const b = B[j]; if (!b.on) continue;
            const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
            if (d2 >= 4 * R * R || d2 === 0) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (2 * R - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
            const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (vn > 0) { const k = vn * 0.975; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; }
            if (g.primeiro === null && (a.n === 0 || b.n === 0)) g.primeiro = a.n === 0 ? b.n : a.n;
          }
        }
        for (const b of B) {
          if (!b.on) continue;
          if (BOCAS.some(([px, py, pr]) => Math.hypot(b.x - px, b.y - py) < pr)) { b.on = false; b.vx = b.vy = 0; g.afund.push(b.n); continue; }
          if (b.x < L.x0 + R) { b.x = L.x0 + R; b.vx = Math.abs(b.vx) * 0.8; } else if (b.x > L.x1 - R) { b.x = L.x1 - R; b.vx = -Math.abs(b.vx) * 0.8; }
          if (b.y < L.y0 + R) { b.y = L.y0 + R; b.vy = Math.abs(b.vy) * 0.8; } else if (b.y > L.y1 - R) { b.y = L.y1 - R; b.vy = -Math.abs(b.vy) * 0.8; }
        }
      }
      let mov = false;
      for (const b of g.bolas) if (b.on) { { const sp = Math.hypot(b.vx, b.vy); if (sp < 0.04) b.vx = b.vy = 0; else { if (sp < 0.6) { b.vx *= 0.97; b.vy *= 0.97; } mov = true; } } }
      return mov;
    };
    // regras depois que tudo parou
    g.avaliar = () => {
      const v = g.vez, o = 1 - v, pots = g.afund.filter((n) => n !== 0), cueSunk = g.afund.includes(0), meu = g.grupo[v];
      let falta = '';
      if (cueSunk) falta = 'a branca caiu';
      else if (g.primeiro === null) falta = 'não acertou nenhuma bola';
      else if (meu === null ? g.primeiro === 8 : g.limpoAntes ? g.primeiro !== 8 : grupoDe(g.primeiro) !== meu) falta = 'acertou a bola errada primeiro';
      if (pots.includes(8)) {
        const ganhou = !falta && g.limpoAntes;
        g.vencedor = ganhou ? v : o; g.fase = 'fim';
        g.msg = ganhou ? 'A bola 8 caiu: vitória!' : (falta ? 'Falta (' + falta + ') com a bola 8: derrota.' : 'A bola 8 caiu antes da hora: derrota.');
        return;
      }
      if (!falta && meu === null && pots.length) { const gr = grupoDe(pots[0]); g.grupo[v] = gr; g.grupo[o] = gr === 'lisa' ? 'listrada' : 'lisa'; }
      const cont = !falta && g.grupo[v] && pots.some((n) => grupoDe(n) === g.grupo[v]);
      if (cueSunk) { const c = g.cue(); c.on = false; c.vx = c.vy = 0; }
      if (falta) { g.vez = o; g.fase = 'colocar'; g.msg = `Falta: ${falta}. ${o === 0 ? 'Você' : 'O adversário'} coloca a branca onde quiser.`; }
      else if (cont) { g.fase = 'mirar'; g.msg = (v === 0 ? 'Você encaçapou' : 'O adversário encaçapou') + ' e joga de novo.'; }
      else { g.vez = o; g.fase = 'mirar'; g.msg = pots.length ? 'Bola do adversário: a vez passa.' : 'Nada caiu: a vez passa.'; }
    };
    g.livre = (x, y) => x >= L.x0 + R && x <= L.x1 - R && y >= L.y0 + R && y <= L.y1 - R && !g.bolas.some((b) => b.on && b.n !== 0 && Math.hypot(b.x - x, b.y - y) < 2 * R + 1);
    g.colocar = (x, y) => { if (!g.livre(x, y)) return false; const c = g.cue(); c.x = x; c.y = y; c.vx = c.vy = 0; c.on = true; g.fase = 'mirar'; return true; };
    g.npcColoca = () => { for (const p of [[190, MY], [150, MY], [190, MY - 40], [190, MY + 40]]) if (g.colocar(p[0], p[1])) return; for (let i = 0; i < 200; i++) if (g.colocar(L.x0 + 20 + Math.random() * 300, L.y0 + 20 + Math.random() * 280)) return; };
    // lado a lado: a bola `t` seria encaçapada indo da branca à "bola fantasma"
    const livreSeg = (ax, ay, bx, by, ign, folga) => {
      const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1;
      return !g.bolas.some((o) => { if (!o.on || ign.includes(o.n)) return false; const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.y - ay) * dy) / l2)); return Math.hypot(o.x - (ax + t * dx), o.y - (ay + t * dy)) < folga; });
    };
    g.npcTiro = () => {
      const c = g.cue(), meu = g.grupo[1], limpo = !!meu && g.restam(meu) === 0;
      const alvos = g.bolas.filter((b) => b.on && b.n && (limpo ? b.n === 8 : meu ? b.n !== 8 && grupoDe(b.n) === meu : b.n !== 8));
      let melhor = null;
      for (const t of alvos) for (const [px, py] of BOCAS.map(([x, y]) => [x + (x < MX ? 14 : x > MX ? -14 : 0), y + (y < MY ? 14 : -14)])) {
        const tx = px - t.x, ty = py - t.y, td = Math.hypot(tx, ty) || 1, ux = tx / td, uy = ty / td;
        const gx = t.x - ux * 2 * R, gy = t.y - uy * 2 * R, cx = gx - c.x, cy = gy - c.y, cd = Math.hypot(cx, cy) || 1;
        const cos = (cx / cd) * ux + (cy / cd) * uy;
        if (cos < 0.3 || !livreSeg(c.x, c.y, gx, gy, [0, t.n], 2 * R - 1) || !livreSeg(t.x, t.y, px, py, [0, t.n], 2 * R - 2)) continue;
        const sc = cos * 100 - cd * 0.04 - td * 0.07;
        if (!melhor || sc > melhor.sc) melhor = { sc, plan: true, ang: Math.atan2(cy, cx), pot: 20 + (cd + td * 1.3) * 0.12 };
      }
      if (!melhor) {
        const t = alvos.sort((a, b) => dist(a, c) - dist(b, c))[0] || g.bolas.find((b) => b.on && b.n);
        melhor = { ang: Math.atan2(t.y - c.y, t.x - c.x), pot: 30 + Math.random() * 20 };
      }
      if (g.bolas.filter((b) => b.on && b.n).length === 15 && g.tiros === 0) melhor.pot = 92; // abertura
      const sg = (NIVEIS[g.nivel[1]] || NIVEIS.medio).sigma;
      return { plan: !!melhor.plan, ang: melhor.ang + gauss() * sg, pot: Math.max(20, Math.min(100, melhor.pot * (1 + gauss() * 0.06))) };
    };
    g.novo();
    return g;
  }

  // ---------- janela ----------
  // cfg: { titulo, nomeNpc, apostas[], saldo(), tirar(n), premiar(n), aoJogo({apostado, ganho}), aoFechar() }
  function abrir(cfg) {
    const corpo = h('div', { class: 'cs sn' });
    let vivo = true, g = null, aposta = 0, nivel = 'medio', raf = 0, tm = 0, aposAtual = 0, poder = 55, mouse = { x: 400, y: 190 }, pagou = false;
    const reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function inicio() {
      const desenha = () => corpo.replaceChildren(
        h('p', {}, `Bola 8 contra ${cfg.nomeNpc}. Encaçape todas as suas bolas (lisas 1–7 ou listradas 9–15) e depois a bola 8. Quem encaçapar a sua bola joga de novo; falta dá bola na mão ao adversário.`),
        h('p', { class: 'dica' }, 'Aqui o resultado é de habilidade, não de sorte: a física é a mesma para os dois. O vencedor leva o dobro da aposta (sem comissão da casa). Sair no meio da partida é desistir.'),
        h('div', { class: 'cs-apostas' }, h('span', {}, 'Adversário:'), Object.entries(NIVEIS).map(([k, v]) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (nivel === k ? ' primario' : ''), onClick: () => { nivel = k; desenha(); } }, v.nome))),
        h('div', { class: 'cs-apostas' }, h('span', {}, 'Aposta:'), cfg.apostas.map((n) => h('button', { type: 'button', class: 'btn pequeno cs-ap' + (aposta === n ? ' primario' : ''), onClick: () => { aposta = n; desenha(); } }, n ? n + ' fichas' : 'Amistoso'))),
        h('button', { type: 'button', class: 'btn primario cs-girar', disabled: cfg.saldo() < aposta, onClick: comecar }, cfg.saldo() < aposta ? 'Fichas insuficientes (vá ao Caixa)' : aposta ? `Começar (${aposta} fichas)` : 'Começar amistoso'));
      desenha();
    }
    let canvas, ctx, statusEl, btnTacar, slider;
    function comecar() {
      if (cfg.saldo() < aposta) return;
      if (aposta) cfg.tirar(aposta);
      aposAtual = aposta; pagou = false;
      g = Jogo(nivel);
      canvas = h('canvas', { width: W, height: H, class: 'sn-canvas' });
      ctx = canvas.getContext('2d');
      statusEl = h('div', { class: 'sn-status' });
      slider = h('input', { type: 'range', min: 10, max: 100, value: poder, class: 'sn-forca', 'aria-label': 'Força da tacada', onInput: (e) => { poder = Number(e.target.value); } });
      btnTacar = h('button', { type: 'button', class: 'btn primario', onClick: () => { if (g.vez === 0 && g.fase === 'mirar') atirar(mira(), poder); } }, 'Tacar');
      const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) }; };
      canvas.addEventListener('mousemove', (e) => { mouse = pos(e); if (g.fase !== 'rolando') desenhar(); });
      canvas.addEventListener('click', (e) => {
        mouse = pos(e);
        if (g.vez === 0 && g.fase === 'colocar') { if (g.colocar(mouse.x, mouse.y)) { status(); } else RPG.toast('Não cabe aí.'); }
        desenhar();
      });
      corpo.replaceChildren(statusEl, canvas, h('div', { class: 'sn-barra' }, h('span', {}, 'Força'), slider, btnTacar));
      proximo();
    }
    const mira = () => { const c = g.cue(); return Math.atan2(mouse.y - c.y, mouse.x - c.x); };
    function status() {
      const nome = (i) => (i === 0 ? 'Você' : cfg.nomeNpc);
      const gp = (i) => (g.grupo[i] ? `${NOME_G[g.grupo[i]]} (${g.restam(g.grupo[i])} restam)` : 'grupo livre');
      statusEl.replaceChildren(...[h('div', {}, h('b', {}, g.fase === 'fim' ? (g.vencedor === 0 ? 'Você venceu!' : 'Você perdeu.') : (g.vez === 0 ? 'Sua vez' : 'Vez de ' + cfg.nomeNpc)), ` · Você: ${gp(0)} · ${cfg.nomeNpc}: ${gp(1)}`), h('div', { class: 'dica' }, g.msg),
        g.fase === 'colocar' && g.vez === 0 ? h('div', { class: 'cs-msg' }, 'Clique na mesa para colocar a bola branca.') : null,
        g.fase === 'fim' ? h('button', { type: 'button', class: 'btn pequeno primario', onClick: inicio }, 'Jogar de novo') : null].filter(Boolean));
      if (btnTacar) btnTacar.disabled = !(g.vez === 0 && g.fase === 'mirar');
    }
    function atirar(ang, pot) {
      g.tacada(ang, pot); status(); desenhar();
      if (reduz) { let n = 0; while (g.passo() && n++ < 6000); return fimTacada(); }
      cancelAnimationFrame(raf);
      // 60 passos de física por segundo, em qualquer taxa de quadros (monitor de 144 Hz não acelera a tacada)
      const DT = 1000 / 60; let ult = 0, acc = 0;
      const q = (agora) => {
        if (!vivo) return;
        if (!ult) ult = agora;
        acc += Math.min(100, agora - ult); ult = agora;
        let mov = true, n = 0;
        while (acc >= DT && n < 6) { acc -= DT; n++; if (!(mov = g.passo())) break; }
        if (!mov) return fimTacada();
        if (n) desenhar(); // quadro sem passo novo não precisa redesenhar
        raf = requestAnimationFrame(q);
      };
      raf = requestAnimationFrame(q);
    }
    function fimTacada() {
      g.avaliar(); status(); desenhar();
      if (g.fase === 'fim') return terminar();
      proximo();
    }
    function proximo() {
      status(); desenhar();
      if (g.vez === 1 && g.fase !== 'fim') {
        clearTimeout(tm);
        tm = setTimeout(() => { if (!vivo) return; if (g.fase === 'colocar') { g.npcColoca(); status(); desenhar(); } tm = setTimeout(() => { if (!vivo) return; const t = g.npcTiro(); atirar(t.ang, t.pot); }, reduz ? 0 : 800); }, reduz ? 0 : 700);
      }
    }
    function terminar() {
      const ganhou = g.vencedor === 0;
      if (aposAtual && !pagou) { pagou = true; if (ganhou) cfg.premiar(aposAtual * 2); cfg.aoJogo({ apostado: aposAtual, ganho: ganhou ? aposAtual * 2 : 0 }); }
      if (aposAtual) g.msg += ganhou ? ` Você ganhou ${aposAtual * 2} fichas.` : ` Você perdeu ${aposAtual} fichas.`;
      status();
    }

    // ---------- desenho ----------
    function desenhar() {
      if (!ctx || !g) return;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#4a2a14'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, W, H, 18) : ctx.rect(0, 0, W, H); ctx.fill();
      ctx.fillStyle = '#1b6b3a'; ctx.fillRect(L.x0 - 6, L.y0 - 6, L.x1 - L.x0 + 12, L.y1 - L.y0 + 12);
      ctx.fillStyle = '#146030'; ctx.fillRect(L.x0, L.y0, L.x1 - L.x0, L.y1 - L.y0);
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(200, L.y0); ctx.lineTo(200, L.y1); ctx.stroke();
      ctx.fillStyle = '#050505'; for (const [x, y, r] of BOCAS) { ctx.beginPath(); ctx.arc(x, y, r * 0.78, 0, 7); ctx.fill(); }
      for (const b of g.bolas) {
        if (!b.on) continue;
        ctx.save(); ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.clip();
        ctx.fillStyle = b.n === 0 || b.n > 8 ? COR[0] : corDe(b.n); ctx.fillRect(b.x - R, b.y - R, 2 * R, 2 * R);
        if (b.n > 8) { ctx.fillStyle = corDe(b.n); ctx.fillRect(b.x - R, b.y - 5, 2 * R, 10); }
        ctx.restore();
        if (b.n) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, 4.2, 0, 7); ctx.fill(); ctx.fillStyle = '#000'; ctx.font = 'bold 6.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(b.n), b.x, b.y + 0.4); }
        ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(b.x, b.y, R, 0, 7); ctx.stroke();
      }
      // guia de mira (só na sua vez)
      if (g.vez === 0 && g.fase === 'mirar') {
        const c = g.cue(), a = mira(), dx = Math.cos(a), dy = Math.sin(a);
        let t = 1200, alvo = null;
        for (const o of g.bolas) { if (!o.on || o.n === 0) continue; const px = o.x - c.x, py = o.y - c.y, pr = px * dx + py * dy; if (pr <= 0) continue; const d2 = px * px + py * py - pr * pr; if (d2 > 4 * R * R) continue; const th = pr - Math.sqrt(4 * R * R - d2); if (th < t) { t = th; alvo = o; } }
        for (const [lim, cur, dir] of [[L.x0 + R, c.x, dx], [L.x1 - R, c.x, dx], [L.y0 + R, c.y, dy], [L.y1 - R, c.y, dy]]) { if (Math.abs(dir) > 1e-6) { const tt = (lim - cur) / dir; if (tt > 0 && tt < t) { t = tt; alvo = null; } } }
        ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + dx * t, c.y + dy * t); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(c.x + dx * t, c.y + dy * t, R, 0, 7); ctx.stroke();
        if (alvo) { const gx = c.x + dx * t, gy = c.y + dy * t, ex = alvo.x - gx, ey = alvo.y - gy, el = Math.hypot(ex, ey) || 1; ctx.strokeStyle = 'rgba(255,220,120,.8)'; ctx.beginPath(); ctx.moveTo(alvo.x, alvo.y); ctx.lineTo(alvo.x + ex / el * 50, alvo.y + ey / el * 50); ctx.stroke(); }
        const rec = 14 + poder * 0.5; ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(c.x - dx * (R + rec), c.y - dy * (R + rec)); ctx.lineTo(c.x - dx * (R + rec + 160), c.y - dy * (R + rec + 160)); ctx.stroke(); ctx.lineWidth = 1;
      }
      if (g.vez === 0 && g.fase === 'colocar') { ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, R, 0, 7); ctx.stroke(); }
    }

    RPG.sinuca._g = () => g;
    RPG.sinuca._forcarFim = (v) => { g.vencedor = v; g.fase = 'fim'; terminar(); };
    inicio();
    return RPG.modal({ titulo: cfg.titulo || '🎱 Sinuca', corpo, classe: 'cassino-modal sinuca-modal', botoes: [{ texto: 'Sair (desiste da partida)', tipo: 'primario' }], aoFechar: () => { vivo = false; cancelAnimationFrame(raf); clearTimeout(tm); cfg.aoFechar && cfg.aoFechar(); } });
  }

  // simulação sem tela (para teste): NPC contra NPC
  function simular(maxTiros) {
    const g = Jogo('medio', 'medio');
    g.nivel = ['medio', 'medio'];
    let t = 0, potsTot = 0, faltas = 0; const D = { n: 0, sucesso: 0, tot: 0 };
    while (g.fase !== 'fim' && t < (maxTiros || 400)) {
      if (g.fase === 'colocar') g.npcColoca();
      // o NPC usa sempre o índice 1; para jogar pelo lado 0 espelhamos o grupo
      const v = g.vez; if (v === 0) { g.grupo.reverse(); }
      const ti = g.npcTiro(); if (v === 0) g.grupo.reverse();
      g.tacada(ti.ang, ti.pot); let n = 0; while (g.passo() && n++ < 20000); if (n >= 20000) return { erro: 'não parou' };
      { const q = g.afund.filter((x) => x).length; potsTot += q; D.n += ti.plan ? 1 : 0; D.sucesso += ti.plan && q ? 1 : 0; D.tot++; } g.avaliar(); if (/Falta/.test(g.msg)) faltas++;
      t++;
      if (g.bolas.some((b) => b.on && (b.x < L.x0 - 2 || b.x > L.x1 + 2 || b.y < L.y0 - 2 || b.y > L.y1 + 2))) return { erro: 'bola fora da mesa' };
    }
    return { D, fim: g.fase === 'fim', tiros: t, vencedor: g.vencedor, pots: potsTot, faltas, msg: g.msg };
  }
  RPG.sinuca = { abrir, NIVEIS, _simular: simular };
})();
