import { useState, useEffect } from "react";
import { Search, CheckCircle2, History, Book as BookIcon, User as UserIcon, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { Loan } from "../types";

export default function Returns() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLoans();
  }, []);

  const fetchLoans = async () => {
    setLoading(true);
    const res = await fetch("/api/loans");
    const data = await res.json();
    // Only show borrowed items for returns page
    setLoans(data.filter((l: Loan) => l.status === 'borrowed'));
    setLoading(false);
  };

  const handleReturn = async (id: number) => {
    if (confirm("Konfirmasi pengembalian buku ini?")) {
      await fetch(`/api/loans/${id}/return`, { method: "POST" });
      fetchLoans();
    }
  };

  const filteredLoans = loans.filter(l => 
    l.book_title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    l.member_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Pengembalian Buku</h1>
        <p className="text-slate-500">Proses pengembalian buku dari anggota.</p>
      </header>

      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input 
          type="text" 
          placeholder="Cari judul buku atau nama peminjam..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-12 text-slate-500">Memuat data...</div>
        ) : filteredLoans.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
            <History size={48} className="text-slate-200 mb-4" />
            <p className="text-slate-500 font-medium">Tidak ada peminjaman aktif saat ini.</p>
          </div>
        ) : filteredLoans.map((loan) => {
          const isOverdue = new Date(loan.due_date) < new Date();
          
          return (
            <motion.div 
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={loan.id} 
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center"
            >
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <BookIcon size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">{loan.book_title}</h3>
                    <p className="text-xs text-slate-500">ID Pinjam: #{loan.id}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-600 flex items-center justify-center">
                    <UserIcon size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">{loan.member_name}</p>
                    <p className="text-xs text-slate-500">Peminjam</p>
                  </div>
                </div>

                <div className="flex items-center gap-6 pt-2">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Tgl Pinjam</p>
                    <p className="text-sm font-medium">{new Date(loan.loan_date).toLocaleDateString('id-ID')}</p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-bold text-slate-400">Tenggat</p>
                    <p className={cn(
                      "text-sm font-bold",
                      isOverdue ? "text-rose-500" : "text-slate-700"
                    )}>
                      {new Date(loan.due_date).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-auto flex flex-col gap-3">
                {isOverdue && (
                  <div className="flex items-center gap-2 text-rose-500 bg-rose-50 px-3 py-2 rounded-xl text-xs font-bold">
                    <AlertCircle size={14} />
                    <span>Terlambat!</span>
                  </div>
                )}
                <button 
                  onClick={() => handleReturn(loan.id)}
                  className="flex items-center justify-center gap-2 bg-emerald-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all whitespace-nowrap"
                >
                  <CheckCircle2 size={18} />
                  <span>Kembalikan</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}
