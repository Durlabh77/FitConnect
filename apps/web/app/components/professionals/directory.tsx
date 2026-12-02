import { Form, Link, useLoaderData, useSearchParams } from 'react-router';
import { Button } from '../ui/button';
import { ProfessionalCard } from './professional-card';
import { DemoNotice } from '../gyms/demo-notice';
import { SelectField } from '../gyms/filters';
import { EmptyState } from '../ui/states';
import type { SampleProfessional } from '~/data/demo/professionals';

export interface DirectoryData {
  profiles: SampleProfessional[];
  enabled: boolean;
  specialties: string[];
  query: { q: string; specialty: string; format: string };
}
export function ProfessionalDirectory({ profession }: { profession: 'trainer' | 'dietitian' }) {
  const { profiles, enabled, specialties, query } = useLoaderData<DirectoryData>();
  const [params, setParams] = useSearchParams();
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { preventScrollReset: true, replace: key === 'q' });
  }
  return (
    <main id="main" className="page-wrap inner-page">
      <p className="eyebrow">YOUR GOALS. THOUGHTFUL SUPPORT.</p>
      <h1>
        {profession === 'trainer' ? (
          <>
            Find a <span>trainer.</span>
          </>
        ) : (
          <>
            Find a <span>dietitian.</span>
          </>
        )}
      </h1>
      <p className="section-copy">
        {profession === 'trainer'
          ? 'Explore how coaching profiles could help you choose the right support for your routine.'
          : 'Explore future nutrition support for Indian food preferences and everyday routines. No medical advice is provided.'}{' '}
        All profiles below are fictional, unverified examples; consultations are unavailable.
      </p>
      <DemoNotice />
      <div className="directory-controls">
        <Form
          className="filter-field"
          method="get"
          role="search"
          aria-label="Search professional profiles"
        >
          <label htmlFor="professional-search">
            Search {profession === 'trainer' ? 'trainers' : 'dietitians'}
          </label>
          <input
            className="form-input"
            id="professional-search"
            type="search"
            maxLength={120}
            key={query.q}
            name="q"
            defaultValue={query.q}
            placeholder="Name or specialty"
          />
          <input type="hidden" name="specialty" value={query.specialty} />
          <input type="hidden" name="format" value={query.format} />
          <Button type="submit">Search profiles</Button>
        </Form>
        <SelectField
          label="Specialty"
          value={query.specialty}
          options={[
            { value: '', label: 'All specialties' },
            ...specialties.map((value) => ({ value, label: value })),
          ]}
          onChange={(value) => change('specialty', value)}
        />
        <SelectField
          label="Service format"
          value={query.format}
          options={[
            { value: '', label: 'All formats' },
            ...['Online', 'In person', 'Online & in person'].map((value) => ({
              value,
              label: value,
            })),
          ]}
          onChange={(value) => change('format', value)}
        />
      </div>
      <p role="status" className="results-disclosure">
        {profiles.length} sample profiles · No verified professionals or appointment inventory
      </p>
      {profiles.length ? (
        <div className="professional-grid">
          {profiles.map((p) => (
            <ProfessionalCard key={p.id} professional={p} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            enabled ? 'No sample profiles match' : 'Live professional profiles are not connected'
          }
          description={
            enabled
              ? 'Try another search, specialty or service format.'
              : 'Demo profiles are disabled in this environment. Verified profiles arrive with reviewed credential workflows.'
          }
          action={
            enabled ? (
              <Link
                className="text-link"
                to={profession === 'trainer' ? '/trainers' : '/dietitians'}
              >
                Reset directory filters
              </Link>
            ) : undefined
          }
        />
      )}
    </main>
  );
}
