const express = require('express');
const path = require('path');

const app = express();
const port = Number(process.env.PORT || 3000);
const root = __dirname;

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.all('/api/calendar-bookings', (req, res) => {
  const handler = require(path.join(root, 'api', 'calendar-bookings.js'));
  return handler(req, res);
});

app.all('/api/booking-requests', (req, res) => {
  const handler = require(path.join(root, 'api', 'booking-requests.js'));
  return handler(req, res);
});

app.get(['/admin', '/student', '/'], (_req, res) => {
  res.sendFile(path.join(root, 'index.html'));
});

app.use(express.static(root, {
  extensions: ['html']
}));

app.use((_req, res) => {
  res.status(404).sendFile(path.join(root, 'index.html'));
});

app.listen(port, () => {
  console.log(`Offer acceptance demo listening on http://localhost:${port}`);
});
