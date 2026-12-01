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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          announcement_id: number
          event_id: number | null
          message: string
          posted_at: string
          posted_by: number
          title: string
        }
        Insert: {
          announcement_id?: number
          event_id?: number | null
          message: string
          posted_at?: string
          posted_by: number
          title: string
        }
        Update: {
          announcement_id?: number
          event_id?: number | null
          message?: string
          posted_at?: string
          posted_by?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "announcements_posted_by_fkey"
            columns: ["posted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      club_members: {
        Row: {
          club_id: number
          joined_on: string
          position: string
          user_id: number
        }
        Insert: {
          club_id: number
          joined_on?: string
          position?: string
          user_id: number
        }
        Update: {
          club_id?: number
          joined_on?: string
          position?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_members_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["club_id"]
          },
          {
            foreignKeyName: "club_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      clubs: {
        Row: {
          advisor_name: string | null
          club_id: number
          club_name: string
          description: string | null
          founded_on: string | null
        }
        Insert: {
          advisor_name?: string | null
          club_id?: number
          club_name: string
          description?: string | null
          founded_on?: string | null
        }
        Update: {
          advisor_name?: string | null
          club_id?: number
          club_name?: string
          description?: string | null
          founded_on?: string | null
        }
        Relationships: []
      }
      departments: {
        Row: {
          dept_code: string
          dept_id: number
          dept_name: string
        }
        Insert: {
          dept_code: string
          dept_id?: number
          dept_name: string
        }
        Update: {
          dept_code?: string
          dept_id?: number
          dept_name?: string
        }
        Relationships: []
      }
      event_categories: {
        Row: {
          category_id: number
          category_name: string
        }
        Insert: {
          category_id?: number
          category_name: string
        }
        Update: {
          category_id?: number
          category_name?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          category_id: number
          club_id: number | null
          created_at: string
          description: string | null
          end_time: string
          event_id: number
          max_participants: number
          organizer_id: number
          registration_deadline: string
          rejection_reason: string | null
          start_time: string
          status: string
          title: string
          venue_id: number
        }
        Insert: {
          category_id: number
          club_id?: number | null
          created_at?: string
          description?: string | null
          end_time: string
          event_id?: number
          max_participants: number
          organizer_id: number
          registration_deadline: string
          rejection_reason?: string | null
          start_time: string
          status?: string
          title: string
          venue_id: number
        }
        Update: {
          category_id?: number
          club_id?: number | null
          created_at?: string
          description?: string | null
          end_time?: string
          event_id?: number
          max_participants?: number
          organizer_id?: number
          registration_deadline?: string
          rejection_reason?: string | null
          start_time?: string
          status?: string
          title?: string
          venue_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "event_categories"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "events_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "v_events_per_category"
            referencedColumns: ["category_id"]
          },
          {
            foreignKeyName: "events_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["club_id"]
          },
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "events_venue_id_fkey"
            columns: ["venue_id"]
            isOneToOne: false
            referencedRelation: "venues"
            referencedColumns: ["venue_id"]
          },
        ]
      }
      feedback: {
        Row: {
          comment: string | null
          event_id: number
          feedback_id: number
          rating: number
          submitted_at: string
          user_id: number
        }
        Insert: {
          comment?: string | null
          event_id: number
          feedback_id?: number
          rating: number
          submitted_at?: string
          user_id: number
        }
        Update: {
          comment?: string | null
          event_id?: number
          feedback_id?: number
          rating?: number
          submitted_at?: string
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "feedback_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "feedback_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      registrations: {
        Row: {
          attendance_status: string
          event_id: number
          registered_at: string
          registration_id: number
          user_id: number
        }
        Insert: {
          attendance_status?: string
          event_id: number
          registered_at?: string
          registration_id?: number
          user_id: number
        }
        Update: {
          attendance_status?: string
          event_id?: number
          registered_at?: string
          registration_id?: number
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "registrations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["event_id"]
          },
          {
            foreignKeyName: "registrations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      roles: {
        Row: {
          role_id: number
          role_name: string
        }
        Insert: {
          role_id?: number
          role_name: string
        }
        Update: {
          role_id?: number
          role_name?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          auth_id: string
          created_at: string
          dept_id: number | null
          email: string
          full_name: string
          phone: string | null
          role_id: number
          student_id: string | null
          user_id: number
        }
        Insert: {
          auth_id: string
          created_at?: string
          dept_id?: number | null
          email: string
          full_name: string
          phone?: string | null
          role_id: number
          student_id?: string | null
          user_id?: number
        }
        Update: {
          auth_id?: string
          created_at?: string
          dept_id?: number | null
          email?: string
          full_name?: string
          phone?: string | null
          role_id?: number
          student_id?: string | null
          user_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "users_dept_id_fkey"
            columns: ["dept_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["dept_id"]
          },
          {
            foreignKeyName: "users_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["role_id"]
          },
        ]
      }
      venues: {
        Row: {
          building: string
          capacity: number
          room_no: string
          venue_id: number
          venue_name: string
        }
        Insert: {
          building: string
          capacity: number
          room_no: string
          venue_id?: number
          venue_name: string
        }
        Update: {
          building?: string
          capacity?: number
          room_no?: string
          venue_id?: number
          venue_name?: string
        }
        Relationships: []
      }
    }
    Views: {
      v_events_per_category: {
        Row: {
          category_id: number | null
          category_name: string | null
          event_count: number | null
        }
        Insert: {
          category_id?: number | null
          category_name?: string | null
          event_count?: never
        }
        Update: {
          category_id?: number | null
          category_name?: string | null
          event_count?: never
        }
        Relationships: []
      }
      v_registrations_per_month: {
        Row: {
          month: string | null
          month_label: string | null
          registrations: number | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_create_user: {
        Args: {
          p_dept_id?: number
          p_email: string
          p_full_name: string
          p_password: string
          p_phone?: string
          p_role: string
          p_student_id?: string
        }
        Returns: number
      }
      admin_delete_user: { Args: { p_user_id: number }; Returns: undefined }
      compare_event_registrations: {
        Args: { p_category_id: number; p_mode?: string }
        Returns: {
          category_name: string
          compared_with: string
          event_id: number
          registration_count: number
          title: string
        }[]
      }
      get_admin_kpis: {
        Args: never
        Returns: {
          active_clubs: number
          avg_rating: number
          pending_approvals: number
          total_events: number
          total_organizers: number
          total_registrations: number
          total_students: number
          total_users: number
          upcoming_events: number
        }[]
      }
      get_attendees_without_feedback: {
        Args: { p_event_id: number }
        Returns: {
          dept_code: string
          email: string
          full_name: string
          student_id: string
          user_id: number
        }[]
      }
      get_available_events: {
        Args: {
          p_category_id?: number
          p_club_id?: number
          p_from?: string
          p_only_available?: boolean
          p_search?: string
          p_to?: string
          p_venue_id?: number
        }
        Returns: {
          building: string
          category_id: number
          category_name: string
          club_id: number
          club_name: string
          description: string
          end_time: string
          event_id: number
          max_participants: number
          registered_count: number
          registration_deadline: string
          room_no: string
          seats_remaining: number
          start_time: string
          title: string
          venue_id: number
          venue_name: string
        }[]
      }
      get_department_participation: {
        Args: never
        Returns: {
          attended: number
          dept_code: string
          dept_name: string
          participation_rank: number
          registrations: number
          share_percent: number
          students: number
        }[]
      }
      get_events_above_average_rating: {
        Args: never
        Returns: {
          avg_rating: number
          event_id: number
          feedback_count: number
          is_mine: boolean
          organizer_name: string
          overall_average: number
          title: string
        }[]
      }
      get_feedback_above_average: {
        Args: { p_event_id?: number }
        Returns: {
          comment: string
          event_title: string
          feedback_id: number
          rating: number
          student_name: string
          submitted_at: string
        }[]
      }
      get_free_venues: {
        Args: {
          p_end: string
          p_exclude_event_id?: number
          p_min_capacity?: number
          p_start: string
        }
        Returns: {
          building: string
          capacity: number
          room_no: string
          venue_id: number
          venue_name: string
        }[]
      }
      get_inactive_clubs: {
        Args: { p_from?: string; p_to?: string }
        Returns: {
          advisor_name: string
          club_id: number
          club_name: string
          member_count: number
          semester_from: string
          semester_to: string
        }[]
      }
      get_loyal_club_members: {
        Args: { p_club_id: number }
        Returns: {
          club_event_total: number
          dept_code: string
          events_attended: number
          full_name: string
          student_id: string
          user_id: number
        }[]
      }
      get_my_event_stats: {
        Args: never
        Returns: {
          attended: number
          avg_rating: number
          event_id: number
          feedback_count: number
          max_participants: number
          registered: number
          registration_deadline: string
          start_time: string
          status: string
          title: string
        }[]
      }
      get_my_pending_feedback: {
        Args: never
        Returns: {
          category_name: string
          event_id: number
          start_time: string
          title: string
          venue_name: string
        }[]
      }
      get_pending_events_with_conflicts: {
        Args: never
        Returns: {
          category_name: string
          club_name: string
          conflicting_title: string
          created_at: string
          end_time: string
          event_id: number
          has_conflict: boolean
          max_participants: number
          organizer_name: string
          start_time: string
          title: string
          venue_name: string
        }[]
      }
      get_popular_events: {
        Args: never
        Returns: {
          category_name: string
          event_id: number
          registration_count: number
          status: string
          title: string
          university_average: number
        }[]
      }
      get_query_source: { Args: { p_function: string }; Returns: string }
      get_recommended_events: {
        Args: { p_limit?: number }
        Returns: {
          category_name: string
          club_name: string
          end_time: string
          event_id: number
          max_participants: number
          registration_deadline: string
          start_time: string
          title: string
          venue_name: string
        }[]
      }
      get_top_organizers: {
        Args: never
        Returns: {
          avg_attendance_rate: number
          events_run: number
          full_name: string
          organizer_id: number
          university_avg_rate: number
        }[]
      }
      get_top_rated_per_category: {
        Args: never
        Returns: {
          avg_rating: number
          category_name: string
          event_id: number
          feedback_count: number
          title: string
        }[]
      }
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
