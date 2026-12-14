import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import { RootStackParamList } from '../navigation/AppNavigator';
import { sacredApiBySection } from '../api/poojaAdditions';
import { MandalamItem, SacredContentItem } from '../types/poojaAdditions';
import RichHtmlContent from '../components/RichHtmlContent';

const PRIMARY_MAROON = '#8B1D1D';

type RouteType = RouteProp<RootStackParamList, 'SacredDetail'>;

const SacredDetailScreen: React.FC = () => {
  const { isDark } = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteType>();
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const { kind, id, item: initialItem, mandalamItem } = route.params;

  const [item, setItem] = useState<SacredContentItem | undefined>(initialItem);
  const [mandalam] = useState<MandalamItem | undefined>(mandalamItem);
  const [loading, setLoading] = useState(kind !== 'mandalam' && !initialItem?.completeContent);
  const [fontSize, setFontSize] = useState<number>(TYPOGRAPHY.detailBody);

  const screenBg = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#161616' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const roseBg = isDark ? '#2B1B1B' : '#FFF0ED';
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const goldBorder = isDark ? '#A67C2E' : '#C99A3E';
  const mandalamCardBg = isDark ? '#1E1E1E' : '#FFFCF7';
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';

  useEffect(() => {
    if (kind === 'mandalam' || !id) return;
    let active = true;
    sacredApiBySection[kind]
      .getById(id)
      .then((res) => {
        if (active && res) setItem(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, id]);

  const title = kind === 'mandalam' ? mandalam?.title || '' : item?.title || '';
  const description = kind === 'mandalam' ? mandalam?.description : item?.description;
  const categoryName =
    kind !== 'mandalam' && item?.categoryId && typeof item.categoryId === 'object'
      ? item.categoryId.name
      : '';

  return (
    <View style={[styles.container, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Flat Header with Font Zoom */}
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

        <Text style={[styles.headerTitle, { color: accentColor }]} numberOfLines={1}>
          {title}
        </Text>

        <View style={styles.zoomControls}>
          <TouchableOpacity
            onPress={() => setFontSize((s) => Math.max(10, s - 2))}
            style={[styles.zoomBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
          >
            <Text style={[styles.zoomText, { color: textPrimary }]}>अ-</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setFontSize((s) => Math.min(22, s + 2))}
            style={[styles.zoomBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
          >
            <Text style={[styles.zoomText, { color: textPrimary }]}>अ+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={accentColor} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {!!categoryName && (
            <View style={[styles.catBadge, { backgroundColor: roseBg, borderColor: roseBorder }]}>
              <Text style={[styles.catBadgeText, { color: accentColor }]}>
                {categoryName}
              </Text>
            </View>
          )}

          {kind === 'mandalam' ? (
            <>
              <View style={styles.mandalamOuterWrap}>
                <View
                  style={[
                    styles.mandalamBorderedCard,
                    { backgroundColor: mandalamCardBg, borderColor: goldBorder },
                  ]}
                >
                  <View style={styles.mandalamRow}>
                    {mandalam?.images && mandalam.images.length > 0 && (
                      <View style={[styles.mandalamThumbBox, { backgroundColor: subtleBg, borderColor: borderCol }]}>
                        <Image
                          source={{ uri: mandalam.images[0] }}
                          style={styles.mandalamThumbImg}
                          resizeMode="cover"
                        />
                      </View>
                    )}
                    <View style={styles.mandalamTextCol}>
                      <Text
                        style={[
                          styles.mandalamTitle,
                          { color: textPrimary, fontSize: fontSize + 2 },
                        ]}
                      >
                        {title}
                      </Text>
                      {!!description && (
                        <Text
                          style={[
                            styles.mandalamDesc,
                            {
                              color: textMuted,
                              fontSize,
                              lineHeight: fontSize * 1.48,
                            },
                          ]}
                        >
                          {description}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>

                <View style={[styles.borderOrnamentPill, { backgroundColor: screenBg }]}>
                  <View style={[styles.ornamentDot, { backgroundColor: goldBorder }]} />
                  <View style={[styles.ornamentDiamond, { backgroundColor: goldBorder }]} />
                  <View style={[styles.ornamentDot, { backgroundColor: goldBorder }]} />
                </View>
              </View>

              {mandalam?.images && mandalam.images.length > 1 && (
                <View style={styles.extraImagesCol}>
                  {mandalam.images.slice(1).map((uri, idx) => (
                    <View key={idx} style={styles.mandalamOuterWrap}>
                      <View
                        style={[
                          styles.mandalamBorderedCard,
                          { backgroundColor: mandalamCardBg, borderColor: goldBorder, padding: 8 },
                        ]}
                      >
                        <Image source={{ uri }} style={styles.mandalamImg} resizeMode="contain" />
                      </View>
                      <View style={[styles.borderOrnamentPill, { backgroundColor: screenBg }]}>
                        <View style={[styles.ornamentDot, { backgroundColor: goldBorder }]} />
                        <View style={[styles.ornamentDiamond, { backgroundColor: goldBorder }]} />
                        <View style={[styles.ornamentDot, { backgroundColor: goldBorder }]} />
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </>
          ) : (
            <>
              {!!description && (
                <View style={[styles.descCard, { backgroundColor: subtleBg, borderColor: borderCol }]}>
                  <Text style={[styles.descText, { color: textMuted, fontSize, lineHeight: fontSize * 1.5 }]}>
                    {description}
                  </Text>
                </View>
              )}

              {item?.completeContent ? (
                <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                  <RichHtmlContent
                    html={item.completeContent}
                    baseFontSize={fontSize}
                    isDark={isDark}
                  />
                </View>
              ) : !description ? (
                <View style={[styles.contentCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
                  <Text style={[styles.emptyMsg, { color: textMuted }]}>
                    {isHi ? 'कोई विस्तृत सामग्री उपलब्ध नहीं है।' : 'No detailed content available.'}
                  </Text>
                </View>
              ) : null}
            </>
          )}
        </ScrollView>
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
  headerTitle: { flex: 1, fontSize: TYPOGRAPHY.headerTitle, fontWeight: '700' },
  zoomControls: { flexDirection: 'row', gap: 6 },
  zoomBtn: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
    borderWidth: 1,
  },
  zoomText: { fontSize: 12, fontWeight: '700' },
  loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: { padding: 14, gap: 12 },
  catBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  catBadgeText: { fontSize: TYPOGRAPHY.meta, fontWeight: '700' },
  mandalamOuterWrap: {
    position: 'relative',
    paddingBottom: 6,
  },
  mandalamBorderedCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  mandalamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  mandalamThumbBox: {
    width: 108,
    height: 108,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  mandalamThumbImg: {
    width: '100%',
    height: '100%',
  },
  mandalamTextCol: {
    flex: 1,
    justifyContent: 'center',
  },
  mandalamTitle: {
    fontWeight: '700',
    marginBottom: 4,
  },
  mandalamDesc: {
    fontWeight: '400',
  },
  borderOrnamentPill: {
    position: 'absolute',
    bottom: 1,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
  },
  ornamentDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  ornamentDiamond: {
    width: 7,
    height: 7,
    transform: [{ rotate: '45deg' }],
  },
  extraImagesCol: { gap: 8 },
  mandalamImg: {
    width: '100%',
    height: 220,
    borderRadius: 8,
  },
  descCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  descText: { fontWeight: '500' },
  contentCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  emptyMsg: { fontSize: 13, textAlign: 'center', paddingVertical: 16 },
});

export default SacredDetailScreen;
