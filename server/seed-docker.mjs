import "dotenv/config";
/**
 * Docker Seed Script — run with: node server/seed-docker.mjs
 * Populates categories, subcategories and Spanish cities.
 * Uses pg directly (no tsx needed).
 */
import pg from "pg";

const { Client } = pg;
const DATABASE_URL = process.env.DATABASE_URL || "postgres://manita_user:manita_password_123@postgres:5432/manita_db";

// ---- Categories ----
const CATEGORIES = [
  { name: "Reformas y construcción", slug: "reformas", icon: "🔨", description: "Albañilería, reformas integrales, pintura y más" },
  { name: "Fontanería", slug: "fontaneria", icon: "🚿", description: "Instalaciones y reparaciones de fontanería" },
  { name: "Electricidad", slug: "electricidad", icon: "⚡", description: "Instalaciones eléctricas y averías" },
  { name: "Limpieza", slug: "limpieza", icon: "🧹", description: "Limpieza del hogar, oficinas y comunidades" },
  { name: "Mudanzas", slug: "mudanzas", icon: "📦", description: "Servicios de mudanza y transporte" },
  { name: "Jardinería", slug: "jardineria", icon: "🌿", description: "Mantenimiento de jardines y zonas verdes" },
  { name: "Cerrajería", slug: "cerrajeria", icon: "🔑", description: "Apertura de puertas y cambio de cerraduras" },
  { name: "Climatización", slug: "climatizacion", icon: "❄️", description: "Aire acondicionado, calefacción y ventilación" },
  { name: "Pintura", slug: "pintura", icon: "🎨", description: "Pintura interior y exterior" },
  { name: "Carpintería", slug: "carpinteria", icon: "🪵", description: "Muebles a medida y reparaciones de madera" },
  { name: "Informática", slug: "informatica", icon: "💻", description: "Reparación de ordenadores y soporte técnico" },
  { name: "Clases particulares", slug: "clases", icon: "📚", description: "Profesores particulares de todas las materias" },
];

const SUBCATEGORIES = {
  reformas: ["Reforma integral de piso", "Albañilería", "Alicatado y solado", "Escayola y pladur", "Impermeabilización"],
  fontaneria: ["Instalación de tuberías", "Reparación de averías", "Calentadores y termos", "Instalación de baños", "Desatascos"],
  electricidad: ["Instalación eléctrica", "Reparación de averías eléctricas", "Domótica", "Instalación de placas solares", "Cuadros eléctricos"],
  limpieza: ["Limpieza del hogar", "Limpieza de oficinas", "Limpieza de comunidades", "Limpieza post-obra", "Limpieza de cristales"],
  mudanzas: ["Mudanza local", "Mudanza nacional", "Embalaje y desembalaje", "Transporte de muebles", "Guardamuebles"],
  jardineria: ["Mantenimiento de jardines", "Poda de árboles", "Diseño de jardines", "Riego automático", "Césped artificial"],
  cerrajeria: ["Apertura de puertas", "Cambio de cerraduras", "Instalación de cajas fuertes", "Puertas blindadas"],
  climatizacion: ["Instalación de aire acondicionado", "Mantenimiento de A/C", "Calefacción", "Ventilación", "Suelo radiante"],
  pintura: ["Pintura interior", "Pintura exterior", "Pintura decorativa", "Barnizado de madera"],
  carpinteria: ["Muebles a medida", "Puertas y ventanas", "Tarima y parquet", "Reparación de muebles"],
  informatica: ["Reparación de ordenadores", "Instalación de software", "Redes y WiFi", "Recuperación de datos"],
  clases: ["Matemáticas", "Inglés", "Física y Química", "Historia", "Música", "Idiomas"],
};

// Cities use columns: name, province, community, countryCode (matching drizzle schema)
const CITIES = [
  { name: "Madrid", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Barcelona", province: "Barcelona", community: "Cataluña" },
  { name: "Valencia", province: "Valencia", community: "Comunidad Valenciana" },
  { name: "Sevilla", province: "Sevilla", community: "Andalucía" },
  { name: "Zaragoza", province: "Zaragoza", community: "Aragón" },
  { name: "Málaga", province: "Málaga", community: "Andalucía" },
  { name: "Murcia", province: "Murcia", community: "Región de Murcia" },
  { name: "Palma", province: "Baleares", community: "Islas Baleares" },
  { name: "Las Palmas", province: "Las Palmas", community: "Canarias" },
  { name: "Bilbao", province: "Vizcaya", community: "País Vasco" },
  { name: "Alicante", province: "Alicante", community: "Comunidad Valenciana" },
  { name: "Córdoba", province: "Córdoba", community: "Andalucía" },
  { name: "Valladolid", province: "Valladolid", community: "Castilla y León" },
  { name: "Vigo", province: "Pontevedra", community: "Galicia" },
  { name: "Gijón", province: "Asturias", community: "Asturias" },
  { name: "Granada", province: "Granada", community: "Andalucía" },
  { name: "Vitoria-Gasteiz", province: "Álava", community: "País Vasco" },
  { name: "Oviedo", province: "Asturias", community: "Asturias" },
  { name: "Badalona", province: "Barcelona", community: "Cataluña" },
  { name: "Cartagena", province: "Murcia", community: "Región de Murcia" },
  { name: "Terrassa", province: "Barcelona", community: "Cataluña" },
  { name: "Jerez de la Frontera", province: "Cádiz", community: "Andalucía" },
  { name: "Sabadell", province: "Barcelona", community: "Cataluña" },
  { name: "Móstoles", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Alcalá de Henares", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Fuenlabrada", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Almería", province: "Almería", community: "Andalucía" },
  { name: "Leganés", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Getafe", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Burgos", province: "Burgos", community: "Castilla y León" },
  { name: "Santander", province: "Cantabria", community: "Cantabria" },
  { name: "Castellón de la Plana", province: "Castellón", community: "Comunidad Valenciana" },
  { name: "Albacete", province: "Albacete", community: "Castilla-La Mancha" },
  { name: "Alcorcón", province: "Madrid", community: "Comunidad de Madrid" },
  { name: "Huelva", province: "Huelva", community: "Andalucía" },
  { name: "Badajoz", province: "Badajoz", community: "Extremadura" },
  { name: "Logroño", province: "La Rioja", community: "La Rioja" },
  { name: "Salamanca", province: "Salamanca", community: "Castilla y León" },
  { name: "Dos Hermanas", province: "Sevilla", community: "Andalucía" },
  { name: "Torrejón de Ardoz", province: "Madrid", community: "Comunidad de Madrid" },
];

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function waitForDb(maxRetries = 30, delayMs = 2000) {
  for (let i = 0; i < maxRetries; i++) {
    let client;
    try {
      client = new Client({ connectionString: DATABASE_URL });
      await client.connect();
      await client.query("SELECT 1");
      console.log('[Seed] Database connection established');
      return client;
    } catch (err) {
      if (client) await client.end().catch(() => {});
      console.log(`[Seed] Waiting for database... (attempt ${i + 1}/${maxRetries})`);
      await new Promise(r => setTimeout(r, delayMs));
    }
  }
  throw new Error('[Seed] Could not connect to database after maximum retries');
}

async function seed() {
  console.log('[Seed] Starting database seed...');

  const connection = await waitForDb();

  try {
    // Check if categories already exist
    const existingCats = await connection.query('SELECT COUNT(*)::int as cnt FROM "categories"');
    if (existingCats.rows[0].cnt > 0) {
      console.log(`[Seed] Categories already exist (${existingCats.rows[0].cnt} found), skipping seed`);
      await connection.end();
      return;
    }

    // Insert categories
    console.log('[Seed] Inserting categories...');
    for (const cat of CATEGORIES) {
      await connection.query(
        'INSERT INTO "categories" ("name", "slug", "icon", "description") VALUES ($1, $2, $3, $4) ON CONFLICT ("slug") DO UPDATE SET "name" = EXCLUDED."name"',
        [cat.name, cat.slug, cat.icon, cat.description]
      );
      console.log(`  ✅ Category: ${cat.name}`);
    }

    // Get inserted categories for subcategory mapping
    const allCats = await connection.query('SELECT "id", "slug" FROM "categories"');
    const catMap = {};
    for (const c of allCats.rows) {
      catMap[c.slug] = c.id;
    }

    // Insert subcategories
    console.log('[Seed] Inserting subcategories...');
    for (const [catSlug, subs] of Object.entries(SUBCATEGORIES)) {
      const categoryId = catMap[catSlug];
      if (!categoryId) {
        console.log(`  ⚠️ Category not found for slug: ${catSlug}`);
        continue;
      }
      for (const subName of subs) {
        const subSlug = slugify(subName);
        await connection.query(
          'INSERT INTO "subcategories" ("categoryId", "name", "slug") VALUES ($1, $2, $3) ON CONFLICT ("slug") DO UPDATE SET "name" = EXCLUDED."name"',
          [categoryId, subName, subSlug]
        );
      }
      console.log(`  ✅ Subcategories for: ${catSlug} (${subs.length})`);
    }

    // Insert cities
    console.log('[Seed] Inserting cities...');
    for (const city of CITIES) {
      await connection.query(
        `INSERT INTO "cities" ("name", "province", "community", "countryCode")
         SELECT $1::varchar, $2::varchar, $3::varchar, $4::varchar
         WHERE NOT EXISTS (
           SELECT 1
           FROM "cities"
           WHERE "name" = $1::varchar
             AND "province" = $2::varchar
         )`,
        [city.name, city.province, city.community, "ES"]
      );
    }
    console.log(`  ✅ ${CITIES.length} cities inserted`);

    console.log('[Seed] 🎉 Database seeded successfully!');
  } catch (error) {
    console.error('[Seed] Error:', error);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

seed();

