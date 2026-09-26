// B01専用の架空データ。実在の会員情報・資料URLはここに追加しない。
export const departments = [
  { id: "finance", number: "01", name: "ファイナンス", english: "Finance", description: "経済の仕組みを知り、データから新しい視点を見つける。" },
  { id: "ai-data", number: "02", name: "AI・データ", english: "AI & Data", description: "データを読み解き、AIの可能性を手を動かして確かめる。" },
  { id: "app-development", number: "03", name: "アプリ開発", english: "App Development", description: "身近なアイデアを、使えるアプリケーションに育てる。" },
] as const;

type DemoMaterial = {
  id: string;
  title: string;
  department: (typeof departments)[number]["name"];
  format: "PDF" | "Colab" | "動画";
  description: string;
};

export const demoMaterials: readonly DemoMaterial[] = [
  { id: "demo-finance", title: "データで学ぶファイナンス入門", department: "ファイナンス", format: "PDF", description: "勉強会資料の表示サンプルです。" },
  { id: "demo-ai", title: "はじめてのデータ分析ノート", department: "AI・データ", format: "Colab", description: "実習ノートの表示サンプルです。" },
  { id: "demo-app", title: "アイデアをアプリにするまで", department: "アプリ開発", format: "動画", description: "活動記録の表示サンプルです。" },
];
