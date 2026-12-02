import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Dimensions,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme/ThemeContext';
import { MOCK_POOJAS } from '../data/mockPoojas';
import {
  Pooja,
  PoojaCategory,
  PoojaSubCategory,
  SubCategoryQueryParams,
} from '../types/pooja';
import {
  poojaApi,
  poojaCategoryApi,
  poojaSubCategoryApi,
} from '../api/pooja';

const { width } = Dimensions.get('window');

const PRIMARY_MAROON = '#8B1D1D';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Helper icon resolver for categories
const getCategoryIcon = (categoryName: string): { iconName: string; symbolText?: string } => {
  const name = categoryName.toLowerCase();
  if (name.includes('ganesh') || name.includes('गणेश') || name.includes('विनायक')) {
    return { iconName: 'om', symbolText: '卐' };
  }
  if (name.includes('shiv') || name.includes('शिव') || name.includes('महादेव')) {
    return { iconName: 'water', symbolText: 'ॐ' };
  }
  if (name.includes('vishnu') || name.includes('विष्णु') || name.includes('satyanarayan') || name.includes('सत्यनारायण')) {
    return { iconName: 'creation', symbolText: 'ॐ' };
  }
  if (name.includes('guru') || name.includes('गुरु')) {
    return { iconName: 'book-open-variant' };
  }
  if (name.includes('durga') || name.includes('दुर्गा') || name.includes('kali') || name.includes('काली')) {
    return { iconName: 'shield-sword-outline' };
  }
  if (name.includes('lakshmi') || name.includes('लक्ष्मी')) {
    return { iconName: 'gold' };
  }
  if (name.includes('hanuman') || name.includes('हनुमान')) {
    return { iconName: 'weather-sunny' };
  }
  if (name.includes('navagraha') || name.includes('नवग्रह')) {
    return { iconName: 'orbit' };
  }
  if (name.includes('hawan') || name.includes('हवन') || name.includes('यज्ञ')) {
    return { iconName: 'fire' };
  }
  return { iconName: 'hands-pray' };
};

const PoojaLibraryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  // Navigation hierarchy state:
  // 1. Categories: selectedCategory === null
  // 2. Subcategories: selectedCategory !== null, stack has parents if nested
  // 3. Poojas List: selectedSubCategory !== null (when multiple poojas in final subcategory)
  const [categories, setCategories] = useState<PoojaCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<PoojaCategory | null>(null);

  // Dynamic stack of parent subcategories (for unlimited nesting depth)
  const [subCategoryStack, setSubCategoryStack] = useState<PoojaSubCategory[]>([]);
  // Subcategories displayed at the current active depth
  const [currentLevelSubCategories, setCurrentLevelSubCategories] = useState<PoojaSubCategory[]>([]);

  // Selected final leaf subcategory (when multiple poojas exist to browse)
  const [selectedSubCategory, setSelectedSubCategory] = useState<PoojaSubCategory | null>(null);
  const [poojaItems, setPoojaItems] = useState<Pooja[]>([]);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Loading & error states
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingSubCategories, setIsLoadingSubCategories] = useState<boolean>(false);
  const [loadingSubCatId, setLoadingSubCatId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Theme tokens (Flat Maroon & White, zero elevations)
  const screenBg = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#161616' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const dividerCol = isDark ? '#262626' : '#F3EFEA';
  const roseBg = isDark ? '#2B1B1B' : '#FFF0ED';
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';

  // 1. Load Categories via GET /pooja-library-category/get-all
  const loadCategories = useCallback(async (refresh: boolean = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);
      const data = await poojaCategoryApi.getAll();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories from /pooja-library-category/get-all:', err);
      setApiError('पूजा श्रेणियां लोड नहीं हो सकीं।');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);

  // Current active parent subcategory (top of stack)
  const currentParentSubCategory = useMemo<PoojaSubCategory | null>(() => {
    if (subCategoryStack.length === 0) return null;
    return subCategoryStack[subCategoryStack.length - 1];
  }, [subCategoryStack]);

  // 2. Fetch Subcategories for Current Active Level
  // If parentSubCatId is provided: GET /pooja-library-sub-category/get-all?parentSubCategoryId=...
  // If parentSubCatId is null: GET /pooja-library-sub-category/get-all?categoryId=...
  const loadSubCategoriesForLevel = useCallback(
    async (categoryId: string, parentSubCatId: string | null) => {
      try {
        setIsLoadingSubCategories(true);
        setApiError(null);

        const params: SubCategoryQueryParams = {
          isActive: true,
        };
        if (parentSubCatId) {
          params.parentSubCategoryId = parentSubCatId;
        } else {
          params.categoryId = categoryId;
        }

        const subs = await poojaSubCategoryApi.getAll(params);
        setCurrentLevelSubCategories(subs);
      } catch (err) {
        console.error('Failed to load subcategories for level:', err);
        setApiError('उपश्रेणियां लोड करने में समस्या आई।');
      } finally {
        setIsLoadingSubCategories(false);
      }
    },
    []
  );

  // 3. User taps a Category -> Enter Level 1 Subcategories
  const handleSelectCategory = (category: PoojaCategory) => {
    setSelectedCategory(category);
    setSubCategoryStack([]);
    setSelectedSubCategory(null);
    setPoojaItems([]);
    setSearchQuery('');
    loadSubCategoriesForLevel(category._id, null);
  };

  // 4. User taps a Subcategory -> Go through nested subcategories until final subcategory, then inner detail screen
  const handleSelectSubCategory = async (subCategory: PoojaSubCategory) => {
    setSearchQuery('');
    try {
      setLoadingSubCatId(subCategory._id);

      // Check if there are inner nested subcategories under this subcategory!
      const nestedSubs = await poojaSubCategoryApi.getAll({
        parentSubCategoryId: subCategory._id,
        isActive: true,
      });

      if (nestedSubs.length > 0) {
        // There are nested subcategories! (e.g. Guru Pujan -> Guru Arti, or Guru Arti -> Guru Adesh)
        // Push subCategory into stack and display its inner nested subcategories!
        setSubCategoryStack((prev) => [...prev, subCategory]);
        setCurrentLevelSubCategories(nestedSubs);
        setSelectedSubCategory(null);
        setPoojaItems([]);
        return;
      }

      // No more nested subcategories -> This is the LAST FINAL SUBCATEGORY!
      // Fetch pooja(s) under this final subcategory
      const poojas = await poojaApi.getBySubCategoryId(subCategory._id);

      if (poojas.length === 1) {
        // Exactly 1 pooja item -> Go directly to the inner detail screen!
        navigation.navigate('PoojaDetail', { poojaId: poojas[0].id });
        return;
      }

      if (poojas.length > 1) {
        // Multiple poojas exist under this final subcategory -> show pooja list
        setSubCategoryStack((prev) => [...prev, subCategory]);
        setSelectedSubCategory(subCategory);
        setPoojaItems(poojas);
        return;
      }

      // 0 pooja items found in API for this final subcategory
      // Check if local mock matches, or show final subcategory screen with content
      const matchedMock = MOCK_POOJAS.find(
        (p) =>
          p.title.toLowerCase().includes(subCategory.subCategoryName.toLowerCase()) ||
          (p.subCategory &&
            p.subCategory.toLowerCase().includes(subCategory.subCategoryName.toLowerCase()))
      );

      if (matchedMock) {
        navigation.navigate('PoojaDetail', { poojaId: matchedMock.id });
      } else {
        setSubCategoryStack((prev) => [...prev, subCategory]);
        setSelectedSubCategory(subCategory);
        setPoojaItems([]);
      }
    } catch (err) {
      console.error('Error selecting subcategory:', err);
    } finally {
      setLoadingSubCatId(null);
    }
  };

  // Back button handler to step up one level at a time
  const handleBack = () => {
    if (selectedSubCategory) {
      // Step out of poojas list back to parent subcategories
      setSelectedSubCategory(null);
      setPoojaItems([]);
      setSearchQuery('');
      const newStack = subCategoryStack.slice(0, subCategoryStack.length - 1);
      setSubCategoryStack(newStack);

      if (newStack.length > 0) {
        const parentId = newStack[newStack.length - 1]._id;
        loadSubCategoriesForLevel(selectedCategory!._id, parentId);
      } else {
        loadSubCategoriesForLevel(selectedCategory!._id, null);
      }
    } else if (subCategoryStack.length > 0) {
      // Step up one level in nested subcategories!
      const newStack = subCategoryStack.slice(0, subCategoryStack.length - 1);
      setSubCategoryStack(newStack);
      setSearchQuery('');

      if (newStack.length > 0) {
        const parentId = newStack[newStack.length - 1]._id;
        loadSubCategoriesForLevel(selectedCategory!._id, parentId);
      } else {
        loadSubCategoriesForLevel(selectedCategory!._id, null);
      }
    } else if (selectedCategory) {
      // Back to Categories list
      setSelectedCategory(null);
      setSubCategoryStack([]);
      setCurrentLevelSubCategories([]);
      setSearchQuery('');
    } else {
      // Exit screen
      navigation.goBack();
    }
  };

  // Jump directly to a specific breadcrumb level
  const handleJumpToBreadcrumb = (depth: number) => {
    setSearchQuery('');
    setSelectedSubCategory(null);
    setPoojaItems([]);

    if (depth === 0) {
      // Jump to Categories list
      setSelectedCategory(null);
      setSubCategoryStack([]);
      setCurrentLevelSubCategories([]);
    } else if (depth === 1) {
      // Jump to Category Root (Level 1)
      setSubCategoryStack([]);
      loadSubCategoriesForLevel(selectedCategory!._id, null);
    } else {
      // Jump to a specific parent subcategory in the stack
      const targetStack = subCategoryStack.slice(0, depth - 1);
      setSubCategoryStack(targetStack);
      const parentId = targetStack[targetStack.length - 1]._id;
      loadSubCategoriesForLevel(selectedCategory!._id, parentId);
    }
  };

  // Filter categories by search
  const displayedCategories = useMemo(() => {
    if (searchQuery.trim().length === 0) return categories;
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((cat) => cat.categoryName.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  // Filter current level subcategories by search
  const displayedSubCategories = useMemo(() => {
    if (searchQuery.trim().length === 0) return currentLevelSubCategories;
    const q = searchQuery.trim().toLowerCase();
    return currentLevelSubCategories.filter(
      (sub) =>
        sub.subCategoryName.toLowerCase().includes(q) ||
        (sub.description && sub.description.toLowerCase().includes(q))
    );
  }, [currentLevelSubCategories, searchQuery]);

  // Filter pooja items by search
  const displayedPoojaItems = useMemo(() => {
    if (searchQuery.trim().length === 0) return poojaItems;
    const q = searchQuery.trim().toLowerCase();
    return poojaItems.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.titleHindi && p.titleHindi.toLowerCase().includes(q)) ||
        (p.sectionType && p.sectionType.toLowerCase().includes(q))
    );
  }, [poojaItems, searchQuery]);

  // Refresh handler
  const handleRefresh = () => {
    if (selectedCategory) {
      const parentId = currentParentSubCategory ? currentParentSubCategory._id : null;
      loadSubCategoriesForLevel(selectedCategory._id, parentId);
    } else {
      loadCategories(true);
    }
  };

  // Header Title & Subtitle helper
  const headerInfo = useMemo(() => {
    if (selectedSubCategory) {
      return {
        title: selectedSubCategory.subCategoryName,
        subtitle: `${selectedCategory?.categoryName || (isHi ? 'पूजा' : 'Pooja')} • ${isHi ? 'उपलब्ध विधि' : 'Available Vidhi'}`,
      };
    }
    if (currentParentSubCategory) {
      const levelNum = currentParentSubCategory.level || subCategoryStack.length + 1;
      return {
        title: currentParentSubCategory.subCategoryName,
        subtitle: `${selectedCategory?.categoryName || (isHi ? 'पूजा' : 'Pooja')} • ${isHi ? `उपश्रेणी (स्तर ${levelNum})` : `Subcategory (Level ${levelNum})`}`,
      };
    }
    if (selectedCategory) {
      return {
        title: selectedCategory.categoryName,
        subtitle: isHi ? 'उपश्रेणी चुनें, फिर विधि विवरण' : 'Select subcategory, then view details',
      };
    }
    return {
      title: isHi ? 'पूजा श्रेणियां' : 'Pooja Categories',
      subtitle: isHi ? 'श्रेणी चुनें, फिर आंतरिक उपश्रेणी' : 'Select category, then inner subcategory',
    };
  }, [selectedCategory, currentParentSubCategory, subCategoryStack, selectedSubCategory, isHi]);

  return (
    <View style={[styles.container, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Flat Maroon & White Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 6,
            backgroundColor: headerBg,
            borderBottomColor: borderCol,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={handleBack}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="chevron-left" size={24} color={accentColor} />
          </TouchableOpacity>
          <View style={styles.headerTextCol}>
            <Text style={[styles.headerTitle, { color: accentColor }]} numberOfLines={1}>
              {headerInfo.title}
            </Text>
            <Text style={[styles.headerSubtitle, { color: textMuted }]} numberOfLines={1}>
              {headerInfo.subtitle}
            </Text>
          </View>
        </View>
      </View>

      {/* Interactive Breadcrumb Navigation Strip */}
      {selectedCategory && (
        <View style={[styles.breadcrumbStrip, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.breadcrumbContent}>
            {/* Level 0: पूजा */}
            <TouchableOpacity onPress={() => handleJumpToBreadcrumb(0)} activeOpacity={0.7}>
              <Text style={[styles.breadcrumbLink, { color: textMuted }]}>पूजा</Text>
            </TouchableOpacity>

            <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />

            {/* Level 1: Category Name */}
            <TouchableOpacity onPress={() => handleJumpToBreadcrumb(1)} activeOpacity={0.7}>
              <Text
                style={[
                  styles.breadcrumbLink,
                  {
                    color: subCategoryStack.length === 0 && !selectedSubCategory ? accentColor : textMuted,
                    fontWeight: subCategoryStack.length === 0 && !selectedSubCategory ? '700' : '500',
                  },
                ]}
              >
                {selectedCategory.categoryName}
              </Text>
            </TouchableOpacity>

            {/* Level 2+: Nested Parent Subcategories */}
            {subCategoryStack.map((sub, idx) => {
              const isLast = idx === subCategoryStack.length - 1 && !selectedSubCategory;
              return (
                <React.Fragment key={sub._id}>
                  <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />
                  <TouchableOpacity
                    onPress={() => handleJumpToBreadcrumb(idx + 2)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.breadcrumbLink,
                        {
                          color: isLast ? accentColor : textMuted,
                          fontWeight: isLast ? '700' : '500',
                        },
                      ]}
                    >
                      {sub.subCategoryName}
                    </Text>
                  </TouchableOpacity>
                </React.Fragment>
              );
            })}

            {/* Final Subcategory Pooja View */}
            {selectedSubCategory && (
              <>
                <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />
                <Text style={[styles.breadcrumbLink, { color: accentColor, fontWeight: '700' }]}>
                  विधि
                </Text>
              </>
            )}
          </ScrollView>
        </View>
      )}

      {/* Search Input Bar */}
      <View style={[styles.searchBarContainer, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <View style={[styles.searchBox, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={14} color={textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            placeholder={
              selectedSubCategory
                ? 'पूजा या विधि खोजें'
                : selectedCategory
                ? 'उपश्रेणी खोजें'
                : 'पूजा श्रेणी खोजें (जैसे गणेश, शिव, गुरु)'
            }
            placeholderTextColor={textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="x" size={14} color={textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Error / Retry Banner */}
      {apiError && !isLoading && (
        <View style={[styles.errorBanner, { backgroundColor: roseBg, borderColor: roseBorder }]}>
          <Text style={[styles.errorBannerText, { color: accentColor }]}>{apiError}</Text>
          <TouchableOpacity onPress={handleRefresh} hitSlop={{ top: 6, bottom: 6, left: 8, right: 8 }}>
            <Text style={[styles.retryLinkText, { color: accentColor }]}>पुनः प्रयास करें</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Scrollable Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.scrollContent, { flexGrow: 1, paddingBottom: 28 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled={true}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[PRIMARY_MAROON]}
            tintColor={PRIMARY_MAROON}
          />
        }
      >
        {/* ============================================================
            STEP 1: CATEGORIES LIST (GET /pooja-library-category/get-all)
           ============================================================ */}
        {!selectedCategory && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <MaterialCommunityIcons name="book-open-page-variant-outline" size={14} color={accentColor} />
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  उपलब्ध पूजा श्रेणियां
                </Text>
              </View>
              {isLoading ? (
                <ActivityIndicator size="small" color={accentColor} />
              ) : (
                <Text style={[styles.countBadge, { color: textMuted }]}>
                  {displayedCategories.length} श्रेणियां
                </Text>
              )}
            </View>

            {/* Categories List Cards (List-wise with Logo, Title, Subtitle & Chevron) */}
            <View style={styles.subCategoryListContainer}>
              {displayedCategories.map((cat) => {
                const iconMeta = getCategoryIcon(cat.categoryName);
                return (
                  <TouchableOpacity
                    key={cat._id}
                    style={[
                      styles.subCategoryCard,
                      {
                        backgroundColor: cardBg,
                        borderColor: borderCol,
                      },
                    ]}
                    onPress={() => handleSelectCategory(cat)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.categoryIconCircle, { backgroundColor: roseBg, marginRight: 10 }]}>
                      {iconMeta.symbolText ? (
                        <Text style={[styles.categorySymbolText, { color: accentColor }]}>
                          {iconMeta.symbolText}
                        </Text>
                      ) : (
                        <MaterialCommunityIcons
                          name={iconMeta.iconName as any}
                          size={19}
                          color={accentColor}
                        />
                      )}
                    </View>

                    <View style={styles.subCategoryInfoCol}>
                      <Text style={[styles.subCategoryName, { color: textPrimary }]} numberOfLines={1}>
                        {cat.categoryName}
                      </Text>
                      <Text style={[styles.subCategoryDesc, { color: textMuted }]} numberOfLines={1}>
                        उपश्रेणियां व विधि देखें
                      </Text>
                    </View>

                    <View style={styles.subCategoryRight}>
                      <Icon name="chevron-right" size={16} color={accentColor} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {displayedCategories.length === 0 && !isLoading && (
              <View style={styles.emptyBox}>
                <Icon name="inbox" size={32} color={textMuted} />
                <Text style={[styles.emptyText, { color: textMuted, marginTop: 8 }]}>
                  कोई श्रेणी नहीं मिली।
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ============================================================
            STEP 2: SUBCATEGORIES (Supports Unlimited Inner Nested Subcategories)
           ============================================================ */}
        {selectedCategory && !selectedSubCategory && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <MaterialCommunityIcons name="layers-outline" size={14} color={accentColor} />
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  {currentParentSubCategory
                    ? `${currentParentSubCategory.subCategoryName} की उपश्रेणियां`
                    : `${selectedCategory.categoryName} की उपश्रेणियां`}
                </Text>
              </View>
              {isLoadingSubCategories ? (
                <ActivityIndicator size="small" color={accentColor} />
              ) : (
                <Text style={[styles.countBadge, { color: textMuted }]}>
                  {displayedSubCategories.length} उपलब्ध
                </Text>
              )}
            </View>

            {/* Subcategories List Cards (List-wise with Logo, Title, Level & Chevron) */}
            <View style={styles.subCategoryListContainer}>
              {displayedSubCategories.map((sub) => {
                const isItemLoading = loadingSubCatId === sub._id;
                const levelNum = sub.level || subCategoryStack.length + 1;
                const subIconMeta = getCategoryIcon(sub.subCategoryName || selectedCategory?.categoryName || '');

                return (
                  <TouchableOpacity
                    key={sub._id}
                    style={[
                      styles.subCategoryCard,
                      {
                        backgroundColor: cardBg,
                        borderColor: borderCol,
                      },
                    ]}
                    onPress={() => handleSelectSubCategory(sub)}
                    activeOpacity={0.75}
                    disabled={isItemLoading}
                  >
                    {/* Left Logo / Icon */}
                    <View style={[styles.categoryIconCircle, { backgroundColor: roseBg, marginRight: 10 }]}>
                      {subIconMeta.symbolText ? (
                        <Text style={[styles.categorySymbolText, { color: accentColor }]}>
                          {subIconMeta.symbolText}
                        </Text>
                      ) : (
                        <MaterialCommunityIcons
                          name={subIconMeta.iconName as any}
                          size={19}
                          color={accentColor}
                        />
                      )}
                    </View>

                    {/* Middle Info */}
                    <View style={styles.subCategoryInfoCol}>
                      <View style={styles.subCategoryTitleRow}>
                        <Text style={[styles.subCategoryName, { color: textPrimary }]} numberOfLines={1}>
                          {sub.subCategoryName}
                        </Text>
                        <View style={[styles.levelBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                          <Text style={[styles.levelBadgeText, { color: accentColor }]}>
                            स्तर {levelNum}
                          </Text>
                        </View>
                      </View>

                      {sub.description && sub.description.trim().length > 0 ? (
                        <Text style={[styles.subCategoryDesc, { color: textMuted }]} numberOfLines={1}>
                          {sub.description}
                        </Text>
                      ) : (
                        <Text style={[styles.subCategoryDesc, { color: textMuted }]}>
                          आगे की उपश्रेणी / विधि देखें
                        </Text>
                      )}
                    </View>

                    {/* Right Action */}
                    <View style={styles.subCategoryRight}>
                      {isItemLoading ? (
                        <ActivityIndicator size="small" color={accentColor} />
                      ) : (
                        <Icon name="chevron-right" size={16} color={textMuted} />
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {displayedSubCategories.length === 0 && !isLoadingSubCategories && (
              <View style={styles.emptyBox}>
                <Icon name="folder" size={32} color={textMuted} />
                <Text style={[styles.emptyText, { color: textMuted, marginTop: 8 }]}>
                  इस श्रेणी में कोई उपश्रेणी उपलब्ध नहीं है।
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ============================================================
            STEP 3: MULTIPLE POOJAS VIEW (When leaf subcategory has multiple items)
           ============================================================ */}
        {selectedSubCategory && (
          <View>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <MaterialCommunityIcons name="file-document-outline" size={14} color={accentColor} />
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  {selectedSubCategory.subCategoryName} - उपलब्ध विधि
                </Text>
              </View>
              <Text style={[styles.countBadge, { color: textMuted }]}>
                {displayedPoojaItems.length} उपलब्ध
              </Text>
            </View>

            <View style={styles.subCategoryListContainer}>
              {displayedPoojaItems.map((pooja, index) => {
                const formattedNum = String(index + 1).padStart(2, '0');
                const title = pooja.titleHindi || pooja.title;

                return (
                  <TouchableOpacity
                    key={pooja.id}
                    style={[
                      styles.subCategoryCard,
                      {
                        backgroundColor: cardBg,
                        borderColor: borderCol,
                      },
                    ]}
                    onPress={() => navigation.navigate('PoojaDetail', { poojaId: pooja.id })}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.indexPill, { backgroundColor: roseBg }]}>
                      <Text style={[styles.indexPillText, { color: accentColor }]}>
                        {formattedNum}
                      </Text>
                    </View>

                    <View style={styles.subCategoryInfoCol}>
                      <Text style={[styles.subCategoryName, { color: textPrimary }]} numberOfLines={1}>
                        {title}
                      </Text>
                      {pooja.sectionType && (
                        <Text style={[styles.subCategoryDesc, { color: textMuted }]} numberOfLines={1}>
                          {pooja.sectionType}
                        </Text>
                      )}
                    </View>

                    {pooja.sectionType && (
                      <View style={[styles.typePill, { backgroundColor: roseBg }]}>
                        <Text style={[styles.typePillText, { color: accentColor }]}>
                          {pooja.sectionType}
                        </Text>
                      </View>
                    )}

                    <Icon name="chevron-right" size={16} color={textMuted} style={{ marginLeft: 6 }} />
                  </TouchableOpacity>
                );
              })}
            </View>

            {displayedPoojaItems.length === 0 && (
              <View style={[styles.emptyPoojaCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                <MaterialCommunityIcons name="book-clock-outline" size={32} color={accentColor} />
                <Text style={[styles.emptyPoojaTitle, { color: textPrimary }]}>
                  पूजा विधि शीघ्र उपलब्ध होगी
                </Text>
                <Text style={[styles.emptyPoojaSubtitle, { color: textMuted }]}>
                  इस उपश्रेणी ({selectedSubCategory.subCategoryName}) के अंतर्गत सामग्री संकलित की जा रही है।
                </Text>
                <TouchableOpacity
                  style={[styles.backToSubBtn, { backgroundColor: roseBg, borderColor: roseBorder }]}
                  onPress={handleBack}
                >
                  <Text style={[styles.backToSubBtnText, { color: accentColor }]}>
                    पीछे जाएँ
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 9,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  headerTextCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  breadcrumbStrip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
  },
  breadcrumbContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbLink: {
    fontSize: 11,
  },
  breadcrumbChevron: {
    marginHorizontal: 4,
  },
  searchBarContainer: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  searchBox: {
    height: 34,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  searchIcon: {
    marginRight: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 11.5,
    paddingVertical: 0,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  errorBannerText: {
    fontSize: 11,
    flex: 1,
  },
  retryLinkText: {
    fontSize: 11,
    fontWeight: '700',
    marginLeft: 8,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  countBadge: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  categoryCard: {
    width: (width - 28 - 10) / 2,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  categoryCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  categoryIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categorySymbolText: {
    fontSize: 18,
    fontWeight: '700',
  },
  categoryCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  categoryCardCta: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  subCategoryListContainer: {
    gap: 8,
  },
  subCategoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  indexPill: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  indexPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  subCategoryInfoCol: {
    flex: 1,
    marginRight: 6,
  },
  subCategoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  subCategoryName: {
    fontSize: 12,
    fontWeight: '700',
  },
  levelBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
  },
  levelBadgeText: {
    fontSize: 9,
    fontWeight: '700',
  },
  subCategoryDesc: {
    fontSize: 10.5,
  },
  subCategoryRight: {
    marginLeft: 4,
  },
  typePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typePillText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 12,
  },
  emptyPoojaCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 10,
  },
  emptyPoojaTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 10,
    marginBottom: 4,
  },
  emptyPoojaSubtitle: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 14,
  },
  backToSubBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  backToSubBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

export default PoojaLibraryScreen;
