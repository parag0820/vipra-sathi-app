export type KundaliGender = 'MALE' | 'FEMALE';

export interface CreateKundaliPayload {
  userId: string;
  name: string;
  gender: KundaliGender;
  dateOfBirth: string;
  timeOfBirth: string;
  birthPlace: string;
  saveKundali: boolean;
}

export interface KundaliApiItem {
  _id?: string;
  id?: string;
  userId?: string;
  name: string;
  gender: KundaliGender | 'male' | 'female';
  dateOfBirth: string;
  timeOfBirth: string;
  birthPlace: string;
  saveKundali?: boolean;
  rashi?: string;
  nakshatra?: string;
  lagna?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetKundalisByUserParams {
  saveKundali?: boolean;
  search?: string;
}
