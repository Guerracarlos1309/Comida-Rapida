const { Pool } = require('pg');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');
const dotenv = require('dotenv');
const MENU_SEED = require('./data/menuSeed');

dotenv.config();

const DEFAULT_SITE_SETTINGS = {
  business_name: 'Tavos Hot-Dogs',
  tagline: 'Comida rápida fresca y entrega directa a tu puerta',
  hero_title: 'Sabores Especiales',
  hero_highlight: 'Directo a tu Puerta',
  hero_subtitle: 'Personaliza cada producto a tu gusto, marca tu ubicación en el mapa, elige tu moneda (USD $, COP $, Bs. VES) y recibe confirmación directa en cocina.',
  hero_image_url: '/images/hotdog_hero.png',
  logo_url: '/images/hotdog_hero.png',
  phone: '+58 424 784 2726',
  whatsapp_number: '584247842726',
  address: 'Calle Principal, Zona Centro',
  schedule_text: 'Abiertos todos los días: 5:00 PM - 1:00 AM',
  delivery_fee_usd: 2.50,
  background_preset: 'navy-electric',
  custom_background_url: '',
  background_overlay_opacity: 0.72,
  primary_color: '#00a8e8',
  secondary_color: '#f59e0b'
};

let dbType = 'sqlite';
let pgPool = null;
let sqliteDb = null;

// Currency exchange rates (relative to USD)
const EXCHANGE_RATES = {
  USD: 1,
  COP: 4000, // 1 USD = 4,000 COP
  VES: 40    // 1 USD = 40 VES (Bolívares)
};

async function initDb() {
  const pgConnectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/comida_rapida';
  
  // Try connecting to PostgreSQL first
  try {
    const testPool = new Pool({
      connectionString: pgConnectionString,
      connectionTimeoutMillis: 2000,
    });
    const res = await testPool.query('SELECT NOW()');
    console.log('✅ Conectado exitosamente a la base de datos PostgreSQL:', res.rows[0].now);
    pgPool = testPool;
    dbType = 'postgres';
    return;
  } catch (err) {
    console.log('⚠️ No se pudo conectar a PostgreSQL local (o no está corriendo). Iniciando motor SQLite optimizado para ejecución instantánea...');
  }

  // Fallback to SQLite
  try {
    sqliteDb = await open({
      filename: path.join(__dirname, 'data.sqlite'),
      driver: sqlite3.Database
    });

    // Create tables in SQLite
    await sqliteDb.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT,
        address_lat REAL,
        address_lng REAL,
        address_details TEXT,
        role TEXT DEFAULT 'customer',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS businesses (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        tagline TEXT,
        description TEXT,
        logo_url TEXT,
        banner_url TEXT,
        phone TEXT NOT NULL,
        whatsapp_number TEXT NOT NULL,
        address TEXT NOT NULL,
        rating REAL DEFAULT 4.9,
        delivery_fee_usd REAL DEFAULT 2.00,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS menu_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        business_id INTEGER DEFAULT 1,
        category TEXT NOT NULL DEFAULT 'General',
        name TEXT NOT NULL,
        description TEXT DEFAULT '',
        price_usd REAL NOT NULL,
        image_url TEXT DEFAULT '/images/hotdog_hero.png',
        badge TEXT DEFAULT '',
        is_available INTEGER DEFAULT 1,
        options TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS site_settings (
        id INTEGER PRIMARY KEY,
        business_name TEXT NOT NULL,
        tagline TEXT,
        hero_title TEXT,
        hero_highlight TEXT,
        hero_subtitle TEXT,
        hero_image_url TEXT,
        logo_url TEXT,
        phone TEXT,
        whatsapp_number TEXT,
        address TEXT,
        schedule_text TEXT,
        delivery_fee_usd REAL DEFAULT 2.50,
        background_preset TEXT DEFAULT 'navy-electric',
        custom_background_url TEXT DEFAULT '',
        background_overlay_opacity REAL DEFAULT 0.72,
        primary_color TEXT DEFAULT '#00a8e8',
        secondary_color TEXT DEFAULT '#f59e0b',
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_code TEXT UNIQUE NOT NULL,
        business_id INTEGER,
        user_id INTEGER,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        delivery_address TEXT NOT NULL,
        delivery_lat REAL,
        delivery_lng REAL,
        delivery_notes TEXT,
        currency TEXT NOT NULL DEFAULT 'USD',
        currency_rate REAL DEFAULT 1.0,
        payment_method TEXT NOT NULL,
        subtotal_usd REAL NOT NULL,
        delivery_fee_usd REAL NOT NULL,
        total_usd REAL NOT NULL,
        total_in_currency REAL NOT NULL,
        items TEXT NOT NULL,
        status TEXT DEFAULT 'PENDIENTE',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Seed default businesses if empty
    const busCount = await sqliteDb.get('SELECT COUNT(*) as count FROM businesses');
    if (busCount.count === 0) {
      await sqliteDb.run(`
        INSERT INTO businesses (name, slug, tagline, description, logo_url, banner_url, phone, whatsapp_number, address, delivery_fee_usd)
        VALUES 
        ('Smash & Dog Gourmet', 'smash-dog', 'Las mejores Hamburguesas Smash y Perros Calientes Artesanales', 'Especialistas en hamburguesas doble carne de res angus aplastada con queso fundido y perros calientes cargados.', '/images/burger_hero.png', '/images/burger_hero.png', '+57 300 123 4567', '573001234567', 'Calle 100 #15-24, Zona Gourmet', 2.50),
        ('El Rey del Perro Caliente', 'el-rey-del-perro', 'Perros Calientes Gigantes y Salvajes', 'Perros calientes especiales con salchicha suiza, tocineta ahumada, queso fundido, papa fosforito, huevo de codorniz.', '/images/hotdog_hero.png', '/images/hotdog_hero.png', '+58 414 123 4567', '584141234567', 'Av. Principal Las Mercedes, Edif. Fast Food', 2.00),
        ('Urban Smash Burger', 'urban-smash', 'Hamburguesas Urbanas y Papas Cargadas', 'Hamburguesas con carne madurada, queso cheddar derretido, tocino crujiente y cebolla caramelizada.', '/images/combo_hero.png', '/images/combo_hero.png', '+1 305 123 4567', '13051234567', '777 Brickell Ave, Miami, FL', 3.00)
      `);
    }

    // Seed default menu_items if empty
    const menuCount = await sqliteDb.get('SELECT COUNT(*) as count FROM menu_items');
    if (menuCount.count === 0 && Array.isArray(MENU_SEED)) {
      for (const item of MENU_SEED) {
        await sqliteDb.run(
          `INSERT INTO menu_items (id, business_id, category, name, description, price_usd, image_url, badge, is_available, options)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            item.id,
            1,
            item.category || 'General',
            item.name,
            item.description || '',
            Number(item.price_usd) || 0,
            item.image_url || '/images/hotdog_hero.png',
            item.badge || '',
            1,
            JSON.stringify(item.options || [])
          ]
        );
      }
    }

    // Migrate site_settings columns if upgrading an existing SQLite DB
    const settingsCols = await sqliteDb.all('PRAGMA table_info(site_settings)');
    const colNames = settingsCols.map((c) => c.name);
    if (!colNames.includes('primary_color')) {
      await sqliteDb.exec("ALTER TABLE site_settings ADD COLUMN primary_color TEXT DEFAULT '#00a8e8'");
    }
    if (!colNames.includes('secondary_color')) {
      await sqliteDb.exec("ALTER TABLE site_settings ADD COLUMN secondary_color TEXT DEFAULT '#f59e0b'");
    }

    // Seed default site_settings if empty
    const settingsRow = await sqliteDb.get('SELECT id FROM site_settings WHERE id = 1');
    if (!settingsRow) {
      await sqliteDb.run(
        `INSERT INTO site_settings (id, business_name, tagline, hero_title, hero_highlight, hero_subtitle, hero_image_url, logo_url, phone, whatsapp_number, address, schedule_text, delivery_fee_usd, background_preset, custom_background_url, background_overlay_opacity, primary_color, secondary_color)
         VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          DEFAULT_SITE_SETTINGS.business_name,
          DEFAULT_SITE_SETTINGS.tagline,
          DEFAULT_SITE_SETTINGS.hero_title,
          DEFAULT_SITE_SETTINGS.hero_highlight,
          DEFAULT_SITE_SETTINGS.hero_subtitle,
          DEFAULT_SITE_SETTINGS.hero_image_url,
          DEFAULT_SITE_SETTINGS.logo_url,
          DEFAULT_SITE_SETTINGS.phone,
          DEFAULT_SITE_SETTINGS.whatsapp_number,
          DEFAULT_SITE_SETTINGS.address,
          DEFAULT_SITE_SETTINGS.schedule_text,
          DEFAULT_SITE_SETTINGS.delivery_fee_usd,
          DEFAULT_SITE_SETTINGS.background_preset,
          DEFAULT_SITE_SETTINGS.custom_background_url,
          DEFAULT_SITE_SETTINGS.background_overlay_opacity,
          DEFAULT_SITE_SETTINGS.primary_color,
          DEFAULT_SITE_SETTINGS.secondary_color
        ]
      );
    }

    console.log('✅ Base de datos local inicializada correctamente.');
    dbType = 'sqlite';
  } catch (err) {
    console.error('Error inicializando base de datos:', err);
  }
}

// Unified Query interface
async function query(text, params = []) {
  if (dbType === 'postgres' && pgPool) {
    const res = await pgPool.query(text, params);
    return res.rows;
  } else if (sqliteDb) {
    // Convert $1, $2 to ? for SQLite compatibility
    let sqliteQuery = text.replace(/\$\d+/g, '?');
    if (sqliteQuery.trim().toUpperCase().startsWith('SELECT')) {
      return await sqliteDb.all(sqliteQuery, params);
    } else if (sqliteQuery.trim().toUpperCase().startsWith('INSERT')) {
      // Handle RETURNING clause if present in postgres syntax
      sqliteQuery = sqliteQuery.replace(/RETURNING .*/i, '');
      const result = await sqliteDb.run(sqliteQuery, params);
      return [{ id: result.lastID }];
    } else {
      sqliteQuery = sqliteQuery.replace(/RETURNING .*/i, '');
      await sqliteDb.run(sqliteQuery, params);
      return [];
    }
  }
  return [];
}

module.exports = {
  initDb,
  query,
  EXCHANGE_RATES,
  DEFAULT_SITE_SETTINGS,
  getDbType: () => dbType
};
