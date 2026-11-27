export function ClayButton({ variant = 'primary', className = '', type = 'button', icon, children, ...props }) {
  const variantClass = variant === 'primary'
    ? 'bg-cinema-accent text-neutral-950 hover-lift'
    : 'border border-cinema-border bg-cinema-raised text-neutral-100 hover-lift'

  return <button type={type} className={`inline-flex min-h-11 flex-row items-center justify-center gap-2 whitespace-nowrap rounded-2xl px-5 font-semibold shadow-clay-sm transition-transform duration-75 ease-out active:duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinema-accent focus-visible:ring-offset-2 focus-visible:ring-offset-cinema-background ${variantClass} ${className}`} {...props}>
    {icon && <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">{icon}</span>}
    {children}
  </button>
}
