// File: js/admin.js
// Logika Dashboard Admin Produksi (admin.html) — CRUD Unit/Survei/Token, Chart.js, Ekspor CSV & PDF

import {
  collection,
  doc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { db } from './firebase-config.js';
import { requireAuth, logoutAdmin } from './auth.js';
import { DEFAULT_UNSUR_TEMPLATE } from './constants.js';
import { calculateIKM, animateCountUp } from './ikm-calc.js';

let currentUser = null;
let units = [];
let surveys = [];
let tokens = [];
let responses = [];
let chartUnsur = null;
let chartTrend = null;

function refreshIcons() {
  if (window.lucide) lucide.createIcons();
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const styles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-polinema-navy text-white',
    warning: 'bg-amber-500 text-white'
  };
  const node = document.createElement('div');
  node.className = `pointer-events-auto toast-animate px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-semibold ${styles[type] || styles.info}`;
  node.textContent = msg;
  container.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 0.25s ease';
    setTimeout(() => node.remove(), 260);
  }, 3000);
}

function baseUrl() {
  return window.location.href.substring(0, window.location.href.lastIndexOf('/') + 1);
}

function generateTokenId() {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-3);
  return `pln-${rand}${ts}`;
}

function toggleMobileSidebar(show) {
  const sb = document.getElementById('admin-sidebar');
  const bd = document.getElementById('sidebar-backdrop');
  if (show) {
    sb.classList.remove('-translate-x-full');
    bd.classList.remove('hidden');
  } else {
    sb.classList.add('-translate-x-full');
    bd.classList.add('hidden');
  }
}

function openModal(id) {
  const m = document.getElementById(id);
  m.classList.remove('hidden');
  m.classList.add('flex');
  refreshIcons();
}

function closeModal(id) {
  const m = document.getElementById(id);
  m.classList.add('hidden');
  m.classList.remove('flex');
}

function switchTab(tabName) {
  document.querySelectorAll('.admin-tab').forEach((t) => t.classList.add('hidden'));
  document.getElementById(`admin-tab-${tabName}`)?.classList.remove('hidden');
  document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    if (btn.dataset.tab === tabName) {
      btn.className = 'admin-nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all bg-polinema-cyan text-white shadow-sm';
    } else {
      btn.className = 'admin-nav-btn w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all text-slate-300 hover:bg-white/10 hover:text-white';
    }
  });
  const titles = {
    overview: 'Beranda & Analitik IKM',
    surveys: 'Kelola Survei & Instrumen',
    tokens: 'Link Publik & Privat Sekali Pakai',
    responses: 'Detail Jawaban Responden',
    units: 'Manajemen Unit / OPD'
  };
  document.getElementById('admin-page-title').textContent = titles[tabName] || 'Dashboard';
  toggleMobileSidebar(false);
  renderAll();
}

async function fetchAllData() {
  const isSuper = currentUser.role === 'super_admin';
  const unitId = currentUser.unitId;

  const [unitSnap, srvSnap, tokSnap, rspSnap] = await Promise.all([
    getDocs(collection(db, 'units')),
    getDocs(isSuper ? collection(db, 'surveys') : query(collection(db, 'surveys'), where('unitId', '==', unitId))),
    getDocs(isSuper ? collection(db, 'survey_tokens') : query(collection(db, 'survey_tokens'), where('unitId', '==', unitId))),
    getDocs(isSuper ? collection(db, 'responses') : query(collection(db, 'responses'), where('unitId', '==', unitId)))
  ]);

  units = unitSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  surveys = srvSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  tokens = tokSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  responses = rspSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const unitFilter = document.getElementById('admin-filter-unit');
  if (isSuper) {
    const prev = unitFilter.value || 'all';
    unitFilter.innerHTML =
      `<option value="all">Semua Unit</option>` +
      units.map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.code)} - ${escapeHtml(u.name)}</option>`).join('');
    unitFilter.value = units.some((u) => u.id === prev) ? prev : 'all';
    unitFilter.disabled = false;
  } else {
    const myUnit = units.find((u) => u.id === unitId);
    unitFilter.innerHTML = `<option value="${escapeHtml(unitId)}">${escapeHtml(myUnit ? `${myUnit.code} - ${myUnit.name}` : 'Unit Saya')}</option>`;
    unitFilter.disabled = true;
  }

  renderAll();
}

function getSelectedUnitId() {
  return currentUser.role === 'super_admin'
    ? document.getElementById('admin-filter-unit').value
    : currentUser.unitId;
}

function getFilteredResponses() {
  const unitVal = getSelectedUnitId();
  const periodVal = document.getElementById('admin-filter-period').value;
  return responses.filter((r) => {
    const okUnit = unitVal === 'all' || r.unitId === unitVal;
    const okPeriod = periodVal === 'all' || r.periodQuarter === periodVal;
    return okUnit && okPeriod;
  });
}

function renderAll() {
  const unitVal = getSelectedUnitId();
  const uObj = units.find((u) => u.id === unitVal);
  document.getElementById('admin-unit-subtitle').textContent = uObj ? uObj.name : 'Semua Unit Politeknik Negeri Malang';

  const filteredResp = getFilteredResponses();
  const result = calculateIKM(filteredResp, DEFAULT_UNSUR_TEMPLATE);

  animateCountUp(document.getElementById('kpi-total'), result.totalResponden, 0);
  animateCountUp(document.getElementById('kpi-indeks'), result.nilaiIndeks, 2);
  animateCountUp(document.getElementById('kpi-ikm'), result.ikmKonversi, 2);
  document.getElementById('kpi-grade').textContent = result.mutu.grade;
  const gl = document.getElementById('kpi-grade-label');
  gl.textContent = result.mutu.label;
  gl.className = `px-2.5 py-0.5 rounded-full text-xs font-bold border ${result.mutu.badgeClass}`;

  document.getElementById('table-unsur-body').innerHTML = result.perUnsur
    .map((u) => `
      <tr class="hover:bg-slate-50">
        <td class="py-3 px-4 font-bold text-polinema-navy">${escapeHtml(u.code)}</td>
        <td class="py-3 px-4 text-slate-700">${escapeHtml(u.element)}</td>
        <td class="py-3 px-4 text-right font-semibold">${u.nrr.toFixed(2)}</td>
        <td class="py-3 px-4 text-right text-slate-500">${u.nrrTertimbang.toFixed(3)}</td>
        <td class="py-3 px-4 text-right font-bold text-polinema-cyan">${u.konversi.toFixed(2)}</td>
        <td class="py-3 px-4 text-center">
          <span class="px-2 py-0.5 rounded-full text-xs font-bold border ${result.totalResponden > 0 ? u.mutu.badgeClass : 'bg-slate-100 text-slate-500 border-slate-200'}">${result.totalResponden > 0 ? u.mutu.grade : '-'}</span>
        </td>
      </tr>
    `)
    .join('');

  renderCharts(result.perUnsur, unitVal);
  renderSurveys(unitVal);
  renderTokens(unitVal);
  renderResponsesTable(filteredResp);
  renderUnits();
  refreshIcons();
}

function renderCharts(perUnsur, unitVal) {
  const ctxU = document.getElementById('chart-unsur');
  if (ctxU) {
    if (chartUnsur) chartUnsur.destroy();
    chartUnsur = new Chart(ctxU, {
      type: 'bar',
      data: {
        labels: perUnsur.map((u) => u.code),
        datasets: [{
          label: 'Skor Konversi',
          data: perUnsur.map((u) => u.konversi),
          backgroundColor: perUnsur.map((u) => (u.konversi >= 88.31 ? '#008DA9' : u.konversi >= 76.61 ? '#12184C' : '#F59E0B')),
          borderRadius: 8,
          maxBarThickness: 38
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { min: 0, max: 100, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } },
        plugins: { legend: { display: false } }
      }
    });
  }

  const ctxT = document.getElementById('chart-trend');
  if (ctxT) {
    if (chartTrend) chartTrend.destroy();
    const quarters = ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4'];
    const dataQ = quarters.map((q) => {
      const rs = responses.filter((r) => r.periodQuarter === q && (unitVal === 'all' || r.unitId === unitVal));
      return calculateIKM(rs, DEFAULT_UNSUR_TEMPLATE).ikmKonversi;
    });
    chartTrend = new Chart(ctxT, {
      type: 'line',
      data: {
        labels: ['TW I', 'TW II', 'TW III', 'TW IV'],
        datasets: [{
          label: 'IKM',
          data: dataQ,
          borderColor: '#008DA9',
          backgroundColor: 'rgba(0,141,169,0.12)',
          fill: true,
          tension: 0.36,
          pointRadius: 5,
          pointBackgroundColor: '#12184C'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: { y: { min: 0, max: 100, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } },
        plugins: { legend: { display: false } }
      }
    });
  }
}

function renderSurveys(unitVal) {
  const list = surveys.filter((s) => unitVal === 'all' || s.unitId === unitVal);
  const el = document.getElementById('admin-surveys-list');
  if (list.length === 0) {
    el.innerHTML = `<div class="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada survei terdaftar. Klik <strong>Tambah Survei</strong> untuk membuat survei pertama.</div>`;
    return;
  }
  const scaleText = { star: 'Bintang 1–4', number: 'Angka Likert 1–4', emoji: 'Ikon Ekspresi' };
  const layoutText = { single: '1 Halaman Ringkas', stepper: 'Multi-Halaman' };

  el.innerHTML = list
    .map((s) => {
      const unit = units.find((u) => u.id === s.unitId);
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm card-hover flex flex-col justify-between gap-4">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-polinema-navy/5 text-polinema-navy">${escapeHtml(unit ? unit.code : '-')}</span>
              <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${s.isActive !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}">${s.isActive !== false ? 'Aktif' : 'Nonaktif'}</span>
            </div>
            <h3 class="text-sm font-bold text-polinema-navy">${escapeHtml(s.title)}</h3>
            <p class="text-xs text-slate-500 mt-1">${escapeHtml(s.description || s.serviceName || '')}</p>
            <div class="flex flex-wrap gap-2 mt-3 text-[11px] font-semibold">
              <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">${escapeHtml(layoutText[s.layoutMode] || '1 Halaman')}</span>
              <span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">${escapeHtml(scaleText[s.scaleStyle] || 'Angka 1–4')}</span>
            </div>
          </div>
          <div class="flex items-center gap-2 pt-2 border-t border-slate-100">
            <a href="survey.html?id=${encodeURIComponent(s.id)}" target="_blank" class="btn-tactile flex-1 py-2 rounded-xl bg-polinema-cyan text-white text-xs font-bold text-center">Buka Link</a>
            <button type="button" data-toggle-layout="${escapeHtml(s.id)}" class="btn-tactile px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700">Ganti Mode</button>
          </div>
        </div>
      `;
    })
    .join('');

  el.querySelectorAll('[data-toggle-layout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const s = surveys.find((x) => x.id === btn.dataset.toggleLayout);
      if (!s) return;
      const nextLayout = s.layoutMode === 'stepper' ? 'single' : 'stepper';
      try {
        await updateDoc(doc(db, 'surveys', s.id), { layoutMode: nextLayout, updatedAt: serverTimestamp() });
        s.layoutMode = nextLayout;
        renderSurveys(unitVal);
        showToast(`Mode tampilan diubah menjadi ${nextLayout === 'stepper' ? 'Multi-Halaman' : '1 Halaman'}.`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Gagal mengubah mode tampilan survei.', 'error');
      }
    });
  });
}

function renderTokens(unitVal) {
  const availSurveys = surveys.filter((s) => unitVal === 'all' || s.unitId === unitVal);
  const selTok = document.getElementById('token-survey-select');
  const selQr = document.getElementById('qr-survey-select');
  const prevQr = selQr.value;

  const opts = availSurveys.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.title)}</option>`).join('');
  selTok.innerHTML = opts || `<option value="">Belum ada survei</option>`;
  selQr.innerHTML = opts || `<option value="">Belum ada survei</option>`;
  if (prevQr && availSurveys.some((s) => s.id === prevQr)) selQr.value = prevQr;

  renderPublicQR();

  const tokList = tokens.filter((t) => unitVal === 'all' || t.unitId === unitVal);
  const tbody = document.getElementById('table-tokens-body');
  if (tokList.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-slate-500 text-xs">Belum ada link privat yang dibuat.</td></tr>`;
    return;
  }

  tbody.innerHTML = tokList
    .map((t) => {
      const link = `${baseUrl()}survey.html?token=${encodeURIComponent(t.id)}`;
      const badge = t.status === 'active'
        ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">Belum Dipakai</span>'
        : '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">Sudah Dipakai</span>';
      return `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4 font-semibold text-polinema-navy">${escapeHtml(t.label)}</td>
          <td class="py-3 px-4 font-mono text-xs text-slate-600">${escapeHtml(t.id)}</td>
          <td class="py-3 px-4">${badge}</td>
          <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" data-copy-link="${escapeHtml(link)}" class="btn-tactile px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-polinema-navy">Salin</button>
            <button type="button" data-del-token="${escapeHtml(t.id)}" class="btn-tactile px-2.5 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-copy-link]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.copyLink);
      showToast('Link privat disalin ke clipboard!', 'success');
    });
  });

  tbody.querySelectorAll('[data-del-token]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.delToken;
      try {
        await deleteDoc(doc(db, 'survey_tokens', id));
        tokens = tokens.filter((t) => t.id !== id);
        renderTokens(unitVal);
        showToast('Token berhasil dihapus.', 'info');
      } catch (err) {
        console.error(err);
        showToast('Gagal menghapus token.', 'error');
      }
    });
  });
}

function renderPublicQR() {
  const sId = document.getElementById('qr-survey-select').value;
  const box = document.getElementById('qr-preview-box');
  const linkInput = document.getElementById('public-link-text');
  box.innerHTML = '';
  if (!sId) {
    linkInput.value = '';
    return;
  }
  const url = `${baseUrl()}survey.html?id=${encodeURIComponent(sId)}`;
  linkInput.value = url;
  if (window.QRCode) {
    new QRCode(box, { text: url, width: 108, height: 108, colorDark: '#12184C', colorLight: '#FFFFFF' });
  }
}

function renderResponsesTable(baseList) {
  const q = (document.getElementById('resp-search').value || '').toLowerCase();
  const src = document.getElementById('resp-source-filter').value;
  const rows = baseList.filter((r) => {
    const okSrc = src === 'all' || r.sourceType === src;
    const resp = r.respondent || {};
    const okQ =
      (resp.initial || '').toLowerCase().includes(q) ||
      (resp.category || '').toLowerCase().includes(q) ||
      (r.suggestion || '').toLowerCase().includes(q) ||
      (r.tokenLabel || '').toLowerCase().includes(q);
    return okSrc && okQ;
  });

  const tbody = document.getElementById('table-responses-body');
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-500 text-xs">Belum ada jawaban responden yang cocok.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((r) => {
      const resp = r.respondent || {};
      const unit = units.find((u) => u.id === r.unitId);
      const vals = Object.values(r.answers || {}).map(Number).filter((v) => !Number.isNaN(v));
      const avg = vals.length > 0 ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : '-';
      return `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">${escapeHtml(resp.serviceDate || '-')}</td>
          <td class="py-3 px-4">
            <p class="font-semibold text-polinema-navy text-xs">${escapeHtml(resp.initial || 'Anonim')} • ${escapeHtml(resp.category || '-')}</p>
            <p class="text-[11px] text-slate-500">${escapeHtml(resp.education || '-')} • ${escapeHtml(resp.age || '-')} th</p>
          </td>
          <td class="py-3 px-4 text-xs font-medium text-slate-700">${escapeHtml(unit ? unit.code : '-')}</td>
          <td class="py-3 px-4">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${r.sourceType === 'private' ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-cyan-50 text-polinema-cyan border border-cyan-200'}">
              ${r.sourceType === 'private' ? 'Privat' : 'Publik'}
            </span>
          </td>
          <td class="py-3 px-4 text-right font-bold text-polinema-navy">${avg}</td>
          <td class="py-3 px-4 text-right">
            <button type="button" data-detail="${escapeHtml(r.id)}" class="btn-tactile px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-polinema-navy hover:border-polinema-cyan">Lihat</button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = responses.find((x) => x.id === btn.dataset.detail);
      if (!r) return;
      const resp = r.respondent || {};
      document.getElementById('modal-detail-subtitle').textContent = `${resp.serviceDate || '-'} • ${r.sourceType === 'private' ? `Link Privat (${r.tokenLabel || '-'})` : 'Link Publik'}`;
      document.getElementById('modal-detail-body').innerHTML = `
        <div class="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs">
          <div><span class="text-slate-500 block">Inisial</span><strong>${escapeHtml(resp.initial || 'Anonim')}</strong></div>
          <div><span class="text-slate-500 block">Kategori</span><strong>${escapeHtml(resp.category || '-')}</strong></div>
          <div><span class="text-slate-500 block">Pendidikan</span><strong>${escapeHtml(resp.education || '-')}</strong></div>
          <div><span class="text-slate-500 block">Usia / Pekerjaan</span><strong>${escapeHtml(resp.age || '-')} th • ${escapeHtml(resp.occupation || '-')}</strong></div>
          <div class="col-span-2"><span class="text-slate-500 block">Disabilitas / Pendamping</span><strong>${resp.isDisability ? 'Ya' : 'Tidak'}</strong></div>
        </div>
        <div class="space-y-2">
          <p class="text-xs font-bold text-polinema-navy uppercase tracking-wide">Skor 9 Unsur Pelayanan</p>
          ${DEFAULT_UNSUR_TEMPLATE.map((u) => `
            <div class="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
              <span class="text-slate-700"><strong class="text-polinema-navy">${u.code}</strong> ${escapeHtml(u.element)}</span>
              <span class="px-2 py-0.5 rounded-md font-bold bg-cyan-50 text-polinema-cyan">${escapeHtml(r.answers?.[u.id] ?? '-')} / 4</span>
            </div>
          `).join('')}
        </div>
        <div class="bg-amber-50/70 border border-amber-200/70 rounded-2xl p-3.5 text-xs">
          <p class="font-bold text-amber-800 mb-1">Saran & Masukan</p>
          <p class="text-slate-700">${escapeHtml(r.suggestion || 'Tidak ada saran yang ditulis.')}</p>
        </div>
      `;
      openModal('modal-detail');
    });
  });
}

function renderUnits() {
  const el = document.getElementById('admin-units-list');
  el.innerHTML = units
    .map((u) => `
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm card-hover">
        <div class="flex items-center justify-between mb-2">
          <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-polinema-navy text-white">${escapeHtml(u.code)}</span>
          <span class="text-[11px] font-semibold ${u.isActive !== false ? 'text-emerald-600' : 'text-slate-400'}">${u.isActive !== false ? 'Aktif' : 'Nonaktif'}</span>
        </div>
        <h3 class="text-sm font-bold text-polinema-navy">${escapeHtml(u.name)}</h3>
        <p class="text-xs text-slate-500 mt-1">${escapeHtml(u.description || '')}</p>
      </div>
    `)
    .join('');
}

function exportCSV() {
  const rows = getFilteredResponses();
  if (!rows.length) {
    showToast('Belum ada data responden untuk diekspor.', 'warning');
    return;
  }
  const headers = ['Tanggal', 'Periode', 'UnitId', 'Sumber', 'LabelLink', 'Inisial', 'Kategori', 'Pendidikan', 'Usia', 'Pekerjaan', 'Disabilitas', 'U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7', 'U8', 'U9', 'Saran'];
  const lines = [headers.join(',')];
  rows.forEach((r) => {
    const resp = r.respondent || {};
    const a = r.answers || {};
    lines.push([
      resp.serviceDate || '', r.periodQuarter || '', r.unitId || '', r.sourceType || '',
      `"${(r.tokenLabel || '').replace(/"/g, '""')}"`,
      `"${(resp.initial || '').replace(/"/g, '""')}"`,
      `"${(resp.category || '').replace(/"/g, '""')}"`,
      `"${(resp.education || '').replace(/"/g, '""')}"`,
      resp.age || '',
      `"${(resp.occupation || '').replace(/"/g, '""')}"`,
      resp.isDisability ? 'Ya' : 'Tidak',
      a.U1 || '', a.U2 || '', a.U3 || '', a.U4 || '', a.U5 || '', a.U6 || '', a.U7 || '', a.U8 || '', a.U9 || '',
      `"${(r.suggestion || '').replace(/"/g, '""')}"`
    ].join(','));
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-skm-polinema-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('File CSV berhasil diunduh.', 'success');
}

function bindEvents() {
  document.getElementById('btn-open-sidebar').addEventListener('click', () => toggleMobileSidebar(true));
  document.getElementById('btn-close-sidebar').addEventListener('click', () => toggleMobileSidebar(false));
  document.getElementById('sidebar-backdrop').addEventListener('click', () => toggleMobileSidebar(false));
  document.getElementById('btn-logout').addEventListener('click', logoutAdmin);
  document.getElementById('btn-refresh-data').addEventListener('click', async () => {
    await fetchAllData();
    showToast('Data berhasil diperbarui.', 'success');
  });
  document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
  document.getElementById('btn-print-pdf').addEventListener('click', () => window.print());

  document.getElementById('admin-filter-unit').addEventListener('change', renderAll);
  document.getElementById('admin-filter-period').addEventListener('change', renderAll);
  document.getElementById('resp-search').addEventListener('input', () => renderResponsesTable(getFilteredResponses()));
  document.getElementById('resp-source-filter').addEventListener('change', () => renderResponsesTable(getFilteredResponses()));
  document.getElementById('qr-survey-select').addEventListener('change', renderPublicQR);
  document.getElementById('btn-copy-public').addEventListener('click', () => {
    const val = document.getElementById('public-link-text').value;
    if (val) {
      navigator.clipboard?.writeText(val);
      showToast('Link publik disalin!', 'success');
    }
  });

  document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.getElementById('btn-open-new-survey').addEventListener('click', () => {
    const sel = document.getElementById('ns-unit');
    const availableUnits = currentUser.role === 'super_admin'
      ? units
      : units.filter((u) => u.id === currentUser.unitId);
    sel.innerHTML = availableUnits.map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`).join('');
    openModal('modal-new-survey');
  });

  document.getElementById('form-new-survey').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      unitId: document.getElementById('ns-unit').value,
      title: document.getElementById('ns-title').value.trim(),
      serviceName: document.getElementById('ns-desc').value.trim(),
      description: document.getElementById('ns-desc').value.trim(),
      layoutMode: document.getElementById('ns-layout').value,
      scaleStyle: document.getElementById('ns-scale').value,
      includeSuggestion: true,
      isActive: true,
      questions: DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    try {
      const ref = await addDoc(collection(db, 'surveys'), payload);
      surveys.unshift({ id: ref.id, ...payload });
      e.target.reset();
      closeModal('modal-new-survey');
      renderAll();
      showToast('Survei baru berhasil dibuat!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan survei baru.', 'error');
    }
  });

  document.getElementById('btn-create-token').addEventListener('click', async () => {
    const surveyId = document.getElementById('token-survey-select').value;
    const label = document.getElementById('token-label-input').value.trim();
    if (!surveyId || !label) {
      showToast('Pilih survei dan isi label surveyor terlebih dahulu.', 'error');
      return;
    }
    const srv = surveys.find((s) => s.id === surveyId);
    const id = generateTokenId();
    const payload = {
      surveyId,
      unitId: srv.unitId,
      label,
      status: 'active',
      usedAt: null,
      responseId: null,
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    };
    try {
      await setDoc(doc(db, 'survey_tokens', id), payload);
      tokens.unshift({ id, ...payload });
      document.getElementById('token-label-input').value = '';
      renderTokens(getSelectedUnitId());
      showToast('Link privat sekali pakai berhasil dibuat!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal membuat link privat.', 'error');
    }
  });

  document.getElementById('btn-open-new-unit').addEventListener('click', () => openModal('modal-new-unit'));

  document.getElementById('form-new-unit').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      code: document.getElementById('nu-code').value.trim().toUpperCase(),
      name: document.getElementById('nu-name').value.trim(),
      description: document.getElementById('nu-desc').value.trim(),
      isActive: true,
      createdAt: serverTimestamp()
    };
    try {
      const ref = await addDoc(collection(db, 'units'), payload);
      units.push({ id: ref.id, ...payload });
      e.target.reset();
      closeModal('modal-new-unit');
      await fetchAllData();
      showToast('Unit baru berhasil ditambahkan!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal menambahkan unit baru.', 'error');
    }
  });
}

requireAuth(async (profile) => {
  currentUser = profile;
  document.getElementById('sidebar-role-badge').textContent =
    profile.role === 'super_admin' ? 'Super Admin (Institusi)' : 'Admin Unit / OPD';
  document.getElementById('sidebar-user-name').textContent = profile.displayName || 'Admin';
  document.getElementById('sidebar-user-email').textContent = profile.email || '';

  if (profile.role === 'super_admin') {
    document.getElementById('menu-units').classList.remove('hidden');
  }

  document.getElementById('auth-loading').classList.add('hidden');
  document.getElementById('admin-shell').classList.remove('hidden');

  bindEvents();
  try {
    await fetchAllData();
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat data Firestore. Periksa konfigurasi dan aturan keamanan.', 'error');
  }
  refreshIcons();
});
