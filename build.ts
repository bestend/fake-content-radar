// Build script for Fake Content Radar Chrome Extension
// Uses esbuild to bundle TypeScript files for the extension

import * as esbuild from 'esbuild';
import { copyFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

const isDev = process.argv.includes('--dev');
const watch = process.argv.includes('--watch');

console.log(`Building extension in ${isDev ? 'development' : 'production'} mode...`);

// Ensure dist directory exists
if (!existsSync('dist')) {
  mkdirSync('dist', { recursive: true });
}

// Common esbuild options
const commonOptions: esbuild.BuildOptions = {
  bundle: true,
  minify: !isDev,
  sourcemap: isDev,
  target: 'es2020',
  format: 'esm',
  platform: 'browser',
  logLevel: 'info',
};

// Build service worker
const serviceWorkerBuild = esbuild.build({
  ...commonOptions,
  entryPoints: ['src/background/service-worker.ts'],
  outfile: 'dist/service-worker.js',
});

// Build content script
const contentScriptBuild = esbuild.build({
  ...commonOptions,
  entryPoints: ['src/content/content-script.ts'],
  outfile: 'dist/content-script.js',
});

// Build popup script
const popupBuild = esbuild.build({
  ...commonOptions,
  entryPoints: ['src/popup/popup.ts'],
  outfile: 'dist/popup.js',
});

// Build offscreen document script
const offscreenBuild = esbuild.build({
  ...commonOptions,
  entryPoints: ['src/offscreen/offscreen.ts'],
  outfile: 'dist/offscreen.js',
});

// Copy static files
function copyStaticFiles() {
  console.log('Copying static files...');
  
  // Copy popup HTML
  copyFileSync('src/popup/popup.html', 'dist/popup.html');
  
  // Copy popup CSS
  copyFileSync('src/popup/popup.css', 'dist/popup.css');
  
  // Copy offscreen HTML
  copyFileSync('src/offscreen/offscreen.html', 'dist/offscreen.html');
  
  // Copy WASM files for Transformers.js ONNX runtime
  console.log('Copying WASM files...');
  const wasmFiles = [
    'ort-wasm-simd-threaded.jsep.wasm',
    'ort-wasm-simd-threaded.jsep.mjs',
  ];
  for (const file of wasmFiles) {
    const src = join('node_modules/@huggingface/transformers/dist', file);
    const dest = join('dist', file);
    if (existsSync(src)) {
      copyFileSync(src, dest);
      console.log(`  Copied ${file}`);
    }
  }
  
  console.log('Static files copied');
}

// Main build function
async function build() {
  try {
    await Promise.all([
      serviceWorkerBuild,
      contentScriptBuild,
      popupBuild,
      offscreenBuild,
    ]);
    
    copyStaticFiles();
    
    console.log('✓ Build completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Open Chrome and go to chrome://extensions/');
    console.log('2. Enable "Developer mode"');
    console.log('3. Click "Load unpacked" and select the project directory');
    console.log('\nNote: The extension will look for icons in the icons/ directory.');
    console.log('You can add placeholder icons later or the extension will use default icons.');
  } catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
  }
}

// Watch mode
if (watch) {
  console.log('Watch mode enabled - rebuilding on file changes...');
  
  // Create contexts for watching
  Promise.all([
    esbuild.context({
      ...commonOptions,
      entryPoints: ['src/background/service-worker.ts'],
      outfile: 'dist/service-worker.js',
    }),
    esbuild.context({
      ...commonOptions,
      entryPoints: ['src/content/content-script.ts'],
      outfile: 'dist/content-script.js',
    }),
    esbuild.context({
      ...commonOptions,
      entryPoints: ['src/popup/popup.ts'],
      outfile: 'dist/popup.js',
    }),
    esbuild.context({
      ...commonOptions,
      entryPoints: ['src/offscreen/offscreen.ts'],
      outfile: 'dist/offscreen.js',
    }),
  ]).then(async (contexts) => {
    await Promise.all(contexts.map(ctx => ctx.watch()));
    copyStaticFiles();
    console.log('Watching for changes...');
  });
} else {
  build();
}
