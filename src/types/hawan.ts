export interface HawanCategory {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HawanCategoryRef {
  _id: string;
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface HawanSubCategory {
  _id: string;
  categoryId: HawanCategoryRef | string;
  parentSubcategoryId?: HawanSubCategory | string | null;
  name: string;
  description?: string;
  level?: number;
  sortOrder?: number;
  isActive?: boolean;
  children?: HawanSubCategory[];
  createdAt?: string;
  updatedAt?: string;
}

export interface HawanContentItem {
  _id: string;
  categoryId: HawanCategoryRef | string;
  subcategoryId?: HawanSubCategory | string | null;
  title: string;
  subtitle?: string;
  description?: string;
  completeContent?: string;
  textEditor?: string;
  audioFile?: string;
  pdf?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface HawanCategoryQueryParams {
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface HawanSubcategoryQueryParams {
  categoryId?: string;
  parentSubcategoryId?: string | null;
  level?: number;
  tree?: boolean;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export interface HawanContentQueryParams {
  categoryId?: string;
  subcategoryId?: string;
  includeDescendants?: boolean;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}
