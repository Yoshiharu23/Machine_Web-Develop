// 固定ID・架空リンクだけを使用する。各自のローカルDBでのみ投入し、画面へサンプルをハードコードしない。
export const materialFixtures = [
  { id: "06000000-0000-4000-8000-000000000001", title: "【架空】年度共通の参考資料", url: "https://example.test/materials/reference.pdf", type: "pdf", year: null, category: "reference", tags: ["基礎"], departments: [], visibility: "members", accessDepartment: null, managedDepartment: null },
  { id: "06000000-0000-4000-8000-000000000002", title: "【架空】複数部門の勉強会", url: "https://colab.research.google.com/drive/b06-fixture-not-real", type: "colab", year: 2026, category: "study", tags: ["Python", "分析"], departments: ["finance", "ai-data"], visibility: "department", accessDepartment: "finance", managedDepartment: "finance" },
  { id: "06000000-0000-4000-8000-000000000003", title: "【架空】幹部会議の議事録", url: "https://example.test/materials/confidential.pdf", type: "pdf", year: 2026, category: "minutes", tags: ["議事録"], departments: ["app-development"], visibility: "confidential", accessDepartment: null, managedDepartment: "app-development" },
] as const;

export const materialContentFixtures = [
  { material_id: materialFixtures[0].id, content: "年度共通の基礎資料です。資料の探し方と活動記録の整理方法を説明します。", page_number: 1, section_title: "はじめに" },
  { material_id: materialFixtures[1].id, content: "2026年度のPythonとデータ分析の勉強会です。分類モデルと評価方法を扱いました。", page_number: 3, section_title: "勉強会の概要" },
  { material_id: materialFixtures[2].id, content: "幹部会議の議事録です。運用方針と次年度計画を記録しています。", page_number: 2, section_title: "議事" },
] as const;
