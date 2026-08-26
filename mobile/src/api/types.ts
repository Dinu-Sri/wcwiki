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
