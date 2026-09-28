"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { departments } from "@/features/departments/data";
import { materialCategories, materialTypes } from "@/features/materials/validation";
import type { ManagedMaterial, MaterialCommand } from "@/features/materials/management";
import styles from "./editor.module.css";

const categories = { study: "勉強会", planning: "企画", minutes: "議事録", reference: "参考資料", other: "その他" };
const types = { pdf: "PDF", colab: "Colab", youtube: "YouTube", other: "その他" };
export const visibilityLabels = { members: "会員共通", department: "担当部門限定", confidential: "機密（明示許可のみ）" };

function useMutation() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const feedback = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const previous = useRef({ body: "", key: "" });
  useEffect(() => { if (error) feedback.current?.focus(); }, [error, errors]);
  async function send(command: Omit<MaterialCommand, "request_id">) {
    if (sending.current) return;
    sending.current = true; setPending(true); setError(""); setErrors({});
    const body = JSON.stringify(command);
    if (previous.current.body !== body) previous.current = { body, key: crypto.randomUUID() };
    try {
      const response = await fetch("/api/material-management", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...command, request_id: previous.current.key }) });
      const result = await response.json();
      if (!response.ok) { setError(result.error ?? "保存できませんでした。"); setErrors(result.errors ?? {}); return; }
      router.push(`/app/manage/materials/${result.id}?saved=1`); router.refresh();
    } catch { setError("保存結果を確認できません。同じ入力で再試行するか、管理一覧をご確認ください。"); }
    finally { sending.current = false; setPending(false); }
  }
  const message = error ? <div ref={feedback} role="alert" tabIndex={-1} className={styles.feedback}>
    <p>{error}</p>{Object.keys(errors).length > 0 && <ul>{Object.entries(errors).map(([key, value]) => <li key={key}>{value}</li>)}</ul>}
    <Link href="/app/manage/materials" prefetch={false}>管理一覧へ戻る</Link>
  </div> : null;
  return { send, pending, errors, message };
}

export function MaterialEditor({ material, scopes, lead }: { material?: ManagedMaterial; scopes: string[]; lead: boolean }) {
  const { send, pending, errors, message } = useMutation();
  const newId = useRef<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "");
    newId.current ??= crypto.randomUUID();
    await send({
      target_id: material?.id ?? newId.current, operation: material ? "update" : "create", expected_revision: material?.revision ?? 0,
      reason: value("reason"), visibility: material?.visibility ?? value("visibility"),
      metadata: { title: value("title"), description: value("description"), file_url: value("file_url"), file_type: value("file_type") as ManagedMaterial["file_type"],
        academic_year: value("academic_year") === "" ? null : Number(value("academic_year")), category_id: value("category_id") as typeof materialCategories[number],
        tags: value("tags").split(/[,、\n]/).map((tag) => tag.trim()).filter(Boolean), department_ids: form.getAll("department_ids").map(String),
        managed_department_id: material ? material.managed_department_id : value("managed_department_id") || null },
    });
  }
  return <form className={styles.form} onSubmit={submit}>
    {message}
    <label>タイトル<input name="title" required maxLength={200} defaultValue={material?.title} aria-invalid={Boolean(errors.title)} /></label>
    <label>説明<textarea name="description" maxLength={5000} defaultValue={material?.description} aria-invalid={Boolean(errors.description)} /></label>
    <label>資料のURL<input name="file_url" type="url" required maxLength={2048} defaultValue={material?.file_url} aria-invalid={Boolean(errors.file_url)} /></label>
    <p className={styles.note}>Driveの接続・共有権限は確認待ちです。新規登録やURLの変更後は、確認が済むまで会員向けに表示しません。</p>
    <div className={styles.row}>
      <label>種類<select name="file_type" defaultValue={material?.file_type ?? "pdf"}>{materialTypes.map((type) => <option key={type} value={type}>{types[type]}</option>)}</select></label>
      <label>年度（年度なしは空欄）<input name="academic_year" type="number" min={1900} max={9999} step={1} defaultValue={material?.academic_year ?? ""} aria-invalid={Boolean(errors.academic_year)} /></label>
    </div>
    <label>カテゴリ<select name="category_id" defaultValue={material?.category_id ?? "other"}>{materialCategories.map((category) => <option key={category} value={category}>{categories[category]}</option>)}</select></label>
    <label>タグ（カンマ区切り・20個まで）<input name="tags" maxLength={1000} defaultValue={material?.tags.join(", ")} aria-invalid={Boolean(errors.tags)} /></label>
    <fieldset><legend>分類する部門（未選択は全部門共通）</legend>{departments.map(({ id, name }) => <label key={id}><input name="department_ids" value={id} type="checkbox" defaultChecked={material?.department_ids.includes(id)} />{name}</label>)}</fieldset>
    <p className={styles.note}>部門の分類を増やしても閲覧できる人は増えません。</p>
    {material ? <p>更新担当：{departments.find(({ id }) => id === material.managed_department_id)?.name ?? "全部門共通"}<br />閲覧範囲：{visibilityLabels[material.visibility]}<br /><span className={styles.note}>担当・閲覧範囲の変更は、Drive側との整合を確認してから対応します。</span></p>
      : <div className={styles.row}>
        <label>更新担当<select name="managed_department_id" defaultValue={lead ? "" : scopes[0]}>{lead && <option value="">全部門共通</option>}{departments.filter(({ id }) => lead || scopes.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></label>
        <label>閲覧範囲<select name="visibility" defaultValue="members"><option value="members">会員共通</option><option value="department">担当部門限定</option><option value="confidential">機密（最初は登録者のみ）</option></select></label>
      </div>}
    <label>更新理由<textarea name="reason" required maxLength={500} placeholder="登録・変更の目的を記入してください" /></label>
    <div className={styles.actions}><button className="button" disabled={pending}>{pending ? "保存中…" : material ? "変更を保存" : "登録内容を保存"}</button><Link href="/app/manage/materials" prefetch={false}>管理一覧に戻る</Link></div>
  </form>;
}

export function MaterialStatusForm({ material }: { material: ManagedMaterial }) {
  const { send, pending, message } = useMutation();
  const hidden = Boolean(material.deleted_at);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await send({ target_id: material.id, operation: hidden ? "restore" : "hide", expected_revision: material.revision,
      metadata: null, visibility: "", reason: String(new FormData(event.currentTarget).get("reason") ?? "") });
  }
  return <form onSubmit={submit} className={`${styles.form} ${styles.statusForm}`}>
    <h2>{hidden ? "資料を復元する" : "資料を非表示にする"}</h2>
    <p className={styles.note}>{hidden ? "接続確認待ちの資料は、復元後も確認待ちです。" : "アプリでの表示を止めます。Drive上のファイルは削除しません。"}</p>
    {message}<label>{hidden ? "復元理由" : "非表示にする理由"}<input name="reason" required maxLength={500} /></label>
    <button className="button" disabled={pending}>{pending ? "処理中…" : hidden ? "復元する" : "非表示にする"}</button>
  </form>;
}
