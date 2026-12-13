import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, Shuffle, TrendingUp, Play, Square } from 'lucide-react';
import type { OdyseeVideo } from '../services/odyseeService';
import { splitTitle } from './GlassCard';

function sample(videos: OdyseeVideo[], previous: OdyseeVideo[] = []) {
  const fresh = videos.filter((v) => !previous.includes(v));
  const pool = fresh.length >= 5 ? fresh : [...videos];
  for (let j = pool.length - 1; j > 0; j--) {
    const k = Math.floor(Math.random() * (j + 1));
    [pool[j], pool[k]] = [pool[k], pool[j]];
  }
  return pool.slice(0, 5);
}
interface Props {
  videos: OdyseeVideo[];
  counts: Record<string, number | null> | null;
  folded: boolean;
  playing: boolean;
  play: (v: OdyseeVideo) => void;
}
export function Featured({ videos, counts, folded, playing, play }: Props) {
  const modes = useRef<HTMLDivElement>(null);
  function updateProximity(event: PointerEvent<HTMLDivElement>) {
    const controls = modes.current;
    if (!controls || event.pointerType !== 'mouse') return;
    const { left, right, top, bottom } = controls.getBoundingClientRect();
    const dx = Math.max(left - event.clientX, 0, event.clientX - right);
    const dy = Math.max(top - event.clientY, 0, event.clientY - bottom);
    // Scale the fade to the farthest corner of this cover, including wide screens.
    const hero = event.currentTarget.getBoundingClientRect();
    const range = Math.hypot(left - hero.left, hero.bottom - bottom);
    const t = Math.min(1, Math.hypot(dx, dy) / Math.max(1, range));
    controls.style.setProperty('--proximity', String(1 - 0.8 * t));
  }
  const [random, setRandom] = useState(() => {
    const first = videos.find((v) => v.name === 'dat4') ?? videos[0];
    return [first, ...sample(videos.filter((v) => v !== first)).slice(0, 4)];
  });
  const [popular, setPopular] = useState(false);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hidden, setHidden] = useState(document.hidden);
  useEffect(() => {
    const update = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', update);
    return () => document.removeEventListener('visibilitychange', update);
  }, []);
  const top = useMemo(
    () =>
      counts
        ? videos
            .filter((v) => counts[v.id] != null)
            .sort((a, b) => Number(counts[b.id]) - Number(counts[a.id]))
            .slice(0, 5)
        : [],
    [videos, counts],
  );
  const items = popular ? top : random;
  const video = items[index];
  const [failedCovers, setFailedCovers] = useState<Set<string>>(() => new Set());
  const cover = (item: OdyseeVideo) =>
    item.cover && !failedCovers.has(item.cover) ? item.cover : item.thumbnail;
  const src = cover(video);
  const nextSrc = cover(items[(index + 1) % items.length]);
  const [backdrop, setBackdrop] = useState('');
  const { name, detail } = splitTitle(video.title);
  const views = counts?.[video.id];
  const step = (delta: number) => setIndex((index + delta + items.length) % items.length);
  useEffect(() => {
    if (hidden || paused || folded || playing || items.length < 2) return;
    const next = new Image();
    next.src = nextSrc;
    const timer = setTimeout(() => {
      if (!popular && index === items.length - 1) setRandom(sample(videos, items));
      setIndex((index + 1) % items.length);
    }, 6000);
    return () => clearTimeout(timer);
  }, [hidden, paused, folded, playing, index, items, videos, popular, nextSrc]);
  const stopLabel = paused ? 'Reanudar portadas' : 'Detener portadas';
  const topLabel = !counts ? 'Cargando visitas' : top.length ? 'Más vistos' : 'Visitas no disponibles';
  return (
    <div id="featured" inert={folded} className={folded ? 'folded' : ''}>
      <div
        className="hero"
        onPointerEnter={updateProximity}
        onPointerMove={updateProximity}
        onPointerLeave={() => modes.current?.style.removeProperty('--proximity')}
      >
        <div className="covers">
          {backdrop && <img className="previous-cover" src={backdrop} alt="" />}
          <img
            key={src}
            src={src}
            fetchPriority="high"
            alt=""
            onLoad={(event) => event.currentTarget.classList.add('ready')}
            onAnimationEnd={(event) => {
              if (event.animationName === 'appear') setBackdrop(src);
            }}
            onError={() => {
              if (src !== video.thumbnail) setFailedCovers((prev) => new Set(prev).add(src));
            }}
          />
        </div>
        {items.length > 1 && (
          <>
            <button className="step prev" aria-label="Portada anterior" onClick={() => step(-1)}>
              <ChevronLeft />
            </button>
            <button className="step next" aria-label="Portada siguiente" onClick={() => step(1)}>
              <ChevronRight />
            </button>
          </>
        )}
        <div className="copy" key={video.id}>
          <div className="tag">
            {popular ? 'N.º ' + (index + 1) + ' MÁS VISTO' : 'KARAOKE DESTACADO'}
            {views != null &&
              ' · ' + views.toLocaleString('es-PE') + (views === 1 ? ' VISITA' : ' VISITAS')}
          </div>
          <h1 className={name.length > 19 ? 'long' : ''}>{name}</h1>
          <p>
            {detail && detail + ' · '}
            {video.duration}
          </p>
          <button className="on" onClick={() => play(video)}>
            <Play size={20} />
            Reproducir
          </button>
        </div>
        <div className="modes" ref={modes}>
          <button
            title="Aleatorio"
            aria-label="Aleatorio"
            aria-pressed={!popular}
            className={!popular ? 'on' : ''}
            onClick={() => {
              setRandom(sample(videos, random));
              setPopular(false);
              setIndex(0);
            }}
          >
            <Shuffle size={19} />
          </button>
          <button
            title={topLabel}
            aria-label="Más vistos"
            aria-pressed={popular}
            disabled={!top.length}
            className={popular ? 'on' : ''}
            onClick={() => {
              setPopular(true);
              setIndex(0);
            }}
          >
            <TrendingUp size={19} />
          </button>
          <button
            id="pause"
            title={stopLabel}
            aria-label={stopLabel}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? <Play /> : <Square />}
          </button>
        </div>
        <div className="dots">
          {items.map((v, j) => (
            <button
              key={v.id}
              className={j === index ? 'on' : ''}
              aria-label={'Destacado ' + (j + 1)}
              onClick={() => setIndex(j)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
