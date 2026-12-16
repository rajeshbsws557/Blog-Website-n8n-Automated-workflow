"use client";

import { useEffect, useRef } from "react";
import { useCookieConsent } from "@/hooks/useCookieConsent";

export type AdFormat = "auto" | "responsive" | "horizontal" | "vertical" | "rectangle" | "fluid";

interface AdUnitProps {
  slot: string;
  format?: AdFormat;
  className?: string;
  responsive?: boolean;
}

export function AdUnit({
  slot,
  format = "auto",
  className = "",
  responsive = true,
}: AdUnitProps) {
  const { hasConsented, isLoaded } = useCookieConsent();
  const adRef = useRef<HTMLModElement>(null);

  // Placeholder slot IDs (no real AdSense account yet): render nothing,
  // so readers never see empty dashed ad boxes.
  const isPlaceholder =
    !slot || slot.includes("YOUR_") || slot.includes("XXXX") || slot.includes("placeholder");

  useEffect(() => {
    // Initialize AdSense ad
    if (typeof window !== "undefined" && (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle) {
      try {
        (window as unknown as { adsbygoogle: unknown[] }).adsbygoogle.push({});
      } catch {
        // AdSense error - silently fail
      }
    }
  }, []);

  if (!isLoaded || isPlaceholder || !hasConsented("advertising")) {
    return null;
  }

  return (
    <div className={className}>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client="ca-pub-placeholder" // Will be set by AdSenseScript
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
}

// Common AdSense ad slot configurations
export const AD_SLOTS = {
  // In-article ads (placed within blog post content)
  ARTICLE_TOP: "YOUR_ARTICLE_TOP_SLOT_ID",
  ARTICLE_MIDDLE: "YOUR_ARTICLE_MIDDLE_SLOT_ID",
  ARTICLE_BOTTOM: "YOUR_ARTICLE_BOTTOM_SLOT_ID",

  // Feed ads (in blog listing)
  FEED_1: "YOUR_FEED_AD_SLOT_1",
  FEED_2: "YOUR_FEED_AD_SLOT_2",
  FEED_3: "YOUR_FEED_AD_SLOT_3",

  // Sidebar/Leaderboard
  LEADERBOARD: "YOUR_LEADERBOARD_SLOT_ID",
  SIDEBAR: "YOUR_SIDEBAR_SLOT_ID",
} as const;
