// ホーム画面に追加の案内：どの端末・ブラウザで、どの案内を出すか
import test from 'node:test';
import assert from 'node:assert/strict';
import { homeGuideKind } from '../src/homeguide.js';

const IPHONE_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const IPHONE_X_APP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Twitter for iPhone/10.70';
const IPHONE_INSTAGRAM = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone15,2; iOS 18_0; ja_JP)';
const IPHONE_WEBVIEW = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const ANDROID_CHROME = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const ANDROID_WEBVIEW = 'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36';
const ANDROID_X_APP = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 TwitterAndroid';
const ANDROID_FACEBOOK = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 [FBAN/EMA;FBLC/ja_JP;FBAV/430.0.0.0;]';
const WINDOWS_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const phone = (ua, more = {}) => homeGuideKind({ ua, coarse: true, standalone: false, ...more });

test('ホーム画面から開いたときと PC では出さない', () => {
  assert.equal(phone(IPHONE_SAFARI, { standalone: true }), 'none');
  assert.equal(homeGuideKind({ ua: WINDOWS_CHROME, coarse: false, standalone: false }), 'none');
  assert.equal(phone(WINDOWS_CHROME), 'none'); // タッチの PC も出さない
});

test('iPhone・iPad のブラウザは Safari の手順', () => {
  assert.equal(phone(IPHONE_SAFARI), 'ios');
  assert.equal(phone(IPHONE_CHROME), 'ios');
  assert.equal(phone(IPAD, { platform: 'MacIntel', maxTouchPoints: 5 }), 'ios');
  assert.equal(homeGuideKind({ ua: IPAD, coarse: false, standalone: false, platform: 'MacIntel', maxTouchPoints: 0 }), 'none'); // 本物の Mac
});

test('iPhone の X などのアプリの中は、先に Safari で開く案内', () => {
  assert.equal(phone(IPHONE_X_APP), 'ios-app');
  assert.equal(phone(IPHONE_INSTAGRAM), 'ios-app');
  assert.equal(phone(IPHONE_WEBVIEW), 'ios-app');
});

test('ホーム画面のアイコンの名前は RENGEKI（海外の人にも読める）', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.equal(JSON.parse(read('manifest.webmanifest')).short_name, 'RENGEKI');
  for (const p of ['index.html', 'tools/build.mjs']) {
    assert.match(read(p), /<meta name="apple-mobile-web-app-title" content="RENGEKI">/, p);
  }
});

test('Android は Chrome の手順、アプリの中は先に Chrome で開く案内', () => {
  assert.equal(phone(ANDROID_CHROME), 'android');
  assert.equal(phone(ANDROID_WEBVIEW), 'android-app');
  assert.equal(phone(ANDROID_X_APP), 'android-app');
  assert.equal(phone(ANDROID_FACEBOOK), 'android-app');
});
