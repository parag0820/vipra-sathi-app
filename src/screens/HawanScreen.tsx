import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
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
import { hawanApi } from '../api/hawan';
import { HawanCategory, HawanContentItem, HawanSubCategory } from '../types/hawan';

const PRIMARY_MAROON = '#8B1D1D';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const getHawanIcon = (name: string): { iconName: string; symbolText?: string } => {
  const lower = name.toLowerCase();
  if (lower.includes('ganesh') || lower.includes('ganapati') || lower.includes('गणेश') || lower.includes('गणपति')) {
    return { iconName: 'om', symbolText: '卐' };
  }
  if (lower.includes('rudra') || lower.includes('shiv') || lower.includes('रुद्र') || lower.includes('शिव')) {
    return { iconName: 'water', symbolText: 'ॐ' };
  }
  if (lower.includes('navagraha') || lower.includes('नवग्रह')) {
    return { iconName: 'orbit' };
  }
  if (lower.includes('vastu') || lower.includes('वास्तु')) {
    return { iconName: 'home-outline' };
  }
  if (lower.includes('lakshmi') || lower.includes('लक्ष्मी')) {
    return { iconName: 'gold' };
  }
  return { iconName: 'fire' };
};

const HawanScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  // Navigation hierarchy state (matches Pooja workflow):
  // 1. Categories: selectedCategory === null
  // 2. Subcategories: selectedCategory !== null, stack tracks parent subcategories
  // 3. Leaf Content List: selectedSubCategory !== null (when multiple content items exist)
  const [categories, setCategories] = useState<HawanCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<HawanCategory | null>(null);

  const [subCategoryStack, setSubCategoryStack] = useState<HawanSubCategory[]>([]);
  const [currentLevelSubCategories, setCurrentLevelSubCategories] = useState<HawanSubCategory[]>([]);

  const [selectedSubCategory, setSelectedSubCategory] = useState<HawanSubCategory | null>(null);
  const [contentItems, setContentItems] = useState<HawanContentItem[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingSubCategories, setIsLoadingSubCategories] = useState<boolean>(false);
  const [loadingSubCatId, setLoadingSubCatId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Flat Maroon & White theme tokens (Zero elevations/shadows)
  const screenBg = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#161616' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const roseBg = isDark ? '#2B1B1B' : '#FFF0ED';
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';

  // 1. Load Havan Categories via GET /havan/categories
  const loadCategories = useCallback(async (refresh: boolean = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);
      const data = await hawanApi.getCategories({ isActive: true });
      setCategories(data);
    } catch (err) {
      console.error('Failed to load havan categories:', err);
      setApiError(
        isHi
          ? 'हवन श्रेणियां लोड नहीं हो सकीं। कृपया पुनः प्रयास करें।'
          : 'Could not load Havan categories. Please try again.'
      );
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [isHi]);

  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);

  const currentParentSubCategory = useMemo<HawanSubCategory | null>(() => {
    if (subCategoryStack.length === 0) return null;
    return subCategoryStack[subCategoryStack.length - 1];
  }, [subCategoryStack]);

  // 2. Load Subcategories for Current Level
  const loadSubCategoriesForLevel = useCallback(
    async (categoryId: string, parentSubCatId: string | null) => {
      try {
        setIsLoadingSubCategories(true);
        setApiError(null);

        if (parentSubCatId) {
          const children = await hawanApi.getChildSubcategories(parentSubCatId, {
            isActive: true,
          });
          setCurrentLevelSubCategories(children);
        } else {
          const subs = await hawanApi.getSubcategoriesByCategoryId(categoryId, {
            isActive: true,
            parentSubcategoryId: null,
          });
          setCurrentLevelSubCategories(subs);
        }
      } catch (err) {
        console.error('Failed to load havan subcategories:', err);
        setApiError(
          isHi
            ? 'उपश्रेणियां लोड करने में समस्या आई।'
            : 'Could not load subcategories.'
        );
      } finally {
        setIsLoadingSubCategories(false);
      }
    },
    [isHi]
  );

  // 3. Select Category -> Enter Level 1 Subcategories (or direct content if no subcategories)
  const handleSelectCategory = async (category: HawanCategory) => {
    setSelectedCategory(category);
    setSubCategoryStack([]);
    setSelectedSubCategory(null);
    setContentItems([]);
    setSearchQuery('');

    try {
      setIsLoadingSubCategories(true);
      setApiError(null);

      const subs = await hawanApi.getSubcategoriesByCategoryId(category._id, {
        isActive: true,
      });

      // Only top-level subcategories (level 1 or parentSubcategoryId == null)
      const topLevelSubs = subs.filter((s) => !s.parentSubcategoryId);
      const effectiveSubs = topLevelSubs.length > 0 ? topLevelSubs : subs;

      if (effectiveSubs.length > 0) {
        setCurrentLevelSubCategories(effectiveSubs);
        return;
      }

      // If no subcategories exist under this category, check direct content
      const contents = await hawanApi.getAllContent({
        categoryId: category._id,
        isActive: true,
      });

      if (contents.length === 1) {
        navigation.navigate('HawanDetail', {
          contentId: contents[0]._id,
          contentItem: contents[0],
        });
        setSelectedCategory(null);
        return;
      }

      setCurrentLevelSubCategories([]);
      setContentItems(contents);
    } catch (err) {
      console.error('Failed selecting havan category:', err);
      setApiError(
        isHi
          ? 'हवन उपश्रेणियां लोड करने में समस्या आई।'
          : 'Could not load Havan subcategories.'
      );
    } finally {
      setIsLoadingSubCategories(false);
    }
  };

  // 4. Select Subcategory -> Traverse nested children until final leaf, then show content / detail
  const handleSelectSubCategory = async (subCategory: HawanSubCategory) => {
    setSearchQuery('');
    try {
      setLoadingSubCatId(subCategory._id);

      // Check for child subcategories using GET /havan/subcategories/:id/children
      const nestedSubs = await hawanApi.getChildSubcategories(subCategory._id, {
        isActive: true,
      });

      if (nestedSubs.length > 0) {
        setSubCategoryStack((prev) => [...prev, subCategory]);
        setCurrentLevelSubCategories(nestedSubs);
        setSelectedSubCategory(null);
        setContentItems([]);
        return;
      }

      // Leaf subcategory -> Fetch Havan Content via GET /havan/content?subcategoryId=...
      const contents = await hawanApi.getAllContent({
        subcategoryId: subCategory._id,
        includeDescendants: true,
        isActive: true,
      });

      if (contents.length === 1) {
        navigation.navigate('HawanDetail', {
          contentId: contents[0]._id,
          contentItem: contents[0],
        });
        return;
      }

      setSubCategoryStack((prev) => [...prev, subCategory]);
      setSelectedSubCategory(subCategory);
      setContentItems(contents);
    } catch (err) {
      console.error('Error selecting havan subcategory:', err);
      setApiError(
        isHi
          ? 'हवन विवरण लोड करने में समस्या आई।'
          : 'Could not load Havan details.'
      );
    } finally {
      setLoadingSubCatId(null);
    }
  };

  // Step back one level at a time
  const handleBack = () => {
    if (selectedSubCategory) {
      setSelectedSubCategory(null);
      setContentItems([]);
      setSearchQuery('');
      const newStack = subCategoryStack.slice(0, subCategoryStack.length - 1);
      setSubCategoryStack(newStack);

      if (newStack.length > 0) {
        loadSubCategoriesForLevel(selectedCategory!._id, newStack[newStack.length - 1]._id);
      } else {
        loadSubCategoriesForLevel(selectedCategory!._id, null);
      }
    } else if (subCategoryStack.length > 0) {
      const newStack = subCategoryStack.slice(0, subCategoryStack.length - 1);
      setSubCategoryStack(newStack);
      setSearchQuery('');

      if (newStack.length > 0) {
        loadSubCategoriesForLevel(selectedCategory!._id, newStack[newStack.length - 1]._id);
      } else {
        loadSubCategoriesForLevel(selectedCategory!._id, null);
      }
    } else if (selectedCategory) {
      setSelectedCategory(null);
      setSubCategoryStack([]);
      setCurrentLevelSubCategories([]);
      setContentItems([]);
      setSearchQuery('');
    } else {
      navigation.goBack();
    }
  };

  const handleJumpToBreadcrumb = (depth: number) => {
    setSearchQuery('');
    setSelectedSubCategory(null);
    setContentItems([]);

    if (depth === 0) {
      setSelectedCategory(null);
      setSubCategoryStack([]);
      setCurrentLevelSubCategories([]);
    } else if (depth === 1) {
      setSubCategoryStack([]);
      loadSubCategoriesForLevel(selectedCategory!._id, null);
    } else {
      const targetStack = subCategoryStack.slice(0, depth - 1);
      setSubCategoryStack(targetStack);
      loadSubCategoriesForLevel(selectedCategory!._id, targetStack[targetStack.length - 1]._id);
    }
  };

  const displayedCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.trim().toLowerCase();
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [categories, searchQuery]);

  const displayedSubCategories = useMemo(() => {
    if (!searchQuery.trim()) return currentLevelSubCategories;
    const q = searchQuery.trim().toLowerCase();
    return currentLevelSubCategories.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
    );
  }, [currentLevelSubCategories, searchQuery]);

  const displayedContentItems = useMemo(() => {
    if (!searchQuery.trim()) return contentItems;
    const q = searchQuery.trim().toLowerCase();
    return contentItems.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        (c.subtitle && c.subtitle.toLowerCase().includes(q)) ||
        (c.description && c.description.toLowerCase().includes(q))
    );
  }, [contentItems, searchQuery]);

  const handleRefresh = () => {
    if (selectedCategory) {
      const parentId = currentParentSubCategory ? currentParentSubCategory._id : null;
      loadSubCategoriesForLevel(selectedCategory._id, parentId);
    } else {
      loadCategories(true);
    }
  };

  const headerInfo = useMemo(() => {
    if (selectedSubCategory) {
      return {
        title: selectedSubCategory.name,
        subtitle: `${selectedCategory?.name || (isHi ? 'हवन' : 'Hawan')} • ${isHi ? 'उपलब्ध विधि' : 'Available Vidhi'}`,
      };
    }
    if (currentParentSubCategory) {
      const levelNum = currentParentSubCategory.level || subCategoryStack.length + 1;
      return {
        title: currentParentSubCategory.name,
        subtitle: `${selectedCategory?.name || (isHi ? 'हवन' : 'Hawan')} • ${isHi ? `उपश्रेणी (स्तर ${levelNum})` : `Subcategory (Level ${levelNum})`}`,
      };
    }
    if (selectedCategory) {
      return {
        title: selectedCategory.name,
        subtitle: isHi ? 'उपश्रेणी चुनें, फिर हवन विधि' : 'Select subcategory, then Havan Vidhi',
      };
    }
    return {
      title: isHi ? 'हवन श्रेणियां' : 'Havan Categories',
      subtitle: isHi ? 'श्रेणी चुनें, फिर आंतरिक उपश्रेणी व विधि' : 'Select category, then inner subcategory & vidhi',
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
            paddingTop: Math.max(insets.top, 8) + 4,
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
            <TouchableOpacity onPress={() => handleJumpToBreadcrumb(0)} activeOpacity={0.7}>
              <Text style={[styles.breadcrumbLink, { color: textMuted }]}>
                {isHi ? 'हवन' : 'Havan'}
              </Text>
            </TouchableOpacity>

            <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />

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
                {selectedCategory.name}
              </Text>
            </TouchableOpacity>

            {subCategoryStack.map((sub, idx) => {
              const isLast = idx === subCategoryStack.length - 1 && !selectedSubCategory;
              return (
                <React.Fragment key={sub._id}>
                  <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />
                  <TouchableOpacity onPress={() => handleJumpToBreadcrumb(idx + 2)} activeOpacity={0.7}>
                    <Text
                      style={[
                        styles.breadcrumbLink,
                        {
                          color: isLast ? accentColor : textMuted,
                          fontWeight: isLast ? '700' : '500',
                        },
                      ]}
                    >
                      {sub.name}
                    </Text>
                  </TouchableOpacity>
                </React.Fragment>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Search Bar */}
      <View style={[styles.searchWrapper, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <View style={[styles.searchContainer, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={14} color={accentColor} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            placeholder={
              selectedCategory
                ? isHi ? 'उपश्रेणी या हवन विधि खोजें...' : 'Search subcategory or Havan...'
                : isHi ? 'हवन श्रेणी खोजें...' : 'Search Havan category...'
            }
            placeholderTextColor={textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            clearButtonMode="while-editing"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="x" size={13} color={textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Error Banner */}
      {apiError && (
        <View style={[styles.errorBanner, { backgroundColor: roseBg, borderColor: roseBorder }]}>
          <Icon name="alert-circle" size={14} color={accentColor} />
          <Text style={[styles.errorText, { color: accentColor }]}>{apiError}</Text>
          <TouchableOpacity onPress={handleRefresh} style={styles.retryBtn}>
            <Text style={[styles.retryText, { color: accentColor }]}>
              {isHi ? 'पुनः प्रयास' : 'Retry'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Main Content */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={[styles.loadingText, { color: textMuted }]}>
            {isHi ? 'हवन संग्रह लोड हो रहा है...' : 'Loading Havan library...'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.contentScrollView}
          contentContainerStyle={[styles.contentContainer, { flexGrow: 1, paddingBottom: insets.bottom + 24 }]}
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
          {/* VIEW 1: Categories List (List-wise with Logo, Title, Subtitle & Chevron) */}
          {!selectedCategory && (
            <View>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  {isHi ? 'सभी हवन श्रेणियां' : 'All Havan Categories'}
                </Text>
                <View style={[styles.badgePill, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.badgePillText, { color: accentColor }]}>
                    {displayedCategories.length} {isHi ? 'श्रेणियां' : 'categories'}
                  </Text>
                </View>
              </View>

              {displayedCategories.length === 0 ? (
                <View style={[styles.emptyBox, { borderColor: borderCol, backgroundColor: cardBg }]}>
                  <Icon name="inbox" size={28} color={textMuted} />
                  <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                    {isHi ? 'कोई श्रेणी नहीं मिली' : 'No categories found'}
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                    {searchQuery
                      ? isHi ? 'अन्य शब्द खोजकर देखें' : 'Try searching a different keyword'
                      : isHi ? 'श्रेणियां उपलब्ध नहीं हैं' : 'No categories available'}
                  </Text>
                </View>
              ) : (
                <View style={styles.listContainer}>
                  {displayedCategories.map((cat) => {
                    const iconMeta = getHawanIcon(cat.name);
                    return (
                      <TouchableOpacity
                        key={cat._id}
                        style={[styles.listCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                        onPress={() => handleSelectCategory(cat)}
                        activeOpacity={0.75}
                      >
                        <View style={[styles.iconCircle, { backgroundColor: roseBg }]}>
                          {iconMeta.symbolText ? (
                            <Text style={[styles.symbolText, { color: accentColor }]}>{iconMeta.symbolText}</Text>
                          ) : (
                            <MaterialCommunityIcons name={iconMeta.iconName as any} size={19} color={accentColor} />
                          )}
                        </View>

                        <View style={styles.infoCol}>
                          <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>
                            {cat.name}
                          </Text>
                          <Text style={[styles.cardDesc, { color: textMuted }]} numberOfLines={1}>
                            {cat.description || (isHi ? 'उपश्रेणियां व हवन विधि देखें' : 'View subcategories & Havan Vidhi')}
                          </Text>
                        </View>

                        <Icon name="chevron-right" size={16} color={accentColor} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* VIEW 2: Subcategories List (or Direct Content if Category has no Subcategories) */}
          {selectedCategory && !selectedSubCategory && (
            <View>
              <View style={styles.sectionHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                    {currentParentSubCategory ? currentParentSubCategory.name : selectedCategory.name}
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: textMuted }]}>
                    {currentParentSubCategory
                      ? isHi
                        ? `आंतरिक उपश्रेणियां (स्तर ${currentParentSubCategory.level || subCategoryStack.length + 1})`
                        : `Inner subcategories (Level ${currentParentSubCategory.level || subCategoryStack.length + 1})`
                      : isHi
                        ? 'उपश्रेणी चुनें (स्तर 1)'
                        : 'Select subcategory (Level 1)'}
                  </Text>
                </View>
                {isLoadingSubCategories && <ActivityIndicator size="small" color={accentColor} />}
              </View>

              {isLoadingSubCategories && displayedSubCategories.length === 0 ? (
                <View style={styles.centerContainer}>
                  <ActivityIndicator size="small" color={accentColor} />
                  <Text style={[styles.loadingText, { color: textMuted }]}>
                    {isHi ? 'लोड हो रहा है...' : 'Loading...'}
                  </Text>
                </View>
              ) : displayedSubCategories.length > 0 ? (
                <View style={styles.listContainer}>
                  {displayedSubCategories.map((sub) => {
                    const isCardLoading = loadingSubCatId === sub._id;
                    const levelNum = sub.level || subCategoryStack.length + 1;
                    const iconMeta = getHawanIcon(sub.name || selectedCategory.name);

                    return (
                      <TouchableOpacity
                        key={sub._id}
                        style={[
                          styles.listCard,
                          {
                            backgroundColor: cardBg,
                            borderColor: isCardLoading ? accentColor : borderCol,
                          },
                        ]}
                        onPress={() => handleSelectSubCategory(sub)}
                        activeOpacity={0.75}
                        disabled={loadingSubCatId !== null}
                      >
                        <View style={[styles.iconCircle, { backgroundColor: roseBg }]}>
                          {iconMeta.symbolText ? (
                            <Text style={[styles.symbolText, { color: accentColor }]}>{iconMeta.symbolText}</Text>
                          ) : (
                            <MaterialCommunityIcons name={iconMeta.iconName as any} size={19} color={accentColor} />
                          )}
                        </View>

                        <View style={styles.infoCol}>
                          <View style={styles.titleRow}>
                            <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>
                              {sub.name}
                            </Text>
                            <View style={[styles.levelBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                              <Text style={[styles.levelBadgeText, { color: accentColor }]}>
                                {isHi ? `स्तर ${levelNum}` : `Level ${levelNum}`}
                              </Text>
                            </View>
                          </View>

                          <Text style={[styles.cardDesc, { color: textMuted }]} numberOfLines={1}>
                            {sub.description || (isHi ? 'आगे की उपश्रेणी / हवन विधि देखें' : 'View inner subcategory / Havan Vidhi')}
                          </Text>
                        </View>

                        {isCardLoading ? (
                          <ActivityIndicator size="small" color={accentColor} />
                        ) : (
                          <Icon name="chevron-right" size={16} color={accentColor} />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : displayedContentItems.length > 0 ? (
                <View style={styles.listContainer}>
                  {displayedContentItems.map((item) => (
                    <TouchableOpacity
                      key={item._id}
                      style={[styles.listCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                      onPress={() =>
                        navigation.navigate('HawanDetail', {
                          contentId: item._id,
                          contentItem: item,
                        })
                      }
                      activeOpacity={0.75}
                    >
                      <View style={[styles.iconCircle, { backgroundColor: roseBg }]}>
                        <MaterialCommunityIcons name="fire" size={19} color={accentColor} />
                      </View>
                      <View style={styles.infoCol}>
                        <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={[styles.cardDesc, { color: textMuted }]} numberOfLines={1}>
                          {item.subtitle || item.description || (isHi ? 'हवन विधि पढ़ें' : 'Read Havan Vidhi')}
                        </Text>
                      </View>
                      <Icon name="chevron-right" size={16} color={accentColor} />
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={[styles.emptyBox, { borderColor: borderCol, backgroundColor: cardBg }]}>
                  <Icon name="folder" size={28} color={textMuted} />
                  <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                    {isHi ? 'कोई उपश्रेणी नहीं मिली' : 'No subcategories found'}
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                    {isHi ? 'इस श्रेणी के अंतर्गत अभी कोई सामग्री उपलब्ध नहीं है' : 'No content available under this category yet'}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* VIEW 3: Final Leaf Subcategory Content List */}
          {selectedCategory && selectedSubCategory && (
            <View>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                  {selectedSubCategory.name}
                </Text>
                <View style={[styles.badgePill, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.badgePillText, { color: accentColor }]}>
                    {displayedContentItems.length} {isHi ? 'विधि' : 'items'}
                  </Text>
                </View>
              </View>

              {displayedContentItems.length === 0 ? (
                <View style={[styles.emptyBox, { borderColor: borderCol, backgroundColor: cardBg }]}>
                  <MaterialCommunityIcons name="fire" size={28} color={textMuted} />
                  <Text style={[styles.emptyTitle, { color: textPrimary }]}>
                    {isHi ? 'कोई हवन विधि नहीं मिली' : 'No Havan content found'}
                  </Text>
                  <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                    {isHi ? 'इस उपश्रेणी के लिए सामग्री शीघ्र उपलब्ध होगी' : 'Content for this subcategory will be available soon'}
                  </Text>
                </View>
              ) : (
                <View style={styles.listContainer}>
                  {displayedContentItems.map((item) => (
                    <TouchableOpacity
                      key={item._id}
                      style={[styles.listCard, { backgroundColor: cardBg, borderColor: borderCol }]}
                      onPress={() =>
                        navigation.navigate('HawanDetail', {
                          contentId: item._id,
                          contentItem: item,
                        })
                      }
                      activeOpacity={0.75}
                    >
                      <View style={[styles.iconCircle, { backgroundColor: roseBg }]}>
                        <MaterialCommunityIcons name="fire" size={19} color={accentColor} />
                      </View>
                      <View style={styles.infoCol}>
                        <Text style={[styles.cardTitle, { color: textPrimary }]} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={[styles.cardDesc, { color: textMuted }]} numberOfLines={1}>
                          {item.subtitle || item.description || (isHi ? 'हवन विधि पढ़ें' : 'Read Havan Vidhi')}
                        </Text>
                      </View>
                      <Icon name="chevron-right" size={16} color={accentColor} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default HawanScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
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
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  breadcrumbStrip: {
    borderBottomWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  breadcrumbContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbLink: {
    fontSize: 11,
    paddingVertical: 2,
  },
  breadcrumbChevron: {
    marginHorizontal: 5,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 34,
  },
  searchIcon: {
    marginRight: 7,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    paddingVertical: 0,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  errorText: {
    fontSize: 11,
    flex: 1,
    marginLeft: 8,
  },
  retryBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  retryText: {
    fontSize: 11,
    fontWeight: '600',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 11.5,
    marginTop: 8,
  },
  contentScrollView: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 10,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    borderWidth: 1,
  },
  badgePillText: {
    fontSize: 9.5,
    fontWeight: '600',
  },
  listContainer: {
    gap: 8,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  symbolText: {
    fontSize: 15,
    fontWeight: '700',
  },
  infoCol: {
    flex: 1,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  cardDesc: {
    fontSize: 10.5,
    marginTop: 2,
    lineHeight: 14,
  },
  levelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 8,
    borderWidth: 1,
  },
  levelBadgeText: {
    fontSize: 9,
    fontWeight: '600',
  },
  emptyBox: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 10.5,
    marginTop: 3,
    textAlign: 'center',
  },
});
