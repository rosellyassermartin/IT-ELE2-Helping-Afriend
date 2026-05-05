import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';

export default function Auth() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', email: '', password: '', school: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTab = (t) => { setTab(t); setError(''); };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    const { error } = await supabase.auth.signInWithPassword({
      email: loginForm.email,
      password: loginForm.password,
    });
    if (error) setError(error.message);
    else navigate('/dashboard');
    setLoading(false);
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    const { error } = await supabase.auth.signUp({
      email: signupForm.email,
      password: signupForm.password,
      options: { data: { name: signupForm.name, school: signupForm.school } },
    });
    if (error) setError(error.message);
    else navigate('/dashboard');
    setLoading(false);
  };

  const inputClass = "w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 transition";

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 w-full max-w-md">

        {/* Tab Toggle */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-8 gap-1">
          {['login', 'signup'].map((t) => (
            <button
              key={t}
              onClick={() => handleTab(t)}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition ${
                tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {t === 'login' ? 'Login' : 'Sign Up'}
            </button>
          ))}
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <span className="text-4xl">{tab === 'login' ? '🎓' : '🎒'}</span>
          <h2 className="text-2xl font-extrabold text-gray-900 mt-2">
            {tab === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-gray-400 text-sm mt-1">
            {tab === 'login' ? 'Login to your StudentSwap account' : 'Join the student marketplace today'}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg px-4 py-3 mb-5 text-sm">
            {error}
          </div>
        )}

        {/* Login Form */}
        {tab === 'login' && (
          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Email</label>
              <input type="email" value={loginForm.email} onChange={e => setLoginForm({ ...loginForm, email: e.target.value })} required placeholder="you@school.edu" className={inputClass} />
            </div>
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-1">Password</label>
              <input type="password" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} required placeholder="••••••••" className={inputClass} />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition mt-2 disabled:opacity-60">
              {loading ? 'Logging in...' : 'Login'}
            </button>
            <p className="text-center text-sm text-gray-400">
              Don't have an account?{' '}
              <button type="button" onClick={() => handleTab('signup')} className="text-indigo-600 font-semibold hover:underline">Sign Up</button>
            </p>
          </form>
        )}

        {/* Signup Form */}
        {tab === 'signup' && (
          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            {[
              { label: 'Full Name', key: 'name', type: 'text', placeholder: 'Juan dela Cruz' },
              { label: 'Email', key: 'email', type: 'email', placeholder: 'you@school.edu' },
              { label: 'School', key: 'school', type: 'text', placeholder: 'e.g. University of Cebu' },
              { label: 'Password', key: 'password', type: 'password', placeholder: '••••••••' },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="text-sm font-semibold text-gray-700 block mb-1">{label}</label>
                <input type={type} value={signupForm[key]} onChange={e => setSignupForm({ ...signupForm, [key]: e.target.value })} required placeholder={placeholder} className={inputClass} />
              </div>
            ))}
            <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition mt-2 disabled:opacity-60">
              {loading ? 'Creating account...' : 'Sign Up'}
            </button>
            <p className="text-center text-sm text-gray-400">
              Already have an account?{' '}
              <button type="button" onClick={() => handleTab('login')} className="text-indigo-600 font-semibold hover:underline">Login</button>
            </p>
          </form>
        )}

      </div>
    </div>
  );
}