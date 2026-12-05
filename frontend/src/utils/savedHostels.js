import { useCallback, useEffect, useState } from 'react';

const KEY = 'roomwe_saved_hostels';

function readSaved() {
  try {
    const raw = localStorage.getItem(KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function useSavedHostels() {
  const [savedIds, setSavedIds] = useState(() => new Set(readSaved()));

  useEffect(() => {
    const sync = () => setSavedIds(new Set(readSaved()));
    window.addEventListener('roomwe:saved-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('roomwe:saved-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggleSaved = useCallback((id) => {
    const current = new Set(readSaved());
    const added = !current.has(id);
    if (added) current.add(id);
    else current.delete(id);
    try {
      localStorage.setItem(KEY, JSON.stringify([...current]));
    } catch { /* storage unavailable */ }
    setSavedIds(current);
    window.dispatchEvent(new Event('roomwe:saved-changed'));
    return added;
  }, []);

  return { savedIds, toggleSaved };
}
