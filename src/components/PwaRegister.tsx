"use client";
import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Installability degrades gracefully without a service worker;
        // nothing in the app depends on it being present.
      });
    }
  }, []);
  return null;
}
