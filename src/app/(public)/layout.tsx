import "@fontsource-variable/noto-sans-jp";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicShell } from "@/components/public-shell";

// 公開ページだけ本番で検索掲載を許可。会員・認証画面はrootのnoindexを維持する。
export const metadata: Metadata = {
  robots: {
    index: process.env.NEXT_PUBLIC_APP_ENV === "production",
    follow: process.env.NEXT_PUBLIC_APP_ENV === "production",
  },
};

export default function PublicLayout({ children }: { children: ReactNode }) { return <PublicShell>{children}</PublicShell>; }
