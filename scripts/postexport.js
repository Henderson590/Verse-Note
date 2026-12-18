// Adds PWA tags (manifest, iOS home-screen meta, service worker) to dist/index.html.
const fs = require('fs');
const base = (process.env.BASE_PATH || '').replace(/\/$/, '');
const file = 'dist/index.html';
let html = fs.readFileSync(file, 'utf8');
const head = `
<link rel="manifest" href="${base}/manifest.webmanifest">
<link rel="apple-touch-icon" href="${base}/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="VerseNote">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#1c1c1e">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
`;
const sw = `<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('${base}/sw.js').catch(function(){})})}</script>`;
html = html.replace(/<meta name="viewport"[^>]*>/, '').replace('</head>', head + '</head>').replace('</body>', sw + '</body>');
fs.writeFileSync(file, html);
const manifest = {
  name: 'VerseNote', short_name: 'VerseNote', start_url: `${base}/`, scope: `${base}/`,
  display: 'standalone', background_color: '#1c1c1e', theme_color: '#1c1c1e',
  icons: [192, 512].map((s) => ({ src: `${base}/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png' })),
};
fs.writeFileSync('dist/manifest.webmanifest', JSON.stringify(manifest, null, 2));
fs.copyFileSync('dist/index.html', 'dist/404.html'); // SPA fallback on Pages
console.log('PWA files injected');
