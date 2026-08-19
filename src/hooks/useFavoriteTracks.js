import { useCallback, useEffect, useRef, useState } from "react";

export function useFavoriteTracks() {
  const [likedTrackIndexes, setLikedTrackIndexes] = useState(() => new Set());
  const [favoriteBurstTrackIndex, setFavoriteBurstTrackIndex] = useState(null);
  const [favoriteToastId, setFavoriteToastId] = useState(0);
  const [isFavoriteToastClosing, setIsFavoriteToastClosing] = useState(false);
  const favoriteToastTimeoutRef = useRef(null);
  const favoriteToastExitTimeoutRef = useRef(null);
  const favoriteToastVisibleRef = useRef(false);

  const getIsTrackLiked = useCallback(
    (trackIndex) => likedTrackIndexes.has(trackIndex),
    [likedTrackIndexes],
  );

  const getIsFavoriteBursting = useCallback(
    (trackIndex) => favoriteBurstTrackIndex === trackIndex,
    [favoriteBurstTrackIndex],
  );

  const removeFavoriteToast = useCallback(() => {
    window.clearTimeout(favoriteToastTimeoutRef.current);
    window.clearTimeout(favoriteToastExitTimeoutRef.current);
    favoriteToastTimeoutRef.current = null;
    favoriteToastExitTimeoutRef.current = null;
    favoriteToastVisibleRef.current = false;
    setFavoriteToastId(0);
    setIsFavoriteToastClosing(false);
  }, []);

  const closeFavoriteToast = useCallback(() => {
    if (!favoriteToastVisibleRef.current) return;

    window.clearTimeout(favoriteToastTimeoutRef.current);
    window.clearTimeout(favoriteToastExitTimeoutRef.current);
    favoriteToastTimeoutRef.current = null;
    setIsFavoriteToastClosing(true);
    favoriteToastExitTimeoutRef.current = window.setTimeout(() => {
      removeFavoriteToast();
    }, 140);
  }, [removeFavoriteToast]);

  const toggleFavorite = useCallback(
    (targetTrackIndex) => {
      const nextLiked = !likedTrackIndexes.has(targetTrackIndex);
      setLikedTrackIndexes((currentLikedTrackIndexes) => {
        const nextLikedTrackIndexes = new Set(currentLikedTrackIndexes);

        if (nextLiked) {
          nextLikedTrackIndexes.add(targetTrackIndex);
        } else {
          nextLikedTrackIndexes.delete(targetTrackIndex);
        }

        return nextLikedTrackIndexes;
      });
      setFavoriteBurstTrackIndex(nextLiked ? targetTrackIndex : null);

      if (nextLiked) {
        window.clearTimeout(favoriteToastTimeoutRef.current);
        window.clearTimeout(favoriteToastExitTimeoutRef.current);
        favoriteToastVisibleRef.current = true;
        setIsFavoriteToastClosing(false);
        setFavoriteToastId((currentToastId) => currentToastId + 1);
        favoriteToastTimeoutRef.current = window.setTimeout(() => {
          closeFavoriteToast();
        }, 1650);

        window.setTimeout(() => {
          setFavoriteBurstTrackIndex((currentBurstTrackIndex) =>
            currentBurstTrackIndex === targetTrackIndex
              ? null
              : currentBurstTrackIndex,
          );
        }, 620);
      } else {
        closeFavoriteToast();
      }
    },
    [closeFavoriteToast, likedTrackIndexes],
  );

  useEffect(() => {
    return () => {
      window.clearTimeout(favoriteToastTimeoutRef.current);
      window.clearTimeout(favoriteToastExitTimeoutRef.current);
    };
  }, []);

  return {
    closeFavoriteToast,
    favoriteToastId,
    isFavoriteToastClosing,
    getIsFavoriteBursting,
    getIsTrackLiked,
    toggleFavorite,
  };
}
