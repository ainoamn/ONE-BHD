"use client";

import { useEffect, useState } from "react";
import { BrandLogo } from "./components/BrandLogo";
import { InstantLink } from "./components/InstantLink";
import { SessionMenu } from "./components/auth/SessionMenu";
import { SiteFooter } from "./components/SiteFooter";
import { BhdAppIcon } from "./components/bhd/BhdAppIcon";
import { launchUrlForApp } from "./lib/bhd/apps";
import { useLiveCatalog } from "./lib/bhd/use-live-catalog";
import type { UiLocale } from "./lib/ui-locale";
import {
  applyDocumentLocale,
  readStoredUiLocale,
  writeStoredUiLocale,
} from "./lib/ui-locale";

const copy = {
  ar: {
    signIn: "دخول",
    company: "عن الشركة",
    brand: "الهوية",
    appsGuide: "دليل البرامج",
    brandAria: "بن حمود للتطوير",
    openSite: "فتح الموقع",
    companyHint: "الموقع التعريفي للشركة",
    footerLine: "ابنِ أحلامًا أكبر.",
    rights: "شركة بن حمود للتطوير. جميع الحقوق محفوظة.",
    secondaryNav: "روابط ثانوية",
    appsSection: "تطبيقات المجموعة",
  },
  en: {
    signIn: "Sign in",
    company: "Company",
    brand: "Brand",
    appsGuide: "Apps guide",
    brandAria: "Bin Hamood Development",
    openSite: "Open site",
    companyHint: "Company introductory site",
    footerLine: "Build Higher Dreams.",
    rights: "Bin Hamood Development. All rights reserved.",
    secondaryNav: "Secondary links",
    appsSection: "Group applications",
  },
};

export default function Home() {
  const [language, setLanguage] = useState<UiLocale>("ar");
  const [origin, setOrigin] = useState("");
  const [ready, setReady] = useState(false);
  const t = copy[language];
  const isArabic = language === "ar";
  const catalog = useLiveCatalog();
  const apps = catalog.filter((app) => app.enabled && app.id !== "account");

  useEffect(() => {
    setOrigin(window.location.origin);
    const stored = readStoredUiLocale();
    if (stored) setLanguage(stored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    writeStoredUiLocale(language);
    applyDocumentLocale(language);
  }, [language, ready]);

  useEffect(() => {
    if (typeof document === "undefined" || !apps.length) return;
    const seen = new Set<string>();
    apps.forEach((app) => {
      const targetOrigin = app.origin?.replace(/\/$/, "");
      if (!targetOrigin || targetOrigin === origin || seen.has(targetOrigin)) return;
      seen.add(targetOrigin);
      if (!document.head.querySelector(`link[rel="dns-prefetch"][href="${targetOrigin}"]`)) {
        const dns = document.createElement("link");
        dns.rel = "dns-prefetch";
        dns.href = targetOrigin;
        document.head.appendChild(dns);
      }
      if (!document.head.querySelector(`link[rel="preconnect"][href="${targetOrigin}"]`)) {
        const pre = document.createElement("link");
        pre.rel = "preconnect";
        pre.href = targetOrigin;
        pre.crossOrigin = "anonymous";
        document.head.appendChild(pre);
      }
    });
  }, [apps, origin]);

  function warmTarget(href: string) {
    if (typeof window === "undefined" || !href || href.startsWith("/")) return;
    try {
      const targetOrigin = new URL(href).origin;
      if (targetOrigin === window.location.origin) return;
      const key = `bhd_warm:${targetOrigin}`;
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      void fetch(href, { mode: "no-cors", cache: "no-store", keepalive: true }).catch(() => {});
    } catch {
      /* ignore invalid URL */
    }
  }

  function switchLanguage(next: UiLocale) {
    setLanguage(next);
  }

  return (
    <main
      id="main-content"
      className="gateway-shell"
      lang={language}
      dir={isArabic ? "rtl" : "ltr"}
      tabIndex={-1}
    >
      <div className="gateway-atmosphere" aria-hidden="true">
        <div className="gateway-photo" />
        <div className="gateway-veil" />
        <div className="gateway-glow" />
      </div>

      <header className="gateway-header">
        <InstantLink className="gateway-brand" href="/" aria-label={t.brandAria}>
          <BrandLogo kind="full" tone="light" className="gateway-logo" />
        </InstantLink>

        <nav className="gateway-nav" aria-label={t.secondaryNav}>
          <InstantLink href="/company">{t.company}</InstantLink>
          <InstantLink href="/brand">{t.brand}</InstantLink>
          <InstantLink href="/apps">{t.appsGuide}</InstantLink>
        </nav>

        <div className="gateway-actions">
          <SessionMenu signInLabel={t.signIn} locale={language} />
          <button
            type="button"
            className="gateway-lang"
            onClick={() => switchLanguage(isArabic ? "en" : "ar")}
            aria-label={isArabic ? "Switch to English" : "التبديل إلى العربية"}
          >
            {isArabic ? "EN" : "عربي"}
          </button>
        </div>
      </header>

      <section className="gateway-grid-section" aria-label={t.appsSection}>
        <div className="gateway-grid">
          {apps.map((app, index) => {
            const isPortal = app.id === "portal";
            const label = isArabic ? app.nameAr : app.nameEn;
            const href = launchUrlForApp(app, origin || undefined);
            const sameOrigin = href.startsWith("/");
            const TileTag = sameOrigin ? InstantLink : "a";
            return (
              <TileTag
                key={app.id}
                href={href}
                onMouseEnter={() => warmTarget(href)}
                onFocus={() => warmTarget(href)}
                className={`gateway-tile${isPortal ? " gateway-tile-portal" : ""}`}
                style={{ "--tile-accent": app.accent, "--tile-soft": app.soft, "--tile-delay": `${index * 45}ms` } as React.CSSProperties}
              >
                <BhdAppIcon
                  id={app.id}
                  title={label}
                  logoUrl={app.logoUrl}
                  mark={app.mark}
                  accent={app.accent}
                  soft={app.soft}
                  className="gateway-tile-icon"
                />
                <span className="gateway-tile-name">{label}</span>
                <span className="gateway-tile-meta">
                  {isPortal ? t.companyHint : t.openSite}
                </span>
              </TileTag>
            );
          })}
        </div>
      </section>

      <SiteFooter promise={t.footerLine} rights={t.rights} hidePrograms locale={language} />
    </main>
  );
}
