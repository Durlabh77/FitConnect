import type { LoaderFunctionArgs } from 'react-router';
import { ProfessionalDirectory } from '~/components/professionals/directory';
import { professionalDirectory } from '~/lib/professionals.server';
import { noStoreHeaders } from '~/lib/discovery.server';
export const headers = noStoreHeaders;
export function meta() {
  return [
    { title: 'Find a trainer · FitConnect sample directory' },
    {
      name: 'description',
      content:
        'Explore fictional trainer profile examples. No genuine credentials, availability or booking services are claimed.',
    },
  ];
}
export function loader({ request }: LoaderFunctionArgs) {
  return professionalDirectory(request, 'trainer');
}
export default function TrainersPage() {
  return <ProfessionalDirectory profession="trainer" />;
}
