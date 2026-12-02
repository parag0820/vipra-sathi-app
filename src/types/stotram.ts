export interface StotramCategory {
  _id: string;
  categoryName: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  count?: number;
}

export interface StotramSubCategoryParentRef {
  _id: string;
  subCategoryName: string;
  parentSubCategoryId?: string | null;
  level?: number;
  title?: string;
}

export interface StotramCategoryRef {
  _id: string;
  categoryName: string;
}

export interface StotramSubCategory {
  _id: string;
  categoryId: StotramCategoryRef | string;
  parentSubCategoryId?: StotramSubCategoryParentRef | string | null;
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
  children?: StotramSubCategory[];
  ancestors?: Array<{
    _id: string;
    subCategoryName: string;
    level?: number;
  }>;
}

export interface StotramSubCategoryQueryParams {
  categoryId?: string;
  parentSubCategoryId?: string | null;
  level?: number;
  isActive?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}
