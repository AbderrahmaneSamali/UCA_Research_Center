import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { LanguageSwitch } from "@/components/research/SiteChrome";
import { useLangue, useLangueDocument } from "@/lib/i18n";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  const { t, langue } = useLangue();
  useLangueDocument(langue);
  return (
    <div className="flex min-h-screen flex-col bg-[var(--paper)]">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-3">
            <img src="/assets/brand/uca-logo.png" alt={t.chrome.logoAlt} className="h-10 w-auto" />
            <span className="hidden text-sm font-semibold text-[var(--ink)] sm:block">{t.chrome.brand}</span>
          </Link>
          <div className="flex items-center gap-4">
            <LanguageSwitch />
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">
              {t.chrome.backToSite}
            </Link>
          </div>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7 shadow-sm">
          <h1 className="font-heading text-2xl font-medium text-[var(--ink)]">{title}</h1>
          {subtitle ? <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
