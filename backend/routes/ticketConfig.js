import express from 'express';
import { requireAdmin } from '../middleware/auth.js';
import { ConfigTicket } from '../models/ConfigTicket.js';
import { imprimirTicketSilencioso } from '../services/imprimirTicketLocal.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    res.json(await ConfigTicket.get());
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/imprimir', async (req, res) => {
  try {
    res.json(imprimirTicketSilencioso(req.body?.html));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.put('/', requireAdmin, async (req, res) => {
  try {
    res.json(await ConfigTicket.guardar(req.body, req.user));
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

export default router;
