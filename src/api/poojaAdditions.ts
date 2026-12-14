import { API_BASE_URL, axiosInstance } from './axios';
import {
  MandalamCategoryItem,
  MandalamItem,
  MandalamListQueryParams,
  PaginationParams,
  SacredCategoryItem,
  SacredContentItem,
  SacredListQueryParams,
  SacredSectionKey,
} from '../types/poojaAdditions';

interface ApiListResponse<T> {
  success?: boolean;
  message?: string;
  count?: number;
  data?: T[];
}

interface ApiSingleResponse<T> {
  success?: boolean;
  message?: string;
  data?: T;
}

const unwrapList = <T>(resData: ApiListResponse<T> | T[]): T[] => {
  if (Array.isArray(resData)) return resData;
  return Array.isArray(resData?.data) ? resData.data : [];
};

const unwrapSingle = <T>(resData: ApiSingleResponse<T> | T): T => {
  if (resData && typeof resData === 'object' && 'data' in resData && resData.data) {
    return resData.data;
  }
  return resData as T;
};

const resolveImageUrl = (raw?: string): string => {
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  const base = API_BASE_URL.replace(/\/+$/, '');
  const path = raw.startsWith('/') ? raw : `/${raw}`;
  return `${base}${path}`;
};

/** GET-only API client for Mandalam & Mandalam Categories */
export const mandalamApi = {
  getCategories: async (params?: PaginationParams): Promise<MandalamCategoryItem[]> => {
    const res = await axiosInstance.get<ApiListResponse<MandalamCategoryItem>>(
      '/mandalam-category/get-all',
      { params },
    );
    return unwrapList(res.data);
  },

  getAll: async (params?: MandalamListQueryParams): Promise<MandalamItem[]> => {
    const res = await axiosInstance.get<ApiListResponse<MandalamItem>>('/mandalam/get-all', {
      params,
    });
    return unwrapList(res.data).map((item) => ({
      ...item,
      images: Array.isArray(item.images)
        ? item.images.map(resolveImageUrl).filter(Boolean)
        : [],
    }));
  },
};

/** Factory for GET-only Category & Content APIs (Sankalp, Pushpanjali, Prathna) */
const createSacredApi = (slug: SacredSectionKey) => ({
  getCategories: async (params?: PaginationParams): Promise<SacredCategoryItem[]> => {
    const res = await axiosInstance.get<ApiListResponse<SacredCategoryItem>>(
      `/${slug}-category/get-all`,
      { params },
    );
    return unwrapList(res.data);
  },

  getCategoryById: async (id: string): Promise<SacredCategoryItem> => {
    const res = await axiosInstance.get<ApiSingleResponse<SacredCategoryItem>>(
      `/${slug}-category/get-by-id/${id}`,
    );
    return unwrapSingle(res.data);
  },

  getAll: async (params?: SacredListQueryParams): Promise<SacredContentItem[]> => {
    const res = await axiosInstance.get<ApiListResponse<SacredContentItem>>(
      `/${slug}/get-all`,
      { params },
    );
    return unwrapList(res.data);
  },

  getByCategory: async (categoryId: string): Promise<SacredContentItem[]> => {
    const res = await axiosInstance.get<ApiListResponse<SacredContentItem>>(
      `/${slug}/get-by-category/${categoryId}`,
    );
    return unwrapList(res.data);
  },

  getById: async (id: string): Promise<SacredContentItem> => {
    const res = await axiosInstance.get<ApiSingleResponse<SacredContentItem>>(
      `/${slug}/get-by-id/${id}`,
    );
    return unwrapSingle(res.data);
  },
});

export const sankalpApi = createSacredApi('sankalp');
export const pushpanjaliApi = createSacredApi('pushpanjali');
export const prathnaApi = createSacredApi('prathna');

export const sacredApiBySection: Record<SacredSectionKey, ReturnType<typeof createSacredApi>> = {
  sankalp: sankalpApi,
  pushpanjali: pushpanjaliApi,
  prathna: prathnaApi,
};
