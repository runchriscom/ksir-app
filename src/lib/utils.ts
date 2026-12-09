import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatYuan(amount: number): string {
  return new Intl.NumberFormat("zh-CN", {
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}
