import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { RootStackParamList } from '../navigation/AppNavigator';
import { sacredApiBySection } from '../api/poojaAdditions';
import {
  SacredCategoryItem,
  SacredContentItem,
  SacredSectionKey,
} from '../types/poojaAdditions';

const PRIMARY_MAROON = '#8B1D1D';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;
type RouteType = RouteProp<RootStackParamList, 'SacredSection'>;

const SECTION_META: Record<
  SacredSectionKey,
  {
    titleHi: string;
    titleEn: string;
    subtitleHi: string;
    subtitleEn: string;
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
  }
> = {
  prathna: {
    titleHi: 'ध्यानमं एवं प्रार्थना',
    titleEn: 'Dhyanam & Prathna',
    subtitleHi: 'ध्यान श्लोक, स्तुति एवं प्रातःकालीन प्रार्थना',
    subtitleEn: 'Meditation shlokas & sacred prayers',
    icon: 'meditation',
  },
  sankalp: {
    titleHi: 'संकल्पम संग्रह',
    titleEn: 'Sankalpam Collection',
    subtitleHi: 'पूजा, यज्ञ एवं अनुष्ठान हेतु प्रामाणिक संकल्प विधि',
    subtitleEn: 'Authentic sankalp mantras for rituals',
    icon: 'hand-heart-outline',
  },
  pushpanjali: {
    titleHi: 'पुष्पांजलि',
    titleEn: 'Pushpanjali',
    subtitleHi: 'मंत्रपुष्पांजलि एवं पुष्प अर्पण विधि',
    subtitleEn: 'Mantra Pushpanjali & flower offering verses',
    icon: 'flower-tulip-outline',
  },
};

const SacredSectionScreen: React.FC = () => {
  const { isDark } = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteType>();
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const section: SacredSectionKey = route.params?.section || 'sankalp';
  const meta = SECTION_META[section];
  const api = sacredApiBySection[section];

  const [categories, setCategories] = useState<SacredCategoryItem[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [items, setItems] = useState<SacredContentItem[]>([]);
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

  const loadData = useCallback(
    async (catId: string = selectedCategoryId, isRefresh = false) => {
      if (!isRefresh) setLoading(true);
      try {
        const [cats, list] = await Promise.all([
          api.getCategories({ page: 1, limit: 50 }),
          catId === 'all'
            ? api.getAll({ page: 1, limit: 100 })
            : api.getByCategory(catId),
        ]);
        setCategories(cats);
        setItems(list);
      } catch {
        // Error toast handled by axios interceptor
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [api, selectedCategoryId],
  );

  useEffect(() => {
    setSelectedCategoryId('all');
    setSearchQuery('');
    loadData('all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const handleSelectCategory = async (catId: string) => {
    setSelectedCategoryId(catId);
    setLoading(true);
    try {
      const list =
        catId === 'all'
          ? await api.getAll({ page: 1, limit: 100 })
          : await api.getByCategory(catId);
      setItems(list);
    } catch {
      // handled by interceptor
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const catName =
        item.categoryId && typeof item.categoryId === 'object'
          ? item.categoryId.name
          : '';
      return (
        item.title?.toLowerCase().includes(q) ||
        item.description?.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery]);

  const getCategoryLabel = (item: SacredContentItem) => {
    if (item.categoryId && typeof item.categoryId === 'object') {
      return item.categoryId.name;
    }
    const found = categories.find((c) => c._id === item.categoryId);
    return found?.name || '';
  };

  const renderItem = ({ item }: { item: SacredContentItem }) => {
    const catLabel = getCategoryLabel(item);
    return (
      <TouchableOpacity
        activeOpacity={0.78}
        onPress={() =>
          navigation.navigate('SacredDetail', {
            kind: section,
            id: item._id,
            item,
          })
        }
        style={[styles.itemCard, { backgroundColor: cardBg, borderColor: borderCol }]}
      >
        <View style={[styles.itemIconBox, { backgroundColor: roseBg, borderColor: roseBorder }]}>
          <MaterialCommunityIcons name={meta.icon} size={20} color={accentColor} />
        </View>

        <View style={styles.itemBody}>
          {!!catLabel && (
            <View style={[styles.catBadge, { backgroundColor: subtleBg, borderColor: borderCol }]}>
              <Text style={[styles.catBadgeText, { color: accentColor }]} numberOfLines={1}>
                {catLabel}
              </Text>
            </View>
          )}
          <Text style={[styles.itemTitle, { color: textPrimary }]} numberOfLines={1}>
            {item.title}
          </Text>
          {!!item.description && (
            <Text style={[styles.itemDesc, { color: textMuted }]} numberOfLines={2}>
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
          <Text style={[styles.headerTitle, { color: accentColor }]} numberOfLines={1}>
            {isHi ? meta.titleHi : meta.titleEn}
          </Text>
          <Text style={[styles.headerSubtitle, { color: textMuted }]} numberOfLines={1}>
            {isHi ? meta.subtitleHi : meta.subtitleEn}
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchSection, { backgroundColor: headerBg, borderBottomColor: borderCol }]}>
        <View style={[styles.searchWrap, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={15} color={textMuted} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={isHi ? 'शीर्षक या विवरण खोजें...' : 'Search title or description...'}
            placeholderTextColor={textMuted}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x" size={15} color={textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Strip */}
        {categories.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <TouchableOpacity
              onPress={() => handleSelectCategory('all')}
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
                  onPress={() => handleSelectCategory(cat._id)}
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
                    {cat.name}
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
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadData(selectedCategoryId, true);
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
              <MaterialCommunityIcons name={meta.icon} size={28} color={accentColor} />
              <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                {isHi ? 'कोई सामग्री उपलब्ध नहीं है' : 'No content available'}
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
  headerTitle: { fontSize: 17, fontWeight: '700' },
  headerSubtitle: { fontSize: 11, marginTop: 1 },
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
  searchInput: { flex: 1, fontSize: 13, paddingVertical: 0 },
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
  chipText: { fontSize: 12, fontWeight: '600' },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  listContent: { padding: 14, gap: 10 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  itemIconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: { flex: 1 },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    marginBottom: 4,
  },
  catBadgeText: { fontSize: 10, fontWeight: '700' },
  itemTitle: { fontSize: 14, fontWeight: '700' },
  itemDesc: { fontSize: 11.5, lineHeight: 16, marginTop: 2 },
  emptyCard: {
    marginTop: 24,
    padding: 28,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 14, fontWeight: '600' },
});

export default SacredSectionScreen;
