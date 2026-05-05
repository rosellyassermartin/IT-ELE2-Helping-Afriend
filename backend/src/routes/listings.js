import express from 'express';
import { body, query, validationResult } from 'express-validator';
import supabase from '../config/supabase.js';
import { authenticate } from '../middleware/auth.js';
import { upload, cloudinary } from '../config/cloudinary.js';

const router = express.Router();

// ─── GET /api/listings ───────────────────────────────────────────────
// Public: browse all listings with search, filter, pagination
router.get('/', async (req, res) => {
  try {
    const { search, category, type, page = 1, limit = 12 } = req.query;
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    let queryBuilder = supabase
      .from('listings')
      .select('*, profiles(name, school)', { count: 'exact' })
      .eq('status', 'active')
      .order('created_at', { ascending: false })
      .range(from, to);

    if (search) queryBuilder = queryBuilder.ilike('title', `%${search}%`);
    if (category && category !== 'All') queryBuilder = queryBuilder.eq('category', category);
    if (type) queryBuilder = queryBuilder.eq('type', type);

    const { data, error, count } = await queryBuilder;
    if (error) return res.status(400).json({ error: error.message });

    res.json({ listings: data, total: count, page: Number(page), limit: Number(limit) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/listings/my ────────────────────────────────────────────
// Auth: get current user's listings
router.get('/my', authenticate, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) return res.status(400).json({ error: error.message });
    res.json({ listings: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/listings/:id ───────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('listings')
      .select('*, profiles(id, name, school)')
      .eq('id', req.params.id)
      .single();

    if (error || !data) return res.status(404).json({ error: 'Listing not found' });
    res.json({ listing: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/listings ──────────────────────────────────────────────
router.post(
  '/',
  authenticate,
  upload.single('image'),
  [
    body('title').notEmpty().withMessage('Title is required'),
    body('category').isIn(['Books', 'Electronics', 'Uniform', 'Supplies', 'Other']).withMessage('Invalid category'),
    body('type').isIn(['sale', 'trade', 'both']).withMessage('Invalid type'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    try {
      const { title, description, price, category, type } = req.body;

      const { data, error } = await supabase.from('listings').insert([{
        title,
        description,
        price: type === 'trade' ? null : Number(price),
        category,
        type,
        image_url: req.file?.path || null,
        cloudinary_public_id: req.file?.filename || null,
        user_id: req.user.id,
        status: 'active',
      }]).select().single();

      if (error) return res.status(400).json({ error: error.message });
      res.status(201).json({ listing: data });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// ─── PATCH /api/listings/:id ─────────────────────────────────────────
router.patch('/:id', authenticate, upload.single('image'), async (req, res) => {
  try {
    // Check ownership
    const { data: existing } = await supabase.from('listings').select('user_id, cloudinary_public_id').eq('id', req.params.id).single();
    if (!existing) return res.status(404).json({ error: 'Listing not found' });
    if (existing.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    const { title, description, price, category, type } = req.body;
    const updates = { title, description, category, type, updated_at: new Date().toISOString() };
    if (type !== 'trade') updates.price = Number(price);

    // If new image uploaded, delete old one from Cloudinary
    if (req.file) {
      if (existing.cloudinary_public_id) await cloudinary.uploader.destroy(existing.cloudinary_public_id);
      updates.image_url = req.file.path;
      updates.cloudinary_public_id = req.file.filename;
    }

    const { data, error } = await supabase.from('listings').update(updates).eq('id', req.params.id).select().single();
    if (error) return res.status(400).json({ error: error.message });
    res.json({ listing: data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE /api/listings/:id ────────────────────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { data: existing } = await supabase.from('listings').select('user_id, cloudinary_public_id').eq('id', req.params.id).single();
    if (!existing) return res.status(404).json({ error: 'Listing not found' });
    if (existing.user_id !== req.user.id) return res.status(403).json({ error: 'Not authorized' });

    // Delete image from Cloudinary
    if (existing.cloudinary_public_id) await cloudinary.uploader.destroy(existing.cloudinary_public_id);

    const { error } = await supabase.from('listings').delete().eq('id', req.params.id);
    if (error) return res.status(400).json({ error: error.message });
    res.json({ message: 'Listing deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
