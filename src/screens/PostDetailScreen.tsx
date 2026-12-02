import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Image,
  Linking,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { Feather as Icon } from '@expo/vector-icons';
import { launchImageLibrary } from 'react-native-image-picker';
import { AppNotify } from '../utils/appNotify';
import { communityApi, communityReplyApi, ReplyMediaFile } from '../api/community';
import { Comment, PostType } from '../types/community';
import { getValidUserId } from '../utils/objectId';

const PostDetailScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { user } = useAuth();

  const postId = route.params?.postId;

  const [post, setPost] = useState<any>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [attachedFile, setAttachedFile] = useState<ReplyMediaFile | null>(null);

  const mapApiReplyToComment = (item: any): Comment => {
    const authorObj = item.userId && typeof item.userId === 'object' ? item.userId : null;
    const adminObj = item.adminId && typeof item.adminId === 'object' ? item.adminId : null;
    const authorName =
      authorObj?.displayName ||
      authorObj?.fullName ||
      adminObj?.name ||
      adminObj?.fullName ||
      'User';

    return {
      id: item._id || item.id || Math.random().toString(36).slice(2, 9),
      author: {
        id: authorObj?.id || authorObj?._id || item.userId || item.adminId || 'unknown',
        name: authorName,
        verified: Boolean(item.adminId),
      },
      content: item.reply || item.content || '',
      createdAt: item.createdAt || new Date().toISOString(),
      likes: Array.isArray(item.likes) ? item.likes.length : item.likes || 0,
      attachment: item.attachment || item.file || null,
      voice: item.voice || null,
    };
  };

  React.useEffect(() => {
    const loadPost = async () => {
      try {
        const rawRes = await communityApi.getPostById(postId);
        const data = rawRes?.data || rawRes;
        if (data) {
          let comments: Comment[] = Array.isArray(data.comments)
            ? data.comments.map(mapApiReplyToComment)
            : [];

          // If replies are not embedded on post, fetch from /community-reply/get-all
          if (comments.length === 0) {
            try {
              const repliesRes = await communityReplyApi.getAllReplies();
              const rawReplies = Array.isArray(repliesRes)
                ? repliesRes
                : Array.isArray(repliesRes?.data)
                  ? repliesRes.data
                  : [];
              comments = rawReplies
                .filter((r: any) => {
                  const rPostId = typeof r.postId === 'object' ? r.postId?._id : r.postId;
                  return rPostId === postId;
                })
                .map(mapApiReplyToComment);
            } catch {
              // ignore reply list fetch error
            }
          }

          const authorObj = data.userId && typeof data.userId === 'object' ? data.userId : null;
          const mappedPost = {
            id: data._id || data.id || postId,
            title: data.title || 'Untitled',
            content: data.description || data.content || '',
            type: (data.type || 'question').toLowerCase(),
            author: {
              id: authorObj?.id || authorObj?._id || data.userId || data.adminId || 'unknown',
              name: authorObj?.displayName || authorObj?.fullName || 'User',
              verified: Boolean(data.adminId),
            },
            createdAt: data.createdAt || new Date().toISOString(),
            likes: Array.isArray(data.likes)
              ? data.likes.length
              : data.likesCount ?? data.likes ?? 0,
            tags: data.tags || [],
            comments,
          };
          setPost(mappedPost);
        }
      } catch (error) {
        console.error('Failed to load post:', error);
      }
    };
    if (postId) loadPost();
  }, [postId]);

  const toggleLike = async () => {
    if (!post) return;
    try {
      if (isLiked) {
        await communityApi.unlikePost(post.id);
        setPost({ ...post, likes: Math.max(0, post.likes - 1) });
        setIsLiked(false);
      } else {
        await communityApi.likePost(post.id);
        setPost({ ...post, likes: post.likes + 1 });
        setIsLiked(true);
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
    }
  };

  const handlePickImage = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });

      if (result.didCancel || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      if (asset.uri) {
        setAttachedFile({
          uri: asset.uri,
          name: asset.fileName || `reply_image_${Date.now()}.jpg`,
          type: asset.type || 'image/jpeg',
        });
      }
    } catch (err) {
      console.error('Image picker error:', err);
      AppNotify.show({
        type: 'error',
        text1: 'त्रुटि',
        text2: 'छवि चुनने में समस्या आई।',
      });
    }
  };

  const handleReply = async () => {
    const trimmed = replyText.trim();
    if ((!trimmed && !attachedFile) || isReplying || !post) return;

    try {
      setIsReplying(true);
      const rawUserId = user?.id || (user as any)?._id || (user as any)?.userId;
      const validUserId = await getValidUserId(rawUserId);

      const created = await communityReplyApi.createReply({
        postId: post.id,
        userId: validUserId,
        reply: trimmed || 'Attachment',
        file: attachedFile,
      });

      const newComment: Comment = created?._id
        ? mapApiReplyToComment(created)
        : {
            id: Math.random().toString(36).slice(2, 9),
            author: {
              id: validUserId,
              name: user?.displayName || user?.fullName || 'आप',
              verified: false,
            },
            content: trimmed || 'Attachment',
            createdAt: new Date().toISOString(),
            likes: 0,
            attachment: attachedFile ? attachedFile.uri : null,
          };

      setPost({ ...post, comments: [...post.comments, newComment] });
      setReplyText('');
      setAttachedFile(null);
      AppNotify.show({
        type: 'success',
        text1: 'सफल',
        text2: 'आपका उत्तर भेज दिया गया है।',
      });
    } catch (error) {
      console.error('Failed to post reply:', error);
    } finally {
      setIsReplying(false);
    }
  };

  const getBadgeColor = (type: PostType) => {
    switch (type) {
      case 'question':
        return '#F59E0B';
      case 'knowledge':
        return '#16A34A';
      case 'suggestion':
      default:
        return '#2563EB';
    }
  };

  if (!post) {
    return (
      <View
        style={[
          styles.container,
          { backgroundColor: colors.background, justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={{ color: colors.textLight, fontSize: 12, marginTop: 8 }}>लोड हो रहा है...</Text>
      </View>
    );
  }

  const canSend = (replyText.trim().length > 0 || Boolean(attachedFile)) && !isReplying;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="chevron-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Post</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Original Post */}
        <View style={styles.postSection}>
          <View style={styles.authorContainer}>
            <View style={[styles.avatar, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.avatarText, { color: colors.primary }]}>
                {post.author.name.charAt(0)}
              </Text>
            </View>
            <View>
              <View style={styles.nameRow}>
                <Text style={[styles.authorName, { color: colors.text }]}>{post.author.name}</Text>
                {post.author.verified && (
                  <Icon name="check-circle" size={14} color="#16A34A" style={styles.verified} />
                )}
              </View>
              <Text style={[styles.time, { color: colors.textLight }]}>
                {new Date(post.createdAt).toLocaleString()}
              </Text>
            </View>
          </View>

          <View style={[styles.badge, { backgroundColor: getBadgeColor(post.type) + '20' }]}>
            <Text style={[styles.badgeText, { color: getBadgeColor(post.type) }]}>
              {post.type.toUpperCase()}
            </Text>
          </View>

          <Text style={[styles.postTitle, { color: colors.text }]}>{post.title}</Text>
          <Text style={[styles.postContent, { color: colors.text }]}>{post.content}</Text>

          <View style={[styles.tagsContainer, { borderBottomColor: colors.border }]}>
            {post.tags?.map((tag: string) => (
              <View
                key={tag}
                style={[styles.tag, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Text style={[styles.tagText, { color: colors.textLight }]}>#{tag}</Text>
              </View>
            ))}
          </View>

          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={toggleLike}>
              <Icon name="heart" size={18} color={isLiked ? '#ef4444' : colors.textLight} />
              <Text style={[styles.actionText, { color: isLiked ? '#ef4444' : colors.textLight }]}>
                {post.likes} Likes
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Comments Section */}
        <Text style={[styles.commentsHeader, { color: colors.text }]}>
          Replies ({post.comments.length})
        </Text>

        {post.comments.map((comment: Comment) => {
          const attachmentUrl =
            typeof comment.attachment === 'string'
              ? comment.attachment
              : comment.attachment?.url || comment.attachment?.uri;
          const isImageAttachment =
            attachmentUrl && /\.(jpg|jpeg|png|gif|webp)$/i.test(attachmentUrl);

          return (
            <View
              key={comment.id}
              style={[
                styles.commentCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.authorContainer}>
                <View style={[styles.avatarSmall, { backgroundColor: colors.primary + '20' }]}>
                  <Text style={[styles.avatarTextSmall, { color: colors.primary }]}>
                    {comment.author.name.charAt(0)}
                  </Text>
                </View>
                <View>
                  <View style={styles.nameRow}>
                    <Text style={[styles.authorNameSmall, { color: colors.text }]}>
                      {comment.author.name}
                    </Text>
                    {comment.author.verified && (
                      <Icon
                        name="check-circle"
                        size={12}
                        color="#16A34A"
                        style={styles.verified}
                      />
                    )}
                  </View>
                  <Text style={[styles.timeSmall, { color: colors.textLight }]}>
                    {new Date(comment.createdAt).toLocaleString()}
                  </Text>
                </View>
              </View>
              <Text style={[styles.commentContent, { color: colors.text }]}>{comment.content}</Text>

              {attachmentUrl ? (
                isImageAttachment ? (
                  <Image
                    source={{ uri: attachmentUrl }}
                    style={styles.replyImagePreview}
                    resizeMode="cover"
                  />
                ) : (
                  <TouchableOpacity
                    style={[styles.attachmentLinkChip, { borderColor: colors.border }]}
                    onPress={() => Linking.openURL(attachmentUrl).catch(() => {})}
                  >
                    <Icon name="paperclip" size={12} color={colors.primary} />
                    <Text style={[styles.attachmentLinkText, { color: colors.primary }]}>
                      अटैचमेंट खोलें
                    </Text>
                  </TouchableOpacity>
                )
              ) : null}
            </View>
          );
        })}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Selected Attachment Preview Bar */}
      {attachedFile && (
        <View
          style={[
            styles.attachedPreviewBar,
            { backgroundColor: colors.surface, borderTopColor: colors.border },
          ]}
        >
          <Icon name="image" size={14} color={colors.primary} />
          <Text
            style={[styles.attachedFileName, { color: colors.text }]}
            numberOfLines={1}
          >
            {attachedFile.name}
          </Text>
          <TouchableOpacity onPress={() => setAttachedFile(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Icon name="x" size={16} color={colors.textLight} />
          </TouchableOpacity>
        </View>
      )}

      {/* Reply Input Bar */}
      <View
        style={[
          styles.inputBar,
          { backgroundColor: colors.surface, borderTopColor: colors.border },
        ]}
      >
        <TouchableOpacity
          style={[styles.attachButton, { borderColor: colors.border }]}
          onPress={handlePickImage}
          disabled={isReplying}
        >
          <Icon name="paperclip" size={18} color={colors.primary} />
        </TouchableOpacity>

        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
          placeholder="Add a reply..."
          placeholderTextColor={colors.textLight}
          value={replyText}
          onChangeText={setReplyText}
          multiline
        />

        <TouchableOpacity
          style={[
            styles.sendButton,
            { backgroundColor: canSend ? colors.primary : colors.border },
          ]}
          onPress={handleReply}
          disabled={!canSend}
        >
          {isReplying ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Icon name="send" size={18} color="#FFF" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 16,
    borderBottomWidth: 1,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 16.5, fontWeight: 'bold' },
  scrollContent: { padding: 16 },

  postSection: { marginBottom: 24 },
  authorContainer: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: 'bold' },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  authorName: { fontSize: 12.5, fontWeight: 'bold' },
  verified: { marginLeft: 4 },
  time: { fontSize: 11, marginTop: 2 },

  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  badgeText: { fontSize: 10.5, fontWeight: 'bold', letterSpacing: 0.5 },

  postTitle: { fontSize: 13.5, fontWeight: 'bold', marginBottom: 10 },
  postContent: { fontSize: 12, lineHeight: 22, marginBottom: 14 },

  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
    marginBottom: 8,
  },
  tagText: { fontSize: 11 },

  actionRow: { flexDirection: 'row', paddingTop: 14 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', marginRight: 24 },
  actionText: { marginLeft: 8, fontSize: 12, fontWeight: '500' },

  commentsHeader: { fontSize: 12.5, fontWeight: 'bold', marginBottom: 12 },
  commentCard: {
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
  avatarSmall: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarTextSmall: { fontSize: 12, fontWeight: 'bold' },
  authorNameSmall: { fontSize: 12, fontWeight: 'bold' },
  timeSmall: { fontSize: 10, marginTop: 2 },
  commentContent: { fontSize: 12, lineHeight: 20, marginTop: 8 },
  replyImagePreview: {
    width: '100%',
    height: 150,
    borderRadius: 8,
    marginTop: 8,
  },
  attachmentLinkChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    marginTop: 8,
    gap: 6,
  },
  attachmentLinkText: {
    fontSize: 11,
    fontWeight: '600',
  },

  attachedPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  attachedFileName: {
    flex: 1,
    fontSize: 11.5,
  },
  inputBar: {
    flexDirection: 'row',
    padding: 12,
    paddingBottom: Platform.OS === 'ios' ? 28 : 12,
    borderTopWidth: 1,
    alignItems: 'flex-end',
    gap: 8,
  },
  attachButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingTop: 9,
    paddingBottom: 9,
    minHeight: 40,
    maxHeight: 100,
    fontSize: 12,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PostDetailScreen;
