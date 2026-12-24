import { loadLocal, saveLocal } from '../storage';

export interface NewsItem {
  url: string;
  type: string;
  title: string;
  excerpt: string;
  date: string;
}
export interface News { fetchedAt: string; items: NewsItem[] }

const STORAGE_KEY = 'fh_lhdn_news';

/** The last list that was loaded, so there is something to read offline */
export const savedNews = () => loadLocal<News | null>(STORAGE_KEY, null);

export const fetchNews = async (): Promise<News> => {
  const response = await fetch('/api/lhdn-news');
  // Hosts without the endpoint answer with the app's own HTML page
  if (!response.ok || !response.headers.get('content-type')?.includes('json')) throw new Error('LHDN news is not available');
  const news: News = await response.json();
  saveLocal(STORAGE_KEY, news);
  return news;
};
