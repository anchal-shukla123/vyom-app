import { useCallback, useEffect, useState } from 'react';
import { sellerService } from '@/services/sellerService';
import {
  SellerLive,
  SellerPost,
  SellerProduct,
  SellerProfile,
  SellerReview,
  SellerTabKey,
} from '@/types/seller.types';
import { StoryFeedGroup } from '@/types/story.types';

export function useSellerProfile(sellerId?: string) {
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [reviews, setReviews] = useState<SellerReview[]>([]);
  const [posts, setPosts] = useState<SellerPost[]>([]);
  const [lives, setLives] = useState<SellerLive[]>([]);
  const [storyGroup, setStoryGroup] = useState<StoryFeedGroup | null>(null);
  const [activeTab, setActiveTab] = useState<SellerTabKey>('Posts');
  const [loading, setLoading] = useState(true);
  const [tabLoading, setTabLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!sellerId) return;

    try {
      setLoading(true);
      setError(null);
      const [seller, sellerProducts, sellerPosts, sellerStories] = await Promise.all([
        sellerService.getProfile(sellerId),
        sellerService.getProducts(sellerId),
        sellerService.getPosts(sellerId),
        sellerService.getStories(sellerId).catch(() => null),
      ]);
      setProfile(seller);
      setProducts(sellerProducts);
      setPosts(sellerPosts);
      setStoryGroup(sellerStories);
      setActiveTab((currentTab) => {
        if (currentTab === 'Posts' && sellerPosts.length === 0) {
          return 'Products';
        }
        return currentTab;
      });
    } catch (err: any) {
      setError(err?.message ?? 'Unable to load seller profile.');
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const loadTab = useCallback(async (tab: SellerTabKey, force = false) => {
    if (!sellerId) return;

    setActiveTab(tab);
    if (!force) {
      if (tab === 'Products' && products.length > 0) return;
      if (tab === 'Reviews' && reviews.length > 0) return;
      if (tab === 'Posts' && posts.length > 0) return;
      if (tab === 'Lives' && lives.length > 0) return;
    }

    try {
      setTabLoading(true);
      if (tab === 'Products') setProducts(await sellerService.getProducts(sellerId));
      if (tab === 'Reviews') setReviews(await sellerService.getReviews(sellerId));
      if (tab === 'Posts') setPosts(await sellerService.getPosts(sellerId));
      if (tab === 'Lives') setLives(await sellerService.getLives(sellerId));
    } catch {
      // Keep the profile visible if an individual tab fails to refresh.
    } finally {
      setTabLoading(false);
    }
  }, [lives.length, posts.length, products.length, reviews.length, sellerId]);

  const setFollowing = useCallback(async (follow: boolean) => {
    if (!sellerId) return;

    const previous = profile;
    const followerDelta = profile ? (profile.is_following === follow ? 0 : (follow ? 1 : -1)) : 0;

    setProfile((current) => current ? {
      ...current,
      is_following: follow,
      followers_count: Math.max(0, current.followers_count + followerDelta),
    } : current);

    try {
      const nextState = await sellerService.setFollowing(sellerId, follow);
      setProfile((current) => current ? {
        ...current,
        is_following: nextState.following,
        followers_count: nextState.followers_count,
      } : current);
    } catch (err) {
      setProfile(previous);
      throw err;
    }
  }, [profile, sellerId]);

  const updatePhoto = useCallback(async (uri: string, dimensions?: { width?: number; height?: number }) => {
    if (!sellerId) return;

    setProfile((current) => current ? { ...current, profile_photo_url: uri } : current);
    const uploadedUrl = await sellerService.uploadProfilePhoto(sellerId, uri, dimensions);
    setProfile((current) => current ? { ...current, profile_photo_url: uploadedUrl } : current);
  }, [sellerId]);

  const removePost = useCallback((postId: string) => {
    setPosts((current) => current.filter((post) => post.id !== postId));
    setProfile((current) => current ? {
      ...current,
      posts_count: Math.max(0, current.posts_count - 1),
    } : current);
  }, []);

  return {
    activeTab,
    error,
    lives,
    loading,
    loadProfile,
    loadTab,
    posts,
    products,
    profile,
    reviews,
    removePost,
    setFollowing,
    storyGroup,
    tabLoading,
    updatePhoto,
  };
}
