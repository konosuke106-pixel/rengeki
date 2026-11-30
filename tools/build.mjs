// 全ファイルを1つのHTMLにまとめる。 npm run build → dist/rengeki.html
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(root + p, 'utf8');
const ORDER = ['config', 'text-en', 'text-es', 'text-zh', 'text-ko', 'i18n', 'characters', 'stages', 'sim', 'rollback', 'online-config', 'net', 'lobby', 'account', 'ai', 'replay', 'homeguide', 'input', 'poses', 'audio', 'render', 'main'];

const joined = ORDER.map((name) => read(`src/${name}.js`)
  .replace(/^import[\s\S]*?from\s+['"][^'"]+['"];?[ \t]*$/gm, '')
  .replace(/^export\s+(?=(const|let|function|class|async)\b)/gm, '')).join('\n');
// ゲームの版の印（コードが1文字でも違えば変わる）。ランダム対戦は同じ版どうしだけで組む
const version = createHash('sha256').update(joined).digest('hex').slice(0, 10);
const js = joined.replace("const NET_VERSION = 'dev';", `const NET_VERSION = '${version}';`);
if (js === joined) throw new Error('NET_VERSION が見つかりません');
if (/^\s*(import|export)\s/m.test(js)) throw new Error('import/export が残っています');

const html = read('index.html');
const body = html.match(/<!-- build:body -->([\s\S]*?)<!-- \/build:body -->/)[1];
const css = read('styles.css');

const out = `<title>連撃 RENGEKI</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap">
<style>
${css}</style>
${body}
<script>
(() => {
${js.replace(/<\/script/g, '<\\/script')}
})();
</script>
`;
mkdirSync(root + 'dist', { recursive: true });
// 版の印（BOT 戦のサーバーが同じ版か確かめるのに使う。tools/make-bot-function.mjs が読む）
writeFileSync(root + 'dist/version.txt', `${version}\n`);
writeFileSync(root + 'dist/rengeki.html', out);
// 普通のWebサイトとして置く完全なページ。安全用のヘッダー（_headers の CSP）で
// ページ内に直接書いたスクリプトとスタイルを禁止しているので、別ファイルにして読み込む
writeFileSync(root + 'dist/game.js', `(() => {\n${js}\n})();\n`);
writeFileSync(root + 'dist/styles.css', css);
writeFileSync(root + 'dist/index.html', `<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png" type="image/png">
<link rel="apple-touch-icon" href="icon-180.png">
<meta name="theme-color" content="#15101c">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="RENGEKI">
<title>連撃 RENGEKI</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap">
<link rel="stylesheet" href="styles.css">
</head><body>
${body}
<script src="game.js"></script>
</body></html>
`);
for (const file of ['_headers', 'privacy.html', 'privacy.css', 'manifest.webmanifest','icon-180.png', 'icon-192.png', 'icon-512.png']) copyFileSync(root + file, root + 'dist/' + file);
console.log(`dist/rengeki.html ${(out.length / 1024).toFixed(0)} KB`);
