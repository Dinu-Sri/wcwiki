import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BrandHeader } from "@/components/BrandHeader";
import { ArticleCard } from "@/components/cards/ArticleCard";
import { ArtistCard } from "@/components/cards/ArtistCard";
import { ArtworkCard } from "@/components/cards/ArtworkCard";
import { ReferenceCard } from "@/components/cards/ReferenceCard";
import { FilterChip } from "@/components/FilterChip";
import { Screen } from "@/components/Screen";
import { SearchField } from "@/components/SearchField";
import { SearchSuggestions, type Suggestion } from "@/components/SearchSuggestions";
import { LoadMore } from "@/components/LoadMore";
import { StatusBlock } from "@/components/StatusBlock";
import { useAsync } from "@/hooks/useAsync";
import { usePagedList } from "@/hooks/usePagedList";
import {
  fetchArticlesPage,
  fetchArtistsPage,
  fetchPaintingsPage,
  fetchReferencesPage,
  fetchSearch,
  fetchSuggest,
} from "@/src/api/encyclopedia";
import { route } from "@/src/navigation";
import type { Article, Artist, Painting, Reference, SearchResults } from "@/src/api/types";
import { colors, fonts, spacing } from "@/theme/tokens";

const CATEGORIES = ["Learn", "References", "Artists", "Artworks"] as const;
const CHIPS = ["For You", "Landscape", "Urban", "Flowers", "Portrait"];

type DiscoverData = SearchResults | Article[] | Artist[] | Painting[] | Reference[];

export default function DiscoverScreen() {
  const params = useLocalSearchParams<{ focus?: string }>();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("References");
  const [chip, setChip] = useState("For You");
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [trending, setTrending] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const searching = submittedQuery.trim().length > 0;
  const showSuggestions = focused && !searching;

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchSuggest(query)
        .then((result) => {
          setSuggestions(result.suggestions || []);
          setTrending(Boolean(result.trending));
        })
        .catch(() => {
          setSuggestions([]);
        });
    }, 150);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  function runSearch(text: string) {
    const next = text.trim();
    setQuery(next);
    setSubmittedQuery(next);
    setFocused(false);
  }

  const { data, error, loading, reload } = useAsync<DiscoverData>(
    () => (searching ? fetchSearch(submittedQuery) : Promise.resolve({ articles: [], references: [], artists: [], paintings: [] })),
    [searching, submittedQuery]
  );

  const paged = usePagedList<Article | Artist | Painting | Reference>(
    async (offset) => {
      const json =
        category === "Learn"
          ? await fetchArticlesPage({ limit: 20, offset })
          : category === "Artists"
            ? await fetchArtistsPage({ limit: 20, offset })
            : category === "Artworks"
              ? await fetchPaintingsPage({ limit: 20, offset })
              : await fetchReferencesPage({ chip, limit: 20, offset });
      return {
        data: json.data as (Article | Artist | Painting | Reference)[],
        page: json.page,
      };
    },
    [category, chip]
  );

  const search = searching && isSearchResults(data) ? data : null;
  const references = !searching && category === "References" ? (paged.items as Reference[]) : [];
  const articles = !searching && category === "Learn" ? (paged.items as Article[]) : [];
  const artists = !searching && category === "Artists" ? (paged.items as Artist[]) : [];
  const paintings = !searching && category === "Artworks" ? (paged.items as Painting[]) : [];
  const listLoading = searching ? loading : paged.loading;
  const listError = searching ? error : paged.error;
  const listReload = searching ? reload : paged.reload;

  return (
    <Screen>
      <BrandHeader />
      <Text style={styles.title}>Discover</Text>
      <SearchField
        value={query}
        autoFocus={params.focus === "1"}
        onChangeText={(text) => {
          setQuery(text);
          if (!text.trim()) setSubmittedQuery("");
        }}
        onFocus={() => setFocused(true)}
        onSubmit={() => runSearch(query)}
      />
      {showSuggestions ? (
        <SearchSuggestions
          items={suggestions}
          trending={trending && !query.trim()}
          typedQuery={query}
          onSelect={runSearch}
        />
      ) : null}
      {submittedQuery ? (
        <Pressable
          onPress={() => {
            setSubmittedQuery("");
            setQuery("");
            setFocused(true);
          }}
          style={styles.clearSearch}
        >
          <Text style={styles.clearSearchText}>Clear search “{submittedQuery}”</Text>
        </Pressable>
      ) : null}

      {!searching ? (
        <>
          <View style={styles.tabs}>
            {CATEGORIES.map((item) => {
              const selected = item === category;
              return (
                <Pressable
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[styles.tab, selected && styles.tabSelected]}
                >
                  <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {category === "References" ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
            >
              {CHIPS.map((item) => (
                <FilterChip
                  key={item}
                  label={item}
                  selected={item === chip}
                  onPress={() => setChip(item)}
                />
              ))}
            </ScrollView>
          ) : null}
        </>
      ) : null}

      {listLoading || listError ? (
        <View style={styles.status}>
          <StatusBlock loading={listLoading} error={listError} onRetry={listReload} />
        </View>
      ) : searching && search ? (
        <SearchBlocks results={search} />
      ) : searching ? (
        <View style={styles.status}>
          <StatusBlock loading />
        </View>
      ) : category === "References" ? (
        <Grid>
          {references.length === 0 ? (
            <StatusBlock emptyTitle="No references yet" emptyBody="Approved painting references will appear here." />
          ) : (
            pair(references).map((row, index) => (
              <View key={index} style={styles.gridRow}>
                {row.map((item) => (
                  <ReferenceCard
                    key={item.id}
                    reference={item}
                    onPress={() => router.push(route(`/reference/${item.slug}`))}
                  />
                ))}
                {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
              </View>
            ))
          )}
          <LoadMore visible={paged.hasMore} loading={paged.loadingMore} onPress={paged.loadMore} />
        </Grid>
      ) : category === "Learn" ? (
        <View style={styles.list}>
          {articles.length === 0 ? (
            <StatusBlock emptyTitle="No articles yet" emptyBody="Approved encyclopedia articles will appear here." />
          ) : (
            articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                onPress={() => router.push(route(`/article/${article.slug}`))}
              />
            ))
          )}
          <LoadMore visible={paged.hasMore} loading={paged.loadingMore} onPress={paged.loadMore} />
        </View>
      ) : category === "Artists" ? (
        <View style={styles.list}>
          {artists.length === 0 ? (
            <StatusBlock emptyTitle="No artists yet" emptyBody="Artist profiles will appear here." />
          ) : (
            artists.map((artist) => (
              <ArtistCard
                key={artist.id}
                artist={artist}
                onPress={() => router.push(route(`/artist/${artist.slug}`))}
              />
            ))
          )}
          <LoadMore visible={paged.hasMore} loading={paged.loadingMore} onPress={paged.loadMore} />
        </View>
      ) : (
        <Grid>
          {paintings.length === 0 ? (
            <StatusBlock emptyTitle="No artworks yet" emptyBody="Catalog paintings will appear here." />
          ) : (
            pair(paintings).map((row, index) => (
              <View key={index} style={styles.gridRow}>
                {row.map((item) => (
                  <ArtworkCard
                    key={item.id}
                    painting={item}
                    onPress={() => router.push(route(`/painting/${item.slug}`))}
                  />
                ))}
                {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
              </View>
            ))
          )}
          <LoadMore visible={paged.hasMore} loading={paged.loadingMore} onPress={paged.loadMore} />
        </Grid>
      )}
    </Screen>
  );
}

function SearchBlocks({ results }: { results: SearchResults }) {
  const empty =
    results.articles.length +
      results.references.length +
      results.artists.length +
      results.paintings.length ===
    0;

  if (empty) {
    return (
      <View style={styles.status}>
        <StatusBlock emptyTitle="No results" emptyBody="Try another search from the encyclopedia." />
      </View>
    );
  }

  return (
    <View style={styles.searchBlocks}>
      {results.articles.length > 0 ? (
        <View style={styles.list}>
          <Text style={styles.blockTitle}>Knowledge</Text>
          {results.articles.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              onPress={() => router.push(route(`/article/${article.slug}`))}
            />
          ))}
        </View>
      ) : null}
      {results.references.length > 0 ? (
        <View>
          <Text style={styles.blockTitle}>References</Text>
          {pair(results.references).map((row, index) => (
            <View key={index} style={styles.gridRow}>
              {row.map((item) => (
                <ReferenceCard
                  key={item.id}
                  reference={item}
                  onPress={() => router.push(route(`/reference/${item.slug}`))}
                />
              ))}
              {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
            </View>
          ))}
        </View>
      ) : null}
      {results.artists.length > 0 ? (
        <View style={styles.list}>
          <Text style={styles.blockTitle}>Artists</Text>
          {results.artists.map((artist) => (
            <ArtistCard
              key={artist.id}
              artist={artist}
              onPress={() => router.push(route(`/artist/${artist.slug}`))}
            />
          ))}
        </View>
      ) : null}
      {results.paintings.length > 0 ? (
        <View>
          <Text style={styles.blockTitle}>Artworks</Text>
          {pair(results.paintings).map((row, index) => (
            <View key={index} style={styles.gridRow}>
              {row.map((item) => (
                <ArtworkCard
                  key={item.id}
                  painting={item}
                  onPress={() => router.push(route(`/painting/${item.slug}`))}
                />
              ))}
              {row.length === 1 ? <View style={styles.gridSpacer} /> : null}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function isSearchResults(data: DiscoverData | null): data is SearchResults {
  return Boolean(data && !Array.isArray(data) && Array.isArray((data as SearchResults).articles));
}

function Grid({ children }: { children: ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

function pair<T>(items: T[]) {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

const styles = StyleSheet.create({
  title: {
    fontFamily: fonts.serifBold,
    fontSize: 40,
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  clearSearch: {
    marginTop: spacing.sm,
  },
  clearSearchText: {
    fontFamily: fonts.sansMedium,
    fontSize: 13,
    color: colors.teal,
  },
  tabs: {
    flexDirection: "row",
    marginTop: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  tabSelected: {
    borderBottomColor: colors.teal,
  },
  tabLabel: {
    fontFamily: fonts.sansMedium,
    fontSize: 14,
    color: colors.textSecondary,
  },
  tabLabelSelected: {
    color: colors.teal,
    fontFamily: fonts.sansSemibold,
  },
  chips: {
    gap: spacing.sm,
    paddingVertical: spacing.lg,
  },
  status: {
    marginTop: spacing.lg,
  },
  list: {
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  grid: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  gridRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  gridSpacer: {
    flex: 1,
  },
  searchBlocks: {
    marginTop: spacing.lg,
    gap: spacing.xxl,
  },
  blockTitle: {
    fontFamily: fonts.sansSemibold,
    fontSize: 12,
    letterSpacing: 0.8,
    color: colors.textTertiary,
    marginBottom: spacing.md,
    textTransform: "uppercase",
  },
});
