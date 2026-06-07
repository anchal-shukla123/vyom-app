import React from 'react';
import FeedList from '@/screens/feed/FeedList';
import { fetchReelsFeed } from '@/services/feedService';

export default function ReelsFeed() {
  return (
    <FeedList
      fetcher={fetchReelsFeed}
      emptyTitle="No reels yet"
      emptySubtitle="Reels you create will appear here."
      limit={10}
      reelsOnly
    />
  );
}
