// URLは案件の指定だけ。閲覧可否は必ずAPIで照合する。
export function notificationTarget(hash: string): string | null {
  const id = hash.startsWith("#") ? hash.slice(1) : "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id) ? id.toLowerCase() : null;
}
