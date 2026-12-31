import { getCloudflareContext } from '@opennextjs/cloudflare';
import { siteConfig } from '../../../siteConfig';

type AssetFetcher = { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
type AudioAsset = { bytes: Uint8Array<ArrayBuffer>; contentType: string };

const audioFiles = new Map<string, string>();
for (const song of siteConfig.localMusic) {
  const file = song.id ? `${song.id}.mp3` : '';
  if (file) audioFiles.set(file, `/music/${file}`);
}

const audioCache = new Map<string, AudioAsset>();

async function serveAudio(request: Request, includeBody: boolean) {
  const file = new URL(request.url).searchParams.get('file') ?? '';
  const assetPath = audioFiles.get(file);
  if (!assetPath) return new Response(null, { status: 404 });

  try {
    let cached = audioCache.get(file);
    if (!cached) {
      const { env } = await getCloudflareContext({ async: true });
      const assets = (env as typeof env & { ASSETS?: AssetFetcher }).ASSETS;
      if (!assets) return new Response('Audio service unavailable', { status: 503 });
      const assetResponse = await assets.fetch(new Request(new URL(assetPath, request.url)));
      if (!assetResponse.ok) return new Response(null, { status: 404 });
      cached = {
        bytes: new Uint8Array(await assetResponse.arrayBuffer()),
        contentType: assetResponse.headers.get('content-type') ?? 'audio/mpeg',
      };
      audioCache.set(file, cached);
    }

    const { bytes, contentType } = cached;
    const total = bytes.byteLength;
    const headers = {
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    };

    const rangeHeader = request.headers.get('range');
    if (!rangeHeader) {
      return new Response(includeBody ? bytes : null, {
        status: 200,
        headers: { ...headers, 'Content-Length': String(total) },
      });
    }

    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (!match || (!match[1] && !match[2])) {
      return new Response(null, {
        status: 416,
        headers: { ...headers, 'Content-Range': `bytes */${total}` },
      });
    }

    let start: number;
    let end: number;
    if (!match[1]) {
      const suffix = Number(match[2]);
      start = Math.max(0, total - suffix);
      end = total - 1;
    } else {
      start = Number(match[1]);
      end = match[2] ? Number(match[2]) : total - 1;
    }

    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= total) {
      return new Response(null, {
        status: 416,
        headers: { ...headers, 'Content-Range': `bytes */${total}` },
      });
    }

    end = Math.min(end, total - 1);
    const chunk = bytes.subarray(start, end + 1);
    return new Response(includeBody ? chunk : null, {
      status: 206,
      headers: {
        ...headers,
        'Content-Length': String(chunk.byteLength),
        'Content-Range': `bytes ${start}-${end}/${total}`,
      },
    });
  } catch (error) {
    console.error('Unable to serve local audio', error);
    return new Response('Audio service unavailable', { status: 503 });
  }
}

export function GET(request: Request) {
  return serveAudio(request, true);
}

export function HEAD(request: Request) {
  return serveAudio(request, false);
}
