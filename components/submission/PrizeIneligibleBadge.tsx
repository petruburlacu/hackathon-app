import { useId } from "react";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const NOTE =
  "Not eligible for hackathon prizes. The project can still be considered for productionising.";

// `focusable` is off inside links (the leaderboard rows), where a nested tab stop would be invalid.
export function PrizeIneligibleBadge({
  className,
  focusable = false,
}: {
  className?: string;
  focusable?: boolean;
}) {
  const noteId = useId();
  return (
    <span className={cn("group relative inline-flex max-w-full", className)}>
      <span
        tabIndex={focusable ? 0 : undefined}
        aria-describedby={noteId}
        className={cn(
          badgeVariants({ variant: "outline" }),
          "max-w-full cursor-help rounded-md border-orange-300/40 text-orange-200 font-normal sm:rounded-full sm:whitespace-nowrap",
        )}
      >
        Not prize-eligible
      </span>
      <span
        id={noteId}
        role="tooltip"
        className="invisible absolute left-0 top-full z-20 mt-1 w-60 rounded-md border border-orange-300/30 bg-slate-900 px-3 py-2 text-xs font-normal text-gray-100 opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
      >
        {NOTE}
      </span>
    </span>
  );
}
