export type Artist = {
  id: string;
  type: "artist";
  name: string;
  slug: string;
  bio: string | null;
  nationality: string | null;
  birthYear: number | null;
  deathYear: number | null;
  styles: string[];
  imageUrl: string | null;
  website: string | null;
  paintingCount: number | null;
  paintings?: Painting[];
};

export type Painting = {
  id: string;
  type: "painting";
  title: string;
  slug: string;
  description: string | null;
  medium: string | null;
  surface: string | null;
  width: number | null;
  height: number | null;
  year: number | null;
  tags: string[];
  imageUrl: string | null;
  images: string[];
  sourceUrl: string | null;
  attribution: string | null;
  artist: {
    id: string;
    name: string;
    slug: string;
    imageUrl: string | null;
  } | null;
};

export type Article = {
  id: string;
  type: "article";
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  tags: string[];
  language: string;
  publishedAt: string | null;
  authorName: string;
  authorImageUrl: string | null;
  bodyHtml?: string;
  bodyText?: string;
};

export type Reference = {
  id: string;
  type: "reference";
  title: string;
  slug: string;
  description: string | null;
  tags: string[];
  country: string | null;
  city: string | null;
  category: string | null;
  categorySlug: string | null;
  thumbnailUrl: string | null;
  previewUrl: string | null;
  fullImageUrl: string | null;
  width: number | null;
  height: number | null;
  approved: boolean;
  approvedLabel: string | null;
  license: {
    code: string;
    label: string;
    paintingPermission: boolean;
    attributionRequired: boolean;
    attributionText: string | null;
    commercialPainting: string;
  };
  attributionName: string | null;
  attributionUrl: string | null;
  saved?: boolean;
};

export type MeUser = {
  id: string;
  name: string | null;
  username: string | null;
  email: string | null;
  imageUrl: string | null;
  role: string;
  bio: string | null;
  country: string | null;
  specializations: string[];
  mediaInterests: string[];
  watercolorStartYear: number | null;
  isArtist: boolean;
  artistVerified: boolean;
};

export type AuthSession = {
  user: MeUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

export type CommunityAuthor = {
  id: string;
  name: string;
  username: string | null;
  imageUrl: string | null;
  youFollow?: boolean;
  isSelf?: boolean;
};

export type CommunityArtwork = {
  id: string;
  type: "communityArtwork";
  slug: string;
  title: string;
  note: string | null;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  width: number | null;
  height: number | null;
  techniques: string[];
  featured: boolean;
  appreciateCount: number;
  saveCount: number;
  commentCount?: number;
  publishedAt: string;
  createdAt: string;
  author: CommunityAuthor;
  reference: { id: string; title: string; slug: string } | null;
  appreciated?: boolean;
  saved?: boolean;
};

export type MemberProfile = {
  id: string;
  name: string;
  username: string;
  imageUrl: string | null;
  bio: string | null;
  country: string | null;
  specializations: string[];
  isArtist: boolean;
  artistVerified: boolean;
  worksCount: number;
  followersCount?: number;
  followingCount?: number;
  youFollow?: boolean;
  youBlocked?: boolean;
  isSelf?: boolean;
  artworks: CommunityArtwork[];
};

export type MemberSummary = {
  id: string;
  name: string;
  username: string | null;
  imageUrl: string | null;
  bio?: string | null;
  youFollow?: boolean;
  isSelf?: boolean;
};

export type CommunityComment = {
  id: string;
  body: string;
  createdAt: string;
  author: CommunityAuthor;
};

export type AppNotification = {
  id: string;
  type: string;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type HomeFeed = {
  stats: {
    artists: number;
    paintings: number;
    articles: number;
    references: number;
  };
  featuredReference: Reference | null;
  learn: Article[];
  artworks: Painting[];
  community?: CommunityArtwork[];
};

export type SearchResults = {
  articles: Article[];
  references: Reference[];
  artists: Artist[];
  paintings: Painting[];
};

export type Page = {
  nextCursor: string | null;
  hasMore: boolean;
  total?: number;
  limit?: number;
  offset?: number;
};

export type ListResponse<T> = {
  data: T;
  page?: Page;
};
