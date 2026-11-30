export type AcademicLevel = 'Freshman' | 'Sophomore' | 'Junior' | 'Senior';
export type MembershipStatus = 'active' | 'inactive' | 'pending';
export interface Member {
  id: string; full_name: string; student_id: string; academic_level: AcademicLevel;
  year_of_admission: number; status: MembershipStatus; email: string; created_at: string;
}
export interface Transaction {
  id: string; type: 'income' | 'expenditure'; category: string; amount: number;
  description: string; date: string; recorded_by: string; created_at: string;
}
