import {
  Anvil,
  Building2,
  LayoutGrid,
  Hammer,
  Microwave,
  PaintRoller,
  Sparkles,
  SquareDashedBottom,
  Truck,
  Wind,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Anvil,
  Building2,
  LayoutGrid,
  Hammer,
  Microwave,
  PaintRoller,
  Sparkles,
  SquareDashedBottom,
  Truck,
  Wind,
  Wrench,
  Zap,
};

export function getCategoryIcon(iconName: string): LucideIcon {
  return CATEGORY_ICONS[iconName] ?? LayoutGrid;
}
