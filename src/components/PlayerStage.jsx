import { AlbumCarousel } from "./AlbumCarousel";
import { cn } from "../utils/classNames";

export function PlayerStage({
  isChanging,
  isIntroAnimating,
  playOrder,
  setCarouselCardRef,
  track,
  trackIndex,
  tracks,
  transitionDirection,
  transitionTrack,
  transitionTrackIndex,
}) {
  return (
    <div className="stage">
      <div
        className={cn("backdrop-cover", isChanging && "is-changing")}
        style={{ backgroundImage: `url(${track.image})` }}
      />
      {transitionTrack && (
        <div
          className="backdrop-cover backdrop-cover-next"
          style={{ backgroundImage: `url(${transitionTrack.image})` }}
        />
      )}
      <div className="stage-glow" />

      <div className="album-carousel-stack" aria-hidden="true">
        <AlbumCarousel
          carouselTrackIndex={transitionTrackIndex ?? trackIndex}
          className={isIntroAnimating ? "is-intro-entering" : ""}
          playOrder={playOrder}
          setCarouselCardRef={setCarouselCardRef}
          trackIndex={trackIndex}
          tracks={tracks}
          transitionDirection={transitionDirection}
          transitionTrackIndex={transitionTrackIndex}
        />
      </div>
    </div>
  );
}
