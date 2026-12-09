import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function PrizeIneligibleBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        badgeVariants({ variant: "outline" }),
        "max-w-full rounded-md border-orange-300/40 text-orange-200 font-normal sm:rounded-full sm:whitespace-nowrap",
        className,
      )}
    >
      Not prize-eligible
    </span>
  );
}
