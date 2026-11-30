// 포근한 섬 마을 빌드: src/ 를 한 장짜리 dist/index.html 로 묶는다 (외부 의존성 없음, Node 18+)
//
//   node tools/build.mjs            → dist/index.html
//   node tools/build.mjs --local    → dist/index.local.html (three.js 를 node_modules 대신 vendor/ 에서 읽는 시험용)
//
// - src/manifest.json 순서대로 src/**/*.js 를 이어 붙여 하나의 <script> 로 넣는다.
//   (지금은 파일을 나눈 '일반 스크립트'라서 서로의 함수를 전역으로 부른다. ES 모듈 전환은 다음 단계)
// - assets/models/*.glb 는 gzip → base64 로 넣고, 게임이 브라우저에서 DecompressionStream 으로 푼다.
// - vendor/ 의 GLTFLoader, supabase-js 는 그대로 인라인한다.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p, enc = 'utf8') => readFileSync(join(ROOT, p), enc);

const manifest = JSON.parse(read('src/manifest.json'));
const app = manifest.map((f) => `// ---- src/${f} ----\n` + read('src/' + f)).join('\n');
const css = read('src/styles/main.css');
const model = (name) => gzipSync(read(`assets/models/${name}.glb`, null), { level: 9 }).toString('base64');
const inlineScript = (s) => s.replace(/<\/script/gi, '<\\/script');

let html = read('src/index.template.html');
const put = (key, value) => {
  if (!html.includes(key)) throw new Error('템플릿에 ' + key + ' 자리가 없어요');
  html = html.split(key).join(value);
};
put('/*@@CSS@@*/', css);
put('/*@@APP@@*/', inlineScript(app));
const textures = Object.fromEntries(readdirSync(join(ROOT, 'assets/textures')).filter(name => name.endsWith('.png')).map(name =>
  [name.slice(0, -4), read('assets/textures/' + name, null).toString('base64')]));
put('@@THREE@@', inlineScript(read('vendor/three.r128.min.js')));
put('@@PIGMENTS@@', JSON.stringify(textures));
put('@@GLTFLOADER@@', inlineScript(read('vendor/GLTFLoader.r128.js')));
// The embedded UMD script has no script.src from which webpack could derive its chunk path.
const sb = read('vendor/supabase-js.2.45.4.umd.js').replace(
  'if(!e)throw new Error("Automatic publicPath is not supported in this browser");',
  'if(!e)e="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js";'
);
put('@@SUPABASE@@', inlineScript(sb));
put('@@LOGO@@',read('assets/ui/title.png',null).toString('base64'));
put('@@BLOB@@', model('chestnut'));
put('@@NOIR@@', model('noir'));

mkdirSync(join(ROOT, 'dist'), { recursive: true });
const out = process.argv.includes('--local')
  ? html.replace('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', '../node_modules/three/build/three.min.js')
  : html;
const file = process.argv.includes('--local') ? 'dist/index.local.html' : 'dist/index.html';
writeFileSync(join(ROOT, file), out);
console.log(`${file}  ${(Buffer.byteLength(out) / 1024 / 1024).toFixed(2)} MB  (${manifest.length}개 소스 파일)`);
