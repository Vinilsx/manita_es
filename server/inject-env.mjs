import fs from 'fs';
import path from 'path';

/**
 * Injects environment variables into the HTML and JS files at runtime.
 * Replaces both %VAR% patterns and import.meta.env.VAR patterns.
 */

const htmlPath = path.join(process.cwd(), 'dist', 'public', 'index.html');
const publicDir = path.join(process.cwd(), 'dist', 'public');

if (!fs.existsSync(htmlPath)) {
  console.warn(`[inject-env] HTML file not found at ${htmlPath}`);
  process.exit(0);
}

// Define all VITE variables that need to be injected
const viteVars = {
  VITE_APP_ID: process.env.VITE_APP_ID || 'dev-app-id',
  VITE_OAUTH_PORTAL_URL: process.env.VITE_OAUTH_PORTAL_URL || 'https://portal.manus.im',
  VITE_FRONTEND_FORGE_API_KEY: process.env.VITE_FRONTEND_FORGE_API_KEY || 'dev-frontend-key',
  VITE_FRONTEND_FORGE_API_URL: process.env.VITE_FRONTEND_FORGE_API_URL || 'https://api.manus.im',
  VITE_ANALYTICS_ENDPOINT: process.env.VITE_ANALYTICS_ENDPOINT || 'https://analytics.manus.im',
  VITE_ANALYTICS_WEBSITE_ID: process.env.VITE_ANALYTICS_WEBSITE_ID || 'dev-website-id',
  VITE_APP_TITLE: process.env.VITE_APP_TITLE || 'Manita',
  VITE_APP_LOGO: process.env.VITE_APP_LOGO || '/logo.png',
};

console.log('[inject-env] Injecting variables:', viteVars);

// Read HTML
let html = fs.readFileSync(htmlPath, 'utf-8');

// Replace %VAR% patterns in HTML
Object.entries(viteVars).forEach(([key, value]) => {
  const pattern = new RegExp(`%${key}%`, 'g');
  html = html.replace(pattern, value);
});

// Replace import.meta.env.VAR patterns in inline scripts
Object.entries(viteVars).forEach(([key, value]) => {
  // Match patterns like: import.meta.env.VITE_FRONTEND_FORGE_API_KEY
  const pattern = new RegExp(`import\\.meta\\.env\\.${key}`, 'g');
  html = html.replace(pattern, `"${value}"`);
});

// Write updated HTML
fs.writeFileSync(htmlPath, html, 'utf-8');

// Also process all JS files in assets
const assetsDir = path.join(publicDir, 'assets');
if (fs.existsSync(assetsDir)) {
  const files = fs.readdirSync(assetsDir);
  files.forEach(file => {
    if (file.endsWith('.js')) {
      const filePath = path.join(assetsDir, file);
      let content = fs.readFileSync(filePath, 'utf-8');
      
      // Replace %VAR% patterns
      Object.entries(viteVars).forEach(([key, value]) => {
        const pattern = new RegExp(`%${key}%`, 'g');
        content = content.replace(pattern, value);
      });
      
      // Replace import.meta.env.VAR patterns
      Object.entries(viteVars).forEach(([key, value]) => {
        const pattern = new RegExp(`import\\.meta\\.env\\.${key}`, 'g');
        content = content.replace(pattern, `"${value}"`);
      });
      
      fs.writeFileSync(filePath, content, 'utf-8');
    }
  });
}

console.log('[inject-env] Environment variables injected into HTML and JS files');
