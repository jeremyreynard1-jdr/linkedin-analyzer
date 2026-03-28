import { createClient } from '@libsql/client';

let _client = null;
let _initialized = false;

function getEnv(key) {
  return process.env[key];
}

function getClient() {
  if (!_client) {
    const url = (getEnv('TURSO_DATABASE_URL') || '').trim();
    const authToken = (getEnv('TURSO_AUTH_TOKEN') || '').trim();
    if (!url) throw new Error('TURSO_DATABASE_URL is not set');
    _client = createClient({ url, authToken });
  }
  return _client;
}

async function ensureSchema() {
  if (_initialized) return;
  const client = getClient();

  await client.execute(`
    CREATE TABLE IF NOT EXISTS profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      headline TEXT,
      linkedin_url TEXT,
      company TEXT,
      raw_text TEXT,
      activity_text TEXT,
      analysis TEXT,
      topics TEXT,
      communication_style TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await client.execute(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await client.execute('CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name)');
  await client.execute('CREATE INDEX IF NOT EXISTS idx_profiles_company ON profiles(company)');

  _initialized = true;
}

async function db() {
  await ensureSchema();
  return getClient();
}

export async function getAllProfiles() {
  const client = await db();
  const result = await client.execute(
    'SELECT id, name, headline, company, linkedin_url, topics, analysis, created_at, updated_at FROM profiles ORDER BY updated_at DESC'
  );
  return result.rows;
}

export async function getProfile(id) {
  const client = await db();
  const result = await client.execute({
    sql: 'SELECT * FROM profiles WHERE id = ?',
    args: [id],
  });
  return result.rows[0] || null;
}

export async function searchProfiles(query) {
  const client = await db();
  const q = `%${query}%`;
  const result = await client.execute({
    sql: `SELECT id, name, headline, company, linkedin_url, topics, analysis, updated_at
          FROM profiles
          WHERE name LIKE ? OR headline LIKE ? OR company LIKE ?
             OR analysis LIKE ? OR topics LIKE ?
          ORDER BY updated_at DESC`,
    args: [q, q, q, q, q],
  });
  return result.rows;
}

export async function saveProfile(data) {
  const client = await db();
  const result = await client.execute({
    sql: `INSERT INTO profiles (name, headline, linkedin_url, company, raw_text, activity_text, analysis, topics, communication_style)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      data.name || null,
      data.headline || null,
      data.linkedin_url || null,
      data.company || null,
      data.raw_text || null,
      data.activity_text || null,
      data.analysis ? JSON.stringify(data.analysis) : null,
      data.topics ? JSON.stringify(data.topics) : null,
      data.communication_style || null,
    ],
  });
  return { id: Number(result.lastInsertRowid) };
}

export async function updateProfile(id, data) {
  const client = await db();
  const fields = [];
  const args = [];

  const fieldMap = {
    name: 'name', headline: 'headline', linkedin_url: 'linkedin_url',
    company: 'company', raw_text: 'raw_text', activity_text: 'activity_text',
    analysis: 'analysis', topics: 'topics', communication_style: 'communication_style',
  };

  for (const [key, dbField] of Object.entries(fieldMap)) {
    if (data[key] !== undefined) {
      let val = data[key];
      if ((key === 'analysis' || key === 'topics') && typeof val === 'object') {
        val = JSON.stringify(val);
      }
      fields.push(`${dbField} = ?`);
      args.push(val);
    }
  }

  if (fields.length === 0) return { changes: 0 };

  fields.push('updated_at = CURRENT_TIMESTAMP');
  args.push(id);

  const sql = `UPDATE profiles SET ${fields.join(', ')} WHERE id = ?`;
  const result = await client.execute({ sql, args });
  return { changes: result.rowsAffected };
}

export async function deleteProfile(id) {
  const client = await db();
  const result = await client.execute({
    sql: 'DELETE FROM profiles WHERE id = ?',
    args: [id],
  });
  return { changes: result.rowsAffected };
}

export async function getMyProfile() {
  const client = await db();
  const result = await client.execute({
    sql: "SELECT value FROM settings WHERE key = 'my_profile'",
    args: [],
  });
  return result.rows[0] ? result.rows[0].value : null;
}

export async function saveMyProfile(text) {
  const client = await db();
  await client.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES ('my_profile', ?, CURRENT_TIMESTAMP)
          ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP`,
    args: [text, text],
  });
  return { success: true };
}

export async function getMyActivity() {
  const client = await db();
  const result = await client.execute({
    sql: "SELECT value FROM settings WHERE key = 'my_activity'",
    args: [],
  });
  return result.rows[0] ? result.rows[0].value : null;
}

export async function saveMyActivity(text) {
  const client = await db();
  await client.execute({
    sql: `INSERT INTO settings (key, value, updated_at) VALUES ('my_activity', ?, CURRENT_TIMESTAMP)
          ON CONFLICT(key) DO UPDATE SET value = ?, updated_at = CURRENT_TIMESTAMP`,
    args: [text, text],
  });
  return { success: true };
}
