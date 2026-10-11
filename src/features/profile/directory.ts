import type { BasicProfile } from './validation.ts';
export const shareOptions = [['university','所属大学'],['faculty','学部・研究科'],['academic_department','学科・専攻'],['study_year','学年'],['departments','所属部門'],['bio','自己紹介'],['photo','写真']] as const;
export type ShareField = typeof shareOptions[number][0];
export type DirectorySettings = { member_id: string; listed: boolean; shared_fields: ShareField[]; bio: string; photo_path: string|null; revision: number; consent_at: string|null };
export type DirectoryMember = BasicProfile & { id: string; display_name: string; bio: string|null; has_photo: boolean; departments: string[] };
export const emptyDirectory = { listed: false, shared_fields: [] as ShareField[], bio: '', photo_path: null, revision: 0, consent_at: null };
export function parseDirectory(value: unknown) {
 if (!value || typeof value!=='object' || Array.isArray(value)) return null;
 const v=value as Record<string,unknown>;
 if (Object.keys(v).sort().join(',')!=='bio,listed,revision,shared_fields' || typeof v.listed!=='boolean' || typeof v.bio!=='string' || v.bio.trim().length>500 || !Number.isSafeInteger(v.revision) || (v.revision as number)<0 || !Array.isArray(v.shared_fields) || v.shared_fields.some(f=>!shareOptions.some(([key])=>key===f))) return null;
 return { revision: v.revision as number, listed: v.listed, bio: v.bio.trim(), shared_fields: [...new Set(v.shared_fields)] as ShareField[] };
}
