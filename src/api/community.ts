import axios from 'axios';
import { API_BASE_URL, axiosInstance } from './axios';
import { getValidUserId } from '../utils/objectId';

// Static IDs as fallback for legacy post endpoints
const STATIC_USER_ID = 'STATIC_USER_123';
const STATIC_ADMIN_ID = 'STATIC_ADMIN_123';

export interface CreatePostPayload {
  title: string;
  description: string;
  type: string;
  tags?: string[];
}

export const communityApi = {
  createPost: async (data: CreatePostPayload) => {
    const payload = {
      ...data,
      userId: STATIC_USER_ID,
      adminId: STATIC_ADMIN_ID,
    };
    const response = await axios.post(`${API_BASE_URL}/community-post/create`, payload);
    return response.data;
  },

  getAllPosts: async () => {
    const response = await axios.get(`${API_BASE_URL}/community-post/get-all`);
    return response.data;
  },

  getPostById: async (id: string) => {
    const response = await axios.get(`${API_BASE_URL}/community-post/get-by-id/${id}`);
    return response.data;
  },

  updatePost: async (id: string, data: CreatePostPayload) => {
    const payload = {
      ...data,
      userId: STATIC_USER_ID,
      adminId: STATIC_ADMIN_ID,
    };
    const response = await axios.put(`${API_BASE_URL}/community-post/update/${id}`, payload);
    return response.data;
  },

  deletePost: async (id: string) => {
    const response = await axios.delete(`${API_BASE_URL}/community-post/delete/${id}`);
    return response.data;
  },

  getPostsByUserId: async (userId: string) => {
    const response = await axios.get(`${API_BASE_URL}/community-post/get-by-userid/${userId}`);
    return response.data;
  },

  getPostsByAdminId: async (adminId: string) => {
    const response = await axios.get(`${API_BASE_URL}/community-post/get-by-adminid/${adminId}`);
    return response.data;
  },

  likePost: async (id: string) => {
    const payload = {
      userId: STATIC_USER_ID,
      adminId: STATIC_ADMIN_ID,
    };
    const response = await axios.post(`${API_BASE_URL}/community-post/like/${id}`, payload);
    return response.data;
  },

  unlikePost: async (id: string) => {
    const payload = {
      userId: STATIC_USER_ID,
      adminId: STATIC_ADMIN_ID,
    };
    const response = await axios.post(`${API_BASE_URL}/community-post/unlike/${id}`, payload);
    return response.data;
  },
};

export interface ReplyMediaFile {
  uri: string;
  name: string;
  type: string;
}

export interface CreateReplyPayload {
  postId: string;
  userId?: string;
  adminId?: string;
  reply: string;
  file?: ReplyMediaFile | null;
  voice?: ReplyMediaFile | null;
}

export const communityReplyApi = {
  /**
   * Create Community Reply
   * POST /community-reply/create
   * Supports JSON or multipart/form-data when file (PDF/Image) or voice (Audio) is provided.
   */
  createReply: async (data: CreateReplyPayload) => {
    const resolvedUserId = data.adminId ? undefined : await getValidUserId(data.userId);
    const hasMedia = Boolean(data.file || data.voice);

    if (hasMedia) {
      const formData = new FormData();
      formData.append('postId', data.postId);
      if (data.adminId) {
        formData.append('adminId', data.adminId);
      } else if (resolvedUserId) {
        formData.append('userId', resolvedUserId);
      }
      formData.append('reply', data.reply);

      if (data.file) {
        formData.append('file', {
          uri: data.file.uri,
          name: data.file.name,
          type: data.file.type,
        } as any);
      }

      if (data.voice) {
        formData.append('voice', {
          uri: data.voice.uri,
          name: data.voice.name,
          type: data.voice.type,
        } as any);
      }

      const response = await axiosInstance.post('/community-reply/create', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data?.data || response.data;
    }

    const payload: Record<string, any> = {
      postId: data.postId,
      reply: data.reply,
    };
    if (data.adminId) {
      payload.adminId = data.adminId;
    } else if (resolvedUserId) {
      payload.userId = resolvedUserId;
    }

    const response = await axiosInstance.post('/community-reply/create', payload);
    return response.data?.data || response.data;
  },

  getAllReplies: async () => {
    const response = await axiosInstance.get('/community-reply/get-all');
    return response.data;
  },

  getReplyById: async (id: string) => {
    const response = await axiosInstance.get(`/community-reply/get-by-id/${id}`);
    return response.data;
  },

  updateReply: async (id: string, reply: string) => {
    const payload = { reply };
    const response = await axiosInstance.put(`/community-reply/update/${id}`, payload);
    return response.data;
  },

  deleteReply: async (id: string) => {
    const response = await axiosInstance.delete(`/community-reply/delete/${id}`);
    return response.data;
  },

  getRepliesByUserId: async (userId: string) => {
    const validId = await getValidUserId(userId);
    const response = await axiosInstance.get(`/community-reply/get-by-userid/${validId}`);
    return response.data;
  },

  getRepliesByAdminId: async (adminId: string) => {
    const response = await axiosInstance.get(`/community-reply/get-by-adminid/${adminId}`);
    return response.data;
  },
};
