import { useEffect, useLayoutEffect, useRef } from "react";
import { prefersReducedMotion, shuffleFlipTiming } from "../utils/player";

export function useFlipAnimations({ playOrder, trackIndex, transitionTrackIndex }) {
  const carouselCardRefs = useRef(new Map());
  const queueRowRefs = useRef(new Map());
  const pendingShuffleFlipRef = useRef(null);
  const pendingQueueShuffleFlipRef = useRef(null);
  const shuffleFlipAnimationsRef = useRef([]);
  const queueShuffleFlipAnimationsRef = useRef([]);

  const setCarouselCardRef = (itemIndex) => (node) => {
    if (node) {
      carouselCardRefs.current.set(itemIndex, node);
      return;
    }

    carouselCardRefs.current.delete(itemIndex);
  };

  const setQueueRowRef = (itemIndex) => (node) => {
    if (node) {
      queueRowRefs.current.set(itemIndex, node);
      return;
    }

    queueRowRefs.current.delete(itemIndex);
  };

  const captureCarouselCardPositions = () => {
    const positions = new Map();

    carouselCardRefs.current.forEach((element, itemIndex) => {
      if (!element.isConnected) return;

      const bounds = element.getBoundingClientRect();
      const styles = window.getComputedStyle(element);
      positions.set(itemIndex, {
        centerX: bounds.left + bounds.width / 2,
        centerY: bounds.top + bounds.height / 2,
        width: bounds.width,
        height: bounds.height,
        opacity: styles.opacity,
      });
      element.style.transition = "none";
    });

    pendingShuffleFlipRef.current = positions;
  };

  const captureQueueRowPositions = () => {
    const positions = new Map();

    queueRowRefs.current.forEach((element, itemIndex) => {
      if (!element.isConnected) return;

      const bounds = element.getBoundingClientRect();
      if (bounds.width === 0 && bounds.height === 0) return;

      const styles = window.getComputedStyle(element);
      positions.set(itemIndex, {
        top: bounds.top,
        opacity: styles.opacity,
      });
      element.style.transition = "none";
    });

    pendingQueueShuffleFlipRef.current = positions;
  };

  useLayoutEffect(() => {
    const previousPositions = pendingShuffleFlipRef.current;
    if (!previousPositions) return;

    pendingShuffleFlipRef.current = null;

    shuffleFlipAnimationsRef.current.forEach((animation) => animation.cancel());
    shuffleFlipAnimationsRef.current = [];

    if (prefersReducedMotion()) {
      carouselCardRefs.current.forEach((element, itemIndex) => {
        if (previousPositions.has(itemIndex)) element.style.transition = "";
      });
      queueRowRefs.current.forEach((element, itemIndex) => {
        if (pendingQueueShuffleFlipRef.current?.has(itemIndex)) {
          element.style.transition = "";
        }
      });
      pendingQueueShuffleFlipRef.current = null;
      return;
    }

    carouselCardRefs.current.forEach((element, itemIndex) => {
      const previousPosition = previousPositions.get(itemIndex);
      if (!previousPosition || !element.isConnected) return;

      const currentBounds = element.getBoundingClientRect();
      const currentCenterX = currentBounds.left + currentBounds.width / 2;
      const currentCenterY = currentBounds.top + currentBounds.height / 2;
      const deltaX = previousPosition.centerX - currentCenterX;
      const deltaY = previousPosition.centerY - currentCenterY;
      const scaleX = previousPosition.width / Math.max(currentBounds.width, 1);
      const scaleY = previousPosition.height / Math.max(currentBounds.height, 1);

      if (
        Math.abs(deltaX) < 0.5 &&
        Math.abs(deltaY) < 0.5 &&
        Math.abs(scaleX - 1) < 0.01 &&
        Math.abs(scaleY - 1) < 0.01
      ) {
        element.style.transition = "";
        return;
      }

      const currentStyles = window.getComputedStyle(element);
      const finalTransform =
        currentStyles.transform === "none" ? "" : currentStyles.transform;
      const invertedTransform = `translate(${deltaX}px, ${deltaY}px) scale(${scaleX}, ${scaleY}) ${finalTransform}`;

      const animation = element.animate(
        [
          {
            opacity: previousPosition.opacity,
            transform: invertedTransform,
          },
          {
            opacity: currentStyles.opacity,
            transform: finalTransform || "none",
          },
        ],
        shuffleFlipTiming,
      );

      shuffleFlipAnimationsRef.current.push(animation);
      animation.finished
        .catch(() => {})
        .finally(() => {
          if (shuffleFlipAnimationsRef.current.includes(animation)) {
            element.style.transition = "";
            animation.cancel();
            shuffleFlipAnimationsRef.current =
              shuffleFlipAnimationsRef.current.filter(
                (activeAnimation) => activeAnimation !== animation,
              );
          }
        });
    });

    const previousQueuePositions = pendingQueueShuffleFlipRef.current;
    pendingQueueShuffleFlipRef.current = null;

    queueShuffleFlipAnimationsRef.current.forEach((animation) =>
      animation.cancel(),
    );
    queueShuffleFlipAnimationsRef.current = [];

    if (!previousQueuePositions) return;

    queueRowRefs.current.forEach((element, itemIndex) => {
      const previousPosition = previousQueuePositions.get(itemIndex);
      if (!previousPosition || !element.isConnected) return;

      const currentBounds = element.getBoundingClientRect();
      if (currentBounds.width === 0 && currentBounds.height === 0) {
        element.style.transition = "";
        return;
      }

      const deltaY = previousPosition.top - currentBounds.top;

      if (Math.abs(deltaY) < 0.5) {
        element.style.transition = "";
        return;
      }

      const currentStyles = window.getComputedStyle(element);
      const animation = element.animate(
        [
          {
            opacity: previousPosition.opacity,
            transform: `translateY(${deltaY}px)`,
          },
          {
            opacity: currentStyles.opacity,
            transform: "translateY(0)",
          },
        ],
        shuffleFlipTiming,
      );

      queueShuffleFlipAnimationsRef.current.push(animation);
      animation.finished
        .catch(() => {})
        .finally(() => {
          if (queueShuffleFlipAnimationsRef.current.includes(animation)) {
            element.style.transition = "";
            animation.cancel();
            queueShuffleFlipAnimationsRef.current =
              queueShuffleFlipAnimationsRef.current.filter(
                (activeAnimation) => activeAnimation !== animation,
              );
          }
        });
    });
  }, [playOrder, transitionTrackIndex, trackIndex]);

  useEffect(
    () => () => {
      shuffleFlipAnimationsRef.current.forEach((animation) =>
        animation.cancel(),
      );
      queueShuffleFlipAnimationsRef.current.forEach((animation) =>
        animation.cancel(),
      );
    },
    [],
  );

  return {
    captureCarouselCardPositions,
    captureQueueRowPositions,
    setCarouselCardRef,
    setQueueRowRef,
  };
}
