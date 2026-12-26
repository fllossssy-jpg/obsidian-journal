export default async function handler(_req: any, res: any) {
  try {
    const upstream = await fetch('https://nfs.faireconomy.media/ff_calendar_thisweek.json', {
      headers: { 'User-Agent': 'Obsidian-Journal-PWA/1.0' },
    });
    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'Upstream error' });
    }
    const data = await upstream.json();
    res.setHeader('Cache-Control', 's-maxage=900, stale-while-revalidate=1800');
    return res.status(200).json(data);
  } catch (err: any) {
    return res.status(502).json({ error: err?.message || 'Failed to fetch news' });
  }
}
