import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const docsDir = path.join(rootDir, 'docs');

const distHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  throw new Error('dist/index.html not found. Run vite build first.');
}

let html = fs.readFileSync(distHtmlPath, 'utf8');

// Inline stylesheets
html = html.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (match, href) => {
    const relPath = href.replace(/^\.\//, '').replace(/^\//, '');
    const cssPath = path.join(distDir, relPath);
    if (!fs.existsSync(cssPath)) return match;
    const css = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${css}\n</style>`;
  },
);

// Inline module scripts
html = html.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (match, src) => {
    const relPath = src.replace(/^\.\//, '').replace(/^\//, '');
    const jsPath = path.join(distDir, relPath);
    if (!fs.existsSync(jsPath)) return match;
    const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script>/gi, '<\\/script>');
    return `<script type="module">\n${js}\n</script>`;
  },
);

fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, 'index.html'), html, 'utf8');
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '', 'utf8');

console.log('Standalone GitHub Pages bundle written to docs/index.html');
