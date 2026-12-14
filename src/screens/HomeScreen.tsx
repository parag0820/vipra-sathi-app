import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  StatusBar,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { calculatePanchang, PanchangData } from '../utils/panchang';
import { spiritualCardApi, SpiritualCardData } from '../api/spiritualCard';
import { CalendarEvent } from '../types/calendar';
import { generateMockCalendarEvents } from '../data/mockCalendar';

const PRIMARY_MAROON = '#8B1D1D';
const SOFT_ROSE_BG = '#FFF0ED';
const CARD_BORDER = '#EFECE8';
const ROW_DIVIDER = '#F3EFEA';
const WARM_BG = '#FDFBF8';
const SUBTLE_CREAM = '#FAF7F3';
const DARK_TEXT = '#1F2937';
const MUTED_TEXT = '#6B7280';

interface QuickServiceItem {
  id: string;
  labelHi: string;
  labelEn: string;
  screen: string;
  params?: any;
  mciIcon?: string;
  featherIcon?: string;
}

const PANCHANG_ASTRO_SERVICES: QuickServiceItem[] = [
  { id: 'panchang', labelHi: 'पंचांग', labelEn: 'Panchang', screen: 'Panchang', featherIcon: 'calendar' },
  { id: 'kundali', labelHi: 'कुंडली', labelEn: 'Kundali', screen: 'Kundali', mciIcon: 'grid' },
  { id: 'milan', labelHi: 'मिलान', labelEn: 'Matching', screen: 'KundaliMatchingForm', mciIcon: 'ring' },
  { id: 'muhurat', labelHi: 'मुहूर्त', labelEn: 'Muhurt', screen: 'Muhurt', featherIcon: 'clock' },
];

const POOJA_PATH_SERVICES: QuickServiceItem[] = [
  { id: 'pooja', labelHi: 'पूजा विधि', labelEn: 'Pooja', screen: 'PoojaLibrary', mciIcon: 'flower-tulip-outline' },
  { id: 'sankalp', labelHi: 'संकल्प', labelEn: 'Sankalp', screen: 'SacredSection', params: { section: 'sankalp' }, featherIcon: 'file-text' },
  { id: 'mandalam', labelHi: 'मंडलम', labelEn: 'Mandalam', screen: 'Mandalam', mciIcon: 'star-four-points-outline' },
  { id: 'hawan', labelHi: 'हवन', labelEn: 'Hawan', screen: 'Hawan', mciIcon: 'fire' },
  { id: 'stotram', labelHi: 'स्तोत्र', labelEn: 'Stotram', screen: 'StotramLibrary', mciIcon: 'book-open-variant' },
  { id: 'aarti', labelHi: 'आरती', labelEn: 'Aarti', screen: 'AartiLibrary', mciIcon: 'lamp' },
  { id: 'dhyan', labelHi: 'ध्यानमं', labelEn: 'Dhyanam', screen: 'SacredSection', params: { section: 'prathna' }, mciIcon: 'meditation' },
  { id: 'pushpanjali', labelHi: 'पुष्पांजलि', labelEn: 'Pushpanjali', screen: 'SacredSection', params: { section: 'pushpanjali' }, mciIcon: 'flower-outline' },
];

const YAJMAN_WORK_SERVICES: QuickServiceItem[] = [
  { id: 'yajman', labelHi: 'यजमान', labelEn: 'Yajman', screen: 'YajmanList', featherIcon: 'users' },
  { id: 'calendar', labelHi: 'कैलेंडर', labelEn: 'Calendar', screen: 'Calendar', featherIcon: 'calendar' },
  { id: 'dakshina', labelHi: 'दक्षिणा', labelEn: 'Dakshina', screen: 'DakshinaCalculator', mciIcon: 'calculator-variant-outline' },
  { id: 'hisab', labelHi: 'आय-व्यय', labelEn: 'Accounts', screen: 'AccountManagerDashboard', mciIcon: 'chart-bar' },
];

const ALL_SEARCHABLE_SERVICES: QuickServiceItem[] = [
  ...PANCHANG_ASTRO_SERVICES,
  ...POOJA_PATH_SERVICES,
  { id: 'samagri', labelHi: 'सामग्री सूची', labelEn: 'Samagri List', screen: 'Samagri', featherIcon: 'list' },
  ...YAJMAN_WORK_SERVICES,
  { id: 'history', labelHi: 'इतिहास', labelEn: 'History', screen: 'History', mciIcon: 'history' },
  { id: 'help', labelHi: 'सहायता केंद्र', labelEn: 'Help Center', screen: 'HelpCenter', featherIcon: 'help-circle' },
];

const HI_DAYS = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const HI_MONTHS = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
const EN_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const to24Hour = (raw?: string): string => {
  if (!raw) return '--:--';
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return raw;
  let hh = parseInt(match[1], 10);
  const mm = match[2];
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && hh < 12) hh += 12;
  if (ampm === 'AM' && hh === 12) hh = 0;
  return `${String(hh).padStart(2, '0')}:${mm}`;
};

const toYmd = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const HomeScreen = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { isDark, colors, setTheme } = useTheme();
  const { user } = useAuth();

  const cleanUserName =
    (user?.fullName || user?.displayName || (user as any)?.name || '')
      .replace(/\bupdated\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || t('home.pandit_ji', 'पंडित जी');

  const avatarInitial = cleanUserName.charAt(0).toUpperCase() || 'प';

  const [panchang, setPanchang] = useState<PanchangData | null>(null);
  const [spiritualCard, setSpiritualCard] = useState<SpiritualCardData | null>(null);
  const [loadingMantra, setLoadingMantra] = useState<boolean>(true);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [hisabFilter, setHisabFilter] = useState<'today' | 'month'>('month');
  const [searchQuery, setSearchQuery] = useState('');
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(generateMockCalendarEvents());
  const [prepChecks, setPrepChecks] = useState({ yajman: true, samagri: false, vidhi: true });

  const isHindi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const toggleLanguage = async () => {
    const nextLang = isHindi ? 'en' : 'hi';
    await i18n.changeLanguage(nextLang);
    await AsyncStorage.setItem('language_preference', nextLang);
  };

  const toggleTheme = () => {
    setTheme(isDark ? 'light' : 'dark');
  };

  const todayStr = useMemo(() => toYmd(currentDate), [currentDate]);

  const loadCalendarEvents = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem('@calendar_events_data');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCalendarEvents(parsed);
          return;
        }
      }
      setCalendarEvents(generateMockCalendarEvents());
    } catch {
      setCalendarEvents(generateMockCalendarEvents());
    }
  }, []);

  useEffect(() => {
    if (isFocused) {
      loadCalendarEvents();
    }
  }, [isFocused, loadCalendarEvents]);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPanchang(calculatePanchang(28.6139, 77.209, currentDate));
        return;
      }
      try {
        const location = await Location.getCurrentPositionAsync({});
        setPanchang(calculatePanchang(location.coords.latitude, location.coords.longitude, currentDate));
      } catch {
        setPanchang(calculatePanchang(28.6139, 77.209, currentDate));
      }
    })();
  }, [currentDate]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      if (now.getDate() !== currentDate.getDate()) {
        setCurrentDate(now);
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [currentDate]);

  useEffect(() => {
    let mounted = true;
    const fetchCard = async () => {
      try {
        const cached = await AsyncStorage.getItem('daily_spiritual_card_cache');
        if (cached && mounted) {
          setSpiritualCard(JSON.parse(cached));
          setLoadingMantra(false);
        }
      } catch {
        // ignore cache errors
      }
      try {
        const data = await spiritualCardApi.getTodayCard();
        if (mounted && data) {
          setSpiritualCard(data);
          await AsyncStorage.setItem('daily_spiritual_card_cache', JSON.stringify(data));
        }
      } catch {
        // ignore network error
      } finally {
        if (mounted) setLoadingMantra(false);
      }
    };
    fetchCard();
    return () => {
      mounted = false;
    };
  }, [isFocused]);

  const dayName = isHindi ? HI_DAYS[currentDate.getDay()] : EN_DAYS[currentDate.getDay()];
  const monthName = isHindi ? HI_MONTHS[currentDate.getMonth()] : EN_MONTHS[currentDate.getMonth()];
  const shortDayName = isHindi ? dayName.replace('वार', '') : dayName.substring(0, 3);
  const topDateText = `${shortDayName}, ${currentDate.getDate()} ${monthName}`;
  const vikramSamvat = currentDate.getFullYear() + 57;
  const bottomDateText = `${t('home.vikram_samvat', 'विक्रम संवत्')} ${vikramSamvat}`;

  // Today's & Upcoming Calendar Events
  const todaysWork = useMemo(
    () =>
      calendarEvents
        .filter((e) => e.date === todayStr && e.status !== 'cancelled')
        .sort((a, b) => (a.time || '').localeCompare(b.time || '')),
    [calendarEvents, todayStr],
  );

  const upcomingWork = useMemo(
    () =>
      calendarEvents
        .filter((e) => e.date > todayStr && e.status !== 'cancelled')
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3),
    [calendarEvents, todayStr],
  );

  const nextPoojaEvent = useMemo(
    () =>
      calendarEvents
        .filter((e) => e.date >= todayStr && e.status !== 'cancelled')
        .sort((a, b) => a.date.localeCompare(b.date))[0] || null,
    [calendarEvents, todayStr],
  );

  const formatEventDate = (ymd: string) => {
    const parts = ymd.split('-').map((n) => parseInt(n, 10));
    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return { dateLabel: ymd, dayLabel: '' };
    }
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const mName = isHindi ? HI_MONTHS[d.getMonth()] : EN_MONTHS[d.getMonth()].slice(0, 3);
    const wName = isHindi ? HI_DAYS[d.getDay()] : EN_DAYS[d.getDay()].slice(0, 3);
    return {
      dateLabel: `${d.getDate()} ${mName}`,
      dayLabel: wName,
    };
  };

  // Search filter
  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_SEARCHABLE_SERVICES.filter(
      (s) =>
        s.labelHi.toLowerCase().includes(q) ||
        s.labelEn.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  // Hisab stats (Today vs 30 days)
  const hisabStats =
    hisabFilter === 'today'
      ? { income: '₹2,500', expense: '₹450', pending: '₹1,200' }
      : { income: '₹42,500', expense: '₹8,400', pending: '₹6,000' };

  // Flat Maroon & White Theme Tokens
  const bgScreen = isDark ? '#121212' : WARM_BG;
  const surfaceBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : SUBTLE_CREAM;
  const borderDynamic = isDark ? '#2D2D2D' : CARD_BORDER;
  const dividerDynamic = isDark ? '#2A2A2A' : ROW_DIVIDER;
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F8E6CE' : DARK_TEXT;
  const textSecondary = isDark ? '#9CA3AF' : MUTED_TEXT;
  const iconBoxBg = isDark ? '#2B1B1B' : SOFT_ROSE_BG;
  const roseBorder = isDark ? '#5C2424' : '#F2D8D5';

  const tithiText = panchang
    ? `${t(`panchang_screen.paksha.${panchang.pakshaKey}`, isHindi ? 'शुक्ल पक्ष' : 'Shukla')} • ${t(panchang.tithiKey, isHindi ? 'अष्टमी' : 'Ashtami')}`
    : isHindi ? 'शुक्ल पक्ष • अष्टमी' : 'Shukla • Ashtami';

  const panchangLeftItems = [
    {
      icon: 'flower-tulip-outline',
      label: t('panchang_screen.labels.tithi', isHindi ? 'तिथि' : 'Tithi'),
      value: tithiText,
    },
    {
      icon: 'star-david',
      label: t('panchang_screen.labels.nakshatra', isHindi ? 'नक्षत्र' : 'Nakshatra'),
      value: isHindi ? 'रोहिणी' : 'Rohini',
    },
    {
      icon: 'clock-alert-outline',
      label: t('panchang_screen.labels.rahu_kaal', isHindi ? 'राहुकाल' : 'Rahu Kaal'),
      value: '10:30–12:00',
    },
  ];

  const panchangRightItems = [
    {
      icon: 'weather-sunset-up',
      label: isHindi ? 'सूर्योदय' : 'Sunrise',
      value: panchang ? to24Hour(panchang.sunrise) : '06:45',
    },
    {
      icon: 'weather-sunset-down',
      label: isHindi ? 'सूर्यास्त' : 'Sunset',
      value: panchang ? to24Hour(panchang.sunset) : '17:38',
    },
    {
      icon: 'white-balance-sunny',
      label: isHindi ? 'अभिजीत' : 'Abhijit',
      value: '11:54–12:43',
    },
  ];

  const renderServiceTiles = (items: QuickServiceItem[], columns = 4) => (
    <View style={styles.tilesGrid}>
      {items.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={[styles.tileItem, { width: `${100 / columns}%` as any }]}
          activeOpacity={0.75}
          onPress={() => navigation.navigate(item.screen, item.params)}
        >
          <View style={[styles.tileIconBox, { backgroundColor: iconBoxBg, borderColor: roseBorder }]}>
            {item.mciIcon ? (
              <MaterialCommunityIcons name={item.mciIcon as any} size={18} color={accentColor} />
            ) : (
              <Icon name={item.featherIcon as any} size={17} color={accentColor} />
            )}
          </View>
          <Text style={[styles.tileLabel, { color: textPrimary }]} numberOfLines={1}>
            {isHindi ? item.labelHi : item.labelEn}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: bgScreen }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={surfaceBg}
      />

      {/* Clean White Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: surfaceBg,
            paddingTop: Math.max(insets.top, 12) + 4,
            borderBottomColor: borderDynamic,
          },
        ]}
      >
        <View style={styles.headerTopRow}>
          <View style={styles.brandCol}>
            <Image
              source={require('../../assets/logo.png')}
              style={[styles.brandLogo, isDark && { tintColor: '#FFFFFF' }]}
              resizeMode="contain"
            />
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.iconCircleBtn, { backgroundColor: iconBoxBg }]}
              onPress={toggleTheme}
              activeOpacity={0.7}
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={16} color={accentColor} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconCircleBtn, { backgroundColor: iconBoxBg }]}
              onPress={() => navigation.navigate('Notifications')}
              activeOpacity={0.7}
            >
              <Icon name="bell" size={17} color={accentColor} />
              <View style={styles.notifDot} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.avatarBtn}
              onPress={() => navigation.navigate('Profile')}
              activeOpacity={0.75}
            >
              <Text style={styles.avatarBtnText}>{avatarInitial}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.headerGreetingRow}>
          <View style={styles.greetingTextCol}>
            <Text style={[styles.greetingText, { color: textPrimary }]} numberOfLines={1}>
              {t('home.namaste', 'नमस्ते')}, {cleanUserName}
            </Text>
            <Text style={[styles.dateSubText, { color: textSecondary }]} numberOfLines={1}>
              {topDateText} • {bottomDateText}
            </Text>
          </View>

          <TouchableOpacity
            onPress={toggleLanguage}
            style={[styles.langBtn, { backgroundColor: iconBoxBg, borderColor: borderDynamic }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.langBtnText, { color: accentColor }]}>
              {isHindi ? 'हिन्दी' : 'ENG'} ▾
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Scrollable Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 16) + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Search Bar */}
        <View style={[styles.searchContainer, { backgroundColor: surfaceBg, borderColor: borderDynamic }]}>
          <Icon name="search" size={16} color={textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchInput, { color: textPrimary }]}
            placeholder={t('home.search_placeholder', 'पूजा, स्तोत्र या सेवा खोजें...')}
            placeholderTextColor={textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Icon name="x" size={15} color={textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Live Search Matches */}
        {searchQuery.trim().length > 0 && (
          <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14, padding: 10 }]}>
            {searchMatches.length === 0 ? (
              <Text style={[styles.emptyText, { color: textSecondary }]}>
                {isHindi ? 'कोई सेवा नहीं मिली' : 'No matching services found'}
              </Text>
            ) : (
              renderServiceTiles(searchMatches, 4)
            )}
          </View>
        )}

        {/* 1. Aaj ka Mantra (API-driven, NO static fallback, NO button, Om emblem) */}
        {(loadingMantra || spiritualCard?.mantra?.text || spiritualCard?.thought?.content) && (
          <View
            style={[
              styles.mantraBannerCard,
              {
                backgroundColor: isDark ? '#1E1515' : '#FFF6F4',
                borderColor: roseBorder,
              },
            ]}
          >
            <View style={[styles.omEmblemBox, { backgroundColor: iconBoxBg, borderColor: roseBorder }]}>
              <Text style={[styles.omEmblemText, { color: accentColor }]}>ॐ</Text>
            </View>
            {loadingMantra && !spiritualCard ? (
              <View style={[styles.mantraBannerBody, { justifyContent: 'center', paddingVertical: 6 }]}>
                <ActivityIndicator size="small" color={accentColor} style={{ alignSelf: 'flex-start' }} />
              </View>
            ) : (
              <View style={styles.mantraBannerBody}>
                <Text style={[styles.mantraBannerLabel, { color: textSecondary }]}>
                  {spiritualCard?.mantra?.title || t('home.todays_mantra', isHindi ? 'आज का मंत्र' : "Today's Mantra")}
                </Text>
                {!!spiritualCard?.mantra?.text && (
                  <Text style={[styles.mantraBannerTitle, { color: accentColor }]} numberOfLines={2}>
                    {spiritualCard.mantra.text}
                  </Text>
                )}
                {!!(spiritualCard?.mantra?.meaning || spiritualCard?.thought?.content) && (
                  <Text style={[styles.mantraBannerQuote, { color: textSecondary }]} numberOfLines={2}>
                    {spiritualCard?.mantra?.meaning || spiritualCard?.thought?.content}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}

        {/* 2. Aaj ka Panchang (6 items: 3 Left, 3 Right half-and-half) */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="calendar" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {t('home.todays_panchang', 'आज का पंचांग')}
              </Text>
            </View>
            <Text style={[styles.cardHeaderRightMeta, { color: textSecondary }]}>
              {isHindi ? `आज • ${currentDate.getDate()} ${monthName}` : `Today • ${currentDate.getDate()} ${monthName.slice(0, 3)}`}
            </Text>
          </View>

          <View style={styles.panchangSplitRow}>
            {/* Left 3 */}
            <View style={styles.panchangHalfCol}>
              {panchangLeftItems.map((item, idx) => (
                <View
                  key={item.label}
                  style={[
                    styles.panchangMiniRow,
                    idx < panchangLeftItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: dividerDynamic },
                  ]}
                >
                  <View style={[styles.panchangMiniIcon, { backgroundColor: iconBoxBg }]}>
                    <MaterialCommunityIcons name={item.icon as any} size={13} color={accentColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.panchangMiniLabel, { color: textSecondary }]}>{item.label}</Text>
                    <Text style={[styles.panchangMiniVal, { color: textPrimary }]} numberOfLines={1}>
                      {item.value}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={[styles.panchangCenterDivider, { backgroundColor: dividerDynamic }]} />

            {/* Right 3 */}
            <View style={styles.panchangHalfCol}>
              {panchangRightItems.map((item, idx) => (
                <View
                  key={item.label}
                  style={[
                    styles.panchangMiniRow,
                    idx < panchangRightItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: dividerDynamic },
                  ]}
                >
                  <View style={[styles.panchangMiniIcon, { backgroundColor: iconBoxBg }]}>
                    <MaterialCommunityIcons name={item.icon as any} size={13} color={accentColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.panchangMiniLabel, { color: textSecondary }]}>{item.label}</Text>
                    <Text style={[styles.panchangMiniVal, { color: textPrimary }]} numberOfLines={1}>
                      {item.value}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('Panchang')}
            style={[styles.cardFooterLink, { backgroundColor: subtleBg, borderTopColor: dividerDynamic }]}
            activeOpacity={0.75}
          >
            <Text style={[styles.cardFooterLinkText, { color: accentColor }]}>
              {isHindi ? 'पूरा पंचांग देखें ›' : 'View Full Panchang ›'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 3. Today's Work (आज का कार्य) */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="check-square" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'आज का कार्य' : "Today's Work"}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Calendar')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'कैलेंडर →' : 'Calendar →'}
              </Text>
            </TouchableOpacity>
          </View>

          {todaysWork.length === 0 ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('Calendar')}
              style={styles.emptyWorkRow}
              activeOpacity={0.75}
            >
              <Text style={[styles.emptyWorkText, { color: textSecondary }]}>
                {isHindi ? 'आज के लिए कोई कार्य निर्धारित नहीं है • कैलेंडर में जोड़ें' : 'No work scheduled for today • Add in Calendar'}
              </Text>
              <Icon name="chevron-right" size={15} color={accentColor} />
            </TouchableOpacity>
          ) : (
            todaysWork.map((ev, idx) => (
              <TouchableOpacity
                key={ev.id}
                onPress={() => navigation.navigate('Calendar')}
                activeOpacity={0.75}
                style={[
                  styles.workRow,
                  idx < todaysWork.length - 1 && { borderBottomWidth: 1, borderBottomColor: dividerDynamic },
                ]}
              >
                <View style={styles.workAccentBar} />
                <Text style={[styles.workTimeCol, { color: textPrimary }]}>
                  {to24Hour(ev.time)}
                </Text>
                <View style={styles.workInfoCol}>
                  <Text style={[styles.workTitle, { color: textPrimary }]} numberOfLines={1}>
                    {ev.title}
                  </Text>
                  {!!ev.yajmanName && (
                    <Text style={[styles.workSub, { color: textSecondary }]} numberOfLines={1}>
                      {ev.yajmanName}
                    </Text>
                  )}
                </View>
                <View style={[styles.statusPill, { backgroundColor: iconBoxBg }]}>
                  <Text style={[styles.statusPillText, { color: accentColor }]}>
                    {ev.status === 'done'
                      ? isHindi ? 'पूर्ण' : 'Done'
                      : isHindi ? 'तैयारी बाकी' : 'Pending'}
                  </Text>
                </View>
                <Icon name="chevron-right" size={15} color={textSecondary} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* 4. Upcoming Work (आने वाले काम — Calendar Saved Data) */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 16 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="calendar" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'आने वाले काम' : 'Upcoming Work'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Calendar')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'कैलेंडर देखें →' : 'View Calendar →'}
              </Text>
            </TouchableOpacity>
          </View>

          {upcomingWork.length === 0 ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('Calendar')}
              style={styles.emptyWorkRow}
              activeOpacity={0.75}
            >
              <Text style={[styles.emptyWorkText, { color: textSecondary }]}>
                {isHindi ? 'कोई आगामी कार्य नहीं है • नया जोड़ें' : 'No upcoming events • Add one'}
              </Text>
              <Icon name="chevron-right" size={15} color={accentColor} />
            </TouchableOpacity>
          ) : (
            upcomingWork.map((ev, idx) => {
              const { dateLabel, dayLabel } = formatEventDate(ev.date);
              return (
                <TouchableOpacity
                  key={ev.id}
                  onPress={() => navigation.navigate('Calendar')}
                  activeOpacity={0.75}
                  style={[
                    styles.workRow,
                    idx < upcomingWork.length - 1 && { borderBottomWidth: 1, borderBottomColor: dividerDynamic },
                  ]}
                >
                  <View style={styles.workAccentBar} />
                  <View style={styles.upcomingDateCol}>
                    <Text style={[styles.upcomingDateText, { color: textPrimary }]} numberOfLines={1}>
                      {dateLabel}
                    </Text>
                    <Text style={[styles.upcomingDayText, { color: textSecondary }]} numberOfLines={1}>
                      {dayLabel}
                    </Text>
                  </View>
                  <View style={styles.workInfoCol}>
                    <Text style={[styles.workTitle, { color: textPrimary }]} numberOfLines={1}>
                      {ev.title}
                    </Text>
                    <Text style={[styles.workSub, { color: textSecondary }]} numberOfLines={1}>
                      {ev.yajmanName || to24Hour(ev.time)}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={15} color={textSecondary} />
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* 5. Sabhi Suvidhaye (सभी सुविधाएँ — Grouped like Image 3) */}
        <View style={styles.sectionHeaderBlock}>
          <Text style={[styles.mainSectionHeading, { color: textPrimary }]}>
            {isHindi ? 'सभी सुविधाएँ' : 'All Services'}
          </Text>
          <Text style={[styles.mainSectionSub, { color: textSecondary }]}>
            {isHindi ? 'अपने काम के अनुसार चुनें' : 'Choose by your workflow'}
          </Text>
        </View>

        {/* 5A. Panchang & Jyotish */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 12 }]}>
          <View style={[styles.groupHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <MaterialCommunityIcons name="orbit" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'पंचांग और ज्योतिष' : 'Panchang & Astrology'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Panchang')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'सभी देखें →' : 'See All →'}
              </Text>
            </TouchableOpacity>
          </View>
          {renderServiceTiles(PANCHANG_ASTRO_SERVICES, 4)}
        </View>

        {/* 5B. Pooja & Path */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 12 }]}>
          <View style={[styles.groupHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <MaterialCommunityIcons name="flower-tulip-outline" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'पूजा और पाठ' : 'Pooja & Path'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Library')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'सभी देखें →' : 'See All →'}
              </Text>
            </TouchableOpacity>
          </View>
          {renderServiceTiles(POOJA_PATH_SERVICES, 4)}
        </View>

        {/* 5C. Pooja ki Taiyari (Samagri) */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 12 }]}>
          <View style={[styles.groupHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="shopping-cart" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'पूजा की तैयारी' : 'Pooja Preparation'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('Samagri')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'सभी देखें →' : 'See All →'}
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={styles.singleLinkRow}
            onPress={() => navigation.navigate('Samagri')}
            activeOpacity={0.75}
          >
            <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
              <Icon name="list" size={14} color={accentColor} />
            </View>
            <Text style={[styles.singleLinkText, { color: textPrimary }]}>
              {isHindi ? 'सामग्री सूची' : 'Samagri Checklist'}
            </Text>
            <Icon name="chevron-right" size={16} color={textSecondary} />
          </TouchableOpacity>
        </View>

        {/* 5D. Yajman & Work */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.groupHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="users" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'यजमान और काम' : 'Yajman & Work'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('YajmanList')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'सभी देखें →' : 'See All →'}
              </Text>
            </TouchableOpacity>
          </View>
          {renderServiceTiles(YAJMAN_WORK_SERVICES, 4)}
        </View>

        {/* 6. Agli Pooja ki Taiyari (Next Pooja Preparation Card) */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="calendar" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'अगली पूजा की तैयारी' : 'Next Pooja Preparation'}
              </Text>
            </View>
          </View>

          <View style={styles.prepBody}>
            <View style={styles.prepTopLine}>
              <View style={styles.workAccentBar} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.prepEventTitle, { color: textPrimary }]} numberOfLines={1}>
                  {nextPoojaEvent
                    ? `${nextPoojaEvent.title}${nextPoojaEvent.yajmanName ? ` • ${nextPoojaEvent.yajmanName}` : ''}`
                    : isHindi
                    ? 'गृह प्रवेश पूजा • शर्मा परिवार'
                    : 'Griha Pravesh Pooja • Sharma Family'}
                </Text>
                <Text style={[styles.prepEventTime, { color: textSecondary }]}>
                  {nextPoojaEvent
                    ? `${formatEventDate(nextPoojaEvent.date).dateLabel} • ${to24Hour(nextPoojaEvent.time)}`
                    : isHindi ? 'कल • 09:00' : 'Tomorrow • 09:00'}
                </Text>
              </View>
            </View>

            {[
              { key: 'yajman' as const, label: isHindi ? 'यजमान विवरण' : 'Yajman Details' },
              { key: 'samagri' as const, label: isHindi ? 'सामग्री सूची' : 'Samagri List' },
              { key: 'vidhi' as const, label: isHindi ? 'विधि और मंत्र' : 'Vidhi & Mantra' },
            ].map((chk) => {
              const checked = prepChecks[chk.key];
              return (
                <TouchableOpacity
                  key={chk.key}
                  onPress={() => setPrepChecks((prev) => ({ ...prev, [chk.key]: !prev[chk.key] }))}
                  activeOpacity={0.7}
                  style={styles.prepCheckRow}
                >
                  <View
                    style={[
                      styles.prepCheckBox,
                      {
                        backgroundColor: checked ? (isDark ? '#14532D' : '#DCFCE7') : 'transparent',
                        borderColor: checked ? (isDark ? '#22C55E' : '#86EFAC') : borderDynamic,
                      },
                    ]}
                  >
                    {checked && <Icon name="check" size={11} color={isDark ? '#4ADE80' : '#15803D'} />}
                  </View>
                  <Text style={[styles.prepCheckLabel, { color: textPrimary }]}>{chk.label}</Text>
                  {checked ? (
                    <Icon name="check" size={14} color={isDark ? '#4ADE80' : '#15803D'} />
                  ) : (
                    <View style={[styles.pendingTag, { backgroundColor: iconBoxBg, borderColor: roseBorder }]}>
                      <Text style={[styles.pendingTagText, { color: accentColor }]}>
                        {isHindi ? 'बाकी' : 'Pending'}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={[styles.prepCtaBtn, { backgroundColor: PRIMARY_MAROON }]}
              onPress={() => navigation.navigate('Samagri')}
              activeOpacity={0.85}
            >
              <Text style={styles.prepCtaText}>
                {isHindi ? 'तैयारी खोलें ›' : 'Open Preparation ›'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 7. Yajman Section */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <Icon name="users" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'यजमान प्रबंधन' : 'Yajman'}
              </Text>
            </View>
            <TouchableOpacity onPress={() => navigation.navigate('YajmanList')}>
              <Text style={[styles.headerLinkText, { color: accentColor }]}>
                {isHindi ? 'सभी यजमान →' : 'View All →'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.yajmanActionRow}>
            <TouchableOpacity
              style={[styles.yajmanQuickBtn, { backgroundColor: subtleBg, borderColor: borderDynamic }]}
              onPress={() => navigation.navigate('YajmanList')}
              activeOpacity={0.75}
            >
              <Icon name="users" size={15} color={accentColor} />
              <Text style={[styles.yajmanQuickText, { color: textPrimary }]}>
                {isHindi ? 'यजमान सूची' : 'Yajman List'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.yajmanQuickBtn, { backgroundColor: iconBoxBg, borderColor: roseBorder }]}
              onPress={() => navigation.navigate('YajmanForm')}
              activeOpacity={0.75}
            >
              <Icon name="user-plus" size={15} color={accentColor} />
              <Text style={[styles.yajmanQuickText, { color: accentColor }]}>
                {isHindi ? 'नया यजमान जोड़ें' : 'Add Yajman'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* 8. Aaj ka / Monthly 30 Days Hisab */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic, marginBottom: 14 }]}>
          <View style={[styles.cardHeaderRow, { borderBottomColor: dividerDynamic }]}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                <MaterialCommunityIcons name="calculator-variant-outline" size={14} color={accentColor} />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {hisabFilter === 'today'
                  ? isHindi ? 'आज का हिसाब' : "Today's Hisab"
                  : isHindi ? 'इस माह का हिसाब (30 दिन)' : '30-Day Hisab'}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.hisabTogglePill, { backgroundColor: iconBoxBg, borderColor: roseBorder }]}
              onPress={() => setHisabFilter((p) => (p === 'today' ? 'month' : 'today'))}
              activeOpacity={0.75}
            >
              <Text style={[styles.hisabToggleText, { color: accentColor }]}>
                {hisabFilter === 'today'
                  ? isHindi ? 'आज ▾' : 'Today ▾'
                  : isHindi ? '30 दिन ▾' : '30 Days ▾'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('AccountManagerDashboard')}
            activeOpacity={0.8}
            style={styles.hisabGrid}
          >
            <View style={[styles.hisabStatBox, { backgroundColor: isDark ? '#122920' : '#F0FDF4', borderColor: isDark ? '#1F4A38' : '#DCFCE7' }]}>
              <View style={styles.hisabLabelRow}>
                <Icon name="trending-up" size={12} color={colors.success} />
                <Text style={[styles.hisabStatLabel, { color: textSecondary }]}>
                  {isHindi ? 'आय' : 'Income'}
                </Text>
              </View>
              <Text style={[styles.hisabStatVal, { color: colors.success }]}>
                {hisabStats.income}
              </Text>
            </View>

            <View style={[styles.hisabStatBox, { backgroundColor: isDark ? '#2B1B1B' : '#FEF2F2', borderColor: isDark ? '#5C2424' : '#FEE2E2' }]}>
              <View style={styles.hisabLabelRow}>
                <Icon name="trending-down" size={12} color={colors.error} />
                <Text style={[styles.hisabStatLabel, { color: textSecondary }]}>
                  {isHindi ? 'व्यय' : 'Expense'}
                </Text>
              </View>
              <Text style={[styles.hisabStatVal, { color: colors.error }]}>
                {hisabStats.expense}
              </Text>
            </View>

            <View style={[styles.hisabStatBox, { backgroundColor: isDark ? '#2D2312' : '#FFFBEB', borderColor: isDark ? '#4B3A18' : '#FEF3C7' }]}>
              <View style={styles.hisabLabelRow}>
                <MaterialCommunityIcons name="cash-clock" size={12} color={isDark ? '#FBBF24' : '#B45309'} />
                <Text style={[styles.hisabStatLabel, { color: textSecondary }]}>
                  {isHindi ? 'बाकी दक्षिणा' : 'Pending'}
                </Text>
              </View>
              <Text style={[styles.hisabStatVal, { color: isDark ? '#FBBF24' : '#B45309' }]}>
                {hisabStats.pending}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 9. Community then Branding */}
        <View style={[styles.card, { backgroundColor: surfaceBg, borderColor: borderDynamic }]}>
          <View style={[styles.communityBlock, { borderBottomColor: dividerDynamic }]}>
            <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
              <Icon name="users" size={15} color={accentColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                {isHindi ? 'समुदाय से जुड़ें' : 'Join Community'}
              </Text>
              <Text style={[styles.communitySub, { color: textSecondary }]} numberOfLines={2}>
                {isHindi
                  ? 'अन्य विद्वान साथियों से चर्चा, अनुभव और सहयोग'
                  : 'Discuss, share experiences & connect with fellow scholars'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Community')}
              style={[styles.communityCtaBtn, { borderColor: roseBorder, backgroundColor: iconBoxBg }]}
              activeOpacity={0.75}
            >
              <Text style={[styles.communityCtaText, { color: accentColor }]}>
                {isHindi ? 'आज के प्रश्न देखें →' : 'View Posts →'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('PersonalBranding')}
            activeOpacity={0.75}
            style={styles.brandingBlock}
          >
            <View style={styles.brandingTopRow}>
              <View style={styles.cardHeaderLeft}>
                <View style={[styles.smallIconBox, { backgroundColor: iconBoxBg }]}>
                  <Icon name="user" size={14} color={accentColor} />
                </View>
                <Text style={[styles.cardHeaderTitle, { color: textPrimary }]}>
                  {isHindi ? 'ब्रांडिंग प्रोफ़ाइल' : 'Branding Profile'}
                </Text>
              </View>
              <Text style={[styles.brandingPercentText, { color: accentColor }]}>
                {isHindi ? '80% पूरी' : '80% Done'}
              </Text>
            </View>
            <View style={[styles.progressTrack, { backgroundColor: subtleBg }]}>
              <View style={[styles.progressFill, { width: '80%', backgroundColor: PRIMARY_MAROON }]} />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  brandCol: { justifyContent: 'center' },
  brandLogo: { width: 120, height: 32, marginLeft: -10 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: PRIMARY_MAROON,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  headerGreetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingTextCol: { flex: 1, marginRight: 8 },
  greetingText: { fontSize: TYPOGRAPHY.itemTitle, fontWeight: '700' },
  dateSubText: { fontSize: TYPOGRAPHY.meta, fontWeight: '500', marginTop: 1 },
  langBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  langBtnText: { fontSize: 11, fontWeight: '700' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 14, paddingTop: 12 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 40,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: TYPOGRAPHY.input, paddingVertical: 0 },
  emptyText: { fontSize: TYPOGRAPHY.body, textAlign: 'center', paddingVertical: 10 },

  // 1. Aaj ka Mantra
  mantraBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    gap: 12,
  },
  omEmblemBox: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  omEmblemText: { fontSize: 22, fontWeight: '700' },
  mantraBannerBody: { flex: 1 },
  mantraBannerLabel: { fontSize: TYPOGRAPHY.meta, fontWeight: '600' },
  mantraBannerTitle: { fontSize: TYPOGRAPHY.cardTitle + 1, fontWeight: '700', marginTop: 1 },
  mantraBannerQuote: { fontSize: TYPOGRAPHY.meta, marginTop: 3, lineHeight: 15 },

  // Shared Card
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  groupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1,
  },
  cardHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  smallIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: { fontSize: TYPOGRAPHY.cardTitle, fontWeight: '700' },
  cardHeaderRightMeta: { fontSize: TYPOGRAPHY.meta, fontWeight: '600' },
  headerLinkText: { fontSize: TYPOGRAPHY.label, fontWeight: '700' },
  cardFooterLink: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
  cardFooterLinkText: { fontSize: TYPOGRAPHY.label, fontWeight: '700' },

  // 2. Panchang 3 Left + 3 Right
  panchangSplitRow: {
    flexDirection: 'row',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  panchangHalfCol: { flex: 1 },
  panchangCenterDivider: { width: 1, marginVertical: 6, marginHorizontal: 6 },
  panchangMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    gap: 8,
  },
  panchangMiniIcon: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panchangMiniLabel: { fontSize: TYPOGRAPHY.micro, fontWeight: '600' },
  panchangMiniVal: { fontSize: TYPOGRAPHY.body, fontWeight: '700', marginTop: 1 },

  // 3 & 4. Work / Upcoming Rows
  emptyWorkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  emptyWorkText: { fontSize: TYPOGRAPHY.body, flex: 1 },
  workRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  workAccentBar: {
    width: 3,
    height: 26,
    borderRadius: 2,
    backgroundColor: PRIMARY_MAROON,
  },
  workTimeCol: { fontSize: TYPOGRAPHY.itemTitle, fontWeight: '700', width: 44 },
  upcomingDateCol: { width: 72 },
  upcomingDateText: { fontSize: TYPOGRAPHY.body, fontWeight: '700' },
  upcomingDayText: { fontSize: TYPOGRAPHY.micro, marginTop: 1 },
  workInfoCol: { flex: 1 },
  workTitle: { fontSize: TYPOGRAPHY.itemTitle, fontWeight: '700' },
  workSub: { fontSize: TYPOGRAPHY.meta, marginTop: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  statusPillText: { fontSize: TYPOGRAPHY.micro, fontWeight: '700' },

  // 5. Sabhi Suvidhaye
  sectionHeaderBlock: { marginBottom: 8 },
  mainSectionHeading: { fontSize: TYPOGRAPHY.headerTitle - 1, fontWeight: '700' },
  mainSectionSub: { fontSize: TYPOGRAPHY.meta, marginTop: 1 },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tileItem: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
  },
  tileLabel: { fontSize: TYPOGRAPHY.label, fontWeight: '600', textAlign: 'center' },
  singleLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 10,
  },
  singleLinkText: { flex: 1, fontSize: TYPOGRAPHY.itemTitle, fontWeight: '700' },

  // 6. Pooja ki Taiyari
  prepBody: { padding: 12 },
  prepTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  prepEventTitle: { fontSize: TYPOGRAPHY.cardTitle, fontWeight: '700' },
  prepEventTime: { fontSize: TYPOGRAPHY.meta, marginTop: 2 },
  prepCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    gap: 10,
  },
  prepCheckBox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prepCheckLabel: { flex: 1, fontSize: TYPOGRAPHY.body, fontWeight: '600' },
  pendingTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
  },
  pendingTagText: { fontSize: TYPOGRAPHY.micro, fontWeight: '700' },
  prepCtaBtn: {
    marginTop: 10,
    borderRadius: 9,
    paddingVertical: 10,
    alignItems: 'center',
  },
  prepCtaText: { color: '#FFFFFF', fontSize: TYPOGRAPHY.button, fontWeight: '700' },

  // 7. Yajman
  yajmanActionRow: {
    flexDirection: 'row',
    padding: 10,
    gap: 10,
  },
  yajmanQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    borderRadius: 9,
    borderWidth: 1,
  },
  yajmanQuickText: { fontSize: TYPOGRAPHY.button, fontWeight: '700' },

  // 8. Hisab
  hisabTogglePill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  hisabToggleText: { fontSize: TYPOGRAPHY.label, fontWeight: '700' },
  hisabGrid: {
    flexDirection: 'row',
    padding: 10,
    gap: 8,
  },
  hisabStatBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 9,
    paddingVertical: 9,
    paddingHorizontal: 8,
  },
  hisabLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  hisabStatLabel: { fontSize: TYPOGRAPHY.micro, fontWeight: '600' },
  hisabStatVal: { fontSize: TYPOGRAPHY.cardTitle, fontWeight: '700' },

  // 9. Community & Branding
  communityBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  communitySub: { fontSize: TYPOGRAPHY.micro, marginTop: 2, lineHeight: 14 },
  communityCtaBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  communityCtaText: { fontSize: TYPOGRAPHY.micro, fontWeight: '700' },
  brandingBlock: { padding: 12 },
  brandingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  brandingPercentText: { fontSize: TYPOGRAPHY.label, fontWeight: '700' },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
});

export default HomeScreen;
