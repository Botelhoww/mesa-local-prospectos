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
      buscas: {
        Row: {
          created_at: string
          id: string
          raio_m: number
          termo: string
          total_encontrado: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          raio_m: number
          termo: string
          total_encontrado?: number
        }
        Update: {
          created_at?: string
          id?: string
          raio_m?: number
          termo?: string
          total_encontrado?: number
        }
        Relationships: []
      }
      interacoes: {
        Row: {
          data: string
          descricao: string | null
          id: string
          lead_id: string
          tipo: Database["public"]["Enums"]["interacao_tipo"]
        }
        ComputedFields: never
        Insert: {
          data?: string
          descricao?: string | null
          id?: string
          lead_id: string
          tipo: Database["public"]["Enums"]["interacao_tipo"]
        }
        Update: {
          data?: string
          descricao?: string | null
          id?: string
          lead_id?: string
          tipo?: Database["public"]["Enums"]["interacao_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "interacoes_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          analise_ia: string | null
          argumento_ia: string | null
          bairro: string | null
          categoria: string | null
          created_at: string
          distancia_m: number | null
          endereco: string | null
          id: string
          instagram: string | null
          lat: number | null
          lng: number | null
          mensagem_whatsapp: string | null
          nome: string
          nota: number | null
          observacoes: string | null
          place_id: string
          prioridade_ia: string | null
          proximo_followup: string | null
          resumo_ia: string | null
          score: number
          site: string | null
          status: Database["public"]["Enums"]["lead_status"]
          telefone: string | null
          total_avaliacoes: number | null
          ultimo_contato: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          analise_ia?: string | null
          argumento_ia?: string | null
          bairro?: string | null
          categoria?: string | null
          created_at?: string
          distancia_m?: number | null
          endereco?: string | null
          id?: string
          instagram?: string | null
          lat?: number | null
          lng?: number | null
          mensagem_whatsapp?: string | null
          nome: string
          nota?: number | null
          observacoes?: string | null
          place_id: string
          prioridade_ia?: string | null
          proximo_followup?: string | null
          resumo_ia?: string | null
          score?: number
          site?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          telefone?: string | null
          total_avaliacoes?: number | null
          ultimo_contato?: string | null
          updated_at?: string
        }
        Update: {
          analise_ia?: string | null
          argumento_ia?: string | null
          bairro?: string | null
          categoria?: string | null
          created_at?: string
          distancia_m?: number | null
          endereco?: string | null
          id?: string
          instagram?: string | null
          lat?: number | null
          lng?: number | null
          mensagem_whatsapp?: string | null
          nome?: string
          nota?: number | null
          observacoes?: string | null
          place_id?: string
          prioridade_ia?: string | null
          proximo_followup?: string | null
          resumo_ia?: string | null
          score?: number
          site?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          telefone?: string | null
          total_avaliacoes?: number | null
          ultimo_contato?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_team_member: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "member"
      interacao_tipo: "whatsapp" | "ligacao" | "visita" | "email"
      lead_status:
        | "novo"
        | "contatado"
        | "respondeu"
        | "reuniao"
        | "fechado"
        | "perdido"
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
    Enums: {
      app_role: ["admin", "member"],
      interacao_tipo: ["whatsapp", "ligacao", "visita", "email"],
      lead_status: [
        "novo",
        "contatado",
        "respondeu",
        "reuniao",
        "fechado",
        "perdido",
      ],
    },
  },
} as const
