import {
  Coffee,
  CupSoda,
  Flame,
  Salad,
  Sandwich,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import type { MealCategory } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MealCategoryIconProps {
  category: MealCategory;
  size?: "sm" | "md" | "lg";
}

const STYLES: Record<
  MealCategory,
  { bg: string; fg: string; Icon: typeof Salad }
> = {
  light_meal: { bg: "bg-[#ECFDF5]", fg: "text-[#00B42A]", Icon: Salad },
  coffee: { bg: "bg-[#EFF6FF]", fg: "text-[#1677FF]", Icon: Coffee },
  milk_tea: { bg: "bg-[#FFF7ED]", fg: "text-[#EA580C]", Icon: CupSoda },
  fast_food: { bg: "bg-[#FEF2F2]", fg: "text-[#EF4444]", Icon: Sandwich },
  bbq_hotpot: { bg: "bg-[#FFF1F2]", fg: "text-[#E11D48]", Icon: Flame },
  rice_noodle: { bg: "bg-[#FEFCE8]", fg: "text-[#CA8A04]", Icon: Utensils },
  convenience: { bg: "bg-[#F0FDF4]", fg: "text-[#16A34A]", Icon: ShoppingBag },
  general_takeaway: { bg: "bg-[#F1F5F9]", fg: "text-[#475569]", Icon: Utensils },
};

export function MealCategoryIcon({
  category,
  size = "md",
}: MealCategoryIconProps) {
  const { bg, fg, Icon } = STYLES[category] ?? STYLES.general_takeaway;
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 rounded-xl"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-10 w-10 rounded-xl";
  const iconSize =
    size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center border border-black/[0.04]",
        sizeClass,
        bg,
        fg
      )}
    >
      <Icon className={iconSize} />
    </div>
  );
}
