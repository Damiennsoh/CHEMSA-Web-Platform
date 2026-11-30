export type AcademicLevel = 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
export type MembershipStatus = 'active' | 'inactive' | 'pending';
export type MemberRole = 'member' | 'officer' | 'admin';
export interface Member {
  id: string; full_name: string; student_id: string; academic_level: AcademicLevel;
  year_of_admission: number; status: MembershipStatus; role: MemberRole;
  email: string; created_at: string;
}
export interface Transaction {
  id: string; type: 'income' | 'expenditure'; category: string;
  amount: number; // stored in cents (integer)
  description: string; transaction_date: string; recorded_by: string; created_at: string;
}
export interface Announcement {
  id: string; title: string; content: string; category: string;
  is_public: boolean; created_by: string; created_at: string;
}
