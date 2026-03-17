import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import * as schema from '../drizzle/schema.ts';

const DATABASE_URL = process.env.DATABASE_URL || 'mysql://manita_user:manita_password_123@mysql:3306/manita_db';

async function seed() {
  console.log('[Seed] Starting database seed...');
  
  try {
    // Parse connection string
    const url = new URL(DATABASE_URL);
    const connection = await mysql.createConnection({
      host: url.hostname,
      user: url.username,
      password: url.password,
      database: url.pathname.slice(1),
    });

    const db = drizzle(connection);

    // Check if categories already exist
    const existingCategories = await db.select().from(schema.categories).limit(1);
    if (existingCategories.length > 0) {
      console.log('[Seed] Categories already exist, skipping seed');
      await connection.end();
      return;
    }

    console.log('[Seed] Inserting categories...');
    
    // Insert categories
    const categories = [
      { name: 'Fontanería', slug: 'fontaneria', icon: '🚰', description: 'Servicios de fontanería y reparación de tuberías' },
      { name: 'Electricidad', slug: 'electricidad', icon: '⚡', description: 'Servicios eléctricos y instalaciones' },
      { name: 'Limpieza', slug: 'limpieza', icon: '🧹', description: 'Servicios de limpieza profesional' },
      { name: 'Mudanzas', slug: 'mudanzas', icon: '📦', description: 'Servicios de mudanza y transporte' },
      { name: 'Reparaciones', slug: 'reparaciones', icon: '🔧', description: 'Reparaciones generales del hogar' },
      { name: 'Jardinería', slug: 'jardineria', icon: '🌱', description: 'Servicios de jardinería y paisajismo' },
    ];

    for (const cat of categories) {
      await db.insert(schema.categories).values(cat);
    }

    console.log('[Seed] Inserting cities...');
    
    // Insert major Spanish cities
    const cities = [
      { name: 'Madrid', code: 'MAD', region: 'Madrid' },
      { name: 'Barcelona', code: 'BCN', region: 'Cataluña' },
      { name: 'Valencia', code: 'VLC', region: 'Valencia' },
      { name: 'Sevilla', code: 'SVQ', region: 'Andalucía' },
      { name: 'Bilbao', code: 'BIO', region: 'País Vasco' },
      { name: 'Málaga', code: 'AGP', region: 'Andalucía' },
      { name: 'Alicante', code: 'ALC', region: 'Valencia' },
      { name: 'Murcia', code: 'MJV', region: 'Murcia' },
      { name: 'Zaragoza', code: 'ZAZ', region: 'Aragón' },
      { name: 'Palma', code: 'PMI', region: 'Islas Baleares' },
    ];

    for (const city of cities) {
      await db.insert(schema.cities).values(city);
    }

    console.log('[Seed] Database seeded successfully!');
    await connection.end();
  } catch (error) {
    console.error('[Seed] Error:', error);
    process.exit(1);
  }
}

seed();
