export const departments = [
  { id: "finance", number: "01", name: "ファイナンス", english: "Finance", description: "経済の仕組みを知り、データから新しい視点を見つける。" },
  { id: "ai-data", number: "02", name: "AI・データ", english: "AI & Data", description: "データを読み解き、AIの可能性を手を動かして確かめる。" },
  { id: "app-development", number: "03", name: "アプリ開発", english: "App Development", description: "身近なアイデアを、使えるアプリケーションに育てる。" },
] as const;

export type DepartmentId = (typeof departments)[number]["id"];
