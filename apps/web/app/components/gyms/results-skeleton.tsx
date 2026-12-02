export function ResultsSkeleton() {
  return (
    <div className="gym-grid" role="status" aria-label="Loading gym results">
      {[0, 1, 2, 3].map((key) => (
        <div className="skeleton-card" key={key} aria-hidden="true">
          <div />
          <span />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}
