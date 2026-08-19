import { DeveloperCredit } from "./components/DeveloperCredit";
import { FavoriteToast } from "./components/FavoriteToast";
import { GithubStarsButton } from "./components/GithubStarsButton";
import { PlayerDockContent } from "./components/PlayerDockContent";
import { PlayerStage } from "./components/PlayerStage";
import { QueuePanel } from "./components/QueuePanel";
import { usePlayerController } from "./hooks/usePlayerController";
import { cn } from "./utils/classNames";
import githubIconUrl from "../assets/svg/github.svg";

export function App() {
  const {
    backgroundStyle,
    closeQueue,
    controlDockRef,
    dockProps,
    favoriteToastId,
    formattedRepoStars,
    isChanging,
    isFavoriteToastClosing,
    isIntroAnimating,
    isMiniPlayerReturning,
    isMiniPlayerVisible,
    isPageLeaving,
    isQueueOpen,
    isTracksLoading,
    miniControlDockRef,
    playerLayoutRef,
    playOrder,
    queueCloseButtonRef,
    queueDockGhost,
    queueDockGhostRef,
    queuedTrackIndexes,
    queueGripProps,
    queuePanelRef,
    queueSheetHandleRef,
    selectQueueTrack,
    setCarouselCardRef,
    setQueueRowRef,
    track,
    trackIndex,
    tracks,
    transitionDirection,
    transitionTrack,
    transitionTrackIndex,
  } = usePlayerController();

  return (
    <main
      className={cn("player-shell", isPageLeaving && "is-page-leaving")}
      style={backgroundStyle}
    >
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grain" />
      {isTracksLoading ? (
        <div className="spotify-boot" role="status" aria-live="polite">
          <span className="spotify-boot-ring" aria-hidden="true" />
          <span>Conectando con Spotify</span>
        </div>
      ) : (
        <>
          <DeveloperCredit
            githubIconUrl={githubIconUrl}
            isIntroAnimating={isIntroAnimating}
          />
          <GithubStarsButton
            formattedRepoStars={formattedRepoStars}
            githubIconUrl={githubIconUrl}
            isIntroAnimating={isIntroAnimating}
            isInteractionLocked={isIntroAnimating}
          />
          <FavoriteToast
            isClosing={isFavoriteToastClosing}
            toastId={favoriteToastId}
          />

          <section
            className={cn(
              "player-layout",
              isQueueOpen && "is-queue-open",
              isMiniPlayerReturning && "is-restoring-player",
            )}
            ref={playerLayoutRef}
            aria-label="Reproductor web de música"
            aria-hidden={isQueueOpen}
            inert={isQueueOpen || isIntroAnimating}
          >
            <PlayerStage
              isChanging={isChanging}
              isIntroAnimating={isIntroAnimating}
              playOrder={playOrder}
              setCarouselCardRef={setCarouselCardRef}
              track={track}
              trackIndex={trackIndex}
              tracks={tracks}
              transitionDirection={transitionDirection}
              transitionTrack={transitionTrack}
              transitionTrackIndex={transitionTrackIndex}
            />

            <footer
              className={cn(
                "control-dock",
                isIntroAnimating && "is-player-intro",
              )}
              ref={controlDockRef}
            >
              <PlayerDockContent {...dockProps} />
            </footer>
          </section>

          <button
            type="button"
            className={cn("queue-scrim", isQueueOpen && "is-open")}
            aria-label="Cerrar cola de reproducción"
            aria-hidden={!isQueueOpen}
            tabIndex={isQueueOpen ? 0 : -1}
            onClick={closeQueue}
          />
          <button
            {...queueGripProps}
            className={cn(
              "mobile-queue-peek",
              isQueueOpen && "is-hidden",
              isIntroAnimating && "is-intro-entering",
            )}
            disabled={isIntroAnimating}
            tabIndex={isQueueOpen || isIntroAnimating ? -1 : 0}
          />
          <QueuePanel
            closeQueue={closeQueue}
            isQueueOpen={isQueueOpen}
            queueCloseButtonRef={queueCloseButtonRef}
            queuedTrackIndexes={queuedTrackIndexes}
            queueGripProps={queueGripProps}
            queuePanelRef={queuePanelRef}
            queueSheetHandleRef={queueSheetHandleRef}
            selectQueueTrack={selectQueueTrack}
            setQueueRowRef={setQueueRowRef}
            trackIndex={trackIndex}
            tracks={tracks}
            transitionTrackIndex={transitionTrackIndex}
          />
          {isMiniPlayerVisible && (
            <footer
              className={cn(
                "control-dock mini-control-dock",
                isQueueOpen && "is-open",
              )}
              ref={miniControlDockRef}
              aria-label="Mini reproductor"
            >
              <PlayerDockContent {...dockProps} variant="mini" />
            </footer>
          )}
          {queueDockGhost && (
            <footer
              className="control-dock queue-dock-ghost"
              ref={queueDockGhostRef}
              aria-hidden="true"
              inert
              style={{
                left: `${queueDockGhost.targetBounds.left}px`,
                top: `${queueDockGhost.targetBounds.top}px`,
                width: `${queueDockGhost.targetBounds.width}px`,
                height: `${queueDockGhost.targetBounds.height}px`,
              }}
            >
              <PlayerDockContent {...dockProps} interactive={false} />
            </footer>
          )}
        </>
      )}
    </main>
  );
}
