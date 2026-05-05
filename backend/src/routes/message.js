import express from 'express';
import supabase from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// ─── GET /api/messages/conversations ─────────────────────────────────
router.get('/conversations', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('conversations')
      .select(`
        *,
        listing:listings(id, title, image_url),
        buyer:profiles!buyer_id(id, name),
        seller:profiles!seller_id(id, name),
        messages(content, created_at, sender_id)
      `)
      .or(`buyer_id.eq.${req.user.id},seller_id.eq.${req.user.id}`)
      .order('updated_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ conversations: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/messages/conversations ────────────────────────────────
// Start a new conversation about a listing
router.post('/conversations', authenticate, async (req, res) => {
  const { listing_id } = req.body;
  if (!listing_id) return res.status(400).json({ error: 'listing_id is required' });

  try {
    const { data: listing } = await supabase.from('listings').select('user_id').eq('id', listing_id).single();
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.user_id === req.user.id) return res.status(400).json({ error: 'Cannot message yourself' });

    // Check if conversation already exists
    const { data: existing } = await supabase
      .from('conversations')
      .select('id')
      .eq('listing_id', listing_id)
      .eq('buyer_id', req.user.id)
      .single();

    if (existing) return res.json({ conversation: existing });

    const { data, error } = await supabase.from('conversations').insert([{
      listing_id,
      buyer_id: req.user.id,
      seller_id: listing.user_id,
    }]).select().single();

    if (error) return res.status(400).json({ error: error.message });
    res.status(201).json({ conversation: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/messages/:conversationId ───────────────────────────────
router.get('/:conversationId', authenticate, async (req, res) => {
  try {
    // Verify the user is part of this conversation
    const { data: convo } = await supabase
      .from('conversations')
      .select('buyer_id, seller_id')
      .eq('id', req.params.conversationId)
      .single();

    if (!convo) return res.status(404).json({ error: 'Conversation not found' });
    if (convo.buyer_id !== req.user.id && convo.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:profiles!sender_id(id, name)')
      .eq('conversation_id', req.params.conversationId)
      .order('created_at', { ascending: true });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ messages: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/messages/:conversationId ──────────────────────────────
router.post('/:conversationId', authenticate, async (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Message content is required' });

  try {
    const { data: convo } = await supabase
      .from('conversations')
      .select('buyer_id, seller_id')
      .eq('id', req.params.conversationId)
      .single();

    if (!convo) return res.status(404).json({ error: 'Conversation not found' });
    if (convo.buyer_id !== req.user.id && convo.seller_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { data, error } = await supabase.from('messages').insert([{
      conversation_id: req.params.conversationId,
      sender_id: req.user.id,
      content: content.trim(),
    }]).select().single();

    if (error) return res.status(400).json({ error: error.message });

    // Update conversation timestamp
    await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', req.params.conversationId);

    res.status(201).json({ message: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
