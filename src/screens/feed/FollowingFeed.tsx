import React from 'react';
import FeedList from '@/screens/feed/FeedList';
import { fetchFollowingFeed } from '@/services/feedService';

export default function FollowingFeed() {
  return (
    <FeedList
      fetcher={fetchFollowingFeed}
      emptyTitle="Follow sellers to see their posts"
      emptySubtitle="Browse For You to discover local sellers."
    />
  );
}
