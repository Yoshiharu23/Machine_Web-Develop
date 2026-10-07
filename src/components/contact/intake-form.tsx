"use client";

import { useRef, useState, type FormEvent } from "react";
import { contactCategories, contactLength, validateContact, type ContactErrors } from "@/features/contact/validation";
import styles from "./intake-form.module.css";

// #60の本人確認が接続されるまで、検証画面で入力確認だけを行う。
export function ContactIntakeForm() {
  const [errors, setErrors] = useState<ContactErrors>({});
  const [body, setBody] = useState("");
  const [checked, setChecked] = useState(false);
  const feedback = useRef<HTMLParagraphElement>(null);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateContact(Object.fromEntries(new FormData(event.currentTarget)));
    setErrors(result.ok ? {} : result.errors);
    setChecked(result.ok);
    if (!result.ok) {
      const first = Object.keys(result.errors)[0];
      (event.currentTarget.elements.namedItem(first) as HTMLElement | null)?.focus();
    } else feedback.current?.focus();
  }
  return <section className={styles.panel} aria-labelledby="intake-title">
    <h2 id="intake-title">問い合わせフォームの入力確認</h2>
    <p>受付開始前の確認画面です。架空の内容でお試しください。入力内容は保存・送信されません。</p>
    <form className={styles.form} onSubmit={submit} onChange={() => setChecked(false)} noValidate>
      <label htmlFor="contact-email">メールアドレス（必須）</label>
      <input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} aria-invalid={!!errors.email} aria-describedby="email-help email-error" />
      <small id="email-help">受付開始後、本人確認と新着案内に使います。会員登録は不要です。</small>
      <span id="email-error" className={styles.error}>{errors.email}</span>
      <label htmlFor="contact-category">問い合わせ種別（必須）</label>
      <select id="contact-category" name="category" required defaultValue="" aria-invalid={!!errors.category} aria-describedby="category-error">
        <option value="">選んでください</option>
        {Object.entries(contactCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <span id="category-error" className={styles.error}>{errors.category}</span>
      <label htmlFor="contact-nickname">呼び名（任意）</label>
      <input id="contact-nickname" name="nickname" autoComplete="nickname" aria-invalid={!!errors.nickname} aria-describedby="nickname-error" />
      <span id="nickname-error" className={styles.error}>{errors.nickname}</span>
      <label htmlFor="contact-body">本文（必須）</label>
      <textarea id="contact-body" name="body" required rows={8} value={body} onChange={(event) => setBody(event.target.value)} aria-invalid={!!errors.body} aria-describedby="body-count body-error" />
      <small id="body-count">{contactLength(body).toLocaleString("ja-JP")} / 3,000文字・添付ファイルなし</small>
      <span id="body-error" className={styles.error}>{errors.body}</span>
      <button type="submit">入力内容を確認する</button>
      <p ref={feedback} tabIndex={-1} role="status">{checked ? "入力内容を確認できました。まだ受付は完了していません。保存・送信は行っていません。" : ""}</p>
    </form>
  </section>;
}
