import type { ReactNode } from 'react';
import { CircleAlert, LoaderCircle, Search } from 'lucide-react';

export function LoadingIndicator({
  label = 'Loading…',
  announce = true,
}: {
  label?: string;
  announce?: boolean;
}) {
  return (
    <span className="loading-indicator" role={announce ? 'status' : undefined}>
      <LoaderCircle className="spin" size={16} aria-hidden="true" />
      {label}
    </span>
  );
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="icon-block">
        <Search size={22} aria-hidden="true" />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function ErrorState({
  title,
  description,
  action,
  headingLevel = 1,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  headingLevel?: 1 | 2;
}) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section className="empty-state error-state" aria-label={title}>
      <span className="icon-block">
        <CircleAlert size={22} aria-hidden="true" />
      </span>
      <Heading>{title}</Heading>
      <p>{description}</p>
      {action}
    </section>
  );
}
