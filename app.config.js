// BASE_PATH is set by the GitHub Pages workflow to "/<repo-name>".
const basePath = process.env.BASE_PATH || '';
module.exports = {
  expo: {
    name: 'VerseNote',
    slug: 'versenote',
    version: '0.1.0',
    orientation: 'portrait',
    userInterfaceStyle: 'automatic',
    icon: './assets/icon.png',
    ios: { supportsTablet: true, bundleIdentifier: 'com.versenote.app' },
    web: { bundler: 'metro', output: 'single', favicon: './assets/favicon.png' },
    experiments: basePath ? { baseUrl: basePath } : {},
  },
};
