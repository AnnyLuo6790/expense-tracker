
export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  user_id?: string;
  amount: number;
  category: string;
  merchant?: string;
  transaction_date: string;
  type: TransactionType;
  note?: string;
  source: 'manual' | 'csv' | 'ocr';
  created_at?: string;
}

export const CATEGORIES = [
  { id: 'Food', label: '餐饮', icon: 'Utensils', color: 'bg-orange-500' },
  { id: 'Shopping', label: '购物', icon: 'ShoppingBag', color: 'bg-pink-500' },
  { id: 'Transport', label: '出行', icon: 'Car', color: 'bg-blue-500' },
  { id: 'Housing', label: '居住', icon: 'Home', color: 'bg-indigo-500' },
  { id: 'Entertainment', label: '娱乐', icon: 'Gamepad2', color: 'bg-purple-500' },
  { id: 'Health', label: '医疗', icon: 'Activity', color: 'bg-red-500' },
  { id: 'Work', label: '工作', icon: 'Briefcase', color: 'bg-cyan-500' },
  { id: 'Other', label: '其他', icon: 'MoreHorizontal', color: 'bg-gray-500' },
];
