import { Star } from "lucide-react";
import { githubRepoUrl } from "../data/github";
import { cn } from "../utils/classNames";

export function GithubStarsButton({
  formattedRepoStars,
  githubIconUrl,
  isIntroAnimating,
}) {
  return (
    <a
      className={cn(
        "github-stars-button",
        isIntroAnimating && "is-github-stars-intro",
      )}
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
  );
}
