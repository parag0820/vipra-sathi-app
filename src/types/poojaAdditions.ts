export type SacredSectionKey = 'prathna' | 'sankalp' | 'pushpanjali';

export interface SacredCategoryItem {
  _id: string;
  name: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SacredContentItem {
  _id: string;
  title: string;
  description?: string;
  completeContent?: string;
  categoryId?: { _id: string; name: string } | string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MandalamCategoryItem {
  _id: string;
  title: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MandalamItem {
  _id: string;
  title: string;
  description?: string;
  images?: string[];
  categoryId?: { _id: string; title?: string; name?: string } | string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface SacredListQueryParams extends PaginationParams {
  categoryId?: string;
}

export interface MandalamListQueryParams extends PaginationParams {
  categoryId?: string;
}
