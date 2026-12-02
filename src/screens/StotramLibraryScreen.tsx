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
import {
  StotramCategory,
  StotramSubCategory,
  StotramSubCategoryQueryParams,
} from '../types/stotram';
import {
  stotramCategoryApi,
  stotramSubCategoryApi,
} from '../api/stotram';

const { width } = Dimensions.get('window');

const PRIMARY_MAROON = '#8B1D1D';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

// Helper icon resolver for categories
const getCategoryIcon = (categoryName: string): { iconName: string; symbolText?: string } => {
  const name = categoryName.toLowerCase();
  if (name.includes('shiv') || name.includes('शिव') || name.includes('महादेव') || name.includes('rudra') || name.includes('रुद्र')) {
    return { iconName: 'water', symbolText: 'ॐ' };
  }
  if (name.includes('vishnu') || name.includes('विष्णु') || name.includes('narayan') || name.includes('नारायण')) {
    return { iconName: 'creation', symbolText: 'ॐ' };
  }
  if (name.includes('ganesh') || name.includes('गणेश') || name.includes('विनायक')) {
    return { iconName: 'om', symbolText: '卐' };
  }
  if (name.includes('durga') || name.includes('दुर्गा') || name.includes('kali') || name.includes('काली') || name.includes('devi') || name.includes('देवी')) {
    return { iconName: 'shield-sword-outline' };
  }
  if (name.includes('lakshmi') || name.includes('लक्ष्मी')) {
    return { iconName: 'gold' };
  }
  if (name.includes('hanuman') || name.includes('हनुमान') || name.includes('maruti')) {
    return { iconName: 'weather-sunny' };
  }
  if (name.includes('surya') || name.includes('सूर्य') || name.includes('navagraha') || name.includes('नवग्रह')) {
    return { iconName: 'white-balance-sunny' };
  }
  if (name.includes('ram') || name.includes('राम')) {
    return { iconName: 'bow-arrow' };
  }
  if (name.includes('krishna') || name.includes('कृष्ण')) {
    return { iconName: 'feather' };
  }
  return { iconName: 'book-open-page-variant' };
};

const StotramLibraryScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  // Navigation hierarchy state:
  // 1. Categories: selectedCategory === null
  // 2. Subcategories: selectedCategory !== null, stack has parents if nested
  const [categories, setCategories] = useState<StotramCategory[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<StotramCategory | null>(null);

  // Dynamic stack of parent subcategories (for unlimited nesting depth)
  const [subCategoryStack, setSubCategoryStack] = useState<StotramSubCategory[]>([]);
  // Subcategories displayed at the current active depth
  const [currentLevelSubCategories, setCurrentLevelSubCategories] = useState<StotramSubCategory[]>([]);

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

  // 1. Load Categories via GET /stotram-category/get-all
  const loadCategories = useCallback(async (refresh: boolean = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setApiError(null);
      const data = await stotramCategoryApi.getAll();
      setCategories(data);
    } catch (err) {
      console.error('Failed to load categories from /stotram-category/get-all:', err);
      setApiError('स्तोत्र श्रेणियां लोड नहीं हो सकीं। कृपया पुनः प्रयास करें।');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadCategories(false);
  }, [loadCategories]);

  // Current active parent subcategory (top of stack)
  const currentParentSubCategory = useMemo<StotramSubCategory | null>(() => {
    if (subCategoryStack.length === 0) return null;
    return subCategoryStack[subCategoryStack.length - 1];
  }, [subCategoryStack]);

  // 2. Fetch Subcategories for Current Active Level
  // If parentSubCatId is provided: GET /stotram-sub-category/get-all?parentSubCategoryId=...
  // If parentSubCatId is null: GET /stotram-sub-category/get-all?categoryId=...
  const loadSubCategoriesForLevel = useCallback(
    async (categoryId: string, parentSubCatId: string | null) => {
      try {
        setIsLoadingSubCategories(true);
        setApiError(null);

        const params: StotramSubCategoryQueryParams = {
          isActive: true,
        };
        if (parentSubCatId) {
          params.parentSubCategoryId = parentSubCatId;
        } else {
          params.categoryId = categoryId;
        }

        const subs = await stotramSubCategoryApi.getAll(params);
        setCurrentLevelSubCategories(subs);
      } catch (err) {
        console.error('Failed to load stotram subcategories for level:', err);
        setApiError('उपश्रेणियां लोड करने में समस्या आई।');
      } finally {
        setIsLoadingSubCategories(false);
      }
    },
    []
  );

  // 3. User taps a Category -> Enter Level 1 Subcategories
  const handleSelectCategory = (category: StotramCategory) => {
    setSelectedCategory(category);
    setSubCategoryStack([]);
    setSearchQuery('');
    loadSubCategoriesForLevel(category._id, null);
  };

  // 4. User taps a Subcategory -> Check for nested subcategories, or open Stotram Detail
  const handleSelectSubCategory = async (subCategory: StotramSubCategory) => {
    setSearchQuery('');
    try {
      setLoadingSubCatId(subCategory._id);

      // Check if there are inner nested subcategories under this subcategory!
      const nestedSubs = await stotramSubCategoryApi.getAll({
        parentSubCategoryId: subCategory._id,
        isActive: true,
      });

      if (nestedSubs.length > 0) {
        // There are nested subcategories! Push subCategory into stack and display inner subcategories
        setSubCategoryStack((prev) => [...prev, subCategory]);
        setCurrentLevelSubCategories(nestedSubs);
        return;
      }

      // No more nested subcategories -> Final leaf subcategory!
      // Navigate directly to Stotram's OWN detail screen
      navigation.navigate('StotramDetail', { stotramId: subCategory._id });
    } catch (err) {
      console.error('Error selecting stotram subcategory:', err);
      // Fallback navigate to detail if leaf
      navigation.navigate('StotramDetail', { stotramId: subCategory._id });
    } finally {
      setLoadingSubCatId(null);
    }
  };

  // Back button handler to step up one level at a time
  const handleBack = () => {
    if (subCategoryStack.length > 0) {
      // Step up one level in nested subcategories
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
        (sub.title && sub.title.toLowerCase().includes(q)) ||
        (sub.description && sub.description.toLowerCase().includes(q))
    );
  }, [currentLevelSubCategories, searchQuery]);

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
    if (currentParentSubCategory) {
      const levelNum = currentParentSubCategory.level || subCategoryStack.length + 1;
      return {
        title: currentParentSubCategory.subCategoryName || currentParentSubCategory.title || (isHi ? 'स्तोत्र' : 'Stotram'),
        subtitle: `${selectedCategory?.categoryName || (isHi ? 'स्तोत्र' : 'Stotram')} • ${isHi ? `उपश्रेणी (स्तर ${levelNum})` : `Subcategory (Level ${levelNum})`}`,
      };
    }
    if (selectedCategory) {
      return {
        title: selectedCategory.categoryName,
        subtitle: isHi ? 'उपश्रेणी चुनें, फिर स्तोत्र विवरण' : 'Select subcategory, then view details',
      };
    }
    return {
      title: isHi ? 'स्तोत्र संग्रह' : 'Stotram Library',
      subtitle: isHi ? 'श्रेणी चुनें, फिर आंतरिक स्तोत्र व उपश्रेणी' : 'Select category, then inner stotram & subcategory',
    };
  }, [selectedCategory, currentParentSubCategory, subCategoryStack, isHi]);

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
            {/* Level 0: स्तोत्र */}
            <TouchableOpacity onPress={() => handleJumpToBreadcrumb(0)} activeOpacity={0.7}>
              <Text style={[styles.breadcrumbLink, { color: textMuted }]}>स्तोत्र</Text>
            </TouchableOpacity>

            <Icon name="chevron-right" size={11} color={textMuted} style={styles.breadcrumbChevron} />

            {/* Level 1: Category Name */}
            <TouchableOpacity onPress={() => handleJumpToBreadcrumb(1)} activeOpacity={0.7}>
              <Text
                style={[
                  styles.breadcrumbLink,
                  {
                    color: subCategoryStack.length === 0 ? accentColor : textMuted,
                    fontWeight: subCategoryStack.length === 0 ? '700' : '500',
                  },
                ]}
              >
                {selectedCategory.categoryName}
              </Text>
            </TouchableOpacity>

            {/* Level 2+: Nested Parent Subcategories */}
            {subCategoryStack.map((sub, idx) => {
              const isLast = idx === subCategoryStack.length - 1;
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
                      {sub.subCategoryName || sub.title}
                    </Text>
                  </TouchableOpacity>
                </React.Fragment>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Compact Flat Search Bar */}
      <View style={[styles.searchWrapper, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <View style={[styles.searchContainer, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={14} color={accentColor} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            placeholder={
              selectedCategory ? 'उपश्रेणी या स्तोत्र खोजें...' : 'स्तोत्र श्रेणी खोजें...'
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
            <Text style={[styles.retryText, { color: accentColor }]}>पुनः प्रयास</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Body Content */}
      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={[styles.loadingText, { color: textMuted }]}>स्तोत्र संग्रह लोड हो रहा है...</Text>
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
          {/* VIEW 1: Categories List (when selectedCategory === null) */}
          {!selectedCategory && (
            <View>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: textPrimary }]}>सभी स्तोत्र श्रेणियां</Text>
                <View style={[styles.badgePill, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.badgePillText, { color: accentColor }]}>
                    {displayedCategories.length} श्रेणियां
                  </Text>
                </View>
              </View>

              {displayedCategories.length === 0 ? (
                <View style={[styles.emptyBox, { borderColor: borderCol, backgroundColor: cardBg }]}>
                  <Icon name="inbox" size={28} color={textMuted} />
                  <Text style={[styles.emptyTitle, { color: textPrimary }]}>कोई श्रेणी नहीं मिली</Text>
                  <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                    {searchQuery ? 'अन्य शब्द खोजकर देखें' : 'श्रेणियां उपलब्ध नहीं हैं'}
                  </Text>
                </View>
              ) : (
                <View style={styles.subCategoriesList}>
                  {displayedCategories.map((category) => {
                    const iconMeta = getCategoryIcon(category.categoryName);
                    return (
                      <TouchableOpacity
                        key={category._id}
                        style={[
                          styles.subCategoryCard,
                          {
                            backgroundColor: cardBg,
                            borderColor: borderCol,
                          },
                        ]}
                        onPress={() => handleSelectCategory(category)}
                        activeOpacity={0.7}
                      >
                        <View style={[styles.categoryIconCircle, { backgroundColor: roseBg, marginBottom: 0, marginRight: 10 }]}>
                          {iconMeta.symbolText ? (
                            <Text style={[styles.categorySymbolText, { color: accentColor }]}>
                              {iconMeta.symbolText}
                            </Text>
                          ) : (
                            <MaterialCommunityIcons
                              name={iconMeta.iconName as any}
                              size={18}
                              color={accentColor}
                            />
                          )}
                        </View>
                        <View style={styles.subCategoryInfoCol}>
                          <Text style={[styles.subCategoryName, { color: textPrimary }]} numberOfLines={1}>
                            {category.categoryName}
                          </Text>
                          <Text style={[styles.subCategoryDesc, { color: textMuted }]} numberOfLines={1}>
                            उपश्रेणियां व स्तोत्र देखें
                          </Text>
                        </View>
                        <View style={styles.subCategoryRightAction}>
                          <Icon name="chevron-right" size={16} color={accentColor} />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}

          {/* VIEW 2: Subcategories List for Selected Category / Parent */}
          {selectedCategory && (
            <View>
              <View style={styles.sectionHeaderRow}>
                <View style={styles.subCatHeaderTitleCol}>
                  <Text style={[styles.sectionTitle, { color: textPrimary }]}>
                    {currentParentSubCategory
                      ? currentParentSubCategory.subCategoryName || currentParentSubCategory.title
                      : selectedCategory.categoryName}
                  </Text>
                  <Text style={[styles.sectionSubtitle, { color: textMuted }]}>
                    {currentParentSubCategory
                      ? `आंतरिक उपश्रेणियां (स्तर ${currentParentSubCategory.level || subCategoryStack.length + 1})`
                      : 'उपश्रेणी चुनें (स्तर 1)'}
                  </Text>
                </View>

                {isLoadingSubCategories && (
                  <ActivityIndicator size="small" color={accentColor} style={{ marginLeft: 8 }} />
                )}
              </View>

              {isLoadingSubCategories && displayedSubCategories.length === 0 ? (
                <View style={styles.subCatLoadingBox}>
                  <ActivityIndicator size="small" color={accentColor} />
                  <Text style={[styles.loadingText, { color: textMuted }]}>उपश्रेणियां लोड हो रही हैं...</Text>
                </View>
              ) : displayedSubCategories.length === 0 ? (
                <View style={[styles.emptyBox, { borderColor: borderCol, backgroundColor: cardBg }]}>
                  <Icon name="folder" size={28} color={textMuted} />
                  <Text style={[styles.emptyTitle, { color: textPrimary }]}>कोई उपश्रेणी नहीं मिली</Text>
                  <Text style={[styles.emptySubtitle, { color: textMuted }]}>
                    {searchQuery
                      ? 'खोज के अनुसार कोई उपश्रेणी नहीं मिली'
                      : 'इस श्रेणी के अंतर्गत अभी कोई उपश्रेणी उपलब्ध नहीं है'}
                  </Text>
                </View>
              ) : (
                <View style={styles.subCategoriesList}>
                  {displayedSubCategories.map((subCategory) => {
                    const isCardLoading = loadingSubCatId === subCategory._id;
                    const levelLabel = `स्तर ${subCategory.level || subCategoryStack.length + 1}`;
                    const subIconMeta = getCategoryIcon(
                      subCategory.subCategoryName || selectedCategory?.categoryName || ''
                    );

                    return (
                      <TouchableOpacity
                        key={subCategory._id}
                        style={[
                          styles.subCategoryCard,
                          {
                            backgroundColor: cardBg,
                            borderColor: isCardLoading ? accentColor : borderCol,
                          },
                        ]}
                        onPress={() => handleSelectSubCategory(subCategory)}
                        activeOpacity={0.7}
                        disabled={loadingSubCatId !== null}
                      >
                        <View style={[styles.categoryIconCircle, { backgroundColor: roseBg, marginBottom: 0, marginRight: 10 }]}>
                          {subIconMeta.symbolText ? (
                            <Text style={[styles.categorySymbolText, { color: accentColor }]}>
                              {subIconMeta.symbolText}
                            </Text>
                          ) : (
                            <MaterialCommunityIcons
                              name={subIconMeta.iconName as any}
                              size={18}
                              color={accentColor}
                            />
                          )}
                        </View>

                        <View style={styles.subCategoryInfoCol}>
                          <View style={styles.subCategoryTitleRow}>
                            <Text
                              style={[styles.subCategoryName, { color: textPrimary }]}
                              numberOfLines={1}
                            >
                              {subCategory.subCategoryName || subCategory.title}
                            </Text>
                            <View
                              style={[
                                styles.levelBadge,
                                { backgroundColor: roseBg, borderColor: roseBorder },
                              ]}
                            >
                              <Text style={[styles.levelBadgeText, { color: accentColor }]}>
                                {levelLabel}
                              </Text>
                            </View>
                          </View>

                          {Boolean(subCategory.description && subCategory.description.trim()) && (
                            <Text
                              style={[styles.subCategoryDesc, { color: textMuted }]}
                              numberOfLines={2}
                            >
                              {subCategory.description}
                            </Text>
                          )}
                        </View>

                        <View style={styles.subCategoryRightAction}>
                          {isCardLoading ? (
                            <ActivityIndicator size="small" color={accentColor} />
                          ) : (
                            <View style={[styles.chevronCircle, { backgroundColor: subtleBg }]}>
                              <Icon name="chevron-right" size={14} color={accentColor} />
                            </View>
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

export default StotramLibraryScreen;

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
    justifyContent: 'space-between',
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
  subCatHeaderTitleCol: {
    flex: 1,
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
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 12,
    marginBottom: 10,
  },
  categoryIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  categorySymbolText: {
    fontSize: 14,
    fontWeight: '700',
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
    minHeight: 32,
  },
  categoryCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#F3EFEA',
  },
  categoryActionText: {
    fontSize: 10,
    fontWeight: '600',
  },
  subCategoriesList: {
    gap: 8,
  },
  subCategoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  subCategoryIndexCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  subCategoryIndexText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  subCategoryInfoCol: {
    flex: 1,
  },
  subCategoryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 6,
  },
  subCategoryName: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
    marginRight: 6,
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
  subCategoryDesc: {
    fontSize: 10,
    marginTop: 3,
    lineHeight: 14,
  },
  subCategoryRightAction: {
    marginLeft: 6,
  },
  chevronCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subCatLoadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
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
