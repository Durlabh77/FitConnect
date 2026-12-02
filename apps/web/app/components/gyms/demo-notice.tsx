import { FlaskConical } from 'lucide-react';
export function DemoNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`demo-notice ${compact ? 'compact' : ''}`}>
      <FlaskConical size={16} aria-hidden="true" />
      <div>
        <strong>Demo listings — live discovery coming in Milestone 4</strong>
        {!compact ? (
          <p>
            All gyms, profiles, prices and ratings are synthetic examples. Photos are illustrative.
            No business, qualification or availability has been verified.
          </p>
        ) : null}
      </div>
    </div>
  );
}
