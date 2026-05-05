import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function Dashboard() {
  const navigate = useNavigate();
  const [listings, setListings] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = ['All', 'Books', 'Electronics', 'Uniform', 'Supplies', 'Other'];

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate('/login'); return; }
      setUser(user);
      const { data } = await supabase.from('listings').select('*').order('created_at', { ascending: false });
      setListings(data || []);
      setLoading(false);
    };
    init();
  }, []);

  const filtered = listings.filter((l) => {
    const matchSearch = l.title?.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'All' || l.category === category;
    return matchSearch && matchCat;
  });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <nav className="bg-white shadow-sm px-8 py-4 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎓</span>
          <span className="text-lg font-bold text-indigo-700">StudentSwap</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/messages" className="text-gray-500 hover:text-indigo-600 transition text-sm font-medium">💬 Messages</Link>
          <Link to="/add-listing" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-indigo-700 transition">+ Add Listing</Link>
          <button onClick={handleLogout} className="text-sm text-gray-400 hover:text-red-500 transition">Logout</button>
        </div>
      </nav>

      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="🔍 Search listings..."
            className="flex-1 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <div className="flex gap-2 flex-wrap">
            {categories.map((c) => (
              <button
                key={c} onClick={() => setCategory(c)}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition ${category === c ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:border-indigo-400'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Listings Grid */}
        {loading ? (
          <div className="text-center py-20 text-gray-400">Loading listings...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-gray-400">No listings found.</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((listing) => (
              <div key={listing.id} className="bg-white rounded-2xl shadow hover:shadow-lg transition overflow-hidden">
                <div className="bg-indigo-100 h-40 flex items-center justify-center text-5xl">
                  {listing.image_url ? (
                    <img src={listing.image_url} alt={listing.title} className="w-full h-full object-cover" />
                  ) : '📦'}
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs bg-indigo-100 text-indigo-600 font-semibold px-2 py-0.5 rounded-full">{listing.category || 'Other'}</span>
                    <span className="text-indigo-700 font-bold text-sm">₱{listing.price ?? 'Trade'}</span>
                  </div>
                  <h3 className="font-bold text-gray-800 mt-2 text-base">{listing.title}</h3>
                  <p className="text-gray-400 text-xs mt-1 line-clamp-2">{listing.description}</p>
                  <div className="flex gap-2 mt-4">
                    <Link to={`/trade/${listing.id}`} className="flex-1 text-center bg-indigo-600 text-white text-sm font-semibold py-2 rounded-lg hover:bg-indigo-700 transition">
                      Request Trade
                    </Link>
                    <Link to={`/messages?listing=${listing.id}`} className="flex-1 text-center border border-indigo-600 text-indigo-600 text-sm font-semibold py-2 rounded-lg hover:bg-indigo-50 transition">
                      Message
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
