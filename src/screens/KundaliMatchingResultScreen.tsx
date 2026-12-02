import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Share,
  Alert,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Feather as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../theme/ThemeContext';
import VedicChart from '../components/VedicChart';
import Svg, { Path } from 'react-native-svg';

const { width } = Dimensions.get('window');

const PRIMARY_MAROON = '#8B1D1D';
const BORDER_COLOR = '#E5E7EB';
const MUTED_TEXT = '#6B7280';
const DARK_TEXT = '#111827';
const ACCENT_GREEN = '#16A34A';
const ACCENT_AMBER = '#D97706';
const HEADER_BG = '#FAF5EE';

interface AshtaKootaRow {
  id: number;
  nameHi: string;
  nameEn: string;
  max: number;
  obtained: number;
  statusHi: 'पूर्ण' | 'आंशिक' | 'शून्य';
  statusEn: 'Full' | 'Partial' | 'Zero';
  statusColor: string;
}

const KOOTA_DATA: AshtaKootaRow[] = [
  { id: 1, nameHi: 'वर्ण', nameEn: 'Varna', max: 1, obtained: 1, statusHi: 'पूर्ण', statusEn: 'Full', statusColor: ACCENT_GREEN },
  { id: 2, nameHi: 'वश्य', nameEn: 'Vashya', max: 2, obtained: 1, statusHi: 'आंशिक', statusEn: 'Partial', statusColor: ACCENT_AMBER },
  { id: 3, nameHi: 'तारा', nameEn: 'Tara', max: 3, obtained: 3, statusHi: 'पूर्ण', statusEn: 'Full', statusColor: ACCENT_GREEN },
  { id: 4, nameHi: 'योनि', nameEn: 'Yoni', max: 4, obtained: 3, statusHi: 'आंशिक', statusEn: 'Partial', statusColor: ACCENT_AMBER },
  { id: 5, nameHi: 'ग्रह मैत्री', nameEn: 'Graha Maitri', max: 5, obtained: 4, statusHi: 'आंशिक', statusEn: 'Partial', statusColor: ACCENT_AMBER },
  { id: 6, nameHi: 'गण', nameEn: 'Gana', max: 6, obtained: 1, statusHi: 'आंशिक', statusEn: 'Partial', statusColor: ACCENT_AMBER },
  { id: 7, nameHi: 'भकूट', nameEn: 'Bhakoot', max: 7, obtained: 7, statusHi: 'पूर्ण', statusEn: 'Full', statusColor: ACCENT_GREEN },
  { id: 8, nameHi: 'नाड़ी', nameEn: 'Nadi', max: 8, obtained: 8, statusHi: 'पूर्ण', statusEn: 'Full', statusColor: ACCENT_GREEN },
];

const VADHU_PLANETS = [
  { name: 'Su', house: 6 },
  { name: 'Mo', house: 11 },
  { name: 'Ma', house: 9 },
  { name: 'Me', house: 7 },
  { name: 'Ju', house: 5 },
  { name: 'Ve', house: 8 },
  { name: 'Sa', house: 6 },
  { name: 'Ra', house: 10 },
  { name: 'Ke', house: 4 },
];

const VAR_PLANETS = [
  { name: 'Su', house: 2 },
  { name: 'Mo', house: 2 },
  { name: 'Ma', house: 2 },
  { name: 'Me', house: 1 },
  { name: 'Ju', house: 1 },
  { name: 'Ve', house: 3 },
  { name: 'Sa', house: 4 },
  { name: 'Ra', house: 10 },
  { name: 'Ke', house: 4 },
];

type KundaliMatchingResultRouteProp = RouteProp<RootStackParamList, 'KundaliMatchingResult'>;

const KundaliMatchingResultScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<KundaliMatchingResultRouteProp>();
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  // Active Tab: 'guna' | 'chart' | 'analysis'
  const [activeTab, setActiveTab] = useState<'guna' | 'chart' | 'analysis'>('guna');

  // Accordion open states
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  // Chart sub-toggle (Person & Chart Type)
  const [chartPerson, setChartPerson] = useState<'bride' | 'groom'>('groom');
  const [chartType, setChartType] = useState<'lagna' | 'navamsha'>('lagna');

  const [isExporting, setIsExporting] = useState(false);

  // Extracted or fallback details
  const brideDetails = {
    name: route.params?.brideDetails?.name || (isHi ? 'अनन्या शर्मा' : 'Ananya Sharma'),
    dob: route.params?.brideDetails?.dob || (isHi ? '12 मई 1998' : '12 May 1998'),
    tob: route.params?.brideDetails?.tob || '08:30 AM',
    place: route.params?.brideDetails?.place || (isHi ? 'वाराणसी, उत्तर प्रदेश, भारत' : 'Varanasi, Uttar Pradesh, India'),
  };

  const groomDetails = {
    name: route.params?.groomDetails?.name || (isHi ? 'आदित्य मिश्रा' : 'Aditya Mishra'),
    dob: route.params?.groomDetails?.dob || (isHi ? '18 जनवरी 1996' : '18 Jan 1996'),
    tob: route.params?.groomDetails?.tob || '06:45 AM',
    place: route.params?.groomDetails?.place || (isHi ? 'प्रयागराज, उत्तर प्रदेश, भारत' : 'Prayagraj, Uttar Pradesh, India'),
  };

  const toggleAccordion = (key: string) => {
    setExpandedSection((prev) => (prev === key ? null : key));
  };

  // Share summary as text via WhatsApp / native share
  const handleShare = async () => {
    try {
      const message = isHi
        ? `🕉️ *विप्र साथी - कुंडली मिलान परिणाम* 🕉️\n\n` +
          `👰 *वधू:* ${brideDetails.name}\n` +
          `📅 जन्म: ${brideDetails.dob} • ${brideDetails.tob}\n` +
          `📍 स्थान: ${brideDetails.place}\n\n` +
          `🤵 *वर:* ${groomDetails.name}\n` +
          `📅 जन्म: ${groomDetails.dob} • ${groomDetails.tob}\n` +
          `📍 स्थान: ${groomDetails.place}\n\n` +
          `--------------------------------\n` +
          `📊 *कुल गुण:* 28 / 36 (उत्तम मिलान)\n` +
          `💫 *मांगलिक विचार:* परिहार उपरांत अनुकूल\n` +
          `🌿 *नाड़ी मिलान:* 8 / 8 (पूर्ण - उत्तम संतति व स्वास्थ्य)\n` +
          `💖 *भकूट मिलान:* 7 / 7 (पूर्ण - दांपत्य सुख व सामंजस्य)\n` +
          `--------------------------------\n` +
          `✅ *निष्कर्ष:* विवाह हेतु संबंध अत्यंत शुभ एवं प्रशस्त है।\n\n` +
          `_विप्र साथी ऐप द्वारा प्रमाणित_`
        : `🕉️ *VipraSathi - Kundali Matching Result* 🕉️\n\n` +
          `👰 *Bride:* ${brideDetails.name}\n` +
          `📅 DOB: ${brideDetails.dob} • ${brideDetails.tob}\n` +
          `📍 Place: ${brideDetails.place}\n\n` +
          `🤵 *Groom:* ${groomDetails.name}\n` +
          `📅 DOB: ${groomDetails.dob} • ${groomDetails.tob}\n` +
          `📍 Place: ${groomDetails.place}\n\n` +
          `--------------------------------\n` +
          `📊 *Total Score:* 28 / 36 (Excellent Match)\n` +
          `💫 *Manglik Analysis:* Compatible after Parihar\n` +
          `🌿 *Nadi Match:* 8 / 8 (Full - Good progeny & health)\n` +
          `💖 *Bhakoot Match:* 7 / 7 (Full - Marital harmony)\n` +
          `--------------------------------\n` +
          `✅ *Conclusion:* This match is highly auspicious for marriage.\n\n` +
          `_Verified by VipraSathi App_`;

      await Share.share({ message });
    } catch (error) {
      console.log('Share error:', error);
    }
  };

  // Export PDF Report with Branding
  const handleExportPdf = async () => {
    try {
      setIsExporting(true);

      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <title>कुंडली मिलान परिणाम</title>
          <style>
            body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #111827; padding: 24px; margin: 0; background: #fff; }
            .header { text-align: center; border-bottom: 2px solid #8B1D1D; padding-bottom: 12px; margin-bottom: 16px; }
            .header h1 { color: #8B1D1D; font-size: 22px; margin: 0 0 4px 0; }
            .header p { color: #6B7280; font-size: 12px; margin: 0; }
            .couple-card { display: flex; justify-content: space-between; border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px; margin-bottom: 16px; background: #FAF5EE; }
            .couple-col { width: 48%; }
            .couple-col h3 { color: #8B1D1D; font-size: 14px; margin: 0 0 4px 0; }
            .couple-col p { font-size: 11px; margin: 2px 0; color: #374151; }
            .score-box { background: #8B1D1D; color: #fff; border-radius: 8px; padding: 14px; text-align: center; margin-bottom: 16px; }
            .score-box h2 { font-size: 28px; margin: 0; }
            .score-box p { font-size: 13px; margin: 4px 0 0 0; opacity: 0.9; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
            th { background: #FAF5EE; color: #4B5563; padding: 8px; text-align: center; border: 1px solid #E5E7EB; }
            th.left { text-align: left; }
            td { padding: 8px; text-align: center; border: 1px solid #E5E7EB; }
            td.left { text-align: left; font-weight: 600; }
            .total-row { background: #FAF5EE; font-weight: bold; }
            .section-title { color: #8B1D1D; font-size: 14px; border-bottom: 1px solid #E5E7EB; padding-bottom: 4px; margin: 16px 0 8px 0; }
            .obs-item { font-size: 11px; color: #374151; margin-bottom: 6px; line-height: 1.4; }
            .footer { text-align: center; margin-top: 24px; padding-top: 12px; border-top: 1px dashed #D1D5DB; font-size: 10px; color: #6B7280; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🕉️ विप्र साथी • कुंडली मिलान विवरण 🕉️</h1>
            <p>पारंपरिक अष्टकूट गुण मिलान एवं ज्योतिषीय विश्लेषण रिपोर्ट</p>
          </div>

          <div class="couple-card">
            <div class="couple-col">
              <h3>वधू: ${brideDetails.name}</h3>
              <p><strong>जन्म:</strong> ${brideDetails.dob} • ${brideDetails.tob}</p>
              <p><strong>स्थान:</strong> ${brideDetails.place}</p>
            </div>
            <div class="couple-col" style="text-align: right;">
              <h3>वर: ${groomDetails.name}</h3>
              <p><strong>जन्म:</strong> ${groomDetails.dob} • ${groomDetails.tob}</p>
              <p><strong>स्थान:</strong> ${groomDetails.place}</p>
            </div>
          </div>

          <div class="score-box">
            <h2>28 / 36</h2>
            <p>कुल अष्टकूट गुण • उत्तम मिलान (77.8%)</p>
          </div>

          <h3 class="section-title">अष्टकूट विवरण (AshtaKoota Details)</h3>
          <table>
            <thead>
              <tr>
                <th style="width: 30px;">#</th>
                <th class="left">कूट का नाम</th>
                <th style="width: 70px;">अधिकतम</th>
                <th style="width: 70px;">प्राप्त</th>
                <th style="width: 80px;">स्थिति</th>
              </tr>
            </thead>
            <tbody>
              ${KOOTA_DATA.map(
        (row) => `
                <tr>
                  <td>${row.id}</td>
                  <td class="left">${isHi ? row.nameHi : row.nameEn}</td>
                  <td>${row.max}</td>
                  <td>${row.obtained}</td>
                  <td style="color: ${row.statusColor}; font-weight: bold;">${isHi ? row.statusHi : row.statusEn}</td>
                </tr>`
      ).join('')}
              <tr class="total-row">
                <td colspan="2" class="left" style="padding-left: 14px;">कुल गुण</td>
                <td>36</td>
                <td style="color: #8B1D1D; font-weight: bold;">28</td>
                <td>—</td>
              </tr>
            </tbody>
          </table>

          <h3 class="section-title">महत्वपूर्ण ज्योतिषीय निष्कर्ष (Astrological Observations)</h3>
          <div class="obs-item">• <strong>नाड़ी मिलान:</strong> 8/8 पूर्ण अंक प्राप्त होने से वंश वृद्धि, संतान सुख एवं स्वास्थ्य उत्तम रहेगा।</div>
          <div class="obs-item">• <strong>भकूट मिलान:</strong> 7/7 पूर्ण अंक प्राप्त होने से दांपत्य जीवन में परस्पर सौहार्द, प्रेम और समृद्धि रहेगी।</div>
          <div class="obs-item">• <strong>मांगलिक दोष विचार:</strong> वर निर्दोष है तथा वधू की कुंडली में आंशिक मंगल दोष का परिहार ग्रहों की शुभ दृष्टि से हो रहा है।</div>
          <div class="obs-item">• <strong>अंतिम अनुशंसा:</strong> कुल 28 गुण प्राप्त होने के कारण यह संबंध विवाह हेतु अत्यंत शुभ एवं मंगलकारी है।</div>

          <div class="footer">
            <p>यह रिपोर्ट विप्र साथी (VipraSathi) ज्योतिषीय प्रणाली द्वारा आपकी प्रामाणिक ब्रांडिंग के साथ उत्पन्न की गई है।</p>
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html, base64: false });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
      console.error('Failed to generate or share PDF', error);
      Alert.alert('PDF Export', 'पीडीएफ रिपोर्ट तैयार करने में असमर्थ। कृपया पुनः प्रयास करें।');
    } finally {
      setIsExporting(false);
    }
  };

  const currentPlanets = chartPerson === 'bride' ? VADHU_PLANETS : VAR_PLANETS;
  const chartSize = Math.min(width - 56, 300);

  return (
    <View style={[styles.container, { backgroundColor: isDark ? '#121212' : '#FFFFFF' }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={isDark ? '#121212' : '#FFFFFF'} />

      {/* Top Header Bar */}
      <View style={[styles.headerContainer, { paddingTop: Math.max(insets.top, 8) }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Icon name="chevron-left" size={24} color={PRIMARY_MAROON} />
          </TouchableOpacity>
          <View style={styles.headerTextGroup}>
            <Text style={styles.headerTitle}>
              {isHi ? 'मिलान परिणाम' : 'Matching Result'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {isHi ? 'डेमो परिणाम • वास्तविक ज्योतिष गणना नहीं' : 'Demo Result • Illustrative calculation'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.changeDetailsBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Icon name="edit-2" size={13} color={PRIMARY_MAROON} style={styles.editIcon} />
          <Text style={styles.changeDetailsText}>
            {isHi ? 'विवरण बदलें' : 'Edit Details'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Main Scroll Content */}
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Stepper Indicator */}
        <View style={styles.stepperContainer}>
          <View style={styles.stepItem}>
            <View style={styles.stepCircleInactive}>
              <Text style={styles.stepNumberInactive}>1</Text>
            </View>
            <Text style={styles.stepLabelInactive}>
              {isHi ? 'जन्म विवरण' : 'Birth Details'}
            </Text>
          </View>

          <View style={styles.stepDividerLine} />

          <View style={styles.stepItem}>
            <View style={styles.stepCircleActive}>
              <Text style={styles.stepNumberActive}>2</Text>
            </View>
            <Text style={styles.stepLabelActive}>
              {isHi ? 'मिलान परिणाम' : 'Match Result'}
            </Text>
          </View>
        </View>

        {/* Couple Profile Card (वधू / वर Details & Images) */}
        <View style={[styles.coupleCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
          {/* Vadhu Column */}
          <View style={styles.coupleCol}>
            <View style={styles.profileHeaderRow}>
              <Image source={require('../assets/images/bride_avatar.jpg')} style={styles.avatarImg} />
              <View style={styles.profileNameWrap}>
                <Text style={styles.profileLabel}>{isHi ? 'वधू' : 'Bride'}</Text>
                <Text style={[styles.profileName, { color: isDark ? '#F8E6CE' : DARK_TEXT }]} numberOfLines={1}>
                  {brideDetails.name}
                </Text>
              </View>
            </View>
            <Text style={styles.profileDateText} numberOfLines={1}>
              {brideDetails.dob}  •  {brideDetails.tob}
            </Text>
            <Text style={styles.profilePlaceText} numberOfLines={1}>
              {brideDetails.place}
            </Text>
          </View>

          {/* Divider */}
          <View style={styles.coupleColDivider} />

          {/* Var Column */}
          <View style={styles.coupleCol}>
            <View style={styles.profileHeaderRow}>
              <Image source={require('../assets/images/groom_avatar.jpg')} style={styles.avatarImg} />
              <View style={styles.profileNameWrap}>
                <Text style={styles.profileLabel}>{isHi ? 'वर' : 'Groom'}</Text>
                <Text style={[styles.profileName, { color: isDark ? '#F8E6CE' : DARK_TEXT }]} numberOfLines={1}>
                  {groomDetails.name}
                </Text>
              </View>
            </View>
            <Text style={styles.profileDateText} numberOfLines={1}>
              {groomDetails.dob}  •  {groomDetails.tob}
            </Text>
            <Text style={styles.profilePlaceText} numberOfLines={1}>
              {groomDetails.place}
            </Text>
          </View>
        </View>

        {/* 3 Underline Tabs (Panchang-style Tab Bar) */}
        <View style={[styles.tabBar, { borderBottomColor: isDark ? '#2D2D2D' : BORDER_COLOR }]}>
          <View style={styles.tabContainer}>
            {[
              { id: 'guna' as const, label: isHi ? 'गुण मिलान' : 'Guna Milan' },
              { id: 'chart' as const, label: isHi ? 'ग्रह एवं कुंडली' : 'Charts & Planets' },
              { id: 'analysis' as const, label: isHi ? 'विस्तृत विश्लेषण' : 'Detailed Analysis' },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <TouchableOpacity
                  key={tab.id}
                  style={[
                    styles.tabBtn,
                    isActive && { borderBottomColor: isDark ? '#FCA5A5' : PRIMARY_MAROON },
                  ]}
                  onPress={() => setActiveTab(tab.id)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.tabText,
                      isActive && styles.tabTextActive,
                      {
                        color: isActive
                          ? isDark
                            ? '#FCA5A5'
                            : PRIMARY_MAROON
                          : isDark
                            ? '#9CA3AF'
                            : MUTED_TEXT,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* TAB 1: गुण मिलान */}
        {activeTab === 'guna' && (
          <View>
            {/* Speed Chart / Speedometer Gauge (कुल गुण) */}
            <View style={[styles.speedChartCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              {/* Card Header */}
              <View style={styles.speedChartHeader}>
                <View>
                  <Text style={[styles.scoreTitle, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? 'कुल गुण (अष्टकूट योग)' : 'Total Guna (AshtaKoota)'}
                  </Text>
                  <Text style={styles.scoreSubtitle}>
                    {isHi ? '36 में से प्राप्त गुण स्कोर' : 'Guna score obtained out of 36'}
                  </Text>
                </View>
                <View style={styles.matchBadge}>
                  <Icon name="heart" size={12} color="#16A34A" style={{ marginRight: 4 }} />
                  <Text style={styles.matchBadgeText}>
                    {isHi ? 'उत्तम मिलान' : 'Excellent Match'}
                  </Text>
                </View>
              </View>

              {/* Speedometer Gauge SVG */}
              <View style={styles.gaugeContainer}>
                <Svg width={220} height={120} viewBox="0 0 220 120">
                  {/* Background Track */}
                  <Path
                    d="M 30 100 A 80 80 0 0 1 190 100"
                    fill="none"
                    stroke={isDark ? '#333333' : '#E5E7EB'}
                    strokeWidth="14"
                    strokeLinecap="round"
                  />

                  {/* Red Segment (0 - 18: अशुभ) */}
                  <Path
                    d="M 30 100 A 80 80 0 0 1 110 20"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />

                  {/* Amber/Orange Segment (18 - 27: मध्यम) */}
                  <Path
                    d="M 110 20 A 80 80 0 0 1 166.6 43.4"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="12"
                  />

                  {/* Green Segment (27 - 36: उत्तम) */}
                  <Path
                    d="M 166.6 43.4 A 80 80 0 0 1 190 100"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />

                  {/* Small Arrow Pointer (shape: ^) close to meter arc */}
                  <Path
                    d="M 152.5 58 L 163.6 55 L 160.5 66"
                    fill="none"
                    stroke={PRIMARY_MAROON}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>

                {/* Score Number in Gauge Center */}
                <View style={styles.gaugeScoreCenter}>
                  <View style={styles.gaugeScoreRow}>
                    <Text style={styles.gaugeScoreNumber}>28</Text>
                    <Text style={[styles.gaugeScoreMax, { color: isDark ? '#A1A1AA' : '#4B5563' }]}> / 36</Text>
                  </View>
                  <Text style={styles.gaugeScorePercent}>
                    {isHi ? '77.8% अनुकूल' : '77.8% Compatible'}
                  </Text>
                </View>
              </View>

              {/* Gauge Range Scale Indicators */}
              <View style={styles.gaugeScaleRow}>
                <Text style={styles.scaleText}>{isHi ? '0 (अशुभ)' : '0 (Low)'}</Text>
                <Text style={styles.scaleText}>{isHi ? '18 (स्वीकार्य)' : '18 (Acceptable)'}</Text>
                <Text style={styles.scaleText}>{isHi ? '36 (सर्वोत्तम)' : '36 (Best)'}</Text>
              </View>

              {/* Color Legend Row */}
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                  <Text style={styles.legendText}>{isHi ? '< 18 अशुभ' : '< 18 Weak'}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                  <Text style={styles.legendText}>{isHi ? '18-27 मध्यम' : '18-27 Moderate'}</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#10B981' }]} />
                  <Text style={styles.legendText}>{isHi ? '28-36 उत्तम' : '28-36 Excellent'}</Text>
                </View>
              </View>

              {/* Disclaimer */}
              <View style={styles.scoreDisclaimerWrap}>
                <Text style={styles.scoreDisclaimerText}>
                  {isHi
                    ? 'यह केवल पारंपरिक अष्टकूट मिलान पर आधारित गणना है। यह किसी भी प्रकार का वैवाहिक निर्णय या सफलता का दावा नहीं है।'
                    : 'Based on traditional AshtaKoota matching only. This is an indicative calculation and not a guarantee of marital outcomes.'}
                </Text>
              </View>
            </View>

            {/* AshtaKoota Table */}
            <Text style={[styles.sectionHeading, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
              {isHi ? 'अष्टकूट विवरण' : 'AshtaKoota Details'}
            </Text>
            <View style={[styles.tableCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              {/* Table Header */}
              <View style={[styles.tableHeaderRow, { backgroundColor: isDark ? '#2B1A1A' : HEADER_BG }]}>
                <Text style={[styles.tableHeadCell, { width: 28 }]}>#</Text>
                <Text style={[styles.tableHeadCell, { flex: 1, textAlign: 'left', paddingLeft: 8 }]}>
                  {isHi ? 'कूट' : 'Koota'}
                </Text>
                <Text style={[styles.tableHeadCell, { width: 52 }]}>
                  {isHi ? 'अधिकतम' : 'Max'}
                </Text>
                <Text style={[styles.tableHeadCell, { width: 52 }]}>
                  {isHi ? 'प्राप्त' : 'Score'}
                </Text>
                <Text style={[styles.tableHeadCell, { width: 58 }]}>
                  {isHi ? 'स्थिति' : 'Status'}
                </Text>
              </View>

              {/* Table Body Rows */}
              {KOOTA_DATA.map((row) => (
                <View key={row.id} style={styles.tableDataRow}>
                  <Text style={[styles.tableCell, { width: 28, color: MUTED_TEXT }]}>{row.id}</Text>
                  <Text style={[styles.tableCell, { flex: 1, textAlign: 'left', paddingLeft: 8, fontWeight: '600', color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? row.nameHi : row.nameEn}
                  </Text>
                  <Text style={[styles.tableCell, { width: 52, color: MUTED_TEXT }]}>{row.max}</Text>
                  <Text style={[styles.tableCell, { width: 52, fontWeight: '700', color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {row.obtained}
                  </Text>
                  <View style={[styles.statusPillWrap, { width: 58 }]}>
                    <Text style={[styles.statusText, { color: row.statusColor }]}>
                      {isHi ? row.statusHi : row.statusEn}
                    </Text>
                  </View>
                </View>
              ))}

              {/* Table Total Footer */}
              <View style={[styles.tableFooterRow, { backgroundColor: isDark ? '#2B1A1A' : HEADER_BG }]}>
                <Text style={[styles.tableHeadCell, { width: 28 }]} />
                <Text style={[styles.tableHeadCell, { flex: 1, textAlign: 'left', paddingLeft: 8, fontWeight: '700', color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                  {isHi ? 'कुल' : 'Total'}
                </Text>
                <Text style={[styles.tableHeadCell, { width: 52, fontWeight: '700', color: isDark ? '#F8E6CE' : DARK_TEXT }]}>36</Text>
                <Text style={[styles.tableHeadCell, { width: 52, fontWeight: '800', color: PRIMARY_MAROON }]}>28</Text>
                <Text style={[styles.tableHeadCell, { width: 58, color: MUTED_TEXT }]}>—</Text>
              </View>
            </View>

            {/* Other Matching Details Accordions */}
            <Text style={[styles.sectionHeading, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
              {isHi ? 'अन्य मिलान विवरण' : 'Other Matching Details'}
            </Text>

            {/* Accordion 1: मंगल दोष एवं परिहार */}
            <View style={[styles.accordionCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('manglik')}
                activeOpacity={0.7}
              >
                <View style={styles.accordionTitleCol}>
                  <Text style={[styles.accordionTitle, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? 'मंगल दोष एवं परिहार' : 'Manglik Dosha & Parihar'}
                  </Text>
                  <Text style={styles.accordionSubtitle}>
                    {isHi ? 'वर-वधू की स्थिति और परिहार का विवरण' : 'Bride & Groom status and cancellation details'}
                  </Text>
                </View>
                <Icon
                  name={expandedSection === 'manglik' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={MUTED_TEXT}
                />
              </TouchableOpacity>

              {expandedSection === 'manglik' && (
                <View style={styles.accordionBody}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailBullet}>•</Text>
                    <Text style={styles.detailLabel}>{isHi ? 'वर की स्थिति:' : 'Groom Status:'}</Text>
                    <Text style={[styles.detailValue, { color: ACCENT_GREEN }]}>
                      {isHi ? 'निर्दोष (मंगल दोष अनुपस्थित)' : 'Non-Manglik (No Dosha)'}
                    </Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailBullet}>•</Text>
                    <Text style={styles.detailLabel}>{isHi ? 'वधू की स्थिति:' : 'Bride Status:'}</Text>
                    <Text style={[styles.detailValue, { color: ACCENT_AMBER }]}>
                      {isHi ? 'आंशिक मंगल दोष (प्रथम भाव में स्थिति)' : 'Mild Manglik (1st House placement)'}
                    </Text>
                  </View>
                  <View style={styles.detailBox}>
                    <Text style={styles.detailBoxTitle}>
                      {isHi ? 'परिहार विश्लेषण व निष्कर्ष:' : 'Cancellation Analysis & Conclusion:'}
                    </Text>
                    <Text style={styles.detailBoxText}>
                      {isHi
                        ? 'वर की कुंडली में शनि एवं गुरु का अनुकूल प्रभाव होने तथा गुण मिलान 28 होने से मंगल दोष का शमन हो जाता है। विवाह पूर्व साधारण मंगल शांति अथवा कुंभ विवाह का विधान पूर्णतः शुभकारी रहेगा।'
                        : 'Due to favorable Saturn and Jupiter aspects in the groom’s chart and a high Guna score of 28, the Manglik effect is neutralized. Simple pre-marriage Mangal Shanti is auspicious.'}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Accordion 2: राशि, नक्षत्र एवं चरण */}
            <View style={[styles.accordionCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('rashi')}
                activeOpacity={0.7}
              >
                <View style={styles.accordionTitleCol}>
                  <Text style={[styles.accordionTitle, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? 'राशि, नक्षत्र एवं चरण' : 'Rashi, Nakshatra & Charan'}
                  </Text>
                  <Text style={styles.accordionSubtitle}>
                    {isHi ? 'दोनों की जन्म राशि, नक्षत्र और चरण' : 'Birth Moon sign, Nakshatra and Pada'}
                  </Text>
                </View>
                <Icon
                  name={expandedSection === 'rashi' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={MUTED_TEXT}
                />
              </TouchableOpacity>

              {expandedSection === 'rashi' && (
                <View style={styles.accordionBody}>
                  <View style={styles.compareGrid}>
                    <View style={styles.compareCol}>
                      <Text style={styles.compareHead}>{isHi ? 'वधू (Bride)' : 'Bride'}</Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'राशि:' : 'Rashi:'}</Text> {isHi ? 'कन्या (बुध)' : 'Virgo (Mercury)'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'नक्षत्र:' : 'Nakshatra:'}</Text> {isHi ? 'हस्त' : 'Hasta'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'चरण:' : 'Charan:'}</Text> {isHi ? 'तृतीय (3)' : '3rd Pada'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'वर्ण / गण:' : 'Varna / Gana:'}</Text> {isHi ? 'वैश्य / देव' : 'Vaishya / Deva'}
                      </Text>
                    </View>
                    <View style={styles.compareDivider} />
                    <View style={styles.compareCol}>
                      <Text style={styles.compareHead}>{isHi ? 'वर (Groom)' : 'Groom'}</Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'राशि:' : 'Rashi:'}</Text> {isHi ? 'मकर (शनि)' : 'Capricorn (Saturn)'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'नक्षत्र:' : 'Nakshatra:'}</Text> {isHi ? 'उत्तराषाढ़ा' : 'Uttara Ashadha'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'चरण:' : 'Charan:'}</Text> {isHi ? 'द्वितीय (2)' : '2nd Pada'}
                      </Text>
                      <Text style={styles.compareItem}>
                        <Text style={styles.boldLabel}>{isHi ? 'वर्ण / गण:' : 'Varna / Gana:'}</Text> {isHi ? 'वैश्य / मनुष्य' : 'Vaishya / Manushya'}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </View>

            {/* Accordion 3: लग्न, ग्रह स्थिति एवं दशा */}
            <View style={[styles.accordionCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('lagna')}
                activeOpacity={0.7}
              >
                <View style={styles.accordionTitleCol}>
                  <Text style={[styles.accordionTitle, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? 'लग्न, ग्रह स्थिति एवं दशा' : 'Lagna, Planets & Dasha'}
                  </Text>
                  <Text style={styles.accordionSubtitle}>
                    {isHi ? 'कुंडली, ग्रह और दशा का तुलनात्मक विवरण' : 'Comparative Ascendant, Planetary & Dasha overview'}
                  </Text>
                </View>
                <Icon
                  name={expandedSection === 'lagna' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={MUTED_TEXT}
                />
              </TouchableOpacity>

              {expandedSection === 'lagna' && (
                <View style={styles.accordionBody}>
                  <Text style={styles.detailBoxText}>
                    {isHi ? (
                      <>
                        • <Text style={styles.boldLabel}>वधू लग्न:</Text> वृश्चिक लग्न (स्वामी: मंगल), वर्तमान में चंद्र महादशा प्रभावी।{'\n'}
                        • <Text style={styles.boldLabel}>वर लग्न:</Text> धनु लग्न (स्वामी: गुरु), वर्तमान में गुरु महादशा प्रभावी।{'\n'}
                        • <Text style={styles.boldLabel}>दशा सामंजस्य:</Text> दोनों की वर्तमान दशाएं परस्पर मित्र भाव रखती हैं और गृहस्थ सुख व प्रगति हेतु अनुकूल मानी गई हैं।
                      </>
                    ) : (
                      <>
                        • <Text style={styles.boldLabel}>Bride Lagna:</Text> Scorpio (Lord: Mars), currently under Moon Mahadasha.{'\n'}
                        • <Text style={styles.boldLabel}>Groom Lagna:</Text> Sagittarius (Lord: Jupiter), currently under Jupiter Mahadasha.{'\n'}
                        • <Text style={styles.boldLabel}>Dasha Harmony:</Text> Both active Dashas share friendly planetary alignment, supporting family harmony and growth.
                      </>
                    )}
                  </Text>
                </View>
              )}
            </View>

            {/* Accordion 4: विश्लेषण एवं विशेष टिप्पणियाँ */}
            <View style={[styles.accordionCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <TouchableOpacity
                style={styles.accordionHeader}
                onPress={() => toggleAccordion('tips')}
                activeOpacity={0.7}
              >
                <View style={styles.accordionTitleCol}>
                  <Text style={[styles.accordionTitle, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
                    {isHi ? 'विश्लेषण एवं विशेष टिप्पणियाँ' : 'Analysis & Key Remarks'}
                  </Text>
                  <Text style={styles.accordionSubtitle}>
                    {isHi ? 'अनुकूलताएँ, विचारणीय बिंदु और अपवाद' : 'Compatibilities, considerations & exceptions'}
                  </Text>
                </View>
                <Icon
                  name={expandedSection === 'tips' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={MUTED_TEXT}
                />
              </TouchableOpacity>

              {expandedSection === 'tips' && (
                <View style={styles.accordionBody}>
                  {isHi ? (
                    <>
                      <Text style={styles.bulletItem}>
                        1. <Text style={styles.boldLabel}>नाड़ी मिलान (8/8):</Text> नाड़ी दोष नहीं है, यह स्वास्थ्य, दीर्घायु और उत्तम संतति का द्योतक है।
                      </Text>
                      <Text style={styles.bulletItem}>
                        2. <Text style={styles.boldLabel}>भकूट मिलान (7/7):</Text> भकूट दोष अनुपस्थित होने से दांपत्य प्रेम और आर्थिक समृद्धि बनी रहेगी।
                      </Text>
                      <Text style={styles.bulletItem}>
                        3. <Text style={styles.boldLabel}>कुल निष्कर्ष:</Text> 36 में से 28 गुण प्राप्त होना 'उत्तम मिलान' की श्रेणी में आता है (18 से अधिक गुण शुभ माने जाते हैं)।
                      </Text>
                    </>
                  ) : (
                    <>
                      <Text style={styles.bulletItem}>
                        1. <Text style={styles.boldLabel}>Nadi Match (8/8):</Text> No Nadi Dosha; indicates good health, longevity, and progeny well-being.
                      </Text>
                      <Text style={styles.bulletItem}>
                        2. <Text style={styles.boldLabel}>Bhakoot Match (7/7):</Text> Absence of Bhakoot Dosha supports marital love and prosperity.
                      </Text>
                      <Text style={styles.bulletItem}>
                        3. <Text style={styles.boldLabel}>Overall Verdict:</Text> Scoring 28 out of 36 falls under 'Excellent Match' (&gt; 18 is considered auspicious).
                      </Text>
                    </>
                  )}
                </View>
              )}
            </View>

            {/* Disclaimer Footer Note */}
            <Text style={styles.disclaimerNote}>
              {isHi ? 'पूर्ण विवरण निर्यात रिपोर्ट में शामिल रहेगा।' : 'Complete details are included in the exported PDF report.'}
            </Text>
          </View>
        )}

        {/* TAB 2: ग्रह एवं कुंडली (Preserving Vedic Charts & Planetary Data) */}
        {activeTab === 'chart' && (
          <View style={styles.tabSectionWrap}>
            {/* Person Selector */}
            <View style={styles.chartPersonToggle}>
              <TouchableOpacity
                style={[styles.chartPersonBtn, chartPerson === 'groom' && styles.chartPersonBtnActive]}
                onPress={() => setChartPerson('groom')}
              >
                <Text style={[styles.chartPersonText, chartPerson === 'groom' && styles.chartPersonTextActive]}>
                  {isHi ? `वर कुंडली (${groomDetails.name})` : `Groom (${groomDetails.name})`}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.chartPersonBtn, chartPerson === 'bride' && styles.chartPersonBtnActive]}
                onPress={() => setChartPerson('bride')}
              >
                <Text style={[styles.chartPersonText, chartPerson === 'bride' && styles.chartPersonTextActive]}>
                  {isHi ? `वधू कुंडली (${brideDetails.name})` : `Bride (${brideDetails.name})`}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Chart Type Tabs (Panchang-style Underline) */}
            <View style={[styles.chartTypeTabBar, { borderBottomColor: isDark ? '#2D2D2D' : BORDER_COLOR }]}>
              <View style={styles.chartTypeToggle}>
                <TouchableOpacity
                  style={[
                    styles.chartTypeBtn,
                    chartType === 'lagna' && { borderBottomColor: isDark ? '#FCA5A5' : PRIMARY_MAROON },
                  ]}
                  onPress={() => setChartType('lagna')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.chartTypeText,
                      chartType === 'lagna' && styles.chartTypeTextActive,
                      {
                        color:
                          chartType === 'lagna'
                            ? isDark
                              ? '#FCA5A5'
                              : PRIMARY_MAROON
                            : isDark
                              ? '#9CA3AF'
                              : MUTED_TEXT,
                      },
                    ]}
                  >
                    {isHi ? 'लग्न कुंडली' : 'Lagna Chart'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.chartTypeBtn,
                    chartType === 'navamsha' && { borderBottomColor: isDark ? '#FCA5A5' : PRIMARY_MAROON },
                  ]}
                  onPress={() => setChartType('navamsha')}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.chartTypeText,
                      chartType === 'navamsha' && styles.chartTypeTextActive,
                      {
                        color:
                          chartType === 'navamsha'
                            ? isDark
                              ? '#FCA5A5'
                              : PRIMARY_MAROON
                            : isDark
                              ? '#9CA3AF'
                              : MUTED_TEXT,
                      },
                    ]}
                  >
                    {isHi ? 'नवांश कुंडली (D9)' : 'Navamsha Chart (D9)'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Vedic Chart Canvas */}
            <View style={[styles.chartContainerCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <VedicChart planets={currentPlanets} size={chartSize} showAsc={true} />
            </View>

            {/* Planetary Positions Table */}
            <Text style={[styles.sectionHeading, { color: isDark ? '#F8E6CE' : DARK_TEXT }]}>
              {chartPerson === 'groom' ? (isHi ? 'वर' : 'Groom') : (isHi ? 'वधू' : 'Bride')}{' '}
              {isHi ? 'ग्रह स्थिति (Planetary Positions)' : 'Planetary Positions'}
            </Text>
            <View style={[styles.tableCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <View style={[styles.tableHeaderRow, { backgroundColor: isDark ? '#2B1A1A' : HEADER_BG }]}>
                <Text style={[styles.tableHeadCell, { flex: 1.2, textAlign: 'left', paddingLeft: 8 }]}>{isHi ? 'ग्रह' : 'Planet'}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isHi ? 'राशि' : 'Sign'}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isHi ? 'भाव' : 'House'}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1.2 }]}>{isHi ? 'नक्षत्र' : 'Nakshatra'}</Text>
                <Text style={[styles.tableHeadCell, { flex: 1 }]}>{isHi ? 'अंश' : 'Deg'}</Text>
              </View>

              {[
                { planetHi: 'सूर्य (Sun)', planetEn: 'Sun', rashiHi: chartPerson === 'groom' ? 'मकर' : 'मेष', rashiEn: chartPerson === 'groom' ? 'Capricorn' : 'Aries', house: chartPerson === 'groom' ? '2' : '6', nakHi: 'उत्तराषाढ़ा', nakEn: 'Uttara Ashadha', deg: "14° 22'" },
                { planetHi: 'चंद्र (Moon)', planetEn: 'Moon', rashiHi: chartPerson === 'groom' ? 'मकर' : 'कन्या', rashiEn: chartPerson === 'groom' ? 'Capricorn' : 'Virgo', house: chartPerson === 'groom' ? '2' : '11', nakHi: 'हस्त', nakEn: 'Hasta', deg: "18° 45'" },
                { planetHi: 'मंगल (Mars)', planetEn: 'Mars', rashiHi: chartPerson === 'groom' ? 'मकर' : 'कर्क', rashiEn: chartPerson === 'groom' ? 'Capricorn' : 'Cancer', house: chartPerson === 'groom' ? '2' : '9', nakHi: 'श्रवण', nakEn: 'Shravana', deg: "04° 10'" },
                { planetHi: 'बुध (Mercury)', planetEn: 'Mercury', rashiHi: chartPerson === 'groom' ? 'धनु' : 'वृषभ', rashiEn: chartPerson === 'groom' ? 'Sagittarius' : 'Taurus', house: chartPerson === 'groom' ? '1' : '7', nakHi: 'मूला', nakEn: 'Mula', deg: "26° 18'" },
                { planetHi: 'गुरु (Jupiter)', planetEn: 'Jupiter', rashiHi: chartPerson === 'groom' ? 'धनु' : 'मीन', rashiEn: chartPerson === 'groom' ? 'Sagittarius' : 'Pisces', house: chartPerson === 'groom' ? '1' : '5', nakHi: 'पूर्वाषाढ़ा', nakEn: 'Purva Ashadha', deg: "09° 33'" },
                { planetHi: 'शुक्र (Venus)', planetEn: 'Venus', rashiHi: chartPerson === 'groom' ? 'कुंभ' : 'मिथुन', rashiEn: chartPerson === 'groom' ? 'Aquarius' : 'Gemini', house: chartPerson === 'groom' ? '3' : '8', nakHi: 'शतभिषा', nakEn: 'Shatabhisha', deg: "12° 50'" },
                { planetHi: 'शनि (Saturn)', planetEn: 'Saturn', rashiHi: chartPerson === 'groom' ? 'मीन' : 'मेष', rashiEn: chartPerson === 'groom' ? 'Pisces' : 'Aries', house: chartPerson === 'groom' ? '4' : '6', nakHi: 'रेवती', nakEn: 'Revati', deg: "21° 05'" },
                { planetHi: 'राहु (Rahu)', planetEn: 'Rahu', rashiHi: 'कन्या', rashiEn: 'Virgo', house: '10', nakHi: 'चित्रा', nakEn: 'Chitra', deg: "11° 14'" },
                { planetHi: 'केतु (Ketu)', planetEn: 'Ketu', rashiHi: 'मीन', rashiEn: 'Pisces', house: '4', nakHi: 'रेवती', nakEn: 'Revati', deg: "11° 14'" },
              ].map((item, idx) => (
                <View key={idx} style={styles.tableDataRow}>
                  <Text style={[styles.tableCell, { flex: 1.2, textAlign: 'left', paddingLeft: 8, fontWeight: '600' }]}>
                    {isHi ? item.planetHi : item.planetEn}
                  </Text>
                  <Text style={[styles.tableCell, { flex: 1 }]}>{isHi ? item.rashiHi : item.rashiEn}</Text>
                  <Text style={[styles.tableCell, { flex: 1, fontWeight: '700' }]}>{item.house}</Text>
                  <Text style={[styles.tableCell, { flex: 1.2 }]}>{isHi ? item.nakHi : item.nakEn}</Text>
                  <Text style={[styles.tableCell, { flex: 1, color: MUTED_TEXT }]}>{item.deg}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* TAB 3: विस्तृत विश्लेषण / Detailed Analysis */}
        {activeTab === 'analysis' && (
          <View style={styles.tabSectionWrap}>
            {/* Card 1: Koota Breakdown */}
            <View style={[styles.analysisCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <Text style={styles.analysisCardTitle}>
                {isHi ? 'अष्टकूट फलादेश एवं विवेचना' : 'AshtaKoota Breakdown & Interpretation'}
              </Text>
              <Text style={styles.analysisText}>
                {isHi ? (
                  <>
                    • <Text style={styles.boldLabel}>वर्ण (1/1):</Text> दोनों का वर्ण वैश्य होने से कार्य क्षेत्र, सामाजिक प्रतिष्ठा व आत्मसम्मान में पूर्ण तालमेल रहेगा।{'\n'}
                    • <Text style={styles.boldLabel}>वश्य (1/2):</Text> परस्पर आकर्षण व सौहार्द संतुलित है। दोनों एक-दूसरे के विचारों का आदर करेंगे।{'\n'}
                    • <Text style={styles.boldLabel}>तारा (3/3):</Text> जन्म तारा अति मित्र है, जिससे दीर्घायु, भाग्य एवं आरोग्य में वृद्धि होगी।{'\n'}
                    • <Text style={styles.boldLabel}>योनि (3/4):</Text> शारीरिक एवं मनोवैज्ञानिक सामंजस्य अनुकूल है।{'\n'}
                    • <Text style={styles.boldLabel}>ग्रह मैत्री (4/5):</Text> राशि स्वामियों (बुध व शनि) में नैसर्गिक मित्रता होने से वैचारिक एकरूपता रहेगी।{'\n'}
                    • <Text style={styles.boldLabel}>गण (1/6):</Text> देव व मनुष्य गण का मध्यम योग है। धैर्य व विवेक से गृहस्थ जीवन आनंदमय रहेगा।{'\n'}
                    • <Text style={styles.boldLabel}>भकूट (7/7):</Text> पूर्ण 7 अंक। भकूट दोष का अभाव परिवार में शांति व आर्थिक समृद्धि का प्रतीक है।{'\n'}
                    • <Text style={styles.boldLabel}>नाड़ी (8/8):</Text> नाड़ी दोष न होना संतति सुख, आनुवंशिक स्वास्थ्य व वैवाहिक दीर्घायु की पुष्टि करता है।
                  </>
                ) : (
                  <>
                    • <Text style={styles.boldLabel}>Varna (1/1):</Text> Both share Vaishya Varna, ensuring harmony in social status and work ethic.{'\n'}
                    • <Text style={styles.boldLabel}>Vashya (1/2):</Text> Mutual affection and respect are balanced.{'\n'}
                    • <Text style={styles.boldLabel}>Tara (3/3):</Text> Birth stars are highly compatible, favoring longevity, fortune, and health.{'\n'}
                    • <Text style={styles.boldLabel}>Yoni (3/4):</Text> Physical and emotional compatibility is favorable.{'\n'}
                    • <Text style={styles.boldLabel}>Graha Maitri (4/5):</Text> Friendly sign lords (Mercury & Saturn) promote mental alignment.{'\n'}
                    • <Text style={styles.boldLabel}>Gana (1/6):</Text> Moderate Deva-Manushya combination; patience brings domestic peace.{'\n'}
                    • <Text style={styles.boldLabel}>Bhakoot (7/7):</Text> Full 7 points; indicates peace, bonding, and financial prosperity.{'\n'}
                    • <Text style={styles.boldLabel}>Nadi (8/8):</Text> Full 8 points; confirms strong genetic compatibility, health, and progeny happiness.
                  </>
                )}
              </Text>
            </View>

            {/* Card 2: Manglik Deep Dive */}
            <View style={[styles.analysisCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <Text style={styles.analysisCardTitle}>
                {isHi ? 'मांगलिक विचार एवं शास्त्र सम्मत परिहार' : 'Manglik Analysis & Scriptural Remedies'}
              </Text>
              <Text style={styles.analysisText}>
                {isHi ? (
                  <>
                    शास्त्रीय नियमों के अनुसार, यदि एक कुंडली में मंगल दोष हो और दूसरी कुंडली में शुभ ग्रहों की दृष्टि अथवा गुण मिलान 28 से अधिक हो, तो मंगल दोष निष्प्रभावी हो जाता है।{'\n\n'}
                    <Text style={styles.boldLabel}>अनुशंसित पूजा विधान:</Text>{'\n'}
                    1. विवाह पूर्व कन्या के लिए 'कुंभ विवाह' अथवा 'शालिग्राम विवाह' कराना श्रेयस्कर होगा।{'\n'}
                    2. दांपत्य जीवन के शुभारंभ पर रुद्राभिषेक एवं नवग्रह शांति हवन संपन्न कराएं।
                  </>
                ) : (
                  <>
                    According to classical texts, if one chart has mild Manglik Dosha while the partner chart has benefic planetary aspects and a Guna score above 27, the Dosha is neutralized.{'\n\n'}
                    <Text style={styles.boldLabel}>Recommended Rituals:</Text>{'\n'}
                    1. Performing Kumbh Vivah or Shaligram Vivah before marriage is auspicious.{'\n'}
                    2. Conduct Rudrabhishek and Navagraha Shanti Hawan for a blessed married life.
                  </>
                )}
              </Text>
            </View>

            {/* Card 3: Final Astrological Verdict */}
            <View style={[styles.analysisCard, { backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF' }]}>
              <Text style={styles.analysisCardTitle}>
                {isHi ? 'ज्योतिषीय निष्कर्ष एवं आशीर्वाद' : 'Astrological Verdict & Blessings'}
              </Text>
              <Text style={[styles.analysisText, { color: PRIMARY_MAROON, fontWeight: '600' }]}>
                {isHi
                  ? 'कुल प्राप्तांक 28/36 (77.8%) उत्तम श्रेणी में आता है। दोनों जातकों की ग्रह दशाएं परस्पर पूरक हैं। यह विवाह संबंध वर-वधू एवं दोनों परिवारों के लिए मंगलमय एवं सुख-समृद्धिदायक रहेगा।'
                  : 'Total score 28/36 (77.8%) falls in the Excellent category. Both planetary Dashas complement each other, making this union auspicious and prosperous for both families.'}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Fixed Bottom Action Bar */}
      <View style={[styles.bottomActionBar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Text style={styles.bottomBarLeftText}>
          {isHi ? 'आपकी ब्रांडिंग के साथ रिपोर्ट' : 'Report with your branding'}
        </Text>

        <View style={styles.bottomBarBtnGroup}>
          {/* Export PDF Button */}
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={handleExportPdf}
            activeOpacity={0.8}
            disabled={isExporting}
          >
            {isExporting ? (
              <ActivityIndicator size="small" color={PRIMARY_MAROON} />
            ) : (
              <>
                <Icon name="download" size={13} color={PRIMARY_MAROON} style={styles.btnIcon} />
                <Text style={styles.exportBtnText}>{isHi ? 'एक्सपोर्ट' : 'Export'}</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Share Button */}
          <TouchableOpacity
            style={styles.shareBtn}
            onPress={handleShare}
            activeOpacity={0.8}
          >
            <Icon name="share-2" size={13} color="#FFFFFF" style={styles.btnIcon} />
            <Text style={styles.shareBtnText}>{isHi ? 'शेयर करें' : 'Share'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: 8,
    padding: 2,
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: PRIMARY_MAROON,
  },
  headerSubtitle: {
    fontSize: 10.5,
    color: MUTED_TEXT,
    marginTop: 1,
  },
  changeDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: '#FFF0ED',
  },
  editIcon: {
    marginRight: 4,
  },
  changeDetailsText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: PRIMARY_MAROON,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginBottom: 6,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircleInactive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#9CA3AF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberInactive: {
    fontSize: 11,
    color: MUTED_TEXT,
    fontWeight: '600',
  },
  stepLabelInactive: {
    fontSize: 12,
    color: MUTED_TEXT,
    marginLeft: 6,
  },
  stepDividerLine: {
    width: 45,
    height: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 10,
  },
  stepCircleActive: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: PRIMARY_MAROON,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberActive: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepLabelActive: {
    fontSize: 12,
    color: PRIMARY_MAROON,
    fontWeight: '700',
    marginLeft: 6,
  },
  coupleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    padding: 12,
    marginBottom: 12,
  },
  coupleCol: {
    flex: 1,
  },
  profileHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  avatarImg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#F3D899',
  },
  profileNameWrap: {
    flex: 1,
  },
  profileLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_MAROON,
  },
  profileName: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 1,
  },
  profileDateText: {
    fontSize: 10,
    color: MUTED_TEXT,
    marginTop: 2,
  },
  profilePlaceText: {
    fontSize: 9.5,
    color: MUTED_TEXT,
    marginTop: 1,
  },
  coupleColDivider: {
    width: 1,
    height: '85%',
    backgroundColor: BORDER_COLOR,
    marginHorizontal: 8,
  },
  tabBar: {
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginHorizontal: 2,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  tabTextActive: {
    color: PRIMARY_MAROON,
    fontWeight: '700',
  },
  speedChartCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  speedChartHeader: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  matchBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  gaugeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginTop: 2,
    marginBottom: 2,
  },
  gaugeScoreCenter: {
    position: 'absolute',
    bottom: 8,
    alignItems: 'center',
  },
  gaugeScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  gaugeScoreNumber: {
    fontSize: 26,
    fontWeight: '800',
    color: PRIMARY_MAROON,
  },
  gaugeScoreMax: {
    fontSize: 13,
    fontWeight: '700',
  },
  gaugeScorePercent: {
    fontSize: 10,
    fontWeight: '600',
    color: '#16A34A',
    marginTop: -2,
  },
  gaugeScaleRow: {
    width: 220,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
    paddingHorizontal: 8,
  },
  scaleText: {
    fontSize: 9.5,
    color: MUTED_TEXT,
    fontWeight: '500',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 4,
  },
  legendText: {
    fontSize: 10,
    color: MUTED_TEXT,
    fontWeight: '500',
  },
  scoreCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    padding: 12,
    marginBottom: 12,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  scoreSubtitle: {
    fontSize: 11,
    color: MUTED_TEXT,
    marginTop: 2,
  },
  scoreValue: {
    fontSize: 26,
    fontWeight: '800',
    color: PRIMARY_MAROON,
  },
  scoreDisclaimerWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  scoreDisclaimerText: {
    fontSize: 10.5,
    color: MUTED_TEXT,
    lineHeight: 15,
  },
  sectionHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 4,
  },
  tableCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    overflow: 'hidden',
    marginBottom: 14,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: BORDER_COLOR,
  },
  tableHeadCell: {
    fontSize: 11,
    fontWeight: '600',
    color: '#4B5563',
    textAlign: 'center',
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  tableCell: {
    fontSize: 11,
    textAlign: 'center',
    color: DARK_TEXT,
  },
  statusPillWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tableFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  accordionCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    marginBottom: 8,
    overflow: 'hidden',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  accordionTitleCol: {
    flex: 1,
    paddingRight: 10,
  },
  accordionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  accordionSubtitle: {
    fontSize: 10.5,
    color: MUTED_TEXT,
    marginTop: 2,
  },
  accordionBody: {
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    padding: 12,
    backgroundColor: '#FAFAFA',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  detailBullet: {
    fontSize: 12.5,
    color: PRIMARY_MAROON,
    marginRight: 6,
  },
  detailLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: DARK_TEXT,
    marginRight: 6,
  },
  detailValue: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  detailBox: {
    marginTop: 8,
    backgroundColor: '#FAF5EE',
    padding: 10,
    borderRadius: 6,
    borderLeftWidth: 3,
    borderLeftColor: PRIMARY_MAROON,
  },
  detailBoxTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: PRIMARY_MAROON,
    marginBottom: 4,
  },
  detailBoxText: {
    fontSize: 11,
    color: '#374151',
    lineHeight: 16,
  },
  compareGrid: {
    flexDirection: 'row',
  },
  compareCol: {
    flex: 1,
  },
  compareHead: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_MAROON,
    marginBottom: 6,
  },
  compareItem: {
    fontSize: 11,
    color: '#374151',
    marginBottom: 3,
  },
  boldLabel: {
    fontWeight: '700',
    color: DARK_TEXT,
  },
  compareDivider: {
    width: 1,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 10,
  },
  bulletItem: {
    fontSize: 11,
    color: '#374151',
    lineHeight: 17,
    marginBottom: 6,
  },
  disclaimerNote: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  tabSectionWrap: {
    marginTop: 4,
  },
  chartPersonToggle: {
    flexDirection: 'row',
    marginBottom: 8,
    gap: 8,
  },
  chartPersonBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    backgroundColor: '#FFFFFF',
  },
  chartPersonBtnActive: {
    backgroundColor: '#FFF0ED',
    borderColor: PRIMARY_MAROON,
  },
  chartPersonText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4B5563',
  },
  chartPersonTextActive: {
    color: PRIMARY_MAROON,
    fontWeight: '700',
  },
  chartTypeTabBar: {
    borderBottomWidth: 1,
    marginBottom: 12,
  },
  chartTypeToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  chartTypeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginHorizontal: 2,
  },
  chartTypeText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#6B7280',
  },
  chartTypeTextActive: {
    color: PRIMARY_MAROON,
    fontWeight: '700',
  },
  chartContainerCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  analysisCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    padding: 12,
    marginBottom: 12,
  },
  analysisCardTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: PRIMARY_MAROON,
    marginBottom: 8,
  },
  analysisText: {
    fontSize: 11.5,
    color: '#374151',
    lineHeight: 18,
  },
  bottomActionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: -2 },
  },
  bottomBarLeftText: {
    fontSize: 11.5,
    color: MUTED_TEXT,
  },
  bottomBarBtnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: PRIMARY_MAROON,
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: 8,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_MAROON,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: PRIMARY_MAROON,
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  shareBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnIcon: {
    marginRight: 4,
  },
});

export default KundaliMatchingResultScreen;
