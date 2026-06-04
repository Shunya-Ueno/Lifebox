/**
 * 軽量スモークテスト（E2Eの代替・認証情報不要の範囲）。
 *
 * 事前に本番サーバを起動しておくこと:
 *   npm run build && PORT=3100 npm run start &
 * 実行:
 *   node scripts/smoke.mjs            # 既定 http://localhost:3100
 *   BASE_URL=http://localhost:3000 node scripts/smoke.mjs
 *
 * 検証内容:
 *   1. ログイン画面が表示される（/login が 200 + 期待文言）
 *   2. サインアップ画面が表示される（/signup が 200）
 *   3. 未認証で保護画面に入れない（/ が /login へリダイレクト）
 *
 * カレンダー表示・日付選択・各フォーム起動など認証後の操作は、
 * ローカル Supabase（要 Docker レジストリ）か実プロジェクトが必要なため本スクリプト対象外。
 */

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
let failed = 0;

function check(name, cond, detail = "") {
  const mark = cond ? "PASS" : "FAIL";
  if (!cond) failed++;
  console.log(`[${mark}] ${name}${detail ? ` — ${detail}` : ""}`);
}

async function main() {
  // 1. /login
  const login = await fetch(`${BASE}/login`);
  const loginHtml = await login.text();
  check("ログイン画面が 200 で表示される", login.status === 200, `status=${login.status}`);
  check("ログイン画面に文言が含まれる", loginHtml.includes("ログイン"));

  // 2. /signup
  const signup = await fetch(`${BASE}/signup`);
  check("サインアップ画面が 200 で表示される", signup.status === 200, `status=${signup.status}`);

  // 3. 未認証で / は /login へリダイレクト
  const home = await fetch(`${BASE}/`, { redirect: "manual" });
  const loc = home.headers.get("location") ?? "";
  check(
    "未認証時に保護画面 / がログインへリダイレクトされる",
    (home.status === 307 || home.status === 302) && loc.includes("/login"),
    `status=${home.status} location=${loc}`,
  );

  console.log(failed === 0 ? "\nすべて成功" : `\n${failed}件 失敗`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error("smoke test エラー:", e);
  process.exit(1);
});
