import React from 'react';
import FeedList from '@/screens/feed/FeedList';
import { fetchForYouFeed } from '@/services/feedService';

export default function ForYouFeed() {
  return (
    <FeedList
      fetcher={fetchForYouFeed}
      emptyTitle="No posts yet"
      emptySubtitle="Create a post or product listing to start filling the feed."
    />
  );
}
