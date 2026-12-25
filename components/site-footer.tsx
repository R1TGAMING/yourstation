export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-surface py-gutter-xl">
      <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-gutter-md px-gutter-lg sm:flex-row lg:px-page-margin">
        <div className="flex items-center gap-gutter-sm">
          <span className="font-title text-title-md text-on-surface">YourStation</span>
          <span className="text-on-surface-subtle" aria-hidden="true">
            •
          </span>
          <span className="font-body text-body-sm text-on-surface-muted">
            Temukan film, series &amp; anime terbaru di satu tempat
          </span>
        </div>
        <span className="font-body text-body-sm text-on-surface-muted">
          v1.0.0
        </span>
      </div>
    </footer>
  );
}
