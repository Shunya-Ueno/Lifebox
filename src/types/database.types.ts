/**
 * Supabase データベース型。
 *
 * 本来は Supabase CLI で生成する（手順は docs/SETUP.md 参照）:
 *   npm run db:types
 *   （= npx supabase gen types typescript --local > src/types/database.types.ts）
 *
 * 本環境では Docker レジストリがネットワークポリシーで遮断されており
 * ローカル DB を起動できないため、supabase/migrations/0001_init.sql に対応する
 * 型を手書きで定義している。スキーマ変更時は migration と本ファイルを同期すること。
 */

export type EventCategory =
  | "school"
  | "work"
  | "hobby"
  | "date"
  | "shopping"
  | "other";

export type ShiftStatus = "planned" | "completed" | "cancelled";

export type ExpenseCategory =
  | "food"
  | "transport"
  | "entertainment"
  | "study"
  | "medical"
  | "shopping"
  | "housing"
  | "utilities"
  | "other";

export type ExpenseStatus = "planned" | "actual";
export type IncomeStatus = "planned" | "actual";

type Timestamps = {
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string | null } & Timestamps;
        Insert: {
          id: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string | null;
          category: EventCategory;
          start_at: string;
          end_at: string;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string | null;
          category?: EventCategory;
          start_at: string;
          end_at: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          description?: string | null;
          category?: EventCategory;
          start_at?: string;
          end_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      shifts: {
        Row: {
          id: string;
          user_id: string;
          workplace: string;
          start_at: string;
          end_at: string;
          break_minutes: number;
          hourly_wage_yen: number;
          status: ShiftStatus;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          workplace: string;
          start_at: string;
          end_at: string;
          break_minutes?: number;
          hourly_wage_yen: number;
          status?: ShiftStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          workplace?: string;
          start_at?: string;
          end_at?: string;
          break_minutes?: number;
          hourly_wage_yen?: number;
          status?: ShiftStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      expenses: {
        Row: {
          id: string;
          user_id: string;
          amount_yen: number;
          category: ExpenseCategory;
          memo: string | null;
          spent_on: string;
          status: ExpenseStatus;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          amount_yen: number;
          category?: ExpenseCategory;
          memo?: string | null;
          spent_on: string;
          status?: ExpenseStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount_yen?: number;
          category?: ExpenseCategory;
          memo?: string | null;
          spent_on?: string;
          status?: ExpenseStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      incomes: {
        Row: {
          id: string;
          user_id: string;
          amount_yen: number;
          memo: string | null;
          received_on: string;
          status: IncomeStatus;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          amount_yen: number;
          memo?: string | null;
          received_on: string;
          status?: IncomeStatus;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          amount_yen?: number;
          memo?: string | null;
          received_on?: string;
          status?: IncomeStatus;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      monthly_settings: {
        Row: {
          id: string;
          user_id: string;
          month_start: string;
          opening_balance_yen: number;
        } & Timestamps;
        Insert: {
          id?: string;
          user_id: string;
          month_start: string;
          opening_balance_yen?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          month_start?: string;
          opening_balance_yen?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

// 行型のショートカット
export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type EventRow = Database["public"]["Tables"]["events"]["Row"];
export type ShiftRow = Database["public"]["Tables"]["shifts"]["Row"];
export type ExpenseRow = Database["public"]["Tables"]["expenses"]["Row"];
export type IncomeRow = Database["public"]["Tables"]["incomes"]["Row"];
export type MonthlySettingRow =
  Database["public"]["Tables"]["monthly_settings"]["Row"];
