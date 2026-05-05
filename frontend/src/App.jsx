import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Auth from './pages/Auth';      
import Dashboard from './pages/Dashboard';
import AddListing from './pages/AddListing';
import EditListing from './pages/EditListing';
import Chat from './pages/Chat';
import TradeRequest from './pages/TradeRequest';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />  {/* ✅ was "/landingpage" */}
<Route path="/login" element={<Auth />} />
<Route path="/signup" element={<Auth />} />
<Route path="/dashboard" element={<Dashboard />} />
<Route path="/add-listing" element={<AddListing />} />
<Route path="/edit-listing/:id" element={<EditListing />} />
<Route path="/messages" element={<Chat />} />
<Route path="/trade/:id" element={<TradeRequest />} />
<Route path="/admin" element={<AdminDashboard />} />
<Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}