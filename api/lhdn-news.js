// Latest announcements and media releases from LHDN.
//
// hasil.gov.my does not allow other sites to read it from a browser, so this
// small endpoint reads the public page on the server. It serves
// /api/lhdn-news in three places: `npm run dev` and `npm run preview`
// (vite.config.ts), and as a serverless function on Vercel.

const PAGE = 'https://www.hasil.gov.my/en/pengumuman-kenyataan-media/';
const KEEP_MS = 30 * 60 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };

const toText = html => html
  .replace(/<[^>]*>/g, ' ')
  .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))
  .replace(/&(\w+);/g, (entity, name) => ENTITIES[name] ?? entity)
  .replace(/\s+/g, ' ')
  .trim();

const part = (card, name) => toText(card.match(new RegExp(`class="[^"]*pengumuman-kenyataan-${name}[^"]*"[^>]*>([\\s\\S]*?)</(?:span|h5|p)>`))?.[1] ?? '');

export const parseNews = html =>
  [...html.matchAll(/<a href="(https:\/\/www\.hasil\.gov\.my\/[^"]*butiran-media\/\?item=[^"]+)">([\s\S]*?)<\/a>/g)]
    .map(([, url, card]) => {
      const [day, month, year] = part(card, 'date').split(' ');
      return {
        url,
        type: part(card, 'badge'),
        title: part(card, 'title'),
        excerpt: part(card, 'excerpt'),
        date: `${year}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      };
    })
    .filter(item => item.title && /^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(item.date))
    .slice(0, 40);

let saved = null;

const loadNews = async () => {
  if (saved && Date.now() - saved.time < KEEP_MS) return saved.body;
  const response = await fetch(PAGE, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FamilyHub)' }, signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`hasil.gov.my answered ${response.status}`);
  const items = parseNews(await response.text());
  if (!items.length) throw new Error('No news found: the page layout may have changed');
  saved = { time: Date.now(), body: { fetchedAt: new Date().toISOString(), items } };
  return saved.body;
};

export default async function handler(_request, response) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const body = await loadNews();
    response.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
    response.end(JSON.stringify(body));
  } catch (error) {
    console.error('LHDN news:', error);
    response.statusCode = 502;
    response.setHeader('Cache-Control', 'no-store');
    response.end(JSON.stringify({ error: 'LHDN news is not available right now' }));
  }
}
