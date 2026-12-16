"use client";

import Script from "next/script";
import { useEffect, useRef } from "react";
import type { ZipLandingSection } from "@/types/sections";
import { Section } from "@/components/ui/Section";

const ZIP_WIDGET_SRC = "https://static.zip.co/lib/js/zm-widget-js/dist/zip-widget.min.js";

type ZipLandingProps = Omit<ZipLandingSection, "type">;

// Zip's hosted landing-page widget; set NEXT_PUBLIC_ZIP_MERCHANT_KEY to link it to the merchant account
export function ZipLanding({ id, background, spacing = "none" }: ZipLandingProps) {
  const widgetRef = useRef<HTMLDivElement>(null);

  // Zip's script adds its iframe without a title, which screen readers need
  useEffect(() => {
    const widget = widgetRef.current;
    if (!widget) return;
    const observer = new MutationObserver(() => widget.querySelector("iframe:not([title])")?.setAttribute("title", "Zip payment options"));
    observer.observe(widget, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  return (
    <Section id={id} background={background} spacing={spacing}>
      <Script src={ZIP_WIDGET_SRC} strategy="lazyOnload" />
      <div
        ref={widgetRef}
        zm-asset="landingpage"
        zm-widget="inline"
        data-env="production"
        data-zm-region="au"
        data-zm-merchant={process.env.NEXT_PUBLIC_ZIP_MERCHANT_KEY}
        className="min-h-[200px]"
      />
    </Section>
  );
}
