import { useCallback, useEffect, useMemo, useState } from "react";
import { tracks } from "../data/tracks";
import { formatTime, shuffleItems } from "../utils/player";

export function usePlaybackControls({
  captureCarouselCardPositions,
  captureQueueRowPositions,
  closeFavoriteToast,
  closeQueue,
}) {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [progress, setProgress] = useState(128);
  const [volume, setVolume] = useState(72);
  const [playOrder, setPlayOrder] = useState(() =>
    tracks.map((_, index) => index),
  );
  const [isChanging, setIsChanging] = useState(false);
  const [transitionTrackIndex, setTransitionTrackIndex] = useState(null);
  const [transitionDirection, setTransitionDirection] = useState(1);

  const track = tracks[trackIndex];
  const transitionTrack =
    transitionTrackIndex === null ? null : tracks[transitionTrackIndex];
  const visualTrack = transitionTrack ?? track;
  const currentTime = formatTime(progress);
  const progressPercent = Math.min(
    (progress / track.durationSeconds) * 100,
    100,
  );
  const currentOrderPosition = playOrder.indexOf(trackIndex);
  const activeQueueTrackIndex = transitionTrackIndex ?? trackIndex;
  const queuedTrackIndexes = useMemo(() => {
    const activeOrderPosition = playOrder.indexOf(activeQueueTrackIndex);

    if (activeOrderPosition === -1) {
      return playOrder.filter((itemIndex) => itemIndex !== activeQueueTrackIndex);
    }

    return Array.from({ length: tracks.length - 1 }, (_, index) => {
      const queueOffset = index + 1;
      return playOrder[(activeOrderPosition + queueOffset) % tracks.length];
    });
  }, [activeQueueTrackIndex, playOrder]);

  const changeTrack = useCallback(
    (nextIndex, direction = 1) => {
      const normalizedIndex = (nextIndex + tracks.length) % tracks.length;
      if (normalizedIndex === trackIndex) return;

      closeFavoriteToast();
      captureCarouselCardPositions();
      captureQueueRowPositions();
      setTransitionDirection(direction);
      setTransitionTrackIndex(normalizedIndex);
      setIsChanging(true);
      setIsPlaying(true);
      setProgress(0);
      window.setTimeout(() => {
        setTrackIndex(normalizedIndex);
        setTransitionTrackIndex(null);
        setIsChanging(false);
      }, 260);
    },
    [
      captureCarouselCardPositions,
      captureQueueRowPositions,
      closeFavoriteToast,
      trackIndex,
    ],
  );

  const toggleShuffle = useCallback(() => {
    const nextShuffleState = !isShuffling;
    captureCarouselCardPositions();
    captureQueueRowPositions();
    setIsShuffling(nextShuffleState);

    if (nextShuffleState) {
      const remainingTracks = tracks
        .map((_, index) => index)
        .filter((index) => index !== trackIndex);
      setPlayOrder([trackIndex, ...shuffleItems(remainingTracks)]);
      return;
    }

    setPlayOrder(tracks.map((_, index) => index));
  }, [
    captureCarouselCardPositions,
    captureQueueRowPositions,
    isShuffling,
    trackIndex,
  ]);

  const nextTrack = useCallback(() => {
    const nextIndex = isShuffling
      ? playOrder[(currentOrderPosition + 1) % tracks.length]
      : trackIndex + 1;
    changeTrack(nextIndex, 1);
  }, [changeTrack, currentOrderPosition, isShuffling, playOrder, trackIndex]);

  const previousTrack = useCallback(() => {
    const previousIndex = isShuffling
      ? playOrder[(currentOrderPosition - 1 + tracks.length) % tracks.length]
      : trackIndex - 1;
    changeTrack(previousIndex, -1);
  }, [changeTrack, currentOrderPosition, isShuffling, playOrder, trackIndex]);

  useEffect(() => {
    if (!isPlaying) return undefined;
    const interval = window.setInterval(() => {
      setProgress((current) => {
        if (current >= track.durationSeconds) {
          nextTrack();
          return 0;
        }
        return current + 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isPlaying, nextTrack, track.durationSeconds]);

  const handleVolumeChange = (event) => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  };

  const selectQueueTrack = useCallback(
    (nextIndex) => {
      if (nextIndex === trackIndex) {
        setIsPlaying((current) => !current);
      } else {
        changeTrack(nextIndex);
        setIsPlaying(true);
      }
      closeQueue();
    },
    [changeTrack, closeQueue, trackIndex],
  );

  return {
    currentTime,
    handleVolumeChange,
    isChanging,
    isMuted,
    isPlaying,
    isShuffling,
    nextTrack,
    playOrder,
    previousTrack,
    progress,
    progressPercent,
    queuedTrackIndexes,
    selectQueueTrack,
    setIsMuted,
    setIsPlaying,
    setProgress,
    toggleShuffle,
    track,
    trackIndex,
    tracks,
    transitionDirection,
    transitionTrack,
    transitionTrackIndex,
    visualTrack,
    volume,
  };
}
