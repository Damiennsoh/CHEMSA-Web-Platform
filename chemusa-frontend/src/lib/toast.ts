export type ToastType = 'success' | 'error' | 'info';

export interface ToastDetail {
  type: ToastType;
  message: string;
}

export const toast = {
  success: (message: string) => emit('success', message),
  error: (message: string) => emit('error', message),
  info: (message: string) => emit('info', message),
};

function emit(type: ToastType, message: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ToastDetail>('app-toast', { detail: { type, message } }));
}
