import { departments, type DepartmentId } from "@/features/departments/data";

// 公開原稿の根拠は docs/public-content.md。人数・地域活動は2026-10-01のユーザー確認。
export const circleFacts = { members: 45, year: 5, confirmedAt: "2026年10月1日時点" } as const;
export const activityVenue = "アクロスウィング アドバンスラーニングルーム";
export const currentActivities = [
  { departmentId: "ai-data", name: "AI・データ部門", day: "月曜", periods: "5限・6限", topic: "機械学習の数理", description: "機械学習を支える数学を学んでいます。AI時代に学生が学ぶべきことは何なのかを話しあい、このテーマに決めました。" },
  { departmentId: "finance", name: "ファイナンス部門", day: "木曜", periods: "5限・6限", topic: "企業価値評価" , description: "財務三表を読み解き、企業の価値を評価する方法を学んでいます。自分で企業の価値を分析し、議論する能力を育てます。" },
] as const;
export const instagramUrl = "https://www.instagram.com/bkc_mceconomics/";
export const universityArticles = [
  { id: "cfa", date: "2024-01-11", dateLabel: "2024.01.11", category: "大会実績", title: "CFA協会リサーチ・チャレンジ 日本大会優勝", description: "サークルのメンバーが企業分析の大会に参加し、日本大会で優勝。立命館大学の公式記事で、分析や英語での発表に取り組んだ経験が紹介されています。", href: "https://www.ritsumei.ac.jp/ec/graduate/info/detail/?id=514", field: "finance" },
  { id: "data-scientist-talk", date: "2022-06-03", dateLabel: "2022.06.03", category: "講演会", title: "講演会「データサイエンティストという職業」", description: "2022年5月23日にオンラインで開催。サークルからの提案と大学教員による講師の紹介をきっかけに、データ活用の仕事を学ぶ機会が実現しました。", href: "https://www.ritsumei.ac.jp/ec/info/detail/?id=364", field: "ai-data" },
] as const;
const details = {
  finance: {
    lead: "株式や財務データから企業を分析する。",
    description: "株式、企業価値、財務三表から、経済の動きを読み解く。経済学の視点とデータを結び、金融の仕組みを探究します。",
    topics: ["企業分析", "財務三表", "ファイナンス", "金融工学"],
    question: "企業の価値は、どのように決まるのだろう？",
    steps: ["経済・金融の基礎を学ぶ", "企業や財務データを読み解く", "分析をまとめ、議論や発表につなげる"],
    connection: "統計やプログラミングを使った分析へ。データの扱い方を学ぶことで、経済学の問いを別の角度から考えられます。",
  },
  "ai-data": {
    lead: "AIが学ぶ仕組みを、数理と実装から探る。",
    description: "データ分析から機械学習、深層学習、コンピュータビジョンまで。AIの仕組みを数学から理解し、コードを書いて確かめます。数値データの分析だけでなく、画像を読み取るAIにも取り組み、理論と実践の両方から学びを深めています。",
    topics: ["機械学習の数理", "統計・データ分析", "深層学習", "コンピュータビジョン", "Python"],
    question: "コンピュータは、データや画像からどう学ぶのだろう？",
    steps: ["機械学習を支える数理とデータ分析の基礎を学ぶ", "深層学習の仕組みを学び、コードで確かめる", "画像を扱うコンピュータビジョンなどの応用を探究する"],
    connection: "経済やマーケティングのデータ分析から、画像認識を活かしたアプリのアイデアまで。ファイナンスやアプリ開発の分野ともつながりながら、学んだ手法をどんな課題に使えるか考えます。",
  },
  "app-development": {
    lead: "Webやアプリを、自分たちの手でつくる。このwebサイトも、サークルのメンバーが制作しています。",
    description: "Webサイトやアプリを、手を動かしながらつくる。実用的なプログラミングを学び、興味や課題を自分たちの制作につなげます。",
    topics: ["Web制作", "プログラミング", "データベース", "アプリ開発"],
    question: "自分たちのアイデアを、どうすれば使えるものにできるだろう？",
    steps: ["Webとプログラミングの基礎を学ぶ", "データの保存や画面の仕組みを知る", "小さなアプリをつくり、改善する"],
    connection: "分析結果を見せるWebアプリや、学びを支える仕組みへ。経済学とAI・データの知見を、触れて使えるものにする分野です。ファイナンス部門やAI・データ部門の学びを、アプリやWebで表現しています。",
  },
} satisfies Record<DepartmentId, { lead: string; description: string; topics: string[]; question: string; steps: string[]; connection: string }>;
export const publicDepartments = departments.map((department) => ({ ...department, ...details[department.id] }));
export const values = [
  { number: "01", title: "気になったことを調べる。", text: "興味のある問いを見つけ、自ら調べ、試してみる。主体的な学びを大切にしています。" },
  { number: "02", title: "わかったことを持ち寄る。", text: "学んだことを持ち寄り、対話する。学部や学年を越えたつながりが、次の発見を生みます。" },
  { number: "03", title: "分析や制作で試してみる。", text: "知識を身につけるだけでなく、分析・制作・発表へ。学びを実践につなげていきます。" },
] as const;
export const communityActivities = [
  { id: "ritsumei-no-ie", title: "立命の家", caption: "写真：2026年度の立命の家／本文は2025年度の開催報告", text: "地域の小学生が大学生と学ぶ体験型の交流企画。2025年夏、マシンエコノミクスは「お金の使い方大研究 〜投資すごろく〜」を担当しました。", detail: "2025年8月22・23日にBKCで開催。学生団体が専門分野を活かした7つの体験教室を開き、地域の小学生と交流しました。経済の学びを、子どもたちが楽しみながら体験できる企画につなげています。", sourceLabel: "立命館大学の開催報告", href: "https://www.ritsumei.ac.jp/sports-culture/culture/topics/detail/?id=925", date: "2025-09-18", dateLabel: "2025年9月18日", dateType: "記事掲載日", sourceNote: "大学の開催報告にサークル名と担当企画が掲載されています。" },
  { id: "kusatsu-tour", title: "草津市キャンパスツアー", caption: "写真：草津市キャンパスツアーの活動風景", text: "草津市の中学生がBKCで大学の学びに触れる「立命館大学キャンパス体験ツアー」に参加しています。地域の子どもたちと大学をつなぐ活動です。", detail: "草津市の2025年度報告では、市内6中学校の1年生を対象に、SDGsのパネルディスカッションと、大学教員・学生団体による12の体験プログラムを実施。将来の進路や、地域と世界の課題を考える機会として紹介されています。", sourceLabel: "草津市の事業紹介", href: "https://www.city.kusatsu.shiga.jp/kosodate/kyoiku/kyoiku/report/r7/kyoikusomu180.html", date: "2025-09-12", dateLabel: "2025年9月12日", dateType: "記事更新日", sourceNote: "リンク先は事業全体の紹介です。サークルの参加は運営者確認によるものです。" },
  {
    id: "bkc-festival",
    title: "BKC学園祭",
    text: "2026年のBKC学園祭では、子どもも楽しめる仮想投資ゲームを作りました。性別を問わず幅広い世代の方が、ニュースを手がかりに投資先を選び、AIと対決しました。",
    detail: "ノーマルモードでは、短いニュースを読んで、仮想の100万円を5社の株と現金に25万円ずつ振り分けます。20営業日後の実際の株価をもとに、自分とAIのどちらの資産が多いかを比べます。",
    href: "https://quant-royale-2026.rits-itsuki0709.chatgpt.site/",
    sourceLabel: "100万円投資バトル2026で遊ぶ",
    sourceNote: "参加コードなしで1問練習できます。",
    date: "2026",
    dateLabel: "2026年",
    dateType: "開催年",
    caption: "写真：2026年の立命館大学BKC学園祭での仮想投資ゲーム体験",
  },
] as const;
export const activities = [
  { id: "stock-league", category: "ファイナンス", title: "日経STOCKリーグ", description: "経済や株式投資について学び、企業を調べ、社会への理解を深める金融・経済学習コンテスト。ファイナンス部門の過去の活動例として紹介されています。", source: "2025年のサークル紹介資料に掲載", field: "finance" },
  { id: "marketing", category: "AI・データ", title: "マーケティング分析コンテスト", description: "消費者マーケティングデータを分析し、ビジネスの法則やマーケティング指標を考えるコンテスト。データ分析部門の過去の活動例です。", source: "2025年のサークル紹介資料に掲載", field: "ai-data" },
  { id: "interview", category: "交流・自主ゼミ", title: "先輩の研究から、学ぶ。", description: "卒業論文でデータサイエンスを用いた先輩へのインタビューや、みらいゼミ「人間に未来予測は可能か」、自主ゼミなどに取り組んできました。", source: "ビジョン資料の「過去の活動」に掲載", field: "all" },
] as const;
export const faqs = [
  { question: "どのような分野を学ぶサークルですか？", answer: "ファイナンス、AI・データ、アプリ開発の3部門で学んでいます。経済・金融やWeb・アプリ制作に加え、AI・データ部門では機械学習の数理、データ分析、深層学習、コンピュータビジョンなどに取り組んでいます。" },
  { question: "普段はどのように学びますか？", answer: "自分で調べ、手を動かす主体的な学びを大切にしています。学んだことの共有や議論、プロジェクトへの挑戦を通じて、互いに刺激を受けながら探究します。" },
  { question: "活動日や参加方法を知りたいです。", answer: `AI・データ部門は月曜5限・6限、ファイナンス部門は木曜5限・6限に、${activityVenue}で活動しています。アプリ開発部門の日時・参加条件は案内を準備しています。現在のお問い合わせ窓口は準備中です。` },
] as const;

export const cfa2026 = {
  id: "cfa-2026", category: "ファイナンス / 2026", title: "CFA協会リサーチ・チャレンジ 2026",
  description: "2026年のCFA協会リサーチ・チャレンジに参加。企業分析に挑んだメンバーの活動を、当日の写真で紹介します。",
} as const;
