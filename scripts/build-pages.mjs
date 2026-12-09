import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const docsDir = path.join(rootDir, 'docs');

const distHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(distHtmlPath)) {
  throw new Error('dist/index.html not found. Run vite build first.');
}

const rawHtml = fs.readFileSync(distHtmlPath, 'utf8');

let cssContent = '';
let jsContent = '';

let inlineHtml = rawHtml.replace(
  /<link\s+rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (match, href) => {
    const relPath = href.replace(/^\.\//, '').replace(/^\//, '');
    const cssPath = path.join(distDir, relPath);
    if (!fs.existsSync(cssPath)) return match;
    cssContent = fs.readFileSync(cssPath, 'utf8');
    return `<style>\n${cssContent}\n</style>`;
  },
);

inlineHtml = inlineHtml.replace(
  /<script\s+type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,
  (match, src) => {
    const relPath = src.replace(/^\.\//, '').replace(/^\//, '');
    const jsPath = path.join(distDir, relPath);
    if (!fs.existsSync(jsPath)) return match;
    jsContent = fs.readFileSync(jsPath, 'utf8');
    const safeJs = jsContent.replace(/<\/script>/gi, '<\\/script>');
    return `<script type="module">\n${safeJs}\n</script>`;
  },
);

fs.mkdirSync(docsDir, { recursive: true });
fs.writeFileSync(path.join(docsDir, 'app.css'), cssContent, 'utf8');
fs.writeFileSync(path.join(docsDir, 'app.js'), jsContent, 'utf8');
fs.writeFileSync(path.join(docsDir, 'index.html'), inlineHtml, 'utf8');
fs.writeFileSync(path.join(docsDir, '.nojekyll'), '', 'utf8');
fs.writeFileSync(path.join(rootDir, '.nojekyll'), '', 'utf8');

console.log('Generated docs/app.css, docs/app.js, docs/index.html, and .nojekyll');
