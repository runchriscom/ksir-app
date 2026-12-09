import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "assassin" | "alipay" | "hemostasis" | "warning" | "muted";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-[#F1F5F9] text-[#0F172A]",
    assassin: "bg-[#FFF1F0] text-[#F53F3F]",
    alipay: "bg-[#EBF3FF] text-[#1677FF]",
    hemostasis: "bg-[#E8FFEA] text-[#009A24]",
    warning: "bg-[#FFF7E8] text-[#D25F00]",
    muted: "bg-[#F1F5F9] text-[#64748B]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
