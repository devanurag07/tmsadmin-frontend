"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";

export interface CloseUpImage {
  key: string;
  url: string;
}

/** Translation key per region; unknown regions fall back to a title-cased key. */
const REGION_KEYS: Record<string, string> = {
  forehead: "forehead",
  cheek_bridge: "forehead",
  nose: "nose",
  side_cheek: "sideCheek",
  frontal: "frontal",
  occipital: "occipital",
  parietal: "parietal",
  temporal: "temporal",
};

const titleCase = (key: string) =>
  key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

function useRegionLabel() {
  const t = useTranslations("analysisImages");
  return (key: string) =>
    REGION_KEYS[key] ? t(`regions.${REGION_KEYS[key]}` as never) : titleCase(key);
}

/** Compact row for result lists: user photo → microscopic close-ups. */
export function AnalysisImageStrip({
  image,
  closeUps,
  alt,
}: {
  image: string;
  closeUps: CloseUpImage[];
  alt: string;
}) {
  const regionLabel = useRegionLabel();
  return (
    <div className="flex items-center gap-2">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted ring-1 ring-border">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={alt} className="h-full w-full object-cover" />
      </div>
      {closeUps.length > 0 && (
        <>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          <div className="flex shrink-0 gap-1">
            {closeUps.map((c) => (
              <a
                key={c.key}
                href={c.url}
                target="_blank"
                rel="noreferrer"
                title={regionLabel(c.key)}
                onClick={(e) => e.stopPropagation()}
                className="block h-12 w-12 overflow-hidden rounded-md bg-muted ring-1 ring-border transition hover:ring-2 hover:ring-primary"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.url}
                  alt={regionLabel(c.key)}
                  className="h-full w-full object-cover"
                />
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** Labelled grid of microscopic close-ups for the details dialog. */
export function MicroscopicImagesGrid({ closeUps }: { closeUps: CloseUpImage[] }) {
  const t = useTranslations("analysisImages");
  const regionLabel = useRegionLabel();
  return (
    <div className="mt-4">
      <h3 className="mb-2 font-semibold">{t("microscopicImages")}</h3>
      {closeUps.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noMicroscopicImages")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
          {closeUps.map((c) => (
            <a
              key={c.key}
              href={c.url}
              target="_blank"
              rel="noreferrer"
              className="block"
            >
              <div className="aspect-square overflow-hidden rounded-md bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.url}
                  alt={regionLabel(c.key)}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-1 text-center text-xs text-muted-foreground">
                {regionLabel(c.key)}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
