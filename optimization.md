# PERFORMANCE OPTIMIZATION IMPLEMENTATION SPEC

## Vyom Mobile App + Admin Web

### Goal: Near-Instant UI with Offline Cache + Background Revalidation

---

# OBJECTIVE

Current problem:

Small changes trigger complete loading again. The UI waits for API responses and users experience unnecessary spinners and delays.

Goal:

Implement an Instagram/Twitter style architecture:

```
User Opens Screen
        ↓
Load Cached Data Instantly
        ↓
Render UI Immediately
        ↓
Fetch Latest Data In Background
        ↓
Update Only Changed Parts
        ↓
Refresh Cache
```

The UI must never block waiting for network requests.

---

# ARCHITECTURE

Implement:

### 1. Persistent Cache Layer

MMKV for React Native.

### 2. React Query

TanStack Query with persistence.

### 3. Stale-While-Revalidate

Always:

```
Cache First
Network Second
```

### 4. Optimistic Updates

UI updates immediately.

### 5. Selective Query Invalidation

Avoid global refreshes.

### 6. Image Caching

Using expo-image.

### 7. Version-Based Server Sync

Server tells client if cache is stale.

---

# DIRECTORY STRUCTURE

Create:

```
src/
│
├── cache/
│     mmkv.ts
│     queryPersister.ts
│
├── services/
│     api/
│     products.service.ts
│     orders.service.ts
│     profile.service.ts
│     feed.service.ts
│
├── hooks/
│     useProducts.ts
│     useOrders.ts
│     useFeed.ts
│     useProfile.ts
│
├── providers/
│     QueryProvider.tsx
│
├── utils/
│     cacheVersions.ts
│     invalidateQueries.ts
│
└── components/
      CachedImage.tsx
```

---

# STEP 1

INSTALL DEPENDENCIES

React Native:

```
npm install @tanstack/react-query
npm install @tanstack/react-query-persist-client
npm install react-native-mmkv
npm install expo-image
```

Web:

```
npm install @tanstack/react-query
npm install @tanstack/react-query-persist-client
```

---

# STEP 2

CREATE QUERY CLIENT

Create:

```
src/providers/QueryProvider.tsx
```

Configure:

```
QueryClient({
 defaultOptions:{
   queries:{
      staleTime:300000,
      gcTime:1800000,
      retry:1,
      refetchOnWindowFocus:false,
      refetchOnReconnect:true,
      refetchOnMount:false
   }
 }
})
```

Wrap entire app with:

```
QueryClientProvider
PersistQueryClientProvider
```

---

# STEP 3

MMKV CACHE

Create:

```
src/cache/mmkv.ts
```

Configure MMKV storage.

Persist:

```
React Query Cache
Products
Orders
Home Feed
Profile
Categories
Wishlist
Cart
```

Do NOT cache:

```
Chat
Notifications
Realtime events
```

---

# STEP 4

IMPLEMENT STALE-WHILE-REVALIDATE

Current flow:

```
Open Screen
↓
Wait API
↓
Show Data
```

Replace with:

```
Open Screen
↓
Show Cache Immediately
↓
Fetch Latest Data
↓
Update Cache
↓
Refresh UI
```

No full-screen loaders.

Instead:

Show previous data while fetching.

Only display:

```
Refreshing...
```

in top section.

---

# STEP 5

HOME FEED

Create:

```
hooks/useFeed.ts
```

Query key:

```
["feed"]
```

Configure:

```
staleTime = 5 minutes
gcTime = 30 minutes
```

Never reload Home when switching tabs.

Use:

```
keepPreviousData:true
```

Remove:

```
useFocusEffect()
fetchFeed()
```

and migrate to React Query.

---

# STEP 6

PRODUCTS

Create:

```
hooks/useProducts.ts
```

Keys:

```
["products"]

["product",productId]

["categories"]
```

Pagination:

Replace:

```
select("*")
```

with:

```
range(0,19)
```

Infinite scrolling:

20 items at a time.

Never fetch all products.

---

# STEP 7

ORDERS

Create:

```
hooks/useOrders.ts
```

Cache orders.

Stale time:

```
3 minutes
```

Avoid reloading order history every visit.

Background refresh only.

---

# STEP 8

PROFILE

Cache:

```
User profile
Addresses
Saved cards
Preferences
```

Stale time:

```
15 minutes
```

---

# STEP 9

IMAGE CACHING

Replace:

```
Image
```

with:

```
expo-image
```

Use:

```
cachePolicy="memory-disk"
```

Apply everywhere:

Products

Posts

Avatars

Banners

Categories

Order images

---

# STEP 10

OPTIMISTIC UPDATES

Current:

```
Like
↓
API
↓
Reload
```

Replace:

```
Like
↓
Instant UI Update
↓
Background API
↓
Rollback on failure
```

Apply to:

Likes

Wishlist

Cart

Follow

Unfollow

Coupons

Refund Requests

Reviews

Addresses

Profile updates

---

# STEP 11

QUERY INVALIDATION

Remove:

```
queryClient.invalidateQueries()
```

Replace with:

Products:

```
invalidateQueries(["product",id])
```

Orders:

```
invalidateQueries(["orders"])
```

Cart:

```
invalidateQueries(["cart"])
```

Never invalidate everything.

---

# STEP 12

AVOID FULL SCREEN LOADERS

Current:

```
if(loading){
 return <Loader/>
}
```

Replace with:

Show existing data.

Display:

Small skeletons or refresh indicators.

Never blank screen.

---

# STEP 13

REMOVE DUPLICATE REQUESTS

Search entire project:

```
fetch()
axios()
supabase.from()
```

Find duplicate calls.

Convert every API into hooks.

No direct API calls inside screens.

Architecture:

```
Screen
↓
Hook
↓
Service
↓
Supabase/API
```

Never:

```
Screen
↓
API
```

---

# STEP 14

MEMOIZATION

Apply:

```
React.memo
useMemo
useCallback
```

Optimize:

FlatList

Product cards

Feed cards

Order cards

Profile sections

Add:

```
windowSize
maxToRenderPerBatch
removeClippedSubviews
keyExtractor
```

---

# STEP 15

SERVER VERSIONING

Create table:

```
cache_versions
```

Columns:

```
products_version
feed_version
categories_version
banners_version
coupons_version
```

Whenever admin changes data:

Increment version.

Example:

```
products_version = 45
```

Client stores:

```
44
```

Compare:

```
if(server > local)
{
 refetch()
}
```

Otherwise:

Continue using cache.

Never block UI waiting for this.

---

# STEP 16

BACKGROUND REFRESH

App startup:

```
Load cache
↓
Render immediately
↓
Background sync
↓
Update if needed
```

No loading screens.

---

# STEP 17

SUPABASE REALTIME

Enable realtime only for:

Chat

Order status

Notifications

Messages

Disable realtime for:

Products

Categories

Banners

Coupons

Home feed

These should use caching.

---

# STEP 18

ADMIN WEB

Implement same React Query architecture.

Cache:

Dashboard stats

Orders

Products

Coupons

Users

Refunds

Settings

Stale times:

Dashboard:

30 sec

Products:

5 min

Orders:

1 min

Users:

10 min

Avoid unnecessary reloads.

---

# STEP 19

PRELOAD IMPORTANT DATA

After login:

Prefetch:

```
Home feed
Products
Categories
Profile
Cart
Orders
```

using:

```
queryClient.prefetchQuery()
```

This makes navigation nearly instant.

---

# STEP 20

ERROR STRATEGY

Never remove old data.

If network fails:

Continue showing cache.

Display:

```
Offline mode
Unable to refresh
```

instead of empty screens.

---

# STEP 21

SEARCH OPTIMIZATION

Cache search history locally.

Debounce:

300ms

Cache recent results.

Avoid repeated API calls.

---

# STEP 22

EXPECTED RESULT

Current:

```
Open Screen
↓
Spinner
↓
API
↓
Render
```

Target:

```
Open Screen
↓
Instant Data
↓
Background Refresh
↓
Silent Update
```

---

# HIGH PRIORITY IMPLEMENTATION ORDER (80/20)

Phase 1

React Query
MMKV Persistence
Home Feed Cache
Products Cache
Orders Cache

Expected improvement:

70-80%

---

Phase 2

Optimistic Updates
Image Cache
Selective Invalidations

Expected improvement:

10-15%

---

Phase 3

Version Sync
Background Refresh
Prefetching

Expected improvement:

5-10%

---

FINAL REQUIREMENTS

1. Existing functionality must not break.

2. Maintain backward compatibility.

3. Implement incrementally.

4. Use TypeScript everywhere.

5. No global reloads.

6. No blank screens.

7. Cache-first architecture.

8. UI should never wait for network.

9. Use stale-while-revalidate pattern.

10. Ensure app feels instant even with poor network.
