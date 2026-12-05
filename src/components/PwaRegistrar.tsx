"use client";

import { useEffect } from "react";

interface PwaRegistrarProps {
  onStatusChange: (status: { online: boolean; swReady: boolean }) => void;
}

export function PwaRegistrar({ onStatusChange }: PwaRegistrarProps) {
  useEffect(() => {
    let swReady = false;

    const update = () => {
      onStatusChange({
        online: typeof navigator !== "undefined" ? navigator.onLine : true,
        swReady,
      });
    };

    update();

    if (typeof window !== "undefined") {
      window.addEventListener("online", update);
      window.addEventListener("offline", update);

      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .register("/sw.js")
          .then(() => navigator.serviceWorker.ready)
          .then(() => {
            swReady = true;
            update();
          })
          .catch(() => {
            update();
          });
      }
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("online", update);
        window.removeEventListener("offline", update);
      }
    };
  }, [onStatusChange]);

  return null;
}
