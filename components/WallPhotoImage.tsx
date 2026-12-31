'use client';

import { useMemo, useState } from 'react';
import { base64ToBytes, thumbHashToDataURL, thumbHashToRGBA } from '../lib/thumbhash';
import type { WallPhotoSummary } from '../lib/photosStore';

export default function WallPhotoImage({ photo }: { photo: WallPhotoSummary }) {
  const [loaded, setLoaded] = useState(false);
  const preview = useMemo(() => {
    if (!photo.thumbhash) return null;
    try {
      const hash = base64ToBytes(photo.thumbhash);
      const { w, h } = thumbHashToRGBA(hash);
      return { ratio: w / h, src: thumbHashToDataURL(hash) };
    } catch {
      return null;
    }
  }, [photo.thumbhash]);

  if (!preview) {
    return <img src={photo.url} alt={photo.caption || '照片墙照片'} loading="lazy" className="w-full" />;
  }

  return (
    <div className="relative w-full overflow-hidden bg-slate-200/60 dark:bg-slate-800/60" style={{ aspectRatio: String(preview.ratio) }}>
      {!loaded && (
        <img src={preview.src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-lg" />
      )}
      <img
        src={photo.url}
        alt={photo.caption || '照片墙照片'}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}
