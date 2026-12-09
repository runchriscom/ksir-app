import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "alipay" | "emerald" | "secondary" | "ghost" | "outline";
  size?: "sm" | "md" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
      primary:
        "bg-[#1677FF] text-white hover:bg-[#0958D9] shadow-sm shadow-[#1677FF]/20 font-medium",
      alipay:
        "bg-[#1677FF] text-white hover:bg-[#0958D9] shadow-sm shadow-[#1677FF]/20 font-medium",
      emerald:
        "bg-[#00B42A] text-white hover:bg-[#009A24] shadow-sm shadow-[#00B42A]/20 font-medium",
      secondary:
        "bg-[#EEF4FF] text-[#1677FF] hover:bg-[#E0ECFF] font-medium",
      outline:
        "border border-[#DCE4F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC] font-medium",
      ghost: "text-[#64748B] hover:text-[#0F172A] hover:bg-[#EDF2F9]",
    };

    const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
      sm: "h-8 px-3.5 text-xs rounded-full",
      md: "h-10 px-5 text-sm rounded-full",
      lg: "h-12 px-6 text-[15px] rounded-full",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none cursor-pointer",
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
