import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ users: 0, listings: 0, trades: 0 });
  const [listings, setListings] = useState([]);
  const [tab, setTab] = useState('listings');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/login'); return; }

      const [{ count: users }, { count: listingsCount }, { count: trades }, { data: listingsData }] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('listings').select('*', { count: 'exact', head: true }),
        supabase.from('trade_requests').select('*', { count: 'exact', head: true }),
        supabase.from('listings').select('*, profiles(name)').order('created_at', { ascending: false }),
      ]);

      setStats({ users: users || 0, listings: listingsCount || 0, trades: trades || 0 });
      setListings(listingsData || []);
      setLoading(false);
    };
    init();
  }, []);

  const deleteListing = async (id) => {
    if (!confirm('Delete this listing?')) return;
    await supabase.from('listings').delete().eq('id', id);
    setListings((prev) => prev.filter((l) => l.id !== id));
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const statCards = [
    { label: 'Total Users', value: stats.users, icon: '👥', color: 'bg-blue-50 text-blue-600' },
    { label: 'Total Listings', value: stats.listings, icon: '📦', color: 'bg-green-50 text-green-600' },
    { label: 'Trade Requests', value: stats.trades, icon: '🤝', color: 'bg-purple-50 text-purple-600' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-8 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <span className="text-xl">🛡️</span>
          <span className="text-lg font-bold text-indigo-700">Admin Dashboard</span>
        </div>
        <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-red-500 transition">Logout</button>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white rounded-2xl shadow p-6 flex items-center gap-4">
              <div className={`text-3xl w-14 h-14 flex items-center justify-center rounded-xl ${s.color}`}>{s.icon}</div>
              <div>
                <p className="text-2xl font-extrabold text-gray-800">{loading ? '...' : s.value}</p>
                <p className="text-sm text-gray-400">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-3 mb-6">
          {['listings', 'trades'].map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition capitalize ${tab === t ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-400'}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Listings Table */}
        {tab === 'listings' && (
          <div className="bg-white rounded-2xl shadow overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['Title', 'Category', 'Type', 'Price', 'Posted By', 'Actions'].map((h) => (
                    <th key={h} className="text-left px-5 py-3 font-semibold text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {listings.map((l) => (
                  <tr key={l.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                    <td className="px-5 py-3 font-medium text-gray-800">{l.title}</td>
                    <td className="px-5 py-3 text-gray-500">{l.category}</td>
                    <td className="px-5 py-3"><span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full text-xs font-semibold capitalize">{l.type}</span></td>
                    <td className="px-5 py-3 text-gray-600">{l.price ? `₱${l.price}` : '—'}</td>
                    <td className="px-5 py-3 text-gray-500">{l.profiles?.name || 'Unknown'}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => deleteListing(l.id)} className="text-red-500 hover:text-red-700 font-semibold text-xs transition">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'trades' && (
          <div className="bg-white rounded-2xl shadow p-8 text-center text-gray-400">
            Trade requests management coming soon.
          </div>
        )}
      </div>
    </div>
  );
}
