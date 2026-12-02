/**
 * Photos people really took of their own meals, shipped with the demo. A rating points at one
 * with `photoUri: 'own:<key>'`. Everything else in the demo has no photo: none are faked.
 */
export const OWN_PHOTOS: Record<string, number> = {
  'own:hiho-double': require('../../assets/reviews/hiho-double.jpg'),
  'own:banadir-mixed-plate': require('../../assets/reviews/banadir-mixed-plate.jpg'),
  'own:dogschicks-front': require('../../assets/reviews/dogschicks-front.jpg'),
  'own:avatar-ahmed': require('../../assets/reviews/avatar-ahmed.jpg'),
};

/** An image source for a photo uri: a bundled own photo, or a remote/local file uri. */
export const photoSource = (uri: string) => OWN_PHOTOS[uri] ?? { uri };
