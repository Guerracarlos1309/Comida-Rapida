const express = require('express');
const router = express.Router();
const { query } = require('../db');
const MENU_SEED = require('../data/menuSeed');

function normalizeMenuItem(row) {
  if (!row) return row;
  let parsedOptions = row.options;
  if (typeof parsedOptions === 'string') {
    try {
      parsedOptions = JSON.parse(parsedOptions);
    } catch {
      parsedOptions = [];
    }
  }
  return {
    ...row,
    price_usd: Number(row.price_usd) || 0,
    is_available: row.is_available === undefined ? true : Boolean(row.is_available),
    options: Array.isArray(parsedOptions) ? parsedOptions : []
  };
}

module.exports = function(io) {
  // GET /api/menu - Get dynamic menu items and categories from DB
  router.get('/', async (req, res) => {
    try {
      const { category, include_unavailable } = req.query;
      const rows = await query('SELECT * FROM menu_items ORDER BY id ASC');
      let allItems = (rows && rows.length > 0 ? rows : MENU_SEED).map(normalizeMenuItem);

      if (include_unavailable !== 'true') {
        allItems = allItems.filter((item) => item.is_available !== false);
      }

      const categories = ['Todos', ...new Set(allItems.map((i) => i.category).filter(Boolean))];

      let filteredItems = allItems;
      if (category && category !== 'Todos') {
        filteredItems = allItems.filter(
          (item) => String(item.category || '').toLowerCase() === String(category).toLowerCase()
        );
      }

      return res.json({
        categories,
        items: filteredItems
      });
    } catch (err) {
      console.error('Error al obtener menú:', err);
      return res.status(500).json({ error: 'Error al obtener items del menú' });
    }
  });

  // POST /api/menu - Create a new menu product
  router.post('/', async (req, res) => {
    try {
      const {
        business_id = 1,
        category = 'General',
        name,
        description = '',
        price_usd,
        image_url = '/images/hotdog_hero.png',
        badge = '',
        is_available = true,
        options = []
      } = req.body;

      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'El nombre del producto es obligatorio' });
      }
      const parsedPrice = Number(price_usd);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ error: 'El precio debe ser un número válido mayor o igual a 0' });
      }

      const cleanCategory = String(category || 'General').trim() || 'General';
      const cleanOptions = Array.isArray(options) ? options : [];

      const insertRes = await query(
        `INSERT INTO menu_items (business_id, category, name, description, price_usd, image_url, badge, is_available, options)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          business_id,
          cleanCategory,
          String(name).trim(),
          String(description || '').trim(),
          parsedPrice,
          String(image_url || '/images/hotdog_hero.png').trim(),
          String(badge || '').trim(),
          is_available ? 1 : 0,
          JSON.stringify(cleanOptions)
        ]
      );

      let createdItem = insertRes && insertRes[0];
      if (createdItem && !createdItem.name) {
        const fetched = await query('SELECT * FROM menu_items WHERE id = $1', [createdItem.id]);
        createdItem = fetched[0];
      }
      createdItem = normalizeMenuItem(createdItem);

      if (io) {
        io.emit('menu_updated', { action: 'create', item: createdItem });
      }

      return res.status(201).json({
        message: 'Producto creado con éxito',
        item: createdItem
      });
    } catch (err) {
      console.error('Error al crear producto:', err);
      return res.status(500).json({ error: 'Error al crear el producto' });
    }
  });

  // PUT /api/menu/:id - Update an existing menu product
  router.put('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existingRows = await query('SELECT * FROM menu_items WHERE id = $1', [id]);
      if (!existingRows || existingRows.length === 0) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      const current = normalizeMenuItem(existingRows[0]);
      const {
        category = current.category,
        name = current.name,
        description = current.description,
        price_usd = current.price_usd,
        image_url = current.image_url,
        badge = current.badge,
        is_available = current.is_available,
        options = current.options
      } = req.body;

      if (!String(name || '').trim()) {
        return res.status(400).json({ error: 'El nombre del producto es obligatorio' });
      }
      const parsedPrice = Number(price_usd);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ error: 'El precio debe ser un número válido' });
      }

      await query(
        `UPDATE menu_items
         SET category = $1, name = $2, description = $3, price_usd = $4, image_url = $5, badge = $6, is_available = $7, options = $8
         WHERE id = $9`,
        [
          String(category || 'General').trim() || 'General',
          String(name).trim(),
          String(description || '').trim(),
          parsedPrice,
          String(image_url || '/images/hotdog_hero.png').trim(),
          String(badge || '').trim(),
          is_available ? 1 : 0,
          JSON.stringify(Array.isArray(options) ? options : []),
          id
        ]
      );

      const updatedRows = await query('SELECT * FROM menu_items WHERE id = $1', [id]);
      const updatedItem = normalizeMenuItem(updatedRows[0]);

      if (io) {
        io.emit('menu_updated', { action: 'update', item: updatedItem });
      }

      return res.json({
        message: 'Producto actualizado con éxito',
        item: updatedItem
      });
    } catch (err) {
      console.error('Error al actualizar producto:', err);
      return res.status(500).json({ error: 'Error al actualizar el producto' });
    }
  });

  // DELETE /api/menu/:id - Delete a menu product
  router.delete('/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const existingRows = await query('SELECT id FROM menu_items WHERE id = $1', [id]);
      if (!existingRows || existingRows.length === 0) {
        return res.status(404).json({ error: 'Producto no encontrado' });
      }

      await query('DELETE FROM menu_items WHERE id = $1', [id]);

      if (io) {
        io.emit('menu_updated', { action: 'delete', id: Number(id) });
      }

      return res.json({ message: 'Producto eliminado con éxito', id: Number(id) });
    } catch (err) {
      console.error('Error al eliminar producto:', err);
      return res.status(500).json({ error: 'Error al eliminar el producto' });
    }
  });

  return router;
};
