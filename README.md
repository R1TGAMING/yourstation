<p align="center">
  <img src="app/icon.svg" alt="YourStation" width="96" height="96" />
</p>

# YourStation

Direktori terbuka untuk menemukan film, series, dan anime beserta platform resmi tempat menontonnya. Tanpa login, tanpa langganan, tanpa halaman perantara.

YourStation menyatukan katalog dari berbagai layanan streaming dalam satu antarmuka bergaya OTT yang cepat dan minimalis. Pengunjung dapat menjelajah per kategori atau mencari lintas kategori lewat satu kolom pencarian.

## Fitur

- **Landing page OTT** dengan hero spotlight interaktif, rak peringkat "Populer Minggu Ini", dan rak terpisah untuk Film, Series, dan Anime.
- **Pencarian global** di `/search` yang mencakup judul, kategori, platform, dan sinopsis.
- **Filter kategori** (`Semua`, `Film`, `Series`, `Anime`) di halaman pencarian dan grid koleksi.
- **Pencarian langsung** dengan debounce 300 ms dan pintasan keyboard `/` untuk fokus ke kolom pencarian.
- **Katalog seed lokal** berisi 21 judul (7 film, 7 series, 7 anime) dengan poster yang disimpan di `public/posters/`.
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
| Data | Katalog seed statis di `lib/catalog.ts` |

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
| `/` | Landing page: hero, rak populer, rak kategori, sorotan, dan grid koleksi |
| `/search` | Halaman pencarian dan hasil filter |
| `/search?q=frieren` | Pencarian berdasarkan kata kunci |
| `/search?kategori=FILM` | Filter berdasarkan kategori (`FILM`, `SERIES`, `ANIME`) |

## Struktur Proyek

```text
yourstation/
├── app/
│   ├── layout.tsx              # Root layout: font, metadata, header, footer
│   ├── page.tsx                # Landing page
│   ├── icon.svg                # Favicon
│   ├── globals.css             # Token tema Tailwind (@theme)
│   └── search/page.tsx         # Halaman pencarian
├── components/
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
├── lib/
│   ├── catalog.ts              # Tipe data dan katalog seed
│   ├── search.ts               # Logika filter dan URL pencarian
│   └── ui.ts                   # Helper tampilan kategori/platform
├── public/posters/             # Poster judul (21 file)
└── docs/
    ├── PRD.md                  # Product Requirements Document
    └── DESIGN.md
```

## Menambah Judul

Katalog dikelola sebagai data statis di `lib/catalog.ts`.

1. Simpan poster ke `public/posters/<slug>.jpg` (rasio 2:3).
2. Tambahkan objek `Title` baru ke array `titles`:

```ts
{
  slug: "judul-baru",
  title: "Judul Baru",
  category: "FILM", // "FILM" | "SERIES" | "ANIME"
  year: 2026,
  rating: 8.1,
  platform: "Netflix",
  access: "Langganan", // "Gratis" | "Langganan"
  synopsis: "Ringkasan singkat tayangan.",
  poster: "/posters/judul-baru.jpg",
}
```

3. Rak Film/Series/Anime terisi otomatis berdasarkan `category`. Untuk menampilkan judul di hero, peringkat, atau sorotan, tambahkan `slug`-nya ke `heroSlugs`, `rankedSlugs`, atau `spotlightSlugs`.

## Status Proyek

Versi saat ini adalah **frontend MVP** dengan katalog seed lokal. Beberapa kemampuan yang direncanakan di [docs/PRD.md](docs/PRD.md) belum diimplementasikan:

- Backend Golang, SQLite FTS5, dan CLI sync (`make sync`).
- Halaman detail judul (`/title/[slug]`) dengan multi-link platform.
- Halaman kategori terpisah (`/film`, `/series`, `/anime`) dengan paginasi.

## Lisensi

Dirilis di bawah [MIT License](LICENSE).
