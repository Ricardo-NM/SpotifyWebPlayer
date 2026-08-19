import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../utils/classNames";

export function MarqueeText({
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
      className={cn(
        "marquee-text",
        marqueeMetrics.isOverflowing && "is-overflowing",
        className,
      )}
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
