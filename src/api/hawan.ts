import { axiosInstance } from './axios';
import {
  HawanCategory,
  HawanCategoryQueryParams,
  HawanContentItem,
  HawanContentQueryParams,
  HawanSubCategory,
  HawanSubcategoryQueryParams,
} from '../types/hawan';

const extractArray = <T>(payload: any): T[] => {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
};

export const hawanApi = {
  /**
   * 1. Get All Havan Categories
   * GET /havan/categories
   */
  getCategories: async (params?: HawanCategoryQueryParams): Promise<HawanCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
      if (params.search) cleanParams.search = params.search;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
    }

    const response = await axiosInstance.get('/havan/categories', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanCategory>(response.data).filter((c) => Boolean(c._id && c.name));
  },

  /**
   * 2. Get All Havan Subcategories
   * GET /havan/subcategories
   */
  getSubcategories: async (params?: HawanSubcategoryQueryParams): Promise<HawanSubCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.categoryId) cleanParams.categoryId = params.categoryId;
      if (params.parentSubcategoryId !== undefined) cleanParams.parentSubcategoryId = params.parentSubcategoryId;
      if (params.level !== undefined) cleanParams.level = params.level;
      if (params.tree !== undefined) cleanParams.tree = params.tree;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
      if (params.search) cleanParams.search = params.search;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
    }

    const response = await axiosInstance.get('/havan/subcategories', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanSubCategory>(response.data).filter((s) => Boolean(s._id && s.name));
  },

  /**
   * 3. Get Subcategories By Category ID
   * GET /havan/categories/:categoryId/subcategories
   */
  getSubcategoriesByCategoryId: async (
    categoryId: string,
    params?: { tree?: boolean; parentSubcategoryId?: string | null; isActive?: boolean }
  ): Promise<HawanSubCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.tree !== undefined) cleanParams.tree = params.tree;
      if (params.parentSubcategoryId !== undefined) cleanParams.parentSubcategoryId = params.parentSubcategoryId;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
    }

    const response = await axiosInstance.get(`/havan/categories/${categoryId}/subcategories`, {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanSubCategory>(response.data).filter((s) => Boolean(s._id && s.name));
  },

  /**
   * 4. Get Complete Havan Subcategory Tree
   * GET /havan/subcategories/tree
   */
  getSubcategoryTree: async (params?: { categoryId?: string; isActive?: boolean }): Promise<HawanSubCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.categoryId) cleanParams.categoryId = params.categoryId;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
    }

    const response = await axiosInstance.get('/havan/subcategories/tree', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanSubCategory>(response.data);
  },

  /**
   * 5. Get Havan Subcategory By ID
   * GET /havan/subcategories/:id
   */
  getSubcategoryById: async (id: string): Promise<HawanSubCategory> => {
    const response = await axiosInstance.get(`/havan/subcategories/${id}`);
    const payload = response.data;
    const item = payload && typeof payload === 'object' && 'data' in payload && payload.data ? payload.data : payload;
    if (!item || !item._id) {
      throw new Error('Havan subcategory not found');
    }
    return item;
  },

  /**
   * 6. Get Child Subcategories
   * GET /havan/subcategories/:id/children
   */
  getChildSubcategories: async (
    id: string,
    params?: { recursive?: boolean; isActive?: boolean }
  ): Promise<HawanSubCategory[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.recursive !== undefined) cleanParams.recursive = params.recursive;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
    }

    const response = await axiosInstance.get(`/havan/subcategories/${id}/children`, {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanSubCategory>(response.data).filter((s) => Boolean(s._id && s.name));
  },

  /**
   * 7. Get All Havan Content
   * GET /havan/content
   */
  getAllContent: async (params?: HawanContentQueryParams): Promise<HawanContentItem[]> => {
    const cleanParams: Record<string, any> = {};
    if (params) {
      if (params.categoryId) cleanParams.categoryId = params.categoryId;
      if (params.subcategoryId) cleanParams.subcategoryId = params.subcategoryId;
      if (params.includeDescendants !== undefined) cleanParams.includeDescendants = params.includeDescendants;
      if (params.isActive !== undefined) cleanParams.isActive = params.isActive;
      if (params.search) cleanParams.search = params.search;
      if (params.page !== undefined) cleanParams.page = params.page;
      if (params.limit !== undefined) cleanParams.limit = params.limit;
    }

    const response = await axiosInstance.get('/havan/content', {
      params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
    });
    return extractArray<HawanContentItem>(response.data).filter((item) => Boolean(item._id && item.title));
  },
};
