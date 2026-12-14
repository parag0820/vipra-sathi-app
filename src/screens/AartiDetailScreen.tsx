import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import AudioPlayerUI from '../components/AudioPlayerUI';
import RichHtmlContent from '../components/RichHtmlContent';
import { aartiSubCategoryApi } from '../api/aarti';
import { AartiSubCategory } from '../types/aarti';

type AartiDetailRouteProp = {
  key: string;
  name: 'AartiDetail';
  params: { aartiId: string };
};

const PRIMARY_MAROON = '#8B1D1D';
const SOFT_ROSE_BG = '#FFF0ED';
const BORDER_LIGHT = '#EFECE8';

const AartiDetailScreen: React.FC = () => {
  const route = useRoute<AartiDetailRouteProp>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { aartiId } = route.params;
  const { isDark } = useTheme();

  const [fontSizeOffset, setFontSizeOffset] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [aarti, setAarti] = useState<AartiSubCategory | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch live aarti details by ID from API
  const fetchAartiDetails = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await aartiSubCategoryApi.getById(aartiId);
      setAarti(data);
      if (typeof data.isFavorite === 'boolean') {
        setIsFavorite(data.isFavorite);
      }
    } catch (err) {
      console.error('Failed to fetch aarti detail:', err);
      setError('आरती विवरण लोड नहीं हो सका। कृपया पुनः प्रयास करें।');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAartiDetails();
  }, [aartiId]);

  // Theme styling tokens (Flat Maroon & White, zero elevation)
  const bgMain = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const borderDynamic = isDark ? '#2D2D2D' : BORDER_LIGHT;
  const roseBg = isDark ? '#2B1B1B' : SOFT_ROSE_BG;
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F8E6CE' : '#1C1917';
  const textSecondary = isDark ? '#9CA3AF' : '#78716C';

  const baseFontSize = Math.max(10.5, TYPOGRAPHY.detailBody + fontSizeOffset);

  // Display title & category
  const displayTitle = useMemo(() => {
    if (!aarti) return 'आरती';
    return aarti.title || aarti.subCategoryName || 'आरती';
  }, [aarti]);

  const categoryName = useMemo(() => {
    if (!aarti) return '';
    if (aarti.categoryId && typeof aarti.categoryId === 'object') {
      return aarti.categoryId.categoryName || '';
    }
    return typeof aarti.categoryId === 'string' ? aarti.categoryId : '';
  }, [aarti]);

  // Plain text stanzas if textEditor not provided
  const stanzas = useMemo(() => {
    const rawContent = aarti?.completeContent || aarti?.description;
    if (!rawContent) return [];
    return rawContent
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [aarti?.completeContent, aarti?.description]);

  // Handle opening PDF if available
  const handleOpenPdf = () => {
    if (aarti?.pdf) {
      Linking.openURL(aarti.pdf).catch((err) => {
        console.error('Could not open PDF URL:', err);
      });
    }
  };

  return (
    <View style={[styles.screenContainer, { backgroundColor: bgMain }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Clean Flat Top Header Bar */}
      <View
        style={[
          styles.headerContainer,
          {
            paddingTop: Math.max(insets.top, 10),
            backgroundColor: headerBg,
            borderBottomColor: borderDynamic,
          },
        ]}
      >
        <View style={styles.headerInnerRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
          >
            <Icon name="chevron-left" size={24} color={accentColor} />
          </TouchableOpacity>

          <View style={styles.headerTitleCol}>
            <Text
              style={[styles.headerTitle, { color: accentColor }]}
              numberOfLines={1}
              ellipsizeMode="tail"
            >
              {displayTitle}
            </Text>
            {categoryName ? (
              <Text style={[styles.headerCategorySubtitle, { color: textSecondary }]} numberOfLines={1}>
                {categoryName}
              </Text>
            ) : null}
          </View>

          {/* Right Header Controls: Font Zoom & Favorite */}
          <View style={styles.headerRightActions}>
            <View style={[styles.fontZoomGroup, { backgroundColor: roseBg, borderColor: roseBorder }]}>
              <TouchableOpacity
                onPress={() => setFontSizeOffset((prev) => Math.max(-2, prev - 1))}
                style={styles.zoomActionButton}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                activeOpacity={0.6}
              >
                <Text
                  style={[
                    styles.fontActionText,
                    {
                      fontSize: 11.5,
                      color: accentColor,
                      opacity: fontSizeOffset <= -2 ? 0.4 : 1,
                    },
                  ]}
                >
                  अ-
                </Text>
              </TouchableOpacity>

              <View style={[styles.zoomDivider, { backgroundColor: roseBorder }]} />

              <TouchableOpacity
                onPress={() => setFontSizeOffset((prev) => Math.min(6, prev + 1))}
                style={styles.zoomActionButton}
                hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                activeOpacity={0.6}
              >
                <Text
                  style={[
                    styles.fontActionText,
                    {
                      fontSize: 12.5,
                      color: accentColor,
                      opacity: fontSizeOffset >= 6 ? 0.4 : 1,
                    },
                  ]}
                >
                  अ+
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setIsFavorite((prev) => !prev)}
              style={[styles.favoriteButton, { backgroundColor: isFavorite ? roseBg : 'transparent' }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
            >
              <Icon
                name="heart"
                size={18}
                color={isFavorite ? accentColor : textSecondary}
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Screen Body */}
      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={[styles.loadingLabel, { color: textSecondary }]}>आरती पाठ लोड हो रहा है...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Icon name="alert-circle" size={32} color={accentColor} />
          <Text style={[styles.errorMsg, { color: textPrimary }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: accentColor }]}
            onPress={fetchAartiDetails}
            activeOpacity={0.8}
          >
            <Text style={styles.retryButtonText}>पुनः प्रयास करें</Text>
          </TouchableOpacity>
        </View>
      ) : !aarti ? (
        <View style={styles.center}>
          <Text style={{ color: textPrimary, fontSize: 13 }}>आरती उपलब्ध नहीं है</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={[styles.contentInner, { flexGrow: 1, paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          {/* Breadcrumb Tags Row */}
          {(categoryName || (aarti.ancestors && aarti.ancestors.length > 0)) && (
            <View style={styles.tagsRow}>
              {categoryName ? (
                <View style={[styles.categoryBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.categoryBadgeText, { color: accentColor }]}>{categoryName}</Text>
                </View>
              ) : null}

              {aarti.ancestors?.map((anc) => (
                <View
                  key={anc._id}
                  style={[styles.categoryBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}
                >
                  <Text style={[styles.categoryBadgeText, { color: accentColor }]}>
                    {anc.subCategoryName}
                  </Text>
                </View>
              ))}

              {aarti.pdf ? (
                <TouchableOpacity
                  style={[styles.pdfBadge, { borderColor: accentColor }]}
                  onPress={handleOpenPdf}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="file-pdf-box" size={13} color={accentColor} />
                  <Text style={[styles.pdfBadgeText, { color: accentColor }]}>PDF देखें</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {/* Audio Player if URL available */}
          {Boolean(aarti.audioFile && aarti.audioFile.trim()) && (
            <View style={styles.audioPlayerWrapper}>
              <AudioPlayerUI
                title={displayTitle}
                audioUrl={aarti.audioFile}
              />
            </View>
          )}

          {/* Aarti Content Card */}
          <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: borderDynamic }]}>
            {/* Title inside card */}
            <View style={[styles.cardHeader, { borderBottomColor: borderDynamic }]}>
              <Text style={[styles.cardTitle, { color: accentColor }]}>
                {displayTitle}
              </Text>
              {aarti.description ? (
                <Text style={[styles.cardSubtitle, { color: textSecondary }]}>
                  {aarti.description}
                </Text>
              ) : null}
            </View>

            {/* Main Stanzas / Rich Text Body */}
            <View style={styles.bodyTextContainer}>
              {aarti.textEditor && aarti.textEditor.trim().length > 0 ? (
                <RichHtmlContent
                  html={aarti.textEditor}
                  baseFontSize={baseFontSize}
                  isDark={isDark}
                  defaultTextAlign="center"
                />
              ) : stanzas.length > 0 ? (
                <View style={styles.stanzasContainer}>
                  {stanzas.map((stanza, index) => (
                    <View key={`stanza-${index}`} style={styles.stanzaBlock}>
                      <Text
                        style={[
                          styles.plainTextVerses,
                          {
                            color: textPrimary,
                            fontSize: baseFontSize,
                            lineHeight: baseFontSize * 1.8,
                          },
                        ]}
                      >
                        {stanza}
                      </Text>
                      {index < stanzas.length - 1 && (
                        <View style={[styles.stanzaDivider, { backgroundColor: borderDynamic }]} />
                      )}
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyContentBox}>
                  <MaterialCommunityIcons name="candle" size={28} color={textSecondary} />
                  <Text style={[styles.emptyContentText, { color: textSecondary }]}>
                    आरती का सम्पूर्ण पाठ शीघ्र ही उपलब्ध कराया जाएगा।
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      )}
    </View>
  );
};

export default AartiDetailScreen;

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  headerTitleCol: {
    flex: 1,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.headerTitle,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  headerCategorySubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fontZoomGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  zoomActionButton: {
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  zoomDivider: {
    width: 1,
    height: 12,
  },
  fontActionText: {
    fontWeight: '700',
  },
  favoriteButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingLabel: {
    fontSize: 11.5,
    marginTop: 8,
  },
  errorMsg: {
    fontSize: 12.5,
    marginTop: 10,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  contentScroll: {
    flex: 1,
  },
  contentInner: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  pdfBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
  },
  pdfBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  audioPlayerWrapper: {
    marginBottom: 12,
  },
  contentCard: {
    borderRadius: 8,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeader: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: TYPOGRAPHY.detailTitle,
    fontWeight: '700',
    textAlign: 'center',
  },
  cardSubtitle: {
    fontSize: TYPOGRAPHY.detailSubtitle,
    marginTop: 3,
    textAlign: 'center',
  },
  bodyTextContainer: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  stanzasContainer: {
    gap: 12,
  },
  stanzaBlock: {
    alignItems: 'center',
  },
  plainTextVerses: {
    textAlign: 'center',
    letterSpacing: 0.3,
  },
  stanzaDivider: {
    width: 40,
    height: 1,
    marginTop: 12,
  },
  emptyContentBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyContentText: {
    fontSize: 11.5,
    marginTop: 8,
    textAlign: 'center',
  },
});
