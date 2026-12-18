import {execSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {build} from 'esbuild';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'gas-deploy');
const distDir = path.join(rootDir, 'dist');
const imgSrcDir = path.join(rootDir, 'src', 'assets', 'images');
const tmpImgDir = '/tmp/tdm-gas-img';

fs.mkdirSync(outDir, {recursive: true});
fs.rmSync(tmpImgDir, {recursive: true, force: true});
fs.mkdirSync(tmpImgDir, {recursive: true});

console.log('1. Running Vite build to compile Tailwind CSS...');
execSync('npx vite build', {cwd: rootDir, stdio: 'inherit'});

function extractCssFromHtml(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const hrefMatches = [
    ...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi),
  ];
  return hrefMatches
    .map((m) => {
      const rel = m[1].replace(/^\.?\/+/, '');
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

async function bundleEntryToGasHtml(entryFile, htmlSourceForCss, targetFileName) {
  const css = extractCssFromHtml(path.join(distDir, htmlSourceForCss));
  const result = await build({
    entryPoints: [path.join(rootDir, entryFile)],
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

  const outputHtml = `<div id="root"><div style="min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:sans-serif;font-size:14px;font-weight:600;color:#0F172A;">Đang khởi động THE DAIKY MIX...</div></div>
<pre id="tdm-css-gz" style="display:none">${gzCssB64}</pre>
<pre id="tdm-js-gz" style="display:none">${gzJsB64}</pre>
`;

  const targetPath = path.join(outDir, targetFileName);
  fs.writeFileSync(targetPath, outputHtml, 'utf8');
  const kb = (Buffer.byteLength(outputHtml, 'utf8') / 1024).toFixed(1);
  const lineCount = outputHtml.split('\n').length;
  console.log(`   -> Wrote ${targetFileName} (${kb} KB, ${lineCount} lines)`);
}

console.log('2. Bundling compact gzip+base64 GAS HTML apps (100% HtmlService-safe)...');
await bundleEntryToGasHtml('src/main.tsx', 'index.html', 'StudioApp.html');
await bundleEntryToGasHtml('src/shopManagerMain.tsx', 'shop-manager.html', 'ShopApp.html');
await bundleEntryToGasHtml('src/storefrontMain.tsx', 'storefront.html', 'StoreApp.html');
await bundleEntryToGasHtml('src/growthOsMain.tsx', 'growth-os.html', 'GrowthApp.html');

console.log('3. Optimizing and packaging images into Assets1.html & Assets2.html...');
const imgFiles = fs
  .readdirSync(imgSrcDir)
  .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
  .sort();

const assetEntries = [];
for (const file of imgFiles) {
  const srcPath = path.join(imgSrcDir, file);
  const dstPath = path.join(tmpImgDir, file);
  const isSticker = file.startsWith('sticker_');
  const resizeArg = isSticker ? '420x420>' : '840x840>';
  const quality = isSticker ? 74 : 76;
  execSync(`convert "${srcPath}" -resize "${resizeArg}" -quality ${quality} -strip "${dstPath}"`);
  const b64 = fs.readFileSync(dstPath).toString('base64');
  assetEntries.push([`/src/assets/images/${file}`, `data:image/jpeg;base64,${b64}`]);
}

const mid = Math.ceil(assetEntries.length / 2);
function writeAssetChunk(entries, fileName) {
  const mapObj = Object.fromEntries(entries);
  const content = `<pre style="display:none">\n${JSON.stringify(mapObj, null, 2)}\n</pre>\n`;
  const targetPath = path.join(outDir, fileName);
  fs.writeFileSync(targetPath, content, 'utf8');
  const kb = (Buffer.byteLength(content, 'utf8') / 1024).toFixed(1);
  console.log(`   -> Wrote ${fileName} (${entries.length} images, ${kb} KB)`);
}

writeAssetChunk(assetEntries.slice(0, mid), 'Assets1.html');
writeAssetChunk(assetEntries.slice(mid), 'Assets2.html');

fs.rmSync(tmpImgDir, {recursive: true, force: true});
console.log('Done! All Google Apps Script files are ready in gas-deploy/.');
