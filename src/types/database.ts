// B03の初期マイグレーションに対応する型。DB変更時は合わせて更新する。
type Table<Row, Insert> = { Row: Row; Insert: Insert; Update: Partial<Insert>; Relationships: [] };
type Membership = { member_id: string; department_id: string };
type OperationRole = { member_id: string; role: "operator" | "operations_lead" };
type MemberInsert = { id: string; display_name: string; status?: "active" | "suspended"; created_at?: string };

export type Database = {
  public: {
    Tables: {
      departments: Table<{ id: string; name: string }, { id: string; name: string }>;
      members: Table<{ id: string; display_name: string; status: "active" | "suspended"; created_at: string }, MemberInsert>;
      department_memberships: Table<Membership, Membership>;
      member_operation_roles: Table<OperationRole, OperationRole>;
      operator_department_scopes: Table<Membership, Membership>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
