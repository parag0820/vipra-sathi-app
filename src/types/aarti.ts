export interface AartiCategory {
  _id: string;
  categoryName: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  count?: number;
}

export interface AartiSubCategoryParentRef {
  _id: string;
  subCategoryName: string;
  parentSubCategoryId?: string | null;
  level?: number;
  title?: string;
}

export interface AartiCategoryRef {
  _id: string;
  categoryName: string;
}

export interface AartiSubCategory {
  _id: string;
  categoryId: AartiCategoryRef | string;
  parentSubCategoryId?: AartiSubCategoryParentRef | string | null;
  subCategoryName: string;
  description?: string;
  level?: number;
  sortOrder?: number;
  isActive?: boolean;
  title?: string;
  textEditor?: string;
  completeContent?: string;
  audioFile?: string;
  pdf?: string;
  isFavorite?: boolean;
  createdAt?: string;
  updatedAt?: string;
  children?: AartiSubCategory[];
  ancestors?: Array<{
    _id: string;
    subCategoryName: string;
    level?: number;
  }>;
}

export interface AartiSubCategoryQueryParams {
  categoryId?: string;
  parentSubCategoryId?: string | null;
  level?: number;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}
