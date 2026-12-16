import type { Metadata } from "next";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Page not found" };

// Laid out like the WordPress 404: large gold number, heading and a way home, filling the screen below the header
export default function NotFound() {
  return (
    <section className="container-site flex min-h-[calc(100svh-150px)] flex-col items-center justify-center py-14 text-center">
      <h1 className="font-bold uppercase">
        <span className="-mb-[15px] block font-body text-[clamp(120px,46vw,180px)] leading-[1.2] text-brand">404</span>
        <span className="block text-[50px] leading-[1.2] text-ink">Page not found</span>
      </h1>
      <p className="mt-[5px] mb-[17px] max-w-[610px] text-[18px] tracking-[0.05em]">
        It seems we couldn&apos;t find the page you are looking for. Please check to make sure you&apos;ve typed the URL correctly.
      </p>
      <Button href="/" variant="outline">
        Back to homepage
      </Button>
    </section>
  );
}
