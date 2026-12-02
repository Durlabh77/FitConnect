import { useLoaderData } from 'react-router';
import { discoveryQuerySchema } from '@fitconnect/shared';
import { demoClient, noStoreHeaders } from '~/lib/discovery.server';
import { discoveryConfig } from '~/lib/config.server';
import { HomeHero } from '~/components/home/hero';
import { FeaturedGyms } from '~/components/home/featured-gyms';
import { FeaturedTrainers } from '~/components/home/featured-trainers';
import {
  HowItWorks,
  WhyFitConnect,
  NutritionPreview,
  FitnessGoals,
  OwnerPromotion,
  ResourceTeaser,
  FinalCallToAction,
  ValuesStrip,
} from '~/components/home/story-sections';

export const headers = noStoreHeaders;
export function meta() {
  return [
    { title: 'FitConnect · Find your perfect gym. Build your best self.' },
    {
      name: 'description',
      content:
        'Discover your next training space. Explore the FitConnect demo for gym comparisons, fitness professionals and a better beginning.',
    },
    { property: 'og:title', content: 'FitConnect · Find your space. Make your move.' },
    {
      property: 'og:description',
      content:
        'An India-first fitness marketplace in development. Explore clearly labeled demo gyms and professionals.',
    },
  ];
}
export async function loader() {
  if (discoveryConfig().mode === 'google')
    return { gyms: [], professionals: false, unavailable: false };
  const client = demoClient();
  if (!client) return { gyms: [], professionals: false, unavailable: false };
  try {
    return {
      gyms: (await client.demoSearch(discoveryQuerySchema.parse({ q: 'Bengaluru' }))).data.slice(
        0,
        3,
      ),
      professionals: true,
      unavailable: false,
    };
  } catch {
    return { gyms: [], professionals: true, unavailable: true };
  }
}
export default function HomePage() {
  const { gyms, professionals, unavailable } = useLoaderData<typeof loader>();
  return (
    <main id="main" className="market-main">
      <HomeHero />
      <ValuesStrip />
      <HowItWorks />
      <FeaturedGyms gyms={gyms} unavailable={unavailable} />
      <WhyFitConnect />
      <FeaturedTrainers professionals={professionals} />
      <NutritionPreview />
      <FitnessGoals />
      <OwnerPromotion />
      <ResourceTeaser />
      <FinalCallToAction />
    </main>
  );
}
