import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

type SearchFormProps = {
  defaultValue?: string;
  placeholder?: string;
  className?: string;
};

// Site search box; submits to /?s=, the same URL the WordPress search used
export function SearchForm({ defaultValue = "", placeholder = "Search …", className }: SearchFormProps) {
  return (
    <form role="search" method="get" action="/" className={cn("flex", className)}>
      <label className="flex-1">
        <span className="sr-only">Search for:</span>
        <input
          type="search"
          name="s"
          required
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="w-full rounded-l-[3px] border border-r-0 border-[#cccccc] bg-white px-3 py-3 text-[16px] text-ink outline-none focus:ring-2 focus:ring-brand nav:text-[14px]"
        />
      </label>
      <button type="submit" aria-label="Search" className="flex w-12 items-center justify-center rounded-r-[3px] bg-brand text-white hover:opacity-90">
        <Search aria-hidden="true" className="h-4 w-4" />
      </button>
    </form>
  );
}
