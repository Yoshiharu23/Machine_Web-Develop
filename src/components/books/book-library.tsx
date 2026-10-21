"use client";

import Link from "next/link";
import { useState } from "react";
import type { Book } from "@/features/books/validation";
import { departments } from "@/features/departments/data";
import styles from "./book-library.module.css";

export function BookLibrary({ initialBooks, query, department }: { initialBooks: Book[]; query: string; department: string }) {
  const [books, setBooks] = useState(initialBooks);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function updateBook(book: Book, summary: string): Promise<boolean> {
    setBusy(book.id);
    setNotice("");
    try {
      const response = await fetch("/api/books", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: book.id, summary }), signal: AbortSignal.timeout(10_000),
      });
      const data = await response.json() as Book | { error?: string };
      if (!response.ok || !("id" in data)) { setNotice(("error" in data && data.error) || "概要を保存できませんでした。"); return false; }
      setBooks((current) => current.map((item) => item.id === data.id ? data : item));
      return true;
    } catch { setNotice("保存結果を確認できませんでした。通信環境を確認してもう一度お試しください。"); return false; }
    finally { setBusy(null); }
  }

  return <div className={styles.library}>
    <section className={styles.intro}><p className="eyebrow">BOOKSHELF</p><h1>サークルの蔵書</h1><p>書籍を検索して、内容の概要を確認できます。概要は会員なら誰でも編集できます。</p></section>
    <form className={styles.search} method="get" aria-label="蔵書を検索">
      <label>キーワード<input name="q" defaultValue={query} maxLength={100} placeholder="書名・著者名・概要を検索" /></label>
      <label>該当部門<select name="department" defaultValue={department}>
        <option value="">すべての部門</option>
        <option value="common">全部門共通</option>
        {departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      <button className="button" type="submit">検索</button>
      {(query || department) && <Link href="/app/books" prefetch={false}>検索条件をクリア</Link>}
    </form>
    {notice && <p className={styles.error} role="alert">{notice}</p>}
    <div className={styles.listHeading}><h2 id="books-title">蔵書一覧（{books.length}冊）</h2><Link className="button" href="/app/books/new" prefetch={false}>書籍を追加</Link></div>
    <section className={styles.books} aria-labelledby="books-title">
      {books.length === 0 && <p>{query || department ? "条件に一致する書籍はありません。" : "まだ書籍が登録されていません。"}</p>}
      {books.map((book) => <BookCard key={book.id} book={book} busy={busy === book.id} onSave={updateBook} />)}
    </section>
    <p className={styles.hint}>概要には個人情報や秘密情報を入力しないでください。</p>
  </div>;
}

function BookCard({ book, busy, onSave }: { book: Book; busy: boolean; onSave: (book: Book, summary: string) => Promise<boolean> }) {
  const [summary, setSummary] = useState(book.summary);
  const [saved, setSaved] = useState(false);
  return <article className={styles.book}>
    <h2>{book.title}</h2>
    {book.author && <p className={styles.author}>著者：{book.author}</p>}
    <p className={styles.department}>該当部門：{book.department_id ? departments.find(({ id }) => id === book.department_id)?.name ?? "不明な部門" : "全部門共通"}</p>
    <label>概要<textarea value={summary} onChange={(event) => { setSummary(event.target.value); setSaved(false); }} maxLength={5000} rows={5} /></label>
    <div className={styles.actions}><button className="button" type="button" disabled={busy} onClick={() => { void onSave(book, summary).then(setSaved); }}>{busy ? "保存中…" : "概要を保存"}</button>{saved && <span className={styles.success} role="status">保存しました。</span>}</div>
  </article>;
}
