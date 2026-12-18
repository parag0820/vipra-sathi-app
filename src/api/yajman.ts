import { axiosInstance } from './axios';
import { getValidUserId, isValidMongoId } from '../utils/objectId';

export interface YajmanApiPayload {
  userId: string;
  name: string;
  email?: string;
  callingMobileNumber: string;
  whatsappMobileNumber?: string;
  birthday?: string;
  anniversary?: string;
  yearlyFixedProgramDate?: string;
  city?: string;
  state?: string;
  address?: string;
  categoryId?: string | string[];
  date?: string; // kycDate
  remark?: string;
}

const normalizeCategoryId = (catId?: string | string[]): string | undefined => {
  if (Array.isArray(catId)) {
    const found = catId.find((id) => isValidMongoId(id));
    return found ? found.trim() : undefined;
  }
  return isValidMongoId(catId) ? catId.trim() : undefined;
};

export const yajmanApi = {
  create: async (data: YajmanApiPayload) => {
    const payload: Record<string, any> = { ...data };
    payload.userId = await getValidUserId(data.userId);

    const singleCategoryId = normalizeCategoryId(data.categoryId);
    if (singleCategoryId) {
      payload.categoryId = singleCategoryId;
    } else {
      delete payload.categoryId;
    }

    const response = await axiosInstance.post('/yajman-entry/create', payload);
    return response.data;
  },

  update: async (id: string, data: Partial<YajmanApiPayload>) => {
    const payload: Record<string, any> = { ...data };
    if (data.userId) {
      payload.userId = await getValidUserId(data.userId);
    }

    const singleCategoryId = normalizeCategoryId(data.categoryId);
    if (singleCategoryId) {
      payload.categoryId = singleCategoryId;
    } else {
      delete payload.categoryId;
    }

    const response = await axiosInstance.put(`/yajman-entry/update/${id}`, payload);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/yajman-entry/delete/${id}`);
    return response.data;
  },

  getById: async (id: string) => {
    const response = await axiosInstance.get(`/yajman-entry/get-by-id/${id}`);
    return response.data;
  },

  getByUserId: async (userId: string) => {
    const validId = await getValidUserId(userId);
    const response = await axiosInstance.get(`/yajman-entry/get-by-userId/${validId}`);
    return response.data;
  },

  getCategories: async () => {
    const response = await axiosInstance.get('/yajman-category/get-all');
    return response.data;
  },
};
