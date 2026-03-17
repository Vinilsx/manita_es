import fs from 'fs';
import path from 'path';

/**
 * Injects environment variables into the HTML file at runtime.
 * This is necessary because Vite replaces VITE_* variables at build time,
 * but in Docker we need to inject them at runtime.
 */

const htmlPath = path.join(process.cwd(), 'dist', 'public', 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.warn(`[inject-env] HTML file not found at ${htmlPath}`);
  process.exit(0);
}

let html = fs.readFileSync(htmlPath, 'utf-8');

// Create a script that injects environment variables into window.__ENV__
const envVars = {
  VITE_APP_ID: process.env.VITE_APP_ID,
  VITE_OAUTH_PORTAL_URL: process.env.VITE_OAUTH_PORTAL_URL,
  VITE_FRONTEND_FORGE_API_KEY: process.env.VITE_FRONTEND_FORGE_API_KEY,
  VITE_FRONTEND_FORGE_API_URL: process.env.VITE_FRONTEND_FORGE_API_URL,
  VITE_ANALYTICS_ENDPOINT: process.env.VITE_ANALYTICS_ENDPOINT,
  VITE_ANALYTICS_WEBSITE_ID: process.env.VITE_ANALYTICS_WEBSITE_ID,
  VITE_APP_TITLE: process.env.VITE_APP_TITLE,
  VITE_APP_LOGO: process.env.VITE_APP_LOGO,
};

const envScript = `
<script>
  window.__ENV__ = ${JSON.stringify(envVars)};
  // Override import.meta.env for Vite variables
  if (window.__ENV__.VITE_FRONTEND_FORGE_API_KEY) {
    const originalKey = window.__ENV__.VITE_FRONTEND_FORGE_API_KEY;
    // Patch the script src that was built with undefined
    const scripts = document.querySelectorAll('script[src*="maps/api/js"]');
    scripts.forEach(script => {
      if (script.src.includes('key=undefined')) {
        script.src = script.src.replace('key=undefined', 'key=' + originalKey);
      }
    });
  }
</script>
`;

// Insert the script before the closing body tag
html = html.replace('</body>', envScript + '</body>');

fs.writeFileSync(htmlPath, html, 'utf-8');
console.log('[inject-env] Environment variables injected into HTML');
