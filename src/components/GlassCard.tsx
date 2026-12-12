import { Music2 } from 'lucide-react';
import type { OdyseeVideo } from '../services/odyseeService';

export function splitTitle(title: string) {
  const [name, ...parts] = title.trim().split(/\s+[-–—]\s+/);
  return {
    name,
    detail: parts
      .join(' - ')
      .replace('Openig', 'Opening')
      .replace(/^OP$/i, 'Opening')
      .replace(/^ED$/i, 'Ending'),
  };
}

export function GlassCard({
  video,
  onPlay,
  views,
}: {
  video: OdyseeVideo;
  onPlay: () => void;
  views?: number | null;
}) {
  const { name, detail } = splitTitle(video.title);
  return (
    <article
      data-video={video.id}
      role="button"
      tabIndex={0}
      aria-label={'Reproducir ' + video.title}
      onClick={onPlay}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onPlay();
        }
      }}
    >
      <div className="pic">
        <img alt="" src={video.thumbnail} decoding="async" referrerPolicy="no-referrer" />
        <b>{video.duration}</b>
      </div>
      <h3>{name}</h3>
      <div className="meta">
        <Music2 />
        {detail || 'Karaoke'}
        {views != null && (
          <span>
            · {views.toLocaleString('es-PE')} {views === 1 ? 'visita' : 'visitas'}
          </span>
        )}
      </div>
    </article>
  );
}
