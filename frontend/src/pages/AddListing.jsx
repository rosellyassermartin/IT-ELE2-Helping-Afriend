import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function AddListing() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', price: '', category: 'Books', type: 'sale' });
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const categories = ['Books', 'Electronics', 'Uniform', 'Supplies', 'Other'];

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      let image_url = null;

      if (image) {
        const ext = image.name.split('.').pop();
        const filename = `${user.id}-${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('listings').upload(filename, image);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('listings').getPublicUrl(filename);
        image_url = data.publicUrl;
      }

      const { error: insertError } = await supabase.from('listings').insert([{
        ...form,
        price: form.type === 'trade' ? null : Number(form.price),
        user_id: user.id,
        image_url,
      }]);

      if (insertError) throw insertError;
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm px-8 py-4 flex items-center gap-4">
        <Link to="/dashboard" className="text-gray-400 hover:text-indigo-600 transition">← Back</Link>
        <span className="text-lg font-bold text-indigo-700">Add New Listing</span>
      </nav>

      <div className="max-w-xl mx-auto px-6 py-10">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-xl font-bold text-gray-800 mb-6">📦 New Listing</h2>

          {error && <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-3 mb-5 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Title</label>
              <input name="title" value={form.title} onChange={handleChange} required placeholder="e.g. Engineering Mathematics Book"
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Description</label>
              <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Describe your item..."
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Category</label>
                <select name="category" value={form.category} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Type</label>
                <select name="type" value={form.type} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                  <option value="sale">For Sale</option>
                  <option value="trade">For Trade</option>
                  <option value="both">Sale or Trade</option>
                </select>
              </div>
            </div>

            {form.type !== 'trade' && (
              <div>
                <label className="text-sm font-semibold text-gray-700 block mb-1">Price (₱)</label>
                <input name="price" type="number" value={form.price} onChange={handleChange} placeholder="0.00"
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
            )}

            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Photo (optional)</label>
              <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])}
                className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-600 file:font-semibold hover:file:bg-indigo-100" />
            </div>

            <button type="submit" disabled={loading}
              className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition disabled:opacity-60 mt-2">
              {loading ? 'Posting...' : 'Post Listing'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
