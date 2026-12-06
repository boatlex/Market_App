import express from 'express';
import { protectRoute } from "../controllers/auth.controller.js";
import {
  initializePromoPayment,
  verifyPromoPayment,
  handlePaystackWebhook,
} from '../controllers/payment.controller.js';

const router = express.Router();

router.post('/promo/initialize', protectRoute, initializePromoPayment);
router.get('/promo/verify/:reference', protectRoute, verifyPromoPayment);
router.post('/webhook/paystack', handlePaystackWebhook);

// GET /api/payments/promo/callback
router.get('/promo/callback', (req, res) => {
  const { reference, trxref } = req.query;
  const ref = encodeURIComponent(reference || trxref || '');
  return res.redirect(`market://payment-callback?reference=${ref}`);
});


export default router;
