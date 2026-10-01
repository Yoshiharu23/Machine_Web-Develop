import { departments, type DepartmentId } from "@/features/departments/data";

// 公開原稿の根拠は docs/public-content.md。人数・地域活動は2026-10-01のユーザー確認。
export const circleFacts = { members: 45, confirmedAt: "2026年10月1日時点" } as const;
export const instagramUrl = "https://www.instagram.com/bkc_mceconomics/";
export const universityArticles = [
  { id: "cfa", date: "2024-01-11", dateLabel: "2024.01.11", category: "ACHIEVEMENT", title: "CFA協会リサーチ・チャレンジ 日本大会優勝", description: "サークルのメンバーが企業分析の大会に参加し、日本大会で優勝。立命館大学の公式記事で、分析や英語での発表に取り組んだ経験が紹介されています。", href: "https://www.ritsumei.ac.jp/ec/graduate/info/detail/?id=514", field: "finance" },
  { id: "data-scientist-talk", date: "2022-06-03", dateLabel: "2022.06.03", category: "LECTURE", title: "講演会「データサイエンティストという職業」", description: "2022年5月23日にオンラインで開催。サークルからの提案と大学教員による講師の紹介をきっかけに、データ活用の仕事を学ぶ機会が実現しました。", href: "https://www.ritsumei.ac.jp/ec/info/detail/?id=364", field: "ai-data" },
] as const;
const details = {
  finance: {
    lead: "数字の向こうに、社会を見る。",
    description: "株式、企業価値、財務三表から、経済の動きを読み解く。経済学の視点とデータを結び、金融の仕組みを探究します。",
    topics: ["企業分析", "財務三表", "ファイナンス", "金融工学"],
    question: "企業の価値は、どのように決まるのだろう？",
    steps: ["経済・金融の基礎を学ぶ", "企業や財務データを読み解く", "分析をまとめ、議論や発表につなげる"],
    connection: "統計やプログラミングを使った分析へ。データの扱い方を学ぶことで、経済学の問いを別の角度から考えられます。",
  },
  "ai-data": {
    lead: "データから、まだ見ぬ発見を。",
    description: "データ分析、AI、機械学習を通じて、身の回りの現象を理解する。Pythonや統計を手がかりに、問いを検証する力を育てます。",
    topics: ["Python", "統計・データ分析", "機械学習", "自然言語処理"],
    question: "データの中に、どんな傾向が隠れているだろう？",
    steps: ["Pythonとデータの扱い方を学ぶ", "統計・可視化で傾向をつかむ", "機械学習や分析コンペに挑戦する"],
    connection: "経済予測やマーケティング分析、アプリへの応用へ。分析した結果を、他の分野の問いや実際に使える仕組みにつなげます。",
  },
  "app-development": {
    lead: "アイデアを、使えるかたちに。",
    description: "Webサイトやアプリを、手を動かしながらつくる。実用的なプログラミングを学び、興味や課題を自分たちの制作につなげます。",
    topics: ["Web制作", "プログラミング", "データベース", "アプリ開発"],
    question: "自分たちのアイデアを、どうすれば使えるものにできるだろう？",
    steps: ["Webとプログラミングの基礎を学ぶ", "データの保存や画面の仕組みを知る", "小さなアプリをつくり、改善する"],
    connection: "分析結果を見せるWebアプリや、学びを支える仕組みへ。経済学とAI・データの知見を、触れて使えるものにする分野です。",
  },
} satisfies Record<DepartmentId, { lead: string; description: string; topics: string[]; question: string; steps: string[]; connection: string }>;
export const publicDepartments = departments.map((department) => ({ ...department, ...details[department.id] }));
export const values = [
  { number: "01", title: "好奇心を、出発点に。", text: "興味のある問いを見つけ、自ら調べ、試してみる。主体的な学びを大切にしています。" },
  { number: "02", title: "一人の学びを、みんなの知へ。", text: "学んだことを持ち寄り、対話する。学部や学年を越えたつながりが、次の発見を生みます。" },
  { number: "03", title: "学んだ先で、挑戦する。", text: "知識を身につけるだけでなく、分析・制作・発表へ。学びを実践につなげていきます。" },
] as const;
export const communityActivities = [
  { id: "ritsumei-no-ie", title: "立命の家", text: "大学とのつながりを活かし、立命の家での活動に参加。キャンパスの中で育てた関心を、地域との交流へ広げています。" },
  { id: "kusatsu-tour", title: "草津市キャンパスツアー", text: "草津市キャンパスツアーにも参加。大学と地域をつなぐ活動を通じて、サークルの外にも出会いと学びを広げています。" },
] as const;
export const activities = [
  { id: "stock-league", category: "FINANCE", title: "日経STOCKリーグ", description: "経済や株式投資について学び、企業を調べ、社会への理解を深める金融・経済学習コンテスト。ファイナンス部門の過去の活動例として紹介されています。", source: "2025年のサークル紹介資料に掲載", field: "finance" },
  { id: "marketing", category: "AI & DATA", title: "マーケティング分析コンテスト", description: "消費者マーケティングデータを分析し、ビジネスの法則やマーケティング指標を考えるコンテスト。データ分析部門の過去の活動例です。", source: "2025年のサークル紹介資料に掲載", field: "ai-data" },
  { id: "interview", category: "COMMUNITY", title: "先輩の研究から、学ぶ。", description: "卒業論文でデータサイエンスを用いた先輩へのインタビューや、みらいゼミ「人間に未来予測は可能か」、自主ゼミなどに取り組んできました。", source: "ビジョン資料の「過去の活動」に掲載", field: "all" },
] as const;
export const faqs = [
  { question: "どのような分野を学ぶサークルですか？", answer: "経済学、実用的なプログラミング、AI・機械学習などの情報技術が中心です。ファイナンス、AI・データ、アプリ開発の3部門から、それぞれの関心を深めます。" },
  { question: "普段はどのように学びますか？", answer: "自分で調べ、手を動かす主体的な学びを大切にしています。学んだことの共有や議論、プロジェクトへの挑戦を通じて、互いに刺激を受けながら探究します。" },
  { question: "活動日や参加方法を知りたいです。", answer: "最新の活動日・場所・参加条件は、案内を準備しています。現在のお問い合わせ窓口は準備中です。受付開始後はお問い合わせページでお知らせします。" },
] as const;
