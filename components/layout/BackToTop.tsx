"use client";

import { ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// Slides in after half a screen of scrolling, as on the live site; keyboard focus also brings it in
export function BackToTop() {
  const [isShown, setIsShown] = useState(false);

  useEffect(() => {
    const update = () => setIsShown(window.scrollY > window.innerHeight / 2);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  const scrollToTop = () => {
    const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: isReducedMotion ? "instant" : "smooth" });
  };

  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={scrollToTop}
      className={cn(
        "fixed right-2.5 bottom-2.5 z-40 flex size-11 cursor-pointer items-center justify-center bg-ink text-white transition-all duration-500 hover:bg-brand focus-visible:translate-x-0 focus-visible:bg-brand motion-reduce:transition-none",
        isShown ? "translate-x-0" : "translate-x-[100px]",
      )}
    >
      <ChevronUp aria-hidden="true" className="size-6" />
    </button>
  );
}
