import {execFileSync, execSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import {build} from 'esbuild';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'gas-supplier-rfq-only');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(outDir, {recursive: true});

console.log('1. Running Vite build to compile Tailwind CSS for supplier-rfq.html...');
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

function buildRfqPresetAssetsMap() {
  const assetSpecs = [
    [
      '/src/assets/images/sup_aroma_glass_stones_oil_1796307679709.jpg',
      'src/assets/images/sup_aroma_glass_stones_oil_1796307679709.jpg',
    ],
    [
      '/src/assets/images/sup_sandflow_turnkey_kit_1796307680791.jpg',
      'src/assets/images/sup_sandflow_turnkey_kit_1796307680791.jpg',
    ],
    [
      '/src/assets/images/sup_crystal_b2b_turnkey_1796307681448.jpg',
      'src/assets/images/sup_crystal_b2b_turnkey_1796307681448.jpg',
    ],
    [
      '/src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
      'src/assets/images/daiky_moss_cube_design_1795877900668.jpg',
    ],
    [
      '/src/assets/images/sup_empty_glass_cube_1796040174144.jpg',
      'src/assets/images/sup_empty_glass_cube_1796040174144.jpg',
    ],
    [
      '/src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
      'src/assets/images/tdm_diy_kit_flatlay_1795875795054.jpg',
    ],
    [
      '/src/assets/images/sup_shared_navy_box_epe_1796307681796.jpg',
      'src/assets/images/sup_shared_navy_box_epe_1796307681796.jpg',
    ],
    [
      '/src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
      'src/assets/images/pkg_alt_kraft_window_1796403492946.jpg',
    ],
    [
      '/src/assets/images/sup_wood_lid_base_1796040175107.jpg',
      'src/assets/images/sup_wood_lid_base_1796040175107.jpg',
    ],
    [
      '/src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg',
      'src/assets/images/sup_brass_acrylic_plaques_1796104143168.jpg',
    ],
  ];

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tdm-gas-rfq-img-'));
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
          [absInput, '-auto-orient', '-resize', '420x420>', '-strip', '-quality', '76', outJpg],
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

  console.log(
    `   -> Packed ${Object.keys(map).length} RFQ preset images (${(totalRawBytes / 1024).toFixed(1)} KB raw)`
  );
  return map;
}

console.log('2. Bundling standalone SupplierRfqApp.html (gzip + base64, HtmlService-safe)...');
const css = extractCssFromHtml(path.join(distDir, 'supplier-rfq.html'));
const assetsMap = buildRfqPresetAssetsMap();

const result = await build({
  entryPoints: [path.join(rootDir, 'src/supplierRfqMain.tsx')],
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

const outputHtml = `<div id="root"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;font-size:14px;font-weight:600;color:#142238;">Đang khởi động THE DAIKY MIX · Đặt Hàng NCC Song Ngữ...</div></div>
<pre id="tdm-css-gz" style="display:none">${gzCssB64}</pre>
<pre id="tdm-assets-gz" style="display:none">${gzAssetsB64}</pre>
<pre id="tdm-js-gz" style="display:none">${gzJsB64}</pre>
`;

const targetPath = path.join(outDir, 'SupplierRfqApp.html');
fs.writeFileSync(targetPath, outputHtml, 'utf8');
const kb = (Buffer.byteLength(outputHtml, 'utf8') / 1024).toFixed(1);
const lineCount = outputHtml.split('\n').length;
console.log(`   -> Wrote gas-supplier-rfq-only/SupplierRfqApp.html (${kb} KB, ${lineCount} lines)`);
console.log('Done! Copy Code.gs, Shell.html, and SupplierRfqApp.html from gas-supplier-rfq-only/ to Apps Script.');
