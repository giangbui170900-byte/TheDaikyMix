import {execFileSync, execSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {build} from 'esbuild';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'gas-product-report-only');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(outDir, {recursive: true});

console.log('1. Running Vite build to compile Tailwind CSS for product-report.html...');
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

function buildCompactAssetsMap() {
  const assetSpecs = [
    ['/assets/aistudio/IMG_5300_b2c92f5e.jpeg', 'public/assets/aistudio/IMG_5300_b2c92f5e.jpeg'],
    ['/assets/aistudio/IMG_5299_ffad986b.jpeg', 'public/assets/aistudio/IMG_5299_ffad986b.jpeg'],
    ['/assets/aistudio/IMG_5302_0ad8f29f.jpeg', 'public/assets/aistudio/IMG_5302_0ad8f29f.jpeg'],
    ['/assets/aistudio/IMG_5301_c0f4e832.jpeg', 'public/assets/aistudio/IMG_5301_c0f4e832.jpeg'],
    ['/assets/aistudio/IMG_5298_ad33f70c.jpeg', 'public/assets/aistudio/IMG_5298_ad33f70c.jpeg'],
    ['/assets/aistudio/IMG_5297_a62540b1.jpeg', 'public/assets/aistudio/IMG_5297_a62540b1.jpeg'],
    ['/assets/aistudio/IMG_5296_227d1576.jpeg', 'public/assets/aistudio/IMG_5296_227d1576.jpeg'],
    ['/assets/aistudio/IMG_5295_472b4faa.jpeg', 'public/assets/aistudio/IMG_5295_472b4faa.jpeg'],
    ['/assets/aistudio/IMG_5294_4616fc52.jpeg', 'public/assets/aistudio/IMG_5294_4616fc52.jpeg'],
    ['/assets/aistudio/IMG_5286_883dc7d8.jpeg', 'public/assets/aistudio/IMG_5286_883dc7d8.jpeg'],
    ['/assets/aistudio/IMG_5303_8a6a8390.png', 'public/assets/aistudio/IMG_5303_8a6a8390.png'],
    ['/src/assets/images/aroma_crystal_hero_1796274013009.jpg', 'src/assets/images/aroma_crystal_hero_1796274013009.jpg'],
    ['/src/assets/images/aroma_crystal_giftset_1796274014886.jpg', 'src/assets/images/aroma_crystal_giftset_1796274014886.jpg'],
    ['/src/assets/images/sandflow_daiky_hero_1796403489059.jpg', 'src/assets/images/sandflow_daiky_hero_1796403489059.jpg'],
    ['/src/assets/images/sandflow_lamp_hero_1796274013819.jpg', 'src/assets/images/sandflow_lamp_hero_1796274013819.jpg'],
    ['/src/assets/images/sandflow_desk_detail_1796274013849.jpg', 'src/assets/images/sandflow_desk_detail_1796274013849.jpg'],
    ['/src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg', 'src/assets/images/crystal_b2b_hero_clean_1796403489608.jpg'],
  ];

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tdm-gas-report-img-'));
  const map = {};
  let totalRawBytes = 0;

  try {
    for (const [webKey, relFile] of assetSpecs) {
      const absInput = path.join(rootDir, relFile);
      if (!fs.existsSync(absInput)) {
        console.warn('   ! Missing image:', relFile);
        continue;
      }
      const outJpg = path.join(tmpDir, `${path.basename(relFile)}.jpg`);
      try {
        execFileSync(
          'convert',
          [absInput, '-auto-orient', '-resize', '640x640>', '-strip', '-quality', '74', outJpg],
          {stdio: 'ignore'}
        );
        const buf = fs.readFileSync(outJpg);
        totalRawBytes += buf.length;
        map[webKey] = `data:image/jpeg;base64,${buf.toString('base64')}`;
      } catch {
        const buf = fs.readFileSync(absInput);
        totalRawBytes += buf.length;
        const mime = absInput.endsWith('.png') ? 'image/png' : 'image/jpeg';
        map[webKey] = `data:${mime};base64,${buf.toString('base64')}`;
      }
    }
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }

  console.log(`   -> Packed ${Object.keys(map).length} optimized product images (${(totalRawBytes / 1024).toFixed(1)} KB raw)`);
  return map;
}

console.log('2. Optimizing 15 product images & bundling standalone ReportApp.html...');
const css = extractCssFromHtml(path.join(distDir, 'product-report.html'));
const assetsMap = buildCompactAssetsMap();

const result = await build({
  entryPoints: [path.join(rootDir, 'src/productReportMain.tsx')],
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
const gzAssetsB64 = wrapLines(
  zlib.gzipSync(Buffer.from(JSON.stringify(assetsMap), 'utf8'), {level: 9}).toString('base64')
);

const outputHtml = `<div id="root"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;font-size:14px;font-weight:600;color:#142238;">Đang khởi động Báo cáo Chiến lược Sản phẩm Mới THE DAIKY MIX...</div></div>
<pre id="tdm-css-gz" style="display:none">${gzCssB64}</pre>
<pre id="tdm-assets-gz" style="display:none">${gzAssetsB64}</pre>
<pre id="tdm-js-gz" style="display:none">${gzJsB64}</pre>
`;

const targetPath = path.join(outDir, 'ReportApp.html');
fs.writeFileSync(targetPath, outputHtml, 'utf8');
const kb = (Buffer.byteLength(outputHtml, 'utf8') / 1024).toFixed(1);
const lineCount = outputHtml.split('\n').length;
console.log(`   -> Wrote gas-product-report-only/ReportApp.html (${kb} KB, ${lineCount} lines)`);
console.log('Done! Copy Code.gs, Shell.html, and ReportApp.html from gas-product-report-only/ to Apps Script.');
