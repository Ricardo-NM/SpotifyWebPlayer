import { X } from "lucide-react";
import { IconButton } from "./IconButton";
import { QueueTrackRow } from "./QueueTrackRow";
import { cn } from "../utils/classNames";

function QueueCount({ count }) {
  return count === 1 ? "1 canción en cola" : `${count} canciones en cola`;
}

export function QueuePanel({
  closeQueue,
  isQueueOpen,
  queueCloseButtonRef,
  queuedTrackIndexes,
  queueGripProps,
  queuePanelRef,
  queueSheetHandleRef,
  selectQueueTrack,
  setQueueRowRef,
  trackIndex,
  tracks,
  transitionTrackIndex,
}) {
  const renderTrackRows = (variant) =>
    queuedTrackIndexes.map((itemIndex) => {
      const queueTrack = tracks[itemIndex];
      const isReturningToQueue =
        transitionTrackIndex !== null && itemIndex === trackIndex;

      return (
        <QueueTrackRow
          itemIndex={itemIndex}
          isReturningToQueue={isReturningToQueue}
          key={`${variant}-${queueTrack.title}`}
          queueTrack={queueTrack}
          rowRef={setQueueRowRef(`${variant}-${itemIndex}`)}
          selectQueueTrack={selectQueueTrack}
          variant={variant}
        />
      );
    });

  return (
    <aside
      className={cn("queue-panel", isQueueOpen && "is-open")}
      ref={queuePanelRef}
      aria-label="Cola de reproducción"
      aria-hidden={!isQueueOpen}
      inert={!isQueueOpen}
      tabIndex={-1}
    >
      <button
        {...queueGripProps}
        ref={queueSheetHandleRef}
        className="mobile-queue-sheet-handle"
        tabIndex={isQueueOpen ? 0 : -1}
      />
      <div className="queue-header">
        <div>
          <h2>A continuación</h2>
          <span>
            <QueueCount count={queuedTrackIndexes.length} />
          </span>
        </div>
        <IconButton
          label="Cerrar cola de reproducción"
          buttonRef={queueCloseButtonRef}
          onClick={closeQueue}
        >
          <X size={20} />
        </IconButton>
      </div>
      <div className="queue-list queue-list-desktop">
        {renderTrackRows("desktop")}
      </div>
      <div className="mobile-queue-list-meta">
        <span>A continuación</span>
        <span>
          <QueueCount count={queuedTrackIndexes.length} />
        </span>
      </div>
      <div className="queue-list queue-list-mobile">
        {renderTrackRows("mobile")}
      </div>
    </aside>
  );
}
