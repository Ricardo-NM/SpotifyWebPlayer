import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  blurCurrentFocus,
  focusWithoutScroll,
  getPlainBounds,
  isMobileQueueViewport,
  prefersReducedMotion,
  queueDockFlipTiming,
} from "../utils/player";

export function useQueueControls({ setIsIntroAnimating }) {
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isMiniPlayerVisible, setIsMiniPlayerVisible] = useState(false);
  const [isMiniPlayerReturning, setIsMiniPlayerReturning] = useState(false);
  const [queueDockGhost, setQueueDockGhost] = useState(null);
  const playerLayoutRef = useRef(null);
  const queuePanelRef = useRef(null);
  const queueCloseButtonRef = useRef(null);
  const queueSheetHandleRef = useRef(null);
  const controlDockRef = useRef(null);
  const miniControlDockRef = useRef(null);
  const queueDockGhostRef = useRef(null);
  const lastQueueTriggerRef = useRef(null);
  const shouldFocusQueueRef = useRef(false);
  const shouldRestorePlayerFocusRef = useRef(false);
  const pendingQueueDockFlipRef = useRef(null);
  const queueDockFlipAnimationRef = useRef(null);
  const queueGripDragRef = useRef({
    pointerId: null,
    startY: 0,
    hasMoved: false,
  });

  const openQueue = useCallback(
    (event) => {
      if (event?.currentTarget instanceof HTMLElement) {
        lastQueueTriggerRef.current = event.currentTarget;
      }

      blurCurrentFocus();
      shouldFocusQueueRef.current = true;
      shouldRestorePlayerFocusRef.current = false;
      setIsIntroAnimating(false);

      if (controlDockRef.current?.isConnected) {
        pendingQueueDockFlipRef.current = {
          direction: "open",
          bounds: getPlainBounds(controlDockRef.current.getBoundingClientRect()),
        };
      } else {
        pendingQueueDockFlipRef.current = null;
      }

      queueDockFlipAnimationRef.current?.cancel();
      setQueueDockGhost(null);
      setIsMiniPlayerReturning(false);
      setIsMiniPlayerVisible(true);
      setIsQueueOpen(true);
    },
    [setIsIntroAnimating],
  );

  const closeQueue = useCallback(() => {
    blurCurrentFocus();
    shouldFocusQueueRef.current = false;
    shouldRestorePlayerFocusRef.current = true;

    const miniBounds = miniControlDockRef.current?.isConnected
      ? getPlainBounds(miniControlDockRef.current.getBoundingClientRect())
      : null;
    const targetBounds = controlDockRef.current?.isConnected
      ? getPlainBounds(controlDockRef.current.getBoundingClientRect())
      : null;

    queueDockFlipAnimationRef.current?.cancel();

    if (miniBounds && targetBounds) {
      setQueueDockGhost({
        sourceBounds: miniBounds,
        targetBounds,
      });
      setIsMiniPlayerReturning(true);
    } else {
      setIsMiniPlayerReturning(false);
      setQueueDockGhost(null);
    }

    pendingQueueDockFlipRef.current = null;
    setIsMiniPlayerVisible(false);
    setIsQueueOpen(false);
  }, []);

  const toggleQueue = (event) => {
    if (isQueueOpen) {
      closeQueue();
      return;
    }

    openQueue(event);
  };

  const beginQueueGripGesture = (event) => {
    if (!isMobileQueueViewport()) return;

    queueGripDragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      hasMoved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const updateQueueGripGesture = (event) => {
    const dragState = queueGripDragRef.current;
    if (dragState.pointerId !== event.pointerId) return;

    if (Math.abs(event.clientY - dragState.startY) > 6) {
      dragState.hasMoved = true;
      event.preventDefault();
    }
  };

  const finishQueueGripGesture = (event) => {
    const dragState = queueGripDragRef.current;
    if (dragState.pointerId !== event.pointerId) return;

    event.currentTarget.releasePointerCapture?.(event.pointerId);

    const deltaY = event.clientY - dragState.startY;
    const shouldOpen = deltaY < -24;
    const shouldClose = deltaY > 24;
    const shouldToggle = !dragState.hasMoved;

    queueGripDragRef.current = {
      pointerId: null,
      startY: 0,
      hasMoved: false,
    };

    if (isQueueOpen) {
      if (shouldClose || shouldToggle) closeQueue();
      return;
    }

    if (shouldOpen || shouldToggle) openQueue(event);
  };

  const cancelQueueGripGesture = (event) => {
    if (queueGripDragRef.current.pointerId !== event.pointerId) return;
    queueGripDragRef.current = {
      pointerId: null,
      startY: 0,
      hasMoved: false,
    };
  };

  const handleQueueGripKeyDown = (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggleQueue(event);
  };

  const queueGripProps = {
    type: "button",
    "aria-label": isQueueOpen
      ? "Cerrar cola de reproducción"
      : "Abrir cola de reproducción",
    "aria-expanded": isQueueOpen,
    onPointerDown: beginQueueGripGesture,
    onPointerMove: updateQueueGripGesture,
    onPointerUp: finishQueueGripGesture,
    onPointerCancel: cancelQueueGripGesture,
    onKeyDown: handleQueueGripKeyDown,
  };

  useLayoutEffect(() => {
    const pendingQueueDockFlip = pendingQueueDockFlipRef.current;
    const miniDock = miniControlDockRef.current;
    if (!pendingQueueDockFlip || pendingQueueDockFlip.direction !== "open") {
      return;
    }
    if (!miniDock) return;

    pendingQueueDockFlipRef.current = null;
    queueDockFlipAnimationRef.current?.cancel();

    if (prefersReducedMotion()) return;

    const miniBounds = miniDock.getBoundingClientRect();
    const targetBounds = miniBounds;
    const sourceBounds = pendingQueueDockFlip.bounds;

    if (!targetBounds) {
      setIsMiniPlayerVisible(false);
      setIsMiniPlayerReturning(false);
      return;
    }

    const deltaX =
      sourceBounds.left +
      sourceBounds.width / 2 -
      (targetBounds.left + targetBounds.width / 2);
    const deltaY =
      sourceBounds.top +
      sourceBounds.height / 2 -
      (targetBounds.top + targetBounds.height / 2);
    const scaleX = sourceBounds.width / Math.max(targetBounds.width, 1);
    const scaleY = sourceBounds.height / Math.max(targetBounds.height, 1);
    const scaleStart = isMobileQueueViewport()
      ? "scale(1)"
      : `scale(${scaleX}, ${scaleY})`;

    const openKeyframes = [
      {
        opacity: 0,
        transform: `translate(${deltaX}px, ${deltaY}px) ${scaleStart}`,
      },
      {
        opacity: 1,
        transform: "translate(0, 0) scale(1)",
      },
    ];

    const animation = miniDock.animate(openKeyframes, queueDockFlipTiming);

    queueDockFlipAnimationRef.current = animation;
    animation.finished
      .catch(() => {})
      .finally(() => {
        if (queueDockFlipAnimationRef.current !== animation) return;

        queueDockFlipAnimationRef.current = null;
      });
  }, [isMiniPlayerVisible]);

  useLayoutEffect(() => {
    const ghost = queueDockGhostRef.current;
    if (!queueDockGhost || !ghost) return;

    queueDockFlipAnimationRef.current?.cancel();

    if (prefersReducedMotion()) {
      setQueueDockGhost(null);
      setIsMiniPlayerReturning(false);
      return;
    }

    const { sourceBounds, targetBounds } = queueDockGhost;
    const deltaX =
      sourceBounds.left +
      sourceBounds.width / 2 -
      (targetBounds.left + targetBounds.width / 2);
    const deltaY =
      sourceBounds.top +
      sourceBounds.height / 2 -
      (targetBounds.top + targetBounds.height / 2);
    const scaleX = sourceBounds.width / Math.max(targetBounds.width, 1);
    const scaleY = sourceBounds.height / Math.max(targetBounds.height, 1);
    const scaleStart = isMobileQueueViewport()
      ? "scale(1)"
      : `scale(${scaleX}, ${scaleY})`;

    const animation = ghost.animate(
      [
        {
          opacity: 1,
          transform: `translate(${deltaX}px, ${deltaY}px) ${scaleStart}`,
        },
        {
          opacity: 1,
          transform: "translate(0, 0) scale(1)",
        },
      ],
      { ...queueDockFlipTiming, fill: "both" },
    );

    queueDockFlipAnimationRef.current = animation;
    animation.finished
      .catch(() => {})
      .finally(() => {
        if (queueDockFlipAnimationRef.current !== animation) return;

        queueDockFlipAnimationRef.current = null;
        setQueueDockGhost(null);
        setIsMiniPlayerReturning(false);
      });
  }, [queueDockGhost]);

  useEffect(
    () => () => {
      queueDockFlipAnimationRef.current?.cancel();
    },
    [],
  );

  useEffect(() => {
    document.body.classList.toggle("queue-open", isQueueOpen);
    return () => document.body.classList.remove("queue-open");
  }, [isQueueOpen]);

  useLayoutEffect(() => {
    if (isQueueOpen && shouldFocusQueueRef.current) {
      const focusTarget = isMobileQueueViewport()
        ? queueSheetHandleRef.current
        : queueCloseButtonRef.current;

      focusWithoutScroll(focusTarget ?? queuePanelRef.current);
      shouldFocusQueueRef.current = false;
      return;
    }

    if (!isQueueOpen && shouldRestorePlayerFocusRef.current) {
      const fallbackQueueButton =
        controlDockRef.current?.querySelector(".queue-action");
      const queueTrigger = lastQueueTriggerRef.current;
      const restoreTarget =
        queueTrigger?.isConnected && !queueTrigger.closest("[inert]")
          ? queueTrigger
          : fallbackQueueButton;

      if (restoreTarget instanceof HTMLElement) {
        focusWithoutScroll(restoreTarget);
      }

      shouldRestorePlayerFocusRef.current = false;
    }
  }, [isQueueOpen]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") closeQueue();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [closeQueue]);

  return {
    closeQueue,
    controlDockRef,
    isMiniPlayerReturning,
    isMiniPlayerVisible,
    isQueueOpen,
    miniControlDockRef,
    playerLayoutRef,
    queueCloseButtonRef,
    queueDockGhost,
    queueDockGhostRef,
    queueGripProps,
    queuePanelRef,
    queueSheetHandleRef,
    toggleQueue,
  };
}
