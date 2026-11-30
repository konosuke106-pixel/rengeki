// ホーム画面に追加の案内：どの端末・ブラウザで、どの案内を出すか（画面に触らない。tests/homeguide.test.mjs）
//   'none'        … 出さない（PC、ホーム画面から開いたとき）
//   'ios'         … iPhone・iPad のブラウザ：共有 →「ホーム画面に追加」
//   'ios-app'     … iPhone の X などのアプリの中：先に「Safari で開く」
//   'android'     … Android のブラウザ：Chrome の「︙」→「ホーム画面に追加」
//   'android-app' … Android のアプリの中：先に「Chrome で開く」

// アプリの中のブラウザの印（UA に足される名前）
const HOMEGUIDE_INAPP = /FBAN|FBAV|Instagram|Line\/|Twitter|MicroMessenger|KAKAOTALK|TikTok|musical_ly|Bytedance|Snapchat|Pinterest|LinkedInApp/;

export function homeGuideKind({ ua, coarse, standalone, platform = '', maxTouchPoints = 0 }) {
  if (standalone || !coarse) return 'none';
  // iPad の Safari は Mac のふりをするので、タッチの点の数で見分ける
  const ios = /iPhone|iPad|iPod/.test(ua) || (platform === 'MacIntel' && maxTouchPoints > 1);
  if (ios) return HOMEGUIDE_INAPP.test(ua) || !/Safari\//.test(ua) ? 'ios-app' : 'ios';
  if (/Android/.test(ua)) return HOMEGUIDE_INAPP.test(ua) || /; wv\)/.test(ua) ? 'android-app' : 'android';
  return 'none';
}
