import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The title of one part of the store's POS page: a small icon, the title and a
 * rule that runs to the edge. The cards under it say what happens there.
 * `id` lets the quick links at the top jump straight to it.
 */
export default function SectionHeader({
  id,
  icon: Icon,
  title,
  className,
}: {
  id?: string;
  icon: LucideIcon;
  title: string;
  className?: string;
}) {
  return (
    <div id={id} className={cn("scroll-mt-24", className)}>
      <div className="flex items-center gap-2.5">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-sm bg-foreground/45 text-background">
          <Icon className="size-3.5" />
        </span>
        <h2 className="text-sm font-semibold text-foreground">{title}</h2>
        <span aria-hidden className="h-px flex-1 bg-border/70" />
      </div>
    </div>
  );
}
