// js/mock-data.js — Data Contoh Prototipe UI/UX (Fase 2) berbasis localStorage agar interaktif
import { DEFAULT_UNSUR_TEMPLATE } from './constants.js';

const STORAGE_KEY = 'skm_polinema_demo_v1';

const initialSeed = {
  units: [
    {
      id: 'unit-baa',
      code: 'BAAK',
      name: 'Bagian Akademik & Kemahasiswaan',
      description: 'Layanan registrasi, KRS/KHS, legalisir ijazah, surat aktif kuliah, dan beasiswa.',
      isActive: true
    },
    {
      id: 'unit-upt-tik',
      code: 'UPT-TIK',
      name: 'UPT Teknologi Informasi & Komunikasi',
      description: 'Layanan jaringan WiFi kampus, email institusi, SIAKAD, dan dukungan LMS.',
      isActive: true
    },
    {
      id: 'unit-perpustakaan',
      code: 'PERPUS',
      name: 'UPT Perpustakaan Polinema',
      description: 'Peminjaman buku, bebas pustaka, akses jurnal ilmiah, dan ruang baca mandiri.',
      isActive: true
    },
    {
      id: 'unit-keuangan',
      code: 'KEU',
      name: 'Bagian Keuangan & Layanan BLU',
      description: 'Pembayaran UKT, keringanan/penundaan UKT, serta administrasi kerja sama.',
      isActive: true
    }
  ],
  surveys: [
    {
      id: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      title: 'SKM Layanan Surat Keterangan & Legalisir Akademik',
      serviceName: 'Penerbitan Surat Aktif Kuliah & Legalisir Ijazah/Transkrip',
      description: 'Survei evaluasi mutu layanan administrasi akademik bagi mahasiswa, alumni, dan pengguna layanan.',
      isActive: true,
      layoutMode: 'stepper',
      scaleStyle: 'star',
      includeSuggestion: true,
      questions: DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q }))
    },
    {
      id: 'srv-tik-helpdesk',
      unitId: 'unit-upt-tik',
      title: 'SKM Layanan Helpdesk SIAKAD & Jaringan Kampus',
      serviceName: 'Dukungan Teknis Akun Email, SIAKAD & WiFi Kampus',
      description: 'Bantu kami meningkatkan kecepatan penanganan kendala teknologi informasi di lingkungan Polinema.',
      isActive: true,
      layoutMode: 'single',
      scaleStyle: 'number',
      includeSuggestion: true,
      questions: DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q }))
    },
    {
      id: 'srv-perpus-bebas',
      unitId: 'unit-perpustakaan',
      title: 'SKM Layanan Peminjaman & Bebas Pustaka',
      serviceName: 'Sirkulasi Buku, Repositori & Surat Bebas Pustaka',
      description: 'Evaluasi kenyamanan ruang baca, kecepatan layanan petugas, dan kemudahan prosedur perpustakaan.',
      isActive: true,
      layoutMode: 'single',
      scaleStyle: 'emoji',
      includeSuggestion: true,
      questions: DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q }))
    },
    {
      id: 'srv-keu-ukt',
      unitId: 'unit-keuangan',
      title: 'SKM Layanan Administrasi UKT & Keringanan',
      serviceName: 'Konsultasi Pembayaran & Penyesuaian UKT',
      description: 'Pengukuran kepuasan masyarakat terhadap transparansi biaya, waktu layanan, dan keramahan petugas.',
      isActive: true,
      layoutMode: 'stepper',
      scaleStyle: 'number',
      includeSuggestion: true,
      questions: DEFAULT_UNSUR_TEMPLATE.map((q) => ({ ...q }))
    }
  ],
  tokens: [
    {
      id: 'pln-tok-8841a',
      surveyId: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      label: 'Surveyor Lapangan - Loket 1 (Dinda)',
      status: 'active',
      usedAt: null,
      createdAt: '2026-12-16T08:30:00'
    },
    {
      id: 'pln-tok-5520b',
      surveyId: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      label: 'Undangan Alumni Wisuda #04',
      status: 'used',
      usedAt: '2026-12-17T14:22:00',
      createdAt: '2026-12-15T10:00:00'
    },
    {
      id: 'pln-tok-9932c',
      surveyId: 'srv-tik-helpdesk',
      unitId: 'unit-upt-tik',
      label: 'Surveyor Lab Jaringan - Gedung Sipil',
      status: 'active',
      usedAt: null,
      createdAt: '2026-12-18T09:15:00'
    }
  ],
  responses: [
    {
      id: 'rsp-001',
      surveyId: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      sourceType: 'private',
      tokenId: 'pln-tok-5520b',
      tokenLabel: 'Undangan Alumni Wisuda #04',
      submittedAt: '2026-12-17T14:22:00',
      periodQuarter: '2026-Q4',
      respondent: {
        serviceDate: '2026-12-17',
        category: 'Alumni',
        education: 'D4/S1',
        age: 23,
        occupation: 'Swasta',
        isDisability: false,
        initial: 'A.R.'
      },
      answers: { U1: 4, U2: 4, U3: 3, U4: 4, U5: 4, U6: 4, U7: 4, U8: 4, U9: 3 },
      suggestion: 'Pelayanan legalisir sudah sangat cepat dan ramah, mohon tambah loket saat musim wisuda.'
    },
    {
      id: 'rsp-002',
      surveyId: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-12-14T10:05:00',
      periodQuarter: '2026-Q4',
      respondent: {
        serviceDate: '2026-12-14',
        category: 'Mahasiswa',
        education: 'SMA/Sederajat',
        age: 20,
        occupation: 'Pelajar/Mahasiswa',
        isDisability: false,
        initial: 'R.K.'
      },
      answers: { U1: 4, U2: 3, U3: 3, U4: 4, U5: 4, U6: 3, U7: 4, U8: 3, U9: 3 },
      suggestion: 'Notifikasi status surat via WhatsApp atau email akan sangat membantu.'
    },
    {
      id: 'rsp-003',
      surveyId: 'srv-tik-helpdesk',
      unitId: 'unit-upt-tik',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-12-12T11:40:00',
      periodQuarter: '2026-Q4',
      respondent: {
        serviceDate: '2026-12-12',
        category: 'Dosen',
        education: 'S2',
        age: 34,
        occupation: 'ASN (PNS/PPPK)',
        isDisability: false,
        initial: 'D.S.'
      },
      answers: { U1: 4, U2: 4, U3: 4, U4: 4, U5: 4, U6: 4, U7: 4, U8: 4, U9: 4 },
      suggestion: 'Respon tim helpdesk reset akun sangat sigap.'
    },
    {
      id: 'rsp-004',
      surveyId: 'srv-perpus-bebas',
      unitId: 'unit-perpustakaan',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-11-22T15:10:00',
      periodQuarter: '2026-Q4',
      respondent: {
        serviceDate: '2026-11-22',
        category: 'Mahasiswa',
        education: 'D1/D2/D3',
        age: 21,
        occupation: 'Pelajar/Mahasiswa',
        isDisability: true,
        initial: 'N.F.'
      },
      answers: { U1: 4, U2: 3, U3: 4, U4: 4, U5: 3, U6: 4, U7: 4, U8: 4, U9: 4 },
      suggestion: 'Akses jalur landai dan ruang baca sudah sangat nyaman.'
    },
    {
      id: 'rsp-005',
      surveyId: 'srv-keu-ukt',
      unitId: 'unit-keuangan',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-09-18T09:50:00',
      periodQuarter: '2026-Q3',
      respondent: {
        serviceDate: '2026-09-18',
        category: 'Masyarakat Umum',
        education: 'D4/S1',
        age: 46,
        occupation: 'Wiraswasta',
        isDisability: false,
        initial: 'H.W.'
      },
      answers: { U1: 3, U2: 3, U3: 2, U4: 3, U5: 3, U6: 4, U7: 3, U8: 3, U9: 3 },
      suggestion: 'Mohon percepat verifikasi berkas keringanan UKT saat jadwal padat.'
    },
    {
      id: 'rsp-006',
      surveyId: 'srv-baa-ijazah',
      unitId: 'unit-baa',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-08-11T13:20:00',
      periodQuarter: '2026-Q3',
      respondent: {
        serviceDate: '2026-08-11',
        category: 'Tenaga Kependidikan',
        education: 'S2',
        age: 39,
        occupation: 'ASN (PNS/PPPK)',
        isDisability: false,
        initial: 'S.M.'
      },
      answers: { U1: 3, U2: 4, U3: 3, U4: 4, U5: 3, U6: 4, U7: 4, U8: 3, U9: 3 },
      suggestion: 'Alur sudah rapi dan terdokumentasi dengan baik.'
    },
    {
      id: 'rsp-007',
      surveyId: 'srv-tik-helpdesk',
      unitId: 'unit-upt-tik',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-06-05T10:15:00',
      periodQuarter: '2026-Q2',
      respondent: {
        serviceDate: '2026-06-05',
        category: 'Mitra / Industri',
        education: 'S2',
        age: 41,
        occupation: 'Swasta',
        isDisability: false,
        initial: 'B.P.'
      },
      answers: { U1: 4, U2: 3, U3: 3, U4: 4, U5: 4, U6: 4, U7: 4, U8: 3, U9: 3 },
      suggestion: 'Kerja sama teknis berjalan lancar.'
    },
    {
      id: 'rsp-008',
      surveyId: 'srv-perpus-bebas',
      unitId: 'unit-perpustakaan',
      sourceType: 'public',
      tokenId: null,
      tokenLabel: null,
      submittedAt: '2026-03-19T14:00:00',
      periodQuarter: '2026-Q1',
      respondent: {
        serviceDate: '2026-03-19',
        category: 'Mahasiswa',
        education: 'SMA/Sederajat',
        age: 19,
        occupation: 'Pelajar/Mahasiswa',
        isDisability: false,
        initial: 'T.A.'
      },
      answers: { U1: 3, U2: 3, U3: 3, U4: 4, U5: 3, U6: 3, U7: 4, U8: 3, U9: 3 },
      suggestion: 'Stopkontak di area baca lantai 2 bisa diperbanyak.'
    }
  ]
};

export function loadDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initialSeed));
      return structuredClone(initialSeed);
    }
    return JSON.parse(raw);
  } catch (err) {
    return structuredClone(initialSeed);
  }
}

export function saveDemoState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initialSeed));
  return structuredClone(initialSeed);
}

export function generateTokenId() {
  const rand = Math.random().toString(36).substring(2, 8);
  const ts = Date.now().toString(36).slice(-3);
  return `pln-${rand}${ts}`;
}
