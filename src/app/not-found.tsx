import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" tabIndex={-1} className="container" style={{ paddingBlock: "80px" }}>
      <p className="eyebrow">404 / PAGE NOT FOUND</p>
      <h1>ページが見つかりませんでした。</h1>
      <p>URLをご確認いただくか、ホームから移動してください。</p>
      <Link className="button" href="/">ホームに戻る</Link>
    </main>
  );
}
