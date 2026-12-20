"use client";

import { useEffect } from "react";

const HEARTBEAT_MS = 15_000;

function hasOptedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

/**
 * Records one view of a resume and how long it was actually on screen.
 *
 *  - Nothing is sent if the browser asks not to be tracked.
 *  - The view is recorded when the tab first becomes visible, so a link opened
 *    in a background tab and never looked at doesn't count.
 *  - The clock stops while the tab is hidden.
 *  - The total is sent every 15 s, and when the tab is hidden or closed. That
 *    uses sendBeacon, which still goes out while the page is being torn down.
 */
export function useTracking(resumeId: string) {
  useEffect(() => {
    if (hasOptedOut()) return;

    let eventId: string | null = null;
    let started = false;
    let visibleMs = 0;
    let visibleSince: number | null = null;
    let lastSent = 0;

    async function recordView() {
      started = true;
      try {
        const res = await fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resume_id: resumeId, touch: navigator.maxTouchPoints > 1 }),
        });
        if (res.status === 200) eventId = (await res.json()).id;
      } catch {
        // Analytics must never get in the way of reading the resume.
      }
    }

    function sendDuration() {
      if (!eventId) return;
      const current = visibleSince === null ? 0 : performance.now() - visibleSince;
      const seconds = Math.floor((visibleMs + current) / 1000);
      if (seconds <= lastSent) return;
      lastSent = seconds;
      navigator.sendBeacon(
        "/api/track",
        JSON.stringify({ resume_id: resumeId, event_id: eventId, duration_seconds: seconds }),
      );
    }

    function handleVisibility() {
      if (document.visibilityState === "visible") {
        visibleSince ??= performance.now();
        if (!started) void recordView();
      } else if (visibleSince !== null) {
        sendDuration();
        visibleMs += performance.now() - visibleSince;
        visibleSince = null;
      }
    }

    // Deferred, so React's double-mount in development records one view, not two.
    const startTimer = setTimeout(handleVisibility, 0);
    const heartbeat = setInterval(sendDuration, HEARTBEAT_MS);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearTimeout(startTimer);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", handleVisibility);
      sendDuration();
    };
  }, [resumeId]);
}
