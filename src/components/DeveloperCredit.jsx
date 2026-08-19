import { AnimatedCreditText } from "./AnimatedCreditText";
import { cn } from "../utils/classNames";

const creditPrefix = "Desarrollado por";
const creditName = "Ricardo-NM";
const creditIconIndex = creditPrefix.length;
const creditNameStartIndex = creditIconIndex + 1;

export function DeveloperCredit({ githubIconUrl, isIntroAnimating }) {
  return (
    <div
      className={cn(
        "developer-credit",
        isIntroAnimating && "is-signature-intro",
      )}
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
      <AnimatedCreditText text={creditName} startIndex={creditNameStartIndex} />
    </div>
  );
}
