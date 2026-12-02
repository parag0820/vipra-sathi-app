import { axiosInstance } from './axios';
import {
  StotramCategory,
  StotramSubCategory,
  StotramSubCategoryQueryParams,
} from '../types/stotram';

export const stotramCategoryApi = {
  getAll: async (): Promise<StotramCategory[]> => {
    const response = await axiosInstance.get<{
      success?: boolean;
      message?: string;
      count?: number;
      data?: StotramCategory[];
    }>('/stotram-category/get-all');

    const payload = response.data;
    const rawList: StotramCategory[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rawList.filter((cat) => Boolean(cat._id && cat.categoryName));
  },
};

export const stotramSubCategoryApi = {
  getAll: async (params?: StotramSubCategoryQueryParams): Promise<StotramSubCategory[]> => {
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
      data?: StotramSubCategory[];
    }>('/stotram-sub-category/get-all', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });

    const payload = response.data;
    const rawList: StotramSubCategory[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rawList.filter((sub) => Boolean(sub._id && sub.subCategoryName));
  },

  getById: async (id: string): Promise<StotramSubCategory> => {
    const response = await axiosInstance.get<{
      success?: boolean;
      message?: string;
      data?: StotramSubCategory;
    }>(`/stotram-sub-category/get-by-id/${id}`);

    const payload = response.data;
    const item =
      payload && typeof payload === 'object' && 'data' in payload && payload.data
        ? payload.data
        : (payload as unknown as StotramSubCategory);

    if (!item || !item._id) {
      throw new Error('Stotram details not found');
    }

    return item;
  },
};
