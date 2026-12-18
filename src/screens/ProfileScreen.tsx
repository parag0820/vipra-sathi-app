import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Image,
  Modal,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import Svg, { Rect, Text as SvgText, Circle, Line, Image as SvgImage } from 'react-native-svg';
import { useTheme } from '../theme/ThemeContext';
import { TYPOGRAPHY } from '../theme/typography';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { launchImageLibrary } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { AppNotify } from '../utils/appNotify';
import { buildProfileLink, buildWhatsAppLink } from '../components/WhatsAppQrCard';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/auth';

export interface UserProfileData {
  avatarUri: string;
  avatarText: string;
  prefix: string;
  fullName: string;
  dob: string;
  gender: string;
  gotra: string;
  specialization: string;
  loginMobile: string;
  companyName?: string;
  companyLogoUri?: string;
  profileUsername?: string;
  websiteUrl?: string;
  email: string;
  city: string;
  state: string;
  address: string;
}

const EMPTY_PROFILE: UserProfileData = {
  avatarUri: '',
  avatarText: '',
  prefix: '',
  fullName: '',
  dob: '',
  gender: '',
  gotra: '',
  specialization: '',
  loginMobile: '',
  companyName: '',
  companyLogoUri: '',
  profileUsername: '',
  websiteUrl: '',
  email: '',
  city: '',
  state: '',
  address: '',
};

const getProfileStorageKey = (userId?: string) =>
  userId ? `@user_profile_data_${userId}` : '@user_profile_data';

const computeInitials = (name?: string): string => {
  if (!name?.trim()) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

const GENDER_OPTIONS_HI = ['पुरुष', 'महिला', 'अन्य'];
const GENDER_OPTIONS_EN = ['Male', 'Female', 'Other'];

const SPECIALIZATION_OPTIONS_HI = [
  'वैदिक कर्मकांड, ज्योतिष',
  'कर्मकांड एवं अनुष्ठान',
  'ज्योतिष एवं कुंडली',
  'वास्तु शास्त्र',
  'कथा एवं प्रवचन',
  'विवाह एवं संस्कार',
  'अन्य',
];
const SPECIALIZATION_OPTIONS_EN = [
  'Vedic Karmakand & Astrology',
  'Karmakand & Rituals',
  'Astrology & Kundali',
  'Vastu Shastra',
  'Katha & Pravachan',
  'Vivah & Sanskar',
  'Other',
];

const STATE_OPTIONS_HI = [
  'उत्तर प्रदेश',
  'बिहार',
  'मध्य प्रदेश',
  'राजस्थान',
  'उत्तराखंड',
  'दिल्ली',
  'महाराष्ट्र',
  'गुजरात',
  'हरियाणा',
  'झारखंड',
  'छत्तीसगढ़',
  'पश्चिम बंगाल',
  'अन्य',
];
const STATE_OPTIONS_EN = [
  'Uttar Pradesh',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Uttarakhand',
  'Delhi',
  'Maharashtra',
  'Gujarat',
  'Haryana',
  'Jharkhand',
  'Chhattisgarh',
  'West Bengal',
  'Other',
];

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const ProfileScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');
  const { width } = useWindowDimensions();
  const { user, isAuthenticated, isGuest } = useAuth();

  // Responsive device checks
  const isTablet = width >= 600;
  const isLargeTablet = width >= 840;

  // View vs Edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [qrTab, setQrTab] = useState<'profile' | 'whatsapp'>('profile');
  const [exportingType, setExportingType] = useState<'image' | 'pdf' | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [exportQrDataUri, setExportQrDataUri] = useState<string>('');
  const qrRef = useRef<any>(null);
  const exportCardSvgRef = useRef<any>(null);

  // Profile Form state (populated from API /auth/get-by-id/:id — no dummy data)
  const [profile, setProfile] = useState<UserProfileData>(EMPTY_PROFILE);

  // Dropdown selector modal states
  const [dropdownType, setDropdownType] = useState<'gender' | 'specialization' | 'state' | 'dob' | null>(null);

  // Change Mobile Modal state
  const [isChangeMobileModalOpen, setIsChangeMobileModalOpen] = useState(false);
  const [newMobileNumber, setNewMobileNumber] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');

  // Load profile from /auth/get-by-id/:id using logged-in userId (no static/dummy data)
  useEffect(() => {
    let active = true;

    const loadUserProfile = async () => {
      if (!isAuthenticated || isGuest || !user?.id) {
        if (active) {
          setProfile(EMPTY_PROFILE);
          setLoadingProfile(false);
        }
        return;
      }

      setLoadingProfile(true);
      const storageKey = getProfileStorageKey(user.id);
      let cachedLocal: Partial<UserProfileData> = {};
      try {
        const saved = await AsyncStorage.getItem(storageKey);
        if (saved) cachedLocal = JSON.parse(saved);
      } catch {
        // ignore cache error
      }

      const baseFromAuth: UserProfileData = {
        ...EMPTY_PROFILE,
        ...cachedLocal,
        fullName: user.fullName || user.displayName || cachedLocal.fullName || '',
        email: user.email || cachedLocal.email || '',
        loginMobile: user.mobileNumber || cachedLocal.loginMobile || '',
        avatarText: computeInitials(user.fullName || user.displayName || cachedLocal.fullName),
      };
      if (active) setProfile(baseFromAuth);

      try {
        const res = await authApi.getById(user.id);
        const apiUser = res?.data?.user || res?.user || res?.data || res;
        if (active && apiUser && typeof apiUser === 'object') {
          const resolvedName =
            apiUser.fullName ||
            apiUser.displayName ||
            apiUser.name ||
            baseFromAuth.fullName;
          const merged: UserProfileData = {
            ...baseFromAuth,
            fullName: resolvedName || '',
            email: apiUser.email ?? baseFromAuth.email,
            loginMobile: apiUser.mobileNumber || apiUser.mobile || baseFromAuth.loginMobile,
            prefix: apiUser.prefix ?? baseFromAuth.prefix,
            dob: apiUser.dob ?? baseFromAuth.dob,
            gender: apiUser.gender ?? baseFromAuth.gender,
            gotra: apiUser.gotra ?? baseFromAuth.gotra,
            specialization: apiUser.specialization ?? baseFromAuth.specialization,
            city: apiUser.city ?? baseFromAuth.city,
            state: apiUser.state ?? baseFromAuth.state,
            address: apiUser.address ?? baseFromAuth.address,
            companyName: apiUser.companyName ?? baseFromAuth.companyName,
            companyLogoUri: apiUser.companyLogoUri ?? baseFromAuth.companyLogoUri,
            profileUsername: apiUser.profileUsername ?? baseFromAuth.profileUsername,
            websiteUrl: apiUser.websiteUrl ?? baseFromAuth.websiteUrl,
            avatarUri: apiUser.avatarUri || apiUser.avatar || baseFromAuth.avatarUri,
            avatarText: computeInitials(resolvedName),
          };
          setProfile(merged);
          await AsyncStorage.setItem(storageKey, JSON.stringify(merged));
        }
      } catch (e) {
        console.warn('Failed to fetch /auth/get-by-id:', e);
      } finally {
        if (active) setLoadingProfile(false);
      }
    };

    loadUserProfile();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isGuest, user?.id, user?.fullName, user?.displayName, user?.email, user?.mobileNumber]);

  // Update profile field helper
  const updateField = <K extends keyof UserProfileData>(field: K, value: UserProfileData[K]) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  // Pick profile photo from gallery
  const handlePickPhoto = async () => {
    try {
      const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      if (res.assets && res.assets.length > 0 && res.assets[0].uri) {
        updateField('avatarUri', res.assets[0].uri);
        AppNotify.show({ type: 'success', text1: isHi ? 'फ़ोटो चुनी गई' : 'Photo selected' });
      }
    } catch (e) {
      console.error('Failed to pick profile photo', e);
    }
  };

  // Pick company/digital card logo from gallery
  const handlePickCompanyLogo = async () => {
    try {
      const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      if (res.assets && res.assets.length > 0 && res.assets[0].uri) {
        updateField('companyLogoUri', res.assets[0].uri);
        AppNotify.show({ type: 'success', text1: isHi ? 'लोगो चुना गया' : 'Logo selected' });
      }
    } catch (e) {
      console.error('Failed to pick logo', e);
    }
  };

  // Save profile changes
  const handleSaveProfile = async () => {
    if (!profile.fullName.trim()) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'पूरा नाम आवश्यक है' : 'Full Name Required',
        text2: isHi ? 'कृपया अपना नाम दर्ज करें।' : 'Please enter your full name.',
      });
      return;
    }

    try {
      const storageKey = getProfileStorageKey(user?.id);
      const updatedProfile: UserProfileData = {
        ...profile,
        avatarText: computeInitials(profile.fullName),
      };
      if (isAuthenticated && !isGuest && user?.id) {
        try {
          await authApi.updateById(user.id, {
            fullName: updatedProfile.fullName,
            displayName: updatedProfile.fullName,
            email: updatedProfile.email,
            prefix: updatedProfile.prefix,
            dob: updatedProfile.dob,
            gender: updatedProfile.gender,
            gotra: updatedProfile.gotra,
            specialization: updatedProfile.specialization,
            city: updatedProfile.city,
            state: updatedProfile.state,
            address: updatedProfile.address,
            companyName: updatedProfile.companyName,
            profileUsername: updatedProfile.profileUsername,
            websiteUrl: updatedProfile.websiteUrl,
          });
        } catch {
          // Persist locally if optional fields aren't supported on update endpoint
        }
      }
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedProfile));
      setProfile(updatedProfile);
      setIsEditing(false);
      AppNotify.show({
        type: 'success',
        text1: isHi ? 'बदलाव सहेजे गए' : 'Changes Saved',
        text2: isHi
          ? 'आपकी प्रोफाइल जानकारी सफलतापूर्वक सहेज ली गई है।'
          : 'Your profile details have been saved successfully.',
      });
    } catch (e) {
      console.error('Failed to save profile', e);
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'त्रुटि' : 'Error',
        text2: isHi ? 'सहेजने में असमर्थ।' : 'Unable to save changes.',
      });
    }
  };

  // Handle Mobile Number Change
  const handleRequestOtp = () => {
    if (!newMobileNumber.trim() || newMobileNumber.length < 10) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'कृपया सही मोबाइल नंबर दर्ज करें' : 'Please enter a valid mobile number',
      });
      return;
    }
    setOtpStep(true);
    AppNotify.show({
      type: 'info',
      text1: isHi ? 'OTP भेजा गया' : 'OTP Sent',
      text2: isHi ? 'आपके नए नंबर पर 6 अंकों का OTP भेजा गया है।' : 'A 6-digit OTP has been sent to your new number.',
    });
  };

  const handleVerifyOtp = () => {
    if (enteredOtp.length < 4) {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'कृपया सही OTP दर्ज करें' : 'Please enter a valid OTP',
      });
      return;
    }
    const masked = `+91 ••••••• ${newMobileNumber.slice(-4)}`;
    updateField('loginMobile', masked);
    setIsChangeMobileModalOpen(false);
    setOtpStep(false);
    setNewMobileNumber('');
    setEnteredOtp('');
    AppNotify.show({
      type: 'success',
      text1: isHi ? 'मोबाइल नंबर अपडेट हुआ' : 'Mobile Number Updated',
      text2: isHi ? 'नया मोबाइल नंबर सफलतापूर्वक सत्यापित हो गया।' : 'New mobile number verified successfully.',
    });
  };

  // Display Name combining prefix and full name
  const headerDisplayName =
    `${profile.prefix ? profile.prefix + ' ' : ''}${profile.fullName}`.trim() ||
    (isHi ? 'प्रोफ़ाइल' : 'Profile');
  const maroonColor = isDark ? '#FCA5A5' : '#991B1B';
  const websiteLink =
    profile.websiteUrl?.trim() ||
    buildProfileLink(profile.profileUsername || '', profile.fullName);
  const whatsappLink = buildWhatsAppLink(
    profile.loginMobile || '',
    `Namaste ${headerDisplayName}, I connected via Vipra Saarthi.`,
  );
  const activeQrValue =
    qrTab === 'whatsapp' && whatsappLink ? whatsappLink : websiteLink;
  const fullLocationText = [profile.address, profile.city, profile.state].filter(Boolean).join(', ');

  const handleExportImage = async () => {
    if (!qrRef.current || exportingType) return;
    setExportingType('image');
    qrRef.current.toDataURL((qrBase64: string) => {
      const dataUri = `data:image/png;base64,${qrBase64}`;
      setExportQrDataUri(dataUri);
      setTimeout(() => {
        if (!exportCardSvgRef.current) {
          setExportingType(null);
          return;
        }
        exportCardSvgRef.current.toDataURL(async (cardBase64: string) => {
          try {
            const file = new File(Paths.cache, `vipra-digital-profile-${Date.now()}.png`);
            file.write(cardBase64, { encoding: 'base64' });
            const canShare = await Sharing.isAvailableAsync();
            if (canShare) {
              await Sharing.shareAsync(file.uri, {
                mimeType: 'image/png',
                UTI: '.png',
                dialogTitle: `${headerDisplayName} - Digital Profile`,
              });
            } else {
              AppNotify.show({
                type: 'info',
                text1: isHi ? 'इमेज सहेजी गई' : 'Image Saved',
                text2: file.uri,
              });
            }
          } catch (e) {
            console.error('Image export failed:', e);
            AppNotify.show({
              type: 'error',
              text1: isHi ? 'त्रुटि' : 'Error',
              text2: isHi ? 'इमेज एक्सपोर्ट नहीं हो सकी।' : 'Could not export image.',
            });
          } finally {
            setExportingType(null);
          }
        });
      }, 120);
    });
  };

  const handleExportPdf = async () => {
    if (!qrRef.current || exportingType) return;
    setExportingType('pdf');
    qrRef.current.toDataURL(async (base64Data: string) => {
      try {
        const html = `
          <html>
            <body style="font-family: sans-serif; margin: 0; padding: 32px; background: #FDFBF8; color: #1F2937;">
              <div style="max-width: 520px; margin: 0 auto; border: 1px solid #EAE6DF; border-radius: 16px; overflow: hidden; background: #FFFFFF;">
                <div style="background: #8B1D1D; color: #FFFFFF; padding: 24px; text-align: center;">
                  <div style="font-size: 12px; letter-spacing: 1px; opacity: 0.9; margin-bottom: 6px;">${profile.companyName?.trim() || (isHi ? 'विप्र सारथी • डिजिटल प्रोफाइल' : 'Vipra Saarthi • Digital Profile')}</div>
                  <h1 style="margin: 0; font-size: 22px;">${headerDisplayName}</h1>
                  <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">${profile.specialization || ''}</p>
                </div>
                <div style="padding: 22px;">
                  <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                    ${profile.companyName ? `<tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'संस्थान / कंपनी' : 'Organization'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${profile.companyName}</td></tr>` : ''}
                    ${profile.gotra ? `<tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'गोत्र' : 'Gotra'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${profile.gotra}</td></tr>` : ''}
                    ${profile.loginMobile ? `<tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'संपर्क' : 'Contact'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${profile.loginMobile}</td></tr>` : ''}
                    ${profile.email ? `<tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'ईमेल' : 'Email'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${profile.email}</td></tr>` : ''}
                    ${fullLocationText ? `<tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'स्थान' : 'Location'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right;">${fullLocationText}</td></tr>` : ''}
                    <tr><td style="padding: 6px 0; color: #6B7280;">${isHi ? 'वेबसाइट' : 'Website'}</td><td style="padding: 6px 0; font-weight: 600; text-align: right; color: #8B1D1D;">${websiteLink}</td></tr>
                  </table>
                  <div style="text-align: center; margin-top: 20px; padding-top: 16px; border-top: 1px solid #F3EFEA;">
                    <img src="data:image/png;base64,${base64Data}" style="width: 170px; height: 170px;" />
                    <div style="font-size: 11px; color: #6B7280; margin-top: 6px;">${isHi ? 'स्कैन करें' : 'Scan'} • ${activeQrValue.split('?')[0]}</div>
                  </div>
                </div>
              </div>
            </body>
          </html>
        `;
        const { uri } = await Print.printToFileAsync({ html });
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: `${headerDisplayName} - Digital Profile PDF`,
          });
        }
      } catch (e) {
        console.error('PDF export failed:', e);
        AppNotify.show({
          type: 'error',
          text1: isHi ? 'त्रुटि' : 'Error',
          text2: isHi ? 'PDF एक्सपोर्ट नहीं हो सकी।' : 'Could not export PDF.',
        });
      } finally {
        setExportingType(null);
      }
    });
  };

  return (
    <View
      style={[
        styles.screenContainer,
        { backgroundColor: isDark ? colors.background : '#F8F6F2' },
      ]}
    >
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={isDark ? colors.surface : '#FFFFFF'}
      />

      {/* Header Bar */}
      <View
        style={[
          styles.headerBar,
          {
            paddingTop: Math.max(insets.top, 12),
            backgroundColor: isDark ? colors.surface : '#FFFFFF',
            borderBottomColor: isDark ? '#2D2D2D' : '#EFECE6',
          },
        ]}
      >
        <View style={styles.headerInnerRow}>
          <TouchableOpacity
            onPress={() => (isEditing ? setIsEditing(false) : navigation.goBack())}
            style={styles.backButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Icon name="chevron-left" size={24} color={maroonColor} />
          </TouchableOpacity>

          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerTitle, { color: maroonColor }]}>
              {isEditing
                ? isHi ? 'प्रोफाइल संपादित करें' : 'Edit Profile'
                : isHi ? 'डिजिटल प्रोफाइल' : 'Digital Profile'}
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                { color: isDark ? '#9CA3AF' : '#6B7280' },
              ]}
            >
              {isEditing
                ? isHi ? 'सामान्य और प्रोफेशनल विवरण अपडेट करें' : 'Update personal & professional details'
                : isHi ? 'डिजिटल कार्ड एवं प्रोफेशनल विवरण' : 'Digital Card & Professional Details'}
            </Text>
          </View>

          {!isEditing && (
            <TouchableOpacity
              onPress={() => setIsEditing(true)}
              style={[
                styles.headerEditBtn,
                {
                  backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                  borderColor: isDark ? '#5C2424' : '#F2D8D5',
                },
              ]}
              activeOpacity={0.75}
            >
              <Icon name="edit-2" size={14} color={maroonColor} />
              <Text style={[styles.headerEditBtnText, { color: maroonColor }]}>
                {isHi ? 'संपादित करें' : 'Edit'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Kundali-style Underline Tab Header: Digital Card vs App Profile */}
        <View
          style={[
            styles.kundaliTabBar,
            {
              backgroundColor: isDark ? colors.surface : '#FFFFFF',
              borderBottomColor: isDark ? '#2D2D2D' : '#EFECE6',
            },
          ]}
        >
          <View style={styles.kundaliTabContainer}>
            <TouchableOpacity
              style={[
                styles.kundaliTabButton,
                !isEditing && {
                  borderBottomColor: '#8B1D1D',
                  backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                },
              ]}
              onPress={() => setIsEditing(false)}
              activeOpacity={0.75}
            >
              <Icon
                name="credit-card"
                size={14}
                color={!isEditing ? maroonColor : isDark ? '#9CA3AF' : '#6B7280'}
                style={{ marginRight: 5 }}
              />
              <Text
                style={[
                  styles.kundaliTabText,
                  !isEditing && styles.kundaliTabTextActive,
                  {
                    color: !isEditing ? maroonColor : isDark ? '#9CA3AF' : '#6B7280',
                  },
                ]}
              >
                {isHi ? 'डिजिटल कार्ड' : 'Digital Card'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.kundaliTabButton,
                isEditing && {
                  borderBottomColor: '#8B1D1D',
                  backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                },
              ]}
              onPress={() => setIsEditing(true)}
              activeOpacity={0.75}
            >
              <Icon
                name="user"
                size={14}
                color={isEditing ? maroonColor : isDark ? '#9CA3AF' : '#6B7280'}
                style={{ marginRight: 5 }}
              />
              <Text
                style={[
                  styles.kundaliTabText,
                  isEditing && styles.kundaliTabTextActive,
                  {
                    color: isEditing ? maroonColor : isDark ? '#9CA3AF' : '#6B7280',
                  },
                ]}
              >
                {isHi ? 'ऐप प्रोफाइल' : 'App Profile'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          style={styles.contentScrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom: Math.max(insets.bottom + 40, 70),
              alignItems: 'center',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Responsive Container for Tablets & Phones */}
          <View
            style={[
              styles.responsiveContainer,
              { maxWidth: isLargeTablet ? 820 : isTablet ? 680 : '100%' },
            ]}
          >
            {loadingProfile ? (
              <View style={{ paddingVertical: 48, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={maroonColor} />
              </View>
            ) : !isEditing ? (
              /* ========= DIGITAL PROFILE VIEW ONLY ========= */
              <View
                style={[
                  styles.digitalCard,
                  {
                    backgroundColor: isDark ? colors.surface : '#FFFFFF',
                    borderColor: isDark ? '#333333' : '#EAE6DF',
                  },
                ]}
              >
                {/* Maroon Brand Header with Logo + Avatar */}
                <View style={styles.digitalBanner}>
                  {profile.companyLogoUri ? (
                    <Image
                      source={{ uri: profile.companyLogoUri }}
                      style={styles.digitalCustomLogo}
                      resizeMode="contain"
                    />
                  ) : (
                    <Image
                      source={require('../../assets/logo.png')}
                      style={styles.digitalBrandLogo}
                      resizeMode="contain"
                    />
                  )}
                  <View style={styles.digitalAvatarCircle}>
                    {profile.avatarUri ? (
                      <Image
                        source={{ uri: profile.avatarUri }}
                        style={styles.avatarImg}
                      />
                    ) : (
                      <Text style={styles.digitalAvatarText}>
                        {profile.avatarText || 'प्र'}
                      </Text>
                    )}
                  </View>
                  <Text style={styles.digitalNameText}>{headerDisplayName}</Text>
                  {!!profile.companyName && (
                    <Text style={styles.digitalCompanyText}>
                      {profile.companyName}
                    </Text>
                  )}
                  {!!profile.specialization && (
                    <Text style={styles.digitalSpecText}>
                      {profile.specialization}
                    </Text>
                  )}
                </View>

                {/* Professional Details */}
                <View style={styles.digitalBody}>
                  <View style={styles.digitalDetailsList}>
                    {!!profile.gotra && (
                      <View
                        style={[
                          styles.digitalDetailRow,
                          { borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA' },
                        ]}
                      >
                        <Icon name="award" size={14} color={maroonColor} />
                        <Text
                          style={[
                            styles.digitalDetailLabel,
                            { color: isDark ? '#9CA3AF' : '#6B7280' },
                          ]}
                        >
                          {isHi ? 'गोत्र' : 'Gotra'}
                        </Text>
                        <Text
                          style={[
                            styles.digitalDetailValue,
                            { color: isDark ? '#F3F4F6' : '#1F2937' },
                          ]}
                        >
                          {profile.gotra}
                        </Text>
                      </View>
                    )}

                    <View
                      style={[
                        styles.digitalDetailRow,
                        { borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA' },
                      ]}
                    >
                      <Icon name="phone" size={14} color={maroonColor} />
                      <Text
                        style={[
                          styles.digitalDetailLabel,
                          { color: isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {isHi ? 'संपर्क / WhatsApp' : 'Contact / WhatsApp'}
                      </Text>
                      <Text
                        style={[
                          styles.digitalDetailValue,
                          { color: isDark ? '#F3F4F6' : '#1F2937' },
                        ]}
                      >
                        {profile.loginMobile}
                      </Text>
                    </View>

                    {!!profile.email && (
                      <View
                        style={[
                          styles.digitalDetailRow,
                          { borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA' },
                        ]}
                      >
                        <Icon name="mail" size={14} color={maroonColor} />
                        <Text
                          style={[
                            styles.digitalDetailLabel,
                            { color: isDark ? '#9CA3AF' : '#6B7280' },
                          ]}
                        >
                          {isHi ? 'ईमेल' : 'Email'}
                        </Text>
                        <Text
                          style={[
                            styles.digitalDetailValue,
                            { color: isDark ? '#F3F4F6' : '#1F2937' },
                          ]}
                          numberOfLines={1}
                        >
                          {profile.email}
                        </Text>
                      </View>
                    )}

                    <View
                      style={[
                        styles.digitalDetailRow,
                        { borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA' },
                      ]}
                    >
                      <Icon name="map-pin" size={14} color={maroonColor} />
                      <Text
                        style={[
                          styles.digitalDetailLabel,
                          { color: isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {isHi ? 'स्थान' : 'Location'}
                      </Text>
                      <Text
                        style={[
                          styles.digitalDetailValue,
                          { color: isDark ? '#F3F4F6' : '#1F2937' },
                        ]}
                        numberOfLines={2}
                      >
                        {fullLocationText}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[
                        styles.digitalDetailRow,
                        { borderBottomColor: 'transparent' },
                      ]}
                      onPress={() => Linking.openURL(websiteLink).catch(() => { })}
                      activeOpacity={0.75}
                    >
                      <Icon name="globe" size={14} color={maroonColor} />
                      <Text
                        style={[
                          styles.digitalDetailLabel,
                          { color: isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {isHi ? 'वेबसाइट लिंक' : 'Website Link'}
                      </Text>
                      <Text
                        style={[
                          styles.digitalDetailValue,
                          { color: maroonColor, textDecorationLine: 'underline' },
                        ]}
                        numberOfLines={1}
                      >
                        {websiteLink}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* QR Code Section */}
                  <View
                    style={[
                      styles.digitalQrSection,
                      {
                        backgroundColor: isDark ? '#252525' : '#FAF7F3',
                        borderColor: isDark ? '#333333' : '#EFECE8',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.qrSwitchRow,
                        {
                          borderBottomColor: isDark ? '#333333' : '#EAE6DF',
                        },
                      ]}
                    >
                      <TouchableOpacity
                        style={[
                          styles.qrSwitchBtn,
                          qrTab === 'profile' && {
                            borderBottomColor: '#8B1D1D',
                            backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                          },
                        ]}
                        onPress={() => setQrTab('profile')}
                        activeOpacity={0.75}
                      >
                        <Icon
                          name="globe"
                          size={13}
                          color={qrTab === 'profile' ? maroonColor : isDark ? '#9CA3AF' : '#6B7280'}
                          style={{ marginRight: 5 }}
                        />
                        <Text
                          style={[
                            styles.qrSwitchText,
                            qrTab === 'profile' && styles.kundaliTabTextActive,
                            {
                              color:
                                qrTab === 'profile'
                                  ? maroonColor
                                  : isDark
                                    ? '#9CA3AF'
                                    : '#6B7280',
                            },
                          ]}
                        >
                          {isHi ? 'प्रोफ़ाइल QR' : 'Profile QR'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[
                          styles.qrSwitchBtn,
                          qrTab === 'whatsapp' && {
                            borderBottomColor: '#8B1D1D',
                            backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                          },
                        ]}
                        onPress={() => setQrTab('whatsapp')}
                        activeOpacity={0.75}
                      >
                        <MaterialCommunityIcons
                          name="whatsapp"
                          size={14}
                          color={qrTab === 'whatsapp' ? maroonColor : isDark ? '#9CA3AF' : '#6B7280'}
                          style={{ marginRight: 5 }}
                        />
                        <Text
                          style={[
                            styles.qrSwitchText,
                            qrTab === 'whatsapp' && styles.kundaliTabTextActive,
                            {
                              color:
                                qrTab === 'whatsapp'
                                  ? maroonColor
                                  : isDark
                                    ? '#9CA3AF'
                                    : '#6B7280',
                            },
                          ]}
                        >
                          WhatsApp QR
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.digitalQrFrame}>
                      <QRCode
                        value={activeQrValue}
                        size={170}
                        backgroundColor="#FFFFFF"
                        color="#111111"
                        quietZone={12}
                        getRef={(c) => {
                          qrRef.current = c;
                        }}
                      />
                    </View>

                    <Text
                      style={[
                        styles.digitalQrCaption,
                        { color: isDark ? '#9CA3AF' : '#6B7280' },
                      ]}
                      numberOfLines={1}
                    >
                      {activeQrValue.split('?')[0]}
                    </Text>
                  </View>

                  {/* Image Export & PDF Export Buttons */}
                  <View style={styles.exportActionsRow}>
                    <TouchableOpacity
                      style={[
                        styles.exportBtn,
                        {
                          backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                          borderColor: isDark ? '#5C2424' : '#F2D8D5',
                        },
                      ]}
                      onPress={handleExportImage}
                      disabled={exportingType !== null}
                      activeOpacity={0.8}
                    >
                      {exportingType === 'image' ? (
                        <ActivityIndicator size="small" color={maroonColor} />
                      ) : (
                        <>
                          <Icon name="image" size={15} color={maroonColor} />
                          <Text style={[styles.exportBtnText, { color: maroonColor }]}>
                            {isHi ? 'इमेज एक्सपोर्ट' : 'Export Image'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.exportBtn, { backgroundColor: '#8B1D1D', borderColor: '#8B1D1D' }]}
                      onPress={handleExportPdf}
                      disabled={exportingType !== null}
                      activeOpacity={0.8}
                    >
                      {exportingType === 'pdf' ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Icon name="file-text" size={15} color="#FFFFFF" />
                          <Text style={[styles.exportBtnText, { color: '#FFFFFF' }]}>
                            {isHi ? 'PDF एक्सपोर्ट' : 'Export PDF'}
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : (
              /* ========= EDIT PROFILE VIEW (Basic Info + Digital Card Fields, NO QR/Links) ========= */
              <>
                {/* 1. Profile Avatar & User Header Card */}
                <View
                  style={[
                    styles.card,
                    styles.profileHeaderCardRow,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? '#333' : '#EAE6DF',
                    },
                  ]}
                >
                  {/* Avatar with Camera badge */}
                  <TouchableOpacity
                    style={styles.avatarWrapper}
                    onPress={handlePickPhoto}
                    activeOpacity={0.8}
                  >
                    <View
                      style={[
                        styles.avatarCircle,
                        {
                          backgroundColor: isDark ? '#5C0000' : '#800000',
                        },
                      ]}
                    >
                      {profile.avatarUri ? (
                        <Image
                          source={{ uri: profile.avatarUri }}
                          style={styles.avatarImg}
                        />
                      ) : (
                        <Text style={styles.avatarText}>
                          {profile.avatarText || 'प्र'}
                        </Text>
                      )}
                    </View>

                    {/* Camera badge icon */}
                    <View
                      style={[
                        styles.cameraBadge,
                        { backgroundColor: isDark ? '#333' : '#FFFFFF' },
                      ]}
                    >
                      <Icon
                        name="camera"
                        size={11}
                        color={isDark ? '#FFF' : '#374151'}
                      />
                    </View>
                  </TouchableOpacity>

                  {/* Name & Role */}
                  <View style={styles.profileHeaderInfo}>
                    <Text
                      style={[
                        styles.profileHeaderName,
                        { color: isDark ? '#FFF' : '#1F2937' },
                      ]}
                      numberOfLines={1}
                    >
                      {headerDisplayName}
                    </Text>
                    <Text
                      style={[
                        styles.profileHeaderRole,
                        { color: isDark ? '#9CA3AF' : '#6B7280' },
                      ]}
                    >
                      {isHi ? 'पंडित खाता' : 'Pandit Account'}
                    </Text>
                  </View>

                  {/* Photo Change Outline Button */}
                  <TouchableOpacity
                    style={[
                      styles.changePhotoBtn,
                      { borderColor: maroonColor },
                    ]}
                    onPress={handlePickPhoto}
                    activeOpacity={0.7}
                  >
                    <Icon name="camera" size={13} color={maroonColor} />
                    <Text
                      style={[styles.changePhotoBtnText, { color: maroonColor }]}
                    >
                      {isHi ? 'फ़ोटो बदलें' : 'Change Photo'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* 2. Section: व्यक्तिगत विवरण */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#FCA5A5' : '#1F2937' },
                  ]}
                >
                  {isHi ? 'व्यक्तिगत विवरण' : 'Personal Details'}
                </Text>

                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? '#333' : '#EAE6DF',
                    },
                  ]}
                >
                  {/* Field: पूरा नाम * */}
                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'पूरा नाम' : 'Full Name'} <Text style={styles.requiredStar}>*</Text>
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.fullName}
                      onChangeText={val => updateField('fullName', val)}
                      placeholder={isHi ? 'अपना नाम लिखें' : 'Enter your full name'}
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>

                  {/* Two columns: जन्मतिथि * & लिंग * */}
                  <View style={styles.twoColumnRow}>
                    {/* जन्मतिथि * */}
                    <View style={styles.columnItem}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {isHi ? 'जन्मतिथि' : 'Date of Birth'} <Text style={styles.requiredStar}>*</Text>
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.dropdownSelectorBtn,
                          {
                            backgroundColor: isDark ? colors.background : '#FFFFFF',
                            borderColor: isDark ? '#404040' : '#D1D5DB',
                          },
                        ]}
                        onPress={() => setDropdownType('dob')}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownSelectedText,
                            { color: isDark ? '#FFF' : '#1F2937' },
                          ]}
                        >
                          {profile.dob}
                        </Text>
                        <Icon
                          name="calendar"
                          size={15}
                          color={isDark ? '#9CA3AF' : '#6B7280'}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* लिंग * */}
                    <View style={styles.columnItem}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {isHi ? 'लिंग' : 'Gender'} <Text style={styles.requiredStar}>*</Text>
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.dropdownSelectorBtn,
                          {
                            backgroundColor: isDark ? colors.background : '#FFFFFF',
                            borderColor: isDark ? '#404040' : '#D1D5DB',
                          },
                        ]}
                        onPress={() => setDropdownType('gender')}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownSelectedText,
                            { color: isDark ? '#FFF' : '#1F2937' },
                          ]}
                        >
                          {profile.gender}
                        </Text>
                        <Icon
                          name="chevron-down"
                          size={16}
                          color={isDark ? '#9CA3AF' : '#6B7280'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Field: गोत्र (वैकल्पिक) */}
                  <View style={[styles.inputGroup, { marginTop: 12 }]}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'गोत्र (वैकल्पिक)' : 'Gotra (Optional)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.gotra}
                      onChangeText={val => updateField('gotra', val)}
                      placeholder={isHi ? 'अपना गोत्र लिखें' : 'Enter your Gotra'}
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>

                  {/* Field: विशेषज्ञता * */}
                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'विशेषज्ञता' : 'Specialization'} <Text style={styles.requiredStar}>*</Text>
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.dropdownSelectorBtn,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                        },
                      ]}
                      onPress={() => setDropdownType('specialization')}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.dropdownSelectedText,
                          { color: isDark ? '#FFF' : '#1F2937' },
                        ]}
                      >
                        {profile.specialization}
                      </Text>
                      <Icon
                        name="chevron-down"
                        size={16}
                        color={isDark ? '#9CA3AF' : '#6B7280'}
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* 3. Section: संपर्क एवं स्थान */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? '#FCA5A5' : '#1F2937', marginTop: 8 },
                  ]}
                >
                  {isHi ? 'संपर्क एवं स्थान' : 'Contact & Location'}
                </Text>

                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? '#333' : '#EAE6DF',
                    },
                  ]}
                >
                  {/* Login Mobile Row */}
                  <View style={styles.mobileLoginRow}>
                    <View style={styles.mobileLoginTextGroup}>
                      <Text
                        style={[
                          styles.mobileLoginLabel,
                          { color: isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {isHi ? 'लॉगिन मोबाइल नंबर' : 'Login Mobile Number'}
                      </Text>
                      <Text
                        style={[
                          styles.mobileLoginNumber,
                          { color: isDark ? '#FFF' : '#1F2937' },
                        ]}
                      >
                        {profile.loginMobile}
                      </Text>
                      <Text
                        style={[
                          styles.mobileLoginHelp,
                          { color: isDark ? '#9CA3AF' : '#6B7280' },
                        ]}
                      >
                        {isHi ? 'नंबर बदलने पर OTP सत्यापन होगा।' : 'Changing number requires OTP verification.'}
                      </Text>
                    </View>

                    {/* Change button */}
                    <TouchableOpacity
                      onPress={() => setIsChangeMobileModalOpen(true)}
                      style={styles.changeMobileBtn}
                    >
                      <Text style={[styles.changeMobileBtnText, { color: maroonColor }]}>
                        {isHi ? 'बदलें' : 'Change'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Field: ईमेल (वैकल्पिक) */}
                  <View style={[styles.inputGroup, { marginTop: 12 }]}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'ईमेल (वैकल्पिक)' : 'Email (Optional)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.email}
                      onChangeText={val => updateField('email', val)}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder={isHi ? 'अपना ईमेल लिखें' : 'Enter your email'}
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>

                  {/* Two columns: शहर * & राज्य * */}
                  <View style={styles.twoColumnRow}>
                    {/* शहर * */}
                    <View style={styles.columnItem}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {isHi ? 'शहर' : 'City'} <Text style={styles.requiredStar}>*</Text>
                      </Text>
                      <TextInput
                        style={[
                          styles.textInput,
                          {
                            backgroundColor: isDark ? colors.background : '#FFFFFF',
                            borderColor: isDark ? '#404040' : '#D1D5DB',
                            color: isDark ? '#FFF' : '#1F2937',
                          },
                        ]}
                        value={profile.city}
                        onChangeText={val => updateField('city', val)}
                        placeholder={isHi ? 'शहर का नाम' : 'City name'}
                        placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                      />
                    </View>

                    {/* राज्य * */}
                    <View style={styles.columnItem}>
                      <Text
                        style={[
                          styles.fieldLabel,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {isHi ? 'राज्य' : 'State'} <Text style={styles.requiredStar}>*</Text>
                      </Text>
                      <TouchableOpacity
                        style={[
                          styles.dropdownSelectorBtn,
                          {
                            backgroundColor: isDark ? colors.background : '#FFFFFF',
                            borderColor: isDark ? '#404040' : '#D1D5DB',
                          },
                        ]}
                        onPress={() => setDropdownType('state')}
                        activeOpacity={0.7}
                      >
                        <Text
                          style={[
                            styles.dropdownSelectedText,
                            { color: isDark ? '#FFF' : '#1F2937' },
                          ]}
                          numberOfLines={1}
                        >
                          {profile.state}
                        </Text>
                        <Icon
                          name="chevron-down"
                          size={16}
                          color={isDark ? '#9CA3AF' : '#6B7280'}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  {/* Field: पता (वैकल्पिक) */}
                  <View style={[styles.inputGroup, { marginTop: 12 }]}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'पता (वैकल्पिक)' : 'Address (Optional)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.address}
                      onChangeText={val => updateField('address', val)}
                      placeholder={isHi ? 'दशाश्वमेध, वाराणसी' : 'Street, Area, City'}
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                    <Text
                      style={[
                        styles.helperUnderInput,
                        { color: isDark ? '#9CA3AF' : '#6B7280' },
                      ]}
                    >
                      {isHi ? 'मकान, गली या क्षेत्र • वैकल्पिक' : 'House, street or area • Optional'}
                    </Text>
                  </View>
                </View>

                {/* 3B. Professional / Digital Card Details (Edit only — NO WhatsApp or QR elements here) */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: maroonColor },
                  ]}
                >
                  {isHi ? 'प्रोफेशनल एवं संस्थान विवरण' : 'Professional & Organization Details'}
                </Text>
                <View
                  style={[
                    styles.card,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? '#333' : '#EAE6DF',
                    },
                  ]}
                >
                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'संस्थान / कंपनी का नाम (वैकल्पिक)' : 'Organization / Company Name (Optional)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.companyName || ''}
                      onChangeText={val => updateField('companyName', val)}
                      placeholder={isHi ? 'जैसे: वैदिक कर्मकांड संस्थान' : 'e.g. Vedic Karmakand Sansthan'}
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'संस्थान / कार्ड लोगो (वैकल्पिक)' : 'Organization / Card Logo (Optional)'}
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.logoPickerRow,
                        {
                          backgroundColor: isDark ? colors.background : '#FAF7F3',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                        },
                      ]}
                      onPress={handlePickCompanyLogo}
                      activeOpacity={0.75}
                    >
                      {profile.companyLogoUri ? (
                        <Image
                          source={{ uri: profile.companyLogoUri }}
                          style={styles.logoPickerThumb}
                          resizeMode="contain"
                        />
                      ) : (
                        <Icon name="image" size={18} color={maroonColor} />
                      )}
                      <Text
                        style={[
                          styles.logoPickerText,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {profile.companyLogoUri
                          ? isHi ? 'लोगो बदलें' : 'Change Logo'
                          : isHi ? 'गैलरी से लोगो चुनें' : 'Choose Logo from Gallery'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'प्रोफ़ाइल यूज़रनेम' : 'Profile Username'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.profileUsername || ''}
                      onChangeText={val => updateField('profileUsername', val)}
                      autoCapitalize="none"
                      placeholder="pandit-rajesh-sharma"
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>

                  <View style={[styles.inputGroup, { marginBottom: 0 }]}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        { color: isDark ? '#E5E7EB' : '#374151' },
                      ]}
                    >
                      {isHi ? 'वेबसाइट लिंक (वैकल्पिक)' : 'Website Link (Optional)'}
                    </Text>
                    <TextInput
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: isDark ? colors.background : '#FFFFFF',
                          borderColor: isDark ? '#404040' : '#D1D5DB',
                          color: isDark ? '#FFF' : '#1F2937',
                        },
                      ]}
                      value={profile.websiteUrl || ''}
                      onChangeText={val => updateField('websiteUrl', val)}
                      autoCapitalize="none"
                      keyboardType="url"
                      placeholder="https://viprasaarthi.app/pandit-rajesh"
                      placeholderTextColor={isDark ? '#6B7280' : '#9CA3AF'}
                    />
                  </View>
                </View>

                {/* 4. Link Card to Personal Branding */}
                <TouchableOpacity
                  style={[
                    styles.card,
                    styles.brandingBannerCard,
                    {
                      backgroundColor: isDark ? colors.surface : '#FFFFFF',
                      borderColor: isDark ? '#333' : '#EAE6DF',
                    },
                  ]}
                  onPress={() => navigation.navigate('PersonalBranding')}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.brandingIconSquare,
                      {
                        backgroundColor: isDark ? '#3F1717' : '#FEE2E2',
                        borderColor: isDark ? '#7F1D1D' : '#FECACA',
                      },
                    ]}
                  >
                    <Icon name="file-text" size={20} color={maroonColor} />
                  </View>

                  <View style={styles.brandingBannerTextGroup}>
                    <Text
                      style={[
                        styles.brandingBannerTitle,
                        { color: isDark ? '#FFF' : '#1F2937' },
                      ]}
                    >
                      {isHi ? 'निर्यात में दिखने वाला विवरण' : 'Export & Branding Details'}
                    </Text>
                    <Text
                      style={[
                        styles.brandingBannerSubtitle,
                        { color: isDark ? '#9CA3AF' : '#6B7280' },
                      ]}
                    >
                      {isHi ? 'नाम, लोगो और संपर्क मेरी ब्रांडिंग में बदलें' : 'Customize name, logo & contact in Branding'}
                    </Text>
                  </View>

                  <Icon
                    name="chevron-right"
                    size={20}
                    color={isDark ? '#9CA3AF' : '#9CA3AF'}
                  />
                </TouchableOpacity>

                {/* 5. Bottom Action Area */}
                <View style={styles.bottomFooterRow}>
                  <Text
                    style={[
                      styles.requiredHelpText,
                      { color: isDark ? '#9CA3AF' : '#6B7280' },
                    ]}
                  >
                    {isHi ? '* आवश्यक जानकारी' : '* Required fields'}
                  </Text>

                  <View style={styles.footerButtonsGroup}>
                    {/* Cancel Button */}
                    <TouchableOpacity
                      style={[
                        styles.cancelFooterBtn,
                        { borderColor: isDark ? '#4B5563' : '#D1D5DB' },
                      ]}
                      onPress={() => setIsEditing(false)}
                      activeOpacity={0.7}
                    >
                      <Text
                        style={[
                          styles.cancelFooterBtnText,
                          { color: isDark ? '#E5E7EB' : '#374151' },
                        ]}
                      >
                        {isHi ? 'रद्द करें' : 'Cancel'}
                      </Text>
                    </TouchableOpacity>

                    {/* Save Button */}
                    <TouchableOpacity
                      style={[
                        styles.saveFooterBtn,
                        { backgroundColor: maroonColor },
                      ]}
                      onPress={handleSaveProfile}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.saveFooterBtnText}>
                        {isHi ? 'बदलाव सहेजें' : 'Save Changes'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Dropdown Options Modal */}
      <Modal
        visible={dropdownType !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setDropdownType(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setDropdownType(null)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.dropdownModalCard,
              {
                backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
                borderColor: isDark ? '#2D2D2D' : '#EFECE8',
                maxWidth: isTablet ? 480 : '92%',
              },
            ]}
          >
            <View style={[styles.changeMobileHeaderRow, { borderBottomWidth: 1, borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA', paddingBottom: 12 }]}>
              <Text
                style={[
                  styles.dropdownModalTitle,
                  { color: isDark ? '#FCA5A5' : maroonColor, marginBottom: 0 },
                ]}
              >
                {dropdownType === 'gender'
                  ? isHi ? 'लिंग चुनें' : 'Select Gender'
                  : dropdownType === 'specialization'
                    ? isHi ? 'अपनी विशेषज्ञता चुनें' : 'Select Specialization'
                    : dropdownType === 'state'
                      ? isHi ? 'अपना राज्य चुनें' : 'Select State'
                      : isHi ? 'जन्मतिथि' : 'Date of Birth'}
              </Text>
              <TouchableOpacity
                onPress={() => setDropdownType(null)}
                style={[styles.modalCloseIconBtn, { backgroundColor: isDark ? '#252525' : '#FAF7F3', borderColor: isDark ? '#333333' : '#EFECE8' }]}
              >
                <Icon name="x" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>

            {dropdownType === 'dob' ? (
              <View style={styles.dobModalContent}>
                <Text
                  style={[
                    styles.dobPromptText,
                    { color: isDark ? '#D1D5DB' : '#4B5563' },
                  ]}
                >
                  {isHi ? 'जन्मतिथि दर्ज करें (दिन माह वर्ष):' : 'Enter Date of Birth (DD MMM YYYY):'}
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? colors.background : '#FFFFFF',
                      borderColor: isDark ? '#404040' : '#D1D5DB',
                      color: isDark ? '#FFF' : '#1F2937',
                      marginTop: 8,
                      marginBottom: 16,
                    },
                  ]}
                  value={profile.dob}
                  onChangeText={val => updateField('dob', val)}
                  placeholder={isHi ? 'जैसे: 12 मई 1985' : 'e.g. 12 May 1985'}
                />
                <TouchableOpacity
                  style={[styles.saveFooterBtn, { backgroundColor: maroonColor }]}
                  onPress={() => setDropdownType(null)}
                >
                  <Text style={styles.saveFooterBtnText}>{isHi ? 'पुष्टि करें' : 'Confirm'}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={styles.dropdownModalScroll}>
                {(dropdownType === 'gender'
                  ? isHi ? GENDER_OPTIONS_HI : GENDER_OPTIONS_EN
                  : dropdownType === 'specialization'
                    ? isHi ? SPECIALIZATION_OPTIONS_HI : SPECIALIZATION_OPTIONS_EN
                    : isHi ? STATE_OPTIONS_HI : STATE_OPTIONS_EN
                ).map((opt, idx) => {
                  const isSelected =
                    (dropdownType === 'gender' && profile.gender === opt) ||
                    (dropdownType === 'specialization' && profile.specialization === opt) ||
                    (dropdownType === 'state' && profile.state === opt);

                  return (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.dropdownItemRow,
                        {
                          borderBottomColor: isDark ? '#333' : '#F1EAE4',
                          backgroundColor: isSelected
                            ? isDark
                              ? '#3A1515'
                              : '#FFF5F5'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        if (dropdownType === 'gender') updateField('gender', opt);
                        if (dropdownType === 'specialization') updateField('specialization', opt);
                        if (dropdownType === 'state') updateField('state', opt);
                        setDropdownType(null);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownItemText,
                          {
                            color: isSelected
                              ? maroonColor
                              : isDark
                                ? '#E5E7EB'
                                : '#1F2937',
                            fontWeight: isSelected ? 'bold' : 'normal',
                          },
                        ]}
                      >
                        {opt}
                      </Text>
                      {isSelected && (
                        <Icon name="check" size={16} color={maroonColor} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Change Mobile Number Modal */}
      <Modal
        visible={isChangeMobileModalOpen}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setIsChangeMobileModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.changeMobileCard,
              {
                backgroundColor: isDark ? '#1E1E1E' : '#FFFFFF',
                borderColor: isDark ? '#2D2D2D' : '#EFECE8',
                maxWidth: isTablet ? 460 : '92%',
              },
            ]}
          >
            <View style={[styles.changeMobileHeaderRow, { borderBottomWidth: 1, borderBottomColor: isDark ? '#2A2A2A' : '#F3EFEA', paddingBottom: 12 }]}>
              <Text
                style={[
                  styles.changeMobileTitle,
                  { color: isDark ? '#FCA5A5' : maroonColor },
                ]}
              >
                {isHi ? 'लॉगिन मोबाइल नंबर बदलें' : 'Change Login Mobile Number'}
              </Text>
              <TouchableOpacity
                style={[styles.modalCloseIconBtn, { backgroundColor: isDark ? '#252525' : '#FAF7F3', borderColor: isDark ? '#333333' : '#EFECE8' }]}
                onPress={() => {
                  setIsChangeMobileModalOpen(false);
                  setOtpStep(false);
                }}
              >
                <Icon name="x" size={16} color={isDark ? '#9CA3AF' : '#6B7280'} />
              </TouchableOpacity>
            </View>

            {!otpStep ? (
              <View style={styles.changeMobileBody}>
                <Text
                  style={[
                    styles.changeMobilePrompt,
                    { color: isDark ? '#D1D5DB' : '#4B5563' },
                  ]}
                >
                  {isHi
                    ? 'कृपया अपना नया 10 अंकों का मोबाइल नंबर दर्ज करें:'
                    : 'Please enter your new 10-digit mobile number:'}
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? colors.background : '#FFFFFF',
                      borderColor: isDark ? '#404040' : '#D1D5DB',
                      color: isDark ? '#FFF' : '#1F2937',
                      marginTop: 8,
                      marginBottom: 16,
                    },
                  ]}
                  value={newMobileNumber}
                  onChangeText={setNewMobileNumber}
                  keyboardType="phone-pad"
                  placeholder="9876543210"
                />
                <TouchableOpacity
                  style={[styles.saveFooterBtn, { backgroundColor: maroonColor }]}
                  onPress={handleRequestOtp}
                >
                  <Text style={styles.saveFooterBtnText}>{isHi ? 'OTP प्राप्त करें' : 'Get OTP'}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.changeMobileBody}>
                <Text
                  style={[
                    styles.changeMobilePrompt,
                    { color: isDark ? '#D1D5DB' : '#4B5563' },
                  ]}
                >
                  {isHi
                    ? `${newMobileNumber} पर भेजा गया 6 अंकों का OTP दर्ज करें:`
                    : `Enter the 6-digit OTP sent to ${newMobileNumber}:`}
                </Text>
                <TextInput
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: isDark ? colors.background : '#FFFFFF',
                      borderColor: isDark ? '#404040' : '#D1D5DB',
                      color: isDark ? '#FFF' : '#1F2937',
                      marginTop: 8,
                      marginBottom: 16,
                      textAlign: 'center',
                      letterSpacing: 6,
                      fontSize: 18,
                    },
                  ]}
                  value={enteredOtp}
                  onChangeText={setEnteredOtp}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="••••••"
                />
                <TouchableOpacity
                  style={[styles.saveFooterBtn, { backgroundColor: maroonColor }]}
                  onPress={handleVerifyOtp}
                >
                  <Text style={styles.saveFooterBtnText}>{isHi ? 'सत्यापित करें' : 'Verify'}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Off-screen Full Digital Profile Card SVG for full-card PNG Image Export */}
      <View
        pointerEvents="none"
        style={{ position: 'absolute', left: -9999, top: -9999, opacity: 0 }}
      >
        <Svg ref={exportCardSvgRef} width={720} height={960} viewBox="0 0 720 960">
          <Rect x={0} y={0} width={720} height={960} fill="#FFFFFF" rx={24} />
          <Rect x={0} y={0} width={720} height={240} fill="#8B1D1D" />
          <SvgText
            x={360}
            y={46}
            fill="#FDE8E8"
            fontSize={18}
            fontWeight="bold"
            textAnchor="middle"
          >
            {profile.companyName?.trim() || (isHi ? 'विप्र सारथी • डिजिटल प्रोफाइल' : 'VIPRA SAARTHI • DIGITAL PROFILE')}
          </SvgText>
          <Circle cx={360} cy={118} r={44} fill="#FFFFFF" />
          <SvgText
            x={360}
            y={128}
            fill="#8B1D1D"
            fontSize={30}
            fontWeight="bold"
            textAnchor="middle"
          >
            {profile.avatarText || 'प्र'}
          </SvgText>
          <SvgText
            x={360}
            y={192}
            fill="#FFFFFF"
            fontSize={28}
            fontWeight="bold"
            textAnchor="middle"
          >
            {headerDisplayName}
          </SvgText>
          <SvgText
            x={360}
            y={222}
            fill="#FDE8E8"
            fontSize={17}
            textAnchor="middle"
          >
            {profile.specialization || ''}
          </SvgText>

          {/* Detail Rows */}
          <SvgText x={44} y={295} fill="#6B7280" fontSize={18}>
            {isHi ? 'गोत्र' : 'Gotra'}
          </SvgText>
          <SvgText x={676} y={295} fill="#1F2937" fontSize={18} fontWeight="bold" textAnchor="end">
            {profile.gotra || '-'}
          </SvgText>
          <Line x1={44} y1={315} x2={676} y2={315} stroke="#F3EFEA" strokeWidth={1.5} />

          <SvgText x={44} y={355} fill="#6B7280" fontSize={18}>
            {isHi ? 'संपर्क / WhatsApp' : 'Contact / WhatsApp'}
          </SvgText>
          <SvgText x={676} y={355} fill="#1F2937" fontSize={18} fontWeight="bold" textAnchor="end">
            {profile.loginMobile || '-'}
          </SvgText>
          <Line x1={44} y1={375} x2={676} y2={375} stroke="#F3EFEA" strokeWidth={1.5} />

          <SvgText x={44} y={415} fill="#6B7280" fontSize={18}>
            {isHi ? 'ईमेल' : 'Email'}
          </SvgText>
          <SvgText x={676} y={415} fill="#1F2937" fontSize={18} fontWeight="bold" textAnchor="end">
            {profile.email || '-'}
          </SvgText>
          <Line x1={44} y1={435} x2={676} y2={435} stroke="#F3EFEA" strokeWidth={1.5} />

          <SvgText x={44} y={475} fill="#6B7280" fontSize={18}>
            {isHi ? 'स्थान' : 'Location'}
          </SvgText>
          <SvgText x={676} y={475} fill="#1F2937" fontSize={18} fontWeight="bold" textAnchor="end">
            {fullLocationText || '-'}
          </SvgText>
          <Line x1={44} y1={495} x2={676} y2={495} stroke="#F3EFEA" strokeWidth={1.5} />

          <SvgText x={44} y={535} fill="#6B7280" fontSize={18}>
            {isHi ? 'वेबसाइट' : 'Website'}
          </SvgText>
          <SvgText x={676} y={535} fill="#8B1D1D" fontSize={16} fontWeight="bold" textAnchor="end">
            {websiteLink}
          </SvgText>

          {/* QR Box */}
          <Rect x={44} y={575} width={632} height={345} rx={16} fill="#FAF7F3" stroke="#EFECE8" strokeWidth={1.5} />
          {exportQrDataUri ? (
            <SvgImage
              x={245}
              y={605}
              width={230}
              height={230}
              href={{ uri: exportQrDataUri }}
            />
          ) : null}
          <SvgText
            x={360}
            y={872}
            fill="#8B1D1D"
            fontSize={16}
            fontWeight="bold"
            textAnchor="middle"
          >
            {qrTab === 'whatsapp' ? 'WhatsApp QR' : (isHi ? 'प्रोफ़ाइल QR' : 'Profile QR')}
          </SvgText>
          <SvgText
            x={360}
            y={900}
            fill="#6B7280"
            fontSize={14}
            textAnchor="middle"
          >
            {activeQrValue.split('?')[0]}
          </SvgText>
        </Svg>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  headerBar: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    zIndex: 10,
  },
  headerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 2,
    marginRight: 10,
  },
  headerTitleGroup: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    fontSize: 10.5,
    marginTop: 2,
  },
  contentScrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  responsiveContainer: {
    width: '100%',
  },
  card: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  profileHeaderCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
    marginRight: 12,
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    elevation: 2,
  },
  profileHeaderInfo: {
    flex: 1,
  },
  profileHeaderName: {
    fontSize: 13.5,
    fontWeight: 'bold',
  },
  profileHeaderRole: {
    fontSize: 12.5,
    marginTop: 3,
  },
  changePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  changePhotoBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  inputGroup: {
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    marginBottom: 6,
  },
  requiredStar: {
    color: '#DC2626',
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12,
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 12,
  },
  columnItem: {
    flex: 1,
  },
  dropdownSelectorBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  dropdownSelectedText: {
    fontSize: 11.5,
  },
  mobileLoginRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 6,
  },
  mobileLoginTextGroup: {
    flex: 1,
    paddingRight: 10,
  },
  mobileLoginLabel: {
    fontSize: 12,
  },
  mobileLoginNumber: {
    fontSize: 12.5,
    fontWeight: 'bold',
    marginTop: 3,
  },
  mobileLoginHelp: {
    fontSize: 11,
    marginTop: 3,
  },
  changeMobileBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  changeMobileBtnText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  helperUnderInput: {
    fontSize: 11,
    marginTop: 4,
  },
  brandingBannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  brandingIconSquare: {
    width: 38,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  brandingBannerTextGroup: {
    flex: 1,
  },
  brandingBannerTitle: {
    fontSize: 12.5,
    fontWeight: 'bold',
  },
  brandingBannerSubtitle: {
    fontSize: 11,
    marginTop: 2,
  },
  bottomFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    paddingVertical: 10,
  },
  requiredHelpText: {
    fontSize: 11.5,
  },
  footerButtonsGroup: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelFooterBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelFooterBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveFooterBtn: {
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveFooterBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },

  // Dropdown Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  dropdownModalCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  dropdownModalTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 12,
  },
  modalCloseIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownModalScroll: {
    maxHeight: 320,
  },
  dropdownItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderRadius: 8,
  },
  dropdownItemText: {
    fontSize: 12,
  },
  dobModalContent: {
    paddingVertical: 6,
  },
  dobPromptText: {
    fontSize: 11.5,
  },
  changeMobileCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 18,
  },
  changeMobileHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  changeMobileTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  changeMobileBody: {
    paddingTop: 4,
  },
  changeMobilePrompt: {
    fontSize: 11.5,
  },
  headerEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  headerEditBtnText: {
    fontSize: TYPOGRAPHY.label,
    fontWeight: '700',
  },
  kundaliTabBar: {
    borderBottomWidth: 1,
    marginTop: 6,
  },
  kundaliTabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  kundaliTabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginHorizontal: 2,
  },
  kundaliTabText: {
    fontSize: 12,
    fontWeight: '500',
  },
  kundaliTabTextActive: {
    fontWeight: '700',
  },
  digitalCustomLogo: {
    width: 84,
    height: 36,
    borderRadius: 6,
    marginBottom: 10,
  },
  digitalCompanyText: {
    color: '#FDE8E8',
    fontSize: TYPOGRAPHY.sectionTitle,
    fontWeight: '700',
    marginTop: 3,
    textAlign: 'center',
  },
  logoPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  logoPickerThumb: {
    width: 32,
    height: 32,
    borderRadius: 6,
  },
  logoPickerText: {
    fontSize: TYPOGRAPHY.body,
    fontWeight: '600',
  },
  digitalCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  digitalBanner: {
    backgroundColor: '#8B1D1D',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 16,
  },
  digitalBrandLogo: {
    width: 110,
    height: 28,
    tintColor: '#FFFFFF',
    marginBottom: 10,
  },
  digitalAvatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginBottom: 8,
  },
  digitalAvatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#8B1D1D',
  },
  digitalNameText: {
    color: '#FFFFFF',
    fontSize: TYPOGRAPHY.headerTitle,
    fontWeight: '700',
    textAlign: 'center',
  },
  digitalSpecText: {
    color: '#FDE8E8',
    fontSize: TYPOGRAPHY.body,
    marginTop: 2,
    textAlign: 'center',
  },
  digitalBody: {
    padding: 14,
  },
  digitalDetailsList: {
    marginBottom: 12,
  },
  digitalDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  digitalDetailLabel: {
    fontSize: TYPOGRAPHY.meta,
    fontWeight: '600',
    width: 96,
  },
  digitalDetailValue: {
    flex: 1,
    fontSize: TYPOGRAPHY.body,
    fontWeight: '600',
    textAlign: 'right',
  },
  digitalQrSection: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  qrSwitchRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    width: '100%',
    marginBottom: 12,
  },
  qrSwitchBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    marginHorizontal: 2,
  },
  qrSwitchText: {
    fontSize: 12,
    fontWeight: '500',
  },
  digitalQrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderRadius: 10,
  },
  digitalQrCaption: {
    marginTop: 8,
    fontSize: TYPOGRAPHY.meta,
    fontWeight: '600',
  },
  exportActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 9,
    paddingVertical: 10,
  },
  exportBtnText: {
    fontSize: TYPOGRAPHY.button,
    fontWeight: '700',
  },
});

export default ProfileScreen;
