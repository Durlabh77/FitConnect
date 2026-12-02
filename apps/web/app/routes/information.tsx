import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '~/components/ui/button';
const pages: Record<
  string,
  { title: string; eyebrow: string; intro: string; sections: { title: string; copy: string }[] }
> = {
  '/about': {
    title: 'A better beginning, together.',
    eyebrow: 'ABOUT FITCONNECT',
    intro:
      'We’re building an India-first way to discover fitness spaces and find support that fits your routine.',
    sections: [
      {
        title: 'Clarity over guesswork',
        copy: 'Our goal is useful comparisons, honest missing information and clear source labels, with independent ownership and professional reviews before verified status.',
      },
      {
        title: 'A preview of what comes next',
        copy: 'Real discovery requires approved Google configuration. Local demo listings are visibly synthetic. Partner trial requests and reviewed professional consultations are not available yet.',
      },
    ],
  },
  '/contact': {
    title: 'Let’s keep it clear.',
    eyebrow: 'CONTACT',
    intro:
      'FitConnect is a local development preview. A public support channel has not been configured.',
    sections: [
      {
        title: 'No public inbox yet',
        copy: 'We do not list an invented email, phone number, business address or social account. Contact the project owner through the channel where you received this preview.',
      },
      {
        title: 'Please keep private information private',
        copy: 'Do not submit identity, credentials, health information or payment details. There is no support form collecting this data in the preview.',
      },
    ],
  },
  '/privacy': {
    title: 'Your information. Clear boundaries.',
    eyebrow: 'DEVELOPMENT PRIVACY NOTICE · DRAFT',
    intro:
      'This notice describes the development discovery service. Operator details and launch privacy workflows are still required before public use.',
    sections: [
      {
        title: 'What this preview does',
        copy: 'Manual search and filters appear in browser URLs. Optional browser location is requested only after you click. Real discovery sends search text or coordinates through our backend to Google for location resolution and gym search. Coordinates stay out of navigation URLs and ordinary logs and are not stored in our database. Demo mode discards browser coordinates. No accounts, payments, uploads or health questionnaires are active.',
      },
      {
        title: 'Temporary choices and logs',
        copy: 'Provider results and search centers remain in browser memory for up to five minutes. Comparison IDs and manual filters can appear in URLs; reloading requests fresh details. No provider content is stored in browser storage. Service logs retain safe route, request ID, response status and timing metadata, without search text, confidential bodies or exact coordinates.',
      },
      {
        title: 'Photography and external pages',
        copy: 'Illustrative images are local files with sources in the asset register. Provider photos load only on request and show author credits. When enabled and requested, Google Maps and provider photography contact Google directly, which receives connection information. No analytics, advertising pixels or social embeds are installed.',
      },
      {
        title: 'Before public launch',
        copy: 'The operator must publish processor, retention, contact and data-rights workflows covering implemented services. Do not enter sensitive information in this development demo.',
      },
    ],
  },
  '/terms': {
    title: 'A preview, with honest limits.',
    eyebrow: 'DEVELOPMENT TERMS · DRAFT',
    intro:
      'FitConnect is under development. These are preview conditions, not final marketplace terms.',
    sections: [
      {
        title: 'Sources and incomplete coverage',
        copy: 'Demo gyms and professional profiles are fictional and labeled. Google discovery shows third-party information that may be incomplete or outdated. A search is a limited sample, not every gym. Google listings do not imply FitConnect verification, confirmed prices or trial availability.',
      },
      {
        title: 'No operational bookings or payments',
        copy: 'The preview does not accept trial reservations, consultations, memberships, identity evidence or payments. It does not create a relationship with any real gym or professional.',
      },
      {
        title: 'General information',
        copy: 'Resources provide general orientation, not personalized workout, dietary or medical advice. Verified partner information and qualified services require later review workflows.',
      },
    ],
  },
  '/for-gym-owners': {
    title: 'Grow your gym with FitConnect.',
    eyebrow: 'FOR GYM OWNERS',
    intro:
      'A place to show what makes your space different, and help the right people find it. Owner onboarding is coming later.',
    sections: [
      {
        title: 'Showcase your facilities',
        copy: 'Future owner-managed profiles will present independently supplied equipment, amenities, photos and opening information.',
      },
      {
        title: 'Share clear membership terms',
        copy: 'Publish owner-confirmed prices with duration, fees and verification dates. Unknown values stay unknown.',
      },
      {
        title: 'Handle trial requests',
        copy: 'Participating verified gyms will configure offers and review requests. A request stays pending until you approve available capacity.',
      },
      {
        title: 'Verification comes first',
        copy: 'Gym control must be independently reviewed before editing is enabled. No claim or application is collected in this milestone.',
      },
    ],
  },
};
export const meta: MetaFunction<typeof loader> = ({ loaderData: page }) => {
  return [
    { title: `${page?.eyebrow ?? 'Information'} · FitConnect` },
    {
      name: 'description',
      content: page?.intro ?? 'FitConnect development information and current preview boundaries.',
    },
  ];
};
export function loader({ request }: LoaderFunctionArgs) {
  const page = pages[new URL(request.url).pathname];
  if (!page) throw new Response('Not found', { status: 404 });
  return page;
}
export default function InformationPage() {
  const page = useLoaderData<typeof loader>();
  return (
    <main id="main" className="page-wrap inner-page">
      <article className="prose-page">
        <p className="eyebrow">{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className="article-lede">{page.intro}</p>
        {page.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p>{section.copy}</p>
          </section>
        ))}
        {['DEVELOPMENT PRIVACY NOTICE · DRAFT', 'DEVELOPMENT TERMS · DRAFT'].includes(
          page.eyebrow,
        ) && (
          <p>
            Google services are governed by the{' '}
            <a href="https://policies.google.com/privacy" rel="noreferrer">
              Google Privacy Policy
            </a>{' '}
            and{' '}
            <a href="https://maps.google.com/help/terms_maps/" rel="noreferrer">
              Google Maps Additional Terms
            </a>
            .
          </p>
        )}
        {page.eyebrow === 'FOR GYM OWNERS' ? (
          <>
            <p className="verification-note">
              <Check size={16} aria-hidden="true" />
              Informational preview · Applications are not open
            </p>
            <Button disabled>Owner onboarding coming soon</Button>
          </>
        ) : null}
        <Button asChild variant="outline">
          <Link to="/gyms">
            Explore discovery <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </Button>
      </article>
    </main>
  );
}
