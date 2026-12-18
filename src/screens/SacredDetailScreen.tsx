import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  StatusBar,
  Modal,
  Animated,
  PanResponder,
  useWindowDimensions,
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
  const [zoomedImageUri, setZoomedImageUri] = useState<string | null>(null);
  const { width: winWidth, height: winHeight } = useWindowDimensions();

  // Two-finger pinch-to-zoom & pan state
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panXAnim = useRef(new Animated.Value(0)).current;
  const panYAnim = useRef(new Animated.Value(0)).current;

  const gestureRef = useRef({
    scale: 1,
    panX: 0,
    panY: 0,
    isPinching: false,
    initialDistance: 0,
    baseScale: 1,
    lastTap: 0,
    startPanX: 0,
    startPanY: 0,
  });

  const resetZoomTransform = () => {
    gestureRef.current.scale = 1;
    gestureRef.current.panX = 0;
    gestureRef.current.panY = 0;
    scaleAnim.setValue(1);
    panXAnim.setValue(0);
    panYAnim.setValue(0);
  };

  const openImageZoom = (uri: string) => {
    resetZoomTransform();
    setZoomedImageUri(uri);
  };

  const clamp = (val: number, min: number, max: number) =>
    Math.min(Math.max(val, min), max);

  const getTouchDistance = (touches: any[]) => {
    const dx = touches[0].pageX - touches[1].pageX;
    const dy = touches[0].pageY - touches[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          const g = gestureRef.current;

          if (touches.length === 2) {
            g.isPinching = true;
            g.initialDistance = Math.max(getTouchDistance(touches), 1);
            g.baseScale = g.scale;
          } else if (touches.length === 1) {
            g.isPinching = false;
            g.startPanX = g.panX;
            g.startPanY = g.panY;

            const now = Date.now();
            if (now - g.lastTap < 280) {
              const targetScale = g.scale < 1.8 ? 2 : g.scale < 2.8 ? 3 : g.scale < 3.8 ? 4 : 1;
              g.scale = targetScale;
              if (targetScale === 1) {
                g.panX = 0;
                g.panY = 0;
              } else {
                const maxOffsetX = (winWidth * (targetScale - 1)) / 2;
                const maxOffsetY = (winHeight * 0.75 * (targetScale - 1)) / 2;
                g.panX = clamp(g.panX, -maxOffsetX, maxOffsetX);
                g.panY = clamp(g.panY, -maxOffsetY, maxOffsetY);
              }
              Animated.parallel([
                Animated.spring(scaleAnim, {
                  toValue: targetScale,
                  tension: 70,
                  friction: 10,
                  useNativeDriver: true,
                }),
                Animated.spring(panXAnim, {
                  toValue: g.panX,
                  tension: 70,
                  friction: 10,
                  useNativeDriver: true,
                }),
                Animated.spring(panYAnim, {
                  toValue: g.panY,
                  tension: 70,
                  friction: 10,
                  useNativeDriver: true,
                }),
              ]).start();
            }
            g.lastTap = now;
          }
        },
        onPanResponderMove: (evt, gestureState) => {
          const touches = evt.nativeEvent.touches;
          const g = gestureRef.current;

          if (touches.length >= 2) {
            if (!g.isPinching) {
              g.isPinching = true;
              g.initialDistance = Math.max(getTouchDistance(touches), 1);
              g.baseScale = g.scale;
              return;
            }
            const dist = Math.max(getTouchDistance(touches), 1);
            const rawRatio = dist / g.initialDistance;
            // Responsive curve so 1x -> 2x -> 3x -> 4x and reverse feel fast & fluid
            const curvedRatio = Math.pow(rawRatio, 1.55);
            const prevScale = g.scale;
            const nextScale = clamp(g.baseScale * curvedRatio, 1, 4);

            g.scale = nextScale;
            scaleAnim.setValue(nextScale);

            // Smoothly re-center pan as user pinches back down toward 1x
            if (nextScale <= 1.02) {
              g.panX = 0;
              g.panY = 0;
              panXAnim.setValue(0);
              panYAnim.setValue(0);
            } else if (nextScale < prevScale && prevScale > 1.02) {
              const shrinkRatio = (nextScale - 1) / (prevScale - 1);
              g.panX *= shrinkRatio;
              g.panY *= shrinkRatio;
              panXAnim.setValue(g.panX);
              panYAnim.setValue(g.panY);
            }
          } else if (touches.length === 1) {
            if (g.isPinching) {
              // Transition smoothly from 2-finger pinch to 1-finger pan
              g.isPinching = false;
              g.startPanX = g.panX - gestureState.dx;
              g.startPanY = g.panY - gestureState.dy;
            }
            if (g.scale > 1.05) {
              const maxOffsetX = (winWidth * (g.scale - 1)) / 2;
              const maxOffsetY = (winHeight * 0.75 * (g.scale - 1)) / 2;
              const nextX = clamp(g.startPanX + gestureState.dx, -maxOffsetX, maxOffsetX);
              const nextY = clamp(g.startPanY + gestureState.dy, -maxOffsetY, maxOffsetY);
              g.panX = nextX;
              g.panY = nextY;
              panXAnim.setValue(nextX);
              panYAnim.setValue(nextY);
            }
          }
        },
        onPanResponderRelease: () => {
          const g = gestureRef.current;
          g.isPinching = false;
          if (g.scale <= 1.08) {
            g.scale = 1;
            g.panX = 0;
            g.panY = 0;
            Animated.parallel([
              Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 75,
                friction: 10,
                useNativeDriver: true,
              }),
              Animated.spring(panXAnim, {
                toValue: 0,
                tension: 75,
                friction: 10,
                useNativeDriver: true,
              }),
              Animated.spring(panYAnim, {
                toValue: 0,
                tension: 75,
                friction: 10,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [panXAnim, panYAnim, scaleAnim, winHeight, winWidth],
  );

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
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => openImageZoom(mandalam.images![0])}
                        style={[styles.mandalamThumbBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                      >
                        <Image
                          source={{ uri: mandalam.images[0] }}
                          style={styles.mandalamThumbImg}
                          resizeMode="cover"
                        />
                        <View style={styles.zoomHintBadge}>
                          <Icon name="maximize-2" size={11} color="#FFFFFF" />
                        </View>
                      </TouchableOpacity>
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
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => openImageZoom(uri)}
                        style={[
                          styles.mandalamBorderedCard,
                          { backgroundColor: mandalamCardBg, borderColor: goldBorder, padding: 8 },
                        ]}
                      >
                        <Image source={{ uri }} style={styles.mandalamImg} resizeMode="contain" />
                      </TouchableOpacity>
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

      {/* WhatsApp-Style Full-Screen Image Zoom Modal */}
      <Modal
        visible={zoomedImageUri !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setZoomedImageUri(null)}
      >
        <View style={styles.zoomModalBackdrop}>
          <View
            style={[
              styles.zoomModalHeader,
              { paddingTop: Math.max(insets.top, 14) + 6 },
            ]}
          >
            <TouchableOpacity
              onPress={() => setZoomedImageUri(null)}
              style={styles.zoomCloseIconBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Icon name="arrow-left" size={22} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.zoomModalTitle} numberOfLines={1}>
              {title}
            </Text>
          </View>

          <View style={styles.zoomPinchArea} {...panResponder.panHandlers}>
            {zoomedImageUri && (
              <Animated.Image
                source={{ uri: zoomedImageUri }}
                style={{
                  width: winWidth,
                  height: winHeight * 0.75,
                  transform: [
                    { translateX: panXAnim },
                    { translateY: panYAnim },
                    { scale: scaleAnim },
                  ],
                }}
                resizeMode="contain"
              />
            )}
          </View>
        </View>
      </Modal>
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
  zoomHintBadge: {
    position: 'absolute',
    right: 5,
    bottom: 5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
  },
  zoomModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
    gap: 12,
  },
  zoomCloseIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomModalTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: TYPOGRAPHY.headerTitle,
    fontWeight: '700',
  },
  zoomPinchArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

export default SacredDetailScreen;
