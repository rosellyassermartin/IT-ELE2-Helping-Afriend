import express from 'express';
import supabase from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// ─── GET /api/trades ─────────────────────────────────────────────────
// Get all trade requests involving the current user (sent or received)
router.get('/', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('trade_requests')
      .select(`
        *,
        listing:listings(id, title, image_url, price),
        offered_listing:listings!offered_listing_id(id, title, image_url),
        requester:profiles!requester_id(id, name, school)
      `)
      .or(`requester_id.eq.${req.user.id},listing.user_id.eq.${req.user.id}`)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ trades: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/trades/received ────────────────────────────────────────
// Trade requests received on your listings
router.get('/received', authenticate, async (req, res) => {
  try {
    const { data: myListings } = await supabase.from('listings').select('id').eq('user_id', req.user.id);
    const listingIds = myListings.map((l) => l.id);

    const { data, error } = await supabase
      .from('trade_requests')
      .select(`*, listing:listings(title), offered_listing:listings!offered_listing_id(title), requester:profiles!requester_id(name, school)`)
      .in('listing_id', listingIds)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ trades: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/trades/sent ────────────────────────────────────────────
// Trade requests sent by current user
router.get('/sent', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('trade_requests')
      .select(`*, listing:listings(title, image_url, price), offered_listing:listings!offered_listing_id(title)`)
      .eq('requester_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ trades: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/trades ────────────────────────────────────────────────
router.post('/', authenticate, async (req, res) => {
  const { listing_id, offered_listing_id, message } = req.body;

  if (!listing_id) return res.status(400).json({ error: 'listing_id is required' });

  try {
    // Prevent trading with yourself
    const { data: listing } = await supabase.from('listings').select('user_id').eq('id', listing_id).single();
    if (listing.user_id === req.user.id) return res.status(400).json({ error: 'Cannot trade with yourself' });

    // Check for duplicate pending request
    const { data: existing } = await supabase
      .from('trade_requests')
      .select('id')
      .eq('listing_id', listing_id)
      .eq('requester_id', req.user.id)
      .eq('status', 'pending')
      .single();

    if (existing) return res.status(400).json({ error: 'You already have a pending request for this listing' });

    const { data, error } = await supabase.from('trade_requests').insert([{
      listing_id,
      offered_listing_id: offered_listing_id || null,
      requester_id: req.user.id,
      message: message || '',
      status: 'pending',
    }]).select().single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ trade: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PATCH /api/trades/:id/status ────────────────────────────────────
// Accept or reject a trade request (only listing owner can do this)
router.patch('/:id/status', authenticate, async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) return res.status(400).json({ error: 'Status must be accepted or rejected' });

  try {
    const { data: trade } = await supabase
      .from('trade_requests')
      .select('*, listing:listings(user_id)')
      .eq('id', req.params.id)
      .single();

    if (!trade) return res.status(404).json({ error: 'Trade request not found' });
    if (trade.listing.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    const { data, error } = await supabase
      .from('trade_requests')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    // If accepted, mark listing as sold/traded
    if (status === 'accepted') {
      await supabase.from('listings').update({ status: 'sold' }).eq('id', trade.listing_id);
    }

    res.json({ trade: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/trades/:id ──────────────────────────────────────────
// Cancel a pending trade request (only requester can cancel)
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { data: trade } = await supabase.from('trade_requests').select('requester_id, status').eq('id', req.params.id).single();
    if (!trade) return res.status(404).json({ error: 'Trade request not found' });
    if (trade.requester_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });
    if (trade.status !== 'pending') return res.status(400).json({ error: 'Can only cancel pending requests' });

    await supabase.from('trade_requests').delete().eq('id', req.params.id);
    res.json({ message: 'Trade request cancelled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
