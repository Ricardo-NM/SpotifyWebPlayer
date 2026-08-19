import { useEffect, useMemo, useState } from "react";
import { githubRepoApiUrl } from "../data/github";

export function useRepoStars() {
  const [repoStars, setRepoStars] = useState(0);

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

  return useMemo(() => new Intl.NumberFormat("en-US").format(repoStars), [
    repoStars,
  ]);
}
