import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function TradeRequest() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [selectedOffer, setSelectedOffer] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: listingData } = await supabase.from('listings').select('*').eq('id', id).single();
      setListing(listingData);
      const { data: { user } } = await supabase.auth.getUser();
      const { data: myData } = await supabase.from('listings').select('*').eq('user_id', user.id);
      setMyListings(myData || []);
    };
    init();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('trade_requests').insert([{
      listing_id: id,
      requester_id: user.id,
      offered_listing_id: selectedOffer || null,
      message,
      status: 'pending',
    }]);
    setSuccess(true);
    setLoading(false);
  };

  if (!listing) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-8 py-4 flex items-center gap-4">
        <Link to="/dashboard" className="text-gray-400 hover:text-indigo-600 transition">← Back</Link>
        <span className="text-lg font-bold text-indigo-700">Request Trade</span>
      </nav>

      <div className="max-w-lg mx-auto px-6 py-10">
        {success ? (
          <div className="bg-white rounded-2xl shadow-lg p-10 text-center">
            <span className="text-5xl">🎉</span>
            <h2 className="text-xl font-bold text-gray-800 mt-4">Trade Request Sent!</h2>
            <p className="text-gray-400 text-sm mt-2">The seller will review your request and get back to you.</p>
            <Link to="/dashboard" className="inline-block mt-6 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition">
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-8">
            <h2 className="text-xl font-bold text-gray-800 mb-2">🤝 Trade Request</h2>
            <div className="bg-indigo-50 rounded-xl p-4 mb-6">
              <p className="text-xs text-indigo-500 font-semibold uppercase mb-1">You're requesting</p>
              <p className="font-bold text-gray-800">{listing.title}</p>
              <p className="text-indigo-600 text-sm font-semibold">{listing.price ? `₱${listing.price}` : 'Trade Only'}</p>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {myListings.length > 0 && (
                <div>
                  <label className="text-sm font-semibold text-gray-700 block mb-1">Offer one of your listings (optional)</label>
                  <select value={selectedOffer} onChange={(e) => setSelectedOffer(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="">-- No listing offer --</option>
                    {myListings.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Message to seller</label>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
                  placeholder="Hi! I'm interested in your item..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
              </div>

              <button type="submit" disabled={loading}
                className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition disabled:opacity-60">
                {loading ? 'Sending...' : 'Send Trade Request'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
