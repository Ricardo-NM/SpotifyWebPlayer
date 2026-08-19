export const shuffleFlipTiming = {
  duration: 460,
  easing: "cubic-bezier(.22, .8, .2, 1)",
};

export const queueDockFlipTiming = {
  duration: 420,
  easing: "cubic-bezier(.22, .8, .2, 1)",
};

export const pageExitFadeDuration = 180;

export function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
}

export function shuffleItems(items) {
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

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function isMobileQueueViewport() {
  return window.matchMedia("(max-width: 640px)").matches;
}

export function blurCurrentFocus() {
  const activeElement = document.activeElement;
  if (activeElement instanceof HTMLElement && activeElement !== document.body) {
    activeElement.blur();
  }
}

export function focusWithoutScroll(element) {
  element?.focus({ preventScroll: true });
}

export function getPlainBounds(bounds) {
  return {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width,
    height: bounds.height,
  };
}
