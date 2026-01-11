import express from 'express';
import Note from '../models/Note.js';
import User from '../models/User.js';
import { summarize } from '../services/aiService.js';
import protect from '../middleware/authMiddleware.js';
import hasNoteAccess from '../utils/hasNoteAccess.js';

const router = express.Router();

/* ============================
   GET MY OWN NOTES
============================ */
router.get('/', protect, async (req, res) => {
  try {
    const notes = await Note.find({ user: req.userId })
      .sort({ createdAt: -1 });

    res.json(notes);
  } catch {
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

/* ============================
   GET SHARED NOTES
============================ */
router.get('/shared', protect, async (req, res) => {
  try {
    const notes = await Note.find({
      sharedWith: req.userId
    }).sort({ createdAt: -1 });

    res.json(notes);
  } catch {
    res.status(500).json({ error: 'Failed to fetch shared notes' });
  }
});

/* ============================
   CREATE NOTE
============================ */
router.post('/', protect, async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !content)
      return res.status(400).json({ error: 'Title and content required' });

    const summary = await summarize(content);

    const note = await Note.create({
      user: req.userId,
      title: title.trim(),
      content: content.trim(),
      summary,
      isFavorite: false,
      viewCount: 0,
      sharedWith: []
    });

    res.status(201).json(note);
  } catch {
    res.status(500).json({ error: 'Failed to create note' });
  }
});

/* ============================
   GET SINGLE NOTE (OWNER / SHARED)
============================ */
router.get('/:id', protect, async (req, res) => {
  const note = await Note.findById(req.params.id);

  if (!note)
    return res.status(404).json({ error: 'Note not found' });

  if (!hasNoteAccess(note, req.userId))
    return res.status(403).json({ error: 'Access denied' });

  note.viewCount += 1;
  note.lastAccessed = new Date();
  await note.save();

  res.json(note);
});

/* ============================
   UPDATE NOTE (OWNER / SHARED)
============================ */
router.put('/:id', protect, async (req, res) => {
  const note = await Note.findById(req.params.id);

  if (!note)
    return res.status(404).json({ error: 'Note not found' });

  if (!hasNoteAccess(note, req.userId))
    return res.status(403).json({ error: 'Access denied' });

  const { title, content } = req.body;

  note.title = title.trim();
  note.content = content.trim();
  note.summary = await summarize(content);

  await note.save();
  res.json(note);
});

/* ============================
   DELETE NOTE (ONLY OWNER)
============================ */
router.delete('/:id', protect, async (req, res) => {
  const note = await Note.findById(req.params.id);

  if (!note)
    return res.status(404).json({ error: 'Note not found' });

  if (note.user.toString() !== req.userId)
    return res.status(403).json({ error: 'Only owner can delete note' });

  await note.deleteOne();
  res.json({ message: 'Note deleted successfully' });
});

/* ============================
   ⭐ TOGGLE FAVORITE (OWNER / SHARED)
============================ */
router.patch('/:id/favorite', protect, async (req, res) => {
  const note = await Note.findById(req.params.id);

  if (!note)
    return res.status(404).json({ error: 'Note not found' });

  if (!hasNoteAccess(note, req.userId))
    return res.status(403).json({ error: 'Access denied' });

  note.isFavorite = !note.isFavorite;
  await note.save();

  res.json(note);
});

/* ============================
   📤 SHARE NOTE
============================ */
router.post('/:id/share', protect, async (req, res) => {
  const { email } = req.body;

  if (!email)
    return res.status(400).json({ message: 'Email required' });

  const note = await Note.findById(req.params.id);
  if (!note)
    return res.status(404).json({ message: 'Note not found' });

  if (note.user.toString() !== req.userId)
    return res.status(403).json({ message: 'Only owner can share' });

  const user = await User.findOne({ email });
  if (!user)
    return res.status(404).json({ message: 'User not found' });

  if (note.sharedWith.includes(user._id))
    return res.status(400).json({ message: 'Already shared' });

  note.sharedWith.push(user._id);
  await note.save();

  res.json({ message: 'Note shared successfully' });
});

export default router;
