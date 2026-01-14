# VIP Cart Transform - Shopify Function

**Author:** Fayyaz Ahmed  
**Date:** January 14, 2026  
**Technology:** Shopify Functions - Cart Transform API  
**Language:** JavaScript

---

## Overview

This Shopify Function automatically applies VIP customer benefits at checkout by:
1. **Updating product titles** to "VIP Exclusive" for all cart items
2. **Applying a $50 discount** on each product's price

The function activates when a customer has the "VIP" tag associated with their account.

---

## How It Works

### Customer Flow
1. A customer with the "VIP" tag adds items to their cart
2. The Cart Transform function runs automatically
3. Each cart line item gets:
   - Title changed to "VIP Exclusive"
   - Price reduced by $50.00
4. Customer sees the transformed cart at checkout

### Technical Flow
```
Customer with "VIP" tag → Cart created → Function triggered → 
Check VIP status → Transform each line item → Return updated cart
```

---

## Prerequisites

- Shopify Partner account
- Shopify CLI installed (`@shopify/cli`)
- Node.js 20.10 or higher
- A Shopify development store

---

## Installation

### Step 1: Create the Shopify App (if not already created)

```bash
shopify app init
```

Follow the prompts to name your app.

### Step 2: Generate the Cart Transform Extension

Navigate to your app directory and run:

```bash
shopify app generate extension --template cart_transform --flavor vanilla-js --name vip-cart-transform
```

This creates the extension structure:
```
extensions/
  vip-cart-transform/
    src/
      run.js          # Function logic
      run.graphql     # Input query
    shopify.extension.toml
```

---

## Implementation

### File 1: `src/run.graphql`

This GraphQL query fetches the necessary cart data:

```graphql
query Input {
  cart {
    lines {
      id
      quantity
      cost {
        amountPerQuantity {
          amount
        }
      }
      merchandise {
        __typename
        ... on ProductVariant {
          product {
            title
          }
        }
        ... on CustomProduct {
          title
        }
      }
    }
    buyerIdentity {
      customer {
        id
        hasAnyTag(tags: ["VIP"])
      }
    }
  }
}
```

**Key Fields:**
- `cart.lines`: All items in the cart
- `cost.amountPerQuantity.amount`: Original price per item
- `hasAnyTag(tags: ["VIP"])`: Boolean check for VIP status

---

### File 2: `src/run.js`

The main function logic:

```javascript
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
function buildVipUpdateOperation({ id: cartLineId, cost }) {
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
```

---

## Code Explanation

### 1. VIP Customer Check
```javascript
const isVipCustomer = input.cart.buyerIdentity?.customer?.hasAnyTag ?? false;
```
- Uses optional chaining (`?.`) for safe property access
- Returns `false` if customer is not logged in or doesn't have VIP tag

### 2. Early Return Pattern
```javascript
if (!isVipCustomer) {
  return NO_CHANGES;
}
```
- If customer is not VIP, returns empty operations array
- No cart modifications occur

### 3. Transform Each Line Item
```javascript
const operations = input.cart.lines.reduce(
  (acc, cartLine) => {
    const updateOperation = buildVipUpdateOperation(cartLine);
    return [...acc, { lineUpdate: updateOperation }];
  },
  []
);
```
- Uses `reduce()` to build an array of update operations
- Each cart line gets transformed individually

### 4. Build Update Operation
```javascript
function buildVipUpdateOperation({ id: cartLineId, cost }) {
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
```
- Destructures `id` and `cost` from cart line
- Sets new title as "VIP Exclusive"
- Calculates new price by subtracting $50 from original amount

---

## Testing the Function

### Step 1: Build the Function

```bash
cd extensions/vip-cart-transform
shopify app function build
```

### Step 2: Test with Sample Input

Create a test file `input.json`:

```json
{
  "cart": {
    "lines": [
      {
        "id": "gid://shopify/CartLine/1",
        "quantity": 1,
        "cost": {
          "amountPerQuantity": {
            "amount": "749.95"
          }
        },
        "merchandise": {
          "__typename": "ProductVariant",
          "product": {
            "title": "The Collection Snowboard: Liquid"
          }
        }
      }
    ],
    "buyerIdentity": {
      "customer": {
        "id": "gid://shopify/Customer/123",
        "hasAnyTag": true
      }
    }
  }
}
```

Run the function:

```bash
shopify app function run --input=input.json --export=run
```

**Expected Output:**

```json
{
  "operations": [
    {
      "lineUpdate": {
        "cartLineId": "gid://shopify/CartLine/1",
        "title": "VIP Exclusive",
        "price": {
          "adjustment": {
            "fixedPricePerUnit": {
              "amount": 699.95
            }
          }
        }
      }
    }
  ]
}
```

---

## Deployment

### Step 1: Start Development Server

```bash
cd your-app-directory
shopify app dev
```

### Step 2: Deploy to Shopify

```bash
shopify app deploy
```

### Step 3: Activate in Partner Dashboard

1. Go to your app in the Shopify Partner Dashboard
2. Navigate to the Cart Transform section
3. Enable the `vip-cart-transform` function
4. Test on your development store

---

## Customization Options

### Change Discount Amount

Modify line 58 in `src/run.js`:

```javascript
amount: cost.amountPerQuantity.amount - 75.00, // Change to $75 discount
```

### Change Title Text

Modify line 56 in `src/run.js`:

```javascript
title: "VIP Member Exclusive", // Custom title
```

### Use Different Customer Tag

Modify the GraphQL query in `src/run.graphql`:

```graphql
hasAnyTag(tags: ["PREMIUM", "GOLD"]) # Check for multiple tags
```

### Apply Percentage Discount

Replace the `fixedPricePerUnit` with `percentageDecrease`:

```javascript
price: {
  adjustment: {
    percentageDecrease: {
      value: 10.0 // 10% discount
    }
  }
}
```

---

## Important Notes

### Price Calculation
- The discount is applied **per unit**, not per line item
- If quantity is 2, each unit gets $50 off (total $100 discount)
- Ensure products have sufficient margin to support the discount

### Customer Tag Management
- VIP tags must be added manually in Shopify Admin
- Navigate to: Customers → Select customer → Tags → Add "VIP"
- Tags are case-sensitive

### Function Limitations
- Cart Transform functions are **pure** - no network calls allowed
- Cannot access current date/time
- Cannot generate random values
- All data must come from the input query

---

## Troubleshooting

### Function Not Triggering

**Check:**
1. Is the function deployed and activated in Partner Dashboard?
2. Does the customer have the "VIP" tag (case-sensitive)?
3. Is the customer logged in during checkout?

### Incorrect Discount Amount

**Verify:**
1. Check the `amount` calculation in `buildVipUpdateOperation()`
2. Ensure `cost.amountPerQuantity.amount` is a number
3. Test with different product prices

### Build Errors

**Solutions:**
```bash
# Clear cache and rebuild
shopify app function build --reset

# Check Node.js version
node --version # Should be 20.10+

# Reinstall dependencies
rm -rf node_modules
npm install
```

---

## Sample Test Cases

### Test Case 1: VIP Customer with Single Item

**Input:**
```json
{
  "cart": {
    "lines": [
      {
        "id": "gid://shopify/CartLine/1",
        "quantity": 1,
        "cost": { "amountPerQuantity": { "amount": "100.00" } },
        "merchandise": {
          "__typename": "ProductVariant",
          "product": { "title": "Test Product" }
        }
      }
    ],
    "buyerIdentity": {
      "customer": {
        "id": "gid://shopify/Customer/1",
        "hasAnyTag": true
      }
    }
  }
}
```

**Expected Output:**
- Title: "VIP Exclusive"
- Price: $50.00

### Test Case 2: Non-VIP Customer

**Input:**
```json
{
  "cart": {
    "lines": [
      {
        "id": "gid://shopify/CartLine/1",
        "quantity": 1,
        "cost": { "amountPerQuantity": { "amount": "100.00" } },
        "merchandise": {
          "__typename": "ProductVariant",
          "product": { "title": "Test Product" }
        }
      }
    ],
    "buyerIdentity": {
      "customer": {
        "id": "gid://shopify/Customer/2",
        "hasAnyTag": false
      }
    }
  }
}
```

**Expected Output:**
- No changes (empty operations array)

---

## Resources

- [Shopify Functions Documentation](https://shopify.dev/docs/api/functions)
- [Cart Transform API Reference](https://shopify.dev/docs/api/functions/reference/cart-transform)
- [Shopify CLI Documentation](https://shopify.dev/docs/apps/tools/cli)
- [GraphQL Input Query Guide](https://shopify.dev/docs/api/functions/input-output)

---

## License

This implementation is provided as-is for educational and commercial use.

---

**Created by:** Fayyaz Ahmed  
**GitHub:** https://github.com/fayyaz315
**Contact:** fayyazraza@gmail.com

---

## Changelog

### Version 1.0.0 (January 14, 2026)
- Initial implementation
- VIP tag-based customer identification
- $50 flat discount per unit
- "VIP Exclusive" title transformation
- JavaScript implementation with TypeScript type definitions

---

*This documentation covers the complete implementation of a VIP customer cart transformation function using Shopify's Cart Transform API. The code is production-ready and follows Shopify's best practices for function development.*

# Shopify App Template - React Router

This is a template for building a [Shopify app](https://shopify.dev/docs/apps/getting-started) using [React Router](https://reactrouter.com/). It was forked from the [Shopify Remix app template](https://github.com/Shopify/shopify-app-template-remix) and converted to React Router.

Rather than cloning this repo, follow the [Quick Start steps](https://github.com/Shopify/shopify-app-template-react-router#quick-start).

Visit the [`shopify.dev` documentation](https://shopify.dev/docs/api/shopify-app-react-router) for more details on the React Router app package.

## Upgrading from Remix

If you have an existing Remix app that you want to upgrade to React Router, please follow the [upgrade guide](https://github.com/Shopify/shopify-app-template-react-router/wiki/Upgrading-from-Remix). Otherwise, please follow the quick start guide below.

## Quick start

### Prerequisites

Before you begin, you'll need to [download and install the Shopify CLI](https://shopify.dev/docs/apps/tools/cli/getting-started) if you haven't already.

### Setup

```shell
shopify app init --template=https://github.com/Shopify/shopify-app-template-react-router
```

### Local Development

```shell
shopify app dev
```

Press P to open the URL to your app. Once you click install, you can start development.

Local development is powered by [the Shopify CLI](https://shopify.dev/docs/apps/tools/cli). It logs into your account, connects to an app, provides environment variables, updates remote config, creates a tunnel and provides commands to generate extensions.

### Authenticating and querying data

To authenticate and query data you can use the `shopify` const that is exported from `/app/shopify.server.js`:

```js
export async function loader({ request }) {
  const { admin } = await shopify.authenticate.admin(request);

  const response = await admin.graphql(`
    {
      products(first: 25) {
        nodes {
          title
          description
        }
      }
    }`);

  const {
    data: {
      products: { nodes },
    },
  } = await response.json();

  return nodes;
}
```

This template comes pre-configured with examples of:

1. Setting up your Shopify app in [/app/shopify.server.ts](https://github.com/Shopify/shopify-app-template-react-router/blob/main/app/shopify.server.ts)
2. Querying data using Graphql. Please see: [/app/routes/app.\_index.tsx](https://github.com/Shopify/shopify-app-template-react-router/blob/main/app/routes/app._index.tsx).
3. Responding to webhooks. Please see [/app/routes/webhooks.tsx](https://github.com/Shopify/shopify-app-template-react-router/blob/main/app/routes/webhooks.app.uninstalled.tsx).

Please read the [documentation for @shopify/shopify-app-react-router](https://shopify.dev/docs/api/shopify-app-react-router) to see what other API's are available.

## Shopify Dev MCP

This template is configured with the Shopify Dev MCP. This instructs [Cursor](https://cursor.com/), [GitHub Copilot](https://github.com/features/copilot) and [Claude Code](https://claude.com/product/claude-code) and [Google Gemini CLI](https://github.com/google-gemini/gemini-cli) to use the Shopify Dev MCP.

For more information on the Shopify Dev MCP please read [the documentation](https://shopify.dev/docs/apps/build/devmcp).

## Deployment

### Application Storage

This template uses [Prisma](https://www.prisma.io/) to store session data, by default using an [SQLite](https://www.sqlite.org/index.html) database.
The database is defined as a Prisma schema in `prisma/schema.prisma`.

This use of SQLite works in production if your app runs as a single instance.
The database that works best for you depends on the data your app needs and how it is queried.
Here’s a short list of databases providers that provide a free tier to get started:

| Database   | Type             | Hosters                                                                                                                                                                                                                                    |
| ---------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| MySQL      | SQL              | [Digital Ocean](https://www.digitalocean.com/products/managed-databases-mysql), [Planet Scale](https://planetscale.com/), [Amazon Aurora](https://aws.amazon.com/rds/aurora/), [Google Cloud SQL](https://cloud.google.com/sql/docs/mysql) |
| PostgreSQL | SQL              | [Digital Ocean](https://www.digitalocean.com/products/managed-databases-postgresql), [Amazon Aurora](https://aws.amazon.com/rds/aurora/), [Google Cloud SQL](https://cloud.google.com/sql/docs/postgres)                                   |
| Redis      | Key-value        | [Digital Ocean](https://www.digitalocean.com/products/managed-databases-redis), [Amazon MemoryDB](https://aws.amazon.com/memorydb/)                                                                                                        |
| MongoDB    | NoSQL / Document | [Digital Ocean](https://www.digitalocean.com/products/managed-databases-mongodb), [MongoDB Atlas](https://www.mongodb.com/atlas/database)                                                                                                  |

To use one of these, you can use a different [datasource provider](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference#datasource) in your `schema.prisma` file, or a different [SessionStorage adapter package](https://github.com/Shopify/shopify-api-js/blob/main/packages/shopify-api/docs/guides/session-storage.md).

### Build

Build the app by running the command below with the package manager of your choice:

Using yarn:

```shell
yarn build
```

Using npm:

```shell
npm run build
```

Using pnpm:

```shell
pnpm run build
```

## Hosting

When you're ready to set up your app in production, you can follow [our deployment documentation](https://shopify.dev/docs/apps/launch/deployment) to host it externally. From there, you have a few options:

- [Google Cloud Run](https://shopify.dev/docs/apps/launch/deployment/deploy-to-google-cloud-run): This tutorial is written specifically for this example repo, and is compatible with the extended steps included in the subsequent [**Build your app**](tutorial) in the **Getting started** docs. It is the most detailed tutorial for taking a React Router-based Shopify app and deploying it to production. It includes configuring permissions and secrets, setting up a production database, and even hosting your apps behind a load balancer across multiple regions.
- [Fly.io](https://fly.io/docs/js/shopify/): Leverages the Fly.io CLI to quickly launch Shopify apps to a single machine.
- [Render](https://render.com/docs/deploy-shopify-app): This tutorial guides you through using Docker to deploy and install apps on a Dev store.
- [Manual deployment guide](https://shopify.dev/docs/apps/launch/deployment/deploy-to-hosting-service): This resource provides general guidance on the requirements of deployment including environment variables, secrets, and persistent data.

When you reach the step for [setting up environment variables](https://shopify.dev/docs/apps/deployment/web#set-env-vars), you also need to set the variable `NODE_ENV=production`.

## Gotchas / Troubleshooting

### Database tables don't exist

If you get an error like:

```
The table `main.Session` does not exist in the current database.
```

Create the database for Prisma. Run the `setup` script in `package.json` using `npm`, `yarn` or `pnpm`.

### Navigating/redirecting breaks an embedded app

Embedded apps must maintain the user session, which can be tricky inside an iFrame. To avoid issues:

1. Use `Link` from `react-router` or `@shopify/polaris`. Do not use `<a>`.
2. Use `redirect` returned from `authenticate.admin`. Do not use `redirect` from `react-router`
3. Use `useSubmit` from `react-router`.

This only applies if your app is embedded, which it will be by default.

### Webhooks: shop-specific webhook subscriptions aren't updated

If you are registering webhooks in the `afterAuth` hook, using `shopify.registerWebhooks`, you may find that your subscriptions aren't being updated.

Instead of using the `afterAuth` hook declare app-specific webhooks in the `shopify.app.toml` file. This approach is easier since Shopify will automatically sync changes every time you run `deploy` (e.g: `npm run deploy`). Please read these guides to understand more:

1. [app-specific vs shop-specific webhooks](https://shopify.dev/docs/apps/build/webhooks/subscribe#app-specific-subscriptions)
2. [Create a subscription tutorial](https://shopify.dev/docs/apps/build/webhooks/subscribe/get-started?deliveryMethod=https)

If you do need shop-specific webhooks, keep in mind that the package calls `afterAuth` in 2 scenarios:

- After installing the app
- When an access token expires

During normal development, the app won't need to re-authenticate most of the time, so shop-specific subscriptions aren't updated. To force your app to update the subscriptions, uninstall and reinstall the app. Revisiting the app will call the `afterAuth` hook.

### Webhooks: Admin created webhook failing HMAC validation

Webhooks subscriptions created in the [Shopify admin](https://help.shopify.com/en/manual/orders/notifications/webhooks) will fail HMAC validation. This is because the webhook payload is not signed with your app's secret key.

The recommended solution is to use [app-specific webhooks](https://shopify.dev/docs/apps/build/webhooks/subscribe#app-specific-subscriptions) defined in your toml file instead. Test your webhooks by triggering events manually in the Shopify admin(e.g. Updating the product title to trigger a `PRODUCTS_UPDATE`).

### Webhooks: Admin object undefined on webhook events triggered by the CLI

When you trigger a webhook event using the Shopify CLI, the `admin` object will be `undefined`. This is because the CLI triggers an event with a valid, but non-existent, shop. The `admin` object is only available when the webhook is triggered by a shop that has installed the app. This is expected.

Webhooks triggered by the CLI are intended for initial experimentation testing of your webhook configuration. For more information on how to test your webhooks, see the [Shopify CLI documentation](https://shopify.dev/docs/apps/tools/cli/commands#webhook-trigger).

### Incorrect GraphQL Hints

By default the [graphql.vscode-graphql](https://marketplace.visualstudio.com/items?itemName=GraphQL.vscode-graphql) extension for will assume that GraphQL queries or mutations are for the [Shopify Admin API](https://shopify.dev/docs/api/admin). This is a sensible default, but it may not be true if:

1. You use another Shopify API such as the storefront API.
2. You use a third party GraphQL API.

If so, please update [.graphqlrc.ts](https://github.com/Shopify/shopify-app-template-react-router/blob/main/.graphqlrc.ts).

### Using Defer & await for streaming responses

By default the CLI uses a cloudflare tunnel. Unfortunately cloudflare tunnels wait for the Response stream to finish, then sends one chunk. This will not affect production.

To test [streaming using await](https://reactrouter.com/api/components/Await#await) during local development we recommend [localhost based development](https://shopify.dev/docs/apps/build/cli-for-apps/networking-options#localhost-based-development).

### "nbf" claim timestamp check failed

This is because a JWT token is expired. If you are consistently getting this error, it could be that the clock on your machine is not in sync with the server. To fix this ensure you have enabled "Set time and date automatically" in the "Date and Time" settings on your computer.

### Using MongoDB and Prisma

If you choose to use MongoDB with Prisma, there are some gotchas in Prisma's MongoDB support to be aware of. Please see the [Prisma SessionStorage README](https://www.npmjs.com/package/@shopify/shopify-app-session-storage-prisma#mongodb).

### Unable to require(`C:\...\query_engine-windows.dll.node`).

Unable to require(`C:\...\query_engine-windows.dll.node`).
The Prisma engines do not seem to be compatible with your system.

query_engine-windows.dll.node is not a valid Win32 application.

**Fix:** Set the environment variable:

```shell
PRISMA_CLIENT_ENGINE_TYPE=binary
```

This forces Prisma to use the binary engine mode, which runs the query engine as a separate process and can work via emulation on Windows ARM64.

## Resources

React Router:

- [React Router docs](https://reactrouter.com/home)

Shopify:

- [Intro to Shopify apps](https://shopify.dev/docs/apps/getting-started)
- [Shopify App React Router docs](https://shopify.dev/docs/api/shopify-app-react-router)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
- [Shopify App Bridge](https://shopify.dev/docs/api/app-bridge-library).
- [Polaris Web Components](https://shopify.dev/docs/api/app-home/polaris-web-components).
- [App extensions](https://shopify.dev/docs/apps/app-extensions/list)
- [Shopify Functions](https://shopify.dev/docs/api/functions)

Internationalization:

- [Internationalizing your app](https://shopify.dev/docs/apps/best-practices/internationalization/getting-started)
