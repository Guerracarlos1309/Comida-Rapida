const express = require('express');
const router = express.Router();
const { query, EXCHANGE_RATES } = require('../db');

// Helper to format WhatsApp message text
function generateWhatsAppMessage(order, businessPhone = '584247842726', businessName = 'Pedido Online') {
  const cleanPhone = String(businessPhone || '584247842726').replace(/[^\d]/g, '') || '584247842726';
  const itemsText = order.items.map((item, idx) => {
    let optsText = '';
    const detailsArr = [];
    if (item.selectedOptions && Object.keys(item.selectedOptions).length > 0) {
      Object.entries(item.selectedOptions).forEach(([key, val]) => {
        if (Array.isArray(val)) detailsArr.push(`${key}: ${val.join(', ')}`);
        else detailsArr.push(`${key}: ${val}`);
      });
    }
    if (item.instructions) {
      detailsArr.push(`Nota: "${item.instructions}"`);
    }
    if (detailsArr.length > 0) {
      optsText = `\n     ↳ _${detailsArr.join(' | ')}_`;
    }
    return `  *${item.quantity}x ${item.name}* - $${(item.price_usd * item.quantity).toFixed(2)}${optsText}`;
  }).join('\n');

  const mapsUrl = (order.delivery_lat && order.delivery_lng) 
    ? `https://www.google.com/maps?q=${order.delivery_lat},${order.delivery_lng}` 
    : '';

  const symbol = order.currency === 'COP' ? 'COP $' : (order.currency === 'VES' ? 'Bs.' : '$');

  const text = 
`🍔 *NUEVO PEDIDO — ${String(businessName || 'ONLINE').toUpperCase()}* 🌭
*Código:* #${order.order_code}
*Fecha:* ${new Date().toLocaleString('es-CO')}

👤 *DATOS DEL CLIENTE:*
• *Nombre:* ${order.customer_name}
• *Teléfono:* ${order.customer_phone}
📍 *DIRECCIÓN DE ENTREGA (Google Maps):*
• ${order.delivery_address}
${order.delivery_notes ? `• *Ref/Notas:* ${order.delivery_notes}\n` : ''}${mapsUrl ? `• *Ubicación GPS:* ${mapsUrl}\n` : ''}
🛒 *RESUMEN DEL PEDIDO:*
${itemsText}

💰 *DETALLES DE PAGO:*
• *Moneda de Pago:* ${order.currency}
• *Método de Pago:* ${order.payment_method}
• *Subtotal:* $${Number(order.subtotal_usd).toFixed(2)} USD
• *Delivery:* $${Number(order.delivery_fee_usd).toFixed(2)} USD
• *TOTAL USD:* $${Number(order.total_usd).toFixed(2)} USD
• *TOTAL A PAGAR EN ${order.currency}:* ${symbol} ${Number(order.total_in_currency).toLocaleString()}

¡Por favor confirmar recepción del pedido! 🔥`;

  return {
    raw_text: text,
    whatsapp_url: `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
  };
}

function normalizeOrderRecord(order) {
  if (!order) return order;
  if (typeof order.items === 'string') {
    try { order.items = JSON.parse(order.items); } catch(e){}
  }
  if (typeof order.created_at === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(order.created_at)) {
    order.created_at = order.created_at.replace(' ', 'T') + 'Z';
  }
  return order;
}

// Export router factory so Socket.io can be injected
module.exports = function(io) {
  
  // POST /api/orders - Create new delivery order
  router.post('/', async (req, res) => {
    try {
      const {
        business_id = 1,
        user_id = null,
        customer_name,
        customer_phone,
        delivery_address,
        delivery_lat,
        delivery_lng,
        delivery_notes,
        currency = 'USD',
        payment_method = 'EFECTIVO',
        subtotal_usd,
        delivery_fee_usd = 2.00,
        items
      } = req.body;

      if (!customer_name || !customer_phone || !delivery_address || !items || items.length === 0) {
        return res.status(400).json({ error: 'Por favor complete todos los datos requeridos (Nombre, Teléfono, Dirección y Productos)' });
      }

      const rate = EXCHANGE_RATES[currency] || 1;
      const subtotalNum = Number(subtotal_usd) || 0;
      const feeNum = Number(delivery_fee_usd) || 0;
      const totalUsdNum = subtotalNum + feeNum;
      const totalInCurrencyNum = totalUsdNum * rate;

      // Generate collision-safe unique order code
      let orderCode = '';
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = 'CR-' + Math.floor(100000 + Math.random() * 900000);
        const existing = await query('SELECT id FROM orders WHERE order_code = $1', [candidate]);
        if (!existing || existing.length === 0) {
          orderCode = candidate;
          break;
        }
      }
      if (!orderCode) {
        orderCode = 'CR-' + String(Date.now()).slice(-6);
      }

      // Save to database
      const insertRes = await query(
        `INSERT INTO orders 
         (order_code, business_id, user_id, customer_name, customer_phone, delivery_address, delivery_lat, delivery_lng, delivery_notes, currency, currency_rate, payment_method, subtotal_usd, delivery_fee_usd, total_usd, total_in_currency, items, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         RETURNING *`,
        [
          orderCode,
          business_id,
          user_id,
          customer_name,
          customer_phone,
          delivery_address,
          delivery_lat || null,
          delivery_lng || null,
          delivery_notes || '',
          currency,
          rate,
          payment_method,
          subtotalNum,
          feeNum,
          totalUsdNum,
          totalInCurrencyNum,
          JSON.stringify(items),
          'PENDIENTE'
        ]
      );

      let createdOrder;
      if (insertRes && insertRes[0] && insertRes[0].order_code) {
        createdOrder = insertRes[0];
      } else {
        const fetchOrder = await query('SELECT * FROM orders WHERE order_code = $1', [orderCode]);
        createdOrder = fetchOrder[0];
      }

      createdOrder = normalizeOrderRecord(createdOrder);

      // Fetch configured business contact info for WhatsApp message
      let businessPhone = '584247842726';
      let businessName = 'Pedido Online';
      try {
        const settingsRows = await query('SELECT whatsapp_number, business_name FROM site_settings WHERE id = 1');
        if (settingsRows && settingsRows[0]) {
          businessPhone = settingsRows[0].whatsapp_number || businessPhone;
          businessName = settingsRows[0].business_name || businessName;
        }
      } catch {}

      // Get WhatsApp payload
      const whatsapp = generateWhatsAppMessage(createdOrder, businessPhone, businessName);
      createdOrder.whatsapp = whatsapp;

      // Broadcast real-time event to Admin Kitchen Dashboard via Socket.io
      if (io) {
        io.emit('new_order', createdOrder);
      }

      return res.status(201).json({
        message: 'Pedido realizado con éxito',
        order: createdOrder
      });
    } catch (err) {
      console.error('Error al crear pedido:', err);
      return res.status(500).json({ error: 'Error interno al procesar el pedido' });
    }
  });

  // GET /api/orders - Get orders (for kitchen dashboard or customer history)
  router.get('/', async (req, res) => {
    try {
      const { user_id, status, codes } = req.query;
      let sql = 'SELECT * FROM orders ';
      const params = [];

      if (user_id) {
        sql += 'WHERE user_id = $1 ';
        params.push(user_id);
      } else if (codes) {
        const codeList = String(codes)
          .split(',')
          .map(c => c.trim())
          .filter(Boolean);
        if (codeList.length > 0) {
          const placeholders = codeList.map((_, idx) => `$${idx + 1}`).join(', ');
          sql += `WHERE order_code IN (${placeholders}) `;
          params.push(...codeList);
        }
      } else if (status) {
        sql += 'WHERE status = $1 ';
        params.push(status);
      }

      sql += 'ORDER BY created_at DESC, id DESC LIMIT 100';

      const orders = await query(sql, params);
      
      let businessPhone = '584247842726';
      let businessName = 'Pedido Online';
      try {
        const settingsRows = await query('SELECT whatsapp_number, business_name FROM site_settings WHERE id = 1');
        if (settingsRows && settingsRows[0]) {
          businessPhone = settingsRows[0].whatsapp_number || businessPhone;
          businessName = settingsRows[0].business_name || businessName;
        }
      } catch {}

      const parsedOrders = orders.map(o => {
        const normalized = normalizeOrderRecord(o);
        normalized.whatsapp = generateWhatsAppMessage(normalized, businessPhone, businessName);
        return normalized;
      });

      return res.json(parsedOrders);
    } catch (err) {
      console.error('Error obteniendo pedidos:', err);
      return res.status(500).json({ error: 'Error al obtener la lista de pedidos' });
    }
  });

  // PUT /api/orders/:id/status - Update order status (Kitchen action)
  router.put('/:id/status', async (req, res) => {
    try {
      const { status } = req.body; // 'PENDIENTE', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'
      const { id } = req.params;

      if (!['PENDIENTE', 'EN_PREPARACION', 'EN_CAMINO', 'ENTREGADO', 'CANCELADO'].includes(status)) {
        return res.status(400).json({ error: 'Estado de pedido no válido' });
      }

      await query('UPDATE orders SET status = $1 WHERE id = $2', [status, id]);
      const updated = await query('SELECT * FROM orders WHERE id = $1', [id]);
      if (!updated || updated.length === 0) {
        return res.status(404).json({ error: 'Pedido no encontrado' });
      }

      const order = normalizeOrderRecord(updated[0]);

      // Broadcast socket update
      if (io) {
        io.emit('order_status_updated', { id: order.id, status: order.status, order });
      }

      return res.json({
        message: 'Estado actualizado',
        order
      });
    } catch (err) {
      console.error('Error al actualizar estado:', err);
      return res.status(500).json({ error: 'Error actualizando estado del pedido' });
    }
  });

  return router;
};
