// File: js/portal.js
// Logika Portal Publik (index.html) — membaca daftar Unit & Survei aktif dari Firestore

import {
  collection,
  getDocs,
  query,
  where
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { db, isFirebaseConfigured } from './firebase-config.js';
import { animateCountUp } from './ikm-calc.js';

let allUnits = [];
let allSurveys = [];

const searchInput = document.getElementById('portal-search');
const unitFilter = document.getElementById('portal-unit-filter');
const skeletonEl = document.getElementById('portal-skeleton');
const cardsEl = document.getElementById('portal-cards');
const alertEl = document.getElementById('portal-alert');
const statUnitsEl = document.getElementById('stat-units');
const statSurveysEl = document.getElementById('stat-surveys');

function refreshIcons() {
  if (window.lucide) lucide.createIcons();
}

function showAlert(html) {
  alertEl.innerHTML = html;
  alertEl.classList.remove('hidden');
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCards() {
  const keyword = (searchInput.value || '').trim().toLowerCase();
  const selectedUnit = unitFilter.value;

  const filtered = allSurveys.filter((srv) => {
    const unit = allUnits.find((u) => u.id === srv.unitId);
    const matchUnit = selectedUnit === 'all' || srv.unitId === selectedUnit;
    const matchText =
      (srv.title || '').toLowerCase().includes(keyword) ||
      (srv.serviceName || '').toLowerCase().includes(keyword) ||
      (srv.description || '').toLowerCase().includes(keyword) ||
      (unit?.name || '').toLowerCase().includes(keyword) ||
      (unit?.code || '').toLowerCase().includes(keyword);
    return matchUnit && matchText;
  });

  if (filtered.length === 0) {
    cardsEl.innerHTML = `
      <div class="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center reveal">
        <i data-lucide="search-x" class="w-10 h-10 text-slate-300 mx-auto mb-3"></i>
        <p class="font-bold text-polinema-navy">Belum ada layanan yang sesuai</p>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">Ubah kata kunci pencarian atau pilih "Semua Unit / OPD".</p>
      </div>
    `;
    refreshIcons();
    return;
  }

  const scaleLabel = { star: 'Bintang 1–4', number: 'Angka Likert 1–4', emoji: 'Ikon Ekspresi' };
  const layoutLabel = { single: '1 Halaman Ringkas', stepper: 'Multi-Halaman' };

  cardsEl.innerHTML = filtered
    .map((srv, idx) => {
      const unit = allUnits.find((u) => u.id === srv.unitId);
      const delayClass = `reveal-delay-${(idx % 4) + 1}`;
      return `
        <article class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm card-hover flex flex-col justify-between reveal ${delayClass}">
          <div>
            <div class="flex items-center justify-between gap-2 mb-2.5">
              <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-polinema-navy/5 text-polinema-navy border border-polinema-navy/10 truncate">
                ${escapeHtml(unit ? `${unit.code} • ${unit.name}` : 'Unit Polinema')}
              </span>
            </div>
            <h2 class="text-base font-bold text-polinema-navy leading-snug">${escapeHtml(srv.title)}</h2>
            <p class="text-xs sm:text-sm text-slate-500 mt-1.5">${escapeHtml(srv.description || srv.serviceName || '')}</p>
            <div class="flex items-center gap-2 mt-3 flex-wrap">
              <span class="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                ${escapeHtml(layoutLabel[srv.layoutMode] || '1 Halaman Ringkas')}
              </span>
              <span class="text-[11px] px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-medium border border-amber-100">
                ${escapeHtml(scaleLabel[srv.scaleStyle] || 'Angka Likert 1–4')}
              </span>
            </div>
          </div>
          <a href="survey.html?id=${encodeURIComponent(srv.id)}" class="btn-tactile mt-5 w-full py-2.5 px-4 rounded-xl bg-polinema-cyan hover:bg-polinema-cyanDark text-white text-sm font-bold flex items-center justify-center gap-2 min-h-[44px]">
            <span>Mulai Isi Survei</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          </a>
        </article>
      `;
    })
    .join('');

  refreshIcons();
}

async function initPortal() {
  refreshIcons();

  if (!isFirebaseConfigured()) {
    skeletonEl.classList.add('hidden');
    cardsEl.classList.remove('hidden');
    showAlert('<strong>Konfigurasi belum lengkap:</strong> Isi <code>firebaseConfig</code> di file <code>js/firebase-config.js</code> untuk menampilkan data asli dari Firestore.');
    statSurveysEl.textContent = 'Menunggu konfigurasi Firebase';
    renderCards();
    return;
  }

  try {
    const [unitsSnap, surveysSnap] = await Promise.all([
      getDocs(query(collection(db, 'units'), where('isActive', '==', true))),
      getDocs(query(collection(db, 'surveys'), where('isActive', '==', true)))
    ]);

    allUnits = unitsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    allSurveys = surveysSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    unitFilter.innerHTML =
      `<option value="all">Semua Unit / OPD</option>` +
      allUnits
        .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
        .map((u) => `<option value="${escapeHtml(u.id)}">${escapeHtml(u.name)}</option>`)
        .join('');

    animateCountUp(statUnitsEl, allUnits.length, 0);
    statSurveysEl.textContent = `${allSurveys.length} Layanan Siap Dinilai`;

    skeletonEl.classList.add('hidden');
    cardsEl.classList.remove('hidden');
    renderCards();
  } catch (err) {
    console.error('Gagal memuat portal SKM:', err);
    skeletonEl.classList.add('hidden');
    cardsEl.classList.remove('hidden');
    showAlert('Gagal memuat data layanan dari Firebase. Pastikan aturan Firestore (<code>firestore.rules</code>) sudah dipublikasikan dan koneksi internet stabil.');
    statSurveysEl.textContent = 'Gagal memuat data';
    renderCards();
  }
}

searchInput.addEventListener('input', renderCards);
unitFilter.addEventListener('change', renderCards);

initPortal();
