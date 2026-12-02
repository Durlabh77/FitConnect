import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { Link } from 'react-router';
import { X, ArrowRight, Columns3 } from 'lucide-react';
import { Button } from '~/components/ui/button';

interface Selection {
  id: string;
  name: string;
}
interface Comparison {
  selected: Selection[];
  toggle: (gym: Selection) => void;
  clear: () => void;
  message: string;
}
const Context = createContext<Comparison | null>(null);
export function ComparisonProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Selection[]>([]);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!selected.some((item) => item.id.startsWith('g:'))) return;
    const timer = setTimeout(() => {
      setSelected([]);
      setMessage('Temporary provider comparison data cleared.');
    }, 300000);
    return () => clearTimeout(timer);
  }, [selected]);
  function toggle(gym: Selection) {
    if (selected.some((item) => item.id.startsWith('g:') !== gym.id.startsWith('g:'))) {
      setMessage('Compare gyms from the same source. Clear the current selection first.');
      return;
    }
    if (selected.some((item) => item.id === gym.id)) {
      setSelected(selected.filter((item) => item.id !== gym.id));
      setMessage(`${gym.name} removed from comparison.`);
    } else if (selected.length >= 3)
      setMessage('You can compare up to 3 gyms. Remove one before adding another.');
    else {
      setSelected([...selected, gym]);
      setMessage(`${gym.name} added to comparison.`);
    }
  }
  return (
    <Context.Provider value={{ selected, toggle, clear: () => setSelected([]), message }}>
      {children}
      <p className="comparison-announcement" role="status">
        {message}
      </p>
      {selected.length ? (
        <aside className="comparison-tray" aria-label="Gym comparison selection">
          <div>
            <Columns3 size={20} aria-hidden="true" />
            <strong>{selected.length} of 3 gyms selected</strong>
            <span className="tray-names">
              {selected.map((gym) => (
                <button
                  key={gym.id}
                  type="button"
                  onClick={() => toggle(gym)}
                  aria-label={`Remove ${gym.name}`}
                >
                  {gym.name.replace(' — Demo', '')} <X size={12} aria-hidden="true" />
                </button>
              ))}
            </span>
          </div>
          <Button asChild>
            <Link to={`/gyms/compare?ids=${selected.map((gym) => gym.id).join(',')}`}>
              Compare gyms <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Button>
          <button
            className="icon-button"
            type="button"
            aria-label="Clear comparison"
            onClick={() => setSelected([])}
          >
            <X aria-hidden="true" />
          </button>
        </aside>
      ) : null}
    </Context.Provider>
  );
}
export function useComparison() {
  const context = useContext(Context);
  if (!context) throw new Error('Comparison requires its provider.');
  return context;
}
