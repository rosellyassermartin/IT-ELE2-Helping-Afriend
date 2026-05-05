import express from 'express';
import supabase from '../config/supabase.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';
import { cloudinary } from '../config/cloudinary.js';

const router = express.Router();

// All admin routes require authentication + admin role
router.use(authenticate, requireAdmin);

// ─── GET /api/admin/stats ────────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const [
      { count: totalUsers },
      { count: totalListings },
      { count: totalTrades },
      { count: activeListings },
      { count: pendingTrades },
    ] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('listings').select('*', { count: 'exact', head: true }),
      supabase.from('trade_requests').select('*', { count: 'exact', head: true }),
      supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('trade_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);

    res.json({ stats: { totalUsers, totalListings, totalTrades, activeListings, pendingTrades } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/users ────────────────────────────────────────────
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ users: data, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/admin/users/:id/role ─────────────────────────────────
router.patch('/users/:id/role', async (req, res) => {
  const { role } = req.body;
  if (!['student', 'admin'].includes(role)) return res.status(400).json({ error: 'Invalid role' });

  try {
    const { data, error } = await supabase.from('profiles').update({ role }).eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ user: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/admin/users/:id ─────────────────────────────────────
router.delete('/users/:id', async (req, res) => {
  try {
    // Delete user's listings images from Cloudinary
    const { data: listings } = await supabase.from('listings').select('cloudinary_public_id').eq('user_id', req.params.id);
    for (const l of listings || []) {
      if (l.cloudinary_public_id) await cloudinary.uploader.destroy(l.cloudinary_public_id);
    }

    await supabase.from('profiles').delete().eq('id', req.params.id);
    await supabase.auth.admin.deleteUser(req.params.id);

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/listings ─────────────────────────────────────────
router.get('/listings', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from('listings')
      .select('*, profiles(name, school)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (error) return res.status(400).json({ error: error.message });
    res.json({ listings: data, total: count });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/admin/listings/:id ──────────────────────────────────
router.delete('/listings/:id', async (req, res) => {
  try {
    const { data: listing } = await supabase.from('listings').select('cloudinary_public_id').eq('id', req.params.id).single();
    if (listing?.cloudinary_public_id) await cloudinary.uploader.destroy(listing.cloudinary_public_id);

    await supabase.from('listings').delete().eq('id', req.params.id);
    res.json({ message: 'Listing deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/trades ───────────────────────────────────────────
router.get('/trades', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('trade_requests')
      .select('*, listing:listings(title), requester:profiles!requester_id(name)')
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ trades: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
