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
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import AudioPlayerUI from '../components/AudioPlayerUI';
import RichHtmlContent from '../components/RichHtmlContent';
import { hawanApi } from '../api/hawan';
import { HawanContentItem } from '../types/hawan';

type HawanDetailRouteProp = {
  key: string;
  name: 'HawanDetail';
  params: { contentId: string; contentItem?: HawanContentItem };
};

const PRIMARY_MAROON = '#8B1D1D';
const SOFT_ROSE_BG = '#FFF0ED';
const BORDER_LIGHT = '#EFECE8';

const HawanDetailScreen: React.FC = () => {
  const route = useRoute<HawanDetailRouteProp>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { contentId, contentItem } = route.params;
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const [fontSizeOffset, setFontSizeOffset] = useState(0);
  const [content, setContent] = useState<HawanContentItem | null>(contentItem || null);
  const [isLoading, setIsLoading] = useState(!contentItem);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const list = await hawanApi.getAllContent({ isActive: true });
      const found = list.find((c) => c._id === contentId) || null;
      if (!found) {
        setError(isHi ? 'हवन विवरण नहीं मिला।' : 'Havan content not found.');
      } else {
        setContent(found);
      }
    } catch (err) {
      console.error('Failed to fetch havan detail:', err);
      setError(isHi ? 'हवन विवरण लोड नहीं हो सका।' : 'Could not load Havan details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!contentItem) {
      fetchContent();
    }
  }, [contentId]);

  const bgMain = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const borderDynamic = isDark ? '#2D2D2D' : BORDER_LIGHT;
  const roseBg = isDark ? '#2B1B1B' : SOFT_ROSE_BG;
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textSecondary = isDark ? '#9CA3AF' : '#78716C';

  const baseFontSize = Math.max(10.5, TYPOGRAPHY.detailBody + fontSizeOffset);

  const categoryName = useMemo(() => {
    if (!content?.categoryId) return '';
    return typeof content.categoryId === 'object' ? content.categoryId.name : '';
  }, [content]);

  const subcategoryName = useMemo(() => {
    if (!content?.subcategoryId) return '';
    return typeof content.subcategoryId === 'object' ? content.subcategoryId.name : '';
  }, [content]);

  const handleOpenPdf = () => {
    if (content?.pdf) {
      Linking.openURL(content.pdf).catch(() => {});
    }
  };

  const htmlBody = content?.textEditor?.trim() || content?.completeContent?.trim() || '';

  return (
    <View style={[styles.screenContainer, { backgroundColor: bgMain }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Flat Top Header */}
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
            <Text style={[styles.headerTitle, { color: accentColor }]} numberOfLines={1}>
              {content?.title || (isHi ? 'हवन विधि' : 'Havan Vidhi')}
            </Text>
            {categoryName || subcategoryName ? (
              <Text style={[styles.headerCategorySubtitle, { color: textSecondary }]} numberOfLines={1}>
                {[categoryName, subcategoryName].filter(Boolean).join(' • ')}
              </Text>
            ) : null}
          </View>

          <View style={[styles.fontZoomGroup, { backgroundColor: roseBg, borderColor: roseBorder }]}>
            <TouchableOpacity
              onPress={() => setFontSizeOffset((prev) => Math.max(-2, prev - 1))}
              style={styles.zoomActionButton}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Text style={[styles.fontActionText, { fontSize: 11.5, color: accentColor, opacity: fontSizeOffset <= -2 ? 0.4 : 1 }]}>
                अ-
              </Text>
            </TouchableOpacity>
            <View style={[styles.zoomDivider, { backgroundColor: roseBorder }]} />
            <TouchableOpacity
              onPress={() => setFontSizeOffset((prev) => Math.min(6, prev + 1))}
              style={styles.zoomActionButton}
              hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            >
              <Text style={[styles.fontActionText, { fontSize: 12.5, color: accentColor, opacity: fontSizeOffset >= 6 ? 0.4 : 1 }]}>
                अ+
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={accentColor} />
          <Text style={[styles.loadingLabel, { color: textSecondary }]}>
            {isHi ? 'हवन विधि लोड हो रही है...' : 'Loading Havan Vidhi...'}
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Icon name="alert-circle" size={32} color={accentColor} />
          <Text style={[styles.errorMsg, { color: textPrimary }]}>{error}</Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: accentColor }]}
            onPress={fetchContent}
          >
            <Text style={styles.retryButtonText}>{isHi ? 'पुनः प्रयास करें' : 'Retry'}</Text>
          </TouchableOpacity>
        </View>
      ) : !content ? (
        <View style={styles.center}>
          <Text style={{ color: textPrimary, fontSize: 13 }}>
            {isHi ? 'हवन विवरण उपलब्ध नहीं है' : 'Havan content not available'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={[styles.contentInner, { flexGrow: 1, paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          nestedScrollEnabled={true}
        >
          {(categoryName || subcategoryName || content.pdf) && (
            <View style={styles.tagsRow}>
              {categoryName ? (
                <View style={[styles.categoryBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.categoryBadgeText, { color: accentColor }]}>{categoryName}</Text>
                </View>
              ) : null}
              {subcategoryName ? (
                <View style={[styles.categoryBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
                  <Text style={[styles.categoryBadgeText, { color: accentColor }]}>{subcategoryName}</Text>
                </View>
              ) : null}
              {content.pdf ? (
                <TouchableOpacity
                  style={[styles.pdfBadge, { borderColor: accentColor }]}
                  onPress={handleOpenPdf}
                  activeOpacity={0.7}
                >
                  <MaterialCommunityIcons name="file-pdf-box" size={13} color={accentColor} />
                  <Text style={[styles.pdfBadgeText, { color: accentColor }]}>
                    {isHi ? 'PDF देखें' : 'View PDF'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {Boolean(content.audioFile && content.audioFile.trim()) && (
            <View style={styles.audioPlayerWrapper}>
              <AudioPlayerUI title={content.title} audioUrl={content.audioFile} />
            </View>
          )}

          <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: borderDynamic }]}>
            <View style={[styles.cardHeader, { borderBottomColor: borderDynamic }]}>
              <Text style={[styles.cardTitle, { color: accentColor }]}>{content.title}</Text>
              {content.subtitle ? (
                <Text style={[styles.cardSubtitle, { color: textSecondary }]}>{content.subtitle}</Text>
              ) : null}
              {content.description ? (
                <Text style={[styles.cardDesc, { color: textSecondary }]}>{content.description}</Text>
              ) : null}
            </View>

            <View style={styles.bodyTextContainer}>
              {htmlBody ? (
                <RichHtmlContent
                  html={htmlBody}
                  baseFontSize={baseFontSize}
                  isDark={isDark}
                  defaultTextAlign="left"
                />
              ) : (
                <View style={styles.emptyContentBox}>
                  <MaterialCommunityIcons name="fire" size={28} color={textSecondary} />
                  <Text style={[styles.emptyContentText, { color: textSecondary }]}>
                    {isHi ? 'हवन की सम्पूर्ण विधि शीघ्र ही उपलब्ध होगी।' : 'Complete Havan Vidhi will be available soon.'}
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

export default HawanDetailScreen;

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
  },
  cardTitle: {
    fontSize: TYPOGRAPHY.detailTitle,
    fontWeight: '700',
  },
  cardSubtitle: {
    fontSize: TYPOGRAPHY.detailSubtitle,
    fontWeight: '600',
    marginTop: 2,
  },
  cardDesc: {
    fontSize: 11,
    marginTop: 3,
  },
  bodyTextContainer: {
    paddingHorizontal: 14,
    paddingVertical: 14,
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
