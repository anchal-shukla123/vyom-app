export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export interface Database {
  public: {
    Tables: {
      posts: {
        Row: {
          id:           string;
          user_id:      string;
          type:         'post' | 'reel' | 'story' | 'live' | 'product';
          caption:      string | null;
          media_urls:   string[];
          hashtags:     string[];
          product_id:   string | null;
          allow_comments: boolean;
          share_to_feed:  boolean;
          squad_deal:     boolean;
          views:          number;
          likes:          number;
          created_at:     string;
          expires_at:     string | null;  // for stories (24h)
        };
        Insert: Omit<Database['public']['Tables']['posts']['Row'], 'id' | 'created_at' | 'views' | 'likes'>;
        Update: Partial<Database['public']['Tables']['posts']['Insert']>;
        Relationships: [];
      };
      products: {
        Row: {
          id:          string;
          seller_id:   string;
          name:        string;
          description: string | null;
          price:       number;
          stock:       number;
          images:      string[];
          category:    string | null;
          in_stock:    boolean;
          created_at:  string;
        };
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [];
      };
      live_streams: {
        Row: {
          id:         string;
          seller_id:  string;
          title:      string;
          thumbnail:  string | null;
          viewers:    number;
          is_live:    boolean;
          stream_key: string;
          created_at: string;
        };
        Insert: {
          seller_id: string;
          title: string;
          thumbnail?: string | null;
          is_live?: boolean;
          stream_key?: string;
        };
        Update: Partial<Database['public']['Tables']['live_streams']['Insert']>;
        Relationships: [];
      };
      stories: {
        Row: {
          id:         string;
          user_id:    string;
          media_url:  string;
          type:       'image' | 'video';
          media_type: 'IMAGE' | 'VIDEO';
          thumbnail_url: string | null;
          duration:   number;
          expires_at: string;
          viewed_by:  string[];
          overlays:   Json[];
          music:      Json | null;
          audience:   'ALL' | 'FOLLOWERS' | 'CLOSE_FRIENDS';
          view_count: number;
          reaction_count: number;
          is_deleted: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['stories']['Row'], 'id' | 'created_at' | 'updated_at' | 'viewed_by' | 'view_count' | 'reaction_count' | 'is_deleted'>;
        Update: Partial<Database['public']['Tables']['stories']['Insert']>;
        Relationships: [];
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}

// ─── Convenience types ─────────────────────────────────────────────────────────
export type Post        = Database['public']['Tables']['posts']['Row'];
export type PostInsert  = Database['public']['Tables']['posts']['Insert'];
export type Product     = Database['public']['Tables']['products']['Row'];
export type LiveStream  = Database['public']['Tables']['live_streams']['Row'];
export type Story       = Database['public']['Tables']['stories']['Row'];

export type CreationMode = 'post' | 'reel' | 'story' | 'live' | 'product';

export interface MediaItem {
  uri:       string;
  type:      'image' | 'video';
  duration?: number;  // seconds, for video
  width?:    number;
  height?:   number;
}

export interface CreatePostPayload {
  mode:           CreationMode;
  mediaItems:     MediaItem[];
  caption:        string;
  hashtags:       string[];
  productId:      string | null;
  allowComments:  boolean;
  shareToFeed:    boolean;
  squadDeal:      boolean;
}
