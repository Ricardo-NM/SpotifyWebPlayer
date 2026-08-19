import { cn } from "../utils/classNames";

export function IconButton({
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
      className={cn("icon-button", active && "is-active", className)}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
