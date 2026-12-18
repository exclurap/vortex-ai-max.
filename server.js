import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_FOOTBALL_KEY;
const API_BASE = 'https://v3.football.api-sports.io';
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function football(pathname, params = {}) {
  if (!API_KEY) throw new Error('Clé API non configurée côté serveur.');
  const url = new URL(API_BASE + pathname);
  for (const [k,v] of Object.entries(params)) if (v !== undefined && v !== '') url.searchParams.set(k, v);
  const response = await fetch(url, { headers: { 'x-apisports-key': API_KEY } });
  if (!response.ok) throw new Error(`API-Football répond ${response.status}`);
  const data = await response.json();
  if (data.errors && Object.keys(data.errors).length) throw new Error(JSON.stringify(data.errors));
  return data;
}

app.get('/api/status', (_req,res) => res.json({ configured: Boolean(API_KEY), provider: 'API-Football', mode: API_KEY ? 'live' : 'demo' }));
app.get('/api/fixtures', async (req,res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0,10);
    const data = await football('/fixtures', { date, timezone: 'Europe/Paris' });
    res.json({ response: data.response || [], results: data.results || 0 });
  } catch (e) { res.status(502).json({ error: e.message }); }
});
app.get('/api/fixture/:id/statistics', async (req,res) => {
  try { const data = await football('/fixtures/statistics', { fixture: req.params.id }); res.json(data.response || []); }
  catch(e) { res.status(502).json({error:e.message}); }
});
app.get('/api/fixture/:id/players', async (req,res) => {
  try { const data = await football('/fixtures/players', { fixture: req.params.id }); res.json(data.response || []); }
  catch(e) { res.status(502).json({error:e.message}); }
});
app.get('/api/players', async (req,res) => {
  try {
    const { league, season, team } = req.query;
    if (!league || !season) return res.status(400).json({error:'Paramètres league et season requis.'});
    const data = await football('/players', { league, season, team, page: req.query.page || 1 });
    res.json({response:data.response || [], paging:data.paging || {}});
  } catch(e) { res.status(502).json({error:e.message}); }
});
app.get('/api/odds', async (req,res) => {
  try {
    if (!req.query.fixture) return res.status(400).json({error:'Paramètre fixture requis.'});
    const data = await football('/odds', { fixture:req.query.fixture, bookmaker:req.query.bookmaker });
    res.json(data.response || []);
  } catch(e) { res.status(502).json({error:e.message}); }
});
app.get('*', (_req,res) => res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT, () => console.log(`VORTEX AI MAX actif sur le port ${PORT}`));
