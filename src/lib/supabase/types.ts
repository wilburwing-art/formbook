export interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  bio: string;
  avatar_path: string | null;
  website_url: string | null;
  location: string;
  instagram: string;
  etsy_url: string | null;
  studio_affiliation: string;
  created_at: string;
  updated_at: string;
}

export interface EntryRow {
  id: string;
  user_id: string;
  name: string;
  design: Record<string, unknown>;
  composed_svg: string | null;
  is_public: boolean;
  inspiration_url: string | null;
  fired_photo_path: string | null;
  forked_from: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookmarkRow {
  id: string;
  user_id: string;
  entry_id: string;
  created_at: string;
}

export interface CommentRow {
  id: string;
  entry_id: string;
  user_id: string;
  body: string;
  created_at: string;
}

export interface CommentWithAuthor extends CommentRow {
  author: {
    username: string;
    display_name: string;
    avatar_path: string | null;
  } | null;
}

export interface LikeRow {
  id: string;
  user_id: string;
  entry_id: string;
  created_at: string;
}

export type NotificationType = 'like' | 'comment' | 'follow' | 'mention' | 'bookmark';

export interface NotificationRow {
  id: string;
  user_id: string;
  type: NotificationType;
  actor_id: string;
  entry_id: string | null;
  comment_id: string | null;
  body: string | null;
  read: boolean;
  created_at: string;
}

export interface NotificationWithActor extends NotificationRow {
  actor: {
    username: string;
    display_name: string;
    avatar_path: string | null;
  } | null;
  entry: { name: string } | null;
}
