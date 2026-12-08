// The red diamond from the logo's wordmark, used as the list marker.
export function Diamond({ className = 'bg-ember' }: { className?: string }) {
  return <span aria-hidden="true" className={`mt-[0.7em] inline-block h-2 w-2 shrink-0 rotate-45 ${className}`} />;
}
