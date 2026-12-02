import Link from "next/link";
import {
  INDICATOR_CATEGORY_LABELS,
  Indicators,
  type AppId,
  type Indicator,
  type IndicatorCategory,
} from "@/content/indicators";
import { Layers } from "lucide-react";

import { createPageMetadata } from "@/lib/seo";
import { IndicatorMetadataDetails } from "@/components/IndicatorMetadata";

const CATEGORY_ORDER: IndicatorCategory[] = [
  "climate",
  "topography",
  "ecosystem-services",
  "ecosystem-conditions",
  "vulnerability",
];

const APP_LABELS: Record<AppId, string> = {
  cartography: "Cartography",
  "climate-explorer": "Climate Explorer",
  "environment-browser": "WINEMAP Explorer",
};

const APP_HREFS: Partial<Record<AppId, string>> = {
  "environment-browser": "/map-applications/environment-browser",
};

export const metadata = createPageMetadata({
  title: "Indicator Definitions",
  description:
    "Definitions, methodology notes, and references for climate, environmental, ecosystem service, topographic, and vulnerability indicators in WINEMAP.",
  path: "/about/definitions",
});

function IndicatorArticle({ indicator }: { indicator: Indicator }) {
  const apps = indicator.apps.filter(
    (app) => indicator.map || app !== "cartography",
  );

  return (
    <article
      id={indicator.id}
      className="scroll-mt-28 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-overlay)] p-6"
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] app-accent-text">
            {INDICATOR_CATEGORY_LABELS[indicator.category]}
          </p>
          <h2 className="mt-2 app-section-title">{indicator.name}</h2>
          {indicator.subtitle ? (
            <p className="mt-2 max-w-3xl app-muted">{indicator.subtitle}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 max-w-3xl">
        <IndicatorMetadataDetails metadata={indicator.metadata} />
      </div>

      {apps.length ? (
        <section className="mt-6 border-t border-[color:var(--border)] pt-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold app-text-color">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Available in
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {apps.map((app) => {
              const label = APP_LABELS[app];
              const href = APP_HREFS[app];

              return href ? (
                <Link
                  key={app}
                  href={href}
                  className="rounded border border-[color:var(--border)] px-3 py-1 text-sm app-text-color transition-colors hover:bg-[color:var(--accent)]"
                >
                  {label}
                </Link>
              ) : (
                <span
                  key={app}
                  className="rounded border border-[color:var(--border)] px-3 py-1 app-caption"
                >
                  {label}
                </span>
              );
            })}
          </div>
        </section>
      ) : null}
    </article>
  );
}

export default function IndicatorDefinitionsPage() {
  const groupedIndicators = CATEGORY_ORDER.map((category) => ({
    category,
    indicators: Indicators.filter(
      (indicator) => indicator.category === category,
    ),
  })).filter((group) => group.indicators.length > 0);

  return (
    <main id="top" className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-6 py-32">
        <header className="px-2 md:px-0">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] app-accent-text">
            About WINEMAP
          </p>
          <h1 className="mt-3 app-page-title">Indicator Definitions</h1>
          <p className="mt-4 max-w-3xl app-lead app-muted">
            A single reference page for the indicator definitions, methods, data
            sources, and references used across the WINEMAP map applications.
          </p>
        </header>

        <nav
          aria-label="Indicator categories"
          className="mt-6 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-overlay)] p-4"
        >
          <div className="flex flex-wrap gap-2">
            {groupedIndicators.map((group) => (
              <a
                key={group.category}
                href={`#${group.category}`}
                className="rounded border border-[color:var(--border)] px-3 py-2 text-sm font-medium app-text-color transition-colors hover:bg-[color:var(--accent)]"
              >
                {INDICATOR_CATEGORY_LABELS[group.category]}
              </a>
            ))}
          </div>
        </nav>

        <div className="mt-6 space-y-6">
          {groupedIndicators.map((group) => (
            <section
              key={group.category}
              id={group.category}
              className="scroll-mt-28"
            >
              <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <h2 className="app-section-title">
                    {INDICATOR_CATEGORY_LABELS[group.category]}
                  </h2>
                  <p className="mt-2 app-muted">
                    {group.indicators.length} indicator
                    {group.indicators.length === 1 ? "" : "s"}
                  </p>
                </div>
                <a
                  href="#top"
                  className="text-sm font-medium app-accent-text underline underline-offset-4"
                >
                  Back to top
                </a>
              </div>

              <div className="space-y-5">
                {group.indicators.map((indicator) => (
                  <IndicatorArticle key={indicator.id} indicator={indicator} />
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
