import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  [
    "inline-flex items-center gap-1",
    "font-mono text-[10px] font-medium",
    "px-2 py-0.5",
    "border",
    "tracking-wider uppercase",
    "transition-colors duration-150",
  ].join(" "),
  {
    variants: {
      variant: {
        default: "bg-primary/10 text-primary border-primary/20 rounded-full",
        secondary: "bg-secondary text-secondary-foreground border-border rounded-full",
        outline: "bg-transparent text-foreground border-border rounded-full",
        teal: "bg-[--badge-teal]/10 text-[--badge-teal] border-[--badge-teal]/20 rounded-full",
        green: "bg-[--badge-green]/10 text-[--badge-green] border-[--badge-green]/20 rounded-full",
        indigo: "bg-[--badge-indigo]/10 text-[--badge-indigo] border-[--badge-indigo]/20 rounded-full",
        destructive: "bg-destructive/10 text-destructive border-destructive/20 rounded-full",
        success: "bg-[--success-state]/10 text-[--success-state] border-[--success-state]/20 rounded-full",
        // Square badge variant
        square: "bg-secondary text-foreground border-border rounded",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
