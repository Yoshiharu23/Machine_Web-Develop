// マイグレーションに対応する型。DB変更時は合わせて更新する。
import type { BasicProfile } from "../features/profile/validation.ts";
import type { DirectorySettings, DirectoryMember } from "../features/profile/directory.ts";
type Table<Row, Insert> = { Row: Row; Insert: Insert; Update: Partial<Insert>; Relationships: [] };
type Membership = { member_id: string; department_id: string };
export type Activity = { id: string; title: string; description: string; location: string; department_id: string | null; starts_at: string; ends_at: string; cancelled: boolean; visibility: "members" | "public"; revision: number; created_by: string; created_at: string };
export type ActivityInput = Pick<Activity, "title" | "description" | "location" | "department_id" | "starts_at" | "ends_at" | "cancelled">;
export type PublicActivity = Pick<Activity, "id" | "title" | "location" | "department_id" | "starts_at" | "ends_at" | "cancelled">;
export type AttendanceCandidate = { member_id: string; display_name: string; attended_at: string | null; revision: number };
export type AttendanceAudit = { id: string; activity_id: string; member_id: string; actor_id: string; request_id: string; fingerprint: string; operation: "attend" | "cancel" | "correct"; reason: string; before_attended_at: string | null; after_attended_at: string | null; revision: number; occurred_at: string };
export type ActivityAudit = { id: string; activity_id: string; actor_id: string; request_id: string; fingerprint: string; action: "create" | "update" | "cancel" | "restore"; reason: string; before_state: Activity | null; after_state: Activity; occurred_at: string };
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
      slack_contact_requests: Table<{ closed_by: string | null; closed_at: string | null; id: string; request_id: string; fingerprint: string; claim_digest: string; nickname: string; body: string; created_at: string; expires_at: string; slack_user_id: string | null; state: string; channel_id: string | null; attempts: number; next_attempt_at: string; lease_token: string | null; lease_until: string | null; last_error: string | null }, { request_id: string; fingerprint: string; claim_digest: string; nickname: string; body: string; created_at?: string; expires_at?: string; state?: string; attempts?: number; next_attempt_at?: string; lease_until?: string; channel_id?: string; slack_user_id?: string }>;

      contact_receipts: Table<{ message_id: string; reader_type: string; reader_id: string; seen_at: string }, { message_id: string; reader_type: string; reader_id: string; seen_at?: string }>;
      contact_challenges: Table<{ email: string; challenge_id: string; code_digest: string | null; expires_at: string; last_sent_at: string; attempts: number; window_start: string; sends: number; failures: number }, { email: string; challenge_id: string; code_digest?: string | null; expires_at: string; last_sent_at: string; attempts?: number; window_start?: string; sends?: number; failures?: number }>;
      contact_sessions: Table<{ digest: string; identity_id: string; expires_at: string }, { digest: string; identity_id: string; expires_at?: string }>;
      contact_auth_budget: Table<{ id: boolean; window_start: string; sends: number }, { id?: boolean; window_start?: string; sends?: number }>;

      contact_identities: Table<{ id: string; email: string; verified_at: string; created_at: string }, { id?: string; email: string; verified_at: string }>;
      contact_staff: Table<{ member_id: string }, { member_id: string }>;
      contact_threads: Table<{ assigned_to: string | null; revision: number; id: string; identity_id: string; request_id: string; request_fingerprint: string; category: string; nickname: string; status: string; created_at: string; completed_at: string | null }, { id?: string; identity_id: string; request_id: string; request_fingerprint: string; category: string; nickname?: string; status?: string; assigned_to?: string | null; completed_at?: string | null }>;
      contact_messages: Table<{ actor_id: string | null; id: string; thread_id: string; sender: string; body: string; created_at: string; request_id: string | null }, { thread_id: string; sender: string; body: string; created_at?: string; request_id?: string }>;
      contact_events: Table<{ attempts: number; next_attempt_at: string; lease_token: string | null; lease_until: string | null; last_error: string | null; id: string; thread_id: string; kind: string; message_id: string; state: string; created_at: string }, { thread_id: string; kind: string; message_id: string; created_at?: string; state?: string; attempts?: number; next_attempt_at?: string; lease_until?: string; lease_token?: string | null }>;

      member_directory_settings: Table<DirectorySettings, Partial<DirectorySettings> & { member_id: string }>;
      profile_audit: Table<{ id: string; member_id: string; actor_id: string|null; occurred_at: string; action: string; changed_fields: string[]; listed: boolean|null; shared_fields: string[]|null; actor_kind: string }, never>;
      profile_photo_cleanup: Table<{ path: string; eligible_at: string }, { path: string; eligible_at?: string }>;
      member_profiles: Table<BasicProfile & { member_id: string }, BasicProfile & { member_id: string }>;
      activities: Table<Activity, ActivityInput & { id?: string; created_by?: string; visibility?: "members" | "public"; revision?: number }>;
      attendance_audit: Table<AttendanceAudit, never>;
      activity_audit: Table<ActivityAudit, never>;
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
      books: Table<{
        id: string; title: string; author: string; summary: string; department_id: string | null;
        created_by: string; updated_by: string; created_at: string; updated_at: string;
      }, {
        id?: string; title: string; author?: string; summary?: string; department_id?: string | null;
        created_by: string; updated_by: string; created_at?: string; updated_at?: string;
      }>;
      material_departments: Table<{ material_id: string; department_id: string }, { material_id: string; department_id: string }>;
      google_drive_listing_files: Table<{
        drive_id: string; root_folder_id: string; drive_file_id: string; name: string; mime_type: string;
        web_view_link: string | null; modified_time: string | null; drive_version: string | null; synced_at: string;
      }, {
        drive_id: string; root_folder_id?: string; drive_file_id: string; name: string; mime_type: string;
        web_view_link?: string | null; modified_time?: string | null; drive_version?: string | null; synced_at?: string;
      }>;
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
      save_member_directory: { Args: { operation: string; expected_revision: number; payload?: unknown }; Returns: DirectorySettings };
      member_directory: { Args: { keyword?: string; department_filter?: string; year_filter?: string; page_number?: number }; Returns: { total: number; items: DirectoryMember[] } };
      member_photo_path: { Args: { target: string }; Returns: string|null };
      submit_slack_contact: { Args: { nonce: string; claim_hash: string; display_name: string; message_body: string }; Returns: unknown };
      claim_slack_contact: { Args: { claim_hash: string; slack_user: string }; Returns: unknown };
      lease_slack_contact: { Args: Record<string, never>; Returns: unknown };
      close_slack_contact: { Args: { channel: string; actor: string }; Returns: boolean };
      checkpoint_slack_contact: { Args: { target: string; lease: string; channel: string | null }; Returns: boolean };
      finish_slack_contact: { Args: { target: string; lease: string; channel: string | null; success: boolean }; Returns: boolean };

      contact_notification_health: { Args: Record<string, never>; Returns: unknown };
      cleanup_contact_data: { Args: { dry_run?: boolean; target_emails?: string[] }; Returns: unknown };
      claim_contact_events: { Args: { batch_size?: number; target_events?: string[] }; Returns: unknown };
      finish_contact_event: { Args: { event_id: string; token: string; delivered: boolean }; Returns: boolean };

      contact_staff_action: { Args: { operation: string; payload?: unknown }; Returns: unknown };

      request_contact_code: { Args: { target_email: string; new_challenge: string; new_digest: string }; Returns: boolean };
      verify_contact_code: { Args: { challenge: string; supplied_digest: string; session_digest: string }; Returns: boolean };
      contact_session_action: { Args: { session_digest: string; operation: string; payload?: unknown }; Returns: unknown };

      create_contact_intake: { Args: { verified_identity: string; submission_id: string; selected_category: string; display_nickname: string; message_body: string }; Returns: string };

      save_activity: { Args: { request_id: string; target: string; expected_revision: number; payload: unknown; reason: string }; Returns: string };
      public_activity_schedule: { Args: { past?: boolean; page_number?: number }; Returns: { total: number; items: PublicActivity[] } };
      change_attendance: { Args: { request_id: string; target: string; subject: string; expected_revision: number; operation: "attend" | "cancel" | "correct"; reason?: string; corrected_at?: string | null }; Returns: { attended_at: string | null; revision: number } };
      attendance_states: { Args: { target: string; manage?: boolean; keyword?: string; page_number?: number }; Returns: { total: number; items: AttendanceCandidate[] } };
      my_attendance_states: { Args: { targets: string[] }; Returns: { activity_id: string; attended_at: string | null; revision: number }[] };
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
