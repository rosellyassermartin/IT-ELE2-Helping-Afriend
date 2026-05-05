import { Link } from 'react-router-dom';

export default function LandingPage() {
  const features = [
    { icon: '🎒', title: 'List Your Items', desc: 'Post school supplies, books, gadgets and more for trade or sale.' },
    { icon: '🤝', title: 'Trade Safely', desc: 'Connect with verified students from your school or nearby.' },
    { icon: '💬', title: 'Chat Directly', desc: 'Negotiate and finalize deals through our built-in messaging.' },
    { icon: '⭐', title: 'Build Trust', desc: 'Ratings and reviews keep the marketplace fair and reliable.' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 font-sans">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-5 bg-white shadow-sm sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎓</span>
          <span className="text-xl font-bold text-indigo-700 tracking-tight">StudentSwap</span>
        </div>
        <div className="flex gap-3">
          <Link to="/login" className="px-5 py-2 text-indigo-600 font-semibold rounded-lg hover:bg-indigo-50 transition">Login</Link>
          <Link to="/signup" className="px-5 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition shadow">Sign Up</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center text-center px-6 py-24 gap-6">
        <span className="bg-indigo-100 text-indigo-600 text-sm font-semibold px-4 py-1 rounded-full">🚀 For Students, By Students</span>
        <h1 className="text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight max-w-3xl">
          Trade, Sell & Buy <span className="text-indigo-600">Student Items</span> Easily
        </h1>
        <p className="text-gray-500 text-lg max-w-xl">
          The marketplace built for students. List your old textbooks, gadgets, uniforms and more — find what you need for less.
        </p>
        <div className="flex gap-4 mt-2">
          <Link to="/signup" className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 transition shadow-lg text-lg">
            Get Started Free
          </Link>
          <Link to="/login" className="px-8 py-3 border-2 border-indigo-600 text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition text-lg">
            Browse Listings
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 px-10 py-16 max-w-6xl mx-auto">
        {features.map((f) => (
          <div key={f.title} className="bg-white rounded-2xl shadow-md p-6 flex flex-col gap-3 hover:shadow-xl transition">
            <span className="text-4xl">{f.icon}</span>
            <h3 className="text-lg font-bold text-gray-800">{f.title}</h3>
            <p className="text-gray-500 text-sm">{f.desc}</p>
          </div>
        ))}
      </section>

      {/* CTA */}
      <section className="bg-indigo-600 text-white text-center py-16 px-6 mt-8">
        <h2 className="text-3xl font-extrabold mb-3">Ready to start swapping?</h2>
        <p className="text-indigo-200 mb-6">Join hundreds of students already using StudentSwap.</p>
        <Link to="/signup" className="px-8 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition shadow text-lg">
          Create Free Account
        </Link>
      </section>

      {/* Footer */}
      <footer className="text-center py-6 text-gray-400 text-sm">
        © {new Date().getFullYear()} StudentSwap. All rights reserved.
      </footer>
    </div>
  );
}
