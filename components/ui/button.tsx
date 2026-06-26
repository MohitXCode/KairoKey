import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  // Base styles — KairoKey design spec: near-zero radius, border-over-shadow
  [
    "inline-flex items-center justify-center gap-2",
    "font-sans text-sm font-medium",
    "border",
    "transition-all duration-200",
    "focus-ring",
    "cursor-pointer",
    "disabled:pointer-events-none disabled:opacity-40",
    "select-none",
  ].join(" "),
  {
    variants: {
      variant: {
        default: [
          "bg-primary text-primary-foreground border-primary",
          "hover:opacity-90 active:opacity-80",
        ].join(" "),
        outline: [
          "bg-transparent text-foreground border-border",
          "hover:bg-accent hover:text-accent-foreground",
        ].join(" "),
        ghost: [
          "bg-transparent text-foreground border-transparent",
          "hover:bg-accent hover:border-border",
        ].join(" "),
        secondary: [
          "bg-secondary text-secondary-foreground border-border",
          "hover:bg-accent",
        ].join(" "),
        destructive: [
          "bg-destructive text-destructive-foreground border-destructive",
          "hover:opacity-90",
        ].join(" "),
        link: [
          "bg-transparent border-transparent text-primary underline-offset-4",
          "hover:underline",
          "p-0 h-auto",
        ].join(" "),
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-10 px-4",
        lg: "h-11 px-6 text-base",
        xl: "h-13 px-8 text-base",
        icon: "h-9 w-9 p-0",
        "icon-sm": "h-7 w-7 p-0",
      },
      radius: {
        none: "rounded-none",
        sm: "rounded-[2px]",
        default: "rounded",
        pill: "rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      radius: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant, size, radius, asChild = false, loading, children, disabled, ...props },
    ref
  ) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        disabled={disabled || loading}
        aria-busy={loading}
        className={cn(buttonVariants({ variant, size, radius }), className)}
        {...props}
      >
        {loading ? (
          <>
            <span
              className="inline-block w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin"
              aria-hidden
            />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
