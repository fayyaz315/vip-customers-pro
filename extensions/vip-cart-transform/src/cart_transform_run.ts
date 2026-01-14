// @ts-check

/*
A straightforward example of a function that updates a line item title and price for VIP customers.

The function reads the cart and checks if the customer is a VIP. For VIP customers,
each line item will be updated with a custom title and a discounted price of $50 off
the original price.
*/

/**
 * @typedef {import("../generated/api").Input} Input
 * @typedef {import("../generated/api").CartTransformRunResult} CartTransformRunResult
 * @typedef {import("../generated/api").Operation} Operation
 */

/**
 * @type {CartTransformRunResult}
 */
const NO_CHANGES = {
  operations: [],
};

/**
 * @param {Input} input
 * @returns {CartTransformRunResult}
 */
export function cartTransformRun(input) {
  const isVipCustomer = input.cart.buyerIdentity?.customer?.hasAnyTag ?? false;

  if (!isVipCustomer) {
    return NO_CHANGES;
  }

  const operations = input.cart.lines.reduce(
    /** @param {Operation[]} acc */
    (acc, cartLine) => {
      const updateOperation = buildVipUpdateOperation(cartLine);
      return [...acc, { lineUpdate: updateOperation }];
    },
    []
  );

  return operations.length > 0 ? { operations } : NO_CHANGES;
}

/**
 * @param {Input['cart']['lines'][number]} cartLine
 */
function buildVipUpdateOperation(
  { id: cartLineId, cost }
) {
  return {
    cartLineId,
    title: "VIP Exclusive",
    price: {
      adjustment: {
        fixedPricePerUnit: {
          amount: cost.amountPerQuantity.amount - 50.00,
        },
      },
    },
  };
}