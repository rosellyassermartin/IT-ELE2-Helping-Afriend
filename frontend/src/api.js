import { supabase } from './supabaseClient';

// ─── Base Config ──────────────────────────────────────────────────────
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ─── Helper: get auth token from Supabase session ─────────────────────
const getToken = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
};

// ─── Helper: base fetch wrapper ───────────────────────────────────────
const request = async (method, endpoint, body = null, isFormData = false) => {
  const token = await getToken();

  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const options = {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : null,
  };

  const res = await fetch(`${BASE_URL}${endpoint}`, options);
  const data = await res.json();

  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
};

// ─── Shortcuts ────────────────────────────────────────────────────────
const get    = (endpoint)               => request('GET',    endpoint);
const post   = (endpoint, body)         => request('POST',   endpoint, body);
const patch  = (endpoint, body)         => request('PATCH',  endpoint, body);
const del    = (endpoint)               => request('DELETE', endpoint);
const postForm = (endpoint, formData)   => request('POST',   endpoint, formData, true);
const patchForm = (endpoint, formData)  => request('PATCH',  endpoint, formData, true);

// ═══════════════════════════════════════════════════════════════════════
// 🔐 AUTH
// ═══════════════════════════════════════════════════════════════════════
export const authAPI = {
  // Register new student
  signup: (name, email, password, school) =>
    post('/auth/signup', { name, email, password, school }),

  // Login - returns { token, user }
  login: (email, password) =>
    post('/auth/login', { email, password }),

  // Get current logged-in user + profile
  me: () => get('/auth/me'),

  // Update profile info
  updateProfile: (name, school, bio) =>
    patch('/auth/profile', { name, school, bio }),

  // Logout
  logout: () => post('/auth/logout'),
};

// ═══════════════════════════════════════════════════════════════════════
// 📦 LISTINGS
// ═══════════════════════════════════════════════════════════════════════
export const listingsAPI = {
  // Browse all listings — optional filters
  // usage: listingsAPI.getAll({ search: 'book', category: 'Books', page: 1 })
  getAll: ({ search = '', category = '', type = '', page = 1, limit = 12 } = {}) => {
    const params = new URLSearchParams();
    if (search)   params.append('search', search);
    if (category && category !== 'All') params.append('category', category);
    if (type)     params.append('type', type);
    params.append('page', page);
    params.append('limit', limit);
    return get(`/listings?${params.toString()}`);
  },

  // Get my own listings
  getMy: () => get('/listings/my'),

  // Get single listing by ID
  getById: (id) => get(`/listings/${id}`),

  // Create new listing (with optional image file)
  // usage: listingsAPI.create({ title, description, price, category, type }, imageFile)
  create: (fields, imageFile = null) => {
    const formData = new FormData();
    Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
    if (imageFile) formData.append('image', imageFile);
    return postForm('/listings', formData);
  },

  // Update existing listing
  update: (id, fields, imageFile = null) => {
    const formData = new FormData();
    Object.entries(fields).forEach(([k, v]) => formData.append(k, v));
    if (imageFile) formData.append('image', imageFile);
    return patchForm(`/listings/${id}`, formData);
  },

  // Delete listing
  delete: (id) => del(`/listings/${id}`),
};

// ═══════════════════════════════════════════════════════════════════════
// 🤝 TRADES
// ═══════════════════════════════════════════════════════════════════════
export const tradesAPI = {
  // Get all trade requests (sent + received)
  getAll: () => get('/trades'),

  // Get only sent trade requests
  getSent: () => get('/trades/sent'),

  // Get trade requests received on my listings
  getReceived: () => get('/trades/received'),

  // Send a new trade request
  // usage: tradesAPI.create({ listing_id, offered_listing_id, message })
  create: (listing_id, message = '', offered_listing_id = null) =>
    post('/trades', { listing_id, offered_listing_id, message }),

  // Accept or reject a trade request (listing owner only)
  updateStatus: (id, status) =>
    patch(`/trades/${id}/status`, { status }), // status: 'accepted' | 'rejected'

  // Cancel a pending trade request (requester only)
  cancel: (id) => del(`/trades/${id}`),
};

// ═══════════════════════════════════════════════════════════════════════
// 💬 MESSAGES
// ═══════════════════════════════════════════════════════════════════════
export const messagesAPI = {
  // Get all conversations
  getConversations: () => get('/messages/conversations'),

  // Start a new conversation about a listing
  startConversation: (listing_id) =>
    post('/messages/conversations', { listing_id }),

  // Get all messages in a conversation
  getMessages: (conversationId) => get(`/messages/${conversationId}`),

  // Send a message in a conversation
  sendMessage: (conversationId, content) =>
    post(`/messages/${conversationId}`, { content }),
};

// ═══════════════════════════════════════════════════════════════════════
// 🛡️ ADMIN
// ═══════════════════════════════════════════════════════════════════════
export const adminAPI = {
  // Get dashboard stats
  getStats: () => get('/admin/stats'),

  // Get all users (paginated)
  getUsers: (page = 1) => get(`/admin/users?page=${page}`),

  // Change a user's role
  updateUserRole: (userId, role) =>
    patch(`/admin/users/${userId}/role`, { role }), // role: 'student' | 'admin'

  // Delete a user
  deleteUser: (userId) => del(`/admin/users/${userId}`),

  // Get all listings (paginated)
  getListings: (page = 1) => get(`/admin/listings?page=${page}`),

  // Delete a listing
  deleteListing: (id) => del(`/admin/listings/${id}`),

  // Get all trade requests
  getTrades: () => get('/admin/trades'),
};

// ═══════════════════════════════════════════════════════════════════════
// 🖼️ UPLOAD
// ═══════════════════════════════════════════════════════════════════════
export const uploadAPI = {
  // Upload a single image — returns { url, public_id }
  uploadImage: (imageFile) => {
    const formData = new FormData();
    formData.append('image', imageFile);
    return postForm('/upload/image', formData);
  },

  // Delete an image from Cloudinary by public_id
  deleteImage: (public_id) =>
    request('DELETE', '/upload/image', { public_id }),
};

// ═══════════════════════════════════════════════════════════════════════
// 🔌 SOCKET.IO HELPER
// ═══════════════════════════════════════════════════════════════════════
// Usage in any component:
//
//   import { connectSocket } from '../api';
//
//   const socket = await connectSocket();
//   socket.emit('join_conversation', { conversationId });
//   socket.on('new_message', (msg) => console.log(msg));
//
import { io } from 'socket.io-client';

let socketInstance = null;

export const connectSocket = async () => {
  if (socketInstance?.connected) return socketInstance;

  const token = await getToken();

  socketInstance = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
    auth: { token },
    transports: ['websocket'],
  });

  socketInstance.on('connect', () => console.log('🔌 Socket connected'));
  socketInstance.on('disconnect', () => console.log('🔌 Socket disconnected'));
  socketInstance.on('error', (err) => console.error('Socket error:', err));

  return socketInstance;
};

export const disconnectSocket = () => {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
};