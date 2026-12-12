import { useEffect, useState } from 'react';
import { AppPreloader } from './components/AppPreloader';
import { PlayerGrid } from './components/PlayerGrid';
import {
  fetchOdyseeVideos,
  fetchOdyseeViewCounts,
  sortByPriority,
  type OdyseeVideo,
} from './services/odyseeService';

export default function App() {
  const [light, setLight] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'light';
    } catch {
      return false;
    }
  });
  const [videos, setVideos] = useState<OdyseeVideo[] | null>(null);
  const [attempt, retry] = useState(0);
  const [counts, setCounts] = useState<Record<string, number | null> | null>(null);
  useEffect(() => {
    document.body.className = light ? 'cinema light' : 'cinema';
    try {
      localStorage.setItem('theme', light ? 'light' : 'dark');
    } catch {}
  }, [light]);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const catalog = sortByPriority(await fetchOdyseeVideos('@Alis_FX:f'));
      if (cancelled) return;
      setVideos(catalog);
      const result: Record<string, number | null> = {};
      for (let start = 0; start < catalog.length; start += 50) {
        Object.assign(result, await fetchOdyseeViewCounts(catalog.slice(start, start + 50)));
        if (cancelled) return;
      }
      setCounts(result);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [attempt]);
  if (!videos) return <AppPreloader visible />;
  if (!videos.length)
    return (
      <main>
        <p>No se encontraron videos del canal.</p>
        <button
          onClick={() => {
            setVideos(null);
            retry((n) => n + 1);
          }}
        >
          Reintentar
        </button>
      </main>
    );
  return <PlayerGrid videos={videos} counts={counts} light={light} toggle={() => setLight((x) => !x)} />;
}
