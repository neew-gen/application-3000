
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "players": {
                  Row: {
                    "created_at": string,"id": string,"nickname": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id": string,"nickname": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"nickname"?: string
                  }
                  Relationships: [
                    
                  ]
                },"round_logs": {
                  Row: {
                    "created_at": string,"events": NonNullable<Json>,"round_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"events": NonNullable<Json>,"round_id": string
                  }
                  Update: {
                    "created_at"?: string,"events"?: NonNullable<Json>,"round_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "round_logs_round_id_fkey"
      columns: ["round_id"]
isOneToOne: true
      referencedRelation: "rounds"
      referencedColumns: ["id"]
    }
                  ]
                },"rounds": {
                  Row: {
                    "burnouts": number | null,"device": string,"finished_at": string | null,"first_offer_second": number | null,"hits_taken": number | null,"id": string,"language": string,"level": number | null,"offer_pickups": number | null,"offer_seconds": number | null,"outcome": string | null,"pauses": number | null,"played_seconds": number | null,"player_id": string,"rivals_burnt": number | null,"skill_uses": Json | null,"started_at": string,"upgrades_offered": (string)[] | null,"upgrades_taken": (string)[] | null,"winner": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "burnouts"?: number | null,"device": string,"finished_at"?: string | null,"first_offer_second"?: number | null,"hits_taken"?: number | null,"id"?: string,"language": string,"level"?: number | null,"offer_pickups"?: number | null,"offer_seconds"?: number | null,"outcome"?: string | null,"pauses"?: number | null,"played_seconds"?: number | null,"player_id": string,"rivals_burnt"?: number | null,"skill_uses"?: Json | null,"started_at"?: string,"upgrades_offered"?: (string)[] | null,"upgrades_taken"?: (string)[] | null,"winner"?: string | null
                  }
                  Update: {
                    "burnouts"?: number | null,"device"?: string,"finished_at"?: string | null,"first_offer_second"?: number | null,"hits_taken"?: number | null,"id"?: string,"language"?: string,"level"?: number | null,"offer_pickups"?: number | null,"offer_seconds"?: number | null,"outcome"?: string | null,"pauses"?: number | null,"played_seconds"?: number | null,"player_id"?: string,"rivals_burnt"?: number | null,"skill_uses"?: Json | null,"started_at"?: string,"upgrades_offered"?: (string)[] | null,"upgrades_taken"?: (string)[] | null,"winner"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rounds_player_id_fkey"
      columns: ["player_id"]
isOneToOne: false
      referencedRelation: "players"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "finish_round":
{ Args: { "events": Json,"result": Json,"round_id": string }; Returns: {
              "place": number,"ranking": string
            }[]
                           },
"get_bot_nicknames":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"get_leaderboard":
{ Args: { "period": string,"ranking": string }; Returns: {
              "is_you": boolean,"nickname": string,"place": number,"score": number
            }[]
                           },
"start_round":
{ Args: { "device": string,"language": string }; Returns: string
                           },
"take_nickname":
{ Args: { "wanted": string }; Returns: {
              "nickname": string,"status": string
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
