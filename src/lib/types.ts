import type { FormField, FormKind, SubmissionValues } from '@shared/forms';
export type { FormField, FormKind, SubmissionValues };

export type Role = 'super_admin' | 'admin';

interface Base {
  id: string;
  created_at: string;
  updated_at: string;
}

export interface AdminUser extends Base {
  email: string;
  full_name: string;
  role: Role;
  active: boolean;
}

export type DeptSection = 'about' | 'history' | 'vision' | 'programs' | 'structure' | 'student_life' | 'achievements' | 'contact' | 'location';

export interface DepartmentContent extends Base {
  section: DeptSection;
  title_mn: string;
  title_en: string | null;
  body_mn: string;
  body_en: string | null;
  image_url: string | null;
  sort_order: number;
  published: boolean;
}

export type StaffType = 'head' | 'academic' | 'administrative';

export interface Instructor extends Base {
  full_name_mn: string;
  full_name_en: string | null;
  title_mn: string;
  title_en: string | null;
  staff_type: StaffType;
  specialization_mn: string | null;
  specialization_en: string | null;
  bio_mn: string | null;
  bio_en: string | null;
  research_mn: string | null;
  research_en: string | null;
  office: string | null;
  office_hours: string | null;
  email: string | null; // only exposed publicly when email_public = true
  email_public: boolean;
  photo_url: string | null;
  active: boolean;
}

export interface Course extends Base {
  code: string;
  name_mn: string;
  name_en: string | null;
  description_mn: string | null;
  description_en: string | null;
  level: string | null;
  semester: string | null;
  instructor_id: string | null;
  materials_url: string | null;
}

export interface Classroom extends Base {
  code: string; // "301"
  name_mn: string | null;
  name_en: string | null;
  floor: number | null;
  capacity: number | null;
  unavailable: boolean;
  unavailable_reason: string | null;
}

export interface ClassSchedule extends Base {
  course_id: string;
  instructor_id: string | null;
  classroom_id: string;
  day_of_week: number; // ISO 1 = Monday ... 7 = Sunday
  start_time: string; // "HH:MM"
  end_time: string;
  valid_from: string; // YYYY-MM-DD
  valid_to: string;
}

export type ExceptionKind = 'cancelled' | 'room_unavailable' | 'holiday' | 'one_time_class';

export interface ScheduleException extends Base {
  date: string; // YYYY-MM-DD
  kind: ExceptionKind;
  classroom_id: string | null;
  schedule_id: string | null;
  course_id: string | null;
  instructor_id: string | null;
  start_time: string | null;
  end_time: string | null;
  note_mn: string | null;
  note_en: string | null;
}

export type AnnouncementCategory = 'department' | 'academic' | 'opportunity' | 'scholarship' | 'internship' | 'competition' | 'event' | 'deadline' | 'admin';
export type PublishStatus = 'draft' | 'published' | 'archived';

export interface Announcement extends Base {
  category: AnnouncementCategory;
  title_mn: string;
  title_en: string | null;
  summary_mn: string | null;
  summary_en: string | null;
  body_mn: string;
  body_en: string | null;
  cover_url: string | null;
  attachment_file_id: string | null;
  registration_url: string | null;
  publish_at: string;
  expires_at: string | null;
  status: PublishStatus;
  important: boolean;
}

export type OpportunityType = 'scholarship' | 'internship' | 'exchange' | 'job' | 'competition' | 'hackathon' | 'conference' | 'seminar' | 'workshop' | 'event';

export interface Opportunity extends Base {
  type: OpportunityType;
  scope: 'domestic' | 'international';
  title_mn: string;
  title_en: string | null;
  organization: string | null;
  description_mn: string;
  description_en: string | null;
  eligibility_mn: string | null;
  eligibility_en: string | null;
  funding_mn: string | null;
  funding_en: string | null;
  required_docs_mn: string | null;
  required_docs_en: string | null;
  deadline: string | null; // ISO timestamp
  start_date: string | null;
  end_date: string | null;
  location: string | null;
  guideline_file_id: string | null;
  application_url: string | null;
  form_id: string | null;
  contact: string | null;
  status: PublishStatus;
}

export interface MediaFile extends Base {
  title_mn: string;
  title_en: string | null;
  description: string | null;
  category: 'guideline_internship' | 'guideline_competition' | 'guideline_event' | 'poster' | 'gallery' | 'report' | 'other';
  storage_path: string | null;
  url: string | null;
  mime_type: string | null;
  public_approved: boolean;
  status: 'active' | 'archived';
}

export type FormStatus = 'draft' | 'active' | 'closed';

export interface Form extends Base {
  slug: string;
  kind: FormKind;
  title_mn: string;
  title_en: string | null;
  description_mn: string | null;
  description_en: string | null;
  status: FormStatus;
  opens_at: string | null;
  closes_at: string | null;
  max_submissions: number | null;
  success_message_mn: string | null;
  success_message_en: string | null;
  send_confirmation: boolean;
  notify_emails: string[];
  attachment_file_id: string | null;
  icon: string | null;
  show_on_home: boolean;
}

export type RequestStatus = 'new' | 'under_review' | 'approved' | 'rejected' | 'completed' | 'cancelled';
export const REQUEST_STATUSES: RequestStatus[] = ['new', 'under_review', 'approved', 'rejected', 'completed', 'cancelled'];

/** Every kiosk submission (built-in request or custom form) is a student_request row. */
export interface StudentRequest extends Base {
  public_id: string;
  form_id: string;
  kind: FormKind;
  student_name: string | null;
  student_code: string | null;
  email: string | null;
  data: SubmissionValues;
  status: RequestStatus;
  assigned_to: string | null;
  lang: 'mn' | 'en';
  idempotency_key: string;
}

export interface RequestStatusHistory extends Base {
  request_id: string;
  from_status: RequestStatus | null;
  to_status: RequestStatus;
  changed_by: string | null;
  note: string | null;
}

export interface RequestNote extends Base {
  request_id: string;
  author_id: string | null;
  body: string;
}

export type EmailStatus = 'queued' | 'sent' | 'failed' | 'not_sent_dev_mode';

export interface EmailLog extends Base {
  request_id: string | null;
  to_email: string;
  template: string;
  subject: string;
  html: string;
  status: EmailStatus;
  provider_id: string | null;
  error: string | null;
  attempts: number;
}

export interface AuditLog extends Base {
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  details: Record<string, unknown> | null;
}

export interface SystemSettings extends Base {
  idle_warning_seconds: number;
  idle_reset_seconds: number;
  starting_soon_minutes: number;
  schedule_updated_at: string | null;
  kiosk_notice_mn: string | null;
  kiosk_notice_en: string | null;
}

export interface Tables {
  admin_users: AdminUser;
  department_content: DepartmentContent;
  instructors: Instructor;
  courses: Course;
  classrooms: Classroom;
  class_schedules: ClassSchedule;
  schedule_exceptions: ScheduleException;
  announcements: Announcement;
  opportunities: Opportunity;
  media_files: MediaFile;
  forms: Form;
  form_fields: FormField & Base;
  student_requests: StudentRequest;
  request_status_history: RequestStatusHistory;
  request_notes: RequestNote;
  email_logs: EmailLog;
  audit_logs: AuditLog;
  system_settings: SystemSettings;
}

export type TableName = keyof Tables;
export type Row<T extends TableName> = Tables[T];
