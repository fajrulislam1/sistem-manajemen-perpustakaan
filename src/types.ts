export interface User {
  id: number;
  username: string;
  role: string;
}

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  category: string;
  stock: number;
  available: number;
}

export interface Member {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  join_date: string;
}

export interface Loan {
  id: number;
  book_id: number;
  member_id: number;
  loan_date: string;
  due_date: string;
  return_date?: string;
  status: 'borrowed' | 'returned' | 'overdue';
  book_title?: string;
  member_name?: string;
}

export interface DashboardStats {
  totalBooks: number;
  totalMembers: number;
  activeLoans: number;
  overdueLoans: number;
  monthlyLoans: { month: string; count: number }[];
}
