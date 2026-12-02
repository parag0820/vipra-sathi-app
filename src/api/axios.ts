import axios from 'axios';
import { AppNotify } from '../utils/appNotify';

import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL = 'http://backend.viprasaarthi.com';
export const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

axiosInstance.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // ignore token retrieval error
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || error.message || 'An unexpected error occurred';
    AppNotify.show({
      type: 'error',
      text1: 'Error',
      text2: message,
    });
    return Promise.reject(error);
  }
);
