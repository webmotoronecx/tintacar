import type { IntroBlock } from "@/lib/store-intro";
import { cn } from "@/lib/utils";
import { SmartLink } from "@/components/ui/SmartLink";

// The national store page wording from the franchise portal, rendered as React elements (never as HTML), styled like
// the RichText block it replaces.
export function StoreIntro({ blocks, className }: { blocks: IntroBlock[]; className?: string }) {
  return (
    <div className={cn("rich-text", className)}>
      {blocks.map((block, i) => (
        <p key={i} className="whitespace-pre-line">
          {block.parts.map((part, j) =>
            part.href ? <SmartLink key={j} href={part.href}>{part.text}</SmartLink>
              : part.bold ? <strong key={j}>{part.text}</strong>
              : <span key={j}>{part.text}</span>)}
        </p>
      ))}
    </div>
  );
}
