import { useCallback, useEffect, useMemo, useState } from "react";
import { useSpotifyTracks } from "./useSpotifyTracks";
import { formatTime, shuffleItems } from "../utils/player";

const setupTracks = [
  {
    id: "spotify-setup",
    title: "Conecta Spotify",
    artist: "Agrega credenciales en .env",
    artists: ["Spotify"],
    album: "",
    duration: "0:30",
    durationSeconds: 30,
    image:
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 640'%3E%3Crect width='640' height='640' fill='%23141418'/%3E%3Ccircle cx='320' cy='320' r='210' fill='%231db954'/%3E%3Cpath d='M214 263c68-20 169-16 229 17' fill='none' stroke='%23141418' stroke-width='34' stroke-linecap='round'/%3E%3Cpath d='M227 328c55-16 139-13 187 14' fill='none' stroke='%23141418' stroke-width='29' stroke-linecap='round'/%3E%3Cpath d='M242 386c39-11 99-9 134 10' fill='none' stroke='%23141418' stroke-width='24' stroke-linecap='round'/%3E%3C/svg%3E",
    color: "#141418",
    tint: "rgba(29, 185, 84, .42)",
    accent: "#1db954",
  },
];

export function usePlaybackControls({
  captureCarouselCardPositions,
  captureQueueRowPositions,
  closeFavoriteToast,
  closeQueue,
}) {
  const {
    error: tracksError,
    isLoading: isTracksLoading,
    missingTracks,
    tracks: spotifyTracks,
  } = useSpotifyTracks();
  const tracks = spotifyTracks.length > 0 ? spotifyTracks : setupTracks;
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(72);
  const [playOrder, setPlayOrder] = useState(() =>
    tracks.map((_, index) => index),
  );
  const [isChanging, setIsChanging] = useState(false);
  const [transitionTrackIndex, setTransitionTrackIndex] = useState(null);
  const [transitionDirection, setTransitionDirection] = useState(1);
  const normalizedPlayOrder = useMemo(() => {
    const defaultPlayOrder = tracks.map((_, index) => index);
    const validIndexes = new Set(defaultPlayOrder);

    if (
      playOrder.length !== tracks.length ||
      playOrder.some((itemIndex) => !validIndexes.has(itemIndex)) ||
      new Set(playOrder).size !== tracks.length
    ) {
      return defaultPlayOrder;
    }

    return playOrder;
  }, [playOrder, tracks]);

  const track = tracks[trackIndex];
  const transitionTrack =
    transitionTrackIndex === null ? null : tracks[transitionTrackIndex];
  const visualTrack = transitionTrack ?? track;
  const currentTime = formatTime(progress);
  const progressPercent = Math.min(
    (progress / track.durationSeconds) * 100,
    100,
  );
  const currentOrderPosition = normalizedPlayOrder.indexOf(trackIndex);
  const activeQueueTrackIndex = transitionTrackIndex ?? trackIndex;
  const queuedTrackIndexes = useMemo(() => {
    const activeOrderPosition = normalizedPlayOrder.indexOf(
      activeQueueTrackIndex,
    );

    if (activeOrderPosition === -1) {
      return normalizedPlayOrder.filter(
        (itemIndex) => itemIndex !== activeQueueTrackIndex,
      );
    }

    return Array.from({ length: tracks.length - 1 }, (_, index) => {
      const queueOffset = index + 1;
      return normalizedPlayOrder[
        (activeOrderPosition + queueOffset) % tracks.length
      ];
    });
  }, [activeQueueTrackIndex, normalizedPlayOrder, tracks.length]);

  useEffect(() => {
    const nextPlayOrder = tracks.map((_, index) => index);

    setTrackIndex((currentIndex) =>
      Math.min(currentIndex, Math.max(tracks.length - 1, 0)),
    );
    setTransitionTrackIndex(null);
    setProgress(0);
    setPlayOrder(nextPlayOrder);
  }, [tracks]);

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
      tracks.length,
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
    tracks,
  ]);

  const nextTrack = useCallback(() => {
    const nextIndex = isShuffling
      ? normalizedPlayOrder[(currentOrderPosition + 1) % tracks.length]
      : trackIndex + 1;
    changeTrack(nextIndex, 1);
  }, [
    changeTrack,
    currentOrderPosition,
    isShuffling,
    normalizedPlayOrder,
    trackIndex,
    tracks.length,
  ]);

  const previousTrack = useCallback(() => {
    const previousIndex = isShuffling
      ? normalizedPlayOrder[
          (currentOrderPosition - 1 + tracks.length) % tracks.length
        ]
      : trackIndex - 1;
    changeTrack(previousIndex, -1);
  }, [
    changeTrack,
    currentOrderPosition,
    isShuffling,
    normalizedPlayOrder,
    trackIndex,
    tracks.length,
  ]);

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
    playOrder: normalizedPlayOrder,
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
    tracksError,
    isTracksLoading,
    missingTracks,
    visualTrack,
    volume,
  };
}
