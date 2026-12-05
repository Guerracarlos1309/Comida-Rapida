import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { getBackgroundPreset } from '../utils/backgroundPresets';

const SiteConfigContext = createContext();

const SETTINGS_STORAGE_KEY = 'fastfood_site_settings';

export const DEFAULT_SETTINGS = {
  id: 1,
  business_name: 'Tavos Hot-Dogs',
  tagline: 'Comida rápida fresca y entrega directa a tu puerta',
  hero_title: 'Sabores Especiales',
  hero_highlight: 'Directo a tu Puerta',
  hero_subtitle:
    'Personaliza cada producto a tu gusto, marca tu ubicación en el mapa, elige tu moneda (USD $, COP $, Bs. VES) y recibe confirmación directa en cocina.',
  hero_image_url: '/images/hotdog_hero.png',
  logo_url: '/images/hotdog_hero.png',
  phone: '+58 424 784 2726',
  whatsapp_number: '584247842726',
  address: 'Calle Principal, Zona Centro',
  schedule_text: 'Abiertos todos los días: 5:00 PM - 1:00 AM',
  delivery_fee_usd: 2.5,
  background_preset: 'navy-electric',
  custom_background_url: '',
  background_overlay_opacity: 0.72,
  primary_color: '#00a8e8',
  secondary_color: '#f59e0b',
};

export const SiteConfigProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [loadingSettings, setLoadingSettings] = useState(true);

  const persistLocal = useCallback((nextSettings) => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/settings');
      if (res.ok) {
        const data = await res.json();
        const merged = { ...DEFAULT_SETTINGS, ...data };
        setSettings(merged);
        persistLocal(merged);
      }
    } catch (err) {
      console.error('Error cargando configuración global:', err);
    } finally {
      setLoadingSettings(false);
    }
  }, [persistLocal]);

  const updateSettings = useCallback(
    async (patch) => {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error guardando configuración');
      }
      const merged = { ...DEFAULT_SETTINGS, ...(data.settings || patch) };
      setSettings(merged);
      persistLocal(merged);
      return merged;
    },
    [persistLocal]
  );

  useEffect(() => {
    refreshSettings();
    const socket = io('/');
    socket.on('settings_updated', (updated) => {
      if (updated) {
        const merged = { ...DEFAULT_SETTINGS, ...updated };
        setSettings(merged);
        persistLocal(merged);
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [refreshSettings, persistLocal]);

  const isCustomBg = settings.background_preset === 'custom-image' && Boolean(settings.custom_background_url);
  const activePreset = getBackgroundPreset(settings.background_preset);

  const business = {
    id: 1,
    name: settings.business_name,
    slug: 'global',
    tagline: settings.tagline,
    logo_url: settings.logo_url,
    banner_url: settings.hero_image_url,
    phone: settings.phone,
    whatsapp_number: settings.whatsapp_number,
    address: settings.address,
    schedule_text: settings.schedule_text,
    delivery_fee_usd: Number(settings.delivery_fee_usd) || 0,
  };

  return (
    <SiteConfigContext.Provider
      value={{
        settings,
        business,
        activePreset,
        isCustomBg,
        loadingSettings,
        refreshSettings,
        updateSettings,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

export const useSiteConfig = () => useContext(SiteConfigContext);
