import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {build} from 'esbuild';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'gas-technical-manual-only');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(outDir, {recursive: true});

console.log('1. Running Vite build to compile Tailwind CSS for technical-manual.html...');
execSync('npx vite build', {cwd: rootDir, stdio: 'inherit'});

function extractCssFromHtml(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const hrefMatches = [
    ...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi),
  ];
  return hrefMatches
    .map((m) => {
      const rel = m[1].replace(/^\//, '');
      const full = path.join(distDir, rel);
      return fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
    })
    .join('\n');
}

const ignoreCssPlugin = {
  name: 'ignore-css',
  setup(pluginBuild) {
    pluginBuild.onLoad({filter: /\.css$/}, () => ({
      contents: '',
      loader: 'js',
    }));
  },
};

function wrapLines(str, width = 120) {
  const out = [];
  for (let i = 0; i < str.length; i += width) {
    out.push(str.slice(i, i + width));
  }
  return out.join('\n');
}

console.log('2. Bundling standalone TechnicalManualApp.html (gzip + base64, HtmlService-safe)...');
const css = extractCssFromHtml(path.join(distDir, 'technical-manual.html'));
const result = await build({
  entryPoints: [path.join(rootDir, 'src/technicalManualMain.tsx')],
  bundle: true,
  minify: true,
  charset: 'utf8',
  write: false,
  format: 'iife',
  target: ['es2020'],
  jsx: 'automatic',
  define: {
    'process.env.NODE_ENV': '"production"',
  },
  plugins: [ignoreCssPlugin],
});

const jsCode = result.outputFiles[0].text;
new Function(jsCode);

const gzJsB64 = wrapLines(zlib.gzipSync(Buffer.from(jsCode, 'utf8'), {level: 9}).toString('base64'));
const gzCssB64 = wrapLines(zlib.gzipSync(Buffer.from(css, 'utf8'), {level: 9}).toString('base64'));

const outputHtml = `<div id="root"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;font-size:14px;font-weight:600;color:#0F172A;">Đang khởi động Sổ tay Kỹ thuật &amp; Tự sửa Code GAS V2.0...</div></div>
<pre id="tdm-css-gz" style="display:none">${gzCssB64}</pre>
<pre id="tdm-js-gz" style="display:none">${gzJsB64}</pre>
`;

const targetPath = path.join(outDir, 'TechnicalManualApp.html');
fs.writeFileSync(targetPath, outputHtml, 'utf8');
const kb = (Buffer.byteLength(outputHtml, 'utf8') / 1024).toFixed(1);
const lineCount = outputHtml.split('\n').length;
console.log(`   -> Wrote gas-technical-manual-only/TechnicalManualApp.html (${kb} KB, ${lineCount} lines)`);
console.log('Done! Copy Code.gs, Shell.html, and TechnicalManualApp.html from gas-technical-manual-only/ to Apps Script.');
