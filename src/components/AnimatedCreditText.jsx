export function AnimatedCreditText({ text, startIndex = 0 }) {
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
