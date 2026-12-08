"use client";
import Link from "next/link";
import { profileForbiddenMessage } from "@/features/profile/save-error";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { parseProfile, studyYears, type BasicProfile } from "@/features/profile/validation";
import styles from "./profile-form.module.css";

const textFields = [["university", "所属大学", "例：立命館大学"], ["faculty", "学部・研究科", "例：経済学部"], ["academic_department", "学科・専攻", "例：経済学科"]] as const;
export function ProfileForm({ initial }: { initial: BasicProfile }) {
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [login, setLogin] = useState(false);
  const notice = useRef<HTMLParagraphElement>(null);
  const router = useRouter();
  useEffect(() => { if (error) notice.current?.focus(); }, [error]);
  function change(key: keyof BasicProfile, value: string) { setValues({ ...values, [key]: value }); setError(""); setSaved(false); setLogin(false); }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError(""); setSaved(false); setLogin(false);
    const profile = parseProfile(values);
    if (!profile) { setError("大学・学部・学科は100文字以内で入力し、学年を選択してください。"); return; }
    setSaving(true);
    try {
      const response = await fetch("/api/me/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile), signal: AbortSignal.timeout(10_000) });
      if (response.status === 401) { setLogin(true); setError("ログインの有効期限が切れました。再度ログインしてから保存してください。"); return; }
      if (response.status === 403) { setError(profileForbiddenMessage(await response.json().catch(() => null))); return; }
      if (!response.ok) throw new Error("Save failed");
      const result = parseProfile(await response.json());
      if (!result) throw new Error("Invalid response");
      setValues(result); setSaved(true); router.refresh();
    } catch { setError("保存結果を確認できませんでした。入力はそのままで、通信環境を確認してもう一度保存してください。"); }
    finally { setSaving(false); }
  }
  return <section className={styles.card} aria-labelledby="profile-title">
    <h2 id="profile-title">基本情報</h2>
    <p>すべて任意です。初期状態では本人だけが確認できます。下の「会員内プロフィール」で共有に同意した項目だけが会員一覧に表示されます。公開サイトには掲載しません。</p>
    <form onSubmit={save} aria-label="基本情報の設定" aria-busy={saving}>
      <fieldset disabled={saving} className={styles.fields}><legend className={styles.legend}>大学・学籍情報</legend>
        {textFields.map(([key, label, placeholder]) => <label key={key}>{label}<span aria-hidden="true" className={styles.optional}>任意</span><input name={key} value={values[key] ?? ""} maxLength={100} placeholder={placeholder} onChange={(e) => change(key, e.target.value)} /></label>)}
        <label>学年<span aria-hidden="true" className={styles.optional}>任意</span><select name="study_year" value={values.study_year ?? ""} onChange={(e) => change("study_year", e.target.value)}><option value="">未設定</option>{studyYears.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      </fieldset>
      <p className={styles.hint}>大学・学部・学科は各100文字まで。空欄で保存すると登録内容を消せます。進級時は学年を更新してください。</p>
      {error && <p ref={notice} tabIndex={-1} role="alert" className={styles.error}>{error}</p>}
      {login && <p><Link href="/login">ログイン画面へ</Link></p>}
      {saved && <p role="status" className={styles.success}>基本情報を保存しました。</p>}
      <button className="button" type="submit" disabled={saving}>{saving ? "保存中…" : "基本情報を保存"}</button>
    </form>
  </section>;
}
