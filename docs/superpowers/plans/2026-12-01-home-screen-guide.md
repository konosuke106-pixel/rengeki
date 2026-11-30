# ホーム画面に追加の案内 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** スマホのブラウザで開いた人を、毎回「Safari（Chrome）で開く → ホーム画面に追加 → アイコンから開く」まで案内する。「このまま遊ぶ」「今後表示しない」付き。ホーム画面の名前を RENGEKI にする。

**Architecture:** 端末の見分けは画面から切り離した純粋な関数（`src/homeguide.js`）にして node でテストする。案内の画面は `index.html` の重ねる画面（今の `#fullhint` を置き換える `#homeguide`）で、出し分けは `data-kind` と CSS。出す・閉じる・覚える・Android の追加ボタンは `src/main.js` の全画面のところ。

**Tech Stack:** 素の JS（ES modules、ビルドで連結）、node:test、追加ライブラリなし。

**Spec:** `docs/superpowers/specs/2026-12-01-home-screen-guide-design.md`

## Global Constraints

- 文はすべて `T()`／`data-i18n` で、英・西・中・韓の4辞書に訳を足す。使わなくなった訳は4辞書から消す（`tests/i18n.test.mjs`）
- ビルドは import/export を取り除いて連結するので、最上位の名前を他のファイルと重ねない。新しいファイルは `tools/build.mjs` の `ORDER` に `main` より前で足す
- `sim.js` には触らない。CSP（`_headers`）に新しい読み込み元を足さない
- 「今後表示しない」は `localStorage` の `rengeki-homehint`（値 `off`）。読み書きは try/catch（使えない環境では毎回出るだけ）
- ホーム画面の名前は `RENGEKI`（`manifest.webmanifest` の `short_name`、`index.html` と `tools/build.mjs` の `apple-mobile-web-app-title`）
- 出すのは「タッチの画面（`pointer: coarse`）・ホーム画面から開いていない・今後表示しないを選んでいない」のときだけ。PC とホーム画面から開いたときは出さない

## Review Focus

- 縦向きのスマホ（375x667）：案内が「横向きにしてね」（`#rotate`、z-index 30）より手前に出て、はみ出さずスクロールで全部読める
- `localStorage` が例外を出す環境：案内は出て、「このまま遊ぶ」「今後表示しない」で閉じられる（エラーで止まらない）
- `beforeinstallprompt` が案内を開いた後に届く・一度も届かない：届いたらその場で［ホーム画面に追加］ボタンに替わり、届かなければ手順のまま
- ［リンクをコピー］でクリップボードが使えない・断られる：URL を画面に出して手で写せる（止まらない）
- 5言語で長い訳がボタンや手順からはみ出さない

---

### Task 1: 端末の見分け（`homeGuideKind`）

**Files:**
- Create: `src/homeguide.js`
- Test: `tests/homeguide.test.mjs`
- Modify: `tools/build.mjs`（`ORDER` の `'replay'` の後に `'homeguide'`）、`package.json`（`test` に `tests/homeguide.test.mjs`）

**Interfaces:**
- Produces: `export function homeGuideKind({ ua, coarse, standalone, platform = '', maxTouchPoints = 0 })` → `'none' | 'ios' | 'ios-app' | 'android' | 'android-app'`

- [ ] **Step 1: テストを書く**（`tests/homeguide.test.mjs`）
  - `standalone: true` → `'none'`、`coarse: false`（PC の Chrome の UA）→ `'none'`
  - iPhone の Safari（`… Version/18.0 Mobile/15E148 Safari/604.1`）→ `'ios'`
  - iPhone の Chrome（`CriOS/…`、`Safari/604.1` あり）→ `'ios'`
  - iPad（UA は Mac、`platform: 'MacIntel'`、`maxTouchPoints: 5`）→ `'ios'`
  - iPhone の X アプリ（`… Mobile/15E148 Twitter for iPhone/10.70`）→ `'ios-app'`、Instagram（`Instagram 350.0`）→ `'ios-app'`、`Safari/` を含まない WKWebView の UA → `'ios-app'`
  - Android の Chrome（`… Android 14; Pixel 8 … Chrome/131 Mobile Safari/537.36`）→ `'android'`
  - Android の WebView（`; wv)` を含む）→ `'android-app'`、`TwitterAndroid` を含む → `'android-app'`、`FBAN`／`FBAV` を含む → `'android-app'`
  - タッチでも iOS でも Android でもない（Windows のタッチ PC の UA、`coarse: true`）→ `'none'`
- [ ] **Step 2:** `node --test tests/homeguide.test.mjs` → 失敗（関数がない）
- [ ] **Step 3: 実装** アプリの中の印は1つの正規表現（最上位の名前は `HOMEGUIDE_INAPP`）：`FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|KAKAOTALK|TikTok|musical_ly|Bytedance|Snapchat|Pinterest|LinkedInApp`。iOS は加えて `Safari/` がなければアプリの中。Android は加えて `; wv\)` ならアプリの中
- [ ] **Step 4:** `node --test tests/homeguide.test.mjs` → 全部通る。`npm run build` が通る
- [ ] **Step 5: コミット**

### Task 2: 案内の画面と出し方

**Files:**
- Modify: `index.html`（`#fullhint` を消して `#homeguide` を置く）、`styles.css`（`#homeguide` の z-index 40、`data-kind` での出し分け、アイコン）、`src/main.js`（全画面のところ）、`src/text-en.js` `src/text-es.js` `src/text-zh.js` `src/text-ko.js`

**Interfaces:**
- Consumes: `homeGuideKind`（Task 1）。`main.js` の `launchedFromHome`・`canFullscreen`・`fullBtn`
- Produces: `openHomeGuide(kind)`（`main.js` 内）

- [ ] **Step 1: 画面**：`#homeguide.overlay > .panel`。見出し「ホーム画面に追加して遊ぼう」、説明「ブラウザのままだと画面がせまいよ。ホーム画面に追加すると、アプリみたいに全画面で遊べる。」
  - iOS（`.hg-ios`）：アプリの中だけ大きく（`.hg-app`）「X などのアプリの中で開いているときは、<kbd>⋯</kbd>や共有ボタンから<kbd>Safariで開く</kbd>を押す」＋［リンクをコピー］。Safari のとき（`.hg-note`）「X などのアプリから開いた人は、先に Safari で開いてね」。手順 ①「<kbd>共有</kbd>ボタン（四角から上向きの矢印）を押す。見当たらなければ<kbd>⋯</kbd>の中にある」②「<kbd>ホーム画面に追加</kbd>を押して、<kbd>追加</kbd>を押す」③「ホーム画面にできたアイコンから開く」＋ `icon-192.png` の絵（訳の外に置く）
  - Android（`.hg-android`）：アプリの中だけ「アプリの中で開いているときは、<kbd>︙</kbd>から<kbd>Chromeで開く</kbd>を押す」＋［リンクをコピー］。［ホーム画面に追加］ボタン（`beforeinstallprompt` が来たときだけ見せる）。来ていないときの手順 ①「Chrome の<kbd>︙</kbd>を押す」②「<kbd>ホーム画面に追加</kbd>（<kbd>アプリをインストール</kbd>のこともある）を押す」③ iOS と同じ文＋絵。追加できたら「追加できたよ。ホーム画面のアイコンから開いてね」
  - 下に［このまま遊ぶ］（`.action`）と［今後表示しない］（`.action.sub`）
- [ ] **Step 2: 出し方**（`main.js`）：起動時に `homeGuideKind({ ua: navigator.userAgent, coarse: matchMedia('(pointer: coarse)').matches, standalone: launchedFromHome, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints })`。`'none'` でなく `rengeki-homehint` が `off` でなければ開く。確かめ用に `?hg=ios|ios-app|android|android-app` でその種類を出す。全画面ボタン（全画面の機能がない環境）は `openHomeGuide(kind が none なら 'ios')`。`beforeinstallprompt` は `preventDefault` して取っておき、ボタンで `prompt()`、`userChoice` が `accepted` か `appinstalled` で「追加できたよ」。［リンクをコピー］は `navigator.clipboard.writeText(location.origin + location.pathname)`、成功で「コピーしたよ。Safari（Chrome）に貼り付けて開いてね」、失敗でその URL を文字で出す
- [ ] **Step 3: 訳**：新しい文を4辞書に足し、`#fullhint` だけで使っていた文（全画面で遊ぶ／iPhone の Safari は…／Safari の共有…／ホーム画面に追加…追加…／ホーム画面にできた連撃…）を4辞書から消す
- [ ] **Step 4:** `npm test` → 全部通る（`tests/i18n.test.mjs` の抜け・古い訳なし）
- [ ] **Step 5: コミット**

### Task 3: ホーム画面の名前を RENGEKI に

**Files:**
- Modify: `manifest.webmanifest`（`short_name`）、`index.html` と `tools/build.mjs`（`apple-mobile-web-app-title`）、`tools/promo-home.html`（確認画面の名前）

- [ ] **Step 1:** 3か所を `RENGEKI` に。`promo-home.html` の確認画面の名前と注記も
- [ ] **Step 2:** `npm run build` のあと `dist/index.html` と `dist/manifest.webmanifest` に `RENGEKI` があることを確かめる。`npm test` が通る
- [ ] **Step 3: コミット**

### Task 4: ブラウザで確かめて記録

- [ ] 開発サーバー（5180）で：PC の幅では出ない／スマホの疑似表示（Android の UA）で Android の案内が出る／縦向きで「横向きにしてね」より手前／［今後表示しない］の後は読み込み直しても出ない／`?hg=ios-app` と `?hg=ios` で iOS の案内／英語で文がはみ出さない／全画面ボタンから開ける
- [ ] 手順動画を RENGEKI の名前で撮り直す（`node tools/record-trailer.mjs --page=promo-home --tall --lang=en --vbr=6000000`）
- [ ] `CLAUDE.md` の「現状」に足す。コミット
