import { professionalQuerySchema } from '@fitconnect/shared';
import { sampleProfessionals } from '~/data/demo/professionals';
import { developmentDiagnosticsEnabled } from './config.server';

export function professionalDirectory(request: Request, profession: 'trainer' | 'dietitian') {
  const search = new URL(request.url).searchParams;
  const parsed = professionalQuerySchema.safeParse(
    Object.fromEntries(
      ['q', 'specialty', 'format']
        .filter((key) => search.has(key))
        .map((key) => [key, search.get(key)]),
    ),
  );
  if (!parsed.success) throw new Response('Invalid directory filters', { status: 400 });
  const query = parsed.data,
    enabled = developmentDiagnosticsEnabled();
  const profiles = enabled ? sampleProfessionals.filter((p) => p.profession === profession) : [];
  const specialties = [...new Set(profiles.map((p) => p.specialty))];
  return {
    enabled,
    specialties,
    query,
    profiles: profiles.filter(
      (p) =>
        (!query.q || `${p.name} ${p.specialty}`.toLowerCase().includes(query.q.toLowerCase())) &&
        (!query.specialty || p.specialty === query.specialty) &&
        (!query.format || p.format === query.format || p.format === 'Online & in person'),
    ),
  };
}
