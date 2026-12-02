import { api } from './api';
import type { Session } from './session';

export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
const post = <T,>(path: string, body: object) => api<T>('/auth/' + path, { method: 'POST', body });

export const checkEmail = (email: string) => post<{ exists: boolean }>('check-email', { email });
export const login = (email: string, password: string) => post<Session>('login', { email, password, mobile: true });
export const register = (email: string, password: string, username: string) =>
  post<{ delivered: boolean; message: string }>('register', { email, password, username });
export const verifyOtp = (email: string, otp: string) => post<Session>('verify-otp', { email, otp, mobile: true });
export const resendOtp = (email: string) => post('resend-otp', { email });
export const forgotPassword = (email: string) => post('forgot-password', { email });
export const resetPassword = (email: string, otp: string, password: string) =>
  post<{ message: string }>('reset-password', { email, otp, password });
