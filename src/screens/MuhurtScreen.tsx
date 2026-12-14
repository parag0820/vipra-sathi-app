import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  FlatList,
  StatusBar,
} from 'react-native';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import DatePicker from 'react-native-date-picker';
import { CalendarDateModal } from '../components/CalendarDateModal';
import { useTheme } from '../theme/ThemeContext';

const PRIMARY_MAROON = '#8B1D1D';

type TabType = 'din' | 'muhurat' | 'choghadiya' | 'hora' | 'lagna';
type CalcMode = 'birth' | 'rashi';

interface RashiItem {
  id: string;
  name: { en: string; hi: string };
  lord: { en: string; hi: string };
  nakshatra: { en: string; hi: string };
  direction: { en: string; hi: string };
}

const RASHI_LIST: RashiItem[] = [
  { id: 'mesha', name: { en: 'Mesha (Aries)', hi: 'मेष' }, lord: { en: 'Mars', hi: 'मंगल' }, nakshatra: { en: 'Ashwini / Bharani', hi: 'अश्विनी / भरणी' }, direction: { en: 'East', hi: 'पूर्व' } },
  { id: 'vrishabha', name: { en: 'Vrishabha (Taurus)', hi: 'वृषभ' }, lord: { en: 'Venus', hi: 'शुक्र' }, nakshatra: { en: 'Rohini / Mrigashira', hi: 'रोहिणी / मृगशिरा' }, direction: { en: 'South-East', hi: 'आग्नेय' } },
  { id: 'mithuna', name: { en: 'Mithuna (Gemini)', hi: 'मिथुन' }, lord: { en: 'Mercury', hi: 'बुध' }, nakshatra: { en: 'Ardra / Punarvasu', hi: 'आर्द्रा / पुनर्वसु' }, direction: { en: 'West', hi: 'पश्चिम' } },
  { id: 'karka', name: { en: 'Karka (Cancer)', hi: 'कर्क' }, lord: { en: 'Moon', hi: 'चंद्र' }, nakshatra: { en: 'Pushya / Ashlesha', hi: 'पुष्य / आश्लेषा' }, direction: { en: 'North', hi: 'उत्तर' } },
  { id: 'simha', name: { en: 'Simha (Leo)', hi: 'सिंह' }, lord: { en: 'Sun', hi: 'सूर्य' }, nakshatra: { en: 'Magha / Purva Phalguni', hi: 'मघा / पूर्वाफाल्गुनी' }, direction: { en: 'East', hi: 'पूर्व' } },
  { id: 'kanya', name: { en: 'Kanya (Virgo)', hi: 'कन्या' }, lord: { en: 'Mercury', hi: 'बुध' }, nakshatra: { en: 'Hasta / Chitra', hi: 'हस्त / चित्रा' }, direction: { en: 'South', hi: 'दक्षिण' } },
  { id: 'tula', name: { en: 'Tula (Libra)', hi: 'तुला' }, lord: { en: 'Venus', hi: 'शुक्र' }, nakshatra: { en: 'Swati / Vishakha', hi: 'स्वाती / विशाखा' }, direction: { en: 'West', hi: 'पश्चिम' } },
  { id: 'vrishchika', name: { en: 'Vrishchika (Scorpio)', hi: 'वृश्चिक' }, lord: { en: 'Mars', hi: 'मंगल' }, nakshatra: { en: 'Anuradha / Jyeshtha', hi: 'अनुराधा / ज्येष्ठा' }, direction: { en: 'North', hi: 'उत्तर' } },
  { id: 'dhanu', name: { en: 'Dhanu (Sagittarius)', hi: 'धनु' }, lord: { en: 'Jupiter', hi: 'बृहस्पति' }, nakshatra: { en: 'Mula / Purva Ashadha', hi: 'मूल / पूर्वाषाढ़ा' }, direction: { en: 'North-East', hi: 'ईशान' } },
  { id: 'makara', name: { en: 'Makara (Capricorn)', hi: 'मकर' }, lord: { en: 'Saturn', hi: 'शनि' }, nakshatra: { en: 'Shravana / Dhanishta', hi: 'श्रवण / धनिष्ठा' }, direction: { en: 'South', hi: 'दक्षिण' } },
  { id: 'kumbha', name: { en: 'Kumbha (Aquarius)', hi: 'कुम्भ' }, lord: { en: 'Saturn', hi: 'शनि' }, nakshatra: { en: 'Shatabhisha / Purva Bhadra', hi: 'शतभिषा / पूर्वाभाद्रपद' }, direction: { en: 'West', hi: 'पश्चिम' } },
  { id: 'meena', name: { en: 'Meena (Pisces)', hi: 'मीन' }, lord: { en: 'Jupiter', hi: 'बृहस्पति' }, nakshatra: { en: 'Uttara Bhadra / Revati', hi: 'उत्तराभाद्रपद / रेवती' }, direction: { en: 'North-East', hi: 'ईशान' } },
];

interface OptionItem {
  id: string;
  name: { en: string; hi: string };
  icon?: string;
}

const WORK_TYPES: OptionItem[] = [
  { id: 'vivah', name: { en: 'Marriage', hi: 'विवाह' }, icon: 'heart' },
  { id: 'griha_pravesh', name: { en: 'Griha Pravesh', hi: 'गृह प्रवेश' }, icon: 'home' },
  { id: 'namkaran', name: { en: 'Naming Ceremony', hi: 'नामकरण' }, icon: 'user' },
  { id: 'mundan', name: { en: 'Mundan Sanskar', hi: 'मुंडन' }, icon: 'scissors' },
  { id: 'vehicle', name: { en: 'Vehicle Purchase', hi: 'वाहन खरीद' }, icon: 'truck' },
  { id: 'property', name: { en: 'Property Purchase', hi: 'संपत्ति क्रय' }, icon: 'briefcase' },
  { id: 'business', name: { en: 'Business Opening', hi: 'व्यापार आरंभ' }, icon: 'trending-up' },
  { id: 'upanayan', name: { en: 'Upanayana / Janeu', hi: 'जनेऊ संस्कार' }, icon: 'award' },
];

const LOCATIONS: OptionItem[] = [
  { id: '1', name: { en: 'Jaipur, Rajasthan', hi: 'जयपुर, राजस्थान' } },
  { id: '2', name: { en: 'Ujjain, India', hi: 'उज्जैन, भारत' } },
  { id: '3', name: { en: 'New Delhi, India', hi: 'नई दिल्ली, भारत' } },
  { id: '4', name: { en: 'Varanasi, UP', hi: 'वाराणसी, उत्तर प्रदेश' } },
  { id: '5', name: { en: 'Mumbai, Maharashtra', hi: 'मुंबई, महाराष्ट्र' } },
  { id: '6', name: { en: 'Haridwar, Uttarakhand', hi: 'हरिद्वार, उत्तराखंड' } },
  { id: '7', name: { en: 'Ayodhya, UP', hi: 'अयोध्या, उत्तर प्रदेश' } },
];

const DATE_RANGES: OptionItem[] = [
  { id: 'curr_month', name: { en: 'Current Month (Nov 2026)', hi: 'चालू माह (नवंबर 2026)' } },
  { id: 'next_month', name: { en: 'Next Month (Dec 2026)', hi: 'अगला माह (दिसंबर 2026)' } },
  { id: 'next_3m', name: { en: 'Next 3 Months', hi: 'अगले 3 माह' } },
  { id: 'year_2027', name: { en: 'Full Year 2026-27', hi: 'संपूर्ण वर्ष 2026-27' } },
];

const getMuhuratData = (isHi: boolean) => ({
  lagna: [
    { name: isHi ? 'कन्या' : 'Virgo', time: '06:18 - 07:56', current: false, start: 6.3, end: 7.93 },
    { name: isHi ? 'तुला' : 'Libra', time: '07:56 - 10:11', current: false, start: 7.93, end: 10.18 },
    { name: isHi ? 'वृश्चिक' : 'Scorpio', time: '10:11 - 12:27', current: false, start: 10.18, end: 12.45 },
    { name: isHi ? 'धनु' : 'Sagittarius', time: '12:27 - 14:32', current: false, start: 12.45, end: 14.53 },
    { name: isHi ? 'मकर' : 'Capricorn', time: '14:32 - 16:19', current: false, start: 14.53, end: 16.31 },
    { name: isHi ? 'कुम्भ' : 'Aquarius', time: '16:19 - 17:52', current: true, start: 16.31, end: 17.86 },
    { name: isHi ? 'मीन' : 'Pisces', time: '17:52 - 19:22', current: false, start: 17.86, end: 19.36 },
    { name: isHi ? 'मेष' : 'Aries', time: '19:22 - 21:02', current: false, start: 19.36, end: 21.03 },
    { name: isHi ? 'वृषभ' : 'Taurus', time: '21:02 - 23:00', current: false, start: 21.03, end: 23.0 },
    { name: isHi ? 'मिथुन' : 'Gemini', time: '23:00 - 01:15', current: false, start: 23.0, end: 25.25 },
    { name: isHi ? 'कर्क' : 'Cancer', time: '01:15 - 03:36', current: false, start: 25.25, end: 27.6 },
    { name: isHi ? 'सिंह' : 'Leo', time: '03:36 - 05:49', current: false, start: 27.6, end: 29.81 },
    { name: isHi ? 'कन्या' : 'Virgo', time: '05:49 - 06:18', current: false, start: 29.81, end: 30.3 },
  ],
  muhurat: [
    { name: isHi ? 'राहु काल' : 'Rahu Kaal', time: '10:48 - 12:18', type: 'ashubh', start: 10.8, end: 12.3 },
    { name: isHi ? 'यम घंटा' : 'Yam Ghanta', time: '15:19 - 16:49', type: 'ashubh', start: 15.31, end: 16.81 },
    { name: isHi ? 'गुली काल' : 'Guli Kaal', time: '07:48 - 09:18', type: 'ashubh', start: 7.8, end: 9.3 },
    { name: isHi ? 'अभिजित' : 'Abhijit', time: '11:54 - 12:43', type: 'shubh', start: 11.9, end: 12.71, current: true },
    { name: isHi ? 'दूर मुहूर्त 1' : 'Dur Muhurat 1', time: '08:42 - 09:30', type: 'ashubh', start: 8.7, end: 9.5 },
    { name: isHi ? 'दूर मुहूर्त 2' : 'Dur Muhurat 2', time: '12:42 - 13:30', type: 'ashubh', start: 12.7, end: 13.5 },
  ],
  choghadiya: {
    day: [
      { name: isHi ? 'चर' : 'Char', time: '06:18 - 07:48', type: 'shubh', start: 6.3, end: 7.8 },
      { name: isHi ? 'लाभ' : 'Labh', time: '07:48 - 09:18', type: 'shubh', start: 7.8, end: 9.3 },
      { name: isHi ? 'अमृत' : 'Amrut', time: '09:18 - 10:48', type: 'shubh', start: 9.3, end: 10.8 },
      { name: isHi ? 'काल' : 'Kaal', time: '10:48 - 12:18', type: 'ashubh', start: 10.8, end: 12.3 },
      { name: isHi ? 'शुभ' : 'Shubh', time: '12:18 - 13:49', type: 'shubh', start: 12.3, end: 13.81 },
      { name: isHi ? 'रोग' : 'Rog', time: '13:49 - 15:19', type: 'ashubh', start: 13.81, end: 15.31 },
      { name: isHi ? 'उद्वेग' : 'Udveg', time: '15:19 - 16:49', type: 'ashubh', start: 15.31, end: 16.81, current: true },
      { name: isHi ? 'चर' : 'Char', time: '16:49 - 18:18', type: 'shubh', start: 16.81, end: 18.3 },
    ],
    night: [
      { name: isHi ? 'रोग' : 'Rog', time: '18:18 - 19:48', type: 'ashubh', start: 18.3, end: 19.8 },
      { name: isHi ? 'काल' : 'Kaal', time: '19:48 - 21:18', type: 'ashubh', start: 19.8, end: 21.3 },
      { name: isHi ? 'लाभ' : 'Labh', time: '21:18 - 22:48', type: 'shubh', start: 21.3, end: 22.8 },
      { name: isHi ? 'उद्वेग' : 'Udveg', time: '22:48 - 00:18', type: 'ashubh', start: 22.8, end: 24.3 },
      { name: isHi ? 'शुभ' : 'Shubh', time: '00:18 - 01:48', type: 'shubh', start: 24.3, end: 25.8 },
      { name: isHi ? 'अमृत' : 'Amrut', time: '01:48 - 03:18', type: 'shubh', start: 25.8, end: 27.3 },
      { name: isHi ? 'चर' : 'Char', time: '03:18 - 04:48', type: 'shubh', start: 27.3, end: 28.8 },
      { name: isHi ? 'रोग' : 'Rog', time: '04:48 - 06:18', type: 'ashubh', start: 28.8, end: 30.3 },
    ],
  },
  hora: [
    { name: isHi ? 'शुक्र' : 'Venus', time: '06:18 - 07:18', start: 6.3, end: 7.3 },
    { name: isHi ? 'बुध' : 'Mercury', time: '07:18 - 08:18', start: 7.3, end: 8.3 },
    { name: isHi ? 'चन्द्र' : 'Moon', time: '08:18 - 09:18', start: 8.3, end: 9.3 },
    { name: isHi ? 'शनि' : 'Saturn', time: '09:18 - 10:18', start: 9.3, end: 10.3 },
    { name: isHi ? 'बृहस्पति' : 'Jupiter', time: '10:18 - 11:18', start: 10.3, end: 11.3 },
    { name: isHi ? 'मंगल' : 'Mars', time: '11:18 - 12:18', start: 11.3, end: 12.3 },
    { name: isHi ? 'सूर्य' : 'Sun', time: '12:18 - 13:19', start: 12.3, end: 13.31 },
    { name: isHi ? 'शुक्र' : 'Venus', time: '13:19 - 14:19', start: 13.31, end: 14.31 },
    { name: isHi ? 'बुध' : 'Mercury', time: '14:19 - 15:19', start: 14.31, end: 15.31 },
    { name: isHi ? 'चन्द्र' : 'Moon', time: '15:19 - 16:19', start: 15.31, end: 16.31 },
    { name: isHi ? 'शनि' : 'Saturn', time: '16:19 - 17:19', start: 16.31, end: 17.31 },
    { name: isHi ? 'बृहस्पति' : 'Jupiter', time: '17:19 - 18:19', start: 17.31, end: 18.31, current: true },
    { name: isHi ? 'मंगल' : 'Mars', time: '18:19 - 19:19', start: 18.31, end: 19.31 },
    { name: isHi ? 'सूर्य' : 'Sun', time: '19:19 - 20:19', start: 19.31, end: 20.31 },
    { name: isHi ? 'शुक्र' : 'Venus', time: '20:19 - 21:19', start: 20.31, end: 21.31 },
    { name: isHi ? 'बुध' : 'Mercury', time: '21:19 - 22:19', start: 21.31, end: 22.31 },
    { name: isHi ? 'चन्द्र' : 'Moon', time: '22:19 - 23:19', start: 22.31, end: 23.31 },
    { name: isHi ? 'शनि' : 'Saturn', time: '23:19 - 00:19', start: 23.31, end: 24.31 },
    { name: isHi ? 'बृहस्पति' : 'Jupiter', time: '00:19 - 01:19', start: 24.31, end: 25.31 },
    { name: isHi ? 'मंगल' : 'Mars', time: '01:19 - 02:19', start: 25.31, end: 26.31 },
    { name: isHi ? 'सूर्य' : 'Sun', time: '02:19 - 03:19', start: 26.31, end: 27.31 },
    { name: isHi ? 'शुक्र' : 'Venus', time: '03:19 - 04:19', start: 27.31, end: 28.31 },
    { name: isHi ? 'बुध' : 'Mercury', time: '04:19 - 05:19', start: 28.31, end: 29.31 },
    { name: isHi ? 'चन्द्र' : 'Moon', time: '05:19 - 06:18', start: 29.31, end: 30.3 },
  ],
});

const MuhurtScreen = () => {
  const { isDark } = useTheme();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState<TabType>('din');

  // Personalized Din / Muhurat Calculator State
  const [calcMode, setCalcMode] = useState<CalcMode>('birth');
  const [personName, setPersonName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | null>(null);
  const [birthTime, setBirthTime] = useState('08:30');
  const [birthLocation, setBirthLocation] = useState('');
  const [selectedRashi, setSelectedRashi] = useState<RashiItem>(RASHI_LIST[0]);
  const [eventDate, setEventDate] = useState<Date>(new Date());
  const [dateModalTarget, setDateModalTarget] = useState<'dob' | 'event' | null>(null);
  const [timeModalOpen, setTimeModalOpen] = useState(false);
  const [rashiModalOpen, setRashiModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [calcSeed, setCalcSeed] = useState<number | null>(null);

  // Search Filter State (One-line compact arrangement above date)
  const [selectedWork, setSelectedWork] = useState<OptionItem>(WORK_TYPES[0]);
  const [selectedLocation, setSelectedLocation] = useState<OptionItem>(LOCATIONS[0]);
  const [selectedDateRange, setSelectedDateRange] = useState<OptionItem>(DATE_RANGES[0]);
  const [activePicker, setActivePicker] = useState<'work' | 'location' | 'date_range' | null>(null);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const muhuratData = useMemo(() => getMuhuratData(isHi), [isHi]);

  // Flat Maroon & White tokens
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

  const TABS = useMemo(
    () => [
      { id: 'din', label: isHi ? 'दिन' : 'Day' },
      { id: 'muhurat', label: isHi ? 'मुहूर्त' : 'Muhurat' },
      { id: 'choghadiya', label: isHi ? 'चौघड़िया' : 'Choghadiya' },
      { id: 'hora', label: isHi ? 'होरा' : 'Hora' },
      { id: 'lagna', label: isHi ? 'लग्न' : 'Lagna' },
    ],
    [isHi],
  );

  const formatDateDisplay = (d: Date) =>
    d.toLocaleDateString(isHi ? 'hi-IN' : 'en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  const handleCalculateMuhurat = () => {
    if (calcMode === 'birth' && !personName.trim() && !birthDate) {
      setFormError(
        isHi
          ? 'कृपया नाम या जन्म तिथि दर्ज करें।'
          : 'Please enter a name or select Date of Birth.',
      );
      return;
    }
    setFormError(null);
    const seedStr = [
      selectedWork.id,
      calcMode,
      personName.trim().toLowerCase(),
      birthDate ? birthDate.toISOString().slice(0, 10) : '',
      birthTime,
      birthLocation.trim().toLowerCase(),
      selectedRashi.id,
      eventDate.toISOString().slice(0, 10),
      selectedLocation.id,
    ].join('|');
    let hash = 0;
    for (let i = 0; i < seedStr.length; i++) {
      hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
    }
    setCalcSeed(hash);
  };

  const calculatedResult = useMemo(() => {
    if (calcSeed === null) return null;
    const rashi =
      calcMode === 'rashi'
        ? selectedRashi
        : RASHI_LIST[calcSeed % RASHI_LIST.length];
    const score = 74 + (calcSeed % 23); // 74% - 96%
    const isExcellent = score >= 85;
    const tarabalaList = isHi
      ? ['अति मित्र (उत्तम)', 'संपत् (शुभ)', 'क्षेम (मंगलकारी)', 'साधक (सिद्धिदायक)']
      : ['Ati Mitra (Excellent)', 'Sampat (Prosperous)', 'Kshema (Auspicious)', 'Sadhaka (Fruitful)'];
    const chandrabalaList = isHi
      ? ['शुभ (11वां चंद्र)', 'उत्तम (3रा चंद्र)', 'अनुकूल (6ठा चंद्र)', 'श्रेष्ठ (10वां चंद्र)']
      : ['Shubh (11th Moon)', 'Uttam (3rd Moon)', 'Anukul (6th Moon)', 'Shreshtha (10th Moon)'];
    const windows = [
      { label: isHi ? 'प्रातः अमृत वेला' : 'Morning Amrit', time: '07:18 - 09:24' },
      { label: isHi ? 'अभिजित मुहूर्त' : 'Abhijit Muhurat', time: '11:54 - 12:43' },
      { label: isHi ? 'सायंकाल शुभ लग्न' : 'Evening Shubh Lagna', time: '16:49 - 18:18' },
    ];
    return {
      personLabel: personName.trim() || (isHi ? 'यजमान' : 'Yajman'),
      eventLabel: selectedWork.name[isHi ? 'hi' : 'en'],
      locationLabel:
        (calcMode === 'birth' && birthLocation.trim()) ||
        selectedLocation.name[isHi ? 'hi' : 'en'],
      eventDateLabel: formatDateDisplay(eventDate),
      rashiName: rashi.name[isHi ? 'hi' : 'en'],
      rashiLord: rashi.lord[isHi ? 'hi' : 'en'],
      nakshatra: rashi.nakshatra[isHi ? 'hi' : 'en'],
      direction: rashi.direction[isHi ? 'hi' : 'en'],
      score,
      isExcellent,
      statusText: isExcellent
        ? isHi ? 'अति शुभ मुहूर्त' : 'Highly Auspicious'
        : isHi ? 'शुभ एवं अनुकूल' : 'Auspicious & Favorable',
      tarabala: tarabalaList[calcSeed % tarabalaList.length],
      chandrabala: chandrabalaList[(calcSeed >> 2) % chandrabalaList.length],
      windows,
      avoidTime: '10:48 - 12:18',
    };
  }, [
    calcSeed,
    calcMode,
    selectedRashi,
    personName,
    selectedWork,
    birthLocation,
    selectedLocation,
    eventDate,
    isHi,
  ]);

  const searchResults = useMemo(() => {
    const workName = selectedWork.name[isHi ? 'hi' : 'en'];
    return [
      {
        date: isHi ? '12 नवंबर 2026, गुरुवार' : '12 Nov 2026, Thursday',
        time: '07:15 - 09:45',
        type: `${workName} ${isHi ? 'हेतु शुभ मुहूर्त (अभिजित)' : 'Muhurat (Abhijit)'}`,
        badge: isHi ? 'उत्तम' : 'Excellent',
        badgeColor: '#047857',
        badgeBg: '#ECFDF5',
      },
      {
        date: isHi ? '18 नवंबर 2026, बुधवार' : '18 Nov 2026, Wednesday',
        time: '10:30 - 12:15',
        type: `${workName} ${isHi ? 'हेतु लग्न मुहूर्त (अमृत)' : 'Muhurat (Amrut)'}`,
        badge: isHi ? 'शुभ' : 'Auspicious',
        badgeColor: '#1D4ED8',
        badgeBg: '#EFF6FF',
      },
      {
        date: isHi ? '25 नवंबर 2026, बुधवार' : '25 Nov 2026, Wednesday',
        time: '06:30 - 08:00',
        type: `${workName} ${isHi ? 'हेतु अमृत मुहूर्त' : 'Muhurat (Amrut)'}`,
        badge: isHi ? 'शुभ' : 'Auspicious',
        badgeColor: '#1D4ED8',
        badgeBg: '#EFF6FF',
      },
    ];
  }, [selectedWork, isHi]);

  const goToPreviousDay = () => {
    const prev = new Date(currentDate);
    prev.setDate(prev.getDate() - 1);
    setCurrentDate(prev);
  };

  const goToNextDay = () => {
    const next = new Date(currentDate);
    next.setDate(next.getDate() + 1);
    setCurrentDate(next);
  };

  const isToday = useMemo(() => {
    const today = new Date();
    return (
      currentDate.getDate() === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  }, [currentDate]);

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  const renderListItem = (item: any, index: number, totalLength: number) => {
    const isShubh = item.type === 'shubh';
    const isAshubh = item.type === 'ashubh';
    const isCurrent = item.current;

    return (
      <View
        key={index}
        style={[
          styles.listItem,
          {
            borderBottomColor: index === totalLength - 1 ? 'transparent' : dividerCol,
            backgroundColor: isCurrent ? roseBg : 'transparent',
          },
          isCurrent && {
            borderLeftWidth: 3,
            borderLeftColor: accentColor,
          },
        ]}
      >
        <View style={styles.listLeft}>
          <Text
            style={[
              styles.itemName,
              {
                color: isCurrent ? accentColor : textPrimary,
                fontWeight: isCurrent ? '700' : '600',
              },
            ]}
          >
            {item.name}
          </Text>
          {item.type && (
            <View
              style={[
                styles.miniStatusBadge,
                {
                  backgroundColor: isShubh
                    ? isDark
                      ? '#064E3B'
                      : '#ECFDF5'
                    : isDark
                    ? '#7F1D1D'
                    : '#FEE2E2',
                },
              ]}
            >
              <Text
                style={[
                  styles.miniStatusText,
                  {
                    color: isShubh
                      ? isDark
                        ? '#6EE7B7'
                        : '#047857'
                      : isDark
                      ? '#FCA5A5'
                      : '#B91C1C',
                  },
                ]}
              >
                {isShubh ? (isHi ? 'शुभ' : 'Shubh') : isHi ? 'अशुभ' : 'Ashubh'}
              </Text>
            </View>
          )}
        </View>
        <Text
          style={[
            styles.itemTime,
            {
              color: isCurrent ? accentColor : textMuted,
              fontWeight: isCurrent ? '700' : '500',
            },
          ]}
        >
          {item.time}
        </Text>
      </View>
    );
  };

  const renderTabContent = () => {
    if (activeTab === 'din') {
      return (
        <View style={styles.listContainer}>
          {/* Personalized Muhurat & Rashi Calculator Form */}
          <View style={[styles.calcCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <View style={styles.calcHeaderRow}>
              <View style={[styles.calcIconCircle, { backgroundColor: roseBg }]}>
                <MaterialCommunityIcons name="star-four-points-outline" size={16} color={accentColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.calcTitle, { color: textPrimary }]}>
                  {isHi ? 'व्यक्तिगत मुहूर्त एवं राशि गणना' : 'Personalized Muhurat Calculator'}
                </Text>
                <Text style={[styles.calcSubtitle, { color: textMuted }]}>
                  {isHi
                    ? 'गृह प्रवेश, विवाह या राशि/जन्म विवरण से शुभ समय जानें'
                    : 'Calculate auspicious timings by event, Rashi, or birth details'}
                </Text>
              </View>
            </View>

            {/* Event / Work Selector */}
            <Text style={[styles.fieldLabel, { color: textMuted }]}>
              {isHi ? 'संस्कार / कार्य प्रकार' : 'Event / Muhurat Type'}
            </Text>
            <TouchableOpacity
              style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
              onPress={() => setActivePicker('work')}
              activeOpacity={0.7}
            >
              <View style={styles.selectBoxLeft}>
                <Icon name="check-circle" size={14} color={accentColor} />
                <Text style={[styles.selectBoxText, { color: textPrimary }]}>
                  {selectedWork.name[isHi ? 'hi' : 'en']}
                </Text>
              </View>
              <Icon name="chevron-down" size={15} color={textMuted} />
            </TouchableOpacity>

            {/* Mode Toggle: By Birth Details vs By Rashi */}
            <Text style={[styles.fieldLabel, { color: textMuted }]}>
              {isHi ? 'गणना का आधार' : 'Calculation Method'}
            </Text>
            <View style={[styles.modeToggleWrap, { backgroundColor: subtleBg, borderColor: borderCol }]}>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  calcMode === 'birth' && { backgroundColor: PRIMARY_MAROON },
                ]}
                onPress={() => {
                  setCalcMode('birth');
                  setFormError(null);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: calcMode === 'birth' ? '#FFFFFF' : textMuted },
                  ]}
                >
                  {isHi ? 'नाम व जन्म विवरण' : 'Name, DOB & Time'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modeBtn,
                  calcMode === 'rashi' && { backgroundColor: PRIMARY_MAROON },
                ]}
                onPress={() => {
                  setCalcMode('rashi');
                  setFormError(null);
                }}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.modeBtnText,
                    { color: calcMode === 'rashi' ? '#FFFFFF' : textMuted },
                  ]}
                >
                  {isHi ? 'राशि से' : 'By Rashi'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Name Input */}
            <Text style={[styles.fieldLabel, { color: textMuted }]}>
              {isHi ? 'यजमान / व्यक्ति का नाम' : 'Person Name'}
            </Text>
            <TextInput
              style={[
                styles.textInput,
                { backgroundColor: subtleBg, borderColor: borderCol, color: textPrimary },
              ]}
              value={personName}
              onChangeText={(txt) => {
                setPersonName(txt);
                if (formError) setFormError(null);
              }}
              placeholder={isHi ? 'जैसे: राजेश शर्मा' : 'e.g. Rajesh Sharma'}
              placeholderTextColor={textMuted}
            />

            {calcMode === 'birth' ? (
              <>
                <View style={styles.twoColRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>
                      {isHi ? 'जन्म तिथि' : 'Date of Birth'}
                    </Text>
                    <TouchableOpacity
                      style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                      onPress={() => setDateModalTarget('dob')}
                      activeOpacity={0.7}
                    >
                      <View style={styles.selectBoxLeft}>
                        <Icon name="calendar" size={13} color={accentColor} />
                        <Text
                          style={[
                            styles.selectBoxText,
                            { color: birthDate ? textPrimary : textMuted },
                          ]}
                          numberOfLines={1}
                        >
                          {birthDate
                            ? formatDateDisplay(birthDate)
                            : isHi ? 'तिथि चुनें' : 'Select DOB'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.fieldLabel, { color: textMuted }]}>
                      {isHi ? 'जन्म समय (24h)' : 'Birth Time (24h)'}
                    </Text>
                    <TouchableOpacity
                      style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                      onPress={() => setTimeModalOpen(true)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.selectBoxLeft}>
                        <Icon name="clock" size={13} color={accentColor} />
                        <Text style={[styles.selectBoxText, { color: textPrimary }]}>
                          {birthTime}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={[styles.fieldLabel, { color: textMuted }]}>
                  {isHi ? 'जन्म स्थान' : 'Birth Location'}
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    { backgroundColor: subtleBg, borderColor: borderCol, color: textPrimary },
                  ]}
                  value={birthLocation}
                  onChangeText={setBirthLocation}
                  placeholder={isHi ? 'जैसे: जयपुर, राजस्थान' : 'e.g. Jaipur, Rajasthan'}
                  placeholderTextColor={textMuted}
                />
              </>
            ) : (
              <>
                <Text style={[styles.fieldLabel, { color: textMuted }]}>
                  {isHi ? 'राशि चुनें' : 'Select Rashi'}
                </Text>
                <TouchableOpacity
                  style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                  onPress={() => setRashiModalOpen(true)}
                  activeOpacity={0.7}
                >
                  <View style={styles.selectBoxLeft}>
                    <MaterialCommunityIcons name="zodiac-aries" size={15} color={accentColor} />
                    <Text style={[styles.selectBoxText, { color: textPrimary }]}>
                      {selectedRashi.name[isHi ? 'hi' : 'en']} ({selectedRashi.lord[isHi ? 'hi' : 'en']})
                    </Text>
                  </View>
                  <Icon name="chevron-down" size={15} color={textMuted} />
                </TouchableOpacity>
              </>
            )}

            {/* Event Date & Location */}
            <View style={styles.twoColRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: textMuted }]}>
                  {isHi ? 'कार्य दिनांक' : 'Event Date'}
                </Text>
                <TouchableOpacity
                  style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                  onPress={() => setDateModalTarget('event')}
                  activeOpacity={0.7}
                >
                  <View style={styles.selectBoxLeft}>
                    <Icon name="calendar" size={13} color={accentColor} />
                    <Text style={[styles.selectBoxText, { color: textPrimary }]} numberOfLines={1}>
                      {formatDateDisplay(eventDate)}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.fieldLabel, { color: textMuted }]}>
                  {isHi ? 'कार्य स्थान' : 'Event City'}
                </Text>
                <TouchableOpacity
                  style={[styles.selectBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
                  onPress={() => setActivePicker('location')}
                  activeOpacity={0.7}
                >
                  <View style={styles.selectBoxLeft}>
                    <Icon name="map-pin" size={13} color={accentColor} />
                    <Text style={[styles.selectBoxText, { color: textPrimary }]} numberOfLines={1}>
                      {selectedLocation.name[isHi ? 'hi' : 'en'].split(',')[0]}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {formError && (
              <Text style={styles.formErrorText}>{formError}</Text>
            )}

            <View style={styles.calcBtnRow}>
              {calcSeed !== null && (
                <TouchableOpacity
                  style={[styles.resetFormBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
                  onPress={() => {
                    setPersonName('');
                    setBirthDate(null);
                    setBirthTime('08:30');
                    setBirthLocation('');
                    setCalcSeed(null);
                    setFormError(null);
                  }}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.resetFormBtnText, { color: textMuted }]}>
                    {isHi ? 'रीसेट' : 'Reset'}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.calculateBtn, { backgroundColor: PRIMARY_MAROON }]}
                onPress={handleCalculateMuhurat}
                activeOpacity={0.85}
              >
                <MaterialCommunityIcons name="calculator-variant-outline" size={15} color="#FFFFFF" />
                <Text style={styles.calculateBtnText}>
                  {isHi ? 'मुहूर्त गणना करें' : 'Calculate Muhurat'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Calculation Result Card */}
          {calculatedResult && (
            <View style={[styles.resultCard, { backgroundColor: cardBg, borderColor: roseBorder }]}>
              <View style={[styles.resultBanner, { backgroundColor: roseBg, borderBottomColor: roseBorder }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.resultBannerTitle, { color: accentColor }]}>
                    {calculatedResult.personLabel} • {calculatedResult.eventLabel}
                  </Text>
                  <Text style={[styles.resultBannerSub, { color: textMuted }]}>
                    {calculatedResult.eventDateLabel} • {calculatedResult.locationLabel}
                  </Text>
                </View>
                <View style={[styles.scorePill, { backgroundColor: PRIMARY_MAROON }]}>
                  <Text style={styles.scorePillText}>{calculatedResult.score}%</Text>
                </View>
              </View>

              <View style={styles.resultBody}>
                <View style={styles.resultStatusRow}>
                  <Icon name="check-circle" size={14} color={isDark ? '#34D399' : '#047857'} />
                  <Text style={[styles.resultStatusText, { color: isDark ? '#34D399' : '#047857' }]}>
                    {calculatedResult.statusText}
                  </Text>
                </View>

                <View style={[styles.metaGrid, { borderColor: dividerCol }]}>
                  <View style={styles.metaGridItem}>
                    <Text style={[styles.metaGridLabel, { color: textMuted }]}>
                      {isHi ? 'राशि / स्वामी' : 'Rashi / Lord'}
                    </Text>
                    <Text style={[styles.metaGridValue, { color: textPrimary }]}>
                      {calculatedResult.rashiName} ({calculatedResult.rashiLord})
                    </Text>
                  </View>
                  <View style={styles.metaGridItem}>
                    <Text style={[styles.metaGridLabel, { color: textMuted }]}>
                      {isHi ? 'नक्षत्र' : 'Nakshatra'}
                    </Text>
                    <Text style={[styles.metaGridValue, { color: textPrimary }]}>
                      {calculatedResult.nakshatra}
                    </Text>
                  </View>
                  <View style={styles.metaGridItem}>
                    <Text style={[styles.metaGridLabel, { color: textMuted }]}>
                      {isHi ? 'ताराबल' : 'Tarabala'}
                    </Text>
                    <Text style={[styles.metaGridValue, { color: textPrimary }]}>
                      {calculatedResult.tarabala}
                    </Text>
                  </View>
                  <View style={styles.metaGridItem}>
                    <Text style={[styles.metaGridLabel, { color: textMuted }]}>
                      {isHi ? 'चंद्रबल / दिशा' : 'Chandrabala / Dir'}
                    </Text>
                    <Text style={[styles.metaGridValue, { color: textPrimary }]}>
                      {calculatedResult.chandrabala} • {calculatedResult.direction}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.windowsTitle, { color: accentColor }]}>
                  {isHi ? 'शुभ समय (24 घंटे)' : 'Recommended Shubh Timings (24h)'}
                </Text>
                {calculatedResult.windows.map((w, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.windowRow,
                      { backgroundColor: subtleBg, borderColor: borderCol },
                    ]}
                  >
                    <Text style={[styles.windowLabel, { color: textPrimary }]}>{w.label}</Text>
                    <Text style={[styles.windowTime, { color: accentColor }]}>{w.time}</Text>
                  </View>
                ))}

                <View style={[styles.avoidBox, { backgroundColor: isDark ? '#2B1B1B' : '#FEF2F2', borderColor: roseBorder }]}>
                  <Icon name="alert-circle" size={13} color={isDark ? '#FCA5A5' : '#B91C1C'} />
                  <Text style={[styles.avoidText, { color: isDark ? '#FCA5A5' : '#B91C1C' }]}>
                    {isHi
                      ? `राहु काल से बचें: ${calculatedResult.avoidTime}`
                      : `Avoid Rahu Kaal: ${calculatedResult.avoidTime}`}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      );
    }

    if (activeTab === 'choghadiya' || activeTab === 'hora' || activeTab === 'lagna') {
      const dayItems =
        activeTab === 'choghadiya'
          ? muhuratData.choghadiya.day
          : (muhuratData[activeTab] as any[]).filter((item) => item.start < 18.3);
      const nightItems =
        activeTab === 'choghadiya'
          ? muhuratData.choghadiya.night
          : (muhuratData[activeTab] as any[]).filter((item) => item.start >= 18.3);

      const dayTitle =
        activeTab === 'choghadiya'
          ? isHi ? 'दिन का चौघड़िया' : 'Day Choghadiya'
          : activeTab === 'hora'
          ? isHi ? 'दिन का होरा' : 'Day Hora'
          : isHi ? 'दिन का लग्न' : 'Day Lagna';

      const nightTitle =
        activeTab === 'choghadiya'
          ? isHi ? 'रात का चौघड़िया' : 'Night Choghadiya'
          : activeTab === 'hora'
          ? isHi ? 'रात का होरा' : 'Night Hora'
          : isHi ? 'रात का लग्न' : 'Night Lagna';

      return (
        <View style={styles.listContainer}>
          <View style={styles.sectionHeaderRow}>
            <MaterialCommunityIcons name="white-balance-sunny" size={14} color={accentColor} style={{ marginRight: 5 }} />
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>
              {dayTitle}
            </Text>
          </View>
          <View style={[styles.cardBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
            {dayItems.map((item: any, idx: number) => renderListItem(item, idx, dayItems.length))}
          </View>

          <View style={[styles.sectionHeaderRow, { marginTop: 14 }]}>
            <MaterialCommunityIcons name="weather-night" size={14} color={accentColor} style={{ marginRight: 5 }} />
            <Text style={[styles.sectionTitle, { color: textPrimary }]}>
              {nightTitle}
            </Text>
          </View>
          <View style={[styles.cardBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
            {nightItems.map((item: any, idx: number) => renderListItem(item, idx, nightItems.length))}
          </View>
        </View>
      );
    }

    const data = (muhuratData as any)[activeTab] || [];
    const sectionTitle = isHi ? 'शुभ एवं अशुभ मुहूर्त' : 'Auspicious & Inauspicious Muhurats';

    return (
      <View style={styles.listContainer}>
        <View style={styles.sectionHeaderRow}>
          <MaterialCommunityIcons name="star-four-points-outline" size={14} color={accentColor} style={{ marginRight: 5 }} />
          <Text style={[styles.sectionTitle, { color: textPrimary }]}>
            {sectionTitle}
          </Text>
        </View>
        <View style={[styles.cardBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          {data.map((item: any, index: number) => renderListItem(item, index, data.length))}
        </View>
      </View>
    );
  };

  const getPickerData = () => {
    switch (activePicker) {
      case 'work':
        return {
          title: isHi ? 'कार्य का प्रकार चुनें' : 'Select Type of Work',
          icon: 'briefcase',
          data: WORK_TYPES,
          selectedId: selectedWork.id,
          onSelect: (item: OptionItem) => setSelectedWork(item),
        };
      case 'location':
        return {
          title: isHi ? 'स्थान चुनें' : 'Select Location',
          icon: 'map-pin',
          data: LOCATIONS,
          selectedId: selectedLocation.id,
          onSelect: (item: OptionItem) => setSelectedLocation(item),
        };
      case 'date_range':
        return {
          title: isHi ? 'तिथि अवधि चुनें' : 'Select Date Range',
          icon: 'calendar',
          data: DATE_RANGES,
          selectedId: selectedDateRange.id,
          onSelect: (item: OptionItem) => setSelectedDateRange(item),
        };
      default:
        return null;
    }
  };

  const currentPicker = getPickerData();

  return (
    <View style={[styles.container, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* 1. Flat Maroon/White Header */}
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
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Icon name="chevron-left" size={24} color={accentColor} />
          </TouchableOpacity>
          <View>
            <Text style={[styles.headerTitle, { color: accentColor }]}>
              {isHi ? 'मुहूर्त' : 'Muhurt'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: textMuted }]}>
              {isHi ? 'दैनिक शुभ-अशुभ मुहूर्त एवं अहोरात्र चक्र' : 'Daily Muhurat & Ahoratra Cycle'}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. ONE-LINE FILTER BAR (ABOVE THE DATE: Work Type + Location + Date Range (Icon Only) + Search Button) */}
      <View style={[styles.oneLineFilterBar, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        {/* Field 1: Type of Work Dropdown */}
        <TouchableOpacity
          style={[styles.workDropdownBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
          onPress={() => setActivePicker('work')}
          activeOpacity={0.7}
        >
          <View style={styles.dropdownLeftContent}>
            <Icon name="check-circle" size={11} color={accentColor} style={{ marginRight: 4 }} />
            <Text style={[styles.dropdownText, { color: textPrimary }]} numberOfLines={1}>
              {selectedWork.name[isHi ? 'hi' : 'en']}
            </Text>
          </View>
          <Icon name="chevron-down" size={11} color={textMuted} />
        </TouchableOpacity>

        {/* Field 2: Location Dropdown */}
        <TouchableOpacity
          style={[styles.locationDropdownBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
          onPress={() => setActivePicker('location')}
          activeOpacity={0.7}
        >
          <View style={styles.dropdownLeftContent}>
            <Icon name="map-pin" size={11} color={accentColor} style={{ marginRight: 4 }} />
            <Text style={[styles.dropdownText, { color: textPrimary }]} numberOfLines={1}>
              {selectedLocation.name[isHi ? 'hi' : 'en'].split(',')[0]}
            </Text>
          </View>
          <Icon name="chevron-down" size={11} color={textMuted} />
        </TouchableOpacity>

        {/* Field 3: Date Range (JUST AN ICON ONLY!) */}
        <TouchableOpacity
          style={[
            styles.dateRangeIconBtn,
            {
              backgroundColor: selectedDateRange.id !== 'curr_month' ? roseBg : subtleBg,
              borderColor: selectedDateRange.id !== 'curr_month' ? roseBorder : borderCol,
            },
          ]}
          onPress={() => setActivePicker('date_range')}
          activeOpacity={0.7}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Icon
            name="calendar"
            size={13.5}
            color={selectedDateRange.id !== 'curr_month' ? accentColor : textPrimary}
          />
        </TouchableOpacity>

        {/* Action: Search Button */}
        <TouchableOpacity
          style={[styles.searchIconBtn, { backgroundColor: PRIMARY_MAROON }]}
          onPress={() => setShowSearchResults(true)}
          activeOpacity={0.85}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Icon name="search" size={13.5} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* 3. Date Navigator Strip (NOW BELOW THE ONE-LINE FILTER BAR) */}
      <View style={[styles.dateNavStrip, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <TouchableOpacity
          onPress={goToPreviousDay}
          style={[styles.navArrowBtn, { backgroundColor: subtleBg }]}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Icon name="chevron-left" size={15} color={textPrimary} />
        </TouchableOpacity>

        <View style={styles.dateDisplayCol}>
          <Text style={[styles.dateText, { color: textPrimary }]}>
            {currentDate.toLocaleDateString(isHi ? 'hi-IN' : 'en-US', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </Text>
        </View>

        {!isToday && (
          <TouchableOpacity
            onPress={goToToday}
            style={[styles.todayBtn, { borderColor: roseBorder, backgroundColor: roseBg }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.todayBtnText, { color: accentColor }]}>
              {isHi ? 'आज' : 'Today'}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          onPress={goToNextDay}
          style={[styles.navArrowBtn, { backgroundColor: subtleBg }]}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Icon name="chevron-right" size={15} color={textPrimary} />
        </TouchableOpacity>
      </View>

      {/* 4. Flat Underline Tab Bar */}
      <View style={[styles.tabBar, { backgroundColor: headerBg, borderBottomColor: borderCol }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabContainer}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tabBtn,
                  isActive && {
                    borderBottomColor: accentColor,
                    borderBottomWidth: 2,
                  },
                ]}
                onPress={() => setActiveTab(tab.id as TabType)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color: isActive ? accentColor : textMuted,
                      fontWeight: isActive ? '700' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 5. Scrollable Screen Content */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Suitable Muhurat Search Results (Appears cleanly below tab bar when user searches) */}
        {showSearchResults && (
          <View style={styles.searchResultsContainer}>
            <View style={styles.resultsHeaderRow}>
              <View style={styles.resultsHeaderLeft}>
                <MaterialCommunityIcons name="star-check-outline" size={13} color={accentColor} />
                <Text style={[styles.searchResultsTitle, { color: textPrimary }]}>
                  {selectedWork.name[isHi ? 'hi' : 'en']} • {selectedLocation.name[isHi ? 'hi' : 'en'].split(',')[0]}
                </Text>
                <View style={[styles.resultCountBadge, { backgroundColor: roseBg }]}>
                  <Text style={[styles.resultCountText, { color: accentColor }]}>
                    {searchResults.length}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setShowSearchResults(false)}
                style={[styles.clearBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Icon name="x" size={11} color={textMuted} />
                <Text style={[styles.clearBtnText, { color: textMuted }]}>
                  {isHi ? 'छिपाएं' : 'Hide'}
                </Text>
              </TouchableOpacity>
            </View>

            {searchResults.map((item, index) => (
              <View
                key={index}
                style={[styles.searchResultCard, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                <View style={[styles.searchResultLeftStrip, { backgroundColor: item.badgeColor }]} />
                <View style={styles.searchResultContent}>
                  <View style={styles.resultTopRow}>
                    <Text style={[styles.searchResultDate, { color: textPrimary }]}>
                      {item.date}
                    </Text>
                    <View style={[styles.badgeContainer, { backgroundColor: item.badgeBg }]}>
                      <Text style={[styles.badgeText, { color: item.badgeColor }]}>
                        {item.badge}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.resultBottomRow}>
                    <Icon name="clock" size={11} color={textMuted} style={{ marginRight: 4 }} />
                    <Text style={[styles.searchResultTime, { color: textMuted }]}>
                      {item.time}
                    </Text>
                    <Text style={[styles.searchResultDot, { color: textMuted }]}>•</Text>
                    <Text style={[styles.searchResultType, { color: textMuted }]} numberOfLines={1}>
                      {item.type}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Tab Content (Dial Wheel or List Views) */}
        {renderTabContent()}

        <View style={{ height: 28 }} />
      </ScrollView>

      {/* Interactive Selection Modal (Flat Maroon/White, zero shadows) */}
      <Modal
        visible={activePicker !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActivePicker(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setActivePicker(null)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalContent,
              {
                backgroundColor: cardBg,
                borderColor: borderCol,
              },
            ]}
            onPress={() => {}}
          >
            {currentPicker && (
              <>
                <View style={[styles.modalHeader, { borderBottomColor: dividerCol }]}>
                  <View style={styles.modalHeaderLeft}>
                    <View style={[styles.modalIconBox, { backgroundColor: roseBg }]}>
                      <Icon name={currentPicker.icon as any} size={14} color={accentColor} />
                    </View>
                    <Text style={[styles.modalTitle, { color: accentColor }]}>
                      {currentPicker.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setActivePicker(null)}
                    style={[styles.modalCloseBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Icon name="x" size={13} color={textMuted} />
                  </TouchableOpacity>
                </View>

                <FlatList
                  data={currentPicker.data}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item, index }) => {
                    const isSelected = item.id === currentPicker.selectedId;
                    const isLast = index === currentPicker.data.length - 1;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.optionItem,
                          !isLast && {
                            borderBottomWidth: 1,
                            borderBottomColor: dividerCol,
                          },
                          isSelected && {
                            backgroundColor: roseBg,
                          },
                        ]}
                        onPress={() => {
                          currentPicker.onSelect(item);
                          setActivePicker(null);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.optionItemText,
                            {
                              color: isSelected ? accentColor : textPrimary,
                              fontWeight: isSelected ? '700' : '500',
                            },
                          ]}
                        >
                          {item.name[isHi ? 'hi' : 'en']}
                        </Text>
                        {isSelected && (
                          <Icon name="check" size={14} color={accentColor} />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
        {/* Rashi Selection Modal */}
        <Modal
          visible={rashiModalOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setRashiModalOpen(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setRashiModalOpen(false)}
          >
            <TouchableOpacity
              activeOpacity={1}
              style={[styles.modalContent, { backgroundColor: cardBg, borderColor: borderCol }]}
              onPress={() => {}}
            >
              <View style={[styles.modalHeader, { borderBottomColor: dividerCol }]}>
                <View style={styles.modalHeaderLeft}>
                  <View style={[styles.modalIconBox, { backgroundColor: roseBg }]}>
                    <MaterialCommunityIcons name="zodiac-aries" size={14} color={accentColor} />
                  </View>
                  <Text style={[styles.modalTitle, { color: accentColor }]}>
                    {isHi ? 'राशि चुनें' : 'Select Rashi'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setRashiModalOpen(false)}
                  style={[styles.modalCloseBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
                >
                  <Icon name="x" size={13} color={textMuted} />
                </TouchableOpacity>
              </View>
              <FlatList
                data={RASHI_LIST}
                keyExtractor={(item) => item.id}
                renderItem={({ item, index }) => {
                  const isSelected = item.id === selectedRashi.id;
                  const isLast = index === RASHI_LIST.length - 1;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.optionItem,
                        !isLast && { borderBottomWidth: 1, borderBottomColor: dividerCol },
                        isSelected && { backgroundColor: roseBg },
                      ]}
                      onPress={() => {
                        setSelectedRashi(item);
                        setRashiModalOpen(false);
                      }}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.optionItemText,
                          {
                            color: isSelected ? accentColor : textPrimary,
                            fontWeight: isSelected ? '700' : '500',
                          },
                        ]}
                      >
                        {item.name[isHi ? 'hi' : 'en']} ({item.lord[isHi ? 'hi' : 'en']})
                      </Text>
                      {isSelected && <Icon name="check" size={14} color={accentColor} />}
                    </TouchableOpacity>
                  );
                }}
              />
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>

        {/* Calendar Date Picker Modal (for DOB and Event Date) */}
        <CalendarDateModal
          visible={dateModalTarget !== null}
          date={dateModalTarget === 'dob' ? birthDate || new Date(1995, 0, 1) : eventDate}
          title={
            dateModalTarget === 'dob'
              ? isHi ? 'जन्म तिथि चुनें' : 'Select Date of Birth'
              : isHi ? 'कार्य दिनांक चुनें' : 'Select Event Date'
          }
          onConfirm={(picked) => {
            if (dateModalTarget === 'dob') {
              setBirthDate(picked);
              if (formError) setFormError(null);
            } else if (dateModalTarget === 'event') {
              setEventDate(picked);
            }
            setDateModalTarget(null);
          }}
          onCancel={() => setDateModalTarget(null)}
        />

        {/* 24-Hour Time Picker Modal */}
        <DatePicker
          modal
          open={timeModalOpen}
          theme={isDark ? 'dark' : 'light'}
          date={new Date()}
          mode="time"
          locale="en_GB"
          is24hourSource="locale"
          onConfirm={(picked) => {
            const hh = String(picked.getHours()).padStart(2, '0');
            const mm = String(picked.getMinutes()).padStart(2, '0');
            setBirthTime(`${hh}:${mm}`);
            setTimeModalOpen(false);
          }}
          onCancel={() => setTimeModalOpen(false)}
        />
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
    marginRight: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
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
  // One-line filter bar above the date
  oneLineFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
    gap: 6,
  },
  workDropdownBtn: {
    flex: 1.25,
    height: 32,
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  locationDropdownBtn: {
    flex: 1.1,
    height: 32,
    borderRadius: 7,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  dropdownLeftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 4,
  },
  dropdownText: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  dateRangeIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateNavStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  navArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dateDisplayCol: {
    flex: 1,
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  todayBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    marginLeft: 6,
  },
  todayBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  tabBar: {
    borderBottomWidth: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 16,
  },
  tabBtn: {
    paddingVertical: 9,
    paddingHorizontal: 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 12,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  searchResultsContainer: {
    marginBottom: 10,
  },
  resultsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  resultsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
  },
  searchResultsTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  resultCountBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  resultCountText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
    borderWidth: 1,
    gap: 3,
  },
  clearBtnText: {
    fontSize: 10,
    fontWeight: '600',
  },
  searchResultCard: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 6,
    overflow: 'hidden',
  },
  searchResultLeftStrip: {
    width: 3.5,
  },
  searchResultContent: {
    flex: 1,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  searchResultDate: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgeContainer: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  resultBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchResultTime: {
    fontSize: 11,
    fontWeight: '500',
  },
  searchResultDot: {
    marginHorizontal: 5,
    fontSize: 10,
  },
  searchResultType: {
    fontSize: 11,
    flex: 1,
  },
  calcCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 13,
    marginBottom: 12,
  },
  calcHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  calcIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calcTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  calcSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 8,
    marginBottom: 4,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  selectBoxLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  selectBoxText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modeToggleWrap: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 9,
    padding: 3,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 7,
    alignItems: 'center',
  },
  modeBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12.5,
    fontWeight: '500',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 8,
  },
  formErrorText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#DC2626',
    marginTop: 8,
  },
  calcBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  resetFormBtn: {
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  resetFormBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  calculateBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9,
    paddingVertical: 10,
  },
  calculateBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  resultCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 8,
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  resultBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  resultBannerSub: {
    fontSize: 10.5,
    marginTop: 1,
  },
  scorePill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  scorePillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  resultBody: {
    padding: 12,
  },
  resultStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  resultStatusText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderTopWidth: 1,
    paddingTop: 8,
    marginBottom: 8,
  },
  metaGridItem: {
    width: '50%',
    paddingVertical: 4,
    paddingRight: 6,
  },
  metaGridLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  metaGridValue: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 1,
  },
  windowsTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 4,
    marginBottom: 6,
  },
  windowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 5,
  },
  windowLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  windowTime: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  avoidBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 4,
  },
  avoidText: {
    fontSize: 11,
    fontWeight: '600',
  },
  listContainer: {
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  cardBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
  },
  listLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  itemName: {
    fontSize: 12,
  },
  miniStatusBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  miniStatusText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  itemTime: {
    fontSize: 11.5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    maxHeight: '65%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  modalIconBox: {
    width: 26,
    height: 26,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  modalCloseBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10.5,
  },
  optionItemText: {
    fontSize: 12,
  },
});

export default MuhurtScreen;
