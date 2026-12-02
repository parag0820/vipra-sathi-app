import { axiosInstance } from './axios';
import { getValidUserId } from '../utils/objectId';
import { SavedKundali } from '../data/mockKundali';
import {
  CreateKundaliPayload,
  GetKundalisByUserParams,
  KundaliApiItem,
} from '../types/kundali';

/**
 * Converts DD/MM/YYYY to YYYY-MM-DD for backend API payloads.
 * Returns original string if already ISO or unrecognized.
 */
export const formatDateForKundaliApi = (dob: string): string => {
  const trimmed = dob.trim();
  const ddmmyyyy = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (ddmmyyyy) {
    const [, day, month, year] = ddmmyyyy;
    return `${year}-${month}-${day}`;
  }
  return trimmed;
};

/**
 * Converts YYYY-MM-DD (or ISO timestamp) to DD/MM/YYYY for UI display.
 */
export const formatDateForKundaliDisplay = (dateStr?: string): string => {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, year, month, day] = isoMatch;
    return `${day}/${month}/${year}`;
  }
  return trimmed;
};

const formatSavedAtLabel = (createdAt?: string): string => {
  if (!createdAt) return 'सहेजी गई';
  const parsed = new Date(createdAt);
  if (Number.isNaN(parsed.getTime())) return 'सहेजी गई';
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
};

export const mapApiToSavedKundali = (item: KundaliApiItem): SavedKundali => {
  const rawGender = String(item.gender || 'MALE').toUpperCase();
  const gender: 'male' | 'female' = rawGender === 'FEMALE' ? 'female' : 'male';

  return {
    id: item._id || item.id || `k_${Date.now()}`,
    name: item.name || '',
    gender,
    dob: formatDateForKundaliDisplay(item.dateOfBirth),
    tob: item.timeOfBirth || '',
    place: item.birthPlace || '',
    rashi: item.rashi,
    nakshatra: item.nakshatra,
    lagna: item.lagna,
    savedAt: formatSavedAtLabel(item.createdAt),
  };
};

interface KundaliCreateResponse {
  success?: boolean;
  message?: string;
  data?: KundaliApiItem;
}

interface KundaliListResponse {
  success?: boolean;
  message?: string;
  count?: number;
  data?: KundaliApiItem[];
}

export const kundaliApi = {
  /**
   * Create Kundali Profile
   * POST /kundali/create
   */
  create: async (payload: CreateKundaliPayload): Promise<KundaliApiItem> => {
    const validUserId = await getValidUserId(payload.userId);
    const body: CreateKundaliPayload = {
      ...payload,
      userId: validUserId,
      dateOfBirth: formatDateForKundaliApi(payload.dateOfBirth),
    };

    const response = await axiosInstance.post<KundaliCreateResponse | KundaliApiItem>(
      '/kundali/create',
      body
    );

    const resData = response.data;
    if (resData && typeof resData === 'object' && 'data' in resData && resData.data) {
      return resData.data;
    }
    return resData as KundaliApiItem;
  },

  /**
   * Get Kundalis By User ID
   * GET /kundali/get-by-user/:userId
   */
  getByUserId: async (
    userId: string,
    params?: GetKundalisByUserParams
  ): Promise<SavedKundali[]> => {
    const validUserId = await getValidUserId(userId);
    const cleanParams: Record<string, any> = {};

    if (params?.saveKundali !== undefined) {
      cleanParams.saveKundali = params.saveKundali;
    }
    if (params?.search && params.search.trim().length > 0) {
      cleanParams.search = params.search.trim();
    }

    const response = await axiosInstance.get<KundaliListResponse | KundaliApiItem[]>(
      `/kundali/get-by-user/${validUserId}`,
      {
        params: Object.keys(cleanParams).length > 0 ? cleanParams : undefined,
      }
    );

    const payload = response.data;
    const rawList: KundaliApiItem[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.data)
        ? payload.data
        : [];

    return rawList.map(mapApiToSavedKundali);
  },
};
