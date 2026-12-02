import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { ArrowLeft, BadgeInfo } from 'lucide-react';
import { developmentDiagnosticsEnabled } from '~/lib/config.server';
import { noStoreHeaders } from '~/lib/discovery.server';
import { sampleProfessionals } from '~/data/demo/professionals';
import { DemoNotice } from '~/components/gyms/demo-notice';
import { Button } from '~/components/ui/button';
export const headers = noStoreHeaders;
export const meta: MetaFunction<typeof loader> = ({ loaderData: profile }) => {
  return [
    { title: `${profile?.name ?? 'Sample professional profile'} · FitConnect` },
    {
      name: 'description',
      content: 'Fictional, unverified professional profile example. No consultations available.',
    },
  ];
};
export function loader({ params }: LoaderFunctionArgs) {
  const profile = developmentDiagnosticsEnabled()
    ? sampleProfessionals.find((p) => p.id === params.id)
    : null;
  if (!profile) throw new Response('Not found', { status: 404 });
  return profile;
}
export default function ProfessionalProfile() {
  const p = useLoaderData<typeof loader>();
  return (
    <main id="main" className="page-wrap inner-page professional-detail">
      <Link to={p.profession === 'trainer' ? '/trainers' : '/dietitians'} className="text-link">
        <ArrowLeft size={16} aria-hidden="true" />
        Back to directory
      </Link>
      <DemoNotice />
      <div className="professional-profile-layout">
        <div
          className="professional-portrait"
          role="img"
          aria-label="Illustrative monogram, not a real person"
        >
          <span>{p.initials}</span>
          <span className="portrait-tag">FICTIONAL PROFILE</span>
        </div>
        <div>
          <p className="eyebrow">{p.specialty}</p>
          <h1>{p.name}</h1>
          <p className="verification-note">
            <BadgeInfo size={16} aria-hidden="true" />
            Not verified · No genuine credentials submitted
          </p>
          <p className="section-copy">{p.description}</p>
          <dl className="profile-facts">
            <div>
              <dt>Experience</dt>
              <dd>{p.experience}</dd>
            </div>
            <div>
              <dt>Service format</dt>
              <dd>{p.format}</dd>
            </div>
            <div>
              <dt>Sample rate</dt>
              <dd>
                {p.samplePriceMinor === null
                  ? 'Not provided'
                  : `₹${p.samplePriceMinor / 100} / session (synthetic)`}
              </dd>
            </div>
            <div>
              <dt>Availability</dt>
              <dd>Not connected</dd>
            </div>
            <div>
              <dt>Qualifications</dt>
              <dd>Not provided or verified</dd>
            </div>
          </dl>
          <Button disabled>Consultation requests unavailable</Button>
          <p className="small-print">
            This example has no real person, service inventory, private messaging or appointment
            booking.
          </p>
        </div>
      </div>
    </main>
  );
}
