import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The title of one part of the store's POS page: what it is, in plain words,
 * and what the admin can do there. `id` lets the quick links at the top jump
 * straight to it.
 */
export default function SectionHeader({
  id,
  icon: Icon,
  title,
  text,
  className,
}: {
  id?: string;
  icon: LucideIcon;
  title: string;
  text: string;
  className?: string;
}) {
  return (
    <div
      id={id}
      className={cn("flex scroll-mt-20 items-start gap-3", className)}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{text}</p>
      </div>
    </div>
  );
}
