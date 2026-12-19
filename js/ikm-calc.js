// js/ikm-calc.js — Modul Perhitungan IKM Sesuai PermenPAN-RB No. 14 Tahun 2017

export function getMutuFromKonversi(konversi) {
  if (konversi >= 88.31) {
    return { grade: 'A', label: 'Sangat Baik', color: '#10B981', badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
  }
  if (konversi >= 76.61) {
    return { grade: 'B', label: 'Baik', color: '#008DA9', badgeClass: 'bg-cyan-100 text-cyan-800 border-cyan-200' };
  }
  if (konversi >= 65.0) {
    return { grade: 'C', label: 'Kurang Baik', color: '#F59E0B', badgeClass: 'bg-amber-100 text-amber-800 border-amber-200' };
  }
  return { grade: 'D', label: 'Tidak Baik', color: '#E11D48', badgeClass: 'bg-rose-100 text-rose-700 border-rose-200' };
}

export function calculateIKM(responses, questions) {
  const totalResponden = responses.length;
  const activeQuestions = questions.filter((q) => q.required !== false || true);
  const jumlahUnsur = activeQuestions.length || 9;
  const bobot = 1 / jumlahUnsur;

  if (totalResponden === 0) {
    return {
      totalResponden: 0,
      bobot,
      nilaiIndeks: 0,
      ikmKonversi: 0,
      mutu: { grade: '-', label: 'Belum Ada Data', color: '#64748B', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
      perUnsur: activeQuestions.map((q) => ({
        id: q.id,
        code: q.code || q.id,
        element: q.element,
        nrr: 0,
        nrrTertimbang: 0,
        konversi: 0,
        mutu: { grade: '-', label: '-', color: '#64748B' }
      }))
    };
  }

  let totalTertimbang = 0;
  const perUnsur = activeQuestions.map((q) => {
    let sum = 0;
    let count = 0;
    responses.forEach((resp) => {
      const val = Number(resp.answers?.[q.id]);
      if (!Number.isNaN(val) && val >= 1 && val <= 4) {
        sum += val;
        count += 1;
      }
    });
    const nrr = count > 0 ? sum / count : 0;
    const nrrTertimbang = nrr * bobot;
    const konversi = nrr * 25;
    totalTertimbang += nrrTertimbang;
    return {
      id: q.id,
      code: q.code || q.id,
      element: q.element,
      nrr: Number(nrr.toFixed(3)),
      nrrTertimbang: Number(nrrTertimbang.toFixed(3)),
      konversi: Number(konversi.toFixed(2)),
      mutu: getMutuFromKonversi(konversi)
    };
  });

  const nilaiIndeks = Number(totalTertimbang.toFixed(3));
  const ikmKonversi = Number((totalTertimbang * 25).toFixed(2));
  const mutu = getMutuFromKonversi(ikmKonversi);

  return {
    totalResponden,
    bobot: Number(bobot.toFixed(3)),
    nilaiIndeks,
    ikmKonversi,
    mutu,
    perUnsur
  };
}

export function getQuarterFromDate(dateStr) {
  const d = dateStr ? new Date(dateStr) : new Date();
  const year = d.getFullYear();
  const month = d.getMonth() + 1;
  const q = Math.ceil(month / 3);
  return `${year}-Q${q}`;
}

export function animateCountUp(el, targetValue, decimals = 0, duration = 650) {
  if (!el) return;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    el.textContent = Number(targetValue).toFixed(decimals);
    return;
  }
  const start = 0;
  const startTime = performance.now();
  function update(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (targetValue - start) * eased;
    el.textContent = current.toFixed(decimals);
    if (progress < 1) {
      requestAnimationFrame(update);
    } else {
      el.textContent = Number(targetValue).toFixed(decimals);
    }
  }
  requestAnimationFrame(update);
}
