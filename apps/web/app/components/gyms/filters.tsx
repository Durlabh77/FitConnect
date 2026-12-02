import { useId } from 'react';
import {
  amenities,
  equipment,
  gymTypes,
  goalLabels,
  type DiscoveryQuery,
} from '@fitconnect/shared';

export function SelectField({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="filter-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
export function GymFilters({
  query,
  change,
  clear,
}: {
  query: DiscoveryQuery;
  change: (key: keyof DiscoveryQuery, value: string | string[]) => void;
  clear: () => void;
}) {
  return (
    <div className="gym-filters">
      <div className="filter-heading">
        <h2>Find your fit</h2>
        <button type="button" className="text-button" onClick={clear}>
          Reset filters
        </button>
      </div>
      <SelectField
        label="City / area"
        value={query.q}
        options={[{ value: query.q, label: query.q || 'Choose a location' }]}
        onChange={() => undefined}
        disabled
      />
      <SelectField
        label="Distance radius — unavailable"
        value={query.radius}
        options={['1', '3', '5', '10', '25'].map((value) => ({ value, label: `${value} km` }))}
        onChange={(value) => change('radius', value)}
        disabled
      />
      <p className="filter-help">
        Demo gyms have no real coordinates. Radius and distance sorting are unavailable.
      </p>
      <SelectField
        label="Sample monthly price"
        value={query.price}
        options={[
          { value: 'any', label: 'Any price' },
          { value: '1500', label: 'Up to ₹1,500' },
          { value: '2500', label: 'Up to ₹2,500' },
          { value: '4000', label: 'Up to ₹4,000' },
        ]}
        onChange={(value) => change('price', value)}
      />
      <p className="filter-help">
        Synthetic prices only. Live pricing will require owner confirmation. Unknown prices do not
        match a price filter.
      </p>
      <SelectField
        label="Gym type"
        value={query.type}
        options={[
          { value: '', label: 'All gym types' },
          ...gymTypes.map((value) => ({ value, label: value })),
        ]}
        onChange={(value) => change('type', value)}
      />
      {[
        { key: 'amenities', label: 'Sample amenities', values: amenities },
        { key: 'equipment', label: 'Sample equipment', values: equipment },
      ].map((group) => (
        <fieldset key={group.key}>
          <legend>{group.label}</legend>
          {group.values.map((value) => (
            <label className="check-label" key={value}>
              <input
                type="checkbox"
                checked={(query[group.key as 'amenities' | 'equipment'] as string[]).includes(
                  value,
                )}
                onChange={(event) =>
                  change(
                    group.key as 'amenities' | 'equipment',
                    event.target.checked
                      ? [...query[group.key as 'amenities' | 'equipment'], value]
                      : query[group.key as 'amenities' | 'equipment'].filter(
                          (item) => item !== value,
                        ),
                  )
                }
              />
              {value}
            </label>
          ))}
        </fieldset>
      ))}
      <SelectField
        label="Sample rating"
        value={query.rating}
        options={[
          { value: 'any', label: 'Any / unavailable' },
          { value: '4', label: '4.0 and above' },
          { value: '4.5', label: '4.5 and above' },
        ]}
        onChange={(value) => change('rating', value)}
      />
      <SelectField
        label="Sample opening hours"
        value={query.hours}
        options={[
          { value: 'any', label: 'Any / unavailable' },
          { value: 'early', label: 'Opens by 06:00' },
          { value: 'late', label: 'Closes at 22:00 or later' },
        ]}
        onChange={(value) => change('hours', value)}
      />
      <label className="check-label">
        <input
          type="checkbox"
          checked={query.women === 'only'}
          onChange={(event) => change('women', event.target.checked ? 'only' : 'any')}
        />
        Women-only gyms
      </label>
      <SelectField
        label="Fitness goal"
        value={query.goal}
        options={[
          { value: '', label: 'Any goal' },
          ...Object.entries(goalLabels).map(([value, label]) => ({ value, label })),
        ]}
        onChange={(value) => change('goal', value)}
      />
    </div>
  );
}
