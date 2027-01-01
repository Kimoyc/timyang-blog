import { NextRequest, NextResponse } from 'next/server'

const NET_EASE_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
  Referer: 'https://music.163.com/',
}

type SongResult = {
  id: string
  name?: string
  artist?: string
  author?: string
  cover?: string
  pic?: string
  url?: string
  lrc?: string
  lrcUrl?: string
  fee?: number
  error?: string
}

type NetEaseSong = {
  id: number | string
  name?: string
  fee?: number
  artists?: Array<{ name?: string }>
  ar?: Array<{ name?: string }>
  album?: { picUrl?: string }
  al?: { picUrl?: string }
}

function toHttps(url?: string) {
  if (!url) return ''
  return url.replace(/^http:\/\//i, 'https://')
}

function mapSong(song: NetEaseSong, lrc?: string): SongResult {
  const songId = String(song.id)
  const artistName =
    song.artists?.[0]?.name || song.ar?.[0]?.name || '未知歌手'
  const cover = toHttps(song.album?.picUrl || song.al?.picUrl)

  return {
    id: songId,
    name: song.name || '未知歌曲',
    artist: artistName,
    author: artistName,
    cover,
    pic: cover,
    url: `https://music.163.com/song/media/outer/url?id=${songId}.mp3`,
    lrc: lrc ?? '',
    lrcUrl: `/api/music?lyricId=${songId}`,
    fee: typeof song.fee === 'number' ? song.fee : undefined,
  }
}

async function fetchLyrics(songId: string): Promise<string> {
  const lrcRes = await fetch(
    `https://music.163.com/api/song/lyric?id=${songId}&lv=-1&kv=-1&tv=-1`,
    { headers: NET_EASE_HEADERS, signal: AbortSignal.timeout(6000) },
  ).catch(() => null)

  if (!lrcRes || !lrcRes.ok) return ''
  try {
    const lrcData = await lrcRes.json()
    return lrcData.lrc?.lyric || ''
  } catch {
    return ''
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const lyricId = searchParams.get('lyricId')
  const playlistId = searchParams.get('playlistId')
  const ids = searchParams.get('ids')

  // 1. 按需获取单曲 LRC 歌词（供播放器当前歌曲懒加载）
  if (lyricId) {
    if (!/^\d+$/.test(lyricId)) {
      return new NextResponse('', { status: 400 })
    }
    const lrcText = await fetchLyrics(lyricId)
    return new NextResponse(lrcText, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    })
  }

  // 2. 获取网易云歌单里的可播放曲目
  if (playlistId) {
    if (!/^\d+$/.test(playlistId)) {
      return NextResponse.json({ error: 'Invalid playlistId parameter' }, { status: 400 })
    }

    const rawLimit = Number(searchParams.get('limit') || '30')
    const limit = Number.isFinite(rawLimit)
      ? Math.max(1, Math.min(50, Math.floor(rawLimit)))
      : 30

    const rawOffset = Number(searchParams.get('offset') || '0')
    const offset = Number.isFinite(rawOffset)
      ? Math.max(0, Math.floor(rawOffset))
      : 0

    try {
      const playlistRes = await fetch(
        `https://music.163.com/api/v6/playlist/detail?id=${playlistId}`,
        {
          headers: NET_EASE_HEADERS,
          signal: AbortSignal.timeout(8000),
          next: { revalidate: 300 },
        },
      )
      if (!playlistRes.ok) {
        return NextResponse.json({ error: 'Failed to fetch playlist' }, { status: 502 })
      }

      const playlistData = await playlistRes.json()
      const allTrackItems: Array<{ id: number | string }> = playlistData?.playlist?.trackIds?.length
        ? playlistData.playlist.trackIds
        : playlistData?.playlist?.tracks || []

      const trackIds: string[] = allTrackItems
        .slice(offset, offset + limit)
        .map((item: { id: number | string }) => String(item.id))
        .filter((id: string) => /^\d+$/.test(id))

      if (trackIds.length === 0) {
        return NextResponse.json([], {
          headers: {
            'Cache-Control': 'public, max-age=300',
            'X-Total-Count': String(allTrackItems.length),
          },
        })
      }

      const detailRes = await fetch(
        `https://music.163.com/api/song/detail/?ids=[${trackIds.join(',')}]`,
        {
          headers: NET_EASE_HEADERS,
          signal: AbortSignal.timeout(8000),
          next: { revalidate: 300 },
        },
      )
      if (!detailRes.ok) {
        return NextResponse.json({ error: 'Failed to fetch song details' }, { status: 502 })
      }

      const detailData = await detailRes.json()
      const songs: NetEaseSong[] = Array.isArray(detailData?.songs) ? detailData.songs : []

      // 优先过滤掉明确的 VIP (fee=1) / 付费专辑 (fee=4) 曲目，若全部被过滤则保留原列表
      const freeSongs = songs.filter((song) => song.fee !== 1 && song.fee !== 4)
      const selectedSongs = freeSongs.length > 0 ? freeSongs : songs

      return NextResponse.json(selectedSongs.map((song) => mapSong(song)), {
        headers: {
          'Cache-Control': 'public, max-age=300',
          'X-Total-Count': String(allTrackItems.length),
        },
      })
    } catch (error) {
      console.error(`[api/music] 获取歌单 ${playlistId} 失败:`, error)
      return NextResponse.json({ error: String(error) }, { status: 502 })
    }
  }

  // 3. 兼容原有按 ids 批量查询单曲
  if (!ids) {
    return NextResponse.json({ error: 'Missing ids or playlistId parameter' }, { status: 400 })
  }

  const songIds = ids.split(',').map((id) => id.trim()).filter((id) => /^\d+$/.test(id))

  const results: SongResult[] = await Promise.all(
    songIds.map(async (songId): Promise<SongResult> => {
      try {
        const [detailRes, lrcText] = await Promise.all([
          fetch(
            `https://music.163.com/api/song/detail/?id=${songId}&ids=[${songId}]`,
            { headers: NET_EASE_HEADERS, signal: AbortSignal.timeout(6000) },
          ),
          fetchLyrics(songId),
        ])

        const detail = await detailRes.json()
        const song = detail.songs?.[0]

        if (!song) {
          return { id: songId, error: 'not_found' }
        }

        return mapSong(song, lrcText)
      } catch (error) {
        console.error(`[api/music] 获取歌曲 ${songId} 失败:`, error)
        return { id: songId, error: String(error) }
      }
    }),
  )

  return NextResponse.json(results)
}
