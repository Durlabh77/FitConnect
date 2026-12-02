import { readSystemStatus } from '~/lib/status.server';
import { requireDevelopmentDiagnostics } from '~/lib/config.server';

export async function loader() {
  requireDevelopmentDiagnostics();
  const result = await readSystemStatus();
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
