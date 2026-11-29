// Motion tokens. See DESIGN.md section 5. Curves follow Emil Kowalski's animate-expo rules:
// strong ease-out for anything responding, never ease-in, nothing over 300ms.
import { Easing, cubicBezier } from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
export const EASE_IN_OUT = Easing.bezier(0.77, 0, 0.175, 1);

/** Same curves for Reanimated CSS transitions. */
export const CSS_EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);

export const duration = {
  press: 120,
  select: 160,
  pop: 200,
  enter: 240,
} as const;

/** Scale a pressable settles at while the finger is down. */
export const PRESS_SCALE = 0.97;
