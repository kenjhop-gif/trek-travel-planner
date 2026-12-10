import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";

    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[var(--trek-accent)] text-[var(--trek-accent-fg)] hover:opacity-90 shadow-sm",
      secondary:
        "bg-[var(--trek-secondary)] text-white hover:opacity-90 shadow-sm",
      outline:
        "border border-[var(--trek-border)] bg-[var(--trek-surface)] text-[var(--trek-text)] hover:bg-[var(--trek-surface-subtle)]",
      ghost:
        "bg-transparent text-[var(--trek-text)] hover:bg-[var(--trek-surface-subtle)]",
      danger:
        "bg-red-600 text-white hover:bg-red-700 shadow-sm",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
      md: "h-10 px-4 text-sm rounded-xl gap-2",
      lg: "h-11 px-5 text-sm rounded-xl gap-2",
      icon: "h-9 w-9 rounded-lg justify-center",
    };

    return (
      <Comp
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center font-medium transition-[background-color,border-color,color,opacity,transform] duration-150 disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-[0.99]",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
