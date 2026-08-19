import {
  ListMusic,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { IconButton } from "./IconButton";
import { NowPlayingBadge } from "./NowPlayingBadge";

export function PlayerDockContent({
  badgeProps,
  handleVolumeChange,
  interactive = true,
  isMuted,
  isPlaying,
  isQueueOpen,
  isShuffling,
  nextTrack,
  previousTrack,
  setIsMuted,
  setIsPlaying,
  toggleQueue,
  toggleShuffle,
  variant = "full",
  volume,
}) {
  const isMini = variant === "mini";
  const iconSize = isMini ? 17 : 19;
  const playIconSize = isMini ? 18 : 20;
  const nextIconSize = isMini ? 19 : 22;

  return (
    <>
      {isMini && (
        <NowPlayingBadge
          {...badgeProps}
          className="mini-player-badge"
          interactive={interactive}
          showFavorite={false}
        />
      )}

      <div
        className="control-column transport-column"
        aria-label="Controles de reproducción"
      >
        {!isMini && (
          <IconButton
            className="transport-skip transport-previous"
            label="Canción anterior"
            onClick={interactive ? previousTrack : undefined}
          >
            <SkipBack size={22} fill="currentColor" />
          </IconButton>
        )}
        <button
          type="button"
          className="play-button"
          aria-label={isPlaying ? "Pausar" : "Reproducir"}
          onClick={interactive ? () => setIsPlaying(!isPlaying) : undefined}
        >
          {isPlaying ? (
            <Pause size={playIconSize} fill="currentColor" />
          ) : (
            <Play size={playIconSize} fill="currentColor" />
          )}
        </button>
        <IconButton
          className="transport-skip transport-next"
          label="Siguiente canción"
          onClick={interactive ? nextTrack : undefined}
        >
          <SkipForward size={nextIconSize} fill="currentColor" />
        </IconButton>
      </div>

      {!isMini && <NowPlayingBadge {...badgeProps} interactive={interactive} />}

      <div
        className="control-column utility-column"
        aria-label="Controles adicionales"
      >
        <IconButton
          className="utility-action shuffle-action"
          label={isShuffling ? "Desactivar aleatorio" : "Activar aleatorio"}
          active={isShuffling}
          onClick={interactive ? toggleShuffle : undefined}
        >
          <Shuffle size={iconSize} />
        </IconButton>
        <IconButton
          className="utility-action queue-action"
          label={
            isQueueOpen
              ? "Cerrar cola de reproducción"
              : "Abrir cola de reproducción"
          }
          active={isQueueOpen}
          onClick={interactive ? toggleQueue : undefined}
        >
          <ListMusic size={iconSize} />
        </IconButton>
        {!isMini && (
          <div className="volume-control">
            <IconButton
              className="utility-action volume-action"
              label={isMuted ? "Activar sonido" : "Silenciar"}
              active={isMuted}
              onClick={
                interactive
                  ? () => setIsMuted((current) => !current)
                  : undefined
              }
            >
              {isMuted ? <VolumeX size={19} /> : <Volume2 size={19} />}
            </IconButton>
            <div
              className="volume-slider"
              style={{ "--volume-position": `${isMuted ? 0 : volume}%` }}
            >
              <span className="volume-slider-fill" aria-hidden="true" />
              <span className="volume-slider-thumb" aria-hidden="true" />
              <input
                aria-label="Volumen"
                type="range"
                min="0"
                max="100"
                value={isMuted ? 0 : volume}
                onChange={interactive ? handleVolumeChange : undefined}
                readOnly={!interactive}
                tabIndex={interactive ? undefined : -1}
              />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
