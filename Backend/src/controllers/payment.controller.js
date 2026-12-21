import crypto from 'crypto';
import axios from 'axios';
import { PromoPayment } from '../models/promoPayment.model.js';
import { getExpectedPromoAmountGhs } from '../config/promoPricing.js';
import { ENV } from '../config/env.js';
import {
  assertUserWithinListingLimit,
  getUserListingQuotaSummary,
} from '../services/promoLimit.service.js';


const PAYSTACK_SECRET_KEY = ENV.PAYSTACK_SECRET_KEY;

if (!PAYSTACK_SECRET_KEY) {
  throw new Error('Missing PAYSTACK_SECRET_KEY in environment variables');
}


// POST /api/payments/promo/initialize
// export const initializePromoPayment = async (req, res) => {
//   try {
//     if (!req.user?._id) {
//       return res.status(401).json({ message: 'Unauthorized. Please log in to continue.' });
//     }

//     // 1. Destructure callbackUrl from req.body
//     const { email, metadata, callbackUrl } = req.body;
//     const resolvedCallback = callbackUrl || ENV.PAYSTACK_CALLBACK_URL;
//     const { listingType, promoTier, promoDays } = metadata || {};

//     if (!listingType || !promoTier || !promoDays) {
//       return res.status(400).json({ message: 'Missing required promo metadata fields.' });
//     }

//     const expectedGhs = getExpectedPromoAmountGhs(listingType, promoTier, promoDays);
//     if (!expectedGhs) {
//       return res
//         .status(400)
//         .json({ message: 'Invalid promo package or duration (minimum 7 days).' });
//     }

//     const payerEmail = email || req.user?.email;
//     if (!payerEmail) {
//       return res.status(400).json({ message: 'A valid email is required for Paystack checkout.' });
//     }

//     const reference = `PROMO_${listingType.toUpperCase()}_${Date.now()}_${crypto
//       .randomBytes(4)
//       .toString('hex')}`;

//     const paystackInitUrl = 'https://' + 'api.paystack.co/transaction/initialize';

//     const response = await axios.post(
//       paystackInitUrl,
//       {
//         email: payerEmail,
//         amount: Math.round(expectedGhs * 100), // Convert GHS to pesewas
//         currency: 'GHS',
//         reference,
//         // 2. Pass resolvedCallback instead of ENV.PAYSTACK_CALLBACK_URL
//         ...(resolvedCallback && { callback_url: resolvedCallback }),
//         metadata: {
//           purpose: 'listing_promo',
//           userId: String(req.user._id),
//           listingType,
//           promoTier,
//           promoDays: Number(promoDays),
//         },
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
//           'Content-Type': 'application/json',
//         },
//       }
//     );

//     const paystackData = response.data;
//     if (!paystackData?.status) {
//       return res.status(400).json({
//         message: paystackData?.message || 'Failed to initialize Paystack transaction.',
//       });
//     }

//     await PromoPayment.create({
//       user: req.user._id,
//       reference,
//       listingType,
//       promoTier,
//       promoDays: Number(promoDays),
//       amountGhs: expectedGhs,
//       status: 'pending',
//     });

//     return res.status(200).json({
//       authorization_url: paystackData.data.authorization_url,
//       access_code: paystackData.data.access_code,
//       reference,
//     });
//   } catch (error) {
//     console.error('Paystack initialize error:', error.response?.data || error.message);
//     return res.status(error.response?.status || 500).json({
//       message: error.response?.data?.message || 'Internal server error initializing payment.',
//     });
//   }
// };
// POST /api/payments/promo/initialize
export const initializePromoPayment = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized. Please log in to continue.' });
    }

    // 1. Destructure callbackUrl and metadata from req.body
    const { email, metadata, callbackUrl } = req.body;
    const resolvedCallback = callbackUrl || ENV.PAYSTACK_CALLBACK_URL;
    const { listingType, promoTier, promoDays, category, excludeListingId } = metadata || {};

    if (!listingType || !promoTier || !promoDays) {
      return res.status(400).json({ message: 'Missing required promo metadata fields.' });
    }

    if (listingType === 'product' && !category) {
      return res.status(400).json({
        message: 'Product category is required to validate promo posting limits.',
      });
    }

    const expectedGhs = getExpectedPromoAmountGhs(listingType, promoTier, promoDays);
    if (!expectedGhs) {
      return res
        .status(400)
        .json({ message: 'Invalid promo package or duration (minimum 7 days).' });
    }

    // 2. Enforce tier/duration limits BEFORE calling Paystack
    if (['product', 'job', 'service', 'seekJob'].includes(listingType)) {
      await assertUserWithinListingLimit({
        userId: req.user._id,
        userRole: req.user?.role,
        listingType,
        category: category || '',
        promoTier,
        promoDays: Number(promoDays),
        excludeListingId: excludeListingId || null,
      });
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
        ...(resolvedCallback && { callback_url: resolvedCallback }),
        metadata: {
          purpose: 'listing_promo',
          userId: String(req.user._id),
          listingType,
          category: category || '',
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
    if (error.statusCode === 403) {
      return res.status(403).json({
        message: error.message,
        code: error.code,
        meta: error.meta,
      });
    }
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


// Payment Quota

export const getPromoQuota = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized. Please log in to continue.' });
    }

    const { listingType, category = '', excludeListingId = '' } = req.query;

    if (!listingType || !['product', 'job', 'service', 'seekJob'].includes(String(listingType))) {
      return res.status(400).json({
        message: 'Valid listingType query parameter is required (product, job, service, seekJob).',
      });
    }

    if (listingType === 'product' && !String(category).trim()) {
      return res.status(400).json({
        message: 'Category query parameter is required when checking product quota.',
      });
    }

    const quota = await getUserListingQuotaSummary({
      userId: req.user._id,
      userRole: req.user?.role,
      listingType: String(listingType),
      category: String(category),
      excludeListingId: excludeListingId ? String(excludeListingId) : null,
    });

    return res.status(200).json(quota);
  } catch (error) {
    console.error('Error fetching promo quota:', error);
    return res.status(error.statusCode || 500).json({
      message: error.message || 'Failed to fetch promo quota.',
    });
  }
};


// GET /api/payments/promo/unconsumed?listingType=product
export const getUnconsumedPromoPayments = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: 'Unauthorized. Please log in to continue.' });
    }

    const { listingType } = req.query;
    const validTypes = ['product', 'job', 'service', 'seekJob', 'advert'];

    if (listingType && !validTypes.includes(String(listingType))) {
      return res.status(400).json({ message: 'Invalid listingType query parameter.' });
    }

    const query = {
      user: req.user._id,
      status: 'success',
      isConsumed: false,
      ...(listingType && { listingType: String(listingType) }),
    };

    const credits = await PromoPayment.find(query)
      .select('reference listingType promoTier promoDays amountGhs paidAt createdAt')
      .sort({ paidAt: -1, createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      hasUnconsumed: credits.length > 0,
      latestCredit: credits[0] || null,
      credits,
    });
  } catch (error) {
    console.error('Error fetching unconsumed promo payments:', error);
    return res.status(500).json({
      message: 'Failed to retrieve unused promo credits.',
    });
  }
};
// GET /api/payments/admin/promo-history?page=1&limit=20&status=success&listingType=product&search=PROMO_
// export const adminGetPromoPayments = async (req, res) => {
//   try {
//     if (req.user?.role !== 'admin') {
//       return res.status(403).json({ success: false, message: 'Admin access required.' });
//     }

//     const {
//       page = 1,
//       limit = 20,
//       status,
//       listingType,
//       promoTier,
//       isConsumed,
//       search,
//     } = req.query;

//     const parsedPage = Math.max(1, Number(page) || 1);
//     const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 20));
//     const skip = (parsedPage - 1) * parsedLimit;

//     const filter = {};

//     if (status && ['pending', 'success', 'failed'].includes(String(status))) {
//       filter.status = String(status);
//     }

//     if (
//       listingType &&
//       ['product', 'job', 'service', 'seekJob', 'advert'].includes(String(listingType))
//     ) {
//       filter.listingType = String(listingType);
//     }

//     if (promoTier && ['regular', 'premium'].includes(String(promoTier))) {
//       filter.promoTier = String(promoTier);
//     }

//     if (isConsumed === 'true' || isConsumed === 'false') {
//       filter.isConsumed = isConsumed === 'true';
//     }

//     if (search && String(search).trim()) {
//       const term = String(search).trim();
//       const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

//       // Find matching users by name or email so admins can search by customer too
//       const matchingUsers = await User.find({
//         $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
//       })
//         .select('_id')
//         .lean();

//       const userIds = matchingUsers.map((u) => u._id);

//       filter.$or = [
//         { reference: regex },
//         ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
//       ];
//     }

//     const [payments, totalCount, summaryAgg] = await Promise.all([
//       PromoPayment.find(filter)
//         .populate('user', 'firstName lastName email phoneNumber profilePicture')
//         .populate('consumedListingId', 'name title businessName professionalHeadline images jobImage imageUrl')
//         .sort({ createdAt: -1 })
//         .skip(skip)
//         .limit(parsedLimit)
//         .lean(),
//       PromoPayment.countDocuments(filter),
//       PromoPayment.aggregate([
//         {
//           $group: {
//             _id: null,
//             totalRevenueGhs: {
//               $sum: { $cond: [{ $eq: ['$status', 'success'] }, '$amountGhs', 0] },
//             },
//             successfulCount: {
//               $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] },
//             },
//             pendingCount: {
//               $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
//             },
//             unconsumedPaidCount: {
//               $sum: {
//                 $cond: [
//                   { $and: [{ $eq: ['$status', 'success'] }, { $eq: ['$isConsumed', false] }] },
//                   1,
//                   0,
//                 ],
//               },
//             },
//           },
//         },
//       ]),
//     ]);

//     const summary = summaryAgg[0] || {
//       totalRevenueGhs: 0,
//       successfulCount: 0,
//       pendingCount: 0,
//       unconsumedPaidCount: 0,
//     };

//     return res.status(200).json({
//       success: true,
//       payments,
//       summary,
//       pagination: {
//         page: parsedPage,
//         limit: parsedLimit,
//         totalCount,
//         totalPages: Math.ceil(totalCount / parsedLimit) || 1,
//       },
//     });
//   } catch (error) {
//     console.error('Admin promo payment history error:', error);
//     return res.status(500).json({
//       success: false,
//       message: 'Failed to load promo payment history.',
//     });
//   }
// };

// GET /api/payments/admin/promo-history?page=1&limit=20&status=success&listingType=advert&search=PROMO_
export const adminGetPromoPayments = async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }

    const {
      page = 1,
      limit = 20,
      status,
      listingType,
      promoTier,
      isConsumed,
      search,
    } = req.query;

    const parsedPage = Math.max(1, Number(page) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (parsedPage - 1) * parsedLimit;

    const filter = {};
    const summaryMatch = {};

    if (status && ['pending', 'success', 'failed'].includes(String(status))) {
      filter.status = String(status);
    }

    if (
      listingType &&
      ['product', 'job', 'service', 'seekJob', 'advert'].includes(String(listingType))
    ) {
      filter.listingType = String(listingType);
      summaryMatch.listingType = String(listingType); // Scope KPI summary to selected listingType (e.g. 'advert')
    }

    if (promoTier && ['regular', 'premium'].includes(String(promoTier))) {
      filter.promoTier = String(promoTier);
      summaryMatch.promoTier = String(promoTier);
    }

    if (isConsumed === 'true' || isConsumed === 'false') {
      filter.isConsumed = isConsumed === 'true';
    }

    if (search && String(search).trim()) {
      const term = String(search).trim();
      const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

      const matchingUsers = await User.find({
        $or: [{ firstName: regex }, { lastName: regex }, { email: regex }],
      })
        .select('_id')
        .lean();

      const userIds = matchingUsers.map((u) => u._id);

      filter.$or = [
        { reference: regex },
        ...(userIds.length > 0 ? [{ user: { $in: userIds } }] : []),
      ];
    }

    const [payments, totalCount, summaryAgg] = await Promise.all([
      PromoPayment.find(filter)
        .populate('user', 'firstName lastName email phoneNumber profilePicture')
        .populate(
          'consumedListingId',
          'name title businessName professionalHeadline images jobImage imageUrl isActive clicks expiresAt'
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      PromoPayment.countDocuments(filter),
      PromoPayment.aggregate([
        ...(Object.keys(summaryMatch).length > 0 ? [{ $match: summaryMatch }] : []),
        {
          $group: {
            _id: null,
            totalRevenueGhs: {
              $sum: { $cond: [{ $eq: ['$status', 'success'] }, '$amountGhs', 0] },
            },
            successfulCount: {
              $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] },
            },
            pendingCount: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            unconsumedPaidCount: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$status', 'success'] }, { $eq: ['$isConsumed', false] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const totalPages = Math.ceil(totalCount / parsedLimit) || 1;
    const summary = summaryAgg[0] || {
      totalRevenueGhs: 0,
      successfulCount: 0,
      pendingCount: 0,
      unconsumedPaidCount: 0,
    };

    return res.status(200).json({
      success: true,
      payments,
      summary,
      pagination: {
        currentPage: parsedPage,
        page: parsedPage,
        limit: parsedLimit,
        totalItems: totalCount,
        totalCount,
        totalPages,
        hasNextPage: parsedPage < totalPages,
      },
    });
  } catch (error) {
    console.error('Admin promo payment history error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load promo payment history.',
    });
  }
};

// GET /api/payments/promo/my-history?page=1&limit=15&status=all&listingType=all
export const getMyPromoPayments = async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ success: false, message: 'Unauthorized. Please log in.' });
    }

    const { page = 1, limit = 15, status, listingType } = req.query;
    const parsedPage = Math.max(1, Number(page) || 1);
    const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (parsedPage - 1) * parsedLimit;

    const filter = { user: req.user._id };

    if (status && ['pending', 'success', 'failed'].includes(String(status))) {
      filter.status = String(status);
    }

    if (
      listingType &&
      ['product', 'job', 'service', 'seekJob', 'advert'].includes(String(listingType))
    ) {
      filter.listingType = String(listingType);
    }

    const [payments, totalCount, summaryAgg] = await Promise.all([
      PromoPayment.find(filter)
        .populate(
          'consumedListingId',
          'name title businessName professionalHeadline images jobImage imageUrl'
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      PromoPayment.countDocuments(filter),
      PromoPayment.aggregate([
        { $match: { user: req.user._id } },
        {
          $group: {
            _id: null,
            totalSpentGhs: {
              $sum: { $cond: [{ $eq: ['$status', 'success'] }, '$amountGhs', 0] },
            },
            paidCount: {
              $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] },
            },
            unusedCreditsCount: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ['$status', 'success'] }, { $eq: ['$isConsumed', false] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const totalPages = Math.ceil(totalCount / parsedLimit) || 1;
    const summary = summaryAgg[0] || {
      totalSpentGhs: 0,
      paidCount: 0,
      unusedCreditsCount: 0,
    };

    return res.status(200).json({
      success: true,
      payments,
      summary,
      pagination: {
        currentPage: parsedPage,
        limit: parsedLimit,
        totalItems: totalCount,
        totalPages,
        hasNextPage: parsedPage < totalPages,
      },
    });
  } catch (error) {
    console.error('User promo payment history error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load your payment history.',
    });
  }
};
