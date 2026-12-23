const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DATA = path.join(process.env.DATA_DIR || path.join(__dirname, 'data'), 'enquiries.json');
const PUB = path.join(__dirname, 'public');
const FILES = { '/': 'index.html', '/admin': 'admin.html', '/logo.jpg': 'logo.jpg' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.jpg': 'image/jpeg' };
const hits = new Map();

const load = () => fs.existsSync(DATA) ? JSON.parse(fs.readFileSync(DATA, 'utf8')) : [];
const save = list => {
  fs.mkdirSync(path.dirname(DATA), { recursive: true });
  fs.writeFileSync(DATA + '.tmp', JSON.stringify(list, null, 2));
  fs.renameSync(DATA + '.tmp', DATA);
};
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};
const limited = (key, max) => {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter(t => now - t < 600000);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > max;
};
const isAdmin = req => {
  if (!ADMIN_PASSWORD) return false;
  const hash = s => crypto.createHash('sha256').update(String(s)).digest();
  return crypto.timingSafeEqual(hash(req.headers['x-admin-password']), hash(ADMIN_PASSWORD));
};

http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  const ip = req.socket.remoteAddress;

  if (req.method === 'POST' && url === '/api/enquiries') {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 10000) req.destroy(); });
    req.on('end', () => {
      try {
        const b = JSON.parse(raw);
        const clean = (v, n) => String(v || '').trim().slice(0, n);
        const e = {
          name: clean(b.name, 80), phone: clean(b.phone, 20), email: clean(b.email, 120),
          service: clean(b.service, 60), message: clean(b.message, 1000)
        };
        if (!e.name || !/^\+?[\d\s-]{8,20}$/.test(e.phone))
          return send(res, 400, { error: 'Enter your name and a valid phone number.' });
        if (limited('post' + ip, 30))
          return send(res, 429, { error: 'Too many enquiries. Please try again in 10 minutes.' });
        save([{ id: crypto.randomUUID(), date: new Date().toISOString(), ...e }, ...load()]);
        send(res, 201, { ok: true });
      } catch (err) {
        console.error(err);
        send(res, 500, { error: 'Your enquiry was not saved. Please try again.' });
      }
    });
    return;
  }

  if (req.method === 'GET' && url === '/api/enquiries') {
    if ((hits.get('bad' + ip) || []).filter(t => Date.now() - t < 600000).length >= 10)
      return send(res, 429, { error: 'Too many wrong attempts. Wait 10 minutes.' });
    if (!isAdmin(req)) { limited('bad' + ip, 10); return send(res, 401, { error: 'Wrong password.' }); }
    return send(res, 200, load());
  }

  const file = FILES[url];
  if (req.method === 'GET' && file)
    return send(res, 200, fs.readFileSync(path.join(PUB, file)), TYPES[path.extname(file)]);
  send(res, 404, { error: 'Not found' });
}).listen(PORT, () => console.log(`PJ Innovations running at http://localhost:${PORT}`));
