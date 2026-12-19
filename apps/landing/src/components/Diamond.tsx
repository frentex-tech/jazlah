// The red diamond from the logo's wordmark, used as the list marker.
export function Diamond({ className = 'bg-primary' }: { className?: string }) {
  return <span aria-hidden="true" className={`mt-diamond inline-block h-s8 w-s8 shrink-0 rotate-45 ${className}`} />;
}
