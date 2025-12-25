export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      account_activities: {
        Row: {
          account_id: string
          action_items: Json | null
          activity_type: string
          attendees: string[] | null
          completed_at: string | null
          content: string
          created_at: string
          duration_minutes: number | null
          id: string
          scheduled_at: string | null
          title: string | null
          transcript_url: string | null
        }
        Insert: {
          account_id: string
          action_items?: Json | null
          activity_type?: string
          attendees?: string[] | null
          completed_at?: string | null
          content: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          scheduled_at?: string | null
          title?: string | null
          transcript_url?: string | null
        }
        Update: {
          account_id?: string
          action_items?: Json | null
          activity_type?: string
          attendees?: string[] | null
          completed_at?: string | null
          content?: string
          created_at?: string
          duration_minutes?: number | null
          id?: string
          scheduled_at?: string | null
          title?: string | null
          transcript_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_activities_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_research: {
        Row: {
          account_id: string
          content: string
          created_at: string
          id: string
          research_type: string
          status: string
          updated_at: string
        }
        Insert: {
          account_id: string
          content: string
          created_at?: string
          id?: string
          research_type?: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          content?: string
          created_at?: string
          id?: string
          research_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          annual_revenue: number | null
          clay_data: Json | null
          clay_last_sync: string | null
          close_date: string | null
          created_at: string
          deal_size: number | null
          employee_count: number | null
          entry_points: string[] | null
          health: number | null
          hypothesis: string | null
          id: string
          industry: string | null
          meddicc_scores: Json | null
          name: string
          next_steps: string[] | null
          pricing_model: string | null
          priority: string | null
          risk_factors: string[] | null
          stage: string | null
          updated_at: string
          value_drivers: string[] | null
          website: string | null
        }
        Insert: {
          annual_revenue?: number | null
          clay_data?: Json | null
          clay_last_sync?: string | null
          close_date?: string | null
          created_at?: string
          deal_size?: number | null
          employee_count?: number | null
          entry_points?: string[] | null
          health?: number | null
          hypothesis?: string | null
          id?: string
          industry?: string | null
          meddicc_scores?: Json | null
          name: string
          next_steps?: string[] | null
          pricing_model?: string | null
          priority?: string | null
          risk_factors?: string[] | null
          stage?: string | null
          updated_at?: string
          value_drivers?: string[] | null
          website?: string | null
        }
        Update: {
          annual_revenue?: number | null
          clay_data?: Json | null
          clay_last_sync?: string | null
          close_date?: string | null
          created_at?: string
          deal_size?: number | null
          employee_count?: number | null
          entry_points?: string[] | null
          health?: number | null
          hypothesis?: string | null
          id?: string
          industry?: string | null
          meddicc_scores?: Json | null
          name?: string
          next_steps?: string[] | null
          pricing_model?: string | null
          priority?: string | null
          risk_factors?: string[] | null
          stage?: string | null
          updated_at?: string
          value_drivers?: string[] | null
          website?: string | null
        }
        Relationships: []
      }
      contacts: {
        Row: {
          account_id: string
          created_at: string
          department: string | null
          email: string | null
          engagement_notes: string | null
          first_name: string | null
          id: string
          last_contact_date: string | null
          last_name: string | null
          linkedin_url: string | null
          org_chart_position: Json | null
          persona_type: string | null
          phone: string | null
          relationship_strength: number | null
          reports_to: string | null
          seniority_level: string | null
          source: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          account_id: string
          created_at?: string
          department?: string | null
          email?: string | null
          engagement_notes?: string | null
          first_name?: string | null
          id?: string
          last_contact_date?: string | null
          last_name?: string | null
          linkedin_url?: string | null
          org_chart_position?: Json | null
          persona_type?: string | null
          phone?: string | null
          relationship_strength?: number | null
          reports_to?: string | null
          seniority_level?: string | null
          source?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          department?: string | null
          email?: string | null
          engagement_notes?: string | null
          first_name?: string | null
          id?: string
          last_contact_date?: string | null
          last_name?: string | null
          linkedin_url?: string | null
          org_chart_position?: Json | null
          persona_type?: string | null
          phone?: string | null
          relationship_strength?: number | null
          reports_to?: string | null
          seniority_level?: string | null
          source?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_reports_to_fkey"
            columns: ["reports_to"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      firecrawl_monitors: {
        Row: {
          account_id: string
          crawl_frequency: string | null
          created_at: string
          id: string
          is_active: boolean | null
          keyword_filters: string[] | null
          last_crawl_at: string | null
          last_crawl_error: string | null
          last_crawl_status: string | null
          monitor_type: string
          target_url: string
          updated_at: string
        }
        Insert: {
          account_id: string
          crawl_frequency?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          keyword_filters?: string[] | null
          last_crawl_at?: string | null
          last_crawl_error?: string | null
          last_crawl_status?: string | null
          monitor_type: string
          target_url: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          crawl_frequency?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          keyword_filters?: string[] | null
          last_crawl_at?: string | null
          last_crawl_error?: string | null
          last_crawl_status?: string | null
          monitor_type?: string
          target_url?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "firecrawl_monitors_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      forecast_updates: {
        Row: {
          account_id: string
          created_at: string
          engagement_stage_snapshot: string | null
          health_score_snapshot: number | null
          id: string
          major_activities_remaining: string | null
          meddicc_snapshot: Json | null
          next_steps: string
          occurred_last_week: string
          pipeline_value_snapshot: number | null
          update_date: string
          updated_at: string
          week_end: string
          week_start: string
        }
        Insert: {
          account_id: string
          created_at?: string
          engagement_stage_snapshot?: string | null
          health_score_snapshot?: number | null
          id?: string
          major_activities_remaining?: string | null
          meddicc_snapshot?: Json | null
          next_steps: string
          occurred_last_week: string
          pipeline_value_snapshot?: number | null
          update_date?: string
          updated_at?: string
          week_end: string
          week_start: string
        }
        Update: {
          account_id?: string
          created_at?: string
          engagement_stage_snapshot?: string | null
          health_score_snapshot?: number | null
          id?: string
          major_activities_remaining?: string | null
          meddicc_snapshot?: Json | null
          next_steps?: string
          occurred_last_week?: string
          pipeline_value_snapshot?: number | null
          update_date?: string
          updated_at?: string
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "forecast_updates_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      research: {
        Row: {
          account_id: string
          action_taken: boolean | null
          content: string
          created_at: string
          id: string
          is_actionable: boolean | null
          relevance_score: number | null
          research_type: string
          source_date: string | null
          source_name: string | null
          source_url: string | null
          summary: string | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          account_id: string
          action_taken?: boolean | null
          content: string
          created_at?: string
          id?: string
          is_actionable?: boolean | null
          relevance_score?: number | null
          research_type: string
          source_date?: string | null
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          action_taken?: boolean | null
          content?: string
          created_at?: string
          id?: string
          is_actionable?: boolean | null
          relevance_score?: number | null
          research_type?: string
          source_date?: string | null
          source_name?: string | null
          source_url?: string | null
          summary?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "research_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
