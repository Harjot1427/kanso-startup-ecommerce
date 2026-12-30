import Product from '../models/Product.js';
import Order from '../models/Order.js';
import ApiError from '../utils/ApiError.js';

/**
 * Atomically decrements stock and increments soldCount per line item.
 * If any item fails due to concurrent stock depletion, previously reserved items
 * are immediately rolled back.
 */
export const reserveStockForItems = async (items) => {
  const reserved = [];

  try {
    for (const item of items) {
      const updated = await Product.findOneAndUpdate(
        {
          _id: item.product,
          isPublished: true,
          isArchived: false,
          stock: { $gte: item.quantity },
        },
        {
          $inc: {
            stock: -item.quantity,
            soldCount: item.quantity,
          },
        },
        { new: true }
      );

      if (!updated) {
        const current = await Product.findById(item.product).select('name stock').lean();
        const reason = !current
          ? 'Product is unavailable'
          : `Insufficient stock for "${current.name}" (available: ${current.stock})`;
        throw new ApiError(409, reason);
      }

      reserved.push({ product: item.product, quantity: item.quantity });
    }
    return reserved;
  } catch (err) {
    // Roll back any partial reservations
    for (const r of reserved) {
      await Product.updateOne(
        { _id: r.product },
        { $inc: { stock: r.quantity, soldCount: -r.quantity } }
      );
    }
    throw err;
  }
};

export const rollbackReservedStock = async (reservedItems) => {
  for (const r of reservedItems) {
    await Product.updateOne(
      { _id: r.product },
      { $inc: { stock: r.quantity, soldCount: -r.quantity } }
    );
  }
};

/**
 * Atomically restores stock for a cancelled order once and only once.
 */
export const restoreStockForOrder = async (orderId) => {
  const guardedOrder = await Order.findOneAndUpdate(
    { _id: orderId, stockRestored: false },
    { $set: { stockRestored: true } },
    { new: true }
  );

  if (!guardedOrder) {
    return false;
  }

  for (const item of guardedOrder.items) {
    await Product.updateOne(
      { _id: item.product },
      [
        {
          $set: {
            stock: { $add: ['$stock', item.quantity] },
            soldCount: {
              $max: [0, { $subtract: ['$soldCount', item.quantity] }],
            },
          },
        },
      ]
    );
  }

  return true;
};
