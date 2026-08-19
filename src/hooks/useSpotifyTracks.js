import { useEffect, useState } from "react";
import { enrichTracksWithCoverPalettes } from "../utils/colorPalette";

export function useSpotifyTracks() {
  const [state, setState] = useState({
    error: "",
    isLoading: true,
    missingTracks: [],
    tracks: [],
  });

  useEffect(() => {
    const controller = new AbortController();
    let retryTimeout = null;

    const getRetryDelay = (payload) => {
      const retryAfterMs = Number(payload.retryAfterMs);

      if (Number.isFinite(retryAfterMs) && retryAfterMs > 0) {
        return retryAfterMs;
      }

      const retryAfter = Number(payload.retryAfter);

      if (!Number.isFinite(retryAfter) || retryAfter <= 0) {
        return 60_000;
      }

      return Math.min(
        Math.max(retryAfter > 1000 ? retryAfter : retryAfter * 1000, 2000),
        90_000,
      );
    };

    async function loadTracks() {
      try {
        const response = await fetch("/api/tracks", {
          signal: controller.signal,
        });
        const payload = await response.json();

        if (response.status === 429) {
          retryTimeout = window.setTimeout(loadTracks, getRetryDelay(payload));
          return;
        }

        if (!response.ok) {
          throw new Error(payload.error ?? "Unable to load Spotify tracks.");
        }

        const tracks = await enrichTracksWithCoverPalettes(
          payload.tracks ?? [],
          controller.signal,
        );

        setState({
          error: "",
          isLoading: false,
          missingTracks: payload.missingTracks ?? [],
          tracks,
        });
      } catch (error) {
        if (error.name === "AbortError") return;

        setState({
          error: error.message,
          isLoading: false,
          missingTracks: [],
          tracks: [],
        });
      }
    }

    loadTracks();

    return () => {
      if (retryTimeout !== null) window.clearTimeout(retryTimeout);
      controller.abort();
    };
  }, []);

  return state;
}
