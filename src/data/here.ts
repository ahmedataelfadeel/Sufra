// Pure: the last known "you are here", set by src/data/location.ts. No React Native imports,
// so the web app can share queries.ts.
let coords: { lat: number; lng: number } | undefined;
export const hereNow = () => coords;
export const setHereNow = (c: { lat: number; lng: number } | undefined) => {
  coords = c;
};
