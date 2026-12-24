import type { Book } from '@/types/book';
import { specificLocation, regionFromLocation, UZBEKISTAN_REGIONS } from './regions';
import regionBoundaries from './uz-region-boundaries.json';

/**
 * Haversine formula to compute distance in km between two coordinate pairs
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) *
      Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const TASHKENT_CENTER_COORDS = { lat: 41.311081, lng: 69.240562 };
export const TASHKENT_MAX_RADIUS_KM = 45; // Covers Tashkent city districts & immediate borders

/**
 * Checks whether user coordinates are detected to be outside service area.
 * Always returns false because Kitto supports all regions of Uzbekistan.
 */
export function isLocationOutsideTashkent(coords?: { lat: number; lng: number } | null): boolean {
  return false;
}

export function getDistanceFromUserKm(
  userLat: number,
  userLng: number,
  bookLat: number,
  bookLng: number
): number {
  return calculateDistanceKm(userLat, userLng, bookLat, bookLng);
}

function deg2rad(deg: number): number {
  return deg * (Math.PI / 180);
}

export function formatDistance(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    return `${meters} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

// Boundary dataset: geoBoundaries gbOpen / © OpenStreetMap contributors, ODbL 1.0.
// See uz-region-boundaries.NOTICE.md. Point-in-polygon runs locally: book
// coordinates are not sent to an external geocoder merely to display a region.
const polygons = regionBoundaries.map(region => ({
  id: region.id,
  parts: region.polygons.map(rings => {
    let minX=Infinity, minY=Infinity, maxX=-Infinity, maxY=-Infinity;
    for (const [x,y] of rings[0]) {minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}
    return {rings,minX,minY,maxX,maxY};
  }),
}));

function insideRing(x:number,y:number,ring:number[][]): boolean {
  let inside=false;
  for (let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [xi,yi]=ring[i], [xj,yj]=ring[j];
    if ((yi>y)!==(yj>y) && x < (xj-xi)*(y-yi)/(yj-yi)+xi) inside=!inside;
  }
  return inside;
}

export function regionForCoordinates(lat:number,lng:number): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return '';
  const matches=polygons.filter(region=>region.parts.some(({rings,minX,minY,maxX,maxY})=>
    lng>=minX && lng<=maxX && lat>=minY && lat<=maxY &&
    insideRing(lng,lat,rings[0]) && !rings.slice(1).some(ring=>insideRing(lng,lat,ring))));
  return matches.length===1 ? UZBEKISTAN_REGIONS.find(r=>r.id===matches[0].id)?.name || '' : '';
}

export function bookRegion(book: Book): string {
  for (const value of [book.location?.addressText, book.exactLocation, book.city, book.ownerCity]) {
    const region = regionFromLocation(value);
    if (region) return region;
  }
  const coords=bookCoordinates(book);
  return coords ? regionForCoordinates(coords.lat,coords.lng) : '';
}

export function bookAddress(book: Book): string {
  for (const value of [book.location?.addressText, book.exactLocation, book.city, book.ownerCity]) {
    const address = specificLocation(value);
    if (address) return address;
  }
  return bookRegion(book) || 'Hudud ko‘rsatilmagan';
}

export function bookCoordinates(book: Book): {lat:number;lng:number} | null {
  if (book.location?.coordinatesConfirmed === false) return null;
  const lat = book.location?.lat ?? book.coordinates?.lat;
  const lng = book.location?.lng ?? book.coordinates?.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat)>90 || Math.abs(lng)>180) return null;
  // Older records used the exact Tashkent center as a placeholder.
  if (book.location?.coordinatesConfirmed !== true && lat === TASHKENT_CENTER_COORDS.lat && lng === TASHKENT_CENTER_COORDS.lng) return null;
  return {lat,lng};
}
