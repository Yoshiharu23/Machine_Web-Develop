"use client";

import Link from "next/link";
import { profileForbiddenMessage } from "@/features/profile/save-error";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./username-form.module.css";

export function UsernameForm({ initialName }: { initialName: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const displayName = name.trim();
    setSaved(false);
    setError("");
    setNeedsLogin(false);
    if (!displayName || displayName.length > 80) {
      setInvalid(true);
      setError("ユーザーネームを1〜80文字で入力してください。空白だけの名前は使えません。");
      input.current?.focus();
      return;
    }
    setInvalid(false);
    setSaving(true);
    try {
      const response = await fetch("/api/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName }),
        signal: AbortSignal.timeout(10_000),
      });
      if (response.status === 401) {
        setNeedsLogin(true);
        setError("ログインの有効期限が切れました。再度ログインしてから保存してください。");
        return;
      }
      if (response.status === 403) {
        setError(profileForbiddenMessage(await response.json().catch(() => null)));
        return;
      }
      if (!response.ok) throw new Error("Save failed");
      const result = await response.json();
      if (typeof result.display_name !== "string") throw new Error("Invalid response");
      setName(result.display_name);
      setSaved(true);
      router.refresh();
    } catch {
      setError("保存結果を確認できませんでした。入力はそのままで、通信環境を確認してもう一度保存してください。");
    } finally {
      setSaving(false);
    }
  }

  return <section className={styles.card} aria-labelledby="username-title">
    <h2 id="username-title">ユーザーネーム</h2>
    <p className={styles.description}>会員画面に表示する名前です。日本語やニックネームを使えます。</p>
    <form onSubmit={save} aria-label="ユーザーネームの設定" aria-busy={saving}>
      <label htmlFor="username">ユーザーネーム（表示名）</label>
      <input ref={input} id="username" name="display_name" autoComplete="nickname" required maxLength={80}
        value={name} disabled={saving} aria-invalid={invalid} aria-describedby={`username-help${error ? " username-error" : ""}`}
        onChange={(event) => { setName(event.target.value); setError(""); setInvalid(false); setSaved(false); setNeedsLogin(false); }} />
      <p id="username-help" className={styles.hint}>1〜80文字。前後の空白は保存時に取り除きます。ログインには引き続きメールアドレスを使います。</p>
      {error && <p id="username-error" role="alert" className={styles.error}>{error}</p>}
      {needsLogin && <p><Link href="/login">ログイン画面へ</Link></p>}
      {saved && <p role="status" className={styles.success}>ユーザーネームを保存しました。</p>}
      <button className="button" type="submit" disabled={saving}>{saving ? "保存中…" : "ユーザーネームを保存"}</button>
    </form>
  </section>;
}
