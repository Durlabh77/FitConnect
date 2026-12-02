import { Link, useLoaderData, type LoaderFunctionArgs, type MetaFunction } from 'react-router';
import { resources } from '~/data/resources';
export const meta: MetaFunction<typeof loader> = ({ loaderData: resource }) => {
  return [
    { title: `${resource?.title ?? 'The beginner’s notebook'} · FitConnect` },
    {
      name: 'description',
      content:
        resource?.summary ??
        'General orientation for choosing a fitness space and asking thoughtful questions.',
    },
  ];
};
export function loader({ params }: LoaderFunctionArgs) {
  const resource = resources.find((item) => item.slug === params.slug);
  if (!resource) throw new Response('Not found', { status: 404 });
  return resource;
}
export default function ResourceArticle() {
  const resource = useLoaderData<typeof loader>();
  return (
    <main id="main" className="page-wrap inner-page">
      <article className="prose-page">
        <Link className="text-link" to="/resources">
          ← Back to resources
        </Link>
        <p className="eyebrow page-eyebrow">{resource.category}</p>
        <h1>{resource.title}</h1>
        <p className="article-lede">{resource.summary}</p>
        {resource.paragraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <p className="small-print">
          General orientation only. No diagnosis, prescription or personalized plan.
        </p>
      </article>
    </main>
  );
}
