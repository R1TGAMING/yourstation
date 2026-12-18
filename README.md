<p align="center">
  <img src="app/icon.svg" alt="YourStation" width="96" height="96" />
</p>

# YourStation

Direktori terbuka untuk menemukan film, series, dan anime beserta platform resmi tempat menontonnya. Tanpa login, tanpa langganan, tanpa halaman perantara.

YourStation menyatukan katalog dari berbagai layanan streaming dalam satu antarmuka bergaya OTT yang cepat dan minimalis. Pengunjung dapat menjelajah per kategori atau mencari lintas kategori lewat satu kolom pencarian.

## Fitur

- **Landing page OTT** dengan hero spotlight interaktif, rak peringkat "Populer Minggu Ini", dan rak terpisah untuk Film, Series, dan Anime.
- **Film live dari API**: beranda dan `/search` mengambil daftar film langsung dari `GET /api/film`, sedangkan pencarian kata kunci memakai `GET /api/film/search` (scraper halaman `/search` LK21 dengan paginasi).
- **Series live dari API**: beranda dan `/search` mengambil daftar series langsung dari `GET /api/series`, sedangkan pencarian kata kunci pada kategori Series memakai `GET /api/series/search`.
- **Pencarian global** di `/search` dengan debounce 300 ms dan pintasan keyboard `/`.
- **Seed Anime** dari `lib/catalog.ts` dengan poster lokal di `public/posters/` sampai provider Anime tersedia.
- **Sorotan editorial** dan deretan rilis terbaru di halaman utama.
- **Responsif** dari layar ponsel hingga desktop, dengan navigasi sticky dan badge kategori yang kontras.
- **Aksesibel**: struktur landmark, label ARIA, status tombol filter, dan navigasi keyboard.

## Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack, Cache Components) |
| UI | [React 19](https://react.dev), TypeScript |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) |
| Font | Plus Jakarta Sans, Inter, JetBrains Mono via `next/font` |
| Data | Film live dari `GET /api/film` dan Series live dari `GET /api/series` (scraper LK21), seed Anime di `lib/catalog.ts` |

## Prasyarat

- [Node.js](https://nodejs.org) 20.9 atau lebih baru
- npm (atau pnpm/yarn/bun)

## Instalasi

```bash
git clone <url-repositori>
cd yourstation
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

Untuk build produksi:

```bash
npm run build
npm run start
```

## Script

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Menjalankan development server |
| `npm run build` | Membuat build produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan ESLint |

## Rute

| Rute | Keterangan |
| --- | --- |
| `/` | Landing page: hero, rak populer, rak film live, rak series live, rak seed Anime, sorotan, dan grid koleksi |
| `/search` | Halaman pencarian film & series live + seed Anime |
| `/search?q=frieren` | Pencarian film ke `GET /api/film/search?q=frieren` |
| `/search?kategori=FILM` | Filter berdasarkan kategori (`FILM`, `SERIES`, `ANIME`) |
| `GET /api/film` | Daftar film gabungan dari featured, populer, dan rekomendasi |
| `GET /api/film/search?q=avengers&page=1` | Pencarian film live via halaman `/search` LK21; `meta` berisi `page` dan `totalPages` |
| `GET /api/film/featured` | Film dari bagian "Film Terbaru" |
| `GET /api/film/popular` | Film dari bagian "TOP BULAN INI" |
| `GET /api/film/recommended` | Film dari endpoint rekomendasi provider |
| `GET /api/series` | Daftar series gabungan dari featured, populer, dan rekomendasi |
| `GET /api/series/search?q=avengers&page=1` | Pencarian series live; `meta` berisi `page` dan `totalPages` |
| `GET /api/series/featured` | Series dari bagian "Series Terbaru" |
| `GET /api/series/popular` | Series dari bagian "Series Unggulan Hari Ini" |
| `GET /api/series/recommended` | Series dari endpoint rekomendasi provider |
| `GET /api/provider` | Konfigurasi provider aktif |

## Struktur Proyek

```text
yourstation/
├── app/
│   ├── layout.tsx              # Root layout: font, metadata, header, footer
│   ├── page.tsx                # Entry landing page -> HomeContent
│   ├── icon.svg                # Favicon
│   ├── globals.css             # Token tema Tailwind (@theme)
│   ├── api/
│   │   ├── film/               # GET /api/film + featured/popular/recommended
│   │   ├── series/             # GET /api/series + featured/popular/recommended/search
│   │   └── provider/route.ts   # GET /api/provider
│   └── search/page.tsx         # Halaman pencarian (delegasi ke SearchResultsView)
├── components/
│   ├── home-content.tsx        # Fetch film & series API + susun section beranda
│   ├── search-results.tsx      # Fetch film & series API + hasil filter pencarian
│   ├── site-header.tsx         # Navigasi sticky + kolom pencarian
│   ├── site-footer.tsx
│   ├── hero-spotlight.tsx      # Carousel sorotan utama
│   ├── ranked-shelf.tsx        # Rak peringkat populer
│   ├── poster-shelf.tsx        # Rak katalog per kategori
│   ├── spotlight-row.tsx       # Sorotan & rilis terbaru
│   ├── catalog-section.tsx     # Grid koleksi + filter kategori
│   ├── search-filters.tsx      # Input dan chip filter di /search
│   ├── poster-card.tsx
│   ├── ranked-card.tsx
│   ├── spotlight-card.tsx
│   ├── category-link.tsx
│   └── icons.tsx               # Ikon SVG inline
├── hooks/
│   └── use-catalog.ts          # State loading/ready/error untuk fetch film & series + pencarian
├── lib/
│   ├── catalog.ts              # Tipe UI + seed Anime
│   ├── media.ts                # Helper bersama fetch/search + mapper item media -> Title
│   ├── film.ts                 # Tipe Film, fetch API, mapper Film -> Title
│   ├── series.ts               # Tipe Series, fetch API, mapper Series -> Title
│   ├── api-response.ts         # Envelope respons API + handler route film & series
│   ├── provider.ts             # Registry provider aktif
│   ├── lk21.ts                 # Adapter film & series per provider
│   ├── scraper.ts              # Utilitas scraping HTML provider
│   ├── search.ts               # Logika filter dan URL pencarian
│   └── ui.ts                   # Helper tampilan kategori/platform
├── public/posters/             # Poster seed Anime
└── docs/
    ├── PRD.md                  # Product Requirements Document
    └── DESIGN.md
```

## Sumber Data

- **Film** diambil real-time dari `/api/film` oleh `HomeContent` dan `SearchResultsView` lewat hook `useFilms`. Data mentah `Film` dipetakan ke `Title` oleh `filmToTitle` di `lib/film.ts`.
- **Series** diambil real-time dari `/api/series` oleh `HomeContent` dan `SearchResultsView` lewat hook `useSeries`. Data mentah `Series` (bentuk item sama dengan `Film`) dipetakan ke `Title` oleh `seriesToTitle` di `lib/series.ts`.
- **Pencarian film** memanggil `/api/film/search?q=...&page=...`; server membaca konfigurasi endpoint pencarian dari halaman `https://tv13.lk21official.cc/search` (`data-search_url` dan `data-thumbnail_url`), lalu meminta JSON pencarian dengan `Referer` halaman tersebut.
- **Pencarian series** pada kategori `SERIES` memanggil `/api/series/search?q=...&page=...`.
- **Anime** masih memakai seed statis di `lib/catalog.ts`. Untuk menambah judul seed Anime, simpan poster di `public/posters/<slug>.jpg`, lalu tambahkan objek `Title` ke `seedTitles`.
- **Provider film & series** dikonfigurasi di `lib/provider.ts`; host gambar poster remote diizinkan lewat `images.remotePatterns` di `next.config.ts`.

## Status Proyek

Versi saat ini menghubungkan **Film live** dari `/api/film` dan **Series live** dari `/api/series` ke frontend. Beberapa kemampuan di [docs/PRD.md](docs/PRD.md) belum diimplementasikan:

- Backend Golang, SQLite FTS5, dan CLI sync (`make sync`).
- Provider Anime (UI masih memakai seed lokal).
- Halaman detail judul (`/title/[slug]`) dengan multi-link platform.
- Halaman kategori terpisah (`/film`, `/series`, `/anime`) dengan paginasi.

## Lisensi

Dirilis di bawah [MIT License](LICENSE).
