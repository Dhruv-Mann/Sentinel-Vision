/**
 * Database types, kept in step with supabase/schema.sql by hand.
 * They can also be generated:
 *   npx supabase gen types typescript --project-id <project-ref>
 *
 * These are `type`s rather than `interface`s because supabase-js needs them to
 * be assignable to Record<string, unknown>.
 */
type ResumeRow = {
  id: string;
  user_id: string;
  file_url: string;
  title: string;
  slug: string | null;
  notify_on_view: boolean;
  expires_at: string | null;
  created_at: string;
};

type AnalyticsEventRow = {
  id: string;
  resume_id: string;
  event_type: "view" | "scroll" | "exit";
  city: string | null;
  country: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  duration_seconds: number | null;
  timestamp: string;
};

export type Database = {
  public: {
    Tables: {
      resumes: {
        Row: ResumeRow;
        Insert: Pick<ResumeRow, "user_id" | "file_url"> & Partial<ResumeRow>;
        Update: Partial<ResumeRow>;
        Relationships: [];
      };
      analytics_events: {
        Row: AnalyticsEventRow;
        Insert: Pick<AnalyticsEventRow, "resume_id" | "event_type"> &
          Partial<AnalyticsEventRow>;
        Update: Partial<AnalyticsEventRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
