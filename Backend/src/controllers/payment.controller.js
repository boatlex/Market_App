import crypto from 'crypto';
import { PromoPayment } from '../models/promoPayment.model.js';
import { getExpectedPromoAmountGhs } from '../config/promoPricing.js';

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;

// POST /api/payments/promo/initialize
export const initializePromoPayment = async (req, res) => {
  try {
    const { email, metadata } = req.body;
    const { listingType, promoTier, promoDays } = metadata || {};

    const expectedGhs = getExpectedPromoAmountGhs(listingType, promoTier, promoDays);
    if (!expectedGhs) {
      return res.status(400).json({ message: 'Invalid promo package or duration (minimum 7 days).' });
    }

    const payerEmail = email || req.user?.email;
    if (!payerEmail) {
      return res.status(400).json({ message: 'A valid email is required for Paystack checkout.' });
    }

    const reference = `PROMO_${listingType.toUpperCase()}_${Date.now()}_${crypto
      .randomBytes(4)
      .toString('hex')}`;

    const paystackRes = await fetch('https://paystack.co', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: payerEmail,
        amount: Math.round(expectedGhs * 100), // Convert GHS to pesewas
        currency: 'GHS',
        reference,
        callback_url: process.env.PAYSTACK_CALLBACK_URL, // Optional redirect URL
        metadata: {
          purpose: 'listing_promo',
          userId: String(req.user._id),
          listingType,
          promoTier,
          promoDays: Number(promoDays),
        },
      }),
    });

    const paystackData = await paystackRes.json();
    if (!paystackRes.ok || !paystackData.status) {
      return res.status(400).json({
        message: paystackData.message || 'Failed to initialize Paystack transaction.',
      });
    }

    await PromoPayment.create({
      user: req.user._id,
      reference,
      listingType,
      promoTier,
      promoDays: Number(promoDays),
      amountGhs: expectedGhs,
      status: 'pending',
    });

    return res.status(200).json({
      authorization_url: paystackData.data.authorization_url,
      access_code: paystackData.data.access_code,
      reference,
    });
  } catch (error) {
    console.error('Paystack initialize error:', error);
    return res.status(500).json({ message: 'Internal server error initializing payment.' });
  }
};

// GET /api/payments/promo/verify/:reference
export const verifyPromoPayment = async (req, res) => {
  try {
    const { reference } = req.params;
    const paymentRecord = await PromoPayment.findOne({ reference });

    if (!paymentRecord) {
      return res.status(404).json({ verified: false, message: 'Payment reference not found.' });
    }

    if (paymentRecord.status === 'success') {
      return res.status(200).json({
        verified: true,
        status: 'success',
        reference: paymentRecord.reference,
        promoTier: paymentRecord.promoTier,
        promoDays: paymentRecord.promoDays,
      });
    }

    const verifyRes = await fetch(
      `https://paystack.co{encodeURIComponent(reference)}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        },
      }
    );

    const verifyData = await verifyRes.json();
    const tx = verifyData?.data;

    const expectedPesewas = Math.round(paymentRecord.amountGhs * 100);
    const isPaid =
      verifyRes.ok &&
      verifyData.status &&
      tx?.status === 'success' &&
      tx?.currency === 'GHS' &&
      Number(tx?.amount) >= expectedPesewas;

    if (!isPaid) {
      return res.status(400).json({
        verified: false,
        status: tx?.status || 'failed',
        message: 'Payment has not been completed yet.',
      });
    }

    paymentRecord.status = 'success';
    paymentRecord.paidAt = tx.paid_at ? new Date(tx.paid_at) : new Date();
    await paymentRecord.save();

    return res.status(200).json({
      verified: true,
      status: 'success',
      reference: paymentRecord.reference,
      promoTier: paymentRecord.promoTier,
      promoDays: paymentRecord.promoDays,
    });
  } catch (error) {
    console.error('Paystack verify error:', error);
    return res.status(500).json({ verified: false, message: 'Error verifying payment.' });
  }
};

// POST /api/payments/webhook/paystack (Requires rawBody middleware)
export const handlePaystackWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    const rawBody = req.rawBody || JSON.stringify(req.body);

    const expectedHash = crypto
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(rawBody)
      .digest('hex');

    if (signature !== expectedHash) {
      return res.status(401).send('Invalid Paystack signature');
    }

    const event = req.body;
    if (event?.event === 'charge.success' && event?.data?.reference) {
      const { reference, amount, currency, paid_at } = event.data;
      const paymentRecord = await PromoPayment.findOne({ reference });

      if (
        paymentRecord &&
        paymentRecord.status !== 'success' &&
        currency === 'GHS' &&
        Number(amount) >= Math.round(paymentRecord.amountGhs * 100)
      ) {
        paymentRecord.status = 'success';
        paymentRecord.paidAt = paid_at ? new Date(paid_at) : new Date();
        await paymentRecord.save();
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error('Paystack webhook error:', error);
    return res.sendStatus(500);
  }
};
