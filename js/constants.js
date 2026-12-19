// js/constants.js — Konstanta Standar PermenPAN-RB No. 14/2017 & Opsi Demografi Polinema

export const DEFAULT_UNSUR_TEMPLATE = [
  {
    id: 'U1',
    code: 'U1',
    element: 'Persyaratan',
    text: 'Bagaimana pendapat Anda tentang kesesuaian persyaratan pelayanan dengan jenis pelayanannya?',
    labels: ['Tidak sesuai', 'Kurang sesuai', 'Sesuai', 'Sangat sesuai'],
    required: true
  },
  {
    id: 'U2',
    code: 'U2',
    element: 'Sistem, Mekanisme, dan Prosedur',
    text: 'Bagaimana pemahaman Anda tentang kemudahan prosedur pelayanan di unit ini?',
    labels: ['Tidak mudah', 'Kurang mudah', 'Mudah', 'Sangat mudah'],
    required: true
  },
  {
    id: 'U3',
    code: 'U3',
    element: 'Waktu Penyelesaian',
    text: 'Bagaimana pendapat Anda tentang kecepatan waktu dalam memberikan pelayanan?',
    labels: ['Tidak cepat', 'Kurang cepat', 'Cepat', 'Sangat cepat'],
    required: true
  },
  {
    id: 'U4',
    code: 'U4',
    element: 'Biaya / Tarif',
    text: 'Bagaimana pendapat Anda tentang kewajaran biaya/tarif dalam pelayanan?',
    labels: ['Sangat mahal', 'Cukup mahal', 'Murah', 'Gratis / Sangat wajar'],
    required: true
  },
  {
    id: 'U5',
    code: 'U5',
    element: 'Produk Spesifikasi Jenis Pelayanan',
    text: 'Bagaimana pendapat Anda tentang kesesuaian produk pelayanan antara yang tercantum dalam standar pelayanan dengan hasil yang diberikan?',
    labels: ['Tidak sesuai', 'Kurang sesuai', 'Sesuai', 'Sangat sesuai'],
    required: true
  },
  {
    id: 'U6',
    code: 'U6',
    element: 'Kompetensi Pelaksana',
    text: 'Bagaimana pendapat Anda tentang kompetensi/kemampuan petugas dalam pelayanan?',
    labels: ['Tidak kompeten', 'Kurang kompeten', 'Kompeten', 'Sangat kompeten'],
    required: true
  },
  {
    id: 'U7',
    code: 'U7',
    element: 'Perilaku Pelaksana',
    text: 'Bagaimana pendapat Anda tentang perilaku petugas dalam pelayanan terkait kesopanan dan keramahan?',
    labels: ['Tidak sopan & ramah', 'Kurang sopan & ramah', 'Sopan & ramah', 'Sangat sopan & ramah'],
    required: true
  },
  {
    id: 'U8',
    code: 'U8',
    element: 'Penanganan Pengaduan, Saran & Masukan',
    text: 'Bagaimana pendapat Anda tentang kualitas sarana dan prasarana pendukung pelayanan?',
    labels: ['Buruk', 'Cukup', 'Baik', 'Sangat baik'],
    required: true
  },
  {
    id: 'U9',
    code: 'U9',
    element: 'Sarana dan Prasarana',
    text: 'Bagaimana pendapat Anda tentang penanganan pengaduan, saran, dan masukan pengguna layanan?',
    labels: ['Tidak ada', 'Ada tetapi tidak berfungsi', 'Berfungsi kurang maksimal', 'Dikelola dengan baik'],
    required: true
  }
];

export const RESPONDENT_CATEGORIES = [
  'Mahasiswa',
  'Dosen',
  'Tenaga Kependidikan',
  'Alumni',
  'Mitra / Industri',
  'Masyarakat Umum'
];

export const EDUCATION_OPTIONS = [
  'Tidak Sekolah',
  'SD/Sederajat',
  'SMP/Sederajat',
  'SMA/Sederajat',
  'D1/D2/D3',
  'D4/S1',
  'S2',
  'S3'
];

export const OCCUPATION_OPTIONS = [
  'ASN (PNS/PPPK)',
  'TNI/POLRI',
  'Swasta',
  'Wiraswasta',
  'Pelajar/Mahasiswa',
  'Pekerja Lepas/Freelance',
  'Pensiunan',
  'Ibu Rumah Tangga',
  'Petani/Nelayan',
  'Tidak Bekerja',
  'Lain-lain'
];

export const EMOJI_OPTIONS = [
  { value: 1, icon: '😞', label: 'Tidak Baik' },
  { value: 2, icon: '😐', label: 'Kurang Baik' },
  { value: 3, icon: '🙂', label: 'Baik' },
  { value: 4, icon: '😄', label: 'Sangat Baik' }
];
