import supabase from './db-client.js';

const MOCK_COURIERS = [
  { name: 'Ramesh Deshmukh', phone: '+91 97652 14098', vehicle: 'MH-31-FR-4829' },
  { name: 'Sandeep Gawande', phone: '+91 98231 77641', vehicle: 'MH-31-EL-9024' },
  { name: 'Pravin Meshram', phone: '+91 99224 53812', vehicle: 'MH-40-BK-3156' },
  { name: 'Nitin Ingole', phone: '+91 95521 68430', vehicle: 'MH-31-DX-7741' },
];

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const {
        part_id,
        part_name,
        part_number,
        category,
        quantity,
        unit_price_inr,
        seller_name,
        seller_phone,
        pickup_location,
        buyer_factory,
        buyer_gate,
        buyer_zone,
        eta_mins,
      } = req.body || {};

      if (!part_name || !buyer_factory) {
        return res.status(400).json({ error: 'part_name and buyer_factory are required' });
      }

      const qty = Math.max(1, Number(quantity || 1));
      const unitPrice = Math.max(1, Number(unit_price_inr || 0));
      const courier = MOCK_COURIERS[Math.floor(Math.random() * MOCK_COURIERS.length)];
      const orderCode = `SL-NGP-${Math.floor(1000 + Math.random() * 9000)}`;

      // Decrement part stock if part_id exists
      if (part_id) {
        const { data: partRow } = await supabase
          .from('parts')
          .select('id, quantity')
          .eq('id', part_id)
          .single();

        if (partRow) {
          const nextQty = Math.max(0, Number(partRow.quantity) - qty);
          await supabase
            .from('parts')
            .update({ quantity: nextQty })
            .eq('id', part_id);
        }
      }

      const row = {
        order_code: orderCode,
        part_id: part_id ? Number(part_id) : null,
        part_name: String(part_name).trim(),
        part_number: String(part_number || 'N/A').trim(),
        category: category || 'Bearings',
        quantity: qty,
        unit_price_inr: unitPrice,
        total_inr: qty * unitPrice,
        seller_name: String(seller_name || 'Patel Engineering Tools').trim(),
        seller_phone: String(seller_phone || '+91 98223 41890').trim(),
        pickup_location: String(pickup_location || 'MIDC Hingna, Nagpur').trim(),
        buyer_factory: String(buyer_factory).trim(),
        buyer_gate: String(buyer_gate || 'Gate 1 - Maintenance Bay').trim(),
        buyer_zone: buyer_zone || 'MIDC Hingna',
        status_step: 1,
        courier_name: courier.name,
        courier_phone: courier.phone,
        vehicle_number: courier.vehicle,
        eta_mins: Math.max(10, Number(eta_mins || 22)),
        estimated_downtime_saved_hrs: Number((3.5 + Math.random() * 3).toFixed(1)),
      };

      const { data, error } = await supabase
        .from('orders')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, status_step, eta_mins } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Missing order id' });

      const updates = {};
      if (status_step !== undefined) {
        updates.status_step = Math.min(4, Math.max(1, Number(status_step)));
      }
      if (eta_mins !== undefined) {
        updates.eta_mins = Math.max(0, Number(eta_mins));
      }

      const { data, error } = await supabase
        .from('orders')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'Missing order id' });
      const { error } = await supabase.from('orders').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true, id: Number(id) });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Orders API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
