// File: js/admin.js
// Dashboard Admin Produksi — CRUD Survei & Soal, Buka/Tutup Survei, 5 Template, Link Privat WA/Email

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
import { DEFAULT_UNSUR_TEMPLATE, SURVEY_TEMPLATES } from './constants.js';
import { calculateIKM, animateCountUp } from './ikm-calc.js';

let currentUser = null;
let units = [];
let surveys = [];
let tokens = [];
let responses = [];
let editingQuestionsSurveyId = null;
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
  }, 3200);
}

function baseUrl() {
  return window.location.href.substring(0, window.location.href.lastIndexOf('/') + 1);
}

function generateTokenId() {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36).slice(-3);
  return `pln-${rand}${ts}`;
}

function normalizeWaNumber(raw = '') {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('62')) return digits;
  return `62${digits}`;
}

function buildInviteLinks(tokenObj, surveyTitle) {
  const link = `${baseUrl()}survey.html?token=${encodeURIComponent(tokenObj.id)}`;
  const recipient = tokenObj.label || 'Bapak/Ibu';
  const msg = `Halo ${recipient},\n\nAnda diundang untuk mengisi survei "${surveyTitle}" dari Politeknik Negeri Malang.\n\nSilakan klik tautan pribadi berikut (berlaku 1 kali pengisian):\n${link}\n\nTerima kasih atas partisipasi Anda.`;
  const waDigits = normalizeWaNumber(tokenObj.recipientPhone || '');
  const waUrl = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`
    : `https://wa.me/?text=${encodeURIComponent(msg)}`;
  const subject = `Undangan Pengisian Survei: ${surveyTitle}`;
  const mailUrl = `mailto:${encodeURIComponent(tokenObj.recipientEmail || '')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
  return { link, waUrl, mailUrl };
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
    surveys: 'Kelola Survei & Soal',
    tokens: 'Link Publik & Privat',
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

// ================= CRUD SURVEI, BUKA/TUTUP & KELOLA SOAL =================
function renderSurveys(unitVal) {
  const list = surveys.filter((s) => unitVal === 'all' || s.unitId === unitVal);
  const el = document.getElementById('admin-surveys-list');
  if (list.length === 0) {
    el.innerHTML = `<div class="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">Belum ada survei terdaftar. Klik <strong>Tambah Survei</strong> untuk membuat survei pertama.</div>`;
    return;
  }

  const scaleText = { star: 'Bintang 1–4', number: 'Angka 1–4', emoji: 'Ekspresi' };
  const layoutText = { single: '1 Halaman', stepper: 'Multi-Halaman' };

  el.innerHTML = list
    .map((s) => {
      const unit = units.find((u) => u.id === s.unitId);
      const isOpen = s.isActive !== false;
      const qCount = Array.isArray(s.questions) ? s.questions.length : 0;
      const tplName = SURVEY_TEMPLATES[s.templateType]?.name?.split('(')[0]?.trim() || 'SKM / Kustom';
      return `
        <div class="bg-white rounded-2xl border ${isOpen ? 'border-slate-200' : 'border-rose-200 bg-rose-50/20'} p-5 shadow-sm card-hover flex flex-col justify-between gap-4">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-polinema-navy/5 text-polinema-navy">${escapeHtml(unit ? unit.code : '-')}</span>
              <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full ${isOpen ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">
                ${isOpen ? 'Dibuka' : 'Ditutup'}
              </span>
            </div>
            <h3 class="text-sm font-bold text-polinema-navy">${escapeHtml(s.title)}</h3>
            <p class="text-xs text-slate-500 mt-1">${escapeHtml(s.description || s.serviceName || '')}</p>
            <div class="flex flex-wrap gap-1.5 mt-3 text-[11px] font-semibold">
              <span class="px-2 py-0.5 rounded-lg bg-cyan-50 text-polinema-cyan border border-cyan-100">${escapeHtml(tplName)}</span>
              <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700">${escapeHtml(layoutText[s.layoutMode] || '1 Halaman')}</span>
              <span class="px-2 py-0.5 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">${escapeHtml(scaleText[s.scaleStyle] || 'Angka 1–4')}</span>
              <span class="px-2 py-0.5 rounded-lg bg-indigo-50 text-polinema-navy">${qCount} Soal</span>
            </div>
          </div>

          <div class="space-y-2 pt-3 border-t border-slate-100">
            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-manage-q="${escapeHtml(s.id)}" class="btn-tactile py-2 px-3 rounded-xl bg-polinema-cyan text-white text-xs font-bold flex items-center justify-center gap-1.5">
                <i data-lucide="list-checks" class="w-3.5 h-3.5"></i>
                <span>Kelola Soal (${qCount})</span>
              </button>
              <button type="button" data-toggle-open="${escapeHtml(s.id)}" class="btn-tactile py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${isOpen ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100' : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}">
                <i data-lucide="${isOpen ? 'lock' : 'lock-open'}" class="w-3.5 h-3.5"></i>
                <span>${isOpen ? 'Tutup Survei' : 'Buka Survei'}</span>
              </button>
            </div>
            <div class="flex items-center gap-2">
              <a href="survey.html?id=${encodeURIComponent(s.id)}" target="_blank" class="btn-tactile flex-1 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 text-center hover:border-polinema-cyan">Pratinjau</a>
              <button type="button" data-edit-srv="${escapeHtml(s.id)}" class="btn-tactile flex-1 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-polinema-navy hover:border-polinema-navy">Edit</button>
              <button type="button" data-del-srv="${escapeHtml(s.id)}" class="btn-tactile px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50">Hapus</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  el.querySelectorAll('[data-toggle-open]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const s = surveys.find((x) => x.id === btn.dataset.toggleOpen);
      if (!s) return;
      const nextState = s.isActive === false ? true : false;
      try {
        await updateDoc(doc(db, 'surveys', s.id), { isActive: nextState, updatedAt: serverTimestamp() });
        s.isActive = nextState;
        renderSurveys(unitVal);
        refreshIcons();
        showToast(`Survei berhasil ${nextState ? 'dibuka' : 'ditutup'}.`, 'success');
      } catch (err) {
        console.error(err);
        showToast('Gagal mengubah status survei.', 'error');
      }
    });
  });

  el.querySelectorAll('[data-edit-srv]').forEach((btn) => {
    btn.addEventListener('click', () => openSurveyFormModal(btn.dataset.editSrv));
  });

  el.querySelectorAll('[data-del-srv]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.delSrv;
      const s = surveys.find((x) => x.id === id);
      if (!s) return;
      if (!confirm(`Hapus survei "${s.title}"? Data soal di dalamnya akan ikut terhapus.`)) return;
      try {
        await deleteDoc(doc(db, 'surveys', id));
        surveys = surveys.filter((x) => x.id !== id);
        renderAll();
        showToast('Survei berhasil dihapus.', 'info');
      } catch (err) {
        console.error(err);
        showToast('Gagal menghapus survei.', 'error');
      }
    });
  });

  el.querySelectorAll('[data-manage-q]').forEach((btn) => {
    btn.addEventListener('click', () => openQuestionsModal(btn.dataset.manageQ));
  });
}

function populateSurveyTemplateOptions() {
  const sel = document.getElementById('sf-template');
  const desc = document.getElementById('sf-template-desc');
  sel.innerHTML = Object.values(SURVEY_TEMPLATES)
    .map((t) => `<option value="${t.id}">${escapeHtml(t.name)}</option>`)
    .join('');
  desc.textContent = SURVEY_TEMPLATES[sel.value]?.description || '';
  sel.onchange = () => {
    desc.textContent = SURVEY_TEMPLATES[sel.value]?.description || '';
  };
}

function openSurveyFormModal(surveyId = null) {
  populateSurveyTemplateOptions();
  const availableUnits = currentUser.role === 'super_admin'
    ? units
    : units.filter((u) => u.id === currentUser.unitId);
  document.getElementById('sf-unit').innerHTML = availableUnits
    .map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`)
    .join('');

  if (surveyId) {
    const s = surveys.find((x) => x.id === surveyId);
    if (!s) return;
    document.getElementById('modal-survey-title').textContent = 'Edit Survei';
    document.getElementById('sf-id').value = s.id;
    document.getElementById('sf-template-wrap').classList.add('hidden');
    document.getElementById('sf-unit').value = s.unitId;
    document.getElementById('sf-title').value = s.title || '';
    document.getElementById('sf-desc').value = s.description || s.serviceName || '';
    document.getElementById('sf-layout').value = s.layoutMode || 'single';
    document.getElementById('sf-scale').value = s.scaleStyle || 'star';
    document.getElementById('sf-suggestion').checked = s.includeSuggestion !== false;
    document.getElementById('sf-active').checked = s.isActive !== false;
  } else {
    document.getElementById('modal-survey-title').textContent = 'Buat Survei Baru';
    document.getElementById('sf-id').value = '';
    document.getElementById('sf-template-wrap').classList.remove('hidden');
    document.getElementById('form-survey').reset();
    document.getElementById('sf-suggestion').checked = true;
    document.getElementById('sf-active').checked = true;
    document.getElementById('sf-template-desc').textContent = SURVEY_TEMPLATES.permenpan_9.description;
  }
  openModal('modal-survey-form');
}

function resetQuestionEditor() {
  document.getElementById('qf-index').value = '-1';
  document.getElementById('qf-heading').textContent = 'Tambah Soal Baru';
  document.getElementById('qf-submit-btn').textContent = '+ Tambah Soal';
  document.getElementById('qf-cancel-edit').classList.add('hidden');
  document.getElementById('form-question-item').reset();
  document.getElementById('qf-required').checked = true;
}

function openQuestionsModal(surveyId) {
  editingQuestionsSurveyId = surveyId;
  const s = surveys.find((x) => x.id === surveyId);
  if (!s) return;
  document.getElementById('mq-survey-title').textContent = s.title;
  resetQuestionEditor();
  renderQuestionsList();
  openModal('modal-questions');
}

function renderQuestionsList() {
  const s = surveys.find((x) => x.id === editingQuestionsSurveyId);
  if (!s) return;
  const qList = Array.isArray(s.questions) ? s.questions : [];
  document.getElementById('mq-count').textContent = String(qList.length);
  const el = document.getElementById('mq-list');

  if (qList.length === 0) {
    el.innerHTML = `<div class="p-6 text-center rounded-2xl border border-dashed border-slate-300 text-xs text-slate-500">Belum ada soal. Gunakan form di atas untuk menambahkan soal pertama.</div>`;
    return;
  }

  const scaleNames = { star: 'Bintang', number: 'Angka 1–4', emoji: 'Ekspresi' };
  el.innerHTML = qList
    .map((q, idx) => `
      <div class="bg-white rounded-2xl border border-slate-200 p-3.5 flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-polinema-navy text-white text-[10px] font-bold">${escapeHtml(q.code || q.id)}</span>
            <span class="text-[11px] font-bold text-polinema-cyan">${escapeHtml(q.element)}</span>
            ${q.scaleStyle ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">${scaleNames[q.scaleStyle] || q.scaleStyle}</span>` : ''}
            ${q.required === false ? `<span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">Opsional</span>` : ''}
          </div>
          <p class="text-xs text-slate-700 mt-1.5">${escapeHtml(q.text)}</p>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-q-edit="${idx}" class="p-1.5 rounded-lg border border-slate-200 text-polinema-navy hover:bg-slate-50" title="Edit Soal">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" data-q-del="${idx}" class="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50" title="Hapus Soal">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>
    `)
    .join('');

  el.querySelectorAll('[data-q-edit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.qEdit);
      const q = qList[idx];
      if (!q) return;
      document.getElementById('qf-index').value = String(idx);
      document.getElementById('qf-code').value = q.code || q.id;
      document.getElementById('qf-element').value = q.element || '';
      document.getElementById('qf-text').value = q.text || '';
      document.getElementById('qf-scale').value = q.scaleStyle || '';
      document.getElementById('qf-required').checked = q.required !== false;
      document.getElementById('qf-heading').textContent = `Edit Soal #${idx + 1}`;
      document.getElementById('qf-submit-btn').textContent = 'Simpan Perubahan Soal';
      document.getElementById('qf-cancel-edit').classList.remove('hidden');
      document.getElementById('qf-text').focus();
    });
  });

  el.querySelectorAll('[data-q-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const idx = Number(btn.dataset.qDel);
      if (!confirm('Hapus soal ini dari survei?')) return;
      const updated = qList.filter((_, i) => i !== idx);
      try {
        await updateDoc(doc(db, 'surveys', s.id), { questions: updated, updatedAt: serverTimestamp() });
        s.questions = updated;
        renderQuestionsList();
        renderSurveys(getSelectedUnitId());
        refreshIcons();
        showToast('Soal berhasil dihapus.', 'info');
      } catch (err) {
        console.error(err);
        showToast('Gagal menghapus soal.', 'error');
      }
    });
  });

  refreshIcons();
}

// ================= LINK PUBLIK & PRIVAT (WA & EMAIL) =================
function showShareTokenModal(tokenObj) {
  const srv = surveys.find((s) => s.id === tokenObj.surveyId);
  const { link, waUrl, mailUrl } = buildInviteLinks(tokenObj, srv ? srv.title : 'Survei SKM Polinema');

  document.getElementById('st-label').textContent = tokenObj.label || 'Surveyor';
  document.getElementById('st-link-input').value = link;
  document.getElementById('st-wa-link').href = waUrl;
  document.getElementById('st-email-link').href = mailUrl;
  document.getElementById('st-copy-btn').onclick = () => {
    navigator.clipboard?.writeText(link);
    showToast('Link privat disalin ke clipboard!', 'success');
  };
  openModal('modal-share-token');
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
      const srv = surveys.find((s) => s.id === t.surveyId);
      const { waUrl, mailUrl, link } = buildInviteLinks(t, srv ? srv.title : 'Survei SKM Polinema');
      const badge = t.status === 'active'
        ? '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">Belum Dipakai</span>'
        : '<span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">Sudah Dipakai</span>';
      const contactInfo = [t.recipientPhone, t.recipientEmail].filter(Boolean).join(' • ') || 'Tanpa kontak';
      return `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4">
            <p class="font-semibold text-polinema-navy text-xs">${escapeHtml(t.label)}</p>
            <p class="text-[11px] text-slate-500">${escapeHtml(contactInfo)}</p>
          </td>
          <td class="py-3 px-4 font-mono text-xs text-slate-600">${escapeHtml(t.id)}</td>
          <td class="py-3 px-4">${badge}</td>
          <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap">
            ${t.status === 'active' ? `
              <a href="${escapeHtml(waUrl)}" target="_blank" rel="noopener" class="inline-flex btn-tactile px-2 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold" title="Kirim via WhatsApp">WA</a>
              <a href="${escapeHtml(mailUrl)}" class="inline-flex btn-tactile px-2 py-1.5 rounded-lg bg-polinema-navy text-white text-[11px] font-bold" title="Kirim via Email">Email</a>
            ` : ''}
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
  if (!sId) { linkInput.value = ''; return; }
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
      const srv = surveys.find((s) => s.id === r.surveyId);
      const qList = Array.isArray(srv?.questions) && srv.questions.length ? srv.questions : DEFAULT_UNSUR_TEMPLATE;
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
          <p class="text-xs font-bold text-polinema-navy uppercase tracking-wide">Skor Jawaban</p>
          ${qList.map((u) => `
            <div class="flex items-center justify-between py-1.5 border-b border-slate-100 text-xs">
              <span class="text-slate-700"><strong class="text-polinema-navy">${escapeHtml(u.code || u.id)}</strong> ${escapeHtml(u.element)}</span>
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
  document.getElementById('admin-units-list').innerHTML = units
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
  if (!rows.length) { showToast('Belum ada data responden untuk diekspor.', 'warning'); return; }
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
    if (val) { navigator.clipboard?.writeText(val); showToast('Link publik disalin!', 'success'); }
  });

  document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  // Buka Modal Tambah Survei
  document.getElementById('btn-open-new-survey').addEventListener('click', () => openSurveyFormModal(null));

  // Submit Tambah / Edit Survei
  document.getElementById('form-survey').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editId = document.getElementById('sf-id').value;
    const baseData = {
      unitId: document.getElementById('sf-unit').value,
      title: document.getElementById('sf-title').value.trim(),
      serviceName: document.getElementById('sf-desc').value.trim(),
      description: document.getElementById('sf-desc').value.trim(),
      layoutMode: document.getElementById('sf-layout').value,
      scaleStyle: document.getElementById('sf-scale').value,
      includeSuggestion: document.getElementById('sf-suggestion').checked,
      isActive: document.getElementById('sf-active').checked,
      updatedAt: serverTimestamp()
    };

    try {
      if (editId) {
        await updateDoc(doc(db, 'surveys', editId), baseData);
        const idx = surveys.findIndex((x) => x.id === editId);
        if (idx !== -1) surveys[idx] = { ...surveys[idx], ...baseData };
        showToast('Perubahan survei berhasil disimpan!', 'success');
      } else {
        const tplKey = document.getElementById('sf-template').value;
        const tpl = SURVEY_TEMPLATES[tplKey] || SURVEY_TEMPLATES.permenpan_9;
        const newPayload = {
          ...baseData,
          templateType: tplKey,
          questions: tpl.questions.map((q) => ({ ...q })),
          createdAt: serverTimestamp()
        };
        const ref = await addDoc(collection(db, 'surveys'), newPayload);
        surveys.unshift({ id: ref.id, ...newPayload });
        showToast(`Survei baru (${tpl.name}) berhasil dibuat!`, 'success');
      }
      closeModal('modal-survey-form');
      renderAll();
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan survei.', 'error');
    }
  });

  // Cancel Edit Soal
  document.getElementById('qf-cancel-edit').addEventListener('click', resetQuestionEditor);

  // Submit Tambah / Edit Soal
  document.getElementById('form-question-item').addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = surveys.find((x) => x.id === editingQuestionsSurveyId);
    if (!s) return;

    const idx = Number(document.getElementById('qf-index').value);
    const code = document.getElementById('qf-code').value.trim().toUpperCase();
    const element = document.getElementById('qf-element').value.trim();
    const text = document.getElementById('qf-text').value.trim();
    const scaleStyle = document.getElementById('qf-scale').value;
    const required = document.getElementById('qf-required').checked;

    const qList = Array.isArray(s.questions) ? [...s.questions] : [];
    const item = {
      id: idx >= 0 ? qList[idx].id : `${code}-${Date.now().toString(36).slice(-4)}`,
      code,
      element,
      text,
      labels: ['Tidak Baik', 'Kurang Baik', 'Baik', 'Sangat Baik'],
      required
    };
    if (scaleStyle) item.scaleStyle = scaleStyle;

    if (idx >= 0) qList[idx] = item;
    else qList.push(item);

    try {
      await updateDoc(doc(db, 'surveys', s.id), { questions: qList, updatedAt: serverTimestamp() });
      s.questions = qList;
      resetQuestionEditor();
      renderQuestionsList();
      renderSurveys(getSelectedUnitId());
      refreshIcons();
      showToast(idx >= 0 ? 'Soal berhasil diperbarui!' : 'Soal baru berhasil ditambahkan!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal menyimpan perubahan soal.', 'error');
    }
  });

  // Submit Buat Link Privat + Buka Modal Kirim WA/Email
  document.getElementById('form-create-token').addEventListener('submit', async (e) => {
    e.preventDefault();
    const surveyId = document.getElementById('token-survey-select').value;
    const label = document.getElementById('token-label-input').value.trim();
    const recipientPhone = document.getElementById('token-phone-input').value.trim();
    const recipientEmail = document.getElementById('token-email-input').value.trim();

    if (!surveyId || !label) {
      showToast('Pilih survei dan isi nama penerima terlebih dahulu.', 'error');
      return;
    }
    if (!recipientPhone && !recipientEmail) {
      showToast('Isi minimal salah satu: Nomor WhatsApp atau Email.', 'warning');
      return;
    }

    const srv = surveys.find((s) => s.id === surveyId);
    const id = generateTokenId();
    const payload = {
      surveyId,
      unitId: srv.unitId,
      label,
      recipientPhone,
      recipientEmail,
      status: 'active',
      usedAt: null,
      responseId: null,
      createdAt: serverTimestamp(),
      createdBy: currentUser.uid
    };

    try {
      await setDoc(doc(db, 'survey_tokens', id), payload);
      const tokenObj = { id, ...payload };
      tokens.unshift(tokenObj);
      e.target.reset();
      renderTokens(getSelectedUnitId());
      showShareTokenModal(tokenObj);
      showToast('Link privat dibuat! Silakan pilih kirim via WhatsApp atau Email.', 'success');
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
