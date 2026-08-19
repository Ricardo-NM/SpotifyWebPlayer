import {
  StrictMode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Heart,
  ListMusic,
  Pause,
  Play,
  Radio,
  Shuffle,
  SkipBack,
  SkipForward,
  Star,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import "./style.css";
import charlesAnsSmileCover from "../assets/albumCovers/Charles Ans - Smile.jpg";
import illeniumAwakeCover from "../assets/albumCovers/ILLENIUM - Awake.jpg";
import juniorHContingenteCover from "../assets/albumCovers/Junior H - CONTINGENTE.jpg";
import ramsterdamCover from "../assets/albumCovers/RAM - RAMsterdam.jpg";
import rufusBloomCover from "../assets/albumCovers/RÜFÜS DU SOL - Bloom.jpg";
import starboyCover from "../assets/albumCovers/The Weeknd - Starboy.jpg";
import githubIconUrl from "../assets/svg/github.svg";

const githubRepoUrl = "https://github.com/Ricardo-NM/WebPlayer";
const githubRepoApiUrl = "https://api.github.com/repos/Ricardo-NM/WebPlayer";

const tracks = [
  {
    title: "Starboy",
    artist: "The Weeknd, Daft Punk",
    duration: "3:50",
    durationSeconds: 230,
    image: starboyCover,
    color: "#1f0d12",
    tint: "rgba(188, 32, 52, .48)",
    accent: "#ff4657",
  },
  {
    title: "COLOGNE",
    artist: "Junior H, Ovi",
    duration: "3:45",
    durationSeconds: 225,
    image: juniorHContingenteCover,
    color: "#172717",
    tint: "rgba(63, 112, 66, .5)",
    accent: "#8abf6f",
  },
  {
    title: "Esta Noche",
    artist: "Charles Ans",
    duration: "3:12",
    durationSeconds: 192,
    image: charlesAnsSmileCover,
    color: "#7c6132",
    tint: "rgba(189, 141, 65, .48)",
    accent: "#e8c36f",
  },
  {
    title: "Innerbloom",
    artist: "RÜFÜS DU SOL",
    duration: "9:38",
    durationSeconds: 578,
    image: rufusBloomCover,
    color: "#836b44",
    tint: "rgba(214, 167, 92, .45)",
    accent: "#e3ad66",
  },
  {
    title: "RAMsterdam - Jorn van Deynhoven Remix",
    artist: "RAM, Jorn van Deynhoven",
    duration: "7:35",
    durationSeconds: 455,
    image: ramsterdamCover,
    color: "#5d0a43",
    tint: "rgba(226, 20, 151, .48)",
    accent: "#ff2fb3",
  },
  {
    title: "Needed You",
    artist: "ILLENIUM, Dia Frampton",
    duration: "5:05",
    durationSeconds: 305,
    image: illeniumAwakeCover,
    color: "#5b2d1f",
    tint: "rgba(226, 112, 54, .48)",
    accent: "#ff8a4c",
  },
];

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
}

function shuffleItems(items) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[randomIndex]] = [
      shuffled[randomIndex],
      shuffled[index],
    ];
  }
  return shuffled;
}

const shuffleFlipTiming = {
  duration: 460,
  easing: "cubic-bezier(.22, .8, .2, 1)",
};

const queueDockFlipTiming = {
  duration: 420,
  easing: "cubic-bezier(.22, .8, .2, 1)",
};

const pageExitFadeDuration = 180;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isMobileQueueViewport() {
  return window.matchMedia("(max-width: 640px)").matches;
}

function blurCurrentFocus() {
  const activeElement = document.activeElement;
  if (activeElement instanceof HTMLElement && activeElement !== document.body) {
    activeElement.blur();
  }
}

function focusWithoutScroll(element) {
  element?.focus({ preventScroll: true });
}

function getPlainBounds(bounds) {
  return {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height,
  };
}

function IconButton({
  label,
  active = false,
  className = "",
  children,
  buttonRef,
  onClick,
}) {
  return (
    <button
      type="button"
      ref={buttonRef}
      className={`icon-button ${active ? "is-active" : ""} ${className}`}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function MarqueeText({
  as: Component = "span",
  children,
  className = "",
  enabled = true,
}) {
  const containerRef = useRef(null);
  const contentRef = useRef(null);
  const [marqueeMetrics, setMarqueeMetrics] = useState({
    distance: 0,
    isOverflowing: false,
  });
  const text = String(children ?? "");

  useLayoutEffect(() => {
    const container = containerRef.current;
    const content = contentRef.current;
    if (!container || !content) return undefined;

    const measureOverflow = () => {
      const distance = Math.ceil(content.scrollWidth);
      const isOverflowing = enabled && distance > container.clientWidth + 1;

      setMarqueeMetrics((currentMetrics) => {
        if (
          currentMetrics.distance === distance &&
          currentMetrics.isOverflowing === isOverflowing
        ) {
          return currentMetrics;
        }

        return { distance, isOverflowing };
      });
    };

    measureOverflow();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureOverflow);
      return () => window.removeEventListener("resize", measureOverflow);
    }

    const resizeObserver = new ResizeObserver(measureOverflow);
    resizeObserver.observe(container);
    resizeObserver.observe(content);

    return () => resizeObserver.disconnect();
  }, [enabled, text]);

  const duration = Math.max(6, Math.min(14, marqueeMetrics.distance / 24));

  return (
    <Component
      className={`marquee-text ${marqueeMetrics.isOverflowing ? "is-overflowing" : ""} ${className}`}
      ref={containerRef}
      title={text}
    >
      <span
        className="marquee-track"
        style={{
          "--marquee-distance": `${marqueeMetrics.distance}px`,
          "--marquee-duration": `${duration}s`,
        }}
      >
        <span className="marquee-content" ref={contentRef}>
          {children}
        </span>
        {marqueeMetrics.isOverflowing && (
          <span className="marquee-content marquee-copy" aria-hidden="true">
            {children}
          </span>
        )}
      </span>
    </Component>
  );
}

function AnimatedCreditText({ text, startIndex = 0 }) {
  return (
    <span className="signature-text" aria-hidden="true">
      {[...text].map((character, index) => (
        <span
          className="signature-char"
          key={`${character}-${index}`}
          style={{ "--char-index": startIndex + index }}
        >
          {character}
        </span>
      ))}
    </span>
  );
}

function App() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [likedTrackIndexes, setLikedTrackIndexes] = useState(() => new Set());
  const [favoriteBurstTrackIndex, setFavoriteBurstTrackIndex] = useState(null);
  const [favoriteToastId, setFavoriteToastId] = useState(0);
  const [isFavoriteToastClosing, setIsFavoriteToastClosing] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [isMiniPlayerVisible, setIsMiniPlayerVisible] = useState(false);
  const [isMiniPlayerReturning, setIsMiniPlayerReturning] = useState(false);
  const [queueDockGhost, setQueueDockGhost] = useState(null);
  const [progress, setProgress] = useState(128);
  const [volume, setVolume] = useState(72);
  const [playOrder, setPlayOrder] = useState(() =>
    tracks.map((_, index) => index),
  );
  const [isChanging, setIsChanging] = useState(false);
  const [transitionTrackIndex, setTransitionTrackIndex] = useState(null);
  const [transitionDirection, setTransitionDirection] = useState(1);
  const [isIntroAnimating, setIsIntroAnimating] = useState(true);
  const [isPageLeaving, setIsPageLeaving] = useState(false);
  const [repoStars, setRepoStars] = useState(0);
  const carouselCardRefs = useRef(new Map());
  const queueRowRefs = useRef(new Map());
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
  const favoriteToastTimeoutRef = useRef(null);
  const favoriteToastExitTimeoutRef = useRef(null);
  const favoriteToastVisibleRef = useRef(false);
  const pendingShuffleFlipRef = useRef(null);
  const pendingQueueShuffleFlipRef = useRef(null);
  const shuffleFlipAnimationsRef = useRef([]);
  const queueShuffleFlipAnimationsRef = useRef([]);
  const pendingQueueDockFlipRef = useRef(null);
  const queueDockFlipAnimationRef = useRef(null);
  const queueGripDragRef = useRef({
    pointerId: null,
    startY: 0,
    hasMoved: false,
  });

  const track = tracks[trackIndex];
  const transitionTrack =
    transitionTrackIndex === null ? null : tracks[transitionTrackIndex];
  const visualTrack = transitionTrack ?? track;
  const currentTime = formatTime(progress);
  const progressPercent = Math.min(
    (progress / track.durationSeconds) * 100,
    100,
  );
  const currentOrderPosition = playOrder.indexOf(trackIndex);
  const activeQueueTrackIndex = transitionTrackIndex ?? trackIndex;
  const mobileQueueTrackIndexes = useMemo(() => {
    const activeOrderPosition = playOrder.indexOf(activeQueueTrackIndex);

    if (activeOrderPosition === -1) {
      return playOrder.filter((itemIndex) => itemIndex !== activeQueueTrackIndex);
    }

    return Array.from({ length: tracks.length - 1 }, (_, index) => {
      const queueOffset = index + 1;
      return playOrder[(activeOrderPosition + queueOffset) % tracks.length];
    });
  }, [activeQueueTrackIndex, playOrder]);
  const favoriteTrackIndex = transitionTrackIndex ?? trackIndex;
  const isTrackLiked = likedTrackIndexes.has(favoriteTrackIndex);
  const isFavoriteBursting = favoriteBurstTrackIndex === favoriteTrackIndex;
  const creditPrefix = "Desarrollado por";
  const creditName = "Ricardo-NM";
  const creditIconIndex = creditPrefix.length;
  const creditNameStartIndex = creditIconIndex + 1;

  const backgroundStyle = useMemo(
    () => ({
      "--cover-image": `url(${visualTrack.image})`,
      "--track-color": visualTrack.color,
      "--track-tint": visualTrack.tint,
      "--track-accent": visualTrack.accent,
    }),
    [visualTrack],
  );
  const formattedRepoStars = useMemo(
    () => new Intl.NumberFormat("en-US").format(repoStars),
    [repoStars],
  );

  useEffect(() => {
    const controller = new AbortController();

    fetch(githubRepoApiUrl, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("No se pudo cargar GitHub");
        return response.json();
      })
      .then((repo) => {
        if (typeof repo.stargazers_count === "number") {
          setRepoStars(repo.stargazers_count);
        }
      })
      .catch((error) => {
        if (error.name !== "AbortError") {
          console.warn(error);
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setIsIntroAnimating(false);
      return undefined;
    }

    const introTimeout = window.setTimeout(() => {
      setIsIntroAnimating(false);
    }, 2850);

    return () => window.clearTimeout(introTimeout);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;

    let reloadTimeout = null;
    let isReloading = false;

    const startPageExit = () => {
      document.body.classList.add("is-page-leaving");
      setIsPageLeaving(true);
    };

    const resetPageExit = () => {
      document.body.classList.remove("is-page-leaving");
      setIsPageLeaving(false);
      isReloading = false;
    };

    const handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      const isReloadShortcut =
        event.key === "F5" ||
        ((event.ctrlKey || event.metaKey) && key === "r");

      if (!isReloadShortcut || event.altKey || isReloading) return;

      event.preventDefault();
      isReloading = true;
      startPageExit();

      reloadTimeout = window.setTimeout(() => {
        window.location.reload();
      }, pageExitFadeDuration);
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", startPageExit);
    window.addEventListener("pagehide", startPageExit);
    window.addEventListener("pageshow", resetPageExit);

    return () => {
      if (reloadTimeout !== null) window.clearTimeout(reloadTimeout);
      document.body.classList.remove("is-page-leaving");
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", startPageExit);
      window.removeEventListener("pagehide", startPageExit);
      window.removeEventListener("pageshow", resetPageExit);
    };
  }, []);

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
      const scaleY =
        previousPosition.height / Math.max(currentBounds.height, 1);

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
      queueDockFlipAnimationRef.current?.cancel();
    },
    [],
  );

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

  const removeFavoriteToast = () => {
    window.clearTimeout(favoriteToastTimeoutRef.current);
    window.clearTimeout(favoriteToastExitTimeoutRef.current);
    favoriteToastTimeoutRef.current = null;
    favoriteToastExitTimeoutRef.current = null;
    favoriteToastVisibleRef.current = false;
    setFavoriteToastId(0);
    setIsFavoriteToastClosing(false);
  };

  const closeFavoriteToast = () => {
    if (!favoriteToastVisibleRef.current) return;

    window.clearTimeout(favoriteToastTimeoutRef.current);
    window.clearTimeout(favoriteToastExitTimeoutRef.current);
    favoriteToastTimeoutRef.current = null;
    setIsFavoriteToastClosing(true);
    favoriteToastExitTimeoutRef.current = window.setTimeout(() => {
      removeFavoriteToast();
    }, 140);
  };

  const changeTrack = (nextIndex, direction = 1) => {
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
  };

  const toggleShuffle = () => {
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
  };

  const openQueue = useCallback((event) => {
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
  }, []);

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

  const nextTrack = () => {
    const nextIndex = isShuffling
      ? playOrder[(currentOrderPosition + 1) % tracks.length]
      : trackIndex + 1;
    changeTrack(nextIndex, 1);
  };

  const previousTrack = () => {
    const previousIndex = isShuffling
      ? playOrder[(currentOrderPosition - 1 + tracks.length) % tracks.length]
      : trackIndex - 1;
    changeTrack(previousIndex, -1);
  };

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
  }, [isPlaying, trackIndex, isShuffling, playOrder]);

  const handleVolumeChange = (event) => {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  };

  useEffect(() => {
    return () => {
      window.clearTimeout(favoriteToastTimeoutRef.current);
      window.clearTimeout(favoriteToastExitTimeoutRef.current);
    };
  }, []);

  const toggleFavorite = () => {
    const targetTrackIndex = favoriteTrackIndex;
    const nextLiked = !isTrackLiked;
    setLikedTrackIndexes((currentLikedTrackIndexes) => {
      const nextLikedTrackIndexes = new Set(currentLikedTrackIndexes);

      if (nextLiked) {
        nextLikedTrackIndexes.add(targetTrackIndex);
      } else {
        nextLikedTrackIndexes.delete(targetTrackIndex);
      }

      return nextLikedTrackIndexes;
    });
    setFavoriteBurstTrackIndex(nextLiked ? targetTrackIndex : null);

    if (nextLiked) {
      window.clearTimeout(favoriteToastTimeoutRef.current);
      window.clearTimeout(favoriteToastExitTimeoutRef.current);
      favoriteToastVisibleRef.current = true;
      setIsFavoriteToastClosing(false);
      setFavoriteToastId((currentToastId) => currentToastId + 1);
      favoriteToastTimeoutRef.current = window.setTimeout(() => {
        closeFavoriteToast();
      }, 1650);

      window.setTimeout(() => {
        setFavoriteBurstTrackIndex((currentBurstTrackIndex) =>
          currentBurstTrackIndex === targetTrackIndex
            ? null
            : currentBurstTrackIndex,
        );
      }, 620);
    } else {
      closeFavoriteToast();
    }
  };

  const selectQueueTrack = (nextIndex) => {
    if (nextIndex === trackIndex) {
      setIsPlaying((current) => !current);
    } else {
      changeTrack(nextIndex);
      setIsPlaying(true);
    }
    closeQueue();
  };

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

  const renderNowPlayingBadge = ({
    className = "",
    interactive = true,
    showFavorite = true,
  } = {}) => (
      <div
        className={`now-playing-badge ${className}`}
        aria-label={`Reproduciendo ${track.title} de ${track.artist}`}
      >
        <div className="badge-cover-stack">
          <img
            className={`badge-cover ${isChanging ? "is-changing" : ""}`}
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
          <div className={`badge-copy ${isChanging ? "is-changing" : ""}`}>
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
              className={`favorite-button ${isFavoriteBursting ? "is-bursting" : ""}`}
              label={
                isTrackLiked ? "Quitar de favoritos" : "Añadir a favoritos"
              }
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

  const renderPlayerDockContent = ({ interactive = true } = {}) => (
    <>
      <div
        className="control-column transport-column"
        aria-label="Controles de reproducción"
      >
        <IconButton
          className="transport-skip transport-previous"
          label="Canción anterior"
          onClick={interactive ? previousTrack : undefined}
        >
          <SkipBack size={22} fill="currentColor" />
        </IconButton>
        <button
          type="button"
          className="play-button"
          aria-label={isPlaying ? "Pausar" : "Reproducir"}
          onClick={interactive ? () => setIsPlaying(!isPlaying) : undefined}
        >
          {isPlaying ? (
            <Pause size={20} fill="currentColor" />
          ) : (
            <Play size={20} fill="currentColor" />
          )}
        </button>
        <IconButton
          className="transport-skip transport-next"
          label="Siguiente canción"
          onClick={interactive ? nextTrack : undefined}
        >
          <SkipForward size={22} fill="currentColor" />
        </IconButton>
      </div>

      {renderNowPlayingBadge({ interactive })}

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
          <Shuffle size={19} />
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
          <ListMusic size={19} />
        </IconButton>
        <div className="volume-control">
          <IconButton
            className="utility-action volume-action"
            label={isMuted ? "Activar sonido" : "Silenciar"}
            active={isMuted}
            onClick={
              interactive ? () => setIsMuted((current) => !current) : undefined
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
      </div>
    </>
  );

  const renderMiniPlayerControls = ({ interactive = true } = {}) => (
    <>
      {renderNowPlayingBadge({
        className: "mobile-mini-badge",
        interactive,
        showFavorite: false,
      })}

      <div
        className="control-column transport-column"
        aria-label="Controles de reproducción"
      >
        <IconButton
          className="transport-skip transport-previous"
          label="Canción anterior"
          onClick={interactive ? previousTrack : undefined}
        >
          <SkipBack size={19} fill="currentColor" />
        </IconButton>
        <button
          type="button"
          className="play-button"
          aria-label={isPlaying ? "Pausar" : "Reproducir"}
          onClick={interactive ? () => setIsPlaying(!isPlaying) : undefined}
        >
          {isPlaying ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
        </button>
        <IconButton
          className="transport-skip transport-next"
          label="Siguiente canción"
          onClick={interactive ? nextTrack : undefined}
        >
          <SkipForward size={19} fill="currentColor" />
        </IconButton>
      </div>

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
          <Shuffle size={17} />
        </IconButton>
        <IconButton
          className="utility-action queue-action"
          label="Cerrar cola de reproducción"
          active={isQueueOpen}
          onClick={interactive ? toggleQueue : undefined}
        >
          <ListMusic size={17} />
        </IconButton>
        <div className="volume-control">
          <IconButton
            className="utility-action volume-action"
            label={isMuted ? "Activar sonido" : "Silenciar"}
            active={isMuted}
            onClick={
              interactive ? () => setIsMuted((current) => !current) : undefined
            }
          >
            {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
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
      </div>
    </>
  );

  const renderAlbumCarousel = (carouselTrackIndex, className) => {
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
      const isEdgeEntering =
        isTransitioning &&
        offset === enteringOffset &&
        itemIndex === exitItemIndex;
      const cardKey = isEdgeEntering ? `${itemIndex}-edge-enter` : key;

      return (
        <div
          className={`album-card card-${offset === 0 ? "center" : offset < 0 ? "left" : "right"} card-${Math.abs(offset)} ${isEdgeEntering ? `edge-card-enter edge-card-enter-${transitionDirection === 1 ? "forward" : "backward"}` : ""} ${extraClass}`}
          key={cardKey}
          ref={extraClass ? undefined : setCarouselCardRef(itemIndex)}
        >
          <span
            className="album-art"
            style={{
              backgroundImage: `url(${item.image})`,
              backgroundColor: item.color,
            }}
          ></span>
          <span
            className="album-caption"
            style={{ "--card-image": `url(${item.image})` }}
          >
            <MarqueeText
              as="strong"
              enabled={
                offset === 0 &&
                itemIndex === (transitionTrackIndex ?? trackIndex)
              }
            >
              {item.title}
            </MarqueeText>
            <MarqueeText
              as="small"
              enabled={
                offset === 0 &&
                itemIndex === (transitionTrackIndex ?? trackIndex)
              }
            >
              {item.artist}
            </MarqueeText>
          </span>
        </div>
      );
    };

    return (
      <div className={`album-carousel ${className}`}>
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
            `edge-card-exit edge-card-exit-${transitionDirection === 1 ? "forward" : "backward"}`,
          )}
      </div>
    );
  };

  return (
    <main
      className={`player-shell ${isPageLeaving ? "is-page-leaving" : ""}`}
      style={backgroundStyle}
    >
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grain" />
      <div
        className={`developer-credit ${isIntroAnimating ? "is-signature-intro" : ""}`}
        aria-label="Desarrollado por GitHub Ricardo-NM"
      >
        <AnimatedCreditText text={creditPrefix} />
        <span
          className="signature-icon"
          style={{ "--char-index": creditIconIndex }}
          aria-hidden="true"
        >
          <img src={githubIconUrl} alt="" />
        </span>
        <AnimatedCreditText
          text={creditName}
          startIndex={creditNameStartIndex}
        />
      </div>
      <a
        className={`github-stars-button ${isIntroAnimating ? "is-github-stars-intro" : ""}`}
        href={githubRepoUrl}
        target="_blank"
        rel="noreferrer"
        aria-label={`Abrir repositorio WebPlayer en GitHub, ${formattedRepoStars} estrellas`}
      >
        <span className="github-stars-surface" aria-hidden="true" />
        <img className="github-stars-logo" src={githubIconUrl} alt="" />
        <Star className="github-star-icon" size={15} strokeWidth={2.3} />
        <span className="github-stars-count">{formattedRepoStars}</span>
      </a>
      {favoriteToastId > 0 && (
        <div
          className={`favorite-toast ${isFavoriteToastClosing ? "is-closing" : ""}`}
          key={favoriteToastId}
          role="status"
          aria-live="polite"
        >
          <span className="favorite-toast-heart" aria-hidden="true">
            <Heart
              className="favorite-toast-icon"
              size={16}
              fill="currentColor"
            />
          </span>
          <strong>Canción agregada a favoritas</strong>
        </div>
      )}

      <section
        className={`player-layout ${isQueueOpen ? "is-queue-open" : ""} ${isMiniPlayerReturning ? "is-restoring-player" : ""}`}
        ref={playerLayoutRef}
        aria-label="Reproductor de música Aurora"
        aria-hidden={isQueueOpen}
        inert={isQueueOpen}
      >
        <div className="stage">
          <div
            className={`backdrop-cover ${isChanging ? "is-changing" : ""}`}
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
            {renderAlbumCarousel(
              transitionTrackIndex ?? trackIndex,
              isIntroAnimating ? "is-intro-entering" : "",
            )}
          </div>
        </div>

        <footer
          className={`control-dock ${isIntroAnimating ? "is-player-intro" : ""}`}
          ref={controlDockRef}
        >
          {renderPlayerDockContent()}
        </footer>
      </section>

      <button
        type="button"
        className={`queue-scrim ${isQueueOpen ? "is-open" : ""}`}
        aria-label="Cerrar cola de reproducción"
        aria-hidden={!isQueueOpen}
        tabIndex={isQueueOpen ? 0 : -1}
        onClick={closeQueue}
      />
      <button
        {...queueGripProps}
        className={`mobile-queue-peek ${isQueueOpen ? "is-hidden" : ""} ${isIntroAnimating ? "is-intro-entering" : ""}`}
        tabIndex={isQueueOpen ? -1 : 0}
      />
      <aside
        className={`queue-panel ${isQueueOpen ? "is-open" : ""}`}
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
            <span>{playOrder.length} canciones en cola</span>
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
          {playOrder.map((itemIndex) => {
            const queueTrack = tracks[itemIndex];
            const isCurrent = itemIndex === trackIndex;
            return (
              <div
                className={`queue-row ${isCurrent ? "is-current" : ""}`}
                key={queueTrack.title}
                ref={setQueueRowRef(`desktop-${itemIndex}`)}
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
                  label={
                    isCurrent && isPlaying
                      ? `Pausar ${queueTrack.title}`
                      : `Reproducir ${queueTrack.title}`
                  }
                  onClick={() => selectQueueTrack(itemIndex)}
                >
                  {isCurrent && isPlaying ? (
                    <Pause size={16} fill="currentColor" />
                  ) : (
                    <Play size={16} fill="currentColor" />
                  )}
                </IconButton>
              </div>
            );
          })}
        </div>
        <div className="mobile-queue-list-meta">
          <span>A continuación</span>
          <span>
            {mobileQueueTrackIndexes.length === 1
              ? "1 canción en fila"
              : `${mobileQueueTrackIndexes.length} canciones en fila`}
          </span>
        </div>
        <div className="queue-list queue-list-mobile">
          {mobileQueueTrackIndexes.map((itemIndex) => {
            const queueTrack = tracks[itemIndex];
            const isReturningToQueue =
              transitionTrackIndex !== null && itemIndex === trackIndex;

            return (
              <div
                className={`queue-row ${isReturningToQueue ? "is-returning-to-queue" : ""}`}
                key={`mobile-${queueTrack.title}`}
                ref={setQueueRowRef(`mobile-${itemIndex}`)}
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
          })}
        </div>
      </aside>
      {isMiniPlayerVisible && (
        <footer
          className={`control-dock mini-control-dock ${isQueueOpen ? "is-open" : ""}`}
          ref={miniControlDockRef}
          aria-label="Mini reproductor"
        >
          {renderMiniPlayerControls()}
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
          {renderPlayerDockContent({ interactive: false })}
        </footer>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
