
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "audit_logs": {
                  Row: {
                    "action": string,"created_at": string,"entity": string | null,"entity_id": string | null,"id": string,"metadata": NonNullable<Json>,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"created_at"?: string,"entity"?: string | null,"entity_id"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"user_id"?: string
                  }
                  Update: {
                    "action"?: string,"created_at"?: string,"entity"?: string | null,"entity_id"?: string | null,"id"?: string,"metadata"?: NonNullable<Json>,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"companies": {
                  Row: {
                    "address": string | null,"created_at": string,"email": string | null,"id": string,"industry": string | null,"name": string,"notes": string | null,"phone": string | null,"updated_at": string,"user_id": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"industry"?: string | null,"name": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"user_id"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"email"?: string | null,"id"?: string,"industry"?: string | null,"name"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string,"user_id"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"contacts": {
                  Row: {
                    "company_id": string | null,"created_at": string,"email": string | null,"full_name": string,"id": string,"linkedin_url": string | null,"notes": string | null,"phone": string | null,"position": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_id"?: string | null,"created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"linkedin_url"?: string | null,"notes"?: string | null,"phone"?: string | null,"position"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "company_id"?: string | null,"created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"linkedin_url"?: string | null,"notes"?: string | null,"phone"?: string | null,"position"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contacts_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"cv_versions": {
                  Row: {
                    "category": string | null,"created_at": string,"description": string | null,"file_name": string,"id": string,"is_default": boolean,"language": Database["public"]['Enums']["cv_language"],"mime_type": string,"name": string,"sha256": string,"size_bytes": number,"storage_path": string,"tags": (string)[],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"created_at"?: string,"description"?: string | null,"file_name": string,"id"?: string,"is_default"?: boolean,"language"?: Database["public"]['Enums']["cv_language"],"mime_type": string,"name": string,"sha256": string,"size_bytes": number,"storage_path": string,"tags"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "category"?: string | null,"created_at"?: string,"description"?: string | null,"file_name"?: string,"id"?: string,"is_default"?: boolean,"language"?: Database["public"]['Enums']["cv_language"],"mime_type"?: string,"name"?: string,"sha256"?: string,"size_bytes"?: number,"storage_path"?: string,"tags"?: (string)[],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"interview_documents": {
                  Row: {
                    "created_at": string,"file_name": string,"id": string,"interview_id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_name": string,"id"?: string,"interview_id": string,"mime_type": string,"size_bytes": number,"storage_path": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"file_name"?: string,"id"?: string,"interview_id"?: string,"mime_type"?: string,"size_bytes"?: number,"storage_path"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "interview_documents_interview_id_fkey"
      columns: ["interview_id"]
isOneToOne: false
      referencedRelation: "interviews"
      referencedColumns: ["id"]
    }
                  ]
                },"interview_questions": {
                  Row: {
                    "answer": string | null,"created_at": string,"id": string,"interview_id": string,"position": number,"question": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer"?: string | null,"created_at"?: string,"id"?: string,"interview_id": string,"position"?: number,"question": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "answer"?: string | null,"created_at"?: string,"id"?: string,"interview_id"?: string,"position"?: number,"question"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "interview_questions_interview_id_fkey"
      columns: ["interview_id"]
isOneToOne: false
      referencedRelation: "interviews"
      referencedColumns: ["id"]
    }
                  ]
                },"interviews": {
                  Row: {
                    "created_at": string,"duration_minutes": number | null,"feedback": string | null,"id": string,"improvement_points": string | null,"interview_type": string,"interviewer_name": string | null,"interviewer_position": string | null,"job_id": string,"location": string | null,"meeting_url": string | null,"next_steps": string | null,"preparation_notes": string | null,"scheduled_at": string,"stage": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"duration_minutes"?: number | null,"feedback"?: string | null,"id"?: string,"improvement_points"?: string | null,"interview_type"?: string,"interviewer_name"?: string | null,"interviewer_position"?: string | null,"job_id": string,"location"?: string | null,"meeting_url"?: string | null,"next_steps"?: string | null,"preparation_notes"?: string | null,"scheduled_at": string,"stage"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"duration_minutes"?: number | null,"feedback"?: string | null,"id"?: string,"improvement_points"?: string | null,"interview_type"?: string,"interviewer_name"?: string | null,"interviewer_position"?: string | null,"job_id"?: string,"location"?: string | null,"meeting_url"?: string | null,"next_steps"?: string | null,"preparation_notes"?: string | null,"scheduled_at"?: string,"stage"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "interviews_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"job_contacts": {
                  Row: {
                    "contact_id": string,"created_at": string,"job_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_id": string,"created_at"?: string,"job_id": string,"user_id"?: string
                  }
                  Update: {
                    "contact_id"?: string,"created_at"?: string,"job_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_contacts_contact_id_fkey"
      columns: ["contact_id"]
isOneToOne: false
      referencedRelation: "contacts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_contacts_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"job_cv_snapshots": {
                  Row: {
                    "created_at": string,"cv_version_id": string | null,"file_name": string,"id": string,"job_id": string,"language": Database["public"]['Enums']["cv_language"],"mime_type": string,"sha256": string,"size_bytes": number,"storage_path": string,"user_id": string,"version_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"cv_version_id"?: string | null,"file_name": string,"id"?: string,"job_id": string,"language": Database["public"]['Enums']["cv_language"],"mime_type": string,"sha256": string,"size_bytes": number,"storage_path": string,"user_id"?: string,"version_name": string
                  }
                  Update: {
                    "created_at"?: string,"cv_version_id"?: string | null,"file_name"?: string,"id"?: string,"job_id"?: string,"language"?: Database["public"]['Enums']["cv_language"],"mime_type"?: string,"sha256"?: string,"size_bytes"?: number,"storage_path"?: string,"user_id"?: string,"version_name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_cv_snapshots_cv_version_id_fkey"
      columns: ["cv_version_id"]
isOneToOne: false
      referencedRelation: "cv_versions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_cv_snapshots_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"jobs": {
                  Row: {
                    "applied_at": string | null,"category": string | null,"company_id": string,"created_at": string,"description": string | null,"id": string,"location": string | null,"notes": string | null,"published_at": string | null,"requirements": string | null,"salary_currency": string,"salary_max": number | null,"salary_min": number | null,"salary_period": string,"source": string,"source_detail": string | null,"status": Database["public"]['Enums']["job_status"],"status_changed_at": string,"title": string,"updated_at": string,"url": string | null,"url_normalized": string | null,"user_id": string,"work_arrangement": Database["public"]['Enums']["work_arrangement"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "applied_at"?: string | null,"category"?: string | null,"company_id": string,"created_at"?: string,"description"?: string | null,"id"?: string,"location"?: string | null,"notes"?: string | null,"published_at"?: string | null,"requirements"?: string | null,"salary_currency"?: string,"salary_max"?: number | null,"salary_min"?: number | null,"salary_period"?: string,"source"?: string,"source_detail"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"status_changed_at"?: string,"title": string,"updated_at"?: string,"url"?: string | null,"url_normalized"?: string | null,"user_id"?: string,"work_arrangement"?: Database["public"]['Enums']["work_arrangement"] | null
                  }
                  Update: {
                    "applied_at"?: string | null,"category"?: string | null,"company_id"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"location"?: string | null,"notes"?: string | null,"published_at"?: string | null,"requirements"?: string | null,"salary_currency"?: string,"salary_max"?: number | null,"salary_min"?: number | null,"salary_period"?: string,"source"?: string,"source_detail"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"status_changed_at"?: string,"title"?: string,"updated_at"?: string,"url"?: string | null,"url_normalized"?: string | null,"user_id"?: string,"work_arrangement"?: Database["public"]['Enums']["work_arrangement"] | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "jobs_company_id_fkey"
      columns: ["company_id"]
isOneToOne: false
      referencedRelation: "companies"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string,"email_status": Database["public"]['Enums']["email_status"],"emailed_at": string | null,"id": string,"link": string | null,"read_at": string | null,"reminder_id": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key": string,"email_status"?: Database["public"]['Enums']["email_status"],"emailed_at"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"reminder_id"?: string | null,"title": string,"type": string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string,"email_status"?: Database["public"]['Enums']["email_status"],"emailed_at"?: string | null,"id"?: string,"link"?: string | null,"read_at"?: string | null,"reminder_id"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_reminder_id_fkey"
      columns: ["reminder_id"]
isOneToOne: false
      referencedRelation: "reminders"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reminders": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"due_at": string,"id": string,"interview_id": string | null,"job_id": string | null,"message": string | null,"offset_days": number | null,"status": Database["public"]['Enums']["reminder_status"],"title": string,"type": Database["public"]['Enums']["reminder_type"],"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"due_at": string,"id"?: string,"interview_id"?: string | null,"job_id"?: string | null,"message"?: string | null,"offset_days"?: number | null,"status"?: Database["public"]['Enums']["reminder_status"],"title": string,"type": Database["public"]['Enums']["reminder_type"],"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"due_at"?: string,"id"?: string,"interview_id"?: string | null,"job_id"?: string | null,"message"?: string | null,"offset_days"?: number | null,"status"?: Database["public"]['Enums']["reminder_status"],"title"?: string,"type"?: Database["public"]['Enums']["reminder_type"],"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_interview_id_fkey"
      columns: ["interview_id"]
isOneToOne: false
      referencedRelation: "interviews"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reminders_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"status_history": {
                  Row: {
                    "changed_at": string,"from_status": Database["public"]['Enums']["job_status"] | null,"id": string,"job_id": string,"note": string | null,"to_status": Database["public"]['Enums']["job_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"from_status"?: Database["public"]['Enums']["job_status"] | null,"id"?: string,"job_id": string,"note"?: string | null,"to_status": Database["public"]['Enums']["job_status"],"user_id": string
                  }
                  Update: {
                    "changed_at"?: string,"from_status"?: Database["public"]['Enums']["job_status"] | null,"id"?: string,"job_id"?: string,"note"?: string | null,"to_status"?: Database["public"]['Enums']["job_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "status_history_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"description": string | null,"due_at": string | null,"id": string,"job_id": string | null,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"due_at"?: string | null,"id"?: string,"job_id"?: string | null,"title": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"description"?: string | null,"due_at"?: string | null,"id"?: string,"job_id"?: string | null,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_job_id_fkey"
      columns: ["job_id"]
isOneToOne: false
      referencedRelation: "jobs"
      referencedColumns: ["id"]
    }
                  ]
                },"user_settings": {
                  Row: {
                    "ai_enabled": boolean,"ai_model_tier": string,"created_at": string,"email_notifications": boolean,"followup_auto_create": boolean,"followup_intervals": (number)[],"interview_reminder_hours": number,"locale": string,"notify_custom": boolean,"notify_followups": boolean,"notify_interviews": boolean,"notify_overdue_tasks": boolean,"timezone": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_enabled"?: boolean,"ai_model_tier"?: string,"created_at"?: string,"email_notifications"?: boolean,"followup_auto_create"?: boolean,"followup_intervals"?: (number)[],"interview_reminder_hours"?: number,"locale"?: string,"notify_custom"?: boolean,"notify_followups"?: boolean,"notify_interviews"?: boolean,"notify_overdue_tasks"?: boolean,"timezone"?: string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "ai_enabled"?: boolean,"ai_model_tier"?: string,"created_at"?: string,"email_notifications"?: boolean,"followup_auto_create"?: boolean,"followup_intervals"?: (number)[],"interview_reminder_hours"?: number,"locale"?: string,"notify_custom"?: boolean,"notify_followups"?: boolean,"notify_interviews"?: boolean,"notify_overdue_tasks"?: boolean,"timezone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "change_job_status":
{ Args: { "p_job_id": string,"p_note"?: string,"p_status": Database["public"]['Enums']["job_status"] }; Returns: {
              "applied_at": string | null,
"category": string | null,
"company_id": string,
"created_at": string,
"description": string | null,
"id": string,
"location": string | null,
"notes": string | null,
"published_at": string | null,
"requirements": string | null,
"salary_currency": string,
"salary_max": number | null,
"salary_min": number | null,
"salary_period": string,
"source": string,
"source_detail": string | null,
"status": Database["public"]['Enums']["job_status"],
"status_changed_at": string,
"title": string,
"updated_at": string,
"url": string | null,
"url_normalized": string | null,
"user_id": string,
"work_arrangement": Database["public"]['Enums']["work_arrangement"] | null
            }
                          SetofOptions: {
        from: "*"
        to: "jobs"
        isOneToOne: true
        isSetofReturn: false
      } },
"owns_company":
{ Args: { "p_id": string }; Returns: boolean
                           },
"owns_contact":
{ Args: { "p_id": string }; Returns: boolean
                           },
"owns_cv":
{ Args: { "p_id": string }; Returns: boolean
                           },
"owns_interview":
{ Args: { "p_id": string }; Returns: boolean
                           },
"owns_job":
{ Args: { "p_id": string }; Returns: boolean
                           }
          }
          Enums: {
            "cv_language": "he"|"en","email_status": "pending"|"sent"|"skipped"|"failed","job_status": "saved"|"applied"|"waiting_response"|"application_received"|"initial_contact"|"phone_interview"|"technical_interview"|"additional_interview"|"home_assignment"|"final_interview"|"waiting_decision"|"offer"|"rejected"|"withdrawn"|"closed","reminder_status": "pending"|"done"|"dismissed"|"cancelled","reminder_type": "follow_up"|"interview"|"task"|"custom","work_arrangement": "onsite"|"hybrid"|"remote"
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
            "cv_language": ["he", "en"],"email_status": ["pending", "sent", "skipped", "failed"],"job_status": ["saved", "applied", "waiting_response", "application_received", "initial_contact", "phone_interview", "technical_interview", "additional_interview", "home_assignment", "final_interview", "waiting_decision", "offer", "rejected", "withdrawn", "closed"],"reminder_status": ["pending", "done", "dismissed", "cancelled"],"reminder_type": ["follow_up", "interview", "task", "custom"],"work_arrangement": ["onsite", "hybrid", "remote"]
          }
        }
} as const
