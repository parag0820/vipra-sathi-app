import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Share,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Feather as Icon, MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';

const PRIMARY_MAROON = '#8B1D1D';
const WHATSAPP_GREEN = '#25D366';

export function buildWhatsAppLink(rawPhone: string, prefillText = ''): string {
  // Strip all non-digit characters (+, spaces, hyphens)
  let digits = String(rawPhone || '').replace(/\D/g, '');

  // Normalize 10-digit Indian mobile numbers to include country code 91
  if (digits.length === 10) {
    digits = `91${digits}`;
  }

  // Must be at least country code + subscriber number
  if (digits.length < 11) return '';

  const baseUrl = `https://wa.me/${digits}`;
  return prefillText
    ? `${baseUrl}?text=${encodeURIComponent(prefillText)}`
    : baseUrl;
}

export function buildProfileLink(rawUsername: string, fallbackName = 'panditji'): string {
  const clean = (rawUsername || fallbackName)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const handle = clean || 'panditji';
  return `https://viprasaarthi.app/${handle}`;
}

interface WhatsAppQrCardProps {
  panditName?: string;
  initialMobile?: string;
  initialUsername?: string;
  onMobileChange?: (mobile: string) => void;
  onUsernameChange?: (username: string) => void;
}

type QrMode = 'whatsapp' | 'profile';

export const WhatsAppQrCard: React.FC<WhatsAppQrCardProps> = ({
  panditName = 'Pandit Ji',
  initialMobile = '',
  initialUsername = '',
  onMobileChange,
  onUsernameChange,
}) => {
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const [mode, setMode] = useState<QrMode>('whatsapp');
  const [mobile, setMobile] = useState(initialMobile);
  const [username, setUsername] = useState(initialUsername);
  const qrRef = useRef<any>(null);

  useEffect(() => {
    setMobile(initialMobile);
  }, [initialMobile]);

  useEffect(() => {
    setUsername(initialUsername);
  }, [initialUsername]);

  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const borderCol = isDark ? '#333333' : '#EAE6DF';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const textPrimary = isDark ? '#F3F4F6' : '#1F2937';
  const textMuted = isDark ? '#9CA3AF' : '#6B7280';

  const waUrl = buildWhatsAppLink(
    mobile,
    `Namaste ${panditName}, I connected via Vipra Saarthi.`,
  );
  const profileUrl = buildProfileLink(username, panditName);
  const activeUrl = mode === 'whatsapp' ? waUrl : profileUrl;

  const handleMobileInput = (val: string) => {
    setMobile(val);
    onMobileChange?.(val);
  };

  const handleUsernameInput = (val: string) => {
    setUsername(val);
    onUsernameChange?.(val);
  };

  const handleShareQr = () => {
    if (!qrRef.current || !activeUrl) return;
    qrRef.current.toDataURL(async (base64Data: string) => {
      try {
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          const safeTitle =
            mode === 'whatsapp' ? 'WhatsApp QR Code' : 'Profile QR Code';
          const html = `
            <html>
              <body style="font-family: sans-serif; text-align: center; padding: 36px;">
                <h2 style="color: #8B1D1D; margin-bottom: 6px;">${panditName}</h2>
                <p style="color: #555; margin-bottom: 24px;">${safeTitle}</p>
                <img src="data:image/png;base64,${base64Data}" style="width: 260px; height: 260px; border: 1px solid #EAE6DF; padding: 12px; border-radius: 12px;" />
                <p style="color: #333; margin-top: 20px; font-size: 13px;">${activeUrl.split('?')[0]}</p>
              </body>
            </html>
          `;
          const { uri } = await Print.printToFileAsync({ html });
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            UTI: '.pdf',
            dialogTitle: safeTitle,
          });
          return;
        }
        await Share.share({
          title: mode === 'whatsapp' ? 'WhatsApp QR Code' : 'Profile QR Code',
          message:
            mode === 'whatsapp'
              ? `Scan or open WhatsApp chat: ${activeUrl}`
              : `View ${panditName} profile: ${activeUrl}`,
        });
      } catch {
        // User dismissed share sheet
      }
    });
  };

  return (
    <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
      {/* Two-Tab Toggle: WhatsApp QR vs Profile QR */}
      <View style={[styles.tabRow, { backgroundColor: subtleBg, borderColor: borderCol }]}>
        <TouchableOpacity
          style={[
            styles.tabBtn,
            mode === 'whatsapp' && { backgroundColor: PRIMARY_MAROON },
          ]}
          onPress={() => setMode('whatsapp')}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons
            name="whatsapp"
            size={15}
            color={mode === 'whatsapp' ? '#FFFFFF' : textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: mode === 'whatsapp' ? '#FFFFFF' : textMuted },
            ]}
          >
            {isHi ? 'WhatsApp QR' : 'WhatsApp QR'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabBtn,
            mode === 'profile' && { backgroundColor: PRIMARY_MAROON },
          ]}
          onPress={() => setMode('profile')}
          activeOpacity={0.8}
        >
          <Icon
            name="user"
            size={14}
            color={mode === 'profile' ? '#FFFFFF' : textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: mode === 'profile' ? '#FFFFFF' : textMuted },
            ]}
          >
            {isHi ? 'प्रोफ़ाइल QR' : 'Profile QR'}
          </Text>
        </TouchableOpacity>
      </View>

      {mode === 'whatsapp' ? (
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: textPrimary }]}>
            {isHi ? 'WhatsApp मोबाइल नंबर' : 'WhatsApp Mobile Number'}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#121212' : '#FFFFFF',
                borderColor: borderCol,
                color: textPrimary,
              },
            ]}
            value={mobile}
            onChangeText={handleMobileInput}
            placeholder={isHi ? '10 अंकों का मोबाइल नंबर दर्ज करें' : 'Enter 10-digit mobile number'}
            placeholderTextColor={textMuted}
            keyboardType="phone-pad"
            maxLength={15}
          />
        </View>
      ) : (
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: textPrimary }]}>
            {isHi ? 'विज़िटिंग कार्ड यूज़रनेम' : 'Profile Card Username'}
          </Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: isDark ? '#121212' : '#FFFFFF',
                borderColor: borderCol,
                color: textPrimary,
              },
            ]}
            value={username}
            onChangeText={handleUsernameInput}
            placeholder="pandit-rajesh-sharma"
            placeholderTextColor={textMuted}
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>
      )}

      {activeUrl ? (
        <View style={styles.qrContainer}>
          {/* Always keep white background + quietZone for reliable scanning in dark mode */}
          <View style={[styles.qrFrame, { borderColor: borderCol }]}>
            <QRCode
              value={activeUrl}
              size={188}
              backgroundColor="#FFFFFF"
              color="#111111"
              quietZone={12}
              getRef={(c) => {
                qrRef.current = c;
              }}
            />
          </View>

          <Text style={[styles.caption, { color: textMuted }]}>
            {mode === 'whatsapp'
              ? isHi
                ? 'सीधे WhatsApp चैट खोलने के लिए स्कैन करें'
                : 'Scan to open direct WhatsApp chat'
              : isHi
              ? 'कॉल, WhatsApp और पूजा बुकिंग हेतु स्कैन करें'
              : 'Scan for Call, WhatsApp & Puja Booking'}
          </Text>

          <Text style={[styles.urlPreview, { color: accentColor }]} numberOfLines={1}>
            {mode === 'whatsapp' ? activeUrl.split('?')[0] : activeUrl}
          </Text>

          <TouchableOpacity
            style={[
              styles.shareButton,
              { backgroundColor: mode === 'whatsapp' ? WHATSAPP_GREEN : PRIMARY_MAROON },
            ]}
            onPress={handleShareQr}
            activeOpacity={0.85}
          >
            <Icon name="share-2" size={15} color="#FFFFFF" />
            <Text style={styles.shareButtonText}>
              {mode === 'whatsapp'
                ? isHi
                  ? 'WhatsApp QR शेयर / सेव करें'
                  : 'Share / Save WhatsApp QR'
                : isHi
                ? 'प्रोफ़ाइल QR शेयर / सेव करें'
                : 'Share / Save Profile QR'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={[styles.hintBox, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <MaterialCommunityIcons name="qrcode-scan" size={18} color={textMuted} />
          <Text style={[styles.hint, { color: textMuted }]}>
            {isHi
              ? 'WhatsApp QR कोड बनाने के लिए 10 अंकों का मान्य मोबाइल नंबर दर्ज करें।'
              : 'Enter a valid 10-digit mobile number to generate the WhatsApp QR code.'}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  tabRow: {
    flexDirection: 'row',
    borderRadius: 9,
    borderWidth: 1,
    padding: 3,
    gap: 4,
    marginBottom: 12,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 7,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  qrContainer: {
    alignItems: 'center',
    marginTop: 16,
  },
  qrFrame: {
    backgroundColor: '#FFFFFF',
    padding: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  caption: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  urlPreview: {
    marginTop: 3,
    fontSize: 11.5,
    fontWeight: '700',
  },
  shareButton: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
  },
  shareButtonText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  hintBox: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  hint: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
});

export default WhatsAppQrCard;
