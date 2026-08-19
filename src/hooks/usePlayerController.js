import { useCallback, useEffect, useMemo, useRef } from "react";
import { useAppMotion } from "./useAppMotion";
import { useFavoriteTracks } from "./useFavoriteTracks";
import { useFlipAnimations } from "./useFlipAnimations";
import { usePlaybackControls } from "./usePlaybackControls";
import { useQueueControls } from "./useQueueControls";
import { useRepoStars } from "./useRepoStars";

export function usePlayerController() {
  const {
    isIntroAnimating,
    isPageLeaving,
    restartIntro,
    setIsIntroAnimating,
  } = useAppMotion();
  const formattedRepoStars = useRepoStars();
  const favoriteControls = useFavoriteTracks();
  const queueControls = useQueueControls({ setIsIntroAnimating });
  const flipApiRef = useRef(null);

  const captureCarouselCardPositions = useCallback(() => {
    flipApiRef.current?.captureCarouselCardPositions();
  }, []);

  const captureQueueRowPositions = useCallback(() => {
    flipApiRef.current?.captureQueueRowPositions();
  }, []);

  const playback = usePlaybackControls({
    captureCarouselCardPositions,
    captureQueueRowPositions,
    closeFavoriteToast: favoriteControls.closeFavoriteToast,
    closeQueue: queueControls.closeQueue,
  });

  const wasTracksLoadingRef = useRef(playback.isTracksLoading);

  useEffect(() => {
    if (wasTracksLoadingRef.current && !playback.isTracksLoading) {
      restartIntro();
    }

    wasTracksLoadingRef.current = playback.isTracksLoading;
  }, [playback.isTracksLoading, restartIntro]);

  const flipAnimations = useFlipAnimations({
    playOrder: playback.playOrder,
    trackIndex: playback.trackIndex,
    transitionTrackIndex: playback.transitionTrackIndex,
  });

  flipApiRef.current = flipAnimations;

  const favoriteTrackIndex =
    playback.transitionTrackIndex ?? playback.trackIndex;
  const isTrackLiked = favoriteControls.getIsTrackLiked(favoriteTrackIndex);
  const isFavoriteBursting =
    favoriteControls.getIsFavoriteBursting(favoriteTrackIndex);

  const toggleFavorite = useCallback(() => {
    favoriteControls.toggleFavorite(favoriteTrackIndex);
  }, [favoriteControls, favoriteTrackIndex]);

  const backgroundStyle = useMemo(
    () => ({
      "--cover-image": `url(${playback.visualTrack.image})`,
      "--track-color": playback.visualTrack.color,
      "--track-tint": playback.visualTrack.tint,
      "--track-accent": playback.visualTrack.accent,
    }),
    [playback.visualTrack],
  );

  const badgeProps = {
    currentTime: playback.currentTime,
    isChanging: playback.isChanging,
    isFavoriteBursting,
    isTrackLiked,
    progress: playback.progress,
    progressPercent: playback.progressPercent,
    setProgress: playback.setProgress,
    toggleFavorite,
    track: playback.track,
    transitionTrack: playback.transitionTrack,
  };

  const dockProps = {
    badgeProps,
    handleVolumeChange: playback.handleVolumeChange,
    isMuted: playback.isMuted,
    isPlaying: playback.isPlaying,
    isQueueOpen: queueControls.isQueueOpen,
    isShuffling: playback.isShuffling,
    nextTrack: playback.nextTrack,
    previousTrack: playback.previousTrack,
    setIsMuted: playback.setIsMuted,
    setIsPlaying: playback.setIsPlaying,
    toggleQueue: queueControls.toggleQueue,
    toggleShuffle: playback.toggleShuffle,
    volume: playback.volume,
  };

  return {
    backgroundStyle,
    closeQueue: queueControls.closeQueue,
    controlDockRef: queueControls.controlDockRef,
    dockProps,
    favoriteToastId: favoriteControls.favoriteToastId,
    formattedRepoStars,
    isChanging: playback.isChanging,
    isFavoriteToastClosing: favoriteControls.isFavoriteToastClosing,
    isIntroAnimating,
    isMiniPlayerReturning: queueControls.isMiniPlayerReturning,
    isMiniPlayerVisible: queueControls.isMiniPlayerVisible,
    isPageLeaving,
    isQueueOpen: queueControls.isQueueOpen,
    isTracksLoading: playback.isTracksLoading,
    miniControlDockRef: queueControls.miniControlDockRef,
    playerLayoutRef: queueControls.playerLayoutRef,
    playOrder: playback.playOrder,
    queueCloseButtonRef: queueControls.queueCloseButtonRef,
    queueDockGhost: queueControls.queueDockGhost,
    queueDockGhostRef: queueControls.queueDockGhostRef,
    queuedTrackIndexes: playback.queuedTrackIndexes,
    queueGripProps: queueControls.queueGripProps,
    queuePanelRef: queueControls.queuePanelRef,
    queueSheetHandleRef: queueControls.queueSheetHandleRef,
    selectQueueTrack: playback.selectQueueTrack,
    setCarouselCardRef: flipAnimations.setCarouselCardRef,
    setQueueRowRef: flipAnimations.setQueueRowRef,
    track: playback.track,
    trackIndex: playback.trackIndex,
    tracks: playback.tracks,
    transitionDirection: playback.transitionDirection,
    transitionTrack: playback.transitionTrack,
    transitionTrackIndex: playback.transitionTrackIndex,
  };
}
