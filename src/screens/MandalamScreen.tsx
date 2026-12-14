import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import { RootStackParamList } from '../navigation/AppNavigator';
import { mandalamApi } from '../api/poojaAdditions';
import { MandalamCategoryItem, MandalamItem } from '../types/poojaAdditions';

const PRIMARY_MAROON = '#8B1D1D';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const MandalamScreen: React.FC = () => {
  const { isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const [categories, setCategories] = useState<MandalamCategoryItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [items, setItems] = useState<MandalamItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const screenBg = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#161616' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const roseBg = isDark ? '#2B1B1B' : '#FFF0ED';
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';

  const loadMandalams = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const [cats, list] = await Promise.all([
        mandalamApi.getCategories({ page: 1, limit: 50 }),
        mandalamApi.getAll({ page: 1, limit: 100 }),
      ]);
      setCategories(cats);
      setItems(list);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadMandalams();
  }, [loadMandalams]);

  const getItemCategoryId = (item: MandalamItem): string => {
    if (!item.categoryId) return '';
    if (typeof item.categoryId === 'object') return item.categoryId._id || '';
    return item.categoryId;
  };

  const getCategoryLabel = useCallback(
    (item: MandalamItem): string => {
      if (item.categoryId && typeof item.categoryId === 'object') {
        return item.categoryId.title || item.categoryId.name || '';
      }
      if (typeof item.categoryId === 'string') {
        const found = categories.find((c) => c._id === item.categoryId);
        return found?.title || '';
      }
      return '';
    },
    [categories],
  );

  const selectedCategory = useMemo(
    () => categories.find((c) => c._id === selectedCategoryId) || null,
    [categories, selectedCategoryId],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat =
        selectedCategoryId === 'all' || getItemCategoryId(item) === selectedCategoryId;
      if (!matchesCat) return false;
      if (!q) return true;
      const catLabel = getCategoryLabel(item);
      return (
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q)
      );
    });
  }, [items, selectedCategoryId, searchQuery, getCategoryLabel]);

  const renderItem = ({ item }: { item: MandalamItem }) => {
    const thumb = item.images && item.images.length > 0 ? item.images[0] : null;
    const catLabel = getCategoryLabel(item);

    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() =>
          navigation.navigate('SacredDetail', {
            kind: 'mandalam',
            id: item._id,
            mandalamItem: item,
          })
        }
        style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}
      >
        <View style={[styles.thumbBox, { backgroundColor: roseBg, borderColor: roseBorder }]}>
          {thumb ? (
            <Image source={{ uri: thumb }} style={styles.thumbImg} resizeMode="cover" />
          ) : (
            <MaterialCommunityIcons name="star-four-points-outline" size={24} color={accentColor} />
          )}
        </View>

        <View style={styles.cardBody}>
          {!!catLabel && (
            <View style={[styles.catBadge, { backgroundColor: subtleBg, borderColor: borderCol }]}>
              <Text style={[styles.catBadgeText, { color: accentColor }]} numberOfLines={1}>
                {catLabel}
              </Text>
            </View>
          )}
          <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>
            {item.title}
          </Text>
          {!!item.description && (
            <Text style={[styles.cardDesc, { color: textMuted }]} numberOfLines={2}>
              {item.description}
            </Text>
          )}
        </View>

        <Icon name="chevron-right" size={18} color={textMuted} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Flat Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: headerBg,
            paddingTop: Math.max(insets.top, 12) + 4,
            borderBottomColor: borderCol,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Icon name="chevron-left" size={24} color={accentColor} />
        </TouchableOpacity>
        <View style={styles.headerTextCol}>
          <Text style={[styles.headerTitle, { color: accentColor }]}>
            {isHi ? 'मंडलम पूजन' : 'Mandalam'}
          </Text>
          <Text style={[styles.headerSubtitle, { color: textMuted }]}>
            {isHi
              ? 'वेदी निर्माण, देव मंडल एवं स्थापना विवरण'
              : 'Sacred mandala & altar diagrams'}
          </Text>
        </View>
      </View>

      {/* Search Bar & Category Filter Strip */}
      <View style={[styles.searchSection, { backgroundColor: headerBg, borderBottomColor: borderCol }]}>
        <View style={[styles.searchWrap, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={15} color={textMuted} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={isHi ? 'मंडलम खोजें...' : 'Search mandalam...'}
            placeholderTextColor={textMuted}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x" size={15} color={textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <TouchableOpacity
              onPress={() => setSelectedCategoryId('all')}
              style={[
                styles.chip,
                {
                  backgroundColor: selectedCategoryId === 'all' ? PRIMARY_MAROON : subtleBg,
                  borderColor: selectedCategoryId === 'all' ? PRIMARY_MAROON : borderCol,
                },
              ]}
            >
              <Text
                style={[
                  styles.chipText,
                  { color: selectedCategoryId === 'all' ? '#FFFFFF' : textPrimary },
                ]}
              >
                {isHi ? 'सभी' : 'All'}
              </Text>
            </TouchableOpacity>

            {categories.map((cat) => {
              const active = selectedCategoryId === cat._id;
              return (
                <TouchableOpacity
                  key={cat._id}
                  onPress={() => setSelectedCategoryId(cat._id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? PRIMARY_MAROON : subtleBg,
                      borderColor: active ? PRIMARY_MAROON : borderCol,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? '#FFFFFF' : textPrimary },
                    ]}
                  >
                    {cat.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={accentColor} />
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          ListHeaderComponent={
            selectedCategory?.description ? (
              <View style={[styles.catInfoBanner, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                <Text style={[styles.catInfoTitle, { color: accentColor }]}>
                  {selectedCategory.title}
                </Text>
                <Text style={[styles.catInfoDesc, { color: textPrimary }]}>
                  {selectedCategory.description}
                </Text>
              </View>
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadMandalams(true);
              }}
              tintColor={accentColor}
            />
          }
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: Math.max(insets.bottom, 20) + 16 },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
              <MaterialCommunityIcons name="star-four-points-outline" size={28} color={accentColor} />
              <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                {isHi ? 'कोई मंडलम उपलब्ध नहीं है' : 'No mandalam records found'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  backBtn: { padding: 4 },
  headerTextCol: { flex: 1 },
  headerTitle: { fontSize: TYPOGRAPHY.headerTitle, fontWeight: '700' },
  headerSubtitle: { fontSize: TYPOGRAPHY.headerSubtitle, marginTop: 1 },
  searchSection: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: TYPOGRAPHY.input, paddingVertical: 0 },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: { fontSize: TYPOGRAPHY.tab, fontWeight: '600' },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 14, gap: 10 },
  catInfoBanner: {
    padding: 11,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 2,
  },
  catInfoTitle: { fontSize: TYPOGRAPHY.sectionTitle, fontWeight: '700' },
  catInfoDesc: { fontSize: TYPOGRAPHY.body, lineHeight: TYPOGRAPHY.bodyLineHeight, marginTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  thumbBox: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImg: { width: '100%', height: '100%' },
  cardBody: { flex: 1 },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    marginBottom: 4,
  },
  catBadgeText: { fontSize: TYPOGRAPHY.micro, fontWeight: '700' },
  cardTitle: { fontSize: TYPOGRAPHY.cardTitle, fontWeight: '700' },
  cardDesc: { fontSize: TYPOGRAPHY.body, lineHeight: TYPOGRAPHY.bodyLineHeight, marginTop: 2 },
  emptyCard: {
    marginTop: 24,
    padding: 28,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: TYPOGRAPHY.itemTitle, fontWeight: '600' },
});

export default MandalamScreen;
