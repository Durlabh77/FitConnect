import { useState, type ReactNode } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useRouteError,
  useRouteLoaderData,
  type LoaderFunctionArgs,
} from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './styles.css';
import './marketplace.css';
import './live-discovery.css';
import { SiteLayout } from '~/components/layout/site-layout';
import { ErrorState } from '~/components/ui/states';
import { Button } from '~/components/ui/button';
import { developmentDiagnosticsEnabled, discoveryConfig } from '~/lib/config.server';
import { LiveDiscoveryProvider } from '~/features/live-discovery/context';
import { ComparisonProvider } from '~/features/gym-comparison/context';

export function loader({ context }: LoaderFunctionArgs) {
  return {
    diagnosticsEnabled: developmentDiagnosticsEnabled(),
    discoveryDefaultMode: discoveryConfig().mode,
    nonce:
      'cspNonce' in context && typeof context.cspNonce === 'string' ? context.cspNonce : undefined,
  };
}

export function Layout({ children }: { children: ReactNode }) {
  const nonce = useRouteLoaderData<typeof loader>('root')?.nonce;
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex,nofollow" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <Meta />
        <Links />
        {nonce ? (
          <style nonce={nonce}>{'/* Nonce anchor for Maps-inserted styles. */'}</style>
        ) : null}
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

export default function App() {
  const [queryClient] = useState(() => new QueryClient());
  const diagnosticsEnabled = useRouteLoaderData<typeof loader>('root')?.diagnosticsEnabled ?? false;
  return (
    <QueryClientProvider client={queryClient}>
      <LiveDiscoveryProvider>
        <ComparisonProvider>
          <SiteLayout diagnosticsEnabled={diagnosticsEnabled}>
            <Outlet />
          </SiteLayout>
        </ComparisonProvider>
      </LiveDiscoveryProvider>
    </QueryClientProvider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  return (
    <SiteLayout>
      <main id="main" className="main-content">
        <ErrorState
          title={notFound ? 'Page not found' : 'Unable to load this page'}
          description={
            notFound
              ? 'This page or demo profile could not be found. Return home to explore FitConnect.'
              : 'Check the application configuration and try again.'
          }
          action={
            <Button asChild variant="outline">
              <a href="/">Return home</a>
            </Button>
          }
        />
      </main>
    </SiteLayout>
  );
}
