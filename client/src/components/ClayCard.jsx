export function ClayCard({ as: Element = 'section', raised = false, className = '', ...props }) {
  const surface = raised ? 'bg-cinema-raised shadow-clay-sm' : 'bg-cinema-surface shadow-clay'
  return <Element className={`rounded-3xl border border-cinema-border ${surface} ${className}`} {...props} />
}
