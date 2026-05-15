/**
 * useHomeContent — single data hook for the Home screen.
 *
 * - Fetches trending movies + TV + user-specific rows in parallel
 * - Caches results in module-level refs so re-renders are instant
 * - Exposes `refresh()` to manually re-fetch
 * - Exposes `refresh()` to manually re-fetch
 */
import { useQuery } from '@tanstack/react-query';
import { api, MediaItem } from '../lib/api';

const WORKER_URL = 'https://content-proxy.v1b3-content.workers.dev';

interface HomeData {
  trendingMovies: MediaItem[];
  trendingTv: MediaItem[];
  continueWatching: MediaItem[];
  recentlyWatched: MediaItem[];
  netflixOriginals: MediaItem[];
  amazonPrime: MediaItem[];
  hboMax: MediaItem[];
  appleTv: MediaItem[];
  userWatchlist: MediaItem[];
  topRatedMovies: MediaItem[];
  topRatedTv: MediaItem[];
}

const EMPTY: HomeData = {
  trendingMovies: [],
  trendingTv: [],
  continueWatching: [],
  recentlyWatched: [],
  netflixOriginals: [],
  amazonPrime: [],
  hboMax: [],
  appleTv: [],
  userWatchlist: [],
  topRatedMovies: [],
  topRatedTv: [],
};

function normalize(items: any[]): MediaItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item: any) => ({
    ...item,
    id: String(item.id || item.content_id || ''),
    poster_path: item.posterPath || item.poster_path || null,
    backdrop_path: item.backdropPath || item.backdrop_path || null,
    logo_path: item.logoPath || item.logo_path || null,
    title: item.title || item.name || 'Untitled',
    media_type: item.media_type || item.mediaType || item.content_type || 'movie',
  }));
}

async function fetchAll(): Promise<HomeData> {
  const [moviesRes, tvRes, cw, rw, netflixRes, primeRes, hboRes, appleRes, favRes, topMoviesRes, topTvRes] = await Promise.allSettled([
    fetch(`${WORKER_URL}/trending/movie/week`).then(r => r.json()),
    fetch(`${WORKER_URL}/trending/tv/week`).then(r => r.json()),
    api.get('/v1/user/continue-watching'),
    api.get('/v1/user/recently-watched'),
    // Provider Specifics - Focused on Latest (2024-2025) + Popular
    fetch(`${WORKER_URL}/discover/tv?with_networks=213&first_air_date.gte=2024-01-01&sort_by=popularity.desc`).then(r => r.json()),
    fetch(`${WORKER_URL}/discover/movie?with_watch_providers=119&watch_region=IN&primary_release_date.gte=2024-01-01&sort_by=popularity.desc`).then(r => r.json()),
    fetch(`${WORKER_URL}/discover/tv?with_networks=49&first_air_date.gte=2024-01-01&sort_by=popularity.desc`).then(r => r.json()),
    fetch(`${WORKER_URL}/discover/tv?with_networks=2552&first_air_date.gte=2024-01-01&sort_by=popularity.desc`).then(r => r.json()),
    api.get('/v1/user/watchlist'),
    fetch(`${WORKER_URL}/movie/top_rated`).then(r => r.json()),
    fetch(`${WORKER_URL}/tv/top_rated`).then(r => r.json()),
  ]);
  
  const extract = (res: PromiseSettledResult<any>, path: string[]) => {
    if (res.status !== 'fulfilled') return [];
    let val = res.value;
    for (const key of path) val = val?.[key];
    return Array.isArray(val) ? val : [];
  };

  const trendingMovies = normalize(extract(moviesRes, ['data', 'results']));
  const trendingTv = normalize(extract(tvRes, ['data', 'results']));

  // ── Parallel Logo Enrichment for Hero Items (Top 5) ──
  const heroItems = trendingMovies.slice(0, 5);
  const fetchLogo = async (item: MediaItem) => {
    try {
      const type = item.media_type === 'tv' ? 'tv' : 'movie';
      const url = `${WORKER_URL}/${type}/${item.id}?append_to_response=images&include_image_language=en,null`;
      const res = await fetch(url);
      const data = await res.json();
      const logos = data?.data?.images?.logos || data?.images?.logos;
      if (logos && logos.length > 0) {
        const logo = logos.find((l: any) => l.iso_639_1 === 'en') || logos[0];
        item.logo_path = logo?.file_path || null;
      }
    } catch (e) {
      console.warn(`[useHomeContent] Logo fetch failed for ${item.id}`);
    }
  };

  await Promise.allSettled(heroItems.map(fetchLogo));

  // Watchlist items from DB have UUID as `id` and TMDB id as `content_id`.
  // We must build the set from `content_id` (the TMDB id) so comparisons
  // against trending/discovered items (which use TMDB id as their id) work.
  const rawWatchlist = extract(favRes, ['data']) as any[];
  const watchlistIdSet = new Set(
    rawWatchlist.map((f: any) => String(f.content_id || f.id || ''))
  );
  const userWatchlist = normalize(rawWatchlist);
  const markWatchlist = (items: MediaItem[]) =>
    items.map((item) => ({
      ...item,
      is_in_watchlist: watchlistIdSet.has(String(item.id || item.content_id || '')),
    }));

  return {
    trendingMovies: markWatchlist(trendingMovies),
    trendingTv: markWatchlist(trendingTv),
    continueWatching: markWatchlist(normalize(extract(cw, ['data']))),
    recentlyWatched: markWatchlist(normalize(extract(rw, ['data']))),
    netflixOriginals: markWatchlist(normalize(extract(netflixRes, ['data', 'results']))),
    amazonPrime: markWatchlist(normalize(extract(primeRes, ['data', 'results']))),
    hboMax: markWatchlist(normalize(extract(hboRes, ['data', 'results']))),
    appleTv: markWatchlist(normalize(extract(appleRes, ['data', 'results']))),
    userWatchlist,
    topRatedMovies: markWatchlist(normalize(extract(topMoviesRes, ['data', 'results']))),
    topRatedTv: markWatchlist(normalize(extract(topTvRes, ['data', 'results']))),
  };
}

export function useHomeContent() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['homeContent'],
    queryFn: fetchAll,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 30, // 30 minutes
    refetchOnWindowFocus: true,
  });

  return { 
    ...(data ?? EMPTY), 
    loading: isLoading, 
    error: error?.message ?? null, 
    refresh: refetch 
  };
}
