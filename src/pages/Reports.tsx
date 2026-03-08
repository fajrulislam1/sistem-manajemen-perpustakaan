import { useState, useEffect } from "react";
import { FileText, Download, Filter, Calendar, BookOpen, ArrowUpRight, History } from "lucide-react";
import { motion } from "motion/react";
import { Loan, DashboardStats } from "../types";

export default function Reports() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/loans").then(res => res.json()),
      fetch("/api/stats").then(res => res.json())
    ]).then(([loansData, statsData]) => {
      setLoans(loansData);
      setStats(statsData);
      setLoading(false);
    });
  }, []);

  const exportToCSV = () => {
    const headers = ["ID", "Buku", "Peminjam", "Tgl Pinjam", "Tenggat", "Tgl Kembali", "Status"];
    const rows = loans.map(l => [
      l.id,
      l.book_title,
      l.member_name,
      l.loan_date,
      l.due_date,
      l.return_date || "-",
      l.status
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `laporan_perpustakaan_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Laporan & Analitik</h1>
          <p className="text-slate-500">Pantau performa dan data transaksi perpustakaan.</p>
        </div>
        <button 
          onClick={exportToCSV}
          className="flex items-center justify-center gap-2 bg-slate-900 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all"
        >
          <Download size={20} />
          <span>Ekspor CSV</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">Total Transaksi</p>
          <p className="text-3xl font-bold text-slate-900">{loans.length}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">Buku Kembali</p>
          <p className="text-3xl font-bold text-emerald-500">
            {loans.filter(l => l.status === 'returned').length}
          </p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 text-sm font-medium mb-1">Rasio Peminjaman</p>
          <p className="text-3xl font-bold text-indigo-600">
            {stats ? Math.round((stats.activeLoans / stats.totalBooks) * 100) : 0}%
          </p>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Riwayat Transaksi Lengkap</h2>
          <div className="flex gap-2">
            <button className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg">
              <Filter size={20} />
            </button>
            <button className="p-2 text-slate-400 hover:bg-slate-50 rounded-lg">
              <Calendar size={20} />
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">ID</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Buku</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Peminjam</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tgl Pinjam</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Tgl Kembali</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">Memuat data...</td></tr>
              ) : loans.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-500">Belum ada data transaksi.</td></tr>
              ) : loans.map((loan) => (
                <tr key={loan.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 text-sm font-mono text-slate-400">#{loan.id}</td>
                  <td className="px-6 py-4 font-medium text-slate-900">{loan.book_title}</td>
                  <td className="px-6 py-4 text-slate-600">{loan.member_name}</td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {new Date(loan.loan_date).toLocaleDateString('id-ID')}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">
                    {loan.return_date ? new Date(loan.return_date).toLocaleDateString('id-ID') : "-"}
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                      loan.status === 'borrowed' ? "bg-amber-100 text-amber-600" : 
                      loan.status === 'returned' ? "bg-emerald-100 text-emerald-600" : 
                      "bg-rose-100 text-rose-600"
                    )}>
                      {loan.status === 'borrowed' ? 'Dipinjam' : 
                       loan.status === 'returned' ? 'Kembali' : 'Terlambat'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(" ");
}
