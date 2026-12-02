export type NotifyType = 'success' | 'error' | 'info' | 'warning';

export interface NotifyPayload {
  type?: NotifyType;
  text1: string;
  text2?: string;
  duration?: number;
}

type NotifyListener = (payload: NotifyPayload) => void;

class AppNotifyManager {
  private listener: NotifyListener | null = null;

  register(listener: NotifyListener) {
    this.listener = listener;
  }

  unregister() {
    this.listener = null;
  }

  show(payload: NotifyPayload) {
    if (this.listener) {
      this.listener(payload);
    }
  }
}

export const AppNotify = new AppNotifyManager();
