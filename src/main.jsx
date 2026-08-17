import { StrictMode, useEffect, useMemo, useState } from "react";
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
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import "./style.css";

const tracks = [
  {
    title: "How Long",
    artist: "Charlie Puth",
    album: "Voicenotes",
    duration: "3:20",
    image:
      "https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=900&q=85",
    color: "#d62828",
    tint: "rgba(208, 34, 51, .52)",
    accent: "#ff7a6d",
  },
  {
    title: "Lush Life",
    artist: "Zara Larsson",
    album: "So Good",
    duration: "3:20",
    image:
      "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=900&q=85",
    color: "#9c386b",
    tint: "rgba(192, 65, 133, .5)",
    accent: "#f79ad7",
  },
  {
    title: "See You Again",
    artist: "Wiz Khalifa",
    album: "Furious 7",
    duration: "3:49",
    image:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85",
    color: "#887326",
    tint: "rgba(235, 181, 40, .45)",
    accent: "#f9d975",
  },
  {
    title: "Sunset Lover",
    artist: "Petit Biscuit",
    album: "Presence",
    duration: "3:58",
    image:
      "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=900&q=85",
    color: "#336b75",
    tint: "rgba(39, 173, 187, .42)",
    accent: "#8de5e8",
  },
  {
    title: "Midnight City",
    artist: "M83",
    album: "Hurry Up, We’re Dreaming",
    duration: "4:04",
    image:
      "https://images.unsplash.com/photo-1470214304380-aadaedcfff1b?auto=format&fit=crop&w=900&q=85",
    color: "#49316f",
    tint: "rgba(117, 67, 217, .48)",
    accent: "#c19cff",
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

function getDominantColor(imageUrl, fallback) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        canvas.width = 32;
        canvas.height = 32;
        context.drawImage(image, 0, 0, 32, 32);
        const pixels = context.getImageData(0, 0, 32, 32).data;
        const buckets = new Map();

        for (let index = 0; index < pixels.length; index += 16) {
          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          const brightness = (red + green + blue) / 3;
          const saturation =
            Math.max(red, green, blue) - Math.min(red, green, blue);

          if (brightness < 24 || brightness > 244) continue;

          const quantized = [red, green, blue].map((channel) =>
            Math.min(255, Math.round(channel / 32) * 32),
          );
          const key = quantized.join(",");
          const score = 1 + saturation / 90 + brightness / 510;
          buckets.set(key, (buckets.get(key) || 0) + score);
        }

        const dominant = [...buckets.entries()].sort(
          (left, right) => right[1] - left[1],
        )[0];
        resolve(dominant ? `rgb(${dominant[0]})` : fallback);
      } catch {
        resolve(fallback);
      }
    };
    image.onerror = () => resolve(fallback);
    image.src = imageUrl;
  });
}

function IconButton({
  label,
  active = false,
  className = "",
  children,
  onClick,
}) {
  return (
    <button
      type="button"
      className={`icon-button ${active ? "is-active" : ""} ${className}`}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function App() {
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffling, setIsShuffling] = useState(false);
  const [liked, setLiked] = useState(false);
  const [isFavoriteBursting, setIsFavoriteBursting] = useState(false);
  const [isQueueOpen, setIsQueueOpen] = useState(false);
  const [progress, setProgress] = useState(128);
  const [volume, setVolume] = useState(72);
  const [playOrder, setPlayOrder] = useState(() =>
    tracks.map((_, index) => index),
  );
  const [isChanging, setIsChanging] = useState(false);
  const [dominantColor, setDominantColor] = useState(tracks[0].accent);
  const [transitionTrackIndex, setTransitionTrackIndex] = useState(null);
  const [transitionDirection, setTransitionDirection] = useState(1);

  const track = tracks[trackIndex];
  const transitionTrack =
    transitionTrackIndex === null ? null : tracks[transitionTrackIndex];
  const currentTime = formatTime(progress);
  const progressPercent = Math.min((progress / 240) * 100, 100);
  const currentOrderPosition = playOrder.indexOf(trackIndex);

  useEffect(() => {
    let isCurrent = true;
    getDominantColor(track.image, track.accent).then((color) => {
      if (isCurrent) setDominantColor(color);
    });
    return () => {
      isCurrent = false;
    };
  }, [track.image, track.accent]);

  const backgroundStyle = useMemo(
    () => ({
      "--cover-image": `url(${track.image})`,
      "--track-color": dominantColor,
      "--track-tint": `color-mix(in srgb, ${dominantColor} 48%, transparent)`,
      "--track-accent": dominantColor,
    }),
    [track, dominantColor],
  );

  const changeTrack = (nextIndex, direction = 1) => {
    const normalizedIndex = (nextIndex + tracks.length) % tracks.length;
    if (normalizedIndex === trackIndex) return;

    setTransitionDirection(direction);
    setTransitionTrackIndex(normalizedIndex);
    setIsChanging(true);
    setProgress(0);
    window.setTimeout(() => {
      setTrackIndex(normalizedIndex);
      setTransitionTrackIndex(null);
      setIsChanging(false);
    }, 260);
  };

  const toggleShuffle = () => {
    const nextShuffleState = !isShuffling;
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
        if (current >= 240) {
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

  const toggleFavorite = () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setIsFavoriteBursting(nextLiked);

    if (nextLiked) {
      window.setTimeout(() => setIsFavoriteBursting(false), 620);
    }
  };

  const selectQueueTrack = (nextIndex) => {
    if (nextIndex === trackIndex) {
      setIsPlaying((current) => !current);
    } else {
      changeTrack(nextIndex);
      setIsPlaying(true);
    }
    setIsQueueOpen(false);
  };

  useEffect(() => {
    document.body.classList.toggle("queue-open", isQueueOpen);
    return () => document.body.classList.remove("queue-open");
  }, [isQueueOpen]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setIsQueueOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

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
        >
          <span
            className="album-art"
            style={{
              backgroundImage: `url(${item.image})`,
              backgroundColor: item.color,
            }}
          >
            <span className="album-art-shade" />
            {offset === 0 && <span className="album-chip">AURORA / 04</span>}
          </span>
          <span
            className="album-caption"
            style={{ "--card-image": `url(${item.image})` }}
          >
            <strong>{item.artist}</strong>
            <small>{item.title}</small>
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
    <main className="player-shell" style={backgroundStyle}>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <div className="grain" />

      <section
        className="player-layout"
        aria-label="Reproductor de música Aurora"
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
            {renderAlbumCarousel(transitionTrackIndex ?? trackIndex, "")}
          </div>
        </div>

        <footer className="control-dock">
          <div
            className="control-column transport-column"
            aria-label="Controles de reproducción"
          >
            <IconButton label="Canción anterior" onClick={previousTrack}>
              <SkipBack size={22} fill="currentColor" />
            </IconButton>
            <button
              type="button"
              className="play-button"
              aria-label={isPlaying ? "Pausar" : "Reproducir"}
              onClick={() => setIsPlaying(!isPlaying)}
            >
              {isPlaying ? (
                <Pause size={23} fill="currentColor" />
              ) : (
                <Play size={23} fill="currentColor" />
              )}
            </button>
            <IconButton label="Siguiente canción" onClick={nextTrack}>
              <SkipForward size={22} fill="currentColor" />
            </IconButton>
          </div>

          <div
            className="now-playing-badge"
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
                <strong>{track.artist}</strong>
                <span>{track.title}</span>
              </div>
              {transitionTrack && (
                <div className="badge-copy badge-copy-next">
                  <strong>{transitionTrack.artist}</strong>
                  <span>{transitionTrack.title}</span>
                </div>
              )}
            </div>
            <div className="badge-tools">
              <IconButton
                className={`favorite-button ${isFavoriteBursting ? "is-bursting" : ""}`}
                label={liked ? "Quitar de favoritos" : "Añadir a favoritos"}
                active={liked}
                onClick={toggleFavorite}
              >
                <Heart size={17} fill={liked ? "currentColor" : "none"} />
              </IconButton>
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
                max="240"
                value={progress}
                onChange={(event) => setProgress(Number(event.target.value))}
              />
              <span className="badge-time">4:00</span>
            </div>
          </div>

          <div
            className="control-column utility-column"
            aria-label="Controles adicionales"
          >
            <IconButton
              label={isShuffling ? "Desactivar aleatorio" : "Activar aleatorio"}
              active={isShuffling}
              onClick={toggleShuffle}
            >
              <Shuffle size={19} />
            </IconButton>
            <IconButton
              label={
                isQueueOpen
                  ? "Cerrar cola de reproducción"
                  : "Abrir cola de reproducción"
              }
              active={isQueueOpen}
              onClick={() => setIsQueueOpen((current) => !current)}
            >
              <ListMusic size={19} />
            </IconButton>
            <div className="volume-control">
              <IconButton
                label={isMuted ? "Activar sonido" : "Silenciar"}
                active={isMuted}
                onClick={() => setIsMuted((current) => !current)}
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
                  onChange={handleVolumeChange}
                />
              </div>
            </div>
          </div>
        </footer>
      </section>

      <button
        type="button"
        className={`queue-scrim ${isQueueOpen ? "is-open" : ""}`}
        aria-label="Cerrar cola de reproducción"
        aria-hidden={!isQueueOpen}
        tabIndex={isQueueOpen ? 0 : -1}
        onClick={() => setIsQueueOpen(false)}
      />
      <aside
        className={`queue-panel ${isQueueOpen ? "is-open" : ""}`}
        aria-label="Cola de reproducción"
        aria-hidden={!isQueueOpen}
        inert={!isQueueOpen}
      >
        <div className="queue-header">
          <div>
            <h2>A continuación</h2>
            <span>{playOrder.length} canciones en cola</span>
          </div>
          <IconButton
            label="Cerrar cola de reproducción"
            onClick={() => setIsQueueOpen(false)}
          >
            <X size={20} />
          </IconButton>
        </div>
        <div className="queue-list">
          {playOrder.map((itemIndex, queueIndex) => {
            const queueTrack = tracks[itemIndex];
            const isCurrent = itemIndex === trackIndex;
            return (
              <div
                className={`queue-row ${isCurrent ? "is-current" : ""}`}
                key={queueTrack.title}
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
                    <strong>{queueTrack.title}</strong>
                    <small>
                      By {queueTrack.artist} <i>•</i> {queueIndex + 1} /{" "}
                      {playOrder.length}
                    </small>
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
      </aside>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
