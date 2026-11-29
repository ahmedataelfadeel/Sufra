'use client';

import type { Restaurant } from '@data/types';
import 'leaflet/dist/leaflet.css';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { useStore } from '@/lib/store';
import { href } from './ui';

const MAX_PINS = 120;

/** Score-tier colours for pins (DESIGN.md: same tiers as the score badge). */
function pinStyle(score: number) {
  if (score >= 4.5) return 'background:#7C2D1E;color:#fff;border-color:#7C2D1E';
  if (score >= 3.8) return 'background:#F4E4DE;color:#7C2D1E;border-color:#7C2D1E';
  if (score >= 3) return 'background:#F6EBD6;color:#7A5716;border-color:#B9852B';
  return 'background:#FFFFFF;color:#5B4A40;border-color:#D8C9B6';
}

/**
 * Real map (Leaflet + CARTO light tiles). Only the pins inside the view are drawn, up to
 * MAX_PINS, so 580+ places stay fast.
 */
export function PlacesMap({ places, center }: { places: Restaurant[]; center: { lat: number; lng: number } }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('leaflet').Map | null>(null);
  const layerRef = useRef<import('leaflet').LayerGroup | null>(null);
  const [hidden, setHidden] = useState(0);
  const { stats } = useStore();
  const router = useRouter();
  const draw = useRef<() => void>(() => {});

  draw.current = () => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    import('leaflet').then((L) => {
      layer.clearLayers();
      const b = map.getBounds();
      const inView = places.filter((p) => b.contains([p.lat, p.lng]));
      setHidden(Math.max(0, inView.length - MAX_PINS));
      for (const p of inView.slice(0, MAX_PINS)) {
        const s = stats(p.id).avg;
        const html = s > 0
          ? `<span style="display:inline-flex;align-items:center;justify-content:center;height:24px;min-width:36px;padding:0 6px;border-radius:999px;border:1.5px solid;font:700 12px/16px var(--font-fraunces),Georgia,serif;${pinStyle(s)}">${s.toFixed(1)}</span>`
          : `<span style="display:block;width:12px;height:12px;border-radius:999px;background:#fff;border:2px solid #7C2D1E"></span>`;
        const icon = L.divIcon({ html, className: '', iconSize: s > 0 ? [36, 24] : [12, 12], iconAnchor: s > 0 ? [18, 12] : [6, 6] });
        const m = L.marker([p.lat, p.lng], { icon, title: p.name, keyboard: true });
        m.on('click', () => router.push(href.place(p.id)));
        m.bindTooltip(p.name, { direction: 'top', offset: [0, -12] });
        layer.addLayer(m);
      }
    });
  };

  useEffect(() => {
    let cancelled = false;
    import('leaflet').then((L) => {
      if (cancelled || !el.current || mapRef.current) return;
      const map = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([center.lat, center.lng], 11);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      map.on('moveend', () => draw.current());
      if (places.length > 0 && places.length <= 50) map.fitBounds(places.map((p) => [p.lat, p.lng] as [number, number]), { padding: [48, 48], maxZoom: 14 });
      draw.current();
    });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setView([center.lat, center.lng], 11);
  }, [center.lat, center.lng]);

  // A search or filter that narrows things down: frame those places instead of the anchor.
  useEffect(() => {
    const map = mapRef.current;
    if (map && places.length > 0 && places.length <= 50) {
      map.fitBounds(places.map((p) => [p.lat, p.lng] as [number, number]), { padding: [48, 48], maxZoom: 14 });
    }
    draw.current();
  }, [places]);

  return (
    <div className="relative">
      <div ref={el} className="h-[calc(100dvh-336px)] min-h-[320px] w-full bg-sunken lg:h-[calc(100dvh-240px)]" role="region" aria-label="Map of places" />
      {hidden > 0 && (
        <p className="pointer-events-none absolute top-3 left-1/2 z-[500] -translate-x-1/2 rounded-full border border-line bg-card px-3 py-1 text-caption font-medium text-ink-soft">
          Showing {MAX_PINS} of {MAX_PINS + hidden} here. Zoom in for more.
        </p>
      )}
    </div>
  );
}
