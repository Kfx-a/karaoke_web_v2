import { useEffect, useRef, useState } from 'react';
import { Moon, Sun, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import type { OdyseeVideo } from '../services/odyseeService';
import { GlassCard } from './GlassCard';
import { Featured } from './Featured';

function useCoverScroll(playing: boolean) {
  const [folded, setFolded] = useState(false);
  useEffect(() => {
    if (playing) return;
    let travel = 0,
      last = 0,
      y = 0;
    function move(delta: number) {
      if (!delta) return;
      const now = performance.now();
      if (now - last > 220 || Math.sign(delta) !== Math.sign(travel)) travel = 0;
      last = now;
      travel += delta;
      if (Math.abs(travel) < 12 && !(delta < 0 && scrollY === 0)) return;
      setFolded(travel > 0);
      travel = 0;
    }
    function wheel(e: WheelEvent) {
      if (!e.ctrlKey && !e.shiftKey && Math.abs(e.deltaY) > Math.abs(e.deltaX))
        move(e.deltaY * (e.deltaMode ? 20 : 1));
    }
    function start(e: TouchEvent) {
      y = e.touches[0].clientY;
    }
    function touch(e: TouchEvent) {
      if (e.touches.length !== 1) return;
      const next = e.touches[0].clientY;
      move(y - next);
      y = next;
    }
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.altKey || e.ctrlKey) return;
      if (['Home', 'PageUp', 'ArrowUp'].includes(e.key)) move(-40);
      if (['End', 'PageDown', 'ArrowDown'].includes(e.key)) move(40);
    }
    window.addEventListener('wheel', wheel, { passive: true });
    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', touch, { passive: true });
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchmove', touch);
      window.removeEventListener('keydown', key);
    };
  }, [playing]);
  return folded;
}

function Player({ video, close }: { video: OdyseeVideo; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const url = new URL(video.embed_url);
  url.searchParams.set('autoplay', '1');
  return (
    <dialog
      ref={ref}
      aria-label={video.title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <iframe
        title={video.title}
        src={url.href}
        allowFullScreen
        allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
      />
      <footer>
        {video.title}
        <button onClick={close}>Cerrar</button>
      </footer>
    </dialog>
  );
}

interface Props {
  videos: OdyseeVideo[];
  counts: Record<string, number | null> | null;
  light: boolean;
  toggle: () => void;
}
export function PlayerGrid({ videos, counts, light, toggle }: Props) {
  const [selected, setSelected] = useState<OdyseeVideo | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [outgoing, setOutgoing] = useState<{ items: OdyseeVideo[]; direction: string } | null>(null);
  const folded = useCoverScroll(!!selected);
  const [desktop, setDesktop] = useState(() => matchMedia('(min-width:1151px)').matches);
  useEffect(() => {
    const mq = matchMedia('(min-width:1151px)');
    const resize = () => setDesktop(mq.matches);
    const back = () => setSelected(null);
    mq.addEventListener('change', resize);
    window.addEventListener('popstate', back);
    return () => {
      mq.removeEventListener('change', resize);
      window.removeEventListener('popstate', back);
    };
  }, []);
  function play(video: OdyseeVideo) {
    history.pushState({ videoModal: true }, '');
    setSelected(video);
  }
  function close() {
    if (history.state?.videoModal) history.back();
    setSelected(null);
  }
  const size = desktop && folded ? 16 : 12;
  const filtered = videos.filter((v) => v.title.toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(page, pages);
  const items = filtered.slice((current - 1) * size, current * size);
  useEffect(() => {
    if (page !== current) setPage(current);
  }, [page, current]);
  function turn(target: number) {
    if (target === current) return;
    setOutgoing({ items, direction: target > current ? 'forward' : 'backward' });
    setPage(target);
  }
  function cards(list: OdyseeVideo[]) {
    return list.map((video) => (
      <GlassCard key={video.id} video={video} views={counts?.[video.id]} onPlay={() => play(video)} />
    ));
  }
  const numbers = Array.from({ length: pages }, (_, k) => k + 1).filter(
    (n) => pages <= 5 || n === 1 || n === pages || Math.abs(n - current) <= 1,
  );
  return (
    <main>
      <header>
        <label className="search">
          <Search size={20} />
          <input
            type="search"
            aria-label="Buscar videos"
            placeholder="Buscar videos..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
              setOutgoing(null);
            }}
          />
        </label>
        <button className="icon" aria-label="Cambiar tema" onClick={toggle}>
          {light ? <Moon size={20} /> : <Sun size={20} />}
        </button>
      </header>
      <Featured videos={videos} counts={counts} folded={folded} playing={!!selected} play={play} />
      <section>
        <h2>Explorar videos</h2>
        <small>
          {filtered.length} {filtered.length === 1 ? 'video' : 'videos'}
        </small>
        {pages > 1 && (
          <nav aria-label="Páginas">
            <button aria-label="Anterior" disabled={current === 1} onClick={() => turn(current - 1)}>
              <ChevronLeft size={20} />
            </button>
            {numbers.map((n) => (
              <button
                key={n}
                aria-current={current === n ? 'page' : undefined}
                className={n === current ? 'on' : ''}
                onClick={() => turn(n)}
              >
                {n}
              </button>
            ))}
            <button
              aria-label="Siguiente"
              disabled={current === pages}
              onClick={() => turn(current + 1)}
            >
              <ChevronRight size={20} />
            </button>
          </nav>
        )}
      </section>
      <div className={'rail ' + (outgoing?.direction ?? '')}>
        {outgoing && (
          <div key={'old' + current} className="grid outgoing" inert>
            {cards(outgoing.items)}
          </div>
        )}
        <div
          key={current}
          className="grid incoming"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) setOutgoing(null);
          }}
        >
          {items.length ? cards(items) : <p>Sin resultados.</p>}
        </div>
      </div>
      {selected && <Player video={selected} close={close} />}
    </main>
  );
}
