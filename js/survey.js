// File: js/survey.js
// Logika Pengisian Survei Dinamis (survey.html) dengan Transaksi Atomik Penguncian Token Privat

import {
  doc,
  getDoc,
  collection,
  addDoc,
  runTransaction,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';
import { db, isFirebaseConfigured } from './firebase-config.js';
import {
  DEFAULT_UNSUR_TEMPLATE,
  RESPONDENT_CATEGORIES,
  EDUCATION_OPTIONS,
  OCCUPATION_OPTIONS,
  EMOJI_OPTIONS
} from './constants.js';
import { getQuarterFromDate } from './ikm-calc.js';

const params = new URLSearchParams(window.location.search);
const paramSurveyId = params.get('id');
const paramTokenId = params.get('token');

let surveyData = null;
let unitData = null;
let tokenData = null;
let questions = [];
let currentStep = 0;

let draftDemo = {
  serviceDate: new Date().toISOString().split('T')[0],
  category: '',
  education: '',
  age: '',
  occupation: '',
  isDisability: false,
  initial: ''
};
let draftAnswers = {};
let draftSuggestion = '';

const elLoading = document.getElementById('survey-loading');
const elBlocked = document.getElementById('survey-blocked');
const elSuccess = document.getElementById('survey-success');
const elMain = document.getElementById('survey-main');
const elBody = document.getElementById('survey-body');
const elProgressWrap = document.getElementById('survey-progress-wrap');
const elProgressBar = document.getElementById('survey-progress-bar');
const elStepperInfo = document.getElementById('stepper-info');
const elStepperLabel = document.getElementById('stepper-label');
const elStepperDots = document.getElementById('stepper-dots');
const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnSubmit = document.getElementById('btn-submit');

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

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const styles = {
    success: 'bg-emerald-600 text-white',
    error: 'bg-rose-600 text-white',
    info: 'bg-polinema-navy text-white'
  };
  const node = document.createElement('div');
  node.className = `pointer-events-auto toast-animate px-4 py-3 rounded-xl shadow-lg text-xs sm:text-sm font-semibold ${styles[type] || styles.info}`;
  node.textContent = message;
  container.appendChild(node);
  setTimeout(() => {
    node.style.opacity = '0';
    node.style.transition = 'opacity 0.25s ease';
    setTimeout(() => node.remove(), 260);
  }, 3200);
}

function showBlocked(title, desc) {
  elLoading.classList.add('hidden');
  elMain.classList.add('hidden');
  document.getElementById('blocked-title').textContent = title;
  document.getElementById('blocked-desc').textContent = desc;
  elBlocked.classList.remove('hidden');
  refreshIcons();
}

function renderDemographicCard() {
  return `
    <div id="card-demo" class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
      <div class="border-b border-slate-100 pb-3">
        <h2 class="text-sm sm:text-base font-bold text-polinema-navy">Identitas Responden</h2>
        <p class="text-xs text-slate-500 mt-0.5">Tanda (*) wajib diisi untuk validitas statistik SKM.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div id="wrap-serviceDate">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Tanggal Menerima Layanan *</label>
          <input id="inp-serviceDate" type="date" value="${escapeHtml(draftDemo.serviceDate)}" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white min-h-[44px]" />
        </div>
        <div id="wrap-category">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Kategori Responden Polinema *</label>
          <select id="inp-category" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white min-h-[44px]">
            <option value="">-- Pilih Kategori --</option>
            ${RESPONDENT_CATEGORIES.map((c) => `<option value="${escapeHtml(c)}" ${draftDemo.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div id="wrap-education">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pendidikan Terakhir *</label>
          <select id="inp-education" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white min-h-[44px]">
            <option value="">-- Pilih Pendidikan --</option>
            ${EDUCATION_OPTIONS.map((c) => `<option value="${escapeHtml(c)}" ${draftDemo.education === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div id="wrap-age">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Usia (Tahun) *</label>
          <input id="inp-age" type="number" min="10" max="100" placeholder="Contoh: 21" value="${escapeHtml(draftDemo.age)}" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]" />
        </div>
        <div id="wrap-occupation">
          <label class="block text-xs font-semibold text-slate-700 mb-1">Pekerjaan Utama *</label>
          <select id="inp-occupation" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white min-h-[44px]">
            <option value="">-- Pilih Pekerjaan --</option>
            ${OCCUPATION_OPTIONS.map((c) => `<option value="${escapeHtml(c)}" ${draftDemo.occupation === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
          </select>
        </div>
        <div>
          <label class="block text-xs font-semibold text-slate-700 mb-1">Inisial / No. Urut (Opsional)</label>
          <input id="inp-initial" type="text" placeholder="Contoh: A.R. / 01" value="${escapeHtml(draftDemo.initial)}" class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm min-h-[44px]" />
        </div>
      </div>
      <label class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
        <span class="text-xs sm:text-sm font-medium text-slate-700">Penyandang disabilitas / pendamping?</span>
        <input id="inp-isDisability" type="checkbox" ${draftDemo.isDisability ? 'checked' : ''} class="w-5 h-5 accent-polinema-cyan rounded" />
      </label>
    </div>
  `;
}

function bindDemoEvents() {
  const map = [
    ['inp-serviceDate', 'serviceDate', 'change'],
    ['inp-category', 'category', 'change'],
    ['inp-education', 'education', 'change'],
    ['inp-age', 'age', 'input'],
    ['inp-occupation', 'occupation', 'change'],
    ['inp-initial', 'initial', 'input']
  ];
  map.forEach(([elId, key, evt]) => {
    const el = document.getElementById(elId);
    if (el) el.addEventListener(evt, (e) => { draftDemo[key] = e.target.value; });
  });
  const dis = document.getElementById('inp-isDisability');
  if (dis) dis.addEventListener('change', (e) => { draftDemo.isDisability = e.target.checked; });
}

function renderQuestionCard(q) {
  const val = draftAnswers[q.id] || 0;
  const style = q.scaleStyle || surveyData.scaleStyle || 'number';
  const labels = q.labels && q.labels.length === 4
    ? q.labels
    : ['Tidak Baik', 'Kurang Baik', 'Baik', 'Sangat Baik'];

  let controls = '';
  if (style === 'star') {
    controls = `
      <div class="flex items-center justify-between sm:justify-start gap-2 sm:gap-4 pt-1">
        ${[1, 2, 3, 4].map((v) => `
          <button type="button" data-qid="${escapeHtml(q.id)}" data-val="${v}" class="ans-btn btn-tactile flex-1 sm:flex-none flex flex-col items-center justify-center px-3 py-2.5 rounded-xl border min-h-[56px] sm:min-w-[88px] ${val >= v ? 'bg-amber-50 border-polinema-amber text-polinema-amber' : 'bg-white border-slate-200 text-slate-300 hover:border-amber-300'}">
            <i data-lucide="star" class="w-6 h-6 ${val >= v ? 'fill-polinema-amber text-polinema-amber' : ''}"></i>
            <span class="text-[10px] font-bold mt-1 ${val === v ? 'text-amber-700' : 'text-slate-500'}">${escapeHtml(labels[v - 1])}</span>
          </button>
        `).join('')}
      </div>
    `;
  } else if (style === 'emoji') {
    controls = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        ${EMOJI_OPTIONS.map((em) => `
          <button type="button" data-qid="${escapeHtml(q.id)}" data-val="${em.value}" class="ans-btn btn-tactile flex flex-col items-center justify-center px-2 py-2.5 rounded-xl border min-h-[60px] ${val === em.value ? 'bg-cyan-50 border-polinema-cyan ring-2 ring-polinema-cyan/20' : 'bg-white border-slate-200 hover:border-cyan-300'}">
            <span class="text-2xl leading-none">${em.icon}</span>
            <span class="text-[11px] font-semibold mt-1.5 ${val === em.value ? 'text-polinema-navy' : 'text-slate-600'}">${escapeHtml(em.label)}</span>
          </button>
        `).join('')}
      </div>
    `;
  } else {
    controls = `
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
        ${[1, 2, 3, 4].map((v) => `
          <button type="button" data-qid="${escapeHtml(q.id)}" data-val="${v}" class="ans-btn btn-tactile flex flex-col items-center justify-center px-2.5 py-2.5 rounded-xl border min-h-[54px] ${val === v ? 'bg-polinema-cyan border-polinema-cyan text-white shadow-sm' : 'bg-white border-slate-200 text-slate-700 hover:border-polinema-cyan'}">
            <span class="text-base font-extrabold leading-none">${v}</span>
            <span class="text-[10px] font-semibold mt-1 ${val === v ? 'text-cyan-50' : 'text-slate-500'}">${escapeHtml(labels[v - 1])}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  return `
    <div id="qcard-${escapeHtml(q.id)}" class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm transition-all">
      <div class="flex items-start gap-2.5 mb-3">
        <span class="px-2 py-0.5 rounded-lg bg-polinema-navy text-white text-[11px] font-bold shrink-0 mt-0.5">${escapeHtml(q.code || q.id)}</span>
        <div>
          <p class="text-[11px] font-bold text-polinema-cyan uppercase tracking-wide">${escapeHtml(q.element)}</p>
          <p class="text-sm font-semibold text-polinema-navy mt-0.5">${escapeHtml(q.text)} ${q.required !== false ? '<span class="text-rose-500">*</span>' : ''}</p>
        </div>
      </div>
      ${controls}
    </div>
  `;
}

function renderSuggestionCard() {
  if (surveyData.includeSuggestion === false) return '';
  return `
    <div class="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <label for="inp-suggestion" class="block text-sm font-bold text-polinema-navy mb-1">Saran, Kritik, atau Masukan (Opsional)</label>
      <p class="text-xs text-slate-500 mb-3">Masukan Anda membantu kami memperbaiki kualitas layanan pada periode berikutnya.</p>
      <textarea id="inp-suggestion" rows="3" placeholder="Tuliskan saran perbaikan di sini..." class="input-glow w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">${escapeHtml(draftSuggestion)}</textarea>
    </div>
  `;
}

function bindQuestionEvents() {
  elBody.querySelectorAll('.ans-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const qId = btn.dataset.qid;
      const val = Number(btn.dataset.val);
      draftAnswers[qId] = val;

      const card = document.getElementById(`qcard-${qId}`);
      const qObj = questions.find((x) => x.id === qId);
      if (card && qObj) {
        card.outerHTML = renderQuestionCard(qObj);
        const newCard = document.getElementById(`qcard-${qId}`);
        const btns = newCard.querySelectorAll('.ans-btn');
        btns[val - 1]?.classList.add('rating-pop');
        refreshIcons();
        bindQuestionEvents();
      }
    });
  });

  const sug = document.getElementById('inp-suggestion');
  if (sug) sug.addEventListener('input', (e) => { draftSuggestion = e.target.value; });
}

function renderSurvey(direction = 'next') {
  elBody.className = `space-y-4 ${direction === 'next' ? 'step-enter-next' : direction === 'prev' ? 'step-enter-prev' : ''}`;

  const isSingle = surveyData.layoutMode !== 'stepper';
  if (isSingle) {
    elProgressWrap.classList.add('hidden');
    elStepperInfo.classList.add('hidden');
    btnPrev.classList.add('hidden');
    btnNext.classList.add('hidden');
    btnSubmit.classList.remove('hidden');
    elBody.innerHTML =
      renderDemographicCard() +
      questions.map((q) => renderQuestionCard(q)).join('') +
      renderSuggestionCard();
  } else {
    elProgressWrap.classList.remove('hidden');
    elStepperInfo.classList.remove('hidden');
    const mid = Math.ceil(questions.length / 2);
    const totalSteps = 3;
    const pct = ((currentStep + 1) / totalSteps) * 100;
    elProgressBar.style.width = `${pct}%`;
    const names = ['Identitas Responden', 'Penilaian Layanan (Bagian 1)', 'Penilaian Layanan (Bagian 2) & Saran'];
    elStepperLabel.textContent = `Bagian ${currentStep + 1} dari ${totalSteps} • ${names[currentStep]}`;
    elStepperDots.innerHTML = [0, 1, 2]
      .map((i) => `<span class="h-2 rounded-full transition-all duration-300 ${i === currentStep ? 'w-6 bg-polinema-cyan' : i < currentStep ? 'w-2 bg-emerald-500' : 'w-2 bg-slate-300'}"></span>`)
      .join('');

    if (currentStep === 0) {
      elBody.innerHTML = renderDemographicCard();
      btnPrev.classList.add('hidden');
      btnNext.classList.remove('hidden');
      btnNext.classList.add('inline-flex');
      btnSubmit.classList.add('hidden');
    } else if (currentStep === 1) {
      elBody.innerHTML = questions.slice(0, mid).map((q) => renderQuestionCard(q)).join('');
      btnPrev.classList.remove('hidden');
      btnPrev.classList.add('inline-flex');
      btnNext.classList.remove('hidden');
      btnNext.classList.add('inline-flex');
      btnSubmit.classList.add('hidden');
    } else {
      elBody.innerHTML = questions.slice(mid).map((q) => renderQuestionCard(q)).join('') + renderSuggestionCard();
      btnPrev.classList.remove('hidden');
      btnPrev.classList.add('inline-flex');
      btnNext.classList.add('hidden');
      btnSubmit.classList.remove('hidden');
    }
  }

  bindDemoEvents();
  bindQuestionEvents();
  refreshIcons();
}

function validateDemographic() {
  const reqFields = ['serviceDate', 'category', 'education', 'age', 'occupation'];
  let valid = true;
  reqFields.forEach((key) => {
    const val = draftDemo[key];
    const invalidAge = key === 'age' && (Number(val) < 10 || Number(val) > 100);
    if (!val || invalidAge) {
      valid = false;
      const inp = document.querySelector(`#wrap-${key} input, #wrap-${key} select`);
      if (inp) {
        inp.classList.remove('shake-error');
        void inp.offsetWidth;
        inp.classList.add('shake-error');
      }
    }
  });
  if (!valid) {
    showToast('Mohon lengkapi seluruh kolom identitas wajib (*).', 'error');
    document.getElementById('card-demo')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  return valid;
}

function validateQuestions(list) {
  let firstMissing = null;
  list.forEach((q) => {
    if (q.required !== false && !draftAnswers[q.id]) {
      if (!firstMissing) firstMissing = q.id;
      const card = document.getElementById(`qcard-${q.id}`);
      if (card) {
        card.classList.remove('shake-error');
        void card.offsetWidth;
        card.classList.add('shake-error');
      }
    }
  });
  if (firstMissing) {
    showToast('Pastikan seluruh pertanyaan wajib sudah dinilai.', 'error');
    document.getElementById(`qcard-${firstMissing}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return false;
  }
  return true;
}

async function handleSubmit() {
  const isSingle = surveyData.layoutMode !== 'stepper';
  if (isSingle) {
    if (!validateDemographic()) return;
    if (!validateQuestions(questions)) return;
  } else {
    const mid = Math.ceil(questions.length / 2);
    if (!validateQuestions(questions.slice(mid))) return;
  }

  btnSubmit.disabled = true;
  btnSubmit.innerHTML = '<span class="spinner"></span><span>Menyimpan...</span>';

  const payload = {
    surveyId: surveyData.id,
    unitId: surveyData.unitId,
    sourceType: tokenData ? 'private' : 'public',
    tokenId: tokenData ? tokenData.id : null,
    tokenLabel: tokenData ? tokenData.label || null : null,
    submittedAt: serverTimestamp(),
    periodQuarter: getQuarterFromDate(draftDemo.serviceDate),
    respondent: {
      serviceDate: draftDemo.serviceDate,
      category: draftDemo.category,
      education: draftDemo.education,
      age: Number(draftDemo.age),
      occupation: draftDemo.occupation,
      isDisability: Boolean(draftDemo.isDisability),
      initial: (draftDemo.initial || '').trim()
    },
    answers: { ...draftAnswers },
    suggestion: (draftSuggestion || '').trim()
  };

  try {
    if (tokenData) {
      // Transaksi atomik: memastikan 1 link privat HANYA bisa terpakai 1 kali
      const tokenRef = doc(db, 'survey_tokens', tokenData.id);
      const responseRef = doc(collection(db, 'responses'));
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(tokenRef);
        if (!snap.exists()) {
          throw new Error('TOKEN_NOT_FOUND');
        }
        if (snap.data().status !== 'active') {
          throw new Error('TOKEN_USED');
        }
        tx.set(responseRef, payload);
        tx.update(tokenRef, {
          status: 'used',
          usedAt: serverTimestamp(),
          responseId: responseRef.id
        });
      });
    } else {
      await addDoc(collection(db, 'responses'), payload);
    }

    elMain.classList.add('hidden');
    elSuccess.classList.remove('hidden');
    if (tokenData) {
      document.getElementById('success-private-note').classList.remove('hidden');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    refreshIcons();
  } catch (err) {
    console.error('Gagal mengirim survei:', err);
    if (err.message === 'TOKEN_USED') {
      showBlocked(
        'Tautan Sudah Digunakan',
        'Undangan survei privat ini baru saja digunakan oleh pengisi sebelumnya dan tidak dapat dipakai ulang.'
      );
      return;
    }
    showToast('Gagal menyimpan jawaban. Periksa koneksi internet lalu coba lagi.', 'error');
    btnSubmit.disabled = false;
    btnSubmit.innerHTML = '<i data-lucide="send" class="w-4 h-4"></i><span>Kirim Survei</span>';
    refreshIcons();
  }
}

async function initSurvey() {
  refreshIcons();

  if (!isFirebaseConfigured()) {
    showBlocked('Firebase Belum Dikonfigurasi', 'Isi file js/firebase-config.js dengan konfigurasi proyek Firebase Anda terlebih dahulu.');
    return;
  }

  try {
    let targetSurveyId = paramSurveyId;

    if (paramTokenId) {
      const tokSnap = await getDoc(doc(db, 'survey_tokens', paramTokenId));
      if (!tokSnap.exists()) {
        showBlocked('Tautan Undangan Tidak Ditemukan', 'Pastikan Anda membuka link undangan survei privat yang benar dari admin unit.');
        return;
      }
      tokenData = { id: tokSnap.id, ...tokSnap.data() };
      if (tokenData.status !== 'active') {
        showBlocked(
          'Tautan Sudah Digunakan',
          'Undangan survei privat ini bersifat sekali pakai dan sudah terkirim sebelumnya. Terima kasih atas partisipasi Anda.'
        );
        return;
      }
      targetSurveyId = tokenData.surveyId;
    }

    if (!targetSurveyId) {
      showBlocked('Survei Tidak Dipilih', 'Silakan pilih jenis layanan yang ingin Anda nilai dari halaman Portal SKM.');
      return;
    }

    const srvSnap = await getDoc(doc(db, 'surveys', targetSurveyId));
    if (!srvSnap.exists() || srvSnap.data().isActive === false) {
      showBlocked('Survei Tidak Tersedia', 'Survei yang Anda tuju tidak ditemukan atau sedang ditutup sementara.');
      return;
    }
    surveyData = { id: srvSnap.id, ...srvSnap.data() };

    const unitSnap = await getDoc(doc(db, 'units', surveyData.unitId));
    unitData = unitSnap.exists() ? { id: unitSnap.id, ...unitSnap.data() } : { name: 'Politeknik Negeri Malang' };

    questions = Array.isArray(surveyData.questions) && surveyData.questions.length > 0
      ? surveyData.questions
      : DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q }));

    document.getElementById('survey-header-unit').textContent = unitData.name;
    document.getElementById('survey-header-title').textContent = surveyData.title;

    const badgeSource = document.getElementById('badge-source');
    if (tokenData) {
      badgeSource.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200';
      badgeSource.innerHTML = `<i data-lucide="key-round" class="w-3.5 h-3.5"></i> Link Privat: ${escapeHtml(tokenData.label || 'Undangan')}`;
    } else {
      badgeSource.innerHTML = `<i data-lucide="globe" class="w-3.5 h-3.5"></i> Link Publik`;
    }
    document.getElementById('badge-layout').textContent = surveyData.layoutMode === 'stepper' ? 'Mode: Multi-Halaman' : 'Mode: 1 Halaman';

    elLoading.classList.add('hidden');
    elMain.classList.remove('hidden');
    renderSurvey('next');
  } catch (err) {
    console.error('Gagal memuat survei:', err);
    showBlocked('Gagal Memuat Survei', 'Terjadi kendala saat mengambil data survei dari server Firebase.');
  }
}

btnNext.addEventListener('click', () => {
  const mid = Math.ceil(questions.length / 2);
  if (currentStep === 0 && !validateDemographic()) return;
  if (currentStep === 1 && !validateQuestions(questions.slice(0, mid))) return;
  currentStep += 1;
  renderSurvey('next');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

btnPrev.addEventListener('click', () => {
  if (currentStep > 0) {
    currentStep -= 1;
    renderSurvey('prev');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

btnSubmit.addEventListener('click', handleSubmit);

document.getElementById('btn-reset-form').addEventListener('click', () => {
  draftDemo = {
    serviceDate: new Date().toISOString().split('T')[0],
    category: '',
    education: '',
    age: '',
    occupation: '',
    isDisability: false,
    initial: ''
  };
  draftAnswers = {};
  draftSuggestion = '';
  currentStep = 0;
  renderSurvey('none');
  showToast('Jawaban berhasil direset.', 'info');
});

initSurvey();
