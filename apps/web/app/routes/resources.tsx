import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { resources } from '~/data/resources';
export function meta() {
  return [
    { title: 'Fitness resources · FitConnect' },
    {
      name: 'description',
      content:
        'General beginner orientation for choosing a gym, planning a routine and asking professionals the right questions.',
    },
  ];
}
export default function Resources() {
  return (
    <main id="main" className="page-wrap inner-page">
      <p className="eyebrow">THE BEGINNER’S NOTEBOOK</p>
      <h1>
        A little clarity.
        <br />
        <span>A stronger beginning.</span>
      </h1>
      <p className="section-copy">
        General orientation for your next step. These articles are not personalized fitness,
        nutrition or medical advice.
      </p>
      <div className="resource-grid">
        {resources.map((r, i) => (
          <Link key={r.slug} to={`/resources/${r.slug}`}>
            <span className="eyebrow">
              0{i + 1} · {r.category}
            </span>
            <h2>{r.title}</h2>
            <p>{r.summary}</p>
            <span className="text-link">
              Read the guide <ArrowUpRight size={18} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
