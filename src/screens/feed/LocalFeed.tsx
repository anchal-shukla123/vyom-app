import React from 'react';
import FeedList from '@/screens/feed/FeedList';
import { fetchLocalFeed } from '@/services/feedService';

export default function LocalFeed() {
  return (
    <FeedList
      fetcher={fetchLocalFeed}
      emptyTitle="No local posts yet"
      emptySubtitle="Nearby seller ranking will improve as seller location data is added."
    />
  );
}
