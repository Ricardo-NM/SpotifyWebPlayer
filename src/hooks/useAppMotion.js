import { useCallback, useEffect, useRef, useState } from "react";
import { pageExitFadeDuration, prefersReducedMotion } from "../utils/player";

export function useAppMotion() {
  const [isIntroAnimating, setIsIntroAnimating] = useState(true);
  const [isPageLeaving, setIsPageLeaving] = useState(false);
  const introTimeoutRef = useRef(null);

  const stopIntroTimer = useCallback(() => {
    if (introTimeoutRef.current === null) return;

    window.clearTimeout(introTimeoutRef.current);
    introTimeoutRef.current = null;
  }, []);

  const restartIntro = useCallback(() => {
    stopIntroTimer();

    if (prefersReducedMotion()) {
      setIsIntroAnimating(false);
      return;
    }

    setIsIntroAnimating(true);
    introTimeoutRef.current = window.setTimeout(() => {
      setIsIntroAnimating(false);
      introTimeoutRef.current = null;
    }, 2850);
  }, [stopIntroTimer]);

  useEffect(() => {
    restartIntro();

    return stopIntroTimer;
  }, [restartIntro, stopIntroTimer]);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let reloadTimeout = null;
    let isReloading = false;

    const startPageExit = () => {
      document.body.classList.add("is-page-leaving");
      setIsPageLeaving(true);
    };

    const resetPageExit = () => {
      document.body.classList.remove("is-page-leaving");
      setIsPageLeaving(false);
      isReloading = false;
    };

    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const isReloadShortcut =
        event.key === "F5" ||
        ((event.ctrlKey || event.metaKey) && key === "r");

      if (!isReloadShortcut || event.altKey || isReloading) return;

      event.preventDefault();
      isReloading = true;
      startPageExit();

      reloadTimeout = window.setTimeout(() => {
        window.location.reload();
      }, pageExitFadeDuration);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", startPageExit);
    window.addEventListener("pagehide", startPageExit);
    window.addEventListener("pageshow", resetPageExit);

    return () => {
      if (reloadTimeout !== null) window.clearTimeout(reloadTimeout);
      document.body.classList.remove("is-page-leaving");
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", startPageExit);
      window.removeEventListener("pagehide", startPageExit);
      window.removeEventListener("pageshow", resetPageExit);
    };
  }, []);

  return {
    isIntroAnimating,
    isPageLeaving,
    restartIntro,
    setIsIntroAnimating,
  };
}
