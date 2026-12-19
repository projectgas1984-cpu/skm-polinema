// File: js/constants.js
// Konstanta Standar PermenPAN-RB No. 14/2017, Template Multi-Jenis Survei & Opsi Demografi Polinema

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
    text: 'Bagaimana pendapat Anda tentang penanganan pengaduan, saran, dan masukan pengguna layanan?',
    labels: ['Tidak ada', 'Ada tetapi tidak berfungsi', 'Berfungsi kurang maksimal', 'Dikelola dengan baik'],
    required: true
  },
  {
    id: 'U9',
    code: 'U9',
    element: 'Sarana dan Prasarana',
    text: 'Bagaimana pendapat Anda tentang kualitas sarana dan prasarana pendukung pelayanan?',
    labels: ['Buruk', 'Cukup', 'Baik', 'Sangat baik'],
    required: true
  }
];

export const SURVEY_TEMPLATES = {
  permenpan_9: {
    id: 'permenpan_9',
    name: 'SKM PermenPAN-RB No. 14/2017 (9 Unsur Standar)',
    description: 'Template resmi wajib pemerintah mencakup U1 hingga U9.',
    questions: DEFAULT_UNSUR_TEMPLATE
  },
  akademik_dosen: {
    id: 'akademik_dosen',
    name: 'Survei Kepuasan Akademik & Perkuliahan',
    description: 'Evaluasi kualitas pengajaran, materi kuliah, LMS, dan bimbingan.',
    questions: [
      { id: 'Q1', code: 'Q1', element: 'Kejelasan RPS & Materi', text: 'Seberapa jelas penyampaian Rencana Pembelajaran Semester (RPS) dan materi kuliah?', labels: ['Tidak jelas', 'Kurang jelas', 'Jelas', 'Sangat jelas'], required: true },
      { id: 'Q2', code: 'Q2', element: 'Penguasaan & Metode Ajar', text: 'Bagaimana penguasaan materi dan metode mengajar dosen/instruktur di kelas?', labels: ['Tidak baik', 'Kurang baik', 'Baik', 'Sangat baik'], required: true },
      { id: 'Q3', code: 'Q3', element: 'Kedisiplinan Waktu', text: 'Bagaimana ketepatan waktu pelaksanaan perkuliahan dan bimbingan?', labels: ['Tidak tepat', 'Kurang tepat', 'Tepat', 'Sangat tepat'], required: true },
      { id: 'Q4', code: 'Q4', element: 'Kemanfaatan LMS / Media', text: 'Seberapa membantu penggunaan LMS/media digital dalam mendukung pembelajaran?', labels: ['Tidak membantu', 'Kurang membantu', 'Membantu', 'Sangat membantu'], required: true },
      { id: 'Q5', code: 'Q5', element: 'Komunikasi & Bimbingan', text: 'Bagaimana kemudahan berdiskusi dan mendapatkan umpan balik dari dosen?', labels: ['Tidak mudah', 'Kurang mudah', 'Mudah', 'Sangat mudah'], required: true },
      { id: 'Q6', code: 'Q6', element: 'Objektivitas Penilaian', text: 'Bagaimana transparansi dan objektivitas penilaian tugas/ujian?', labels: ['Tidak transparan', 'Kurang transparan', 'Transparan', 'Sangat transparan'], required: true }
    ]
  },
  fasilitas_lab: {
    id: 'fasilitas_lab',
    name: 'Survei Fasilitas, Lab & Sarana Kampus',
    description: 'Evaluasi kesiapan alat praktikum, ruang kelas, WiFi, dan kebersihan.',
    questions: [
      { id: 'Q1', code: 'Q1', element: 'Kesiapan Alat & Bahan', text: 'Bagaimana kelengkapan dan kesiapan peralatan praktikum/laboratorium?', labels: ['Tidak lengkap', 'Kurang lengkap', 'Lengkap', 'Sangat lengkap'], required: true },
      { id: 'Q2', code: 'Q2', element: 'Kebersihan & Kenyamanan', text: 'Bagaimana kebersihan, pencahayaan, dan kenyamanan ruangan?', labels: ['Tidak nyaman', 'Kurang nyaman', 'Nyaman', 'Sangat nyaman'], required: true },
      { id: 'Q3', code: 'Q3', element: 'Koneksi Jaringan / WiFi', text: 'Bagaimana stabilitas akses internet/WiFi di area layanan ini?', labels: ['Buruk', 'Kurang baik', 'Baik', 'Sangat baik'], required: true },
      { id: 'Q4', code: 'Q4', element: 'Keselamatan Kerja (K3)', text: 'Bagaimana penerapan standar keselamatan dan kesehatan kerja (K3)?', labels: ['Tidak baik', 'Kurang baik', 'Baik', 'Sangat baik'], required: true },
      { id: 'Q5', code: 'Q5', element: 'Respons Teknisi / Pengelola', text: 'Bagaimana kecepatan tanggapan teknisi saat terjadi kendala alat?', labels: ['Tidak cepat', 'Kurang cepat', 'Cepat', 'Sangat cepat'], required: true }
    ]
  },
  layanan_singkat: {
    id: 'layanan_singkat',
    name: 'Survei Singkat / Event (CSAT 3 Pertanyaan)',
    description: 'Kuesioner cepat untuk seminar, loket harian, atau acara kampus.',
    questions: [
      { id: 'Q1', code: 'Q1', element: 'Kepuasan Keseluruhan', text: 'Secara keseluruhan, seberapa puas Anda dengan layanan/kegiatan ini?', labels: ['Tidak puas', 'Kurang puas', 'Puas', 'Sangat puas'], required: true },
      { id: 'Q2', code: 'Q2', element: 'Kemudahan & Kecepatan', text: 'Seberapa mudah dan cepat alur pelayanan/kegiatan yang Anda ikuti?', labels: ['Tidak mudah', 'Kurang mudah', 'Mudah', 'Sangat mudah'], required: true },
      { id: 'Q3', code: 'Q3', element: 'Keramahan Petugas', text: 'Bagaimana keramahan dan kesigapan petugas/panitia dalam membantu Anda?', labels: ['Tidak ramah', 'Kurang ramah', 'Ramah', 'Sangat ramah'], required: true }
    ]
  },
  custom_blank: {
    id: 'custom_blank',
    name: 'Survei Kustom (Mulai dari Kosong)',
    description: 'Susun seluruh pertanyaan sendiri dari awal melalui menu Kelola Soal.',
    questions: []
  }
};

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
