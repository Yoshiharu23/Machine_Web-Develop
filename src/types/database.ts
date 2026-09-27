// マイグレーションに対応する型。DB変更時は合わせて更新する。
type Table<Row, Insert> = { Row: Row; Insert: Insert; Update: Partial<Insert>; Relationships: [] };
type Membership = { member_id: string; department_id: string };
type OperationRole = { member_id: string; role: "operator" | "operations_lead" };
type MemberInsert = { id: string; display_name: string; status?: "active" | "suspended" | "withdrawn"; created_at?: string };

export type Database = {
  public: {
    Tables: {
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
      can_operate_department: { Args: { department: string }; Returns: boolean };
      configure_member: { Args: { member_id: string; display_name: string; member_status: string; departments: string[]; operation_role: string | null; scopes: string[]; reason: string }; Returns: undefined };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
