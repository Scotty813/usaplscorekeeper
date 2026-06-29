export function Header({
  subtitle,
  onReset,
}: {
  subtitle?: string;
  onReset?: () => void;
}) {
  return (
    <header className="app-header">
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          <span className="brand-ball" />
        </span>
        <div className="brand-text">
          <h1>
            Rack <span className="amp">&amp;</span> Tally
          </h1>
          <p>{subtitle ?? "USAPL Scorekeeper"}</p>
        </div>
      </div>
      {onReset && (
        <button className="ghost-btn" onClick={onReset} title="Start over">
          New Match
        </button>
      )}
    </header>
  );
}
