import { axiosInstance } from './axios';
import {
  AartiCategory,
  AartiSubCategory,
  AartiSubCategoryQueryParams,
} from '../types/aarti';

export const aartiCategoryApi = {
  getAll: async (): Promise<AartiCategory[]> => {
    const response = await axiosInstance.get<{
      success?: boolean;
      message?: string;
      count?: number;
      data?: AartiCategory[];
    }>('/aarti-category/get-all');

    const payload = response.data;
    const rawList: AartiCategory[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rawList.filter((cat) => Boolean(cat._id && cat.categoryName));
  },
};

export const aartiSubCategoryApi = {
  getAll: async (params?: AartiSubCategoryQueryParams): Promise<AartiSubCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.categoryId) cleanParams.categoryId = params.categoryId;
      if (params.parentSubCategoryId !== undefined) cleanParams.parentSubCategoryId = params.parentSubCategoryId;
      if (params.level !== undefined) cleanParams.level = params.level;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
      if (params.search) cleanParams.search = params.search;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
    }

    const response = await axiosInstance.get<{
      success?: boolean;
      message?: string;
      count?: number;
      data?: AartiSubCategory[];
    }>('/aarti-sub-category/get-all', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });

    const payload = response.data;
    const rawList: AartiSubCategory[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rawList.filter((sub) => Boolean(sub._id && sub.subCategoryName));
  },

  getById: async (id: string): Promise<AartiSubCategory> => {
    const response = await axiosInstance.get<{
      success?: boolean;
      message?: string;
      data?: AartiSubCategory;
    }>(`/aarti-sub-category/get-by-id/${id}`);

    const payload = response.data;
    const item =
      payload && typeof payload === 'object' && 'data' in payload && payload.data
        ? payload.data
        : (payload as unknown as AartiSubCategory);

    if (!item || !item._id) {
      throw new Error('Aarti details not found');
    }

    return item;
  },
};
