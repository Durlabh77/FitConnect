import { Link } from 'react-router';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { EmptyState } from './ui/states';
import { Container } from './layout/container';

export function FeaturePlaceholder({
  title,
  description,
  detail = false,
}: {
  title: string;
  description: string;
  detail?: boolean;
}) {
  return (
    <main id="main" className="main-content">
      <Container>
        <p className="eyebrow">Milestone 02 · Foundation preview</p>
        <h1>{title}</h1>
        <Card>
          <EmptyState
            title="Not available yet"
            description={description}
            action={
              <Button asChild variant="outline">
                <Link to={detail ? '/gyms' : '/'}>{detail ? 'Back to gyms' : 'Back to home'}</Link>
              </Button>
            }
          />
        </Card>
        <p className="page-note">
          No live listings, credentials, prices or bookings are represented on this page.
        </p>
      </Container>
    </main>
  );
}
