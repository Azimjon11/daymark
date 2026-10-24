export default function ProgressIndicator({ value }) {
  return (
    <div className="progress-indicator" aria-label={`${value}% completion`}>
      <span className="progress-track">
        <span className="progress-fill" style={{ width: `${value}%` }} />
      </span>
      <span className="progress-value">{value}%</span>
    </div>
  );
}
