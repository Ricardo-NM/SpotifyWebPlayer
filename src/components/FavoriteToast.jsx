import { Heart } from "lucide-react";
import { cn } from "../utils/classNames";

export function FavoriteToast({ isClosing, toastId }) {
  if (toastId <= 0) return null;

  return (
    <div
      className={cn("favorite-toast", isClosing && "is-closing")}
      key={toastId}
      role="status"
      aria-live="polite"
    >
      <span className="favorite-toast-heart" aria-hidden="true">
        <Heart className="favorite-toast-icon" size={16} fill="currentColor" />
      </span>
      <strong>Canción agregada a favoritas</strong>
    </div>
  );
}
