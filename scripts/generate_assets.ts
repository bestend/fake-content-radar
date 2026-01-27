
import sharp from 'sharp';
import path from 'path';
import fs from 'fs';

const ICONS_DIR = path.join(process.cwd(), 'icons');
const STORE_ASSETS_DIR = path.join(process.cwd(), 'store-assets');

// Ensure directories exist
if (!fs.existsSync(ICONS_DIR)) fs.mkdirSync(ICONS_DIR, { recursive: true });
if (!fs.existsSync(STORE_ASSETS_DIR)) fs.mkdirSync(STORE_ASSETS_DIR, { recursive: true });

const SVG_ICON = `
<svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="shieldGradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#334155;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#0f172a;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Shield Body -->
  <path d="M256 32 L60 100 V230 C60 370 145 480 256 500 C367 480 452 370 452 230 V100 L256 32 Z" fill="url(#shieldGradient)" stroke="#475569" stroke-width="10"/>

  <!-- Radar/Signal Arcs -->
  <!-- Red (Center/Danger/High Prob) -->
  <circle cx="256" cy="280" r="40" fill="#ef4444" />
  
  <!-- Yellow (Middle/Uncertain) -->
  <path d="M196 280 A 60 60 0 0 1 316 280" stroke="#eab308" stroke-width="25" stroke-linecap="round" fill="none" />
  
  <!-- Green (Outer/Safe) -->
  <path d="M156 280 A 100 100 0 0 1 356 280" stroke="#22c55e" stroke-width="25" stroke-linecap="round" fill="none" />
  
  <!-- Radar Sweep Line (optional hint) -->
  <path d="M256 280 L320 200" stroke="rgba(255,255,255,0.3)" stroke-width="5" stroke-linecap="round" />
</svg>
`;

async function generateIcons() {
  console.log('Generating icons...');
  const sizes = [16, 48, 128];
  
  for (const size of sizes) {
    const filename = `icon-${size}.png`;
    const filepath = path.join(ICONS_DIR, filename);
    
    await sharp(Buffer.from(SVG_ICON))
      .resize(size, size)
      .png()
      .toFile(filepath);
    
    console.log(`Created ${filepath}`);
  }
}

async function generateScreenshotPlaceholder() {
  console.log('Generating screenshot placeholder...');
  const width = 1280;
  const height = 800;
  
  // Create a background with text
  const svgImage = `
  <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="#f8fafc"/>
    <rect x="0" y="0" width="100%" height="60" fill="#3b82f6"/>
    <text x="50%" y="40" font-family="Arial, sans-serif" font-size="24" fill="white" text-anchor="middle">Fake Content Radar - Demo</text>
    
    <!-- Mock Browser Window -->
    <rect x="40" y="100" width="1200" height="660" rx="8" fill="white" stroke="#e2e8f0" stroke-width="2" />
    <rect x="40" y="100" width="1200" height="40" rx="8" fill="#f1f5f9" />
    <circle cx="65" cy="120" r="6" fill="#ef4444" />
    <circle cx="85" cy="120" r="6" fill="#eab308" />
    <circle cx="105" cy="120" r="6" fill="#22c55e" />
    
    <!-- Mock Content -->
    <rect x="100" y="180" width="800" height="30" fill="#cbd5e1" rx="4"/>
    <rect x="100" y="230" width="1080" height="15" fill="#e2e8f0" rx="4"/>
    <rect x="100" y="260" width="1000" height="15" fill="#e2e8f0" rx="4"/>
    <rect x="100" y="290" width="1050" height="15" fill="#e2e8f0" rx="4"/>
    <rect x="100" y="320" width="900" height="15" fill="#e2e8f0" rx="4"/>
    
    <!-- The Badge (UI Element) -->
    <g transform="translate(900, 500)">
       <rect width="200" height="80" rx="40" fill="#1e293b" opacity="0.9" />
       <circle cx="40" cy="40" r="10" fill="#ef4444" />
       <text x="70" y="48" font-family="Arial, sans-serif" font-size="20" fill="white" font-weight="bold">AI 85%</text>
    </g>
    
    <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="40" fill="#94a3b8" text-anchor="middle" opacity="0.5">PLACEHOLDER SCREENSHOT</text>
    <text x="50%" y="55%" font-family="Arial, sans-serif" font-size="24" fill="#94a3b8" text-anchor="middle" opacity="0.5">Please replace with actual screenshot of extension in action</text>
  </svg>
  `;

  const filepath = path.join(STORE_ASSETS_DIR, 'screenshot-1.png');
  
  await sharp(Buffer.from(svgImage))
    .png()
    .toFile(filepath);
    
  console.log(`Created ${filepath}`);
}

async function main() {
  try {
    await generateIcons();
    await generateScreenshotPlaceholder();
    console.log('Done!');
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();
