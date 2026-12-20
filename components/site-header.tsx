"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CategoryFilter } from "@/lib/search";
import { BrandSymbol, CloseIcon, MenuIcon, SearchIcon } from "@/components/icons";

const navItems: { label: string; href: string; category: CategoryFilter }[] = [
  { label: "Beranda", href: "/", category: "ALL" },
  { label: "Film", href: "/search?kategori=FILM", category: "FILM" },
  { label: "Series", href: "/search?kategori=SERIES", category: "SERIES" },
  { label: "Anime", href: "/search?kategori=ANIME", category: "ANIME" },
];

const drawerItems = navItems.filter((item) => item.category !== "ALL");

export function SiteHeader() {
  const pathname = usePathname();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/") return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      event.preventDefault();
      inputRef.current?.focus();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
    <header className="sticky top-0 z-50 h-16 border-b border-border-subtle bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-gutter-md px-gutter-lg lg:px-page-margin">
        <div className="flex items-center gap-gutter-xl lg:gap-section">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-on-surface transition-colors duration-150 hover:border-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
          >
            <MenuIcon className="h-5 w-5" />
          </button>

          <Link href="/" className="flex items-center gap-gutter-sm">
            <BrandSymbol className="h-7 w-7 text-on-surface" />
            <span className="font-display text-headline-md tracking-tight text-on-surface">
              YourStation
            </span>
          </Link>

          <nav aria-label="Navigasi Utama" className="hidden items-center gap-gutter-xl md:flex">
            {navItems.map((item) => {
              const active =
                item.category === "ALL"
                  ? pathname === "/"
                  : pathname === "/search";
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`font-label text-label-lg transition-colors duration-150 ${
                    active && item.category === "ALL"
                      ? "text-on-surface"
                      : "text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 flex-1 items-center justify-end">
          <Link
            href="/search"
            aria-label="Cari film, series, anime"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden"
          >
            <SearchIcon className="h-5 w-5" />
          </Link>
          <form
            role="search"
            method="get"
            action="/search"
            className="hidden h-9 min-w-0 items-center rounded-full border border-border-subtle bg-surface-elevated px-gutter-md transition-colors duration-150 focus-within:border-border-strong md:flex md:w-80 lg:w-96"
          >
            <SearchIcon className="mr-gutter-sm h-4 w-4 shrink-0 text-on-surface-muted" />
            <input
              ref={inputRef}
              type="search"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Cari film, series, anime"
              placeholder="Cari film, series, anime..."
              className="w-full min-w-0 border-0 bg-transparent p-0 text-body-sm text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-0"
            />
            {query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                aria-label="Hapus pencarian"
                className="ml-gutter-sm shrink-0 rounded-sm p-0.5 text-on-surface-muted transition-colors duration-150 hover:text-on-surface"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="ml-gutter-sm hidden shrink-0 rounded-sm border border-border-strong bg-surface-pill px-1.5 py-0.5 font-mono text-mono-badge text-on-surface-muted sm:inline-block">
                /
              </kbd>
            )}
          </form>
        </div>
      </div>
    </header>

    {menuOpen ? (
      <div className="fixed inset-0 z-50 md:hidden">
        <button
          type="button"
          aria-label="Tutup menu navigasi"
          onClick={() => setMenuOpen(false)}
          className="drawer-overlay-enter absolute inset-0 bg-black/30 backdrop-blur-md"
        />
        <aside
          id="mobile-nav"
          aria-label="Navigasi Mobile"
          className="drawer-panel-enter absolute inset-y-0 left-0 z-10 flex w-1/2 flex-col gap-gutter-xl border-r border-border-subtle bg-surface/65 p-gutter-lg backdrop-blur-xl"
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-headline-md text-on-surface">Menu</span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Tutup menu navigasi"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-surface-elevated text-on-surface-muted transition-colors duration-150 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </div>
          <nav aria-label="Kategori" className="flex flex-col gap-gutter-sm">
            {drawerItems.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded border border-border-subtle bg-surface-elevated px-gutter-md py-2.5 font-label text-label-lg text-on-surface-muted transition-colors duration-150 hover:border-border-strong hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
      </div>
    ) : null}
    </>
  );
}
