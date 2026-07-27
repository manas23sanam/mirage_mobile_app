import { create } from 'zustand';

export interface AlertButton {
  text: string;
  style?: 'cancel' | 'destructive' | 'default';
  onPress?: () => void | Promise<void>;
}

interface AlertState {
  isVisible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  showAlert: (title: string, message?: string, buttons?: AlertButton[]) => void;
  hideAlert: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  isVisible: false,
  title: '',
  message: '',
  buttons: [],
  showAlert: (title, message = '', buttons = []) => {
    // If no buttons provided, create a default "OK" button
    const defaultButtons: AlertButton[] = buttons.length > 0 ? buttons : [
      { text: 'OK', style: 'default' }
    ];
    set({
      isVisible: true,
      title,
      message,
      buttons: defaultButtons,
    });
  },
  hideAlert: () => set({ isVisible: false }),
}));
