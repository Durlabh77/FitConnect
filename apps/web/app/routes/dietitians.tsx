import type { LoaderFunctionArgs } from 'react-router';
import { ProfessionalDirectory } from '~/components/professionals/directory';
import { professionalDirectory } from '~/lib/professionals.server';
import { noStoreHeaders } from '~/lib/discovery.server';
export const headers = noStoreHeaders;
export function meta() {
  return [
    { title: 'Find a dietitian · FitConnect sample directory' },
    {
      name: 'description',
      content:
        'Fictional dietitian directory preview. No medical credentials are claimed and no consultations are available.',
    },
  ];
}
export function loader({ request }: LoaderFunctionArgs) {
  return professionalDirectory(request, 'dietitian');
}
export default function DietitiansPage() {
  return <ProfessionalDirectory profession="dietitian" />;
}
