const fs = require('fs/promises');
const path = require('path');

const DATA_DIR = path.join(process.cwd(), '.demo-data');
const DATA_FILE = path.join(DATA_DIR, 'booking-requests.json');

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function ensureStore() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch (error) {
    await fs.writeFile(DATA_FILE, '[]', 'utf8');
  }
}

async function readStore() {
  await ensureStore();
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

async function writeStore(records) {
  await ensureStore();
  await fs.writeFile(DATA_FILE, JSON.stringify(Array.isArray(records) ? records : [], null, 2), 'utf8');
}

module.exports = async (req, res) => {
  try {
    if (req.method === 'GET') {
      const records = await readStore();
      return json(res, 200, { items: records });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});

    if (req.method === 'POST') {
      const records = await readStore();
      const next = body?.item;
      if (!next || typeof next !== 'object') {
        return json(res, 400, { error: 'Missing item payload.' });
      }
      const filtered = records.filter((item) => item?.id !== next.id);
      const updated = [next, ...filtered];
      await writeStore(updated);
      return json(res, 200, { item: next, items: updated });
    }

    if (req.method === 'PATCH') {
      const requestId = String(body?.requestId || '').trim();
      const updates = body?.updates;
      if (!requestId || !updates || typeof updates !== 'object') {
        return json(res, 400, { error: 'Missing requestId or updates.' });
      }

      const records = await readStore();
      let matched = false;
      const updated = records.map((item) => {
        if (String(item?.id || '') !== requestId) return item;
        matched = true;
        return { ...item, ...updates };
      });

      if (!matched) {
        return json(res, 404, { error: 'Booking request not found.' });
      }

      await writeStore(updated);
      return json(res, 200, {
        item: updated.find((item) => String(item?.id || '') === requestId) || null,
        items: updated
      });
    }

    return json(res, 405, { error: 'Method not allowed' });
  } catch (error) {
    return json(res, 500, { error: error.message || 'Unexpected server error' });
  }
};
