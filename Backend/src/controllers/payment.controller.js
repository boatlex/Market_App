import crypto from 'crypto';
import axios from 'axios';
import { PromoPayment } from '../models/promoPayment.model.js';
import { getExpectedPromoAmountGhs } from '../config/promoPricing.js';
import { ENV } from '../config/env.js';

const PAYSTACK_SECRET_KEY = ENV.PAYSTACK_SECRET_KEY;

if (!PAYSTACK_SECRET_KEY) {
  throw new Error('Missing PAYSTACK_SECRET_KEY in environment variables');
}


// POST /api/payments/promo/initialize
export const initializePromoPayment = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized. Please log in to continue.' });
    }

    // 1. Destructure callbackUrl from req.body
    const { email, metadata, callbackUrl } = req.body;
    const resolvedCallback = callbackUrl || ENV.PAYSTACK_CALLBACK_URL;
    const { listingType, promoTier, promoDays } = metadata || {};

    if (!listingType || !promoTier || !promoDays) {
      return res.status(400).json({ message: 'Missing required promo metadata fields.' });
    }

    const expectedGhs = getExpectedPromoAmountGhs(listingType, promoTier, promoDays);
    if (!expectedGhs) {
      return res
        .status(400)
        .json({ message: 'Invalid promo package or duration (minimum 7 days).' });
    }

    const payerEmail = email || req.user?.email;
    if (!payerEmail) {
      return res.status(400).json({ message: 'A valid email is required for Paystack checkout.' });
    }

    const reference = `PROMO_${listingType.toUpperCase()}_${Date.now()}_${crypto
      .randomBytes(4)
      .toString('hex')}`;

    const paystackInitUrl = 'https://' + 'api.paystack.co/transaction/initialize';

    const response = await axios.post(
      paystackInitUrl,
      {
        email: payerEmail,
        amount: Math.round(expectedGhs * 100), // Convert GHS to pesewas
        currency: 'GHS',
        reference,
        // 2. Pass resolvedCallback instead of ENV.PAYSTACK_CALLBACK_URL
        ...(resolvedCallback && { callback_url: resolvedCallback }),
        metadata: {
          purpose: 'listing_promo',
          userId: String(req.user._id),
          listingType,
          promoTier,
          promoDays: Number(promoDays),
        },
      },
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const paystackData = response.data;
    if (!paystackData?.status) {
      return res.status(400).json({
        message: paystackData?.message || 'Failed to initialize Paystack transaction.',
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
    console.error('Paystack initialize error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      message: error.response?.data?.message || 'Internal server error initializing payment.',
    });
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

    // Constructed safely so the full api.paystack.co path is preserved
    const verifyUrl =
      'https://' + 'api.paystack.co/transaction/verify/' + encodeURIComponent(reference);

    const response = await axios.get(verifyUrl, {
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      },
    });

    const verifyData = response.data;
    const tx = verifyData?.data;

    const expectedPesewas = Math.round(paymentRecord.amountGhs * 100);
    const isPaid =
      verifyData?.status &&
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

    const updatedRecord =
      (await PromoPayment.findOneAndUpdate(
        { reference, status: { $ne: 'success' } },
        {
          $set: {
            status: 'success',
            paidAt: tx.paid_at ? new Date(tx.paid_at) : new Date(),
          },
        },
        { returnDocument: 'after' }
      )) || paymentRecord;

    return res.status(200).json({
      verified: true,
      status: 'success',
      reference: updatedRecord.reference,
      promoTier: updatedRecord.promoTier,
      promoDays: updatedRecord.promoDays,
    });
  } catch (error) {
    console.error('Paystack verify error:', error.response?.data || error.message);
    return res.status(error.response?.status || 500).json({
      verified: false,
      message: error.response?.data?.message || 'Error verifying payment.',
    });
  }
};


// POST /api/payments/webhook/paystack
export const handlePaystackWebhook = async (req, res) => {
  try {
    const signature = req.headers['x-paystack-signature'];
    if (!signature || !req.rawBody) {
      return res.status(401).send('Missing Paystack signature or raw payload');
    }

    const expectedHash = crypto
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(req.rawBody)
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
        await PromoPayment.findOneAndUpdate(
          { reference, status: { $ne: 'success' } },
          {
            $set: {
              status: 'success',
              paidAt: paid_at ? new Date(paid_at) : new Date(),
            },
          }
        );
      }
    }

    return res.sendStatus(200);
  } catch (error) {
    console.error('Paystack webhook error:', error);
    return res.sendStatus(500);
  }
};
