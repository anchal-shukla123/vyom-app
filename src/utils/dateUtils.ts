export const formatDistanceToNow = (dateValue: string) => {
  const then = new Date(dateValue).getTime();
  const diffSeconds = Math.max(1, Math.floor((Date.now() - then) / 1000));

  if (diffSeconds < 60) return 'just now';

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(dateValue).toLocaleDateString();
};
