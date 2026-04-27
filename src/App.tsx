import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  History, 
  Settings, 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  TrendingDown, 
  FileUp, 
  Camera, 
  Download,
  Calendar,
  X,
  ChevronRight,
  TrendingUp,
  FileSpreadsheet
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, startOfMonth, endOfMonth, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

import { supabase } from './lib/supabase';
import { Transaction, TransactionType, CATEGORIES } from './types';
import { analyzeReceipt, getOptimizationTips } from './lib/ai';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'history' | 'stats' | 'profile'>('home');
  const [showAddModal, setShowAddModal] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ income: 0, expense: 0 });
  const [aiTips, setAiTips] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('transaction_date', { ascending: false });

    if (data) {
      setTransactions(data);
      calculateStats(data);
    }
    setLoading(false);
  };

  const calculateStats = (data: Transaction[]) => {
    const inc = data.filter(t => t.type === 'income').reduce((acc, curr) => acc + Number(curr.amount), 0);
    const exp = data.filter(t => t.type === 'expense').reduce((acc, curr) => acc + Number(curr.amount), 0);
    setStats({ income: inc, expense: exp });
  };

  const handleAddTransaction = async (tx: Partial<Transaction>) => {
    const { data: { user } } = await supabase.auth.getUser();
    
    const { error } = await supabase
      .from('transactions')
      .insert([{
        ...tx,
        user_id: user?.id,
        source: tx.source || 'manual'
      }]);

    if (!error) {
      fetchTransactions();
      setShowAddModal(false);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.endsWith('.csv')) {
      Papa.parse(file, {
        complete: (results) => {
          // Simplified parser logic for demo
          console.log("Parsed CSV:", results.data);
          // Map fields to Transaction based on common headers
        },
        header: true
      });
    }
  };

  const handleExport = () => {
    const ws = XLSX.utils.json_to_xlsx(transactions);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Transactions");
    XLSX.writeFile(wb, `ZenSpend_Export_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const generateAITips = async () => {
    setAnalyzing(true);
    const tips = await getOptimizationTips(transactions);
    setAiTips(tips);
    setAnalyzing(false);
  };

  return (
    <div className="min-h-screen bg-[#F2F2F7] text-black font-sans pb-32">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/70 backdrop-blur-xl px-6 py-4 flex justify-between items-center border-b border-[#E5E5EA]">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">ZenSpend</h1>
          <p className="text-xs text-secondary-foreground text-gray-500">
            {format(new Date(), 'MM月dd日 EEEE', { locale: zhCN })}
          </p>
        </div>
        <button 
          onClick={handleExport}
          className="p-2 bg-[#E9E9EB] rounded-full hover:bg-[#D1D1D6] transition-colors"
        >
          <Download className="w-5 h-5 text-gray-700" />
        </button>
      </header>

      <main className="px-5 mt-6 space-y-6">
        {activeTab === 'home' && (
          <>
            {/* Balance Card */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-black text-white p-6 rounded-[2.5rem] shadow-2xl relative overflow-hidden"
            >
              <div className="relative z-10">
                <p className="text-white/60 text-sm font-medium">本月净支出</p>
                <h2 className="text-4xl font-bold mt-1">¥ {(stats.expense - stats.income).toLocaleString()}</h2>
                
                <div className="grid grid-cols-2 gap-4 mt-8">
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-400/20 rounded-full flex items-center justify-center">
                      <ArrowDownLeft className="w-4 h-4 text-green-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-white/50">总收入</p>
                      <p className="font-semibold">¥{stats.income.toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl flex items-center gap-3">
                    <div className="w-8 h-8 bg-red-400/20 rounded-full flex items-center justify-center">
                      <ArrowUpRight className="w-4 h-4 text-red-400" />
                    </div>
                    <div>
                      <p className="text-[10px] text-white/50">总支出</p>
                      <p className="font-semibold">¥{stats.expense.toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>
              {/* Abstract decoration */}
              <div className="absolute top-[-20%] right-[-10%] w-48 h-48 bg-white/5 rounded-full blur-3xl" />
            </motion.div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <button 
                onClick={() => setShowAddModal(true)}
                className="bg-white p-4 rounded-3xl flex flex-col items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform"
              >
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                  <Plus className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium">快速记账</span>
              </button>
              <label 
                className="bg-white p-4 rounded-3xl flex flex-col items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-95 transition-transform"
              >
                <input type="file" className="hidden" aria-hidden="true" onChange={handleImport} accept=".csv" />
                <div className="w-10 h-10 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center">
                  <FileUp className="w-6 h-6" />
                </div>
                <span className="text-sm font-medium">账单导入</span>
              </label>
            </div>

            {/* AI Advisor */}
            <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-[#E5E5EA]">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center">
                    <TrendingDown className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="font-bold">智能消费优化</h3>
                </div>
                <button 
                  onClick={generateAITips}
                  disabled={analyzing}
                  className="text-xs font-semibold text-blue-600 px-3 py-1 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors disabled:opacity-50"
                >
                  {analyzing ? '分析中...' : '开始分析'}
                </button>
              </div>
              <div className="bg-[#F8F9FA] rounded-2xl p-4 min-h-[100px]">
                {aiTips ? (
                  <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                    {aiTips}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 py-4">
                    <TrendingUp className="w-8 h-8 mb-2 opacity-20" />
                    <p className="text-xs">点击分析，获取您的专属理财建议</p>
                  </div>
                )}
              </div>
            </div>

            {/* Recent Transactions */}
            <div className="space-y-3">
              <div className="flex justify-between items-center px-2">
                <h3 className="font-bold">最近记录</h3>
                <button onClick={() => setActiveTab('history')} className="text-xs font-medium text-gray-400">全部记录</button>
              </div>
              <div className="space-y-2">
                {transactions.slice(0, 5).map((tx) => (
                  <TransactionItem key={tx.id} transaction={tx} />
                ))}
                {transactions.length === 0 && !loading && (
                  <div className="text-center py-8 text-gray-400 text-sm">暂无记录，快去记一笔吧</div>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'stats' && <StatsView transactions={transactions} />}
        {activeTab === 'history' && <HistoryView transactions={transactions} />}
      </main>

      {/* Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/80 backdrop-blur-2xl border-t border-[#E5E5EA] px-8 py-4 pb-8 flex justify-between items-center z-40">
        <TabButton active={activeTab === 'home'} onClick={() => setActiveTab('home')} icon={<Calendar />} label="今天" />
        <TabButton active={activeTab === 'history'} onClick={() => setActiveTab('history')} icon={<History />} label="记录" />
        <div className="relative -top-4">
          <button 
            onClick={() => setShowAddModal(true)}
            className="w-14 h-14 bg-blue-600 rounded-full flex items-center justify-center shadow-lg shadow-blue-200 active:scale-90 transition-transform"
          >
            <Plus className="w-8 h-8 text-white" />
          </button>
        </div>
        <TabButton active={activeTab === 'stats'} onClick={() => setActiveTab('stats')} icon={<TrendingUp />} label="统计" />
        <TabButton active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} icon={<Settings />} label="设置" />
      </nav>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <AddTransactionModal 
            onClose={() => setShowAddModal(false)} 
            onAdd={handleAddTransaction} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TabButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("flex flex-col items-center gap-1 transition-colors", active ? "text-blue-600" : "text-gray-400")}>
      {React.cloneElement(icon as React.ReactElement, { className: "w-6 h-6" })}
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}

function TransactionItem({ transaction }: { transaction: Transaction }) {
  const category = CATEGORIES.find(c => c.label === transaction.category) || CATEGORIES[7];
  
  return (
    <motion.div 
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="bg-white p-4 rounded-3xl flex items-center justify-between shadow-sm"
    >
      <div className="flex items-center gap-4">
        <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center text-white", category.color)}>
          {/* Logic to choose icon would go here */}
          <ChevronRight className="w-5 h-5" />
        </div>
        <div>
          <p className="font-bold text-sm tracking-tight">{transaction.merchant || transaction.category}</p>
          <p className="text-[10px] text-gray-400 font-medium">
            {format(parseISO(transaction.transaction_date), 'HH:mm')} · {transaction.category}
          </p>
        </div>
      </div>
      <div>
        <p className={cn("font-bold text-lg", transaction.type === 'expense' ? "text-black" : "text-green-500")}>
          {transaction.type === 'expense' ? '-' : '+'} ¥{Number(transaction.amount).toLocaleString()}
        </p>
      </div>
    </motion.div>
  );
}

function AddTransactionModal({ onClose, onAdd }: { onClose: () => void, onAdd: (tx: Partial<Transaction>) => void }) {
  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('餐饮');
  const [merchant, setMerchant] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOCR = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      const result = await analyzeReceipt(base64);
      if (result) {
        if (result.amount) setAmount(result.amount.toString());
        if (result.merchant) setMerchant(result.merchant);
        if (result.category) setCategory(result.category);
      }
      setIsAnalyzing(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = () => {
    if (!amount) return;
    onAdd({
      amount: parseFloat(amount),
      type,
      category,
      merchant,
      transaction_date: new Date().toISOString().split('T')[0],
      source: 'manual'
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/40 backdrop-blur-sm">
      <motion.div 
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="bg-white rounded-t-[3rem] p-8 space-y-6 shadow-2xl relative"
      >
        <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto" onClick={onClose} />
        
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold">记一笔</h2>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className={cn("p-2 rounded-full transition-colors", isAnalyzing ? "bg-orange-100 text-orange-600 animate-pulse" : "bg-blue-50 text-blue-600")}
          >
            <Camera className="w-5 h-5" />
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleOCR} />
          </button>
        </div>

        <div className="flex gap-2 p-1 bg-[#F2F2F7] rounded-2xl">
          <button 
            onClick={() => setType('expense')}
            className={cn("flex-1 py-3 rounded-xl font-bold text-sm transition-all", type === 'expense' ? "bg-white shadow text-black" : "text-gray-400")}
          >
            支出
          </button>
          <button 
            onClick={() => setType('income')}
            className={cn("flex-1 py-3 rounded-xl font-bold text-sm transition-all", type === 'income' ? "bg-white shadow text-green-600" : "text-gray-400")}
          >
            收入
          </button>
        </div>

        <div className="space-y-4">
          <div className="relative">
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-4xl font-bold text-gray-300">¥</span>
            <input 
              type="number" 
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-8 py-4 text-5xl font-bold focus:outline-none border-b border-gray-100"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-4 gap-3 py-2">
            {CATEGORIES.map((cat) => (
              <button 
                key={cat.id}
                onClick={() => setCategory(cat.label)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-2 rounded-2xl transition-all",
                  category === cat.label ? "bg-blue-50 text-blue-600 ring-2 ring-blue-100" : "text-gray-400 opacity-60"
                )}
              >
                <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-white", cat.color)}>
                  <Plus className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold">{cat.label}</span>
              </button>
            ))}
          </div>

          <input 
            type="text" 
            placeholder="备注 (商家/备注)"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
            className="w-full p-4 bg-[#F2F2F7] rounded-2xl focus:outline-none font-medium placeholder:text-gray-400"
          />
        </div>

        <button 
          onClick={handleSubmit}
          className="w-full bg-blue-600 text-white py-5 rounded-[2rem] font-bold text-lg active:scale-95 transition-transform shadow-xl shadow-blue-200"
        >
          保存记录
        </button>
        
        <div className="h-6" />
      </motion.div>
    </div>
  );
}

function StatsView({ transactions }: { transactions: Transaction[] }) {
  const chartData = transactions.reduce((acc: any[], curr) => {
    const date = format(parseISO(curr.transaction_date), 'MM-dd');
    const existing = acc.find(item => item.date === date);
    if (existing) {
      if (curr.type === 'expense') existing.amount += Number(curr.amount);
    } else {
      acc.push({ date, amount: curr.type === 'expense' ? Number(curr.amount) : 0 });
    }
    return acc;
  }, []).sort((a, b) => a.date.localeCompare(b.date)).slice(-7);

  const pieData = CATEGORIES.map(cat => ({
    name: cat.label,
    value: transactions
      .filter(t => t.category === cat.label && t.type === 'expense')
      .reduce((acc, curr) => acc + Number(curr.amount), 0),
    color: cat.color
  })).filter(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-[#E5E5EA]">
        <h3 className="font-bold mb-6">近7日消费趋势</h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5EA" />
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#8E8E93' }} />
              <YAxis hide />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
                cursor={{ fill: '#F2F2F7' }}
              />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]} fill="#007AFF" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-[#E5E5EA]">
        <h3 className="font-bold mb-6">分类占比</h3>
        <div className="flex flex-col items-center">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color.replace('bg-', '#').replace('500', '007AFF')} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-4 w-full mt-4">
            {pieData.map((item, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-[#F8F9FA] rounded-2xl">
                <span className="text-xs text-gray-500 font-medium">{item.name}</span>
                <span className="text-sm font-bold">¥{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HistoryView({ transactions }: { transactions: Transaction[] }) {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center px-2">
        <h3 className="font-bold text-xl">历史明细</h3>
        <button className="p-2 bg-white rounded-full shadow-sm">
          <Calendar className="w-5 h-5 text-gray-500" />
        </button>
      </div>
      <div className="space-y-3">
        {transactions.map((tx) => (
          <TransactionItem key={tx.id} transaction={tx} />
        ))}
      </div>
    </div>
  );
}
