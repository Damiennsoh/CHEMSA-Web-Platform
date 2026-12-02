export type AcademicLevel = 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
export type MembershipStatus = 'active' | 'inactive' | 'pending';
export type MemberRole = 'member' | 'officer' | 'admin';
export type DocumentVisibility = 'public' | 'members' | 'executives';

export interface Member {
  id: string; full_name: string; student_id: string; academic_level: AcademicLevel | null;
  year_of_admission: number | null; graduation_year: number | null; status: MembershipStatus;
  role: MemberRole; committee_role: string | null; email: string; phone: string | null;
  avatar_url: string | null; created_at: string;
}

export interface Transaction {
  id: string; type: 'income' | 'expenditure'; category: string;
  amount: number; // stored in cents (integer)
  description: string; transaction_date: string; recorded_by: string;
  payer_id: string | null; dues_period_id: string | null; created_at: string;
}

export interface DuesPeriod {
  id: string; name: string; period_type: 'semester' | 'year';
  amount: number; due_date: string | null; active: boolean; created_at: string;
}

export interface Announcement {
  id: string; title: string; content: string; category: string;
  is_public: boolean; created_by: string; created_at: string;
}

export interface Executive {
  id: string; member_id: string; office: string;
  term_start: string; term_end: string | null; is_current: boolean; created_at: string;
}

export interface EventItem {
  id: string; title: string; description: string | null;
  event_date: string; event_time: string | null; location: string | null;
  is_public: boolean; requires_registration: boolean;
  created_by: string | null; created_at: string;
}

export interface EventRegistration {
  id: string; event_id: string; member_id: string; created_at: string;
}

export interface AttendanceRecord {
  id: string; event_id: string; member_id: string;
  attended: boolean; recorded_by: string | null; created_at: string;
}

export interface DocumentItem {
  id: string; title: string; file_path: string;
  visibility: DocumentVisibility; uploaded_by: string | null; created_at: string;
}
