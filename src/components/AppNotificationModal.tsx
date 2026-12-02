import React, { useEffect, useState, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Feather as Icon } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { AppNotify, NotifyPayload, NotifyType } from '../utils/appNotify';

const PRIMARY_MAROON = '#8B1D1D';

export const AppNotificationModal: React.FC = () => {
  const { isDark } = useTheme();
  const [visible, setVisible] = useState(false);
  const [payload, setPayload] = useState<NotifyPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hideModal = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setVisible(false);
  };

  useEffect(() => {
    AppNotify.register((nextPayload: NotifyPayload) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      setPayload(nextPayload);
      setVisible(true);

      const autoDuration =
        nextPayload.duration ?? (nextPayload.type === 'error' ? 4500 : 3200);
      if (autoDuration > 0) {
        timerRef.current = setTimeout(() => {
          setVisible(false);
          timerRef.current = null;
        }, autoDuration);
      }
    });

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      AppNotify.unregister();
    };
  }, []);

  if (!payload) return null;

  const type: NotifyType = payload.type || 'info';

  // Flat Maroon & White Theme Tokens (Zero elevation / shadows)
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';
  const accentMaroon = isDark ? '#FCA5A5' : PRIMARY_MAROON;

  const getTypeMeta = () => {
    switch (type) {
      case 'success':
        return {
          icon: 'check-circle' as const,
          color: isDark ? '#34D399' : '#15803D',
          badgeBg: isDark ? '#122920' : '#ECFDF5',
          badgeBorder: isDark ? '#1F4D3A' : '#BBF7D0',
        };
      case 'error':
        return {
          icon: 'alert-circle' as const,
          color: isDark ? '#F87171' : '#B91C1C',
          badgeBg: isDark ? '#2B1616' : '#FEF2F2',
          badgeBorder: isDark ? '#5C2424' : '#FECACA',
        };
      case 'warning':
        return {
          icon: 'alert-triangle' as const,
          color: isDark ? '#FBBF24' : '#B45309',
          badgeBg: isDark ? '#2D2312' : '#FFFBEB',
          badgeBorder: isDark ? '#5C461E' : '#FDE68A',
        };
      case 'info':
      default:
        return {
          icon: 'info' as const,
          color: accentMaroon,
          badgeBg: isDark ? '#2B1B1B' : '#FFF0ED',
          badgeBorder: isDark ? '#5C2424' : '#F2D8D5',
        };
    }
  };

  const meta = getTypeMeta();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={hideModal}
    >
      <TouchableWithoutFeedback onPress={hideModal}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: cardBg,
                  borderColor: borderCol,
                },
              ]}
            >
              <View style={styles.topRow}>
                <View
                  style={[
                    styles.iconBadge,
                    {
                      backgroundColor: meta.badgeBg,
                      borderColor: meta.badgeBorder,
                    },
                  ]}
                >
                  <Icon name={meta.icon} size={18} color={meta.color} />
                </View>

                <View style={styles.textCol}>
                  <Text style={[styles.titleText, { color: textPrimary }]}>
                    {payload.text1}
                  </Text>
                  {Boolean(payload.text2 && payload.text2.trim()) && (
                    <Text style={[styles.messageText, { color: textMuted }]}>
                      {payload.text2}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  onPress={hideModal}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                >
                  <Icon name="x" size={16} color={textMuted} />
                </TouchableOpacity>
              </View>

              <View style={[styles.footerRow, { borderTopColor: borderCol }]}>
                <TouchableOpacity
                  style={[styles.okBtn, { backgroundColor: PRIMARY_MAROON }]}
                  onPress={hideModal}
                  activeOpacity={0.8}
                >
                  <Text style={styles.okBtnText}>ठीक है</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textCol: {
    flex: 1,
    paddingTop: 1,
  },
  titleText: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  messageText: {
    fontSize: 11.5,
    marginTop: 4,
    lineHeight: 16,
  },
  closeBtn: {
    padding: 2,
    marginLeft: 6,
  },
  footerRow: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  okBtn: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 6,
  },
  okBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
});
