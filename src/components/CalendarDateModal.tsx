import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { Feather as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';

const PRIMARY_MAROON = '#8B1D1D';

interface CalendarDateModalProps {
  visible: boolean;
  date?: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  title?: string;
  onConfirm: (date: Date) => void;
  onCancel: () => void;
}

const toYmd = (d: Date): string => {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const CalendarDateModal: React.FC<CalendarDateModalProps> = ({
  visible,
  date,
  minimumDate,
  maximumDate,
  title,
  onConfirm,
  onCancel,
}) => {
  const { isDark } = useTheme();
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const initialDate = date && !Number.isNaN(date.getTime()) ? date : new Date();
  const [selectedYmd, setSelectedYmd] = useState<string>(toYmd(initialDate));
  const [currentMonthYmd, setCurrentMonthYmd] = useState<string>(toYmd(initialDate));

  useEffect(() => {
    if (visible) {
      const target = date && !Number.isNaN(date.getTime()) ? date : new Date();
      const ymd = toYmd(target);
      setSelectedYmd(ymd);
      setCurrentMonthYmd(ymd);
    }
  }, [visible, date]);

  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#FAF7F3';
  const roseBg = isDark ? '#2B1B1B' : '#FFF0ED';
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;

  const currentYear = Number(currentMonthYmd.slice(0, 4)) || new Date().getFullYear();

  const shiftYear = (delta: number) => {
    const parts = currentMonthYmd.split('-');
    const nextYear = Math.max(1900, Math.min(2100, Number(parts[0]) + delta));
    const nextYmd = `${nextYear}-${parts[1]}-${parts[2]}`;
    setCurrentMonthYmd(nextYmd);
  };

  const handleDayPress = (day: DateData) => {
    setSelectedYmd(day.dateString);
    setCurrentMonthYmd(day.dateString);
  };

  const handleConfirm = () => {
    const [y, m, d] = selectedYmd.split('-').map(Number);
    const chosen = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
    onConfirm(chosen);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: cardBg, borderColor: borderCol },
              ]}
            >
              {/* Header */}
              <View style={[styles.headerRow, { borderBottomColor: borderCol }]}>
                <View style={styles.headerTitleWrap}>
                  <Icon name="calendar" size={16} color={accentColor} />
                  <Text style={[styles.headerTitle, { color: textPrimary }]}>
                    {title || (isHi ? 'तिथि चुनें' : 'Select Date')}
                  </Text>
                </View>

                {/* Quick Year Switcher for easy birth year / long-range navigation */}
                <View style={[styles.yearPill, { backgroundColor: subtleBg, borderColor: borderCol }]}>
                  <TouchableOpacity
                    onPress={() => shiftYear(-1)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.yearArrowBtn}
                  >
                    <Icon name="chevron-left" size={14} color={accentColor} />
                  </TouchableOpacity>
                  <Text style={[styles.yearText, { color: accentColor }]}>
                    {currentYear}
                  </Text>
                  <TouchableOpacity
                    onPress={() => shiftYear(1)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.yearArrowBtn}
                  >
                    <Icon name="chevron-right" size={14} color={accentColor} />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Calendar Grid */}
              <Calendar
                key={currentMonthYmd.slice(0, 7)}
                current={currentMonthYmd}
                minDate={minimumDate ? toYmd(minimumDate) : undefined}
                maxDate={maximumDate ? toYmd(maximumDate) : undefined}
                onDayPress={handleDayPress}
                onMonthChange={(m) => setCurrentMonthYmd(m.dateString)}
                markedDates={{
                  [selectedYmd]: {
                    selected: true,
                    selectedColor: PRIMARY_MAROON,
                    selectedTextColor: '#FFFFFF',
                  },
                }}
                theme={{
                  backgroundColor: cardBg,
                  calendarBackground: cardBg,
                  textSectionTitleColor: textMuted,
                  selectedDayBackgroundColor: PRIMARY_MAROON,
                  selectedDayTextColor: '#FFFFFF',
                  todayTextColor: accentColor,
                  todayBackgroundColor: roseBg,
                  dayTextColor: textPrimary,
                  textDisabledColor: isDark ? '#4B5563' : '#D1D5DB',
                  arrowColor: accentColor,
                  monthTextColor: textPrimary,
                  textMonthFontWeight: '700',
                  textMonthFontSize: 14,
                  textDayFontSize: 12.5,
                  textDayHeaderFontSize: 11,
                }}
              />

              {/* Footer */}
              <View style={[styles.footerRow, { borderTopColor: borderCol }]}>
                <TouchableOpacity
                  onPress={onCancel}
                  style={[styles.cancelBtn, { borderColor: borderCol }]}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.cancelBtnText, { color: textMuted }]}>
                    {isHi ? 'रद्द करें' : 'Cancel'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleConfirm}
                  style={[styles.confirmBtn, { backgroundColor: PRIMARY_MAROON }]}
                  activeOpacity={0.8}
                >
                  <Text style={styles.confirmBtnText}>
                    {isHi ? 'चुनें' : 'Confirm'}
                  </Text>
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
    paddingHorizontal: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  yearPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 4,
  },
  yearArrowBtn: {
    padding: 3,
  },
  yearText: {
    fontSize: 12,
    fontWeight: '700',
    minWidth: 38,
    textAlign: 'center',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  confirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 7,
    borderRadius: 8,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
