"use client";

import { useEffect } from "react";
import type { Rug, Settings } from "@/lib/types";

type EngineData = { rugs: Rug[]; settings: Settings; telUrl: string; mapsUrl: string; titles: Record<string, string> };
type EntranceWindow = Window & { TRG_STARTED?: boolean; TRG_WAIT?: boolean; TRG_GO?: (() => void) | null; TRG_RUG?: Rug };

/* Starts the interactive part of the site once the flying carpet has landed (or straight away on other pages) */
export default function SiteEngine(data: EngineData) {
  useEffect(() => {
    const w = window as EntranceWindow;
    if (w.TRG_STARTED) return;
    w.TRG_STARTED = true;
    const code = import("@/engine/site");
    let begun = false;
    const go = async () => {
      if (begun) return;
      begun = true;
      w.TRG_GO = null;
      const { startSite } = await code;
      let rugs = data.rugs;
      if (new URLSearchParams(location.search).has("preview")) {
        /* live preview inside the admin panel: show the rug that is being edited there */
        try {
          const r = (window.parent as EntranceWindow).TRG_RUG;
          if (r) {
            rugs = [r, ...rugs.filter((x) => x.slug !== r.slug)];
            const css = document.createElement("style");
            css.id = "rtcss";
            css.textContent = rugs.map((x, i) => `html .rt${i}{background-image:url("${x.imageUrl}")}`).join("");
            document.head.appendChild(css);
          }
        } catch {}
      }
      startSite({ ...data, rugs });
    };
    if (w.TRG_WAIT) {
      w.TRG_GO = go;
      setTimeout(go, 15000);
    } else go();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
