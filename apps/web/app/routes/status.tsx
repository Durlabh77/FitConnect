import { useLoaderData } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Check, CircleAlert, Database, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '~/components/ui/button';
import { readSystemStatus } from '~/lib/status.server';
import { requireDevelopmentDiagnostics } from '~/lib/config.server';
import { createApiClient } from '~/lib/api-client';
import { LoadingIndicator } from '~/components/ui/states';

export function meta() {
  return [
    { title: 'FitConnect · System status' },
    {
      name: 'description',
      content: 'FitConnect development foundation and live service connection status.',
    },
  ];
}
export function headers() {
  return { 'Cache-Control': 'no-store' };
}
export async function loader() {
  requireDevelopmentDiagnostics();
  return readSystemStatus();
}

export default function StatusPage() {
  const initialData = useLoaderData<typeof loader>();
  const query = useQuery({
    queryKey: ['system', 'status'],
    initialData,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      try {
        return await createApiClient(window.location.origin).diagnostics();
      } catch {
        return { kind: 'unavailable' as const, code: 'DEPENDENCY_UNAVAILABLE' as const };
      }
    },
  });
  const ready = query.data.kind === 'ready';
  const Icon = ready ? Check : CircleAlert;
  return (
    <main id="main">
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">
          <span className="accent-line" /> Built for the next step
        </p>
        <h1 id="page-title">
          Strong foundations.
          <br />
          <span>Better beginnings.</span>
        </h1>
        <p className="intro-copy">
          FitConnect’s development foundation is ready to check. This page connects the interface,
          API and database in one live service check.
        </p>
      </section>
      <section className="status-layout" aria-labelledby="connection-title">
        <div className="connection-card">
          <div className="card-heading">
            <span className="icon-block">
              <Database aria-hidden="true" size={22} />
            </span>
            <span className="small-label">LIVE CONNECTION CHECK</span>
          </div>
          <h2 id="connection-title">One connected foundation.</h2>
          <div
            className="status-summary"
            role="status"
            aria-live="polite"
            aria-busy={query.isFetching}
          >
            <span className={ready ? 'status-dot' : 'status-dot unavailable'} />
            <div>
              <h3>
                {query.isFetching
                  ? 'Checking services…'
                  : ready
                    ? 'All foundation services connected'
                    : 'Service check unavailable'}
              </h3>
              <p>
                {ready
                  ? 'The API returned a validated database response.'
                  : 'The API or database could not be reached. Restore the service and retry.'}
              </p>
            </div>
          </div>
          <div className="connection-steps" aria-label="Connection stages">
            <span>
              <Check size={15} aria-hidden="true" /> Interface
            </span>
            <span className="step-link" aria-hidden="true" />
            <span>
              <Icon size={15} aria-hidden="true" /> API
            </span>
            <span className="step-link" aria-hidden="true" />
            <span>
              <Icon size={15} aria-hidden="true" /> Database
            </span>
          </div>
          <Button
            type="button"
            onClick={() => {
              void query.refetch();
            }}
            disabled={query.isFetching}
          >
            {query.isFetching ? (
              <LoadingIndicator label="Checking…" announce={false} />
            ) : (
              <>
                <RefreshCw aria-hidden="true" size={16} />
                Check again
              </>
            )}
          </Button>
          <p className="fixture-note">
            {query.data.kind === 'ready'
              ? query.data.response.data.fixture === 'available'
                ? 'Development fixture found. No marketplace sample data is served.'
                : 'Database reachable. A development fixture is not required.'
              : 'No details, credentials or internal errors are exposed.'}
          </p>
        </div>
        <aside className="scope-card" aria-labelledby="scope-title">
          <span className="icon-block quiet">
            <ShieldCheck aria-hidden="true" size={22} />
          </span>
          <p className="small-label">THIS MILESTONE</p>
          <h2 id="scope-title">Ready to build on.</h2>
          <ul>
            <li>
              <Check size={16} aria-hidden="true" /> Shared, validated contracts
            </li>
            <li>
              <Check size={16} aria-hidden="true" /> Database-backed service status
            </li>
            <li>
              <Check size={16} aria-hidden="true" /> Responsive, accessible interface
            </li>
          </ul>
          <div className="scope-note">
            <span className="small-label">COMING IN LATER MILESTONES</span>
            <p>Gym discovery, accounts and trial requests follow after foundation review.</p>
          </div>
        </aside>
      </section>
      <section className="footnote">
        <span className="footnote-marker">02</span>
        <p>
          This is the development status page. Marketplace features and external providers are not
          enabled.
        </p>
      </section>
    </main>
  );
}
