import { MarqueeText } from "./MarqueeText";
import { cn } from "../utils/classNames";

export function AlbumCarousel({
  carouselTrackIndex,
  className = "",
  playOrder,
  setCarouselCardRef,
  trackIndex,
  tracks,
  transitionDirection,
  transitionTrackIndex,
}) {
  const carouselOrderPosition = playOrder.indexOf(carouselTrackIndex);
  const isTransitioning = transitionTrackIndex !== null;
  const exitOffset = transitionDirection === 1 ? -2 : 2;
  const enteringOffset = transitionDirection * 2;
  const exitItemIndex = isTransitioning
    ? playOrder[
        (playOrder.indexOf(trackIndex) + exitOffset + tracks.length) %
          tracks.length
      ]
    : null;

  const renderCard = (itemIndex, offset, key, extraClass = "") => {
    const item = tracks[itemIndex];
    if (!item) return null;

    const isEdgeEntering =
      isTransitioning &&
      offset === enteringOffset &&
      itemIndex === exitItemIndex;
    const cardKey = isEdgeEntering
      ? `${itemIndex}-${offset}-edge-enter`
      : `${key}-${offset}`;
    const position = offset === 0 ? "center" : offset < 0 ? "left" : "right";
    const transitionDirectionName =
      transitionDirection === 1 ? "forward" : "backward";

    return (
      <div
        className={cn(
          "album-card",
          `card-${position}`,
          `card-${Math.abs(offset)}`,
          isEdgeEntering && `edge-card-enter edge-card-enter-${transitionDirectionName}`,
          extraClass,
        )}
        key={cardKey}
        ref={extraClass ? undefined : setCarouselCardRef(itemIndex)}
      >
        <span
          className="album-art"
          style={{
            backgroundImage: `url(${item.image})`,
            backgroundColor: item.color,
          }}
        />
        <span
          className="album-caption"
          style={{ "--card-image": `url(${item.image})` }}
        >
          <MarqueeText
            as="strong"
            enabled={
              offset === 0 && itemIndex === (transitionTrackIndex ?? trackIndex)
            }
          >
            {item.title}
          </MarqueeText>
          <MarqueeText
            as="small"
            enabled={
              offset === 0 && itemIndex === (transitionTrackIndex ?? trackIndex)
            }
          >
            {item.artist}
          </MarqueeText>
        </span>
      </div>
    );
  };

  return (
    <div className={cn("album-carousel", className)}>
      {[-2, -1, 0, 1, 2].map((offset) => {
        const itemIndex =
          playOrder[
            (carouselOrderPosition + offset + tracks.length) % tracks.length
          ];
        return renderCard(itemIndex, offset, itemIndex);
      })}
      {isTransitioning &&
        renderCard(
          exitItemIndex,
          exitOffset,
          `edge-exit-${exitItemIndex}`,
          `edge-card-exit edge-card-exit-${
            transitionDirection === 1 ? "forward" : "backward"
          }`,
        )}
    </div>
  );
}
