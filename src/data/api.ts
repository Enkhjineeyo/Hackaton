import type { SubmissionValues } from '@shared/forms';
import type { RequestCodeResult, VerifyResult } from '@shared/lookup';
import type { AdminUser, EmailLog, Row, StudentRequest, TableName } from '@/lib/types';

export type Mode = 'supabase' | 'dev';

export interface SubmitInput {
  formId: string;
  values: SubmissionValues;
  files: Record<string, File>;
  lang: 'mn' | 'en';
  idempotencyKey: string;
}

export interface SubmitResult {
  publicId: string;
  /** Honest email outcome for the confirmation email to the student */
  email: 'sent' | 'failed' | 'not_sent_dev_mode' | 'not_requested';
  successMessage?: { mn: string | null; en: string | null };
}

export class SubmitError extends Error {
  constructor(
    public code: 'validation' | 'closed' | 'limit_reached' | 'rate_limited' | 'network' | 'server',
    public fieldErrors: Record<string, string> = {},
    message?: string,
  ) {
    super(message ?? code);
  }
}

/** Tables the kiosk can read. `instructors_public` hides non-approved emails. */
export type PublicTable =
  | 'department_content' | 'instructors_public' | 'courses' | 'classrooms' | 'class_schedules' | 'schedule_exceptions'
  | 'announcements' | 'opportunities' | 'media_files' | 'forms' | 'form_fields' | 'system_settings';

export type PublicRow<T extends PublicTable> = T extends 'instructors_public' ? Row<'instructors'> : T extends TableName ? Row<T> : never;

export interface DataApi {
  mode: Mode;
  // kiosk (anonymous) reads — the backend only returns public rows
  listPublic<T extends PublicTable>(table: T): Promise<PublicRow<T>[]>;
  submit(input: SubmitInput): Promise<SubmitResult>;
  /** "My information": email a one-time code to the student, then exchange it for their own requests */
  requestStudentCode(studentCode: string): Promise<RequestCodeResult>;
  verifyStudentCode(studentCode: string, code: string): Promise<VerifyResult>;
  fileUrl(file: Row<'media_files'>): string | null;

  // admin
  signIn(email: string, password: string): Promise<AdminUser>;
  signOut(): Promise<void>;
  currentAdmin(): Promise<AdminUser | null>;
  list<T extends TableName>(table: T): Promise<Row<T>[]>;
  upsert<T extends TableName>(table: T, row: Partial<Row<T>>): Promise<Row<T>>;
  remove(table: TableName, id: string): Promise<void>;
  saveFormFields(formId: string, fields: Row<'form_fields'>[]): Promise<void>;
  uploadPublicFile(file: File): Promise<{ storage_path: string; url: string | null }>;
  requestAttachmentUrl(path: string): Promise<string | null>;
  /** Retry a failed email, or send a status-update email to the student */
  retryEmail(logId: string): Promise<EmailLog>;
  sendStatusEmail(request: StudentRequest, message: string): Promise<EmailLog>;
}
