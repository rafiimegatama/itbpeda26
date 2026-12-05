import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[var(--accent)]/15 text-[var(--accent)]",
        positive: "border-transparent bg-signal-mint/15 text-signal-mint",
        warning: "border-transparent bg-amber/15 text-amber",
        danger: "border-transparent bg-danger/15 text-danger",
        muted: "border-[var(--border)] text-muted",
        proposed: "border-dashed border-[var(--accent)] text-[var(--accent)]",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
