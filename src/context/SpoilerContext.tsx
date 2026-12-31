import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface SpoilerContextValue {
  spoilerMode: boolean;
  toggleSpoilerMode: () => void;
}

const SpoilerContext = createContext<SpoilerContextValue>({
  spoilerMode: false,
  toggleSpoilerMode: () => {},
});

const STORAGE_KEY = 'fliptop-spoiler-guard';

export function SpoilerProvider({ children }: { children: ReactNode }) {
  const [spoilerMode, setSpoilerMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, String(spoilerMode));
    } catch {
      // ignore storage errors
    }
  }, [spoilerMode]);

  const toggleSpoilerMode = () => setSpoilerMode((prev) => !prev);

  return (
    <SpoilerContext.Provider value={{ spoilerMode, toggleSpoilerMode }}>
      {children}
    </SpoilerContext.Provider>
  );
}

export function useSpoiler() {
  return useContext(SpoilerContext);
}

export function SpoilerReveal({
  children,
  label = 'Reveal result',
}: {
  children: ReactNode;
  label?: string;
}) {
  const { spoilerMode } = useSpoiler();
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setRevealed(false);
  }, [spoilerMode]);

  if (!spoilerMode || revealed) {
    return <>{children}</>;
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setRevealed(true);
      }}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-zinc-800/90 hover:bg-zinc-700/90 border border-zinc-700 text-[11px] font-mono text-zinc-300 transition-colors cursor-pointer"
      title="Spoiler Guard active — click to reveal"
    >
      <EyeOff className="w-3 h-3 text-amber-400" />
      <span>{label}</span>
    </button>
  );
}

export function SpoilerToggleButton() {
  const { spoilerMode, toggleSpoilerMode } = useSpoiler();

  return (
    <button
      type="button"
      onClick={toggleSpoilerMode}
      title={
        spoilerMode
          ? 'Spoiler Guard ON: Results hidden until clicked'
          : 'Spoiler Guard OFF: Click to hide battle results'
      }
      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-mono border transition-colors whitespace-nowrap cursor-pointer ${
        spoilerMode
          ? 'bg-amber-500/15 text-amber-400 border-amber-500/40'
          : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200 hover:border-zinc-700'
      }`}
    >
      {spoilerMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
      <span className="hidden sm:inline">{spoilerMode ? 'Spoilers Hidden' : 'Spoiler Guard'}</span>
    </button>
  );
}
