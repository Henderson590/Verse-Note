import { useColorScheme } from 'react-native';

export type Theme = {
  bg: string; card: string; text: string; sub: string; line: string; accent: string; danger: string;
};
const light: Theme = { bg: '#f2f2f7', card: '#ffffff', text: '#1c1c1e', sub: '#6e6e73', line: '#d8d8dc', accent: '#b8860b', danger: '#d70015' };
const dark: Theme = { bg: '#000000', card: '#1c1c1e', text: '#f5f5f7', sub: '#98989f', line: '#38383a', accent: '#e0b040', danger: '#ff453a' };

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
