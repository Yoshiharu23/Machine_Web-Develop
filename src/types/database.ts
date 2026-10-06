// マイグレーションに対応する型。DB変更時は合わせて更新する。
import type { BasicProfile } from "../features/profile/validation.ts";
type Table<Row, Insert> = { Row: Row; Insert: Insert; Update: Partial<Insert>; Relationships: [] };
type Membership = { member_id: string; department_id: string };
export type Activity = { id: string; title: string; description: string; location: string; department_id: string | null; starts_at: string; ends_at: string; cancelled: boolean; created_by: string; created_at: string };
export type ActivityInput = Pick<Activity, "title" | "description" | "location" | "department_id" | "starts_at" | "ends_at" | "cancelled">;
export type MaterialInsert = {
  id: string; title: string; description?: string; file_url: string;
  file_type: "pdf" | "colab" | "youtube" | "other"; academic_year?: number | null;
  category_id: string; tags?: string[]; managed_department_id?: string | null;
  created_by: string; updated_by: string; created_at?: string; updated_at?: string;
  deleted_at?: string | null; deleted_by?: string | null;
  revision?: number; source_status?: "pending" | "verified";
};
type OperationRole = { member_id: string; role: "operator" | "operations_lead" };
type MemberInsert = { id: string; display_name: string; status?: "active" | "suspended" | "withdrawn"; created_at?: string };

export type Database = {
  public: {
    Tables: {
      member_profiles: Table<BasicProfile & { member_id: string }, BasicProfile & { member_id: string }>;
      activities: Table<Activity, ActivityInput & { id?: string; created_by?: string }>;
      activity_attendance: Table<{ activity_id: string; member_id: string; attended_at: string }, { activity_id: string; member_id: string; attended_at?: string }>;
      material_audit: Table<{ id: string; occurred_at: string; actor_id: string; material_id: string; request_id: string; action: string; outcome: string; code: string; reason: string; before_revision: number | null; after_revision: number | null }, never>;
      material_requests: Table<{ actor_id: string; request_id: string; material_id: string; fingerprint: string; result: unknown; created_at: string }, never>;
      material_contents: Table<{
        material_id: string; drive_file_id: string | null; drive_revision: string | null; content_hash: string | null;
        status: "pending" | "processing" | "ready" | "failed" | "unsupported"; mime_type: string | null;
        extracted_at: string | null; error_code: string | null; updated_at: string;
      }, {
        material_id: string; drive_file_id?: string | null; drive_revision?: string | null; content_hash?: string | null;
        status?: "pending" | "processing" | "ready" | "failed" | "unsupported"; mime_type?: string | null;
        extracted_at?: string | null; error_code?: string | null; updated_at?: string;
      }>;
      material_chunks: Table<{
        id: string; material_id: string; chunk_index: number; content: string; page_number: number | null;
        section_title: string | null; content_hash: string; created_at: string;
      }, {
        id?: string; material_id: string; chunk_index: number; content: string; page_number?: number | null;
        section_title?: string | null; content_hash: string; created_at?: string;
      }>;
      material_categories: Table<{ id: string; name: string }, { id: string; name: string }>;
      materials: Table<Required<MaterialInsert>, MaterialInsert>;
      material_departments: Table<{ material_id: string; department_id: string }, { material_id: string; department_id: string }>;
      departments: Table<{ id: string; name: string }, { id: string; name: string }>;
      members: Table<{ id: string; display_name: string; status: "active" | "suspended" | "withdrawn"; created_at: string }, MemberInsert>;
      department_memberships: Table<Membership, Membership>;
      member_operation_roles: Table<OperationRole, OperationRole>;
      operator_department_scopes: Table<Membership, Membership>;
      access_resources: Table<{ id: string; visibility: "members" | "department" | "confidential"; department_id: string | null }, { id?: string; visibility: "members" | "department" | "confidential"; department_id?: string | null }>;
      resource_grants: Table<{ resource_id: string; member_id: string }, { resource_id: string; member_id: string }>;
      access_audit: Table<{ id: string; occurred_at: string; actor: string; member_id: string; action: string; reason: string; before_state: unknown; after_state: unknown }, { actor: string; member_id: string; action: string; reason: string; before_state?: unknown; after_state?: unknown }>;
    };
    Views: { [_ in never]: never };
    Functions: {
      record_attendance: { Args: { target: string }; Returns: string };
      activity_roster: { Args: { target: string }; Returns: { member_id: string; display_name: string; attended_at: string }[] };
      search_materials: { Args: { keyword?: string; department_filter?: string; year_filter?: string; category_filter?: string; tag_filter?: string; sort_order?: string; page_number?: number }; Returns: unknown };
      search_material_content: { Args: { keyword?: string; page_number?: number }; Returns: unknown };
      list_searchable_material_ids: { Args: Record<string, never>; Returns: string[] };
      list_searchable_materials: { Args: Record<string, never>; Returns: unknown };
      list_managed_materials: { Args: { page_number?: number; target_id?: string }; Returns: unknown };
      mutate_material: { Args: { request_id: string; target_id: string; operation: string; expected_revision: number; metadata: unknown; visibility: string; reason: string }; Returns: unknown };
      can_operate_department: { Args: { department: string }; Returns: boolean };
      configure_member: { Args: { member_id: string; display_name: string; member_status: string; departments: string[]; operation_role: string | null; scopes: string[]; reason: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
