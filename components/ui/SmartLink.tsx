import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { isExternalHref, isOtherAppHref } from "@/lib/utils";

type SmartLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: string;
  children: ReactNode;
};

// Uses next/link for internal routes and a plain anchor for external, tel: and mailto: links, and for the instant quote
// (/quote), which is another app on this domain and must load as a full page in the same tab
export function SmartLink({ href, children, ...rest }: SmartLinkProps) {
  if (isOtherAppHref(href)) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  }
  if (isExternalHref(href)) {
    const isWeb = /^(https?:)?\/\//.test(href);
    return (
      <a href={href} {...(isWeb ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} {...rest}>
      {children}
    </Link>
  );
}
