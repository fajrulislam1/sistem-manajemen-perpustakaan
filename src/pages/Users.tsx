import { useState, useEffect } from "react";
import { UserCircle, Shield, Mail, Plus, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { User } from "../types";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/users")
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Data Pengguna</h1>
          <p className="text-slate-500">Kelola akun administrator sistem.</p>
        </div>
        <button className="flex items-center justify-center gap-2 bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
          <Plus size={20} />
          <span>Tambah Admin</span>
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full text-center py-12 text-slate-500">Memuat data...</div>
        ) : users.map((user) => (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            key={user.id} 
            className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-6"
          >
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserCircle size={32} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900 truncate">{user.username}</h3>
              <div className="flex items-center gap-2 mt-1">
                <Shield size={14} className="text-indigo-500" />
                <span className="text-xs font-bold text-indigo-500 uppercase tracking-wider">{user.role}</span>
              </div>
            </div>
            {user.username !== 'admin' && (
              <button className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
                <Trash2 size={18} />
              </button>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}
