import { Star } from "lucide-react";
import { githubRepoUrl } from "../data/github";
import { cn } from "../utils/classNames";

export function GithubStarsButton({
  formattedRepoStars,
  githubIconUrl,
  isIntroAnimating,
  isInteractionLocked = false,
}) {
  const handleClick = (event) => {
    if (!isInteractionLocked) return;

    event.preventDefault();
  };

  return (
    <a
      className={cn(
        "github-stars-button",
        isIntroAnimating && "is-github-stars-intro",
        isInteractionLocked && "is-interaction-locked",
      )}
      href={githubRepoUrl}
      target="_blank"
      rel="noreferrer"
      aria-disabled={isInteractionLocked}
      aria-label={`Abrir repositorio SpotifyWebPlayer en GitHub, ${formattedRepoStars} estrellas`}
      tabIndex={isInteractionLocked ? -1 : 0}
      onClick={handleClick}
    >
      <span className="github-stars-surface" aria-hidden="true" />
      <img className="github-stars-logo" src={githubIconUrl} alt="" />
      <Star className="github-star-icon" size={15} strokeWidth={2.3} />
      <span className="github-stars-count">{formattedRepoStars}</span>
    </a>
  );
}
