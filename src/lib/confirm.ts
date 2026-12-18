import { Alert, Platform } from 'react-native';

export function confirmAction(message: string, okLabel = 'OK'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((res) =>
    Alert.alert('Confirm', message, [
      { text: 'Cancel', style: 'cancel', onPress: () => res(false) },
      { text: okLabel, onPress: () => res(true) },
    ]));
}
