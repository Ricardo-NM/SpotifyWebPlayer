import { Play } from "lucide-react";
import { IconButton } from "./IconButton";
import { MarqueeText } from "./MarqueeText";
import { cn } from "../utils/classNames";

export function QueueTrackRow({
  itemIndex,
  queueTrack,
  rowRef,
  selectQueueTrack,
  isReturningToQueue,
  variant,
}) {
  return (
    <div
      className={cn("queue-row", isReturningToQueue && "is-returning-to-queue")}
      key={`${variant}-${queueTrack.title}`}
      ref={rowRef}
    >
      <button
        type="button"
        className="queue-track-main"
        onClick={() => selectQueueTrack(itemIndex)}
        aria-label={`Seleccionar ${queueTrack.title} de ${queueTrack.artist}`}
      >
        <img
          src={queueTrack.image}
          alt={`Portada de ${queueTrack.title}`}
          loading="lazy"
        />
        <span className="queue-track-copy">
          <MarqueeText as="strong" enabled={false}>
            {queueTrack.title}
          </MarqueeText>
          <MarqueeText as="small" enabled={false}>
            {queueTrack.artist}
          </MarqueeText>
        </span>
      </button>
      <IconButton
        className="queue-play-button"
        label={`Reproducir ${queueTrack.title}`}
        onClick={() => selectQueueTrack(itemIndex)}
      >
        <Play size={16} fill="currentColor" />
      </IconButton>
    </div>
  );
}
