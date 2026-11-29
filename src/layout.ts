import { Platform, useWindowDimensions } from 'react-native';

/** On wide web screens the app sits in a phone-width column (DESIGN.md section 6). */
export const APP_MAX_WIDTH = 440;

/** Width of the app column: the window on phones, capped on wide web screens. */
export function useAppWidth() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' ? Math.min(width, APP_MAX_WIDTH) : width;
}
