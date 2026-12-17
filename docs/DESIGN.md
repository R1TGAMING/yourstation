# DESIGN.md — AI Skill Marketplace (MVP Landing Page — Pixel Craft Theme)

| Metadata Dokumen | Detail |
| :--- | :--- |
| **Referensi PRD** | Website AI Skill Marketplace v1.0 (MVP) |
| **Referensi Visual** | Modern Clean Layout + Retro Pixel-Art Accents (Kizupi-inspired) |
| **Cakupan Halaman** | Single Page: Landing & Catalog Page (`/`) + Pixel Detail Modal |
| **Palet Utama** | `#FFFAD3`, `#FFDBB0`, `#FFCCB8`, `#FFB1B1` |
| **Target Viewport** | Desktop (`1440px`), Tablet (`768px`), Mobile (`375px`) |

---

## 1. Filosofi Desain & Arah Visual

Mengadaptasi gaya dari referensi visual (**Modern Clean UI + Playful Pixel Art**), antarmuka ini menggabungkan keterbacaan katalog modern dengan elemen *pixel-art* yang taktil, hangat, dan ramah:

* **Clean Typography + Pixel Accents:** Seperti referensi, judul utama dan isi katalog menggunakan font *sans-serif* modern yang sangat mudah dipindai (memenuhi target **Time-to-Find Skill < 30 detik**), sementara ikon, maskot bot AI, pembatas bagian (*zigzag/dithered pixel dividers*), dan bayangan tombol (*hard pixel drop-shadow*) menggunakan gaya **16-bit Pixel Art**.
* **Highlighted Keyword Block:** Mengadopsi gaya judul utama pada referensi (*"The math tutor that asks \[why\]"*), kata kunci penting pada judul Hero diberi sorotan blok warna aksen (`#FFB1B1`) dengan sudut tegas.
* **Warm Pastel Retro Palette:** Menggunakan kombinasi `#FFFAD3`, `#FFDBB0`, `#FFCCB8`, dan `#FFB1B1` dengan garis tepi (*outline*) gelap tegas (`#231F20`) layaknya *sprite* game klasik.

---

## 2. Sistem Tipografi (Fonts)

Kombinasi font menjaga keseimbangan antara estetika *retro-pixel* dan kenyamanan membaca puluhan deskripsi *skill* sekaligus:

### Keluarga Font (Google Fonts)

1. **Primary Display & UI Font:** `Plus Jakarta Sans` (atau `Inter`). Digunakan untuk H1, judul kartu, dan deskripsi agar tetap tajam dan cepat dibaca (*high scannability*).
2. **Pixel Accent Font:** `Silkscreen` atau `Press Start 2P` (ukuran kecil). Digunakan khusus untuk label *badge* (`MVP`, `NEW`), indikator *keyboard shortcut* (`[/]`), dan teks tombol aksen.
3. **Code / Prompt Font:** `JetBrains Mono`. Digunakan untuk *tag* teknis (`#python`, `#seo`) dan isi *prompt* di dalam *modal* detail.

### Skala Tipografi (Type Scale)

| Elemen | Font Family | Ukuran (Desktop / Mobile) | Weight | Styling Khusus |
| :--- | :--- | :--- | :--- | :--- |
| **Hero Title (H1)** | Plus Jakarta Sans | `44px` / `30px` | `800 (ExtraBold)` | `letter-spacing: -0.03em`, kata kunci disorot blok `#FFB1B1` |
| **Hero Subtitle** | Plus Jakarta Sans | `16px` / `14px` | `400 (Regular)` | `line-height: 1.5`, warna `#4A423D` |
| **Pixel Badge / Tag** | Silkscreen | `11px` / `10px` | `400 (Regular)` | `text-transform: uppercase`, `letter-spacing: 0.05em` |
| **Skill Card Title (H3)** | Plus Jakarta Sans | `16px` / `16px` | `700 (Bold)` | `line-height: 1.35`, warna `#231F20` |
| **Body / Card Desc** | Plus Jakarta Sans | `14px` / `14px` | `400 (Regular)` | `line-height: 1.5`, warna `#574E46` |
| **Technical Hashtags** | JetBrains Mono | `12px` / `11px` | `500 (Medium)` | Prefix `#`, warna `#231F20` |

---

## 3. Palet Warna (Color System)

Seluruh warna diturunkan dari 4 warna utama yang Anda tentukan, dipadukan dengan *pixel outline* gelap (`#231F20`) untuk menciptakan kontras khas *pixel art*.

### Warna Inti Palet

1. **Warm Cream (`#FFFAD3`):** Latar belakang utama kanvas halaman katalog (*Page Background*).
2. **Soft Apricot (`#FFDBB0`):** Latar belakang area Hero bagian bawah / perbukitan piksel, latar ikon kartu, dan *hover state*.
3. **Warm Peach (`#FFCCB8`):** Latar langit Hero bagian atas, *chip* saran kata kunci, dan permukaan sekunder.
4. **Coral Blush (`#FFB1B1`):** Warna aksen utama (*Primary Accent*) untuk sorotan kata pada H1, tombol CTA utama, dan filter kategori aktif.

### Token Warna UI & Pixel Borders

* **Canvas Background (`--bg-canvas`):** `#FFFAD3`
* **Card Surface (`--bg-surface`):** `#FFFDF2` *(Putih gading bersih agar kartu kontras dengan latar `#FFFAD3`)*
* **Hero Sky Gradient (`--bg-hero`):** Gradasi halus dari `#FFCCB8` (atas) ke `#FFDBB0` (tengah) hingga `#FFFAD3` (bawah).
* **Pixel Ink / Outline (`--border-ink`):** `#231F20` *(Garis batas `2px solid #231F20` pada elemen interaktif & kartu untuk kesan retro yang crisp)*
* **Soft Divider (`--border-subtle`):** `#FFCCB8`
* **Hard Pixel Shadow (`--shadow-pixel`):** `3px 3px 0px #231F20` (atau `3px 3px 0px #FFCCB8` untuk kartu pasif).

### Warna Teks

* **Teks Utama (`--text-primary`):** `#231F20` *(Pixel Ink Charcoal)*
* **Teks Sekunder (`--text-secondary`):** `#574E46` *(Warm Dark Taupe)*
* **Teks Muted (`--text-muted`):** `#8C7E72` *(Placeholder & metadata kreator)*

---

## 4. Tata Letak Halaman (Single Page Layout)

Mengikuti alur vertikal referensi gambar (Header -> Ilustrasi Hero + CTA -> *Pixel Transition Border* -> Konten Katalog -> *Pixel Footer Mascots*), namun diringkas khusus untuk satu halaman katalog MVP:

```text
+-------------------------------------------------------------------------+
| 1. STICKY PIXEL NAVBAR (Height: 64px, Bg: #FFFAD3, Border-b: 2px #231F20)|
|    [Pixel Bot Logo] SkillHub AI         [Mini Search] [Explore Skills]  |
+-------------------------------------------------------------------------+
| 2. PIXEL LANDSCAPE HERO & SEARCH (Bg: #FFCCB8 -> #FFDBB0)               |
|         [Pixel Cloud]                                  [Pixel Sun]      |
|                                                                         |
|              Temukan AI Skill yang siap [pakai.]                        |
|        Direktori kurasi prompt & workflow untuk agen AI Anda            |
|                                                                         |
|    +---------------------------------------------------------------+    |
|    | [Pixel Magnifier] Cari skill (cth: "SEO", "Python")...    [/] |    |
|    +---------------------------------------------------------------+    |
|    Populer: [Code Review] [SEO Audit] [SQL Helper] [Copywriting]        |
|                                                                         |
|      [Pixel Tree]   [Pixel Robot] "Halo!"   [Pixel Owl AI]  [Tree]      |
| ~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~ |
| (Pixel Zigzag / Stepped Grass Border transisi ke #FFFAD3)               |
+-------------------------------------------------------------------------+
| 3. FILTER & SORT BAR (Bg: #FFFAD3)                                      |
|    Kategori: [Semua*] [Development] [Writing] [Marketing] [Data]        |
|    Menampilkan 24 skill                           Urutkan: [Terbaru v]  |
+-------------------------------------------------------------------------+
| 4. SKILL CATALOG GRID (3 Kolom Desktop | 2 Tablet | 1 Mobile)           |
|    +---------------------+ +---------------------+ +------------------+ |
|    | [8-bit Icon] [Model]| | [8-bit Icon] [Model]| | [8-bit Icon][Mod]| |
|    | Judul Skill         | | Judul Skill         | | Judul Skill      | |
|    | Deskripsi maks 2    | | Deskripsi maks 2    | | Deskripsi maks 2 | |
|    | baris elipsis...    | | baris elipsis...    | | baris elipsis... | |
|    | #tag1 #tag2 #tag3   | | #tag1 #tag2         | | #tag1 #tag2      | |
|    | ------------------- | | ------------------- | | ---------------- | |
|    | @kreator    [Buka >]| | @kreator    [Buka >]| | @kreator [Buka >]| |
|    +---------------------+ +---------------------+ +------------------+ |
+-------------------------------------------------------------------------+
| 5. LOAD MORE SECTION                                                    |
|                   [ Muat Lebih Banyak Skill (12/48) ]                   |
+-------------------------------------------------------------------------+
| 6. PIXEL FOOTER (Bg: #231F20, Teks: #FFFAD3)                            |
|    ~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~^~  |
|    [Pixel Logo] SkillHub AI — Direktori AI Skill MVP                    |
|    [Bot 1]   [Bot 2]   [Bot 3]   [Bot 4]   [Bot 5]   [Bot 6]  (Peek-up) |
+-------------------------------------------------------------------------+
```

### Detail Setiap Bagian (Section Details)

1. **Top Navigation Bar:**
   * Latar `#FFFAD3` dengan garis bawah tegas `2px solid #231F20`.
   * Kiri: Ikon maskot *pixel* (`28x28px`) + teks **SkillHub AI** + lencana piksel `MVP` berlatar `#FFB1B1`.
   * Kanan: *Mini Search Bar* (muncul otomatis saat pengguna menggulir melewati Hero) dan tombol aksen berlatar `#FFB1B1` dengan *pixel shadow* `2px 2px 0px #231F20`.
2. **Pixel Landscape Hero & Primary Search:**
   * **Atmosfer:** Langit gradasi hangat `#FFCCB8` ke `#FFDBB0`, dihiasi awan piksel putih (`#FFFDF2`) dan matahari piksel kuning hangat di sudut kanan atas.
   * **Headline:** *"Temukan AI Skill yang siap **\[pakai.\]**"* — kata `pakai.` dibungkus kotak berlatar `#FFB1B1`, border `2px solid #231F20`, dan bayangan `3px 3px 0px #231F20`.
   * **Tactile Pixel Search Bar:** Lebar maks `660px`, tinggi `54px`, latar `#FFFDF2`, `border: 2px solid #231F20`, `border-radius: 6px` (sudut sedikit membulat namun tetap tegas), dan `box-shadow: 4px 4px 0px #231F20`. Dilengkapi tombol **Clear (X)** saat ada teks dan *badge* pintasan `/` berlatar `#FFDBB0`.
   * **Dekorasi Karakter Piksel:** Di bagian bawah Hero (tepat di atas bilah filter), terdapat pemandangan bukit piksel `#FFDBB0` dengan 2 maskot kecil bergaya *pixel-art* (Robot & Burung Hantu AI) lengkap dengan *speech bubble* piksel mini (`"Cari prompt?"`, `"Siap pakai!"`).
   * **Pixel Stepped Divider:** Pembatas pola gerigi/piksel (`SVG repeating pattern` warna `#FFDBB0` dan `#231F20`) yang memisahkan area Hero dengan area Katalog `#FFFAD3`.
3. **Filter & Sort Bar:**
   * **Category Pills:** Gaya tombol retro dengan `border: 2px solid #231F20` dan `border-radius: 6px`.
     * *Inactive:* Latar `#FFFDF2`, bayangan `2px 2px 0px #FFCCB8`.
     * *Active:* Latar `#FFB1B1`, teks `Bold`, bayangan `2px 2px 0px #231F20`.
   * **Result Counter & Sort Dropdown:** Menampilkan jumlah hasil di kiri dan *dropdown* pengurutan (*Terbaru*, *Paling Banyak Dilihat*, *Alfabetis A-Z*) dengan gaya border piksel yang senada di kanan.
4. **Skill Catalog Grid:**
   * **Desktop (`>= 1024px`):** 3 kolom (`gap: 20px`).
   * **Tablet (`768px - 1023px`):** 2 kolom (`gap: 16px`).
   * **Mobile (`< 768px`):** 1 kolom (`gap: 16px`).
5. **Pixel Dark Footer (Mengadaptasi Referensi Bagian Bawah):**
   * Diawali pembatas gerigi piksel, dilanjutkan latar gelap `#231F20` dengan teks `#FFFAD3`.
   * Di tepi paling bawah layar, deretan karakter maskot AI piksel warna-warni (`#FFB1B1`, `#FFDBB0`, `#FFCCB8`, `#FFFAD3`) mengintip setengah badan (*peeking pixel avatars*) persis seperti bagian paling bawah pada gambar referensi.

---

## 5. Spesifikasi Komponen Utama

### A. Pixel Skill Card

* **Container:** `background: #FFFDF2`, `border: 2px solid #231F20`, `border-radius: 8px`, `padding: 20px`, `box-shadow: 4px 4px 0px #FFCCB8`.
* **Hover Interaction:** `transform: translate(-2px, -2px)`, `box-shadow: 6px 6px 0px #FFB1B1`, `border-color: #231F20`, transisi `120ms steps(2)` atau `ease-out`.
* **Elemen Kartu:**
  1. **Top Row:** Kotak ikon kategori *8-bit* (`32x32px`, latar `#FFDBB0`, border `1.5px solid #231F20`) di kiri + *Badge* Model AI (`Claude`, `ChatGPT`, `Gemini`, `Universal`) dengan font `Silkscreen` di kanan.
  2. **Judul & Deskripsi:** Judul *bold* (`16px`, maks 1 baris) dan deskripsi singkat (`14px`, maks 2 baris dengan elipsis).
  3. **Tags Row:** Maksimal 3 *tag* (`#tag1`, `#tag2`) berlatar `#FFFAD3`, border `1px solid #FFCCB8`, font `JetBrains Mono`.
  4. **Footer Row:** Garis putus-putus piksel (`border-top: 2px dashed #FFCCB8`), nama kreator di kiri (`@kreator`), dan tombol mini berlatar `#FFDBB0` (berubah menjadi `#FFB1B1` saat *hover*) berlabel `Buka ->` di kanan.

### B. Pixel Skill Detail Modal

Saat kartu diklik, muncul *modal* di tengah layar (`max-width: 640px`, `background: #FFFDF2`, `border: 3px solid #231F20`, `box-shadow: 8px 8px 0px #231F20`, `border-radius: 8px`):

* **Header Modal:** Latar `#FFDBB0`, garis bawah `2px solid #231F20`, menampilkan ikon *8-bit* skill, judul lengkap, serta tombol tutup `[X]` berlatar `#FFB1B1` dengan border `2px solid #231F20`.
* **Prompt / Configuration Box:** Kotak kode berlatar `#231F20` dengan teks `#FFFAD3` (`JetBrains Mono`), disertai tombol **SALIN PROMPT** bergaya tombol game retro (`background: #FFB1B1`, `color: #231F20`, font `Silkscreen`, `border: 2px solid #231F20`, `box-shadow: 3px 3px 0px #FFFAD3`).
* **Feedback Tersalin:** Saat diklik, tombol berubah menjadi **`✓ TERSALIN!`** dengan latar `#86EFAC` (Pastel Pixel Green) dan teks `#14532D`.

---

## 6. Spesifikasi Asset Visual & Pixel Art

Semua *asset* piksel menggunakan atribut CSS `image-rendering: pixelated;` atau SVG berbasis *grid* koordinat kelipatan `2px` / `4px` agar tetap tajam di layar Retina maupun standar:

| Jenis Asset | Ukuran & Gaya | Palet Warna Asset | Lokasi Penggunaan |
| :--- | :--- | :--- | :--- |
| **Brand Mascot Logo** | `32x32px` SVG Pixel Grid | `#FFB1B1`, `#FFDBB0`, `#231F20` | Navbar kiri & Footer |
| **Hero Landscape & Bots** | SVG Pixel Art (`height: 110px`) | `#FFCCB8`, `#FFDBB0`, `#FFB1B1`, `#FFFDF2`, `#231F20` | Awan, matahari, bukit, dan 2 maskot AI di area Hero |
| **Pixel Zigzag Dividers** | `100% x 12px` Repeating SVG | `#FFDBB0`, `#FFFAD3`, `#231F20` | Pembatas antara Hero -> Katalog dan Katalog -> Footer |
| **Category 8-Bit Icons** | `24x24px` Pixel SVG (6 kategori) | `#FFB1B1`, `#FFDBB0`, `#231F20` | Ikon di sudut kiri atas setiap *Skill Card* (Coding, Writing, Marketing, Data, Productivity, Design) |
| **Empty State Pixel Art** | `96x96px` Pixel SVG | `#FFCCB8`, `#FFB1B1`, `#231F20` | Maskot bot bingung dengan kaca pembesar saat hasil pencarian `0` |
| **Footer Peeking Avatars** | `48x36px` (6 karakter bot AI) | `#FFB1B1`, `#FFDBB0`, `#FFCCB8`, `#FFFAD3` | Mengintip di tepi paling bawah *footer* gelap |

---

## 7. Checklist Teknis & Aksesibilitas

* **Crisp Pixel Rendering:** Terapkan `image-rendering: pixelated;` pada seluruh elemen gambar/kanvas piksel dan gunakan kelipatan `2px` untuk *border* dan *box-shadow* agar konsisten dengan gaya *8-bit / 16-bit*.
* **Button Press Feedback:** Saat tombol piksel diklik (`:active`), terapkan `transform: translate(2px, 2px)` dan kurangi `box-shadow` menjadi `1px 1px 0px #231F20` untuk memberikan sensasi menekan tombol fisik.
* **Kontras & Keterbacaan:** Teks utama `#231F20` di atas `#FFFAD3`, `#FFDBB0`, `#FFCCB8`, dan `#FFB1B1` menjaga rasio kontras tinggi (> `8.5:1`), sementara deskripsi panjang tetap memakai `Plus Jakarta Sans` agar mata tidak lelah saat memindai daftar *skill*.