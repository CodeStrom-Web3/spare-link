import supabase from './db-client.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { q, category, zone, includeInactive } = req.query;
      let query = supabase
        .from('parts')
        .select('*')
        .order('created_at', { ascending: false });

      if (includeInactive !== 'true') {
        query = query.eq('is_active', true);
      }
      if (category && category !== 'All') {
        query = query.eq('category', category);
      }
      if (zone && zone !== 'All') {
        query = query.eq('zone', zone);
      }

      const { data, error } = await query;
      if (error) throw error;

      let results = data || [];
      if (q && String(q).trim()) {
        const needle = String(q).trim().toLowerCase();
        results = results.filter((p) => {
          const haystack = [
            p.part_name,
            p.part_number,
            p.brand,
            p.category,
            p.specs,
            p.seller_name,
            p.zone,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase();
          return haystack.includes(needle);
        });
      }

      return res.status(200).json(results);
    }

    if (req.method === 'POST') {
      const body = req.body;
      const items = Array.isArray(body?.items) ? body.items : [body];

      if (!items.length) {
        return res.status(400).json({ error: 'No part payload provided' });
      }

      const zoneDefaults = {
        'MIDC Hingna': {
          pickup_address: 'MIDC Hingna Industrial Estate, Nagpur',
          distance_km: 2.1,
          eta_mins: 18,
        },
        Butibori: {
          pickup_address: 'MIDC Butibori Five Star Industrial Area, Nagpur',
          distance_km: 6.4,
          eta_mins: 32,
        },
        MIHAN: {
          pickup_address: 'MIHAN SEZ Industrial Sector, Wardha Road, Nagpur',
          distance_km: 4.3,
          eta_mins: 24,
        },
      };

      const rows = items.map((item) => {
        if (!item?.part_name || !item?.zone) {
          throw new Error('part_name and zone are required for each item');
        }
        const zDef = zoneDefaults[item.zone] || zoneDefaults['MIDC Hingna'];
        const sellerType = item.seller_type || 'Factory Surplus';
        const trustBadge =
          item.trust_badge ||
          (sellerType === 'Verified Dealer'
            ? 'Verified Industrial Supplier'
            : sellerType === 'OEM Distributor'
            ? 'Authorized OEM Distributor'
            : 'Factory Peer Verified');

        return {
          part_name: String(item.part_name).trim(),
          part_number: String(item.part_number || `SL-${Math.floor(1000 + Math.random() * 9000)}`).trim(),
          category: item.category || 'Bearings',
          brand: String(item.brand || 'Industrial Standard').trim(),
          specs: String(item.specs || 'Standard industrial specification — inspect on dispatch').trim(),
          condition: item.condition || 'Factory Surplus (Unused)',
          quantity: Math.max(0, Number(item.quantity ?? 1)),
          price_inr: Math.max(1, Math.round(Number(item.price_inr ?? 500))),
          zone: item.zone,
          seller_name: String(item.seller_name || 'Hingna Precision Works').trim(),
          seller_type: sellerType,
          trust_badge: trustBadge,
          seller_phone: String(item.seller_phone || '+91 98223 41890').trim(),
          seller_whatsapp: String(item.seller_whatsapp || '919822341890').replace(/\D/g, ''),
          pickup_address: String(item.pickup_address || zDef.pickup_address).trim(),
          distance_km: Number(item.distance_km ?? zDef.distance_km),
          eta_mins: Math.max(8, Math.round(Number(item.eta_mins ?? zDef.eta_mins))),
          source_method: item.source_method || 'manual',
          is_active: true,
        };
      });

      const { data, error } = await supabase.from('parts').insert(rows).select();
      if (error) throw error;
      return res.status(201).json(Array.isArray(body?.items) ? data : data[0]);
    }

    if (req.method === 'PUT') {
      const { id, ...updates } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Missing part id' });

      const allowed = [
        'part_name',
        'part_number',
        'category',
        'brand',
        'specs',
        'condition',
        'quantity',
        'price_inr',
        'zone',
        'is_active',
      ];
      const payload = {};
      for (const key of allowed) {
        if (updates[key] !== undefined) payload[key] = updates[key];
      }

      const { data, error } = await supabase
        .from('parts')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'Missing part id' });

      const { error } = await supabase.from('parts').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true, id: Number(id) });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Parts API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
