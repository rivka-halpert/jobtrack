import "server-only";
import { createClient } from "@/lib/supabase/server";

const INTERVIEW_FIELDS =
  "id, job_id, interview_type, stage, scheduled_at, duration_minutes, interviewer_name, interviewer_position, location, meeting_url, preparation_notes, feedback, improvement_points, next_steps, created_at, updated_at";

export async function listInterviewsForJob(jobId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("interviews")
    .select(
      `${INTERVIEW_FIELDS}, questions:interview_questions(id, question, answer, position), documents:interview_documents(id, file_name, mime_type, size_bytes, created_at)`,
    )
    .eq("job_id", jobId)
    .order("scheduled_at", { ascending: true })
    .order("position", { referencedTable: "interview_questions", ascending: true });
  if (error) throw error;
  return data;
}

export type InterviewWithDetails = Awaited<ReturnType<typeof listInterviewsForJob>>[number];

export async function listAllInterviews() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("interviews")
    .select(`${INTERVIEW_FIELDS}, job:jobs(id, title, status, company:companies(name))`)
    .order("scheduled_at", { ascending: true })
    .limit(500);
  if (error) throw error;
  return data;
}

export type InterviewListRow = Awaited<ReturnType<typeof listAllInterviews>>[number];
