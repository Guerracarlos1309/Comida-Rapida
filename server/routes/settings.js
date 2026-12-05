const express = require('express');
const router = express.Router();
const { query, DEFAULT_SITE_SETTINGS } = require('../db');

function sanitizeHexColor(val, fallback) {
  const s = String(val || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function mergeWithDefaults(row) {
  if (!row) return { id: 1, ...DEFAULT_SITE_SETTINGS };
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...row,
    delivery_fee_usd: Number(row.delivery_fee_usd ?? DEFAULT_SITE_SETTINGS.delivery_fee_usd),
    background_overlay_opacity: Number(
      row.background_overlay_opacity ?? DEFAULT_SITE_SETTINGS.background_overlay_opacity
    ),
    primary_color: sanitizeHexColor(row.primary_color, DEFAULT_SITE_SETTINGS.primary_color),
    secondary_color: sanitizeHexColor(row.secondary_color, DEFAULT_SITE_SETTINGS.secondary_color)
  };
}

module.exports = function(io) {
  // GET /api/settings - Global business branding & background configuration
  router.get('/', async (req, res) => {
    try {
      const rows = await query('SELECT * FROM site_settings WHERE id = 1');
      return res.json(mergeWithDefaults(rows && rows[0]));
    } catch (err) {
      console.error('Error obteniendo configuración global:', err);
      return res.json({ id: 1, ...DEFAULT_SITE_SETTINGS });
    }
  });

  // PUT /api/settings - Admin updates global branding or background for all users
  router.put('/', async (req, res) => {
    try {
      const currentRows = await query('SELECT * FROM site_settings WHERE id = 1');
      const current = mergeWithDefaults(currentRows && currentRows[0]);

      const next = {
        business_name: String(req.body.business_name ?? current.business_name).trim() || current.business_name,
        tagline: String(req.body.tagline ?? current.tagline).trim(),
        hero_title: String(req.body.hero_title ?? current.hero_title).trim(),
        hero_highlight: String(req.body.hero_highlight ?? current.hero_highlight).trim(),
        hero_subtitle: String(req.body.hero_subtitle ?? current.hero_subtitle).trim(),
        hero_image_url: String(req.body.hero_image_url ?? current.hero_image_url).trim() || '/images/hotdog_hero.png',
        logo_url: String(req.body.logo_url ?? current.logo_url).trim() || '/images/hotdog_hero.png',
        phone: String(req.body.phone ?? current.phone).trim(),
        whatsapp_number: String(req.body.whatsapp_number ?? current.whatsapp_number).replace(/[^\d]/g, ''),
        address: String(req.body.address ?? current.address).trim(),
        schedule_text: String(req.body.schedule_text ?? current.schedule_text).trim(),
        delivery_fee_usd: Math.max(0, Number(req.body.delivery_fee_usd ?? current.delivery_fee_usd) || 0),
        background_preset: String(req.body.background_preset ?? current.background_preset).trim() || 'navy-electric',
        custom_background_url: String(req.body.custom_background_url ?? current.custom_background_url).trim(),
        background_overlay_opacity: Math.min(
          0.95,
          Math.max(0.2, Number(req.body.background_overlay_opacity ?? current.background_overlay_opacity) || 0.72)
        ),
        primary_color: sanitizeHexColor(req.body.primary_color ?? current.primary_color, current.primary_color),
        secondary_color: sanitizeHexColor(req.body.secondary_color ?? current.secondary_color, current.secondary_color)
      };

      await query(
        `UPDATE site_settings
         SET business_name = $1, tagline = $2, hero_title = $3, hero_highlight = $4, hero_subtitle = $5,
             hero_image_url = $6, logo_url = $7, phone = $8, whatsapp_number = $9, address = $10,
             schedule_text = $11, delivery_fee_usd = $12, background_preset = $13, custom_background_url = $14,
             background_overlay_opacity = $15, primary_color = $16, secondary_color = $17, updated_at = CURRENT_TIMESTAMP
         WHERE id = 1`,
        [
          next.business_name,
          next.tagline,
          next.hero_title,
          next.hero_highlight,
          next.hero_subtitle,
          next.hero_image_url,
          next.logo_url,
          next.phone,
          next.whatsapp_number,
          next.address,
          next.schedule_text,
          next.delivery_fee_usd,
          next.background_preset,
          next.custom_background_url,
          next.background_overlay_opacity,
          next.primary_color,
          next.secondary_color
        ]
      );

      const updatedRows = await query('SELECT * FROM site_settings WHERE id = 1');
      const updated = mergeWithDefaults(updatedRows && updatedRows[0]);

      if (io) {
        io.emit('settings_updated', updated);
      }

      return res.json({
        message: 'Configuración global actualizada',
        settings: updated
      });
    } catch (err) {
      console.error('Error actualizando configuración global:', err);
      return res.status(500).json({ error: 'Error al guardar la configuración global' });
    }
  });

  return router;
};
