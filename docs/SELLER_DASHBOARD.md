# Vyom Seller Dashboard

This Expo feature adds a scalable seller workspace at `/seller-dashboard`. It is mobile-first, supports light, dark, and system themes, uses animated cards, SVG charts, skeleton loaders, pull to refresh, push-notification registration, and a realtime notification subscription.

## Source Structure

- `app/seller-dashboard.tsx` exposes the Expo Router screen.
- `src/screens/sellerDashboard/SellerDashboardScreen.tsx` composes the seller hub tabs, modals, filters, forms, and actions.
- `src/components/sellerDashboard/SellerDashboardUI.tsx` contains reusable seller UI primitives: theme tokens, nav, cards, charts, pills, icons, skeletons, and empty states.
- `src/store/sellerDashboardStore.ts` owns seller dashboard state, local mutations, unread counters, and realtime lifecycle.
- `src/services/sellerDashboardService.ts` calls the real seller API. It does not fabricate dashboard data.
- `src/types/sellerDashboard.types.ts` defines the seller domain contract.
- `src/store/themeStore.ts` persists the global Vyom app theme preference.

## Environment

The screen uses the existing API base resolution from `src/constants/index.ts`.

```env
EXPO_PUBLIC_API_BASE_URL=https://vyom-e260.onrender.com/api/v1
```

The hosted Render API is the default. To test against a local backend intentionally, start Expo with `VYOM_FORCE_LAN_API=1`.

Run the app:

```bash
pnpm install
pnpm start
```

## API Structure

The mobile service is ready for these endpoints:

- `GET /sellers/dashboard`
- `PATCH /sellers/orders/:orderId/status`
- `GET /sellers/orders/:orderId/invoice`
- `POST /sellers/products`
- `PATCH /sellers/products/:productId`
- `DELETE /sellers/products/:productId`
- `POST /sellers/wallet/withdrawals`
- `POST /sellers/reviews/:reviewId/reply`
- `POST /sellers/reviews/:reviewId/report`
- `POST /sellers/notifications/push-token`

Recommended response envelope:

```json
{
  "success": true,
  "data": {
    "dashboard": {}
  }
}
```

## Database Schema

The current implementation derives dashboard data from existing Vyom tables:

- `users(id, name, email, mobile, role, is_email_verified, created_at)`
- `seller_onboarding(user_id, business_name, status, gst_number, pickup_address)`
- `seller_bank_accounts(user_id, account_number, ifsc_code, is_verified)`
- `products(seller_id, name, category, price, stock, images, rating_avg, review_count)`
- `orders(seller_id, buyer_id, status, total_amount, payment_status, created_at)`
- `order_items(order_id, seller_id, product_id, name, quantity, unit_price, total_price)`
- `order_tracking(order_id, status, note, occurred_at)`
- `refunds(payment_id, order_id, amount, reason, status, created_at)`
- `product_reviews(product_id, user_id, rating, body, reply, reported, created_at)`
- `disbursements(seller_id, order_id, payment_id, amount, status, settled_at)`
- `coupons(code, discount_type, discount_value, uses_count, active, valid_until)`
- `inbox_conversations(seller_id, buyer_id, seller_last_read_at, updated_at)`
- `inbox_messages(conversation_id, sender_id, content, created_at)`

## Authentication Flow

Use the existing auth store token flow. Seller APIs should require a bearer token and enforce:

- User is authenticated.
- User has `seller` or `admin` role.
- User belongs to the requested `seller_id`.
- Requested action matches role permissions such as `orders.manage`, `products.manage`, or `wallet.manage`.

## State Management

`sellerDashboardStore` uses Zustand and keeps:

- Cached dashboard payload.
- Loading, refreshing, and error state.
- Local optimistic mutations for order status, products, reviews, wallet withdrawals, and notifications.
- Realtime subscription cleanup.
- Realtime subscription cleanup.

## Global Theme

The app theme preference is stored in SecureStore/localStorage with `src/store/themeStore.ts`. Users can switch between `System`, `Light`, and `Dark` from Settings. The root navigation theme, main tab scene background, app header, tab bar, and seller dashboard consume this shared preference.

## Realtime Notifications

The service subscribes to Socket.IO events:

```ts
seller:notification
```

Expected payload shape:

```ts
{
  id: string;
  type: 'new_order' | 'order_cancelled' | 'refund_requested' | 'refund_completed' | 'out_of_stock' | 'new_review';
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  entityId?: string;
}
```

Expo push tokens are registered through `POST /sellers/notifications/push-token`. The dashboard notification list is derived from real recent seller activity until a persisted notification table is introduced.
