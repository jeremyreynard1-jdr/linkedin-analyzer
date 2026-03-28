import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const DB_PATH = join(__dirname, 'profiles.db');

function getDb() {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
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
    );

    CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(name);
    CREATE INDEX IF NOT EXISTS idx_profiles_company ON profiles(company);
  `);

  return db;
}

// --- Commands ---

function save(args) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO profiles (name, headline, linkedin_url, company, raw_text, activity_text, analysis, topics, communication_style)
    VALUES (@name, @headline, @linkedin_url, @company, @raw_text, @activity_text, @analysis, @topics, @communication_style)
  `);

  const result = stmt.run({
    name: args.name || null,
    headline: args.headline || null,
    linkedin_url: args.url || null,
    company: args.company || null,
    raw_text: args.raw || null,
    activity_text: args.activity || null,
    analysis: args.analysis || null,
    topics: args.topics || null,
    communication_style: args.style || null,
  });

  console.log(JSON.stringify({ success: true, id: result.lastInsertRowid }));
  db.close();
}

function get(args) {
  const db = getDb();

  let row;
  if (args.id) {
    row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(args.id);
  } else if (args.name) {
    // Fuzzy search by name (case-insensitive, partial match)
    row = db.prepare('SELECT * FROM profiles WHERE name LIKE ? ORDER BY updated_at DESC LIMIT 1')
      .get(`%${args.name}%`);
  }

  if (row) {
    console.log(JSON.stringify(row, null, 2));
  } else {
    console.log(JSON.stringify({ error: 'Profile not found' }));
  }
  db.close();
}

function list() {
  const db = getDb();
  const rows = db.prepare(`
    SELECT id, name, headline, company, linkedin_url,
           created_at, updated_at
    FROM profiles
    ORDER BY updated_at DESC
  `).all();

  console.log(JSON.stringify(rows, null, 2));
  db.close();
}

function update(args) {
  const db = getDb();

  if (!args.id) {
    console.log(JSON.stringify({ error: 'Must provide --id to update' }));
    db.close();
    return;
  }

  // Build dynamic SET clause from provided args
  const fields = [];
  const values = {};

  const fieldMap = {
    name: 'name', headline: 'headline', url: 'linkedin_url',
    company: 'company', raw: 'raw_text', activity: 'activity_text',
    analysis: 'analysis', topics: 'topics', style: 'communication_style',
  };

  for (const [argKey, dbField] of Object.entries(fieldMap)) {
    if (args[argKey] !== undefined) {
      fields.push(`${dbField} = @${dbField}`);
      values[dbField] = args[argKey];
    }
  }

  if (fields.length === 0) {
    console.log(JSON.stringify({ error: 'No fields to update' }));
    db.close();
    return;
  }

  fields.push("updated_at = CURRENT_TIMESTAMP");
  values.id = args.id;

  const sql = `UPDATE profiles SET ${fields.join(', ')} WHERE id = @id`;
  const result = db.prepare(sql).run(values);

  console.log(JSON.stringify({ success: true, changes: result.changes }));
  db.close();
}

function remove(args) {
  const db = getDb();
  if (!args.id) {
    console.log(JSON.stringify({ error: 'Must provide --id to delete' }));
    db.close();
    return;
  }
  const result = db.prepare('DELETE FROM profiles WHERE id = ?').run(args.id);
  console.log(JSON.stringify({ success: true, changes: result.changes }));
  db.close();
}

function search(args) {
  const db = getDb();
  const query = `%${args.query || ''}%`;
  const rows = db.prepare(`
    SELECT id, name, headline, company, linkedin_url, updated_at
    FROM profiles
    WHERE name LIKE @q
       OR headline LIKE @q
       OR company LIKE @q
       OR analysis LIKE @q
       OR topics LIKE @q
    ORDER BY updated_at DESC
  `).all({ q: query });

  console.log(JSON.stringify(rows, null, 2));
  db.close();
}

// --- CLI Argument Parsing ---

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) {
      const key = argv[i].slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        args[key] = next;
        i++;
      } else {
        args[key] = true;
      }
    }
  }
  return args;
}

const command = process.argv[2];
const args = parseArgs(process.argv.slice(3));

switch (command) {
  case 'save':
    save(args);
    break;
  case 'get':
    get(args);
    break;
  case 'list':
    list();
    break;
  case 'update':
    update(args);
    break;
  case 'delete':
    remove(args);
    break;
  case 'search':
    search(args);
    break;
  default:
    console.log(JSON.stringify({
      usage: 'node db.js <command> [options]',
      commands: {
        save: '--name "Name" [--headline "..."] [--company "..."] [--url "..."] [--raw "..."] [--activity "..."] [--analysis \'{"..."}\'] [--topics \'{"..."}\'] [--style "..."]',
        get: '--name "Name" | --id 1',
        list: '(no options)',
        update: '--id 1 [--name "..."] [--analysis \'{"..."}\'] [--activity "..."] ...',
        delete: '--id 1',
        search: '--query "search term"',
      },
    }));
}
