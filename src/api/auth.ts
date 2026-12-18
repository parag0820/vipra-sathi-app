import { axiosInstance } from './axios';

export interface SendOtpResponse {
  success?: boolean;
  message?: string;
  sessionId?: string;
  data?: {
    sessionId?: string;
    mobileNumber?: string;
    expiresIn?: number;
  };
}

export interface VerifyOtpResponse {
  success?: boolean;
  message?: string;
  token?: string;
  accessToken?: string;
  registrationToken?: string;
  requiresSignup?: boolean;
  isNewUser?: boolean;
  user?: any;
  data?: {
    token?: string;
    accessToken?: string;
    registrationToken?: string;
    requiresSignup?: boolean;
    isNewUser?: boolean;
    user?: any;
  };
}

export interface SignupPayload {
  registrationToken: string;
  fullName: string;
  displayName: string;
  email: string;
}

export const authApi = {
  /** POST /auth/send-otp */
  sendOtp: async (mobileNumber: string): Promise<SendOtpResponse> => {
    const res = await axiosInstance.post<SendOtpResponse>('/auth/send-otp', {
      mobileNumber,
    });
    return res.data;
  },

  /** POST /auth/resend-otp */
  resendOtp: async (sessionId: string): Promise<SendOtpResponse> => {
    const res = await axiosInstance.post<SendOtpResponse>('/auth/resend-otp', {
      sessionId,
    });
    return res.data;
  },

  /** POST /auth/verify-otp */
  verifyOtp: async (sessionId: string, otp: string): Promise<VerifyOtpResponse> => {
    const res = await axiosInstance.post<VerifyOtpResponse>('/auth/verify-otp', {
      sessionId,
      otp,
    });
    return res.data;
  },

  /** POST /auth/signup */
  signup: async (payload: SignupPayload): Promise<VerifyOtpResponse> => {
    const res = await axiosInstance.post<VerifyOtpResponse>('/auth/signup', payload);
    return res.data;
  },

  /** GET /auth/me */
  getMe: async (): Promise<any> => {
    const res = await axiosInstance.get('/auth/me');
    return res.data;
  },

  /** GET /auth/get-by-id/:id */
  getById: async (id: string): Promise<any> => {
    const res = await axiosInstance.get(`/auth/get-by-id/${id}`);
    return res.data;
  },

  /** PUT /auth/update/:id */
  updateById: async (id: string, data: Record<string, any>): Promise<any> => {
    const res = await axiosInstance.put(`/auth/update/${id}`, data);
    return res.data;
  },

  /** GET /auth/health */
  health: async (): Promise<any> => {
    const res = await axiosInstance.get('/auth/health');
    return res.data;
  },
};
