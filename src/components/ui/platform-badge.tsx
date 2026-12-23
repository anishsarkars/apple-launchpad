import { Laptop, Smartphone, Tablet, Layers } from "lucide-react";
import type { ApplePlatform } from "@/lib/types";
import { PLATFORM_LABELS } from "@/lib/utils";

const PLATFORM_ICON: Record<ApplePlatform, typeof Laptop> = {
  macos: Laptop,
  iphone: Smartphone,
  ipad: Tablet,
  universal: Layers,
};

export function PlatformBadge({
  platform,
  compact = false,
}: {
  platform: ApplePlatform;
  compact?: boolean;
}) {
  const Icon = PLATFORM_ICON[platform];
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 text-[11.5px] font-medium text-[#52525B]">
      <Icon className="h-3 w-3 text-[#6B7280]" strokeWidth={1.8} />
      {!compact && <span>{PLATFORM_LABELS[platform]}</span>}
    </span>
  );
}
