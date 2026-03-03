import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS user_settings (
    user_id TEXT PRIMARY KEY,
    theme TEXT DEFAULT 'light',
    accent_color TEXT DEFAULT 'indigo',
    currency TEXT DEFAULT 'INR',
    gold_unit TEXT DEFAULT 'gram',
    silver_unit TEXT DEFAULT 'kg',
    rhodium_unit TEXT DEFAULT 'gram',
    price_alerts_enabled INTEGER DEFAULT 0,
    price_alert_threshold REAL DEFAULT 5.0,
    email_notifications INTEGER DEFAULT 0,
    ai_suggestions INTEGER DEFAULT 1,
    risk_alerts INTEGER DEFAULT 1,
    prediction_confidence INTEGER DEFAULT 1
  );
`);

// Insert default user if not exists
const stmt = db.prepare('INSERT OR IGNORE INTO user_settings (user_id) VALUES (?)');
stmt.run('default_user');

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/settings', (req, res) => {
    // In a real app, user_id comes from auth session
    const userId = 'default_user';
    const settings = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
    res.json(settings);
  });

  app.post('/api/settings', (req, res) => {
    const userId = 'default_user';
    const {
      theme, accent_color, currency, gold_unit, silver_unit, rhodium_unit,
      price_alerts_enabled, price_alert_threshold, email_notifications,
      ai_suggestions, risk_alerts, prediction_confidence
    } = req.body;

    const updateStmt = db.prepare(`
      UPDATE user_settings SET
        theme = ?, accent_color = ?, currency = ?, gold_unit = ?, silver_unit = ?, rhodium_unit = ?,
        price_alerts_enabled = ?, price_alert_threshold = ?, email_notifications = ?,
        ai_suggestions = ?, risk_alerts = ?, prediction_confidence = ?
      WHERE user_id = ?
    `);

    updateStmt.run(
      theme, accent_color, currency, gold_unit, silver_unit, rhodium_unit,
      price_alerts_enabled ? 1 : 0, price_alert_threshold, email_notifications ? 1 : 0,
      ai_suggestions ? 1 : 0, risk_alerts ? 1 : 0, prediction_confidence ? 1 : 0,
      userId
    );

    res.json({ success: true, message: 'Settings updated successfully' });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
