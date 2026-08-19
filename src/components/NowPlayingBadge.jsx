import { Heart } from "lucide-react";
import { IconButton } from "./IconButton";
import { MarqueeText } from "./MarqueeText";
import { cn } from "../utils/classNames";

export function NowPlayingBadge({
  className = "",
  currentTime,
  interactive = true,
  isChanging,
  isFavoriteBursting,
  isTrackLiked,
  progress,
  progressPercent,
  setProgress,
  showFavorite = true,
  toggleFavorite,
  track,
  transitionTrack,
}) {
  return (
    <div
      className={cn("now-playing-badge", className)}
      aria-label={`Reproduciendo ${track.title} de ${track.artist}`}
    >
      <div className="badge-cover-stack">
        <img
          className={cn("badge-cover", isChanging && "is-changing")}
          src={track.image}
          alt={`Portada de ${track.title}`}
        />
        {transitionTrack && (
          <img
            className="badge-cover badge-cover-next"
            src={transitionTrack.image}
            alt=""
            aria-hidden="true"
          />
        )}
      </div>
      <div className="badge-copy-stack">
        <div className={cn("badge-copy", isChanging && "is-changing")}>
          <MarqueeText as="strong">{track.title}</MarqueeText>
          <MarqueeText>{track.artist}</MarqueeText>
        </div>
        {transitionTrack && (
          <div className="badge-copy badge-copy-next">
            <MarqueeText as="strong">{transitionTrack.title}</MarqueeText>
            <MarqueeText>{transitionTrack.artist}</MarqueeText>
          </div>
        )}
      </div>
      <div className="badge-tools">
        {showFavorite && (
          <IconButton
            className={cn(
              "favorite-button",
              isFavoriteBursting && "is-bursting",
            )}
            label={isTrackLiked ? "Quitar de favoritos" : "Añadir a favoritos"}
            active={isTrackLiked}
            onClick={interactive ? toggleFavorite : undefined}
          >
            <span
              className="favorite-heart"
              style={{ "--favorite-clip": isTrackLiked ? "0%" : "100%" }}
              aria-hidden="true"
            >
              <span className="favorite-heart-icon">
                <Heart
                  className="favorite-heart-outline"
                  size={17}
                  fill="none"
                />
                <Heart
                  className="favorite-heart-fill"
                  size={17}
                  fill="currentColor"
                />
              </span>
            </span>
          </IconButton>
        )}
      </div>
      <div className="badge-progress">
        <span className="badge-time">{currentTime}</span>
        <span
          className="badge-progress-fill"
          style={{ "--progress": `${progressPercent}%` }}
          aria-hidden="true"
        />
        <input
          aria-label="Progreso de la canción"
          type="range"
          min="0"
          max={track.durationSeconds}
          value={progress}
          onChange={
            interactive
              ? (event) => setProgress(Number(event.target.value))
              : undefined
          }
          readOnly={!interactive}
          tabIndex={interactive ? undefined : -1}
        />
        <span className="badge-time">{track.duration}</span>
      </div>
    </div>
  );
}
