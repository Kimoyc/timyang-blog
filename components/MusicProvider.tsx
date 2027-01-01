"use client";

import { createContext, useContext, useState, useRef, useEffect, ReactNode } from 'react';
import { siteConfig } from '../siteConfig';

// 【增强版 LRC 歌词解析】
function parseLrc(lrcText: string) {
  if (!lrcText || lrcText.length > 30000) return [];

  const lines = lrcText.split(/\r?\n/);
  const result = [];

  for (let line of lines) {
    const matches = [...line.matchAll(/\[(\d{2,}):(\d{2})(?:\.(\d{2,3}))?\]/g)];
    if (matches.length > 0) {
      let text = line.replace(/\[\d{2,}:\d{2}(?:\.\d{2,3})?\]/g, '').trim();

      // 剔除控制字符
      const cleanText = text.replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, "");

      if (cleanText) {
        for (const match of matches) {
          const min = parseInt(match[1]);
          const sec = parseInt(match[2]);
          const ms = match[3] ? parseInt(match[3]) : 0;
          const divisor = match[3] && match[3].length === 3 ? 1000 : 100;
          const time = min * 60 + sec + ms / divisor;
          result.push({ time, text: cleanText });
        }
      }
    }
  }
  return result.sort((a, b) => a.time - b.time);
}

// 🌟 1. 扩充 Context 类型，加入 MusicPage 需要的所有属性
type PlayMode = 'loop' | 'single' | 'random';

interface MusicContextType {
  playlist: any[];
  currentIndex: number;
  currentSong: any; // 扩展了 lyrics 属性
  isPlaying: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  currentLyric: string;
  isLoading: boolean;
  volume: number;
  isMuted: boolean;
  playMode: PlayMode;

  togglePlay: () => void;
  nextSong: () => void;
  prevSong: () => void;
  handleSeek: (e: React.ChangeEvent<HTMLInputElement>) => void;
  playSong: (index: number) => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  togglePlayMode: () => void;
  loadMoreSongs: () => Promise<void>;
  hasMoreSongs: boolean;
  isLoadingMore: boolean;
  totalPlaylistCount: number;
}

const MusicContext = createContext<MusicContextType | null>(null);

export function MusicProvider({ children }: { children: ReactNode }) {
  const [playlist, setPlaylist] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [lyrics, setLyrics] = useState<{ time: number; text: string }[]>([]);
  const [currentLyric, setCurrentLyric] = useState("正在连接高可用神经云端...");
  const [isLoading, setIsLoading] = useState(true);

  // 🌟 2. 新增音量和播放模式状态
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playMode, setPlayMode] = useState<PlayMode>('loop');

  const audioRef = useRef<HTMLAudioElement>(null);
  const failedIdsRef = useRef<Set<string>>(new Set());
  const nextOffsetRef = useRef<number>(0);
  const shouldPlayRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const [totalPlaylistCount, setTotalPlaylistCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const attemptPlay = (audio: HTMLAudioElement | null) => {
    if (!audio) return;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((err: any) => {
        // 切歌导致的 AbortError 不应关闭播放意图
        if (err?.name === 'AbortError') return;
        // 浏览器还没缓冲好时交给 onCanPlay 继续尝试
        if (isTransitioningRef.current && err?.name !== 'NotAllowedError') return;
        isTransitioningRef.current = false;
        shouldPlayRef.current = false;
        setIsPlaying(false);
      });
    }
  };

  const mapRawSongs = (rawResults: any[]) =>
    rawResults
      .filter((song: any) => song && song.url && !song.error)
      .map((song: any) => ({
        id: String(song.id || Math.random()),
        title: song.name || '未知歌曲',
        artist: song.artist || song.author || '未知歌手',
        cover: song.cover || song.pic || '/images/cover-default.jpg',
        src: song.url,
        lrcUrl: song.lrcUrl || null,
        lyrics: song.lrc ? parseLrc(song.lrc) : []
      }));

  const PAGE_SIZE = 30;

  useEffect(() => {
    let isMounted = true;
    const fetchMusicData = async () => {
      try {
        const neteasePlaylistId = siteConfig.neteasePlaylist?.id;
        let neteaseRaw: any[] = [];
        let total = 0;

        if (neteasePlaylistId) {
          try {
            const res = await fetch(
              `/api/music?playlistId=${encodeURIComponent(neteasePlaylistId)}&offset=0&limit=${PAGE_SIZE}`
            );
            if (res.ok) {
              total = Number(res.headers.get('X-Total-Count') || '0') || 0;
              const data = await res.json();
              if (Array.isArray(data)) {
                neteaseRaw = data;
                nextOffsetRef.current = PAGE_SIZE;
              }
            }
          } catch {
            neteaseRaw = [];
          }
        }

        let extraRaw: any[] = [];
        if (siteConfig.cloudMusicIds?.length > 0) {
          extraRaw = await fetch(`/api/music?ids=${siteConfig.cloudMusicIds.join(',')}`)
            .then((res) => (res.ok ? res.json() : []))
            .catch(() => []);
        }

        const seenIds = new Set<string>();
        const mergedPlaylist = mapRawSongs([...neteaseRaw, ...extraRaw]).filter((song) => {
          if (seenIds.has(song.id)) return false;
          seenIds.add(song.id);
          return true;
        });

        if (isMounted) {
          if (total > 0) setTotalPlaylistCount(total);
          if (mergedPlaylist.length > 0) {
            failedIdsRef.current.clear();
            setPlaylist(mergedPlaylist);
            setCurrentIndex(0);
          } else {
            setCurrentLyric("云端链路受阻");
          }
          setIsLoading(false);
        }
      } catch (error) {
        if (isMounted) {
          setCurrentLyric("网络初始化失败");
          setIsLoading(false);
        }
      }
    };

    if (siteConfig.neteasePlaylist?.id || siteConfig.cloudMusicIds?.length > 0) {
      fetchMusicData();
    } else {
      setIsLoading(false);
    }

    return () => { isMounted = false; };
  }, []);

  const hasMoreSongs =
    Boolean(siteConfig.neteasePlaylist?.id) &&
    totalPlaylistCount > 0 &&
    nextOffsetRef.current < totalPlaylistCount;

  const loadMoreSongs = async () => {
    const neteasePlaylistId = siteConfig.neteasePlaylist?.id;
    if (!neteasePlaylistId || isLoadingMore || !hasMoreSongs) return;

    setIsLoadingMore(true);
    try {
      const offset = nextOffsetRef.current;
      const res = await fetch(
        `/api/music?playlistId=${encodeURIComponent(neteasePlaylistId)}&offset=${offset}&limit=${PAGE_SIZE}`
      );
      if (res.ok) {
        const total = Number(res.headers.get('X-Total-Count') || '0') || totalPlaylistCount;
        const data = await res.json();
        nextOffsetRef.current = offset + PAGE_SIZE;
        setTotalPlaylistCount(total);
        if (Array.isArray(data) && data.length > 0) {
          const incoming = mapRawSongs(data);
          setPlaylist((prev) => {
            const existingIds = new Set(prev.map((s) => String(s.id)));
            const uniqueIncoming = incoming.filter((s) => !existingIds.has(s.id));
            return uniqueIncoming.length > 0 ? [...prev, ...uniqueIncoming] : prev;
          });
        }
      }
    } finally {
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    if (playlist.length === 0) return;
    let isMounted = true;
    const currentSong = playlist[currentIndex];
    if (!currentSong) return;
    setLyrics([]);
    setCurrentLyric("♪ 正在缓冲 ♪");
    if (currentSong.lyrics && currentSong.lyrics.length > 0) {
      if (isMounted) {
        setLyrics(currentSong.lyrics);
        setCurrentLyric(currentSong.lyrics[0]?.text || "\u266a \u7eaf\u4eab\u97f3\u4e50 \u266a");
      }
    } else if (currentSong.lrcUrl) {
      const targetId = currentSong.id;
      fetch(currentSong.lrcUrl)
        .then(res => (res.ok ? res.text() : ''))
        .then(text => {
          if (isMounted) {
             const parsed = parseLrc(text);
             setLyrics(parsed);
             setCurrentLyric(parsed[0]?.text || "\u266a \u7eaf\u4eab\u97f3\u4e50 \u266a");
             if (parsed.length > 0) {
               setPlaylist(prev =>
                 prev.map((song) =>
                   song.id === targetId ? { ...song, lyrics: parsed } : song
                 )
               );
             }
          }
        })
        .catch(() => { if (isMounted) setCurrentLyric("\u266a \u7eaf\u4eab\u97f3\u4e50 \u266a"); });
    } else {
      setCurrentLyric("♪ 暂无歌词 ♪");
    }

    if (shouldPlayRef.current && audioRef.current) {
      isTransitioningRef.current = true;
      attemptPlay(audioRef.current);
    }
    return () => { isMounted = false; };
  }, [currentIndex, playlist.length]); // 移除 playlist 依赖防止无限循环，只依赖长度

  // 🌟 4. 同步音量到 audio 元素
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      shouldPlayRef.current = false;
      isTransitioningRef.current = false;
      audio.pause();
      setIsPlaying(false);
    } else {
      shouldPlayRef.current = true;
      isTransitioningRef.current = false;
      setIsPlaying(true);
      attemptPlay(audio);
    }
  };

  // 🌟 5. 重写 nextSong，加入对随机模式的处理
  const nextSong = () => {
    if (playlist.length <= 1) return;
    if (shouldPlayRef.current) isTransitioningRef.current = true;
    setCurrentTime(0);
    setProgress(0);
    if (playMode === 'random') {
      setCurrentIndex((prev) => {
        const next = Math.floor(Math.random() * playlist.length);
        return next === prev ? (prev + 1) % playlist.length : next;
      });
    } else {
      setCurrentIndex((prev) => (prev + 1) % playlist.length);
    }
  };

  const prevSong = () => {
    if (playlist.length <= 1) return;
    if (shouldPlayRef.current) isTransitioningRef.current = true;
    setCurrentTime(0);
    setProgress(0);
    if (playMode === 'random') {
      setCurrentIndex((prev) => {
        const next = Math.floor(Math.random() * playlist.length);
        return next === prev ? (prev - 1 + playlist.length) % playlist.length : next;
      });
    } else {
      setCurrentIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
    }
  };

  // 🌟 6. 暴露直接播放指定歌曲的方法
  const playSong = (index: number) => {
    shouldPlayRef.current = true;
    isTransitioningRef.current = true;
    setCurrentTime(0);
    setProgress(0);
    setCurrentIndex(index);
    setIsPlaying(true); // 保证切歌后自动播放
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const { currentTime, duration } = audioRef.current;
      setCurrentTime(currentTime);
      setDuration(duration || 0);
      setProgress((currentTime / (duration || 1)) * 100);

      if (lyrics.length > 0) {
        let index = lyrics.length - 1;
        while (index >= 0 && currentTime < lyrics[index].time) index--;
        const activeLyric = lyrics[index];
        if (activeLyric && activeLyric.text !== currentLyric) {
          setCurrentLyric(activeLyric.text);
        }
      }
    }
  };

  // 🌟 7. 处理歌曲结束（保持播放意图，避免被浏览器自动派发的 pause 事件中断）
  const handleEnded = () => {
    shouldPlayRef.current = true;
    isTransitioningRef.current = true;
    setIsPlaying(true);
    if (playMode === 'single' && audioRef.current) {
      audioRef.current.currentTime = 0;
      attemptPlay(audioRef.current);
    } else if (playlist.length > 1) {
      nextSong();
    } else if (audioRef.current) {
      audioRef.current.currentTime = 0;
      attemptPlay(audioRef.current);
    }
  };

  // 🌟 8. 处理音频加载失败（VIP/版权受限/外链失效时自动跳过，避免死循环）
  const handleAudioError = () => {
    if (!currentSong) return;
    const currentId = String(currentSong.id);
    failedIdsRef.current.add(currentId);

    if (playlist.length > 1 && failedIdsRef.current.size < playlist.length) {
      const nextIndex = playlist.findIndex(
        (song, idx) => idx !== currentIndex && !failedIdsRef.current.has(String(song.id))
      );
      if (nextIndex !== -1) {
        if (shouldPlayRef.current) isTransitioningRef.current = true;
        setCurrentLyric("当前曲目暂不可播放，已自动切换");
        setCurrentTime(0);
        setProgress(0);
        setCurrentIndex(nextIndex);
        return;
      }
    }

    isTransitioningRef.current = false;
    shouldPlayRef.current = false;
    setIsPlaying(false);
    setCurrentLyric("当前歌单暂无可播放音频");
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newProgress = Math.max(0, Math.min(100, Number(e.target.value)));
    if (!Number.isFinite(newProgress)) return;
    setProgress(newProgress);
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const targetTime = (newProgress / 100) * audio.duration;
    setCurrentTime(targetTime);
    try {
      let seekTarget = targetTime;
      if (audio.seekable.length > 0) {
        const start = audio.seekable.start(0);
        const end = audio.seekable.end(audio.seekable.length - 1);
        seekTarget = Math.min(end, Math.max(start, targetTime));
      }
      audio.currentTime = seekTarget;
    } catch {
      /* 媒体尚未就绪时忽略，等待后续可拖动 */
    }
  };

  const setVolume = (val: number) => {
    setVolumeState(val);
    if (isMuted && val > 0) setIsMuted(false);
  };

  const toggleMute = () => setIsMuted(!isMuted);

  const togglePlayMode = () => {
    setPlayMode(prev => {
      if (prev === 'loop') return 'single';
      if (prev === 'single') return 'random';
      return 'loop';
    });
  };

  const currentSong = playlist[currentIndex];

  return (
    <MusicContext.Provider value={{
        playlist, currentIndex, currentSong, isPlaying, progress, currentTime, duration, currentLyric, isLoading,
        volume, isMuted, playMode, // 暴露新状态
        togglePlay, nextSong, prevSong, handleSeek,
        playSong, setVolume, toggleMute, togglePlayMode,
        loadMoreSongs, hasMoreSongs, isLoadingMore, totalPlaylistCount // 暴露歌单分页方法
    }}>
      {children}
      {currentSong && (
        <audio
          ref={audioRef}
          src={currentSong.src}
          preload="metadata"
          onPlay={() => {
            isTransitioningRef.current = false;
            shouldPlayRef.current = true;
            setIsPlaying(true);
          }}
          onPause={() => {
            // 切歌或自然播完时浏览器会先触发 pause，不要把播放意图清掉
            if (audioRef.current?.ended || isTransitioningRef.current) return;
            shouldPlayRef.current = false;
            setIsPlaying(false);
          }}
          onCanPlay={() => {
            if (shouldPlayRef.current && isTransitioningRef.current && audioRef.current?.paused) {
              attemptPlay(audioRef.current);
            }
          }}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded} // 使用我们重写的结束处理
          onError={handleAudioError}
          onLoadedMetadata={handleTimeUpdate}
        />
      )}
    </MusicContext.Provider>
  );
}

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) throw new Error("useMusic must be used within MusicProvider");
  return context;
};
