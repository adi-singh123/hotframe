export function FramePlaceholder({ label }: { label: string }) {
  return <div className="frame-placeholder" role="img" aria-label={label}>
    <svg viewBox="0 0 100 125" aria-hidden="true" width="40%" height="55%"><rect x="5" y="5" width="90" height="115" rx="3" fill="none" stroke="currentColor" strokeWidth="5"/><rect x="15" y="15" width="70" height="95" rx="1" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M22 89l20-28 13 16 11-12 13 24z" fill="currentColor" opacity=".45"/><circle cx="65" cy="39" r="8" fill="currentColor" opacity=".45"/></svg>
  </div>;
}

