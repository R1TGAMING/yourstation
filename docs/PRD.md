# Product Requirements Document (PRD): YourStation

| Atribut | Detail |
| :--- | :--- |
| **Nama Proyek** | **YourStation** |
| **Lisensi & Akses** | Open-Source · Publik Terbuka (Tanpa Login) |
| **Arsitektur** | Monorepo (`/` Next.js Frontend + `/api` Golang Backend & CLI) |
| **Database** | SQLite Pure-Go (`modernc.org/sqlite`) + FTS5 Full-Text Search |
| **Status Dokumen** | Finalized — Milestone 1 |
| **Tahap Berikutnya** | MVP Code Implementation |

---

## 1. Ringkasan Eksekutif

**YourStation** adalah platform direktori dan agregator tautan streaming *open-source* yang menyatukan katalog **Film**, **Series**, dan **Anime** dalam satu antarmuka web minimalis yang cepat. Platform ini dirancang terbuka untuk publik tanpa kewajiban login atau registrasi—pengunjung dapat langsung mencari judul lintas kategori melalui *Global Search*, membaca sinopsis lengkap, dan berpindah ke platform streaming tujuan melalui tautan langsung (*direct external link*).

Secara teknis, YourStation dibangun sebagai **monorepo** yang memadukan frontend **Next.js (App Router + TypeScript + Tailwind CSS)** di root direktori (`/`) dengan backend serta worker CLI **Golang** (`/api`) yang menggunakan **SQLite pure-Go (`modernc.org/sqlite`) + FTS5**. Pengelolaan data menggabungkan pendekatan deklaratif (`data/catalog.yaml` / `data/catalog.json`), pengambilan metadata otomatis dari API publik (TMDB & Jikan/AniList), serta arsitektur *plugin* `ScraperAdapter` modular yang siap dihubungkan ke sumber web scraper di masa mendatang.

---

## 2. Latar Belakang Masalah & Tujuan

### 2.1 Pernyataan Masalah

1. **Fragmentasi Platform**: Penonton sering kesulitan mengetahui di platform mana sebuah Film, Series, atau Anime tersedia secara resmi karena hak tayang tersebar di banyak layanan (Netflix, Crunchyroll, Bstation, Vidio, Prime Video, YouTube, dan lainnya).
2. **Hambatan Akses & Clutter**: Banyak situs direktori hiburan dipenuhi iklan pop-up, tautan perantara yang membingungkan, atau mewajibkan pembuatan akun hanya untuk melihat informasi dasar dan tautan tontonan.
3. **Kurangnya Solusi Self-Hosted yang Ringan**: Pengembang atau komunitas yang ingin menjalankan katalog kurasi tontonan sendiri sering terbebani setup infrastruktur yang berat seperti database terpisah, mesin pencari eksternal, atau kompilasi C/CGO.

### 2.2 Sasaran & Objektif Produk

* **Zero-Friction Discovery**: Pengunjung dapat menemukan judul dan mengklik tautan streaming tujuan dalam **maksimal 2 klik** dari halaman utama tanpa perlu login.
* **Unified yet Separated Browsing**: Menyediakan eksplorasi khusus per kategori (`Film`, `Series`, `Anime`) sekaligus pencarian global lintas kategori dengan respons pencarian di bawah **100 ms**.
* **Contributor-Friendly Open Source**: Siapa pun dapat melakukan `git clone` dan menjalankan aplikasi secara lokal lengkap dengan data awal (*pre-seeded*) tanpa perlu mendaftarkan API key atau menginstal Docker maupun GCC.
* **Extensible Scraper Pipeline**: Menyediakan antarmuka `ScraperAdapter` standar di Golang sehingga sumber scraper baru dapat ditambahkan sebagai modul terpisah tanpa mengubah skema database maupun kode frontend.

---

## 3. Target Pengguna (Personas)

| Persona | Kebutuhan Utama | Perilaku Penggunaan |
| :--- | :--- | :--- |
| **Penonton Kasual / Pencari Tontonan** *(End User)* | Mengecek sinopsis singkat dan langsung mengetahui platform resmi yang menayangkan judul tertentu beserta status akses (*Gratis* / *Langganan*) dan subtitle (*Sub Indo* / *Raw*). | Langsung mengetik judul di kolom pencarian atau menjelajahi kategori spesifik secara instan tanpa membuat akun. |
| **Kurator & Kontributor Open-Source** *(Maintainer & Contributor)* | Menambah judul baru, memperbarui tautan streaming lewat file deklaratif (`data/catalog.yaml`) atau GitHub Pull Request, serta menulis *adapter* scraper baru. | Mengutamakan kesederhanaan setup lokal (`make dev`, `make sync`) dan kontrak skema data yang tegas. |

---

## 4. User Flow & Alur Sistem

### 4.1 End-User Discovery & Streaming Flow

Alur pengunjung publik dari pertama kali membuka situs hingga diarahkan ke platform streaming tujuan tanpa hambatan login:

```text
[Landing Page (/)]
  ├──► Ketik di Global Search Bar ──► [Live Dropdown / Halaman /search?q=...]
  │                                            │
  │                                            ▼
  │                                 [Filter Chip: Semua | Film | Series | Anime]
  │                                            │
  └──► Klik Tab / Rak Kategori ────► [Halaman Kategori (/film, /series, /anime)]
                                               │
                                               ▼
                                      [Pilih Kartu Judul]
                                               │
                                               ▼
                                  [Halaman Detail (/title/[slug])]
                                  • Poster, Sinopsis, Genre, Rating
                                  • Daftar Tombol Platform Streaming
                                               │
                                               ▼
                               [Klik Tombol Platform (target="_blank")]
                                               │
                                               ▼
                           [Website Streaming Tujuan (Tab Baru)]
```

### 4.2 Declarative Catalog & CLI Sync Flow (`make sync`)

Alur bagi maintainer maupun kontributor *open-source* untuk menambah judul dan tautan streaming baru melalui file konfigurasi:

```text
[Edit data/catalog.yaml] ──(opsional via GitHub PR)──► [Jalankan: make sync]
                                                               │
                                                               ▼
                                                   [Golang CLI Parser & Validator]
                                                               │
                                   ┌───────────────────────────┴───────────────────────────┐
                                   ▼                                                       ▼
                         [Kategori: Anime]                                   [Kategori: Film / Series]
                                   │                                                       │
                                   ▼                                                       ▼
                     [Fetch Jikan / AniList API]                            [Cek TMDB_API_KEY di .env]
                        (Tanpa API Key)                                       ├── Ada ──► Fetch TMDB API
                                   │                                          └── Kosong ──► Pakai data lokal
                                   └───────────────────────────┬───────────────────────────┘
                                                               │
                                                               ▼
                                            [Upsert ke SQLite (yourstation.db)]
                                            • Tabel `titles` & `streaming_links`
                                            • Rebuild/Update indeks `titles_fts` (FTS5)
```

### 4.3 Modular Scraper Pipeline Flow (`ScraperAdapter`)

Alur ekspansi otomatis ketika target situs scraping telah ditentukan oleh maintainer:

```text
[Website Target] ──► [ScraperAdapter.Fetch()] ──► [Output Standar: []ScrapedItem]
                                                               │
                                                               ▼
                         [Enrichment & Deduplikasi Metadata (Jikan / TMDB)]
                                                               │
                                                               ▼
                         [Upsert ke SQLite + FTS5] ──► [Tampil di Next.js Frontend]
```

---

## 5. Kebutuhan Fungsional & Kriteria Penerimaan

### 5.1 FR-1: Landing Page & Navigasi Kategori Terpisah

* **User Story**: Sebagai pengunjung, saya ingin langsung melihat sorotan utama, kolom pencarian global, dan etalase kategori **Film**, **Series**, dan **Anime** secara terpisah saat membuka website agar dapat memilih cara eksplorasi tercepat.
* **Acceptance Criteria**:
  * Halaman utama (`/`) dapat diakses langsung oleh publik tanpa autentikasi.
  * Menampilkan *Sticky Top Navigation Bar* berisi menu `Beranda`, `Film`, `Series`, `Anime`, serta *Global Search Bar*.
  * Menampilkan *Hero Spotlight Banner*, rak peringkat `Populer Minggu Ini`, 3 rak katalog terpisah (**Film**, **Series**, **Anime**) dengan tombol *Lihat Semua* menuju `/film`, `/series`, dan `/anime`, serta grid koleksi lengkap di bagian bawah.
  * Setiap halaman kategori mendukung paginasi serta filter dasar (genre dan tahun rilis).

### 5.2 FR-2: Global Search Lintas Kategori

* **User Story**: Sebagai pengunjung, saya ingin mencari judul apa pun dari satu kolom pencarian dan langsung mengidentifikasi apakah hasil tersebut termasuk Film, Series, atau Anime.
* **Acceptance Criteria**:
  * Pencarian didukung oleh **SQLite FTS5** yang mengindeks judul utama, judul alternatif, sinopsis, dan genre dengan peringkat relevansi `bm25`.
  * Setiap kartu hasil pencarian menampilkan **badge kategori** (`FILM`, `SERIES`, `ANIME`) yang kontras serta dilengkapi *filter chip* cepat (`Semua`, `Film`, `Series`, `Anime`) tanpa memuat ulang halaman.
  * Mendukung pencarian langsung (*debounced live-search* dropdown) serta halaman hasil penuh pada rute `/search?q=...`.

### 5.3 FR-3: Halaman Detail & Deskripsi Tayangan

* **User Story**: Sebagai pengunjung, saya ingin membaca deskripsi lengkap dan informasi dasar sebuah tayangan sebelum memutuskan untuk menontonnya.
* **Acceptance Criteria**:
  * Setiap judul memiliki rute ramah SEO (`/title/[slug]`).
  * Menampilkan poster resolusi tinggi (`2:3`), latar ambient (*backdrop*), judul utama, judul asli/alternatif, badge kategori, tahun rilis, daftar genre, skor metadata, serta jumlah episode (khusus Series dan Anime).
  * Menampilkan teks deskripsi atau sinopsis lengkap dengan tipografi yang nyaman dibaca.

### 5.4 FR-4: Multi-Link Streaming Tujuan (Title-Level)

* **User Story**: Sebagai pengunjung, saya ingin melihat seluruh pilihan platform resmi tempat judul tersebut tayang dan langsung diarahkan ke situs tujuan saat tombolnya diklik.
* **Acceptance Criteria**:
  * Satu judul dapat memiliki satu hingga banyak tautan platform streaming resmi sekaligus.
  * Setiap tombol platform menampilkan: **Nama Platform** (misalnya Bstation, Netflix, Crunchyroll, Vidio, Prime Video, YouTube), **Tipe Akses** (`Gratis` / `Langganan` / `Sewa`), dan **Info Subtitle** (`Sub Indo` / `Eng Sub` / `Raw`).
  * Mengklik tautan langsung membuka URL tujuan di tab baru (`target="_blank" rel="noopener noreferrer"`) tanpa halaman perantara iklan.
  * Untuk Series dan Anime, tautan diarahkan ke halaman utama judul di platform tujuan (*title-level link*).

### 5.5 FR-5: CLI Data Sync & Modular Scraper Engine

* **User Story**: Sebagai maintainer dan kontributor, saya ingin menyinkronkan file katalog deklaratif serta menjalankan modul scraper melalui CLI Golang untuk mengisi database SQLite secara otomatis.
* **Acceptance Criteria**:
  * Mendukung file input deklaratif (`data/catalog.yaml` atau `data/catalog.json`) berisi daftar judul (`type`, `external_source`, `external_id`, dan array `streaming_links`).
  * Perintah `make sync` menjalankan CLI Golang untuk mengambil metadata dari **Jikan/AniList** (tanpa API key) dan **TMDB** (jika `TMDB_API_KEY` tersedia di `.env`), lalu melakukan *upsert* ke SQLite dan memperbarui indeks FTS5.
  * Menyediakan interface Go `ScraperAdapter` beserta satu contoh *sample adapter* yang menghasilkan format standar `[]ScrapedItem`, serta *database seed* awal (`data/seed.json`) berisi sampel nyata Film, Series, dan Anime.

---

## 6. Batasan Ruang Lingkup (Scope Management)

| In-Scope (MVP) | Out-of-Scope (Non-MVP) |
| :--- | :--- |
| Direktori publik terbuka tanpa sistem login atau registrasi | Sistem akun pengguna, daftar tontonan pribadi (*watchlist*), atau komentar |
| Pemisahan rute Film, Series, Anime + Landing Page bergaya OTT modern | Pemutar video internal (*embedded video player* / *self-hosted video*) |
| Global Search berbasis SQLite FTS5 + filter kategori | Pelacakan tautan unik per episode satu per satu |
| Multi-link eksternal (`target="_blank"`) + metadata akses & subtitle | Halaman dashboard Admin berbasis web |
| CLI Sync Golang + arsitektur plugin `ScraperAdapter` + data seed | Scraper spesifik situs pihak ketiga tertentu (menunggu target web dari maintainer) |

---

## 7. Arsitektur Teknis & Struktur Monorepo

Seluruh komponen YourStation dikemas dalam satu repositori terpadu dengan frontend Next.js langsung di root (`/`) agar proses pengembangan dan kontribusi *open-source* berjalan ringkas:

```text
yourstation/
├── src/                        # Next.js Frontend (Root /)
│   ├── app/                    # App Router (/, /film, /series, /anime, /search, /title/[slug])
│   ├── components/             # UI Components (Navbar, HeroSpotlight, RankedRow, PosterRow, CatalogGrid)
│   └── lib/                    # API client & TypeScript definitions
├── api/                        # Golang Backend, CLI Sync & Modular Scraper
│   ├── cmd/server/             # REST API Server (:8080)
│   ├── cmd/sync/               # CLI Sync & Seeder (`make sync` / `make seed`)
│   └── internal/               # db (SQLite + FTS5), handler, metadata, scraper, syncer
├── data/                       # catalog.yaml, seed.json, dan yourstation.db
├── next.config.ts              # Rewrite `/api/*` -> `http://localhost:8080/api/*`
├── package.json
├── Makefile                    # make setup, make dev, make sync, make seed
└── .env.example
```

* **Zero-Config Portability**: Penggunaan driver pure-Go `modernc.org/sqlite` menghilangkan kebutuhan compiler C (`CGO_ENABLED=0`), sementara API Jikan/AniList berjalan tanpa kunci API dan `TMDB_API_KEY` bersifat opsional berkat tersedianya data seed bawaan (`data/seed.json`).

---

## 8. Prinsip Desain & Pengalaman Pengguna (UX)

* **Dark-First Minimalist OTT UI**: Palet gelap netral (`#09090B` / `#0B0C0E` canvas, `#14161A`–`#18181B` surface, `#262932`–`#27272A` border, dan `#FAFAFA` / `#A1A1AA` teks) yang menonjolkan visual poster resolusi tinggi.
* **Hierarki Visual Bertingkat**: Mengadaptasi struktur *Hero Spotlight Carousel*, rak horizontal berperingkat (`1..10`), rak khusus kategori (*Film*, *Series*, *Anime*), dan grid koleksi padat 7 kolom di desktop dengan rasio poster seragam `2:3`.
* **Responsivitas & Aksesibilitas Keyboard**: Tata letak adaptif untuk layar mobile, tablet, dan desktop, dilengkapi pintasan keyboard (`/` atau `Cmd/Ctrl + K`) untuk langsung memfokuskan kursor ke kolom *Global Search*.

---

## 9. Metrik Keberhasilan, Milestone & Mitigasi Risiko

### 9.1 Metrik Keberhasilan & Tahapan Eksekusi

* **Setup Time (< 3 Menit)**: Kontributor baru dapat menjalankan backend dan frontend lengkap dengan data seed sejak melakukan `git clone`.
* **Search Latency (< 50 ms)**: Endpoint `/api/search` merespons pencarian teks penuh untuk katalog hingga 10.000 judul.
* **Milestone 1 — PRD (Selesai)**: Penguncian kebutuhan produk, alur sistem, ruang lingkup, dan arsitektur tingkat tinggi (`prd.md`).
* **Milestone 2 — System, Database & UI Design (Selesai)**: Perancangan skema tabel SQLite + FTS5, kontrak endpoint REST API Golang, antarmuka `ScraperAdapter`, dan spesifikasi komponen UI (`design.md`).
* **Milestone 3 — MVP Code Implementation (Berikutnya)**: Implementasi lengkap kode monorepo siap jalan.

### 9.2 Manajemen Risiko Teknis

| Risiko | Dampak | Strategi Mitigasi |
| :--- | :--- | :--- |
| Rate-limit pada API publik (Jikan/TMDB) saat sinkronisasi massal | Proses `make sync` gagal sebagian | Implementasi *rate limiter* dan mekanisme *backoff* di CLI Golang serta caching metadata yang sudah tersimpan di SQLite. |
| Perubahan struktur HTML saat scraper target ditambahkan nanti | Modul scraper gagal mem-parsing data | Isolasi logika parsing di dalam masing-masing implementasi `ScraperAdapter` dengan validasi struct sebelum disimpan ke database. |
| Tautan streaming eksternal mati atau dibatasi wilayah (*geo-blocked*) | Pengunjung menemukan tautan tidak aktif | Menyimpan atribut metadata platform (`region`, `access_type`, `sort_order`) pada skema database agar mudah diaudit dan diperbarui via `catalog.yaml`. |