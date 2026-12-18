import React, { useState, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  TextInput,
  StatusBar,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Feather as Icon } from '@expo/vector-icons';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTheme } from '../theme/ThemeContext';
import { AppNotify } from '../utils/appNotify';
import { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const PRIMARY_MAROON = '#8B1D1D';
const SOFT_PINK = '#FFF0ED';
const BORDER_COLOR = '#E5E7EB';
const USER_BUBBLE_BG = '#FFF5F5';

export interface ChatQuote {
  messageId?: string;
  author: string;
  isCurrentUserAuthor?: boolean;
  snippet: string;
  attachmentType?: 'pdf' | 'image' | 'audio';
  imageUri?: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  senderRole?: string;
  avatarChar: string;
  isCurrentUser: boolean;
  text: string;
  time: string;
  quote?: ChatQuote;
  attachment?: {
    type: 'pdf' | 'image' | 'audio';
    name: string;
    size: string;
    uri?: string;
  };
  status?: 'sent' | 'delivered' | 'read';
}

export interface PrivateChat {
  id: string;
  name: string;
  avatarChar: string;
  lastMessage: string;
  time: string;
  unreadCount: number;
}

// Initial messages matching reference screenshot exactly
const INITIAL_GROUP_MESSAGES: ChatMessage[] = [
  {
    id: 'msg_1',
    sender: 'पं. अरुण शर्मा',
    avatarChar: 'अ',
    isCurrentUser: false,
    text: 'गृह प्रवेश पूजा में कलश स्थापना की विधि और सामग्री पर मार्गदर्शन चाहिए।',
    time: '09:10',
  },
  {
    id: 'msg_2',
    sender: 'पं. विवेक मिश्रा',
    avatarChar: 'व',
    isCurrentUser: false,
    quote: {
      author: 'पं. अरुण शर्मा',
      snippet: 'कलश स्थापना की विधि...',
    },
    text: 'मैं अपनी उपयोग की जाने वाली सामग्री सूची साझा कर रहा हूँ।',
    attachment: {
      type: 'pdf',
      name: 'गृह प्रवेश सामग्री.pdf',
      size: 'PDF • 124 KB',
    },
    time: '09:12',
  },
  {
    id: 'msg_3',
    sender: 'आप',
    avatarChar: 'आ',
    isCurrentUser: true,
    text: 'धन्यवाद पंडित जी, यह सूची उपयोगी है।',
    time: '09:15',
    status: 'read',
  },
  {
    id: 'msg_4',
    sender: 'पं. संजय पांडेय',
    avatarChar: 'स',
    isCurrentUser: false,
    text: 'विधि में अपने क्षेत्र की परंपरा का भी ध्यान रखें।',
    time: '09:17',
  },
  {
    id: 'msg_5',
    sender: 'पं. दीपक शुक्ल',
    avatarChar: 'द',
    isCurrentUser: false,
    text: 'किसी के पास संक्षिप्त संकल्प का संदर्भ है?',
    time: '09:20',
  },
];

const INITIAL_PRIVATE_CHATS: PrivateChat[] = [
  {
    id: 'pchat_1',
    name: 'पं. अरुण शर्मा',
    avatarChar: 'अ',
    lastMessage: 'प्रणाम पंडित जी, कल के मुहूर्त का विवरण भेजें।',
    time: '09:14',
    unreadCount: 1,
  },
  {
    id: 'pchat_2',
    name: 'पं. विवेक मिश्रा',
    avatarChar: 'व',
    lastMessage: 'हवन सामग्री की सूची देख ली है।',
    time: 'कल',
    unreadCount: 1,
  },
];

const INITIAL_PRIVATE_THREADS: Record<string, ChatMessage[]> = {
  'पं. अरुण शर्मा': [
    {
      id: 'p_arun_1',
      sender: 'पं. अरुण शर्मा',
      avatarChar: 'अ',
      isCurrentUser: false,
      text: 'प्रणाम पंडित जी, कल के मुहूर्त का विवरण भेजें।',
      time: '09:14',
    },
  ],
  'पं. विवेक मिश्रा': [
    {
      id: 'p_vivek_1',
      sender: 'पं. विवेक मिश्रा',
      avatarChar: 'व',
      isCurrentUser: false,
      text: 'हवन सामग्री की सूची देख ली है।',
      time: '18:20',
    },
  ],
};

const CommunityScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const { isDark } = useTheme();
  const isHi = i18n.language === 'hi' || i18n.language?.startsWith('hi');
  const flatListRef = useRef<FlatList<ChatMessage>>(null);

  const [activeTab, setActiveTab] = useState<'group' | 'private'>('group');
  const [activePeer, setActivePeer] = useState<{ name: string; avatarChar: string } | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_GROUP_MESSAGES);
  const [privateChats, setPrivateChats] = useState<PrivateChat[]>(INITIAL_PRIVATE_CHATS);
  const [privateThreads, setPrivateThreads] = useState<Record<string, ChatMessage[]>>(INITIAL_PRIVATE_THREADS);

  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAttachModalOpen, setIsAttachModalOpen] = useState(false);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);

  const screenBg = isDark ? '#121212' : '#FFFFFF';
  const cardBg = isDark ? '#1E1E1E' : '#FFFFFF';
  const subtleBg = isDark ? '#252525' : '#F9FAFB';
  const borderCol = isDark ? '#2D2D2D' : BORDER_COLOR;
  const dividerCol = isDark ? '#2A2A2A' : '#F3F4F6';
  const textPrimary = isDark ? '#F3F4F6' : '#1F2937';
  const textSecondary = isDark ? '#9CA3AF' : '#6B7280';
  const accentColor = isDark ? '#FCA5A5' : PRIMARY_MAROON;
  const softRoseBg = isDark ? '#2B1B1B' : SOFT_PINK;
  const userBubbleBg = isDark ? '#2C1818' : USER_BUBBLE_BG;
  const userBubbleBorder = isDark ? '#5C2424' : '#FECACA';

  const totalUnread = useMemo(
    () => privateChats.reduce((sum, chat) => sum + (chat.unreadCount || 0), 0),
    [privateChats],
  );

  const activeThreadMessages = useMemo(() => {
    if (activePeer) {
      return privateThreads[activePeer.name] || [];
    }
    return messages;
  }, [activePeer, privateThreads, messages]);

  // Filter messages by search query
  const filteredMessages = useMemo(() => {
    if (!searchQuery.trim()) return activeThreadMessages;
    const q = searchQuery.toLowerCase();
    return activeThreadMessages.filter(m =>
      m.text.toLowerCase().includes(q) ||
      m.sender.toLowerCase().includes(q) ||
      (m.attachment && m.attachment.name.toLowerCase().includes(q)),
    );
  }, [activeThreadMessages, searchQuery]);

  const getQuotePreviewText = (msg: ChatMessage): string => {
    if (msg.text && msg.text.trim()) {
      const trimmed = msg.text.trim();
      return trimmed.length > 48 ? `${trimmed.slice(0, 48)}...` : trimmed;
    }
    if (msg.attachment?.type === 'image') return isHi ? '📷 फ़ोटो' : '📷 Photo';
    if (msg.attachment?.type === 'pdf') return `📄 ${msg.attachment.name}`;
    if (msg.attachment?.type === 'audio') return isHi ? '🎤 ऑडियो' : '🎤 Audio';
    return '';
  };

  const getCurrentTime24 = () => {
    const now = new Date();
    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const appendMessageToActiveChat = (newMsg: ChatMessage) => {
    if (activePeer) {
      setPrivateThreads(prev => ({
        ...prev,
        [activePeer.name]: [...(prev[activePeer.name] || []), newMsg],
      }));
      const previewText =
        newMsg.text ||
        (newMsg.attachment?.type === 'image'
          ? isHi ? '📷 फ़ोटो' : '📷 Photo'
          : newMsg.attachment?.name || '');
      setPrivateChats(prev => {
        const exists = prev.some(c => c.name === activePeer.name);
        if (exists) {
          return prev.map(c =>
            c.name === activePeer.name
              ? { ...c, lastMessage: previewText, time: newMsg.time, unreadCount: 0 }
              : c,
          );
        }
        return [
          {
            id: `pchat_${Date.now()}`,
            name: activePeer.name,
            avatarChar: activePeer.avatarChar,
            lastMessage: previewText,
            time: newMsg.time,
            unreadCount: 0,
          },
          ...prev,
        ];
      });
    } else {
      setMessages(prev => [...prev, newMsg]);
    }

    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    const newMsg: ChatMessage = {
      id: `msg_${Date.now()}`,
      sender: 'आप',
      avatarChar: 'आ',
      isCurrentUser: true,
      text: inputText.trim(),
      time: getCurrentTime24(),
      status: 'sent',
      quote: replyingTo
        ? {
          messageId: replyingTo.id,
          author: replyingTo.sender,
          isCurrentUserAuthor: replyingTo.isCurrentUser,
          snippet: getQuotePreviewText(replyingTo),
          attachmentType: replyingTo.attachment?.type,
          imageUri: replyingTo.attachment?.type === 'image' ? replyingTo.attachment.uri : undefined,
        }
        : undefined,
    };

    appendMessageToActiveChat(newMsg);
    setInputText('');
    setReplyingTo(null);
  };

  const handleReply = (msg: ChatMessage) => {
    setReplyingTo(msg);
  };

  const openPersonalChat = (peerName: string, avatarChar?: string) => {
    const resolvedAvatar = avatarChar || peerName.replace(/^पं\.\s*/i, '').charAt(0) || 'प';
    setPrivateChats(prev =>
      prev.map(c => (c.name === peerName ? { ...c, unreadCount: 0 } : c)),
    );
    setReplyingTo(null);
    setSearchQuery('');
    setIsSearchVisible(false);
    setActivePeer({ name: peerName, avatarChar: resolvedAvatar });
  };

  const handlePrivateReply = (msg: ChatMessage) => {
    openPersonalChat(msg.sender, msg.avatarChar);
  };

  const scrollToQuotedMessage = (messageId?: string) => {
    if (!messageId) return;
    const index = filteredMessages.findIndex(m => m.id === messageId);
    if (index >= 0) {
      flatListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    }
  };

  const handleDownloadAttachment = (attachmentName: string) => {
    AppNotify.show({
      type: 'success',
      text1: isHi ? 'डाउनलोड शुरू हो गया' : 'Download Started',
      text2: isHi
        ? `${attachmentName} आपके डिवाइस में सहेजा जा रहा है`
        : `Saving ${attachmentName} to your device`,
    });
  };

  const handlePickImageAttachment = async () => {
    setIsAttachModalOpen(false);
    try {
      const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      if (res.didCancel || !res.assets || res.assets.length === 0) return;
      const asset = res.assets[0];
      if (!asset.uri) return;

      const fileSizeKb = asset.fileSize ? `${Math.max(1, Math.round(asset.fileSize / 1024))} KB` : 'Photo';
      const newMsg: ChatMessage = {
        id: `msg_${Date.now()}`,
        sender: 'आप',
        avatarChar: 'आ',
        isCurrentUser: true,
        text: inputText.trim(),
        time: getCurrentTime24(),
        status: 'sent',
        attachment: {
          type: 'image',
          name: asset.fileName || 'image.jpg',
          size: `IMG • ${fileSizeKb}`,
          uri: asset.uri,
        },
        quote: replyingTo
          ? {
            messageId: replyingTo.id,
            author: replyingTo.sender,
            isCurrentUserAuthor: replyingTo.isCurrentUser,
            snippet: getQuotePreviewText(replyingTo),
            attachmentType: replyingTo.attachment?.type,
            imageUri: replyingTo.attachment?.type === 'image' ? replyingTo.attachment.uri : undefined,
          }
          : undefined,
      };
      appendMessageToActiveChat(newMsg);
      setInputText('');
      setReplyingTo(null);
    } catch {
      AppNotify.show({
        type: 'error',
        text1: isHi ? 'फ़ोटो चयन विफल' : 'Photo Selection Failed',
        text2: isHi ? 'कृपया पुनः प्रयास करें' : 'Please try again',
      });
    }
  };

  const handleAttachOption = (type: 'pdf' | 'audio') => {
    setIsAttachModalOpen(false);
    const label =
      type === 'pdf'
        ? isHi ? 'पीडीएफ दस्तावेज' : 'PDF Document'
        : isHi ? 'ऑडियो रिकॉर्डिंग' : 'Audio Recording';
    AppNotify.show({
      type: 'info',
      text1: isHi ? `${label} चयन` : `Select ${label}`,
      text2: isHi ? 'फ़ाइल ब्राउज़र खोला जा रहा है...' : 'Opening file browser...',
    });
  };

  const renderAttachmentBlock = (item: ChatMessage) => {
    if (!item.attachment) return null;

    if (item.attachment.type === 'image' && item.attachment.uri) {
      return (
        <TouchableOpacity
          style={styles.imageAttachmentWrap}
          activeOpacity={0.9}
          onPress={() => setPreviewImageUri(item.attachment!.uri!)}
        >
          <Image source={{ uri: item.attachment.uri }} style={styles.chatImagePreview} resizeMode="cover" />
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity
        style={[styles.attachmentBox, { backgroundColor: subtleBg, borderColor: borderCol }]}
        activeOpacity={0.8}
        onPress={() => handleDownloadAttachment(item.attachment!.name)}
      >
        <View style={styles.pdfBadge}>
          <Text style={styles.pdfBadgeText}>
            {item.attachment.type === 'audio' ? 'AUD' : 'PDF'}
          </Text>
        </View>

        <View style={styles.attachmentInfo}>
          <Text style={[styles.attachmentName, { color: textPrimary }]} numberOfLines={1}>
            {item.attachment.name}
          </Text>
          <Text style={[styles.attachmentSize, { color: textSecondary }]}>
            {item.attachment.size}
          </Text>
        </View>

        <View style={styles.downloadIconBtn}>
          <Icon name="download" size={16} color={textSecondary} />
        </View>
      </TouchableOpacity>
    );
  };

  const renderQuoteBlock = (quote: ChatQuote, isOutgoing: boolean) => {
    const authorLabel = quote.isCurrentUserAuthor
      ? isHi ? 'आप' : 'You'
      : quote.author;

    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => scrollToQuotedMessage(quote.messageId)}
        style={[
          isOutgoing ? styles.outgoingQuoteContainer : styles.quoteContainer,
          { backgroundColor: isOutgoing ? (isDark ? '#1E1E1E' : '#FFFFFF') : softRoseBg },
        ]}
      >
        {!isOutgoing && <View style={styles.quoteBar} />}
        <View style={styles.quoteContent}>
          <Text style={[styles.quoteAuthor, { color: accentColor }]} numberOfLines={1}>
            {authorLabel}
          </Text>
          <Text style={[styles.quoteSnippet, { color: textSecondary }]} numberOfLines={1}>
            {quote.snippet}
          </Text>
        </View>
        {quote.imageUri ? (
          <Image source={{ uri: quote.imageUri }} style={styles.quoteThumb} />
        ) : null}
      </TouchableOpacity>
    );
  };

  // Render individual chat message
  const renderMessageItem = ({ item }: { item: ChatMessage }) => {
    // Current user message (Outgoing - Right aligned)
    if (item.isCurrentUser) {
      return (
        <View style={styles.outgoingRow}>
          <TouchableOpacity
            activeOpacity={0.92}
            onLongPress={() => handleReply(item)}
            style={[
              styles.outgoingBubble,
              { backgroundColor: userBubbleBg, borderColor: userBubbleBorder },
            ]}
          >
            <Text style={[styles.outgoingSender, { color: accentColor }]}>
              {isHi ? 'आप' : 'You'}
            </Text>

            {item.quote ? renderQuoteBlock(item.quote, true) : null}

            {renderAttachmentBlock(item)}

            {!!item.text && (
              <Text style={[styles.outgoingMessageText, { color: textPrimary }]}>{item.text}</Text>
            )}

            <View style={styles.outgoingFooter}>
              <TouchableOpacity
                onPress={() => handleReply(item)}
                style={styles.outgoingReplyBtn}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Icon name="corner-up-left" size={11} color={textSecondary} />
                <Text style={[styles.outgoingReplyText, { color: textSecondary }]}>
                  {isHi ? 'जवाब' : 'Reply'}
                </Text>
              </TouchableOpacity>
              <Text style={[styles.outgoingTime, { color: textSecondary }]}>{item.time}</Text>
              <Text style={[styles.readTicks, { color: accentColor }]}>✓✓</Text>
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    // Other user message (Incoming - Left aligned)
    return (
      <View style={styles.incomingRow}>
        {/* Avatar circle (tappable to open personal chat when in group chat) */}
        <TouchableOpacity
          activeOpacity={activePeer ? 1 : 0.75}
          disabled={!!activePeer}
          onPress={() => openPersonalChat(item.sender, item.avatarChar)}
          style={[styles.avatarCircle, { backgroundColor: softRoseBg }]}
        >
          <Text style={[styles.avatarChar, { color: accentColor }]}>{item.avatarChar}</Text>
        </TouchableOpacity>

        {/* Message bubble card */}
        <TouchableOpacity
          activeOpacity={0.95}
          onLongPress={() => handleReply(item)}
          style={[
            styles.incomingBubbleCard,
            { backgroundColor: cardBg, borderColor: borderCol },
          ]}
        >
          <TouchableOpacity
            activeOpacity={activePeer ? 1 : 0.7}
            disabled={!!activePeer}
            onPress={() => openPersonalChat(item.sender, item.avatarChar)}
          >
            <Text style={[styles.incomingSender, { color: accentColor }]}>
              {item.sender}
            </Text>
          </TouchableOpacity>

          {/* Quoted reply banner if present */}
          {item.quote ? renderQuoteBlock(item.quote, false) : null}

          {/* Message body text */}
          {!!item.text && (
            <Text style={[styles.incomingMessageText, { color: textPrimary }]}>{item.text}</Text>
          )}

          {/* Attachment box if present (e.g. PDF / Image) */}
          {renderAttachmentBlock(item)}

          {/* Timestamp */}
          <View style={styles.timestampRow}>
            <Text style={[styles.incomingTime, { color: textSecondary }]}>{item.time}</Text>
          </View>

          {/* Card footer: Reply | Personal Chat */}
          <View style={[styles.actionLinksRow, { borderTopColor: dividerCol }]}>
            <TouchableOpacity
              style={styles.actionLinkBtn}
              onPress={() => handleReply(item)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Icon name="corner-up-left" size={12} color={textSecondary} style={{ marginRight: 4 }} />
              <Text style={[styles.actionLinkText, { color: textSecondary }]}>
                {isHi ? 'जवाब दें' : 'Reply'}
              </Text>
            </TouchableOpacity>

            {!activePeer && (
              <>
                <Text style={[styles.actionDivider, { color: borderCol }]}>|</Text>
                <TouchableOpacity
                  style={styles.actionLinkBtn}
                  onPress={() => handlePrivateReply(item)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <Icon name="message-circle" size={12} color={accentColor} style={{ marginRight: 4 }} />
                  <Text style={[styles.actionLinkText, { color: accentColor }]}>
                    {isHi ? 'निजी चैट' : 'Personal Chat'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View style={[styles.screenContainer, { backgroundColor: screenBg, paddingTop: Math.max(insets.top, 10) }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={screenBg} />

      {/* 1. Header */}
      <View style={styles.header}>
        <View style={styles.headerLeftCol}>
          {(activePeer || navigation.canGoBack()) && (
            <TouchableOpacity
              onPress={() => {
                if (activePeer) {
                  setActivePeer(null);
                  setReplyingTo(null);
                  setSearchQuery('');
                  setIsSearchVisible(false);
                } else {
                  navigation.goBack();
                }
              }}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="chevron-left" size={24} color={accentColor} />
            </TouchableOpacity>
          )}
          {activePeer ? (
            <View style={[styles.peerHeaderAvatar, { backgroundColor: softRoseBg }]}>
              <Text style={[styles.peerHeaderAvatarText, { color: accentColor }]}>
                {activePeer.avatarChar}
              </Text>
            </View>
          ) : null}
          <View style={styles.headerTitleCol}>
            <Text style={[styles.headerTitle, { color: accentColor }]} numberOfLines={1}>
              {activePeer ? activePeer.name : isHi ? 'समुदाय' : 'Community'}
            </Text>
            <Text style={[styles.headerSubtitle, { color: textSecondary }]} numberOfLines={1}>
              {activePeer
                ? isHi ? 'निजी बातचीत' : 'Personal Chat'
                : isHi ? 'सभी पंडितों की साझा चर्चा' : 'Shared discussion for all Pandits'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRightActions}>
          <TouchableOpacity
            style={styles.headerIconBtn}
            onPress={() => setIsSearchVisible(prev => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Icon name="search" size={18} color={textPrimary} />
          </TouchableOpacity>

          {!activePeer && (
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() => setIsMenuOpen(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Icon name="more-vertical" size={18} color={textPrimary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 2. Search Bar (Toggleable) */}
      {isSearchVisible ? (
        <View style={[styles.searchBarContainer, { backgroundColor: subtleBg, borderColor: borderCol }]}>
          <Icon name="search" size={15} color={textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            style={[styles.searchBarInput, { color: textPrimary }]}
            placeholder={isHi ? 'चर्चा या संदेश खोजें...' : 'Search discussions or messages...'}
            placeholderTextColor={textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x" size={15} color={textSecondary} style={{ marginRight: 6 }} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity onPress={() => { setIsSearchVisible(false); setSearchQuery(''); }}>
            <Text style={[styles.searchCloseText, { color: accentColor }]}>
              {isHi ? 'रद्द करें' : 'Cancel'}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* 3. Top Tabs (hidden when inside a Personal Chat) */}
      {!activePeer && (
        <View style={[styles.tabsContainer, { borderBottomColor: dividerCol }]}>
          {/* Group Chat Tab */}
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'group' && styles.tabBtnActive]}
            onPress={() => setActiveTab('group')}
          >
            <Text
              style={[
                styles.tabBtnText,
                { color: textSecondary },
                activeTab === 'group' && { fontWeight: '700', color: accentColor },
              ]}
            >
              {isHi ? 'सामूहिक चर्चा' : 'Group Chat'}
            </Text>
            {activeTab === 'group' ? <View style={[styles.tabActiveBar, { backgroundColor: accentColor }]} /> : null}
          </TouchableOpacity>

          {/* Private Chats Tab */}
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'private' && styles.tabBtnActive]}
            onPress={() => setActiveTab('private')}
          >
            <View style={styles.privateTabContent}>
              <Text
                style={[
                  styles.tabBtnText,
                  { color: textSecondary },
                  activeTab === 'private' && { fontWeight: '700', color: accentColor },
                ]}
              >
                {isHi ? 'निजी संदेश' : 'Private Chats'}
              </Text>
              {totalUnread > 0 && (
                <View style={styles.badgeCount}>
                  <Text style={styles.badgeCountText}>{totalUnread}</Text>
                </View>
              )}
            </View>
            {activeTab === 'private' ? <View style={[styles.tabActiveBar, { backgroundColor: accentColor }]} /> : null}
          </TouchableOpacity>
        </View>
      )}

      {/* 4. Chat Area (Group Chat OR active Personal Chat) */}
      {activePeer || activeTab === 'group' ? (
        <KeyboardAvoidingView
          style={styles.chatArea}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
        >
          {/* Pinned notice banner */}
          <View style={[styles.noticeBanner, { backgroundColor: softRoseBg }]}>
            <Icon
              name={activePeer ? 'lock' : 'info'}
              size={12}
              color={accentColor}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.noticeText, { color: textPrimary }]}>
              {activePeer
                ? isHi
                  ? `${activePeer.name} के साथ सुरक्षित निजी चैट`
                  : `Private chat with ${activePeer.name}`
                : isHi
                  ? 'सम्मानपूर्वक चर्चा करें • नाम या फोटो पर टैप कर निजी चैट खोलें'
                  : 'Keep discussions respectful • Tap any name to open Personal Chat'}
            </Text>
          </View>

          {/* Chat Messages List */}
          <FlatList
            ref={flatListRef}
            data={filteredMessages}
            keyExtractor={item => item.id}
            renderItem={renderMessageItem}
            contentContainerStyle={styles.chatListContent}
            showsVerticalScrollIndicator={false}
            onScrollToIndexFailed={() => { }}
            ListHeaderComponent={
              <View style={styles.datePillContainer}>
                <View style={[styles.datePill, { backgroundColor: subtleBg }]}>
                  <Text style={[styles.datePillText, { color: textSecondary }]}>
                    {isHi ? 'आज' : 'Today'}
                  </Text>
                </View>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.emptyChatWrap}>
                <Text style={[styles.emptyChatText, { color: textSecondary }]}>
                  {isHi ? 'कोई संदेश नहीं मिला। बातचीत शुरू करें।' : 'No messages yet. Start the conversation.'}
                </Text>
              </View>
            }
          />

          {/* Replying quote bar if active */}
          {replyingTo ? (
            <View style={[styles.replyPreviewBar, { backgroundColor: subtleBg, borderTopColor: borderCol }]}>
              <View style={styles.replyPreviewBarAccent} />
              <View style={styles.replyPreviewLeft}>
                <Text style={[styles.replyPreviewTitle, { color: accentColor }]}>
                  {isHi ? 'जवाब दे रहे हैं: ' : 'Replying to '}
                  <Text style={{ fontWeight: '700' }}>
                    {replyingTo.isCurrentUser ? (isHi ? 'आप' : 'You') : replyingTo.sender}
                  </Text>
                </Text>
                <Text style={[styles.replyPreviewSnippet, { color: textSecondary }]} numberOfLines={1}>
                  {getQuotePreviewText(replyingTo)}
                </Text>
              </View>
              {replyingTo.attachment?.type === 'image' && replyingTo.attachment.uri ? (
                <Image source={{ uri: replyingTo.attachment.uri }} style={styles.replyPreviewThumb} />
              ) : null}
              <TouchableOpacity onPress={() => setReplyingTo(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Icon name="x" size={16} color={textSecondary} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 5. Input Bar: Notice + Pill Input Container */}
          <View
            style={[
              styles.inputAreaWrapper,
              {
                backgroundColor: screenBg,
                borderTopColor: dividerCol,
                paddingBottom: 6,
              },
            ]}
          >
            <View style={styles.inputNoticeRow}>
              <Icon name={activePeer ? 'lock' : 'users'} size={11} color={textSecondary} style={{ marginRight: 4 }} />
              <Text style={[styles.inputNoticeText, { color: textSecondary }]}>
                {activePeer
                  ? isHi ? 'निजी संदेश केवल आप दोनों के बीच है' : 'Private message between you two only'
                  : isHi ? 'संदेश सभी सदस्यों को दिखेगा' : 'Message will be visible to all members'}
              </Text>
            </View>

            <View style={[styles.inputPillContainer, { backgroundColor: cardBg, borderColor: borderCol }]}>
              {/* Attachment paperclip */}
              <TouchableOpacity
                style={styles.inputIconBtn}
                onPress={() => setIsAttachModalOpen(true)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Icon name="paperclip" size={17} color={textSecondary} />
              </TouchableOpacity>

              {/* TextInput */}
              <TextInput
                style={[styles.messageTextInput, { color: textPrimary }]}
                placeholder={
                  activePeer
                    ? isHi ? `${activePeer.name} को संदेश लिखें...` : `Message ${activePeer.name}...`
                    : isHi ? 'समुदाय में संदेश लिखें...' : 'Write a message in community...'
                }
                placeholderTextColor={textSecondary}
                value={inputText}
                onChangeText={setInputText}
                multiline
              />

              {/* Mic Icon */}
              <TouchableOpacity
                style={styles.inputIconBtn}
                onPress={() =>
                  AppNotify.show({
                    type: 'info',
                    text1: isHi ? 'आवाज़ रिकॉर्डिंग' : 'Voice Recording',
                    text2: isHi ? 'बोलकर संदेश भेजें' : 'Speak to send a voice note',
                  })
                }
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Icon name="mic" size={17} color={accentColor} />
              </TouchableOpacity>

              {/* Send Button */}
              <TouchableOpacity
                style={styles.sendButton}
                activeOpacity={0.8}
                onPress={handleSendMessage}
              >
                <Icon name="send" size={15} color="#FFFFFF" style={{ marginLeft: 2 }} />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      ) : (
        /* Private Messages Tab */
        <ScrollView style={styles.privateListContainer} showsVerticalScrollIndicator={false}>
          <Text style={[styles.privateSectionHeader, { color: textSecondary }]}>
            {isHi ? `हाल की बातचीत (${privateChats.length})` : `Recent Chats (${privateChats.length})`}
          </Text>

          {privateChats.map(chat => (
            <TouchableOpacity
              key={chat.id}
              style={[styles.privateChatItem, { borderBottomColor: dividerCol }]}
              onPress={() => openPersonalChat(chat.name, chat.avatarChar)}
            >
              <View style={[styles.avatarCircle, { backgroundColor: softRoseBg }]}>
                <Text style={[styles.avatarChar, { color: accentColor }]}>{chat.avatarChar}</Text>
              </View>

              <View style={styles.privateChatInfo}>
                <View style={styles.privateChatTopRow}>
                  <Text style={[styles.privateChatName, { color: textPrimary }]}>{chat.name}</Text>
                  <Text style={[styles.privateChatTime, { color: textSecondary }]}>{chat.time}</Text>
                </View>
                <View style={styles.privateChatBottomRow}>
                  <Text style={[styles.privateChatSnippet, { color: textSecondary }]} numberOfLines={1}>
                    {chat.lastMessage}
                  </Text>
                  {chat.unreadCount > 0 ? (
                    <View style={styles.privateChatUnreadBadge}>
                      <Text style={styles.privateChatUnreadText}>{chat.unreadCount}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </TouchableOpacity>
          ))}

          <View style={[styles.privateEmptyHint, { backgroundColor: subtleBg }]}>
            <Icon name="lock" size={16} color={textSecondary} style={{ marginRight: 6 }} />
            <Text style={[styles.privateEmptyHintText, { color: textSecondary }]}>
              {isHi
                ? 'निजी संदेश केवल आपके और संबंधित पंडित जी के बीच सुरक्षित हैं।'
                : 'Private messages are strictly between you and the selected Pandit.'}
            </Text>
          </View>
        </ScrollView>
      )}

      {/* Action Menu Modal (⋮) */}
      <Modal visible={isMenuOpen} transparent animationType="fade" onRequestClose={() => setIsMenuOpen(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsMenuOpen(false)}>
          <View style={[styles.menuPopupCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: dividerCol }]}
              onPress={() => {
                setIsMenuOpen(false);
                AppNotify.show({
                  type: 'info',
                  text1: isHi ? 'समुदाय नियम' : 'Community Rules',
                  text2: isHi ? 'कृपया मर्यादा और पवित्रता बनाए रखें' : 'Please maintain respect and decorum',
                });
              }}
            >
              <Icon name="shield" size={15} color={textPrimary} style={{ marginRight: 10 }} />
              <Text style={[styles.menuItemText, { color: textPrimary }]}>
                {isHi ? 'नियम व दिशानिर्देश' : 'Rules & Guidelines'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, { borderBottomColor: dividerCol }]}
              onPress={() => {
                setIsMenuOpen(false);
                setMessages(INITIAL_GROUP_MESSAGES);
                AppNotify.show({
                  type: 'success',
                  text1: isHi ? 'चर्चा ताज़ा की गई' : 'Chat Refreshed',
                });
              }}
            >
              <Icon name="refresh-cw" size={15} color={textPrimary} style={{ marginRight: 10 }} />
              <Text style={[styles.menuItemText, { color: textPrimary }]}>
                {isHi ? 'संदेश रीफ़्रेश करें' : 'Refresh Messages'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.menuItem, { borderBottomWidth: 0 }]}
              onPress={() => {
                setIsMenuOpen(false);
                AppNotify.show({
                  type: 'info',
                  text1: isHi ? 'सूचनाएं सक्रिय हैं' : 'Notifications Enabled',
                });
              }}
            >
              <Icon name="bell" size={15} color={textPrimary} style={{ marginRight: 10 }} />
              <Text style={[styles.menuItemText, { color: textPrimary }]}>
                {isHi ? 'समुदाय सूचनाएं' : 'Community Notifications'}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 8. Attachment Modal (📎) */}
      <Modal visible={isAttachModalOpen} transparent animationType="fade" onRequestClose={() => setIsAttachModalOpen(false)}>
        <TouchableOpacity style={styles.modalBackdrop} activeOpacity={1} onPress={() => setIsAttachModalOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={[styles.attachModalCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <View style={[styles.attachModalHeader, { borderBottomColor: dividerCol }]}>
              <Text style={[styles.attachModalTitle, { color: accentColor }]}>
                {isHi ? 'सामग्री संलग्न करें' : 'Attach Content'}
              </Text>
              <TouchableOpacity
                style={[styles.modalCloseIconBtn, { backgroundColor: subtleBg, borderColor: borderCol }]}
                onPress={() => setIsAttachModalOpen(false)}
              >
                <Icon name="x" size={16} color={textSecondary} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.attachOptionRow, { borderBottomColor: dividerCol }]}
              onPress={() => handleAttachOption('pdf')}
            >
              <View style={[styles.attachOptionIcon, { backgroundColor: softRoseBg }]}>
                <Icon name="file-text" size={17} color={accentColor} />
              </View>
              <Text style={[styles.attachOptionText, { color: textPrimary }]}>
                {isHi ? 'पूजा विधि / सामग्री सूची (PDF)' : 'Pooja Vidhi / Samagri List (PDF)'}
              </Text>
              <Icon name="chevron-right" size={16} color={textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.attachOptionRow, { borderBottomColor: dividerCol }]}
              onPress={handlePickImageAttachment}
            >
              <View style={[styles.attachOptionIcon, { backgroundColor: softRoseBg }]}>
                <Icon name="image" size={17} color={accentColor} />
              </View>
              <Text style={[styles.attachOptionText, { color: textPrimary }]}>
                {isHi ? 'चित्र या दस्तावेज की फोटो' : 'Photo or Document Image'}
              </Text>
              <Icon name="chevron-right" size={16} color={textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.attachOptionRow, { borderBottomWidth: 0 }]}
              onPress={() => handleAttachOption('audio')}
            >
              <View style={[styles.attachOptionIcon, { backgroundColor: softRoseBg }]}>
                <Icon name="mic" size={17} color={accentColor} />
              </View>
              <Text style={[styles.attachOptionText, { color: textPrimary }]}>
                {isHi ? 'मंत्र या पाठ ऑडियो' : 'Mantra or Path Audio'}
              </Text>
              <Icon name="chevron-right" size={16} color={textSecondary} />
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Fullscreen Image Preview Modal */}
      <Modal
        visible={!!previewImageUri}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewImageUri(null)}
      >
        <View style={styles.imageViewerBackdrop}>
          <TouchableOpacity
            style={[styles.imageViewerCloseBtn, { top: Math.max(insets.top + 10, 24) }]}
            onPress={() => setPreviewImageUri(null)}
          >
            <Icon name="x" size={22} color="#FFFFFF" />
          </TouchableOpacity>
          {previewImageUri ? (
            <Image
              source={{ uri: previewImageUri }}
              style={styles.imageViewerFull}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 6,
  },
  headerLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    padding: 6,
    marginRight: 8,
  },
  headerTitleCol: {
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: PRIMARY_MAROON,
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 10.5,
    color: '#6B7280',
    marginTop: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerIconBtn: {
    padding: 6,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 4,
    paddingHorizontal: 10,
    height: 38,
  },
  searchBarInput: {
    flex: 1,
    fontSize: 12,
    color: '#1F2937',
    paddingVertical: 0,
  },
  searchCloseText: {
    fontSize: 11.5,
    color: PRIMARY_MAROON,
    fontWeight: '600',
    marginLeft: 6,
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    marginTop: 2,
    paddingHorizontal: 16,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    position: 'relative',
  },
  tabBtnActive: {},
  tabBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  tabBtnTextActive: {
    fontWeight: '700',
    color: PRIMARY_MAROON,
  },
  tabActiveBar: {
    position: 'absolute',
    bottom: -1,
    left: 20,
    right: 20,
    height: 2.5,
    backgroundColor: PRIMARY_MAROON,
    borderRadius: 2,
  },
  privateTabContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeCount: {
    backgroundColor: PRIMARY_MAROON,
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 4,
  },
  badgeCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  chatArea: {
    flex: 1,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SOFT_PINK,
    borderRadius: 8,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  pinIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  noticeText: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '500',
    flex: 1,
  },
  chatListContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  datePillContainer: {
    alignItems: 'center',
    marginVertical: 10,
  },
  datePill: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 14,
  },
  datePillText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
  },
  incomingRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  avatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: SOFT_PINK,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  avatarChar: {
    fontSize: 14,
    fontWeight: '700',
    color: PRIMARY_MAROON,
  },
  incomingBubbleCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 12,
    padding: 10,
    maxWidth: '88%',
  },
  incomingSender: {
    fontSize: 12,
    fontWeight: '700',
    color: PRIMARY_MAROON,
    marginBottom: 4,
  },
  quoteContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFF8F6',
    borderRadius: 4,
    marginBottom: 6,
    overflow: 'hidden',
  },
  quoteBar: {
    width: 3,
    backgroundColor: PRIMARY_MAROON,
  },
  quoteContent: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    flex: 1,
  },
  quoteAuthor: {
    fontSize: 11,
    color: PRIMARY_MAROON,
    fontWeight: '600',
  },
  quoteSnippet: {
    fontSize: 10.5,
    color: '#6B7280',
  },
  incomingMessageText: {
    fontSize: 11.5,
    lineHeight: 18,
    color: '#1F2937',
  },
  attachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 8,
    padding: 8,
    marginTop: 8,
  },
  pdfBadge: {
    backgroundColor: '#DC2626',
    borderRadius: 4,
    paddingVertical: 4,
    paddingHorizontal: 6,
    marginRight: 8,
  },
  pdfBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  attachmentInfo: {
    flex: 1,
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
  },
  attachmentSize: {
    fontSize: 10.5,
    color: '#6B7280',
    marginTop: 1,
  },
  downloadIconBtn: {
    padding: 4,
  },
  timestampRow: {
    alignItems: 'flex-end',
    marginTop: 4,
  },
  incomingTime: {
    fontSize: 10,
    color: '#9CA3AF',
  },
  actionLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    marginTop: 6,
    paddingTop: 6,
  },
  actionLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionLinkText: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: '500',
  },
  actionDivider: {
    color: '#D1D5DB',
    marginHorizontal: 10,
    fontSize: 11,
  },
  outgoingRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  outgoingBubble: {
    backgroundColor: USER_BUBBLE_BG,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 10,
    maxWidth: '82%',
  },
  outgoingSender: {
    fontSize: 11,
    fontWeight: '700',
    color: PRIMARY_MAROON,
    marginBottom: 2,
  },
  outgoingQuoteContainer: {
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 3,
    borderLeftColor: PRIMARY_MAROON,
    padding: 4,
    borderRadius: 4,
    marginBottom: 4,
  },
  outgoingMessageText: {
    fontSize: 11.5,
    lineHeight: 18,
    color: '#1F2937',
  },
  outgoingFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  outgoingTime: {
    fontSize: 10,
    color: '#9CA3AF',
    marginRight: 4,
  },
  readTicks: {
    fontSize: 10,
    color: PRIMARY_MAROON,
    fontWeight: 'bold',
  },
  replyPreviewBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: BORDER_COLOR,
  },
  replyPreviewLeft: {
    flex: 1,
    marginRight: 10,
  },
  replyPreviewTitle: {
    fontSize: 11,
    color: '#374151',
  },
  replyPreviewSnippet: {
    fontSize: 10.5,
    color: '#6B7280',
  },
  inputAreaWrapper: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 6,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  inputNoticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    paddingLeft: 4,
  },
  inputNoticeText: {
    fontSize: 10.5,
    color: '#6B7280',
  },
  inputPillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: BORDER_COLOR,
    borderRadius: 22,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  inputIconBtn: {
    padding: 6,
  },
  messageTextInput: {
    flex: 1,
    fontSize: 12,
    color: '#1F2937',
    paddingVertical: 4,
    paddingHorizontal: 6,
    maxHeight: 80,
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: PRIMARY_MAROON,
    justifyContent: 'center',
    alignItems: 'center',
  },
  privateListContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  privateSectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B5563',
    marginBottom: 10,
  },
  privateChatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  privateChatInfo: {
    flex: 1,
  },
  privateChatTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  privateChatName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1F2937',
  },
  privateChatTime: {
    fontSize: 10.5,
    color: '#9CA3AF',
  },
  privateChatBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  privateChatSnippet: {
    fontSize: 11.5,
    color: '#6B7280',
    flex: 1,
    marginRight: 8,
  },
  privateChatUnreadBadge: {
    backgroundColor: PRIMARY_MAROON,
    borderRadius: 10,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  privateChatUnreadText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  privateEmptyHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginTop: 20,
    justifyContent: 'center',
  },
  privateEmptyHintText: {
    fontSize: 11,
    color: '#6B7280',
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  menuPopupCard: {
    width: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EFECE8',
    paddingVertical: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFEA',
  },
  menuItemText: {
    fontSize: 11.5,
    color: '#1F2937',
    fontWeight: '500',
  },
  attachModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EFECE8',
    padding: 18,
  },
  attachModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFEA',
  },
  attachModalTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: PRIMARY_MAROON,
  },
  modalCloseIconBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: '#FAF7F3',
    borderWidth: 1,
    borderColor: '#EFECE8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  attachOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFEA',
  },
  attachOptionIcon: {
    width: 36,
    height: 36,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  attachOptionText: {
    flex: 1,
    fontSize: 11.5,
    color: '#1F2937',
    fontWeight: '600',
  },
  peerHeaderAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  peerHeaderAvatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  quoteThumb: {
    width: 36,
    height: 36,
    borderRadius: 4,
    margin: 4,
  },
  imageAttachmentWrap: {
    marginTop: 6,
    marginBottom: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  chatImagePreview: {
    width: 200,
    height: 150,
    borderRadius: 8,
  },
  outgoingReplyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    gap: 3,
  },
  outgoingReplyText: {
    fontSize: 10,
    fontWeight: '600',
  },
  replyPreviewBarAccent: {
    width: 3,
    alignSelf: 'stretch',
    backgroundColor: PRIMARY_MAROON,
    borderRadius: 2,
    marginRight: 8,
  },
  replyPreviewThumb: {
    width: 34,
    height: 34,
    borderRadius: 4,
    marginRight: 8,
  },
  emptyChatWrap: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyChatText: {
    fontSize: 12,
  },
  imageViewerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerCloseBtn: {
    position: 'absolute',
    right: 18,
    zIndex: 10,
    padding: 8,
  },
  imageViewerFull: {
    width: '94%',
    height: '78%',
  },
});

export default CommunityScreen;
