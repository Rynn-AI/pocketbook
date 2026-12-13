// SEMENTARA: ditulis tangan mengikuti supabase/migrations/*_money_schema.sql.
// Setelah proyek Supabase terhubung, timpa file ini dengan:
//   npx supabase gen types typescript --linked > src/lib/supabase/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '13.0.5';
  };
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          name: string;
          sort_order: number;
          system_key: string | null;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          name: string;
          sort_order?: number;
          system_key?: string | null;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          name?: string;
          sort_order?: number;
          system_key?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      transactions: {
        Row: {
          amount: number;
          category_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          note: string | null;
          occurred_on: string;
          parent_transfer_id: string | null;
          to_wallet_id: string | null;
          user_id: string;
          wallet_id: string;
        };
        Insert: {
          amount: number;
          category_id?: string | null;
          created_at?: string;
          id?: string;
          kind: string;
          note?: string | null;
          occurred_on: string;
          parent_transfer_id?: string | null;
          to_wallet_id?: string | null;
          user_id?: string;
          wallet_id: string;
        };
        Update: {
          amount?: number;
          category_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          note?: string | null;
          occurred_on?: string;
          parent_transfer_id?: string | null;
          to_wallet_id?: string | null;
          user_id?: string;
          wallet_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'transactions_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_parent_transfer_id_fkey';
            columns: ['parent_transfer_id'];
            isOneToOne: false;
            referencedRelation: 'transactions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_to_wallet_id_fkey';
            columns: ['to_wallet_id'];
            isOneToOne: false;
            referencedRelation: 'wallets';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'transactions_wallet_id_fkey';
            columns: ['wallet_id'];
            isOneToOne: false;
            referencedRelation: 'wallets';
            referencedColumns: ['id'];
          },
        ];
      };
      wallet_groups: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          sort_order: number;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          sort_order?: number;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          sort_order?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      wallets: {
        Row: {
          archived: boolean;
          color: string | null;
          created_at: string;
          group_id: string;
          icon: string | null;
          id: string;
          initial_balance: number;
          name: string;
          user_id: string;
        };
        Insert: {
          archived?: boolean;
          color?: string | null;
          created_at?: string;
          group_id: string;
          icon?: string | null;
          id?: string;
          initial_balance?: number;
          name: string;
          user_id?: string;
        };
        Update: {
          archived?: boolean;
          color?: string | null;
          created_at?: string;
          group_id?: string;
          icon?: string | null;
          id?: string;
          initial_balance?: number;
          name?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'wallets_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'wallet_groups';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
