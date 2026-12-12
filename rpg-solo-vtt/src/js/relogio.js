// Relógio da campanha: dia + hora. Os pontos de interesse abrem e fecham conforme o "horário de funcionamento".
(function () {
  const RPG = (window.RPG = window.RPG || {});
  const DIA = 24 * 60;

  function normalizar(r) {
    r = r && typeof r === 'object' ? r : {};
    return { dia: Math.max(1, parseInt(r.dia, 10) || 1), min: Math.max(0, Math.min(DIA - 1, parseInt(r.min, 10) || 8 * 60)) };
  }
  const pad = (n) => String(n).padStart(2, '0');
  const hora = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
  function periodo(min) {
    const hh = Math.floor(min / 60);
    if (hh >= 5 && hh < 7) return { nome: 'Amanhecer', icone: '🌅' };
    if (hh >= 7 && hh < 12) return { nome: 'Manhã', icone: '☀️' };
    if (hh >= 12 && hh < 18) return { nome: 'Tarde', icone: '🌤️' };
    if (hh >= 18 && hh < 20) return { nome: 'Entardecer', icone: '🌇' };
    return { nome: 'Noite', icone: '🌙' };
  }

  // "08:00 – 18:00", "8h-18h", "18:00 às 04:00", "24h", "Sempre aberto" -> {de, ate} em minutos, ou null (= sempre aberto)
  function lerHorario(txt) {
    const t = String(txt || '').trim();
    if (!t || /24\s*h(oras)?|sempre|todo o dia|dia todo/i.test(t)) return null;
    const m = t.match(/(\d{1,2})\s*(?:[:h]\s*(\d{2}))?\s*h?\s*(?:[-–—]|a|às|as|ate|até)\s*(\d{1,2})\s*(?:[:h]\s*(\d{2}))?/i);
    if (!m) return null;
    const de = Math.min(23, +m[1]) * 60 + (+m[2] || 0);
    const ate = Math.min(24, +m[3]) * 60 + (+m[4] || 0);
    return { de, ate: ate % DIA };
  }
  function estaAberto(txt, min) {
    const j = lerHorario(txt);
    if (!j) return true;
    if (j.de === j.ate) return true;
    return j.de < j.ate ? min >= j.de && min < j.ate : min >= j.de || min < j.ate;
  }
  // minutos de espera até abrir (0 se já aberto)
  function esperaAteAbrir(txt, min) {
    if (estaAberto(txt, min)) return 0;
    const j = lerHorario(txt);
    return (j.de - min + DIA) % DIA;
  }

  function avancar(camp, minutos, opc) {
    const r = camp.relogio || (camp.relogio = normalizar());
    const abs0 = (r.dia - 1) * DIA + r.min;
    const diaAntes = r.dia;
    const total = r.min + Math.max(0, Math.round(minutos));
    r.dia += Math.floor(total / DIA);
    r.min = total % DIA;
    if (r.dia > diaAntes && RPG.viagem) RPG.viagem.aoPassarDias(camp, r.dia - diaAntes);
    if (r.dia > diaAntes) { if (RPG.clima) RPG.clima.aoPassarDias(camp, r.dia - diaAntes); if (RPG.males) RPG.males.aoPassarDias(camp, r.dia - diaAntes); if (RPG.medidores) RPG.medidores.aoPassarDiasExtremos(camp, r.dia - diaAntes); if (RPG.transporte) RPG.transporte.aoPassarDias(camp, r.dia - diaAntes); }
    if (RPG.mundo) RPG.mundo.aoAvancar(camp, r.dia - diaAntes);
    if (RPG.medidores) RPG.medidores.aoAvancar(camp, minutos);
    if (minutos >= 480 && camp.grupo && RPG.blocos && !(opc && opc.semDescanso)) camp.grupo.forEach((f) => RPG.blocos.descansar(f));
    if (RPG.eventos && minutos > 0) RPG.eventos.aoAvancar(abs0, (r.dia - 1) * DIA + r.min);
    if (RPG.aoMudarRelogio) RPG.aoMudarRelogio();
  }
  const texto = (r) => `Dia ${r.dia} · ${hora(r.min)}`;
  const duracao = (min) => (min >= 60 ? `${Math.floor(min / 60)}h` + (min % 60 ? pad(min % 60) : '') : `${min}min`);

  const absoluto = (camp) => { const r = (camp && camp.relogio) || normalizar(); return (r.dia - 1) * DIA + r.min; };
  RPG.relogio = { absoluto, normalizar, hora, periodo, lerHorario, estaAberto, esperaAteAbrir, avancar, texto, duracao };
})();
