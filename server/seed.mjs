/**
 * Seed script — run with: node server/seed.mjs
 * Populates categories, subcategories and Spanish cities.
 */
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const db = drizzle(connection);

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
  electricidad: ["Instalación eléctrica", "Reparación de averías", "Domótica", "Instalación de placas solares", "Cuadros eléctricos"],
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

const CITIES = [
  { name: "Madrid", province: "Madrid", region: "Comunidad de Madrid", lat: "40.4168", lng: "-3.7038" },
  { name: "Barcelona", province: "Barcelona", region: "Cataluña", lat: "41.3851", lng: "2.1734" },
  { name: "Valencia", province: "Valencia", region: "Comunidad Valenciana", lat: "39.4699", lng: "-0.3763" },
  { name: "Sevilla", province: "Sevilla", region: "Andalucía", lat: "37.3891", lng: "-5.9845" },
  { name: "Zaragoza", province: "Zaragoza", region: "Aragón", lat: "41.6488", lng: "-0.8891" },
  { name: "Málaga", province: "Málaga", region: "Andalucía", lat: "36.7213", lng: "-4.4214" },
  { name: "Murcia", province: "Murcia", region: "Región de Murcia", lat: "37.9922", lng: "-1.1307" },
  { name: "Palma", province: "Baleares", region: "Islas Baleares", lat: "39.5696", lng: "2.6502" },
  { name: "Las Palmas", province: "Las Palmas", region: "Canarias", lat: "28.1235", lng: "-15.4366" },
  { name: "Bilbao", province: "Vizcaya", region: "País Vasco", lat: "43.2630", lng: "-2.9350" },
  { name: "Alicante", province: "Alicante", region: "Comunidad Valenciana", lat: "38.3452", lng: "-0.4815" },
  { name: "Córdoba", province: "Córdoba", region: "Andalucía", lat: "37.8882", lng: "-4.7794" },
  { name: "Valladolid", province: "Valladolid", region: "Castilla y León", lat: "41.6523", lng: "-4.7245" },
  { name: "Vigo", province: "Pontevedra", region: "Galicia", lat: "42.2314", lng: "-8.7124" },
  { name: "Gijón", province: "Asturias", region: "Asturias", lat: "43.5453", lng: "-5.6615" },
  { name: "Granada", province: "Granada", region: "Andalucía", lat: "37.1773", lng: "-3.5986" },
  { name: "Vitoria-Gasteiz", province: "Álava", region: "País Vasco", lat: "42.8467", lng: "-2.6726" },
  { name: "Oviedo", province: "Asturias", region: "Asturias", lat: "43.3614", lng: "-5.8593" },
  { name: "Badalona", province: "Barcelona", region: "Cataluña", lat: "41.4500", lng: "2.2474" },
  { name: "Cartagena", province: "Murcia", region: "Región de Murcia", lat: "37.6257", lng: "-0.9966" },
  { name: "Terrassa", province: "Barcelona", region: "Cataluña", lat: "41.5631", lng: "2.0089" },
  { name: "Jerez de la Frontera", province: "Cádiz", region: "Andalucía", lat: "36.6850", lng: "-6.1261" },
  { name: "Sabadell", province: "Barcelona", region: "Cataluña", lat: "41.5432", lng: "2.1094" },
  { name: "Móstoles", province: "Madrid", region: "Comunidad de Madrid", lat: "40.3224", lng: "-3.8647" },
  { name: "Alcalá de Henares", province: "Madrid", region: "Comunidad de Madrid", lat: "40.4818", lng: "-3.3635" },
  { name: "Fuenlabrada", province: "Madrid", region: "Comunidad de Madrid", lat: "40.2840", lng: "-3.7946" },
  { name: "Almería", province: "Almería", region: "Andalucía", lat: "36.8340", lng: "-2.4637" },
  { name: "Leganés", province: "Madrid", region: "Comunidad de Madrid", lat: "40.3283", lng: "-3.7643" },
  { name: "Getafe", province: "Madrid", region: "Comunidad de Madrid", lat: "40.3060", lng: "-3.7326" },
  { name: "Burgos", province: "Burgos", region: "Castilla y León", lat: "42.3440", lng: "-3.6969" },
  { name: "Santander", province: "Cantabria", region: "Cantabria", lat: "43.4623", lng: "-3.8099" },
  { name: "Castellón de la Plana", province: "Castellón", region: "Comunidad Valenciana", lat: "39.9864", lng: "-0.0513" },
  { name: "Albacete", province: "Albacete", region: "Castilla-La Mancha", lat: "38.9943", lng: "-1.8585" },
  { name: "Alcorcón", province: "Madrid", region: "Comunidad de Madrid", lat: "40.3451", lng: "-3.8244" },
  { name: "Huelva", province: "Huelva", region: "Andalucía", lat: "37.2614", lng: "-6.9447" },
  { name: "Badajoz", province: "Badajoz", region: "Extremadura", lat: "38.8794", lng: "-6.9706" },
  { name: "Logroño", province: "La Rioja", region: "La Rioja", lat: "42.4627", lng: "-2.4449" },
  { name: "Salamanca", province: "Salamanca", region: "Castilla y León", lat: "40.9701", lng: "-5.6635" },
  { name: "Dos Hermanas", province: "Sevilla", region: "Andalucía", lat: "37.2841", lng: "-5.9225" },
  { name: "Torrejón de Ardoz", province: "Madrid", region: "Comunidad de Madrid", lat: "40.4600", lng: "-3.4793" },
];

async function seed() {
  console.log("🌱 Starting seed...");

  // Insert categories
  const { categories, subcategories, cities } = await import("../drizzle/schema.ts");
  const { eq } = await import("drizzle-orm");

  for (const cat of CATEGORIES) {
    try {
      await db.insert(categories).values(cat).onDuplicateKeyUpdate({ set: { name: cat.name } });
      console.log(`✅ Category: ${cat.name}`);
    } catch (e) {
      console.log(`⚠️  Category already exists: ${cat.name}`);
    }
  }

  // Insert subcategories
  const allCats = await db.select().from(categories);
  for (const [slug, subs] of Object.entries(SUBCATEGORIES)) {
    const cat = allCats.find(c => c.slug === slug);
    if (!cat) continue;
    for (const subName of subs) {
      const subSlug = subName.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
      try {
        await db.insert(subcategories).values({ name: subName, slug: subSlug, categoryId: cat.id }).onDuplicateKeyUpdate({ set: { name: subName } });
      } catch (e) {
        // skip duplicate
      }
    }
    console.log(`✅ Subcategories for: ${slug}`);
  }

  // Insert cities
  for (const city of CITIES) {
    try {
      await db.insert(cities).values(city).onDuplicateKeyUpdate({ set: { name: city.name } });
    } catch (e) {
      // skip duplicate
    }
  }
  console.log(`✅ ${CITIES.length} cities inserted`);

  console.log("🎉 Seed complete!");
  await connection.end();
}

seed().catch(e => { console.error(e); process.exit(1); });
