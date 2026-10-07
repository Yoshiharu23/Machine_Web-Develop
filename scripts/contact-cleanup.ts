import { localClients } from "./lib/local-supabase.ts";
// 接続先はローカルCLIからのみ取得。既定では件数確認だけ。
async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== "--apply")) {
    throw new Error("invalid arguments");
  }
  const { admin } = localClients();
  const result = await admin.rpc("cleanup_contact_data", { dry_run: args[0] !== "--apply" });
  if (result.error) throw new Error("cleanup failed");
  console.log(JSON.stringify(result.data));
}
main().catch(() => {
  console.error("削除処理は完了していません。ローカルDB・実行引数を確認し、利用中なら時間を置いて再実行してください。");
  process.exitCode = 1;
});
