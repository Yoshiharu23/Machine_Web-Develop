import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Machine Economics | 学びを、つなぐ。", template: "%s | Machine Economics" },
  description: "マシンエコノミクスのサークルWebアプリ。ファイナンス、AI・データ、アプリ開発の学びをつなぎます。",
  // 既定は非掲載。公開ページは本番に限り専用layoutで上書きする。アクセス制御の代替にはしない。
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <a className="skip-link" href="#main-content">本文へ移動</a>
        {children}
      </body>
    </html>
  );
}
