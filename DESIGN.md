
# DESIGN.md — StackPlus HRIS

> **Product:** StackPlus HRIS
> **Design Direction:** Refined Enterprise
> **Brand Expression:** Dominant Blue
> **Product Category:** B2B SaaS — Human Resources Information System
> **Design Reference:** `docs/ui.md` (UI System V3)
> **Product Reference:** StackPlus HRIS PRD v2.0

---

## 1. Design Vision

StackPlus HRIS dirancang sebagai platform HR SaaS modern untuk membantu perusahaan mengelola sumber daya manusia secara terstruktur, efisien, dan profesional.

Identitas visual produk mengusung karakter **Refined Enterprise**: elegan, matang, modern, profesional, dan mudah digunakan.

Produk harus memberikan kesan sebagai SaaS komersial yang kredibel, bukan sekadar dashboard admin generik.

Karakter utama:

- **Professional:** Terpercaya dan sesuai dengan kebutuhan operasional perusahaan.
- **Refined:** Bersih, terstruktur, dan memiliki perhatian terhadap detail.
- **Modern:** Menghadirkan pengalaman aplikasi SaaS yang relevan dengan kebutuhan masa kini.
- **Confident:** Memiliki identitas visual yang kuat dan konsisten.
- **Approachable:** Tidak rumit atau mengintimidasi pengguna.
- **Functional:** Mengutamakan kejelasan informasi dan efisiensi pekerjaan.

Prinsip utamanya adalah membuat kompleksitas pengelolaan HR terasa sederhana bagi pengguna.

## 2. Brand Expression

### Dominant Blue

Biru menjadi identitas visual utama StackPlus HRIS.

Penggunaannya harus terasa kuat dan konsisten pada keseluruhan pengalaman produk, bukan hanya terbatas pada tombol primary.

Ekspresi brand dapat diterapkan melalui navigasi, active state, elemen interaktif, komposisi halaman, dan elemen visual pendukung.

Namun, dominasi biru harus tetap seimbang dengan permukaan netral agar informasi mudah dibaca dan antarmuka tidak terasa terlalu ramai.

### Visual Character

Arah visual yang diharapkan:

- Clean dan sophisticated.
- Tegas tetapi tidak kaku.
- Modern tanpa mengikuti tren secara berlebihan.
- Memiliki hierarki visual yang jelas.
- Menggunakan ruang secara proporsional.
- Mengutamakan konsistensi daripada dekorasi.

Identitas StackPlus HRIS harus mudah dikenali tanpa harus mengandalkan ornamen visual berlebihan.

## 3. Product Experience

StackPlus HRIS memiliki tiga konteks pengalaman utama.

### Admin Workspace

Pengalaman untuk pengelolaan operasional perusahaan.

Karakter desain:

- Terstruktur dan informatif.
- Berorientasi pada data dan pekerjaan.
- Efisien untuk aktivitas administratif berulang.
- Memudahkan pengguna menemukan informasi dan tindakan.
- Profesional dan nyaman digunakan dalam durasi kerja panjang.

Admin Workspace harus terasa seperti lingkungan kerja SaaS yang matang, bukan sekadar kumpulan halaman dashboard.

### Employee Self-Service (ESS)

Pengalaman mandiri bagi karyawan untuk mengakses kebutuhan personal.

Karakter desain:

- Mobile-first.
- Sederhana dan intuitif.
- Berorientasi pada tindakan.
- Informasi personal mudah ditemukan.
- Meminimalkan langkah untuk aktivitas rutin.

ESS harus memiliki pengalaman yang lebih ringan dan personal dibandingkan Admin Workspace, tetapi tetap mempertahankan identitas StackPlus HRIS.

### Super Admin

Pengalaman internal untuk pengelolaan platform SaaS.

Karakter desain:

- Berorientasi pada monitoring dan pengelolaan platform.
- Informatif dan terstruktur.
- Memudahkan pemantauan kondisi tenant dan layanan.
- Memisahkan konteks administrasi platform dari operasional HR perusahaan.

Ketiga pengalaman tersebut harus memiliki identitas visual yang konsisten, tanpa harus menggunakan komposisi antarmuka yang identik.

## 4. Visual Direction

### Layout & Composition

Gunakan komposisi yang disesuaikan dengan tujuan setiap halaman.

Prioritaskan:

- Hierarki informasi yang kuat.
- Navigasi yang mudah dipahami.
- Pengelompokan konten berdasarkan konteks.
- Keseimbangan antara informasi, interaksi, dan ruang kosong.
- Penyajian data yang mudah dipindai.

Jangan memaksakan seluruh halaman menggunakan satu pola layout.

### Data Presentation

HRIS merupakan produk yang banyak berinteraksi dengan informasi administratif dan finansial.

Penyajian data harus mengutamakan keterbacaan, akurasi, dan kemudahan perbandingan.

Tabel, metrik, status, grafik, dan informasi detail harus memiliki komposisi yang sesuai dengan kebutuhan masing-masing modul.

### Iconography

Gunakan Lucide sebagai identitas ikon aplikasi.

Ikon harus konsisten, mudah dikenali, dan memiliki tujuan yang jelas. Hindari penggunaan ikon dekoratif atau pencampuran gaya ikon yang mengurangi kesatuan visual.

### Visual Consistency

Seluruh halaman harus terasa sebagai bagian dari satu produk.

Konsistensi identitas brand harus dipertahankan, sementara struktur dan komposisi dapat menyesuaikan karakter setiap halaman.

## 5. Experience Principles

Pengalaman StackPlus HRIS harus mengikuti prinsip berikut:

1. **Clarity over Decoration:** Kejelasan informasi lebih penting daripada ornamen.
2. **Function over Convention:** Pola desain dipilih berdasarkan kebutuhan pengguna, bukan sekadar mengikuti kebiasaan dashboard.
3. **Efficiency over Complexity:** Aktivitas rutin harus dapat diselesaikan dengan langkah yang efisien.
4. **Consistency without Uniformity:** Konsisten secara identitas, fleksibel dalam komposisi.
5. **Information before Decoration:** Informasi penting harus menjadi fokus utama.
6. **Feedback matters:** Pengguna harus memahami hasil dari setiap tindakan.
7. **Trust by Design:** Data personal, informasi finansial, dan aktivitas administratif harus disajikan dengan kesan aman dan profesional.

## 6. Design Boundaries

Hindari pendekatan desain yang membuat produk terlihat generik atau kehilangan karakter enterprise.

Beberapa hal yang harus dihindari:

- Template dashboard generik tanpa penyesuaian konteks HRIS.
- Penggunaan card secara berlebihan.
- Gradient, glow, dan glassmorphism tanpa tujuan.
- Dekorasi yang mengganggu keterbacaan data.
- Penggunaan warna biru secara berlebihan tanpa hierarki.
- Komposisi halaman yang monoton.
- Ikon yang tidak konsisten.
- Elemen visual yang tidak memiliki fungsi jelas.
- Pengalaman mobile yang hanya merupakan versi kecil dari desktop.

Seluruh keputusan desain harus tetap selaras dengan `docs/ui.md`.

`DESIGN.md` menentukan karakter dan arah visual StackPlus HRIS, sedangkan `ui.md` menentukan standar dan aturan implementasi antarmuka.

---

**Design Statement**

> StackPlus HRIS is a refined enterprise HR platform that transforms complex people operations into a clear, efficient, and approachable digital experience.
