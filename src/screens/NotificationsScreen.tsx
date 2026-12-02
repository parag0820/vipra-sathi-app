import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather as Icon } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme/ThemeContext';
import { NotificationItem, NotificationType } from '../types/notifications';
import { MOCK_NOTIFICATIONS } from '../data/mockNotifications';

const PRIMARY_MAROON = '#8B1D1D';

type FilterTab = 'all' | 'unread';

const NotificationsScreen = () => {
  const { isDark } = useTheme();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');

  const [notifications, setNotifications] = useState<NotificationItem[]>(MOCK_NOTIFICATIONS);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === 'unread') {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, activeTab]);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleNotificationPress = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
  };

  const handleDismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const formatRelativeTime = (isoDate: string) => {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMins = Math.max(1, Math.floor(diffMs / 60000));
    if (diffMins < 60) {
      return isHi ? `${diffMins} मि.` : `${diffMins}m`;
    }
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) {
      return isHi ? `${diffHours} घं.` : `${diffHours}h`;
    }
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) {
      return isHi ? `${diffDays} दि.` : `${diffDays}d`;
    }
    return new Date(isoDate).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
      day: 'numeric',
      month: 'short',
    });
  };

  const getNotificationMeta = (type: NotificationType) => {
    switch (type) {
      case 'festival':
        return {
          icon: 'star' as const,
          color: isDark ? '#FBBF24' : '#B45309',
          bg: isDark ? '#2D2312' : '#FEF3C7',
          label: isHi ? 'पर्व' : 'Festival',
        };
      case 'panchang':
        return {
          icon: 'sun' as const,
          color: isDark ? '#FCA5A5' : PRIMARY_MAROON,
          bg: isDark ? '#2B1B1B' : '#FFF0ED',
          label: isHi ? 'पंचांग' : 'Panchang',
        };
      case 'subscription':
        return {
          icon: 'award' as const,
          color: isDark ? '#F87171' : '#B91C1C',
          bg: isDark ? '#2E1616' : '#FEE2E2',
          label: isHi ? 'प्लान' : 'Plan',
        };
      case 'community':
        return {
          icon: 'message-circle' as const,
          color: isDark ? '#34D399' : '#047857',
          bg: isDark ? '#122920' : '#ECFDF5',
          label: isHi ? 'समुदाय' : 'Social',
        };
      case 'update':
      default:
        return {
          icon: 'download-cloud' as const,
          color: isDark ? '#93C5FD' : '#4B5563',
          bg: isDark ? '#1E2530' : '#F3EFEA',
          label: isHi ? 'अपडेट' : 'Update',
        };
    }
  };

  // Flat Maroon/White theme tokens (Zero elevation/shadows)
  const screenBg = isDark ? '#121212' : '#FDFBF8';
  const headerBg = isDark ? '#161616' : '#FFFFFF';
  const tableHeaderBg = isDark ? '#252525' : '#FAF5EE';
  const rowBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const unreadRowBg = isDark ? '#241818' : '#FFF8F6';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const borderCol = isDark ? '#2D2D2D' : '#EFECE8';
  const dividerCol = isDark ? '#262626' : '#F3EFEA';
  const textPrimary = isDark ? '#F3F4F6' : '#1C1917';
  const textMuted = isDark ? '#9CA3AF' : '#78716C';

  const renderTableHeader = () => {
    if (filteredNotifications.length === 0) return null;
    return (
      <View
        style={[
          styles.tableHeaderRow,
          { backgroundColor: tableHeaderBg, borderColor: borderCol },
        ]}
      >
        <Text style={[styles.thCell, styles.colStatus, { color: textMuted }]}>#</Text>
        <Text style={[styles.thCell, styles.colDetails, { color: textMuted }]}>
          {isHi ? 'सूचना एवं विवरण' : 'Notification'}
        </Text>
        <Text style={[styles.thCell, styles.colType, { color: textMuted }]}>
          {isHi ? 'श्रेणी' : 'Type'}
        </Text>
        <Text style={[styles.thCell, styles.colTime, { color: textMuted }]}>
          {isHi ? 'समय' : 'Time'}
        </Text>
        <View style={styles.colAction} />
      </View>
    );
  };

  const renderNotificationRow = ({
    item,
    index,
  }: {
    item: NotificationItem;
    index: number;
  }) => {
    const meta = getNotificationMeta(item.type);
    const itemTitle = t(`notifications.${item.id}_title`, item.title);
    const itemMessage = t(`notifications.${item.id}_message`, item.message);
    const isUnread = !item.isRead;
    const isLast = index === filteredNotifications.length - 1;

    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => handleNotificationPress(item.id)}
        style={[
          styles.tableRow,
          {
            backgroundColor: isUnread ? unreadRowBg : rowBg,
            borderColor: borderCol,
            borderBottomWidth: isLast ? 1 : 0,
            borderBottomLeftRadius: isLast ? 10 : 0,
            borderBottomRightRadius: isLast ? 10 : 0,
          },
        ]}
      >
        {/* Col 1: Index + Unread Dot */}
        <View style={[styles.colStatus, styles.statusCell]}>
          {isUnread ? (
            <View style={[styles.unreadDot, { backgroundColor: accentColor }]} />
          ) : (
            <Text style={[styles.rowIndexText, { color: textMuted }]}>
              {index + 1}
            </Text>
          )}
        </View>

        {/* Col 2: Icon + Title + Message */}
        <View style={[styles.colDetails, styles.detailsCell]}>
          <View style={styles.titleLine}>
            <View style={[styles.miniIconBox, { backgroundColor: meta.bg }]}>
              <Icon name={meta.icon} size={11} color={meta.color} />
            </View>
            <Text
              style={[
                styles.itemTitle,
                {
                  color: textPrimary,
                  fontWeight: isUnread ? '700' : '600',
                },
              ]}
              numberOfLines={1}
            >
              {itemTitle}
            </Text>
          </View>
          <Text style={[styles.itemMessage, { color: textMuted }]} numberOfLines={2}>
            {itemMessage}
          </Text>
        </View>

        {/* Col 3: Category Tag */}
        <View style={[styles.colType, styles.centerCell]}>
          <View
            style={[
              styles.categoryTag,
              {
                backgroundColor: meta.bg,
                borderColor: borderCol,
              },
            ]}
          >
            <Text style={[styles.categoryTagText, { color: meta.color }]} numberOfLines={1}>
              {meta.label}
            </Text>
          </View>
        </View>

        {/* Col 4: Relative Time */}
        <View style={[styles.colTime, styles.centerCell]}>
          <Text style={[styles.timeText, { color: isUnread ? accentColor : textMuted }]}>
            {formatRelativeTime(item.createdAt)}
          </Text>
        </View>

        {/* Col 5: Dismiss */}
        <TouchableOpacity
          onPress={() => handleDismissNotification(item.id)}
          hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
          style={[styles.colAction, styles.centerCell]}
        >
          <Icon name="x" size={14} color={textMuted} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: screenBg }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor={headerBg}
      />

      {/* Flat Maroon/White Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: headerBg,
            paddingTop: Math.max(insets.top, 12) + 4,
            borderBottomColor: dividerCol,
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
            <View style={styles.titleRow}>
              <Text style={[styles.headerTitle, { color: accentColor }]}>
                {t('notifications.title', isHi ? 'सूचनाएँ' : 'Notifications')}
              </Text>
              {unreadCount > 0 && (
                <View
                  style={[
                    styles.unreadPill,
                    {
                      backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                      borderColor: isDark ? '#5C2424' : '#F2D8D5',
                    },
                  ]}
                >
                  <Text style={[styles.unreadPillText, { color: accentColor }]}>
                    {unreadCount} {isHi ? 'नई' : 'new'}
                  </Text>
                </View>
              )}
            </View>
            <Text style={[styles.headerSubtitle, { color: textMuted }]}>
              {isHi
                ? 'पर्व, पंचांग, समुदाय और ऐप अपडेट'
                : 'Festivals, Panchang, community & updates'}
            </Text>
          </View>
        </View>

        {unreadCount > 0 && (
          <TouchableOpacity
            onPress={handleMarkAllRead}
            activeOpacity={0.75}
            style={[
              styles.markAllBtn,
              {
                backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED',
                borderColor: isDark ? '#5C2424' : '#F2D8D5',
              },
            ]}
          >
            <Icon name="check-circle" size={13} color={accentColor} />
            <Text style={[styles.markAllText, { color: accentColor }]}>
              {isHi ? 'सभी पढ़ें' : 'Mark all read'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Full-Width Underline Filter Tabs */}
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: headerBg,
            borderBottomColor: borderCol,
          },
        ]}
      >
        {(
          [
            { key: 'all', label: isHi ? 'सभी' : 'All', count: notifications.length },
            { key: 'unread', label: isHi ? 'अपठित' : 'Unread', count: unreadCount },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.75}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.tabItem,
                isActive && { borderBottomColor: accentColor, borderBottomWidth: 2 },
              ]}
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
                {tab.label} ({tab.count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Table-Format Notification List */}
      <FlatList
        data={filteredNotifications}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderTableHeader}
        renderItem={renderNotificationRow}
        ItemSeparatorComponent={() => (
          <View style={[styles.rowSeparator, { backgroundColor: dividerCol }]} />
        )}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: rowBg, borderColor: borderCol },
            ]}
          >
            <View
              style={[
                styles.emptyIconBox,
                { backgroundColor: isDark ? '#2B1B1B' : '#FFF0ED' },
              ]}
            >
              <Icon
                name={activeTab === 'unread' ? 'check-circle' : 'bell-off'}
                size={24}
                color={accentColor}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: textPrimary }]}>
              {activeTab === 'unread'
                ? isHi
                  ? 'सभी सूचनाएँ पढ़ी जा चुकी हैं'
                  : 'All caught up!'
                : isHi
                  ? 'कोई सूचना नहीं है'
                  : 'No notifications yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { color: textMuted }]}>
              {activeTab === 'unread'
                ? isHi
                  ? 'फिलहाल कोई अपठित सूचना शेष नहीं है।'
                  : 'You have no unread notifications right now.'
                : isHi
                  ? 'नई सूचनाएँ आने पर यहाँ दिखाई देंगी।'
                  : 'New notifications will appear here.'}
            </Text>
          </View>
        }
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
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  unreadPill: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 99,
    borderWidth: 1,
  },
  unreadPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  markAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  markAllText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontSize: 12,
  },
  listContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
    flexGrow: 1,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  thCell: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderLeftWidth: 1,
    borderRightWidth: 1,
  },
  rowSeparator: {
    height: 1,
  },
  colStatus: {
    width: 22,
    alignItems: 'center',
  },
  colDetails: {
    flex: 1,
    paddingRight: 8,
  },
  colType: {
    width: 68,
  },
  colTime: {
    width: 44,
  },
  colAction: {
    width: 24,
  },
  statusCell: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowIndexText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  detailsCell: {
    justifyContent: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  miniIconBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  itemMessage: {
    fontSize: 10.5,
    lineHeight: 15,
    paddingLeft: 26,
  },
  centerCell: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    maxWidth: 64,
  },
  categoryTagText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  timeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  emptyCard: {
    marginTop: 24,
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
});

export default NotificationsScreen;
