// Skeleton: neutral placeholder bars shown while data is loading.
export default function Skeleton({ lines = 4, height = 14 }) {
  return (
    <div className="skeleton-block" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div className="skeleton" key={i} style={{ height }} />
      ))}
    </div>
  );
}
