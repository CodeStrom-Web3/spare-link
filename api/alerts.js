import supabase from './db-client.js';

const ZONE_COORDS = {
  'MIDC Hingna': { lat: 21.106, lng: 78.985, notified: 18 },
  Butibori: { lat: 20.922, lng: 79.004, notified: 14 },
  MIHAN: { lat: 21.045, lng: 79.048, notified: 11 },
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const {
        part_query,
        part_number,
        category,
        zone,
        requester_factory,
        requester_phone,
        notes,
        radius_km,
      } = req.body || {};

      if (!part_query || !zone || !requester_factory) {
        return res.status(400).json({
          error: 'part_query, zone, and requester_factory are required',
        });
      }

      const base = ZONE_COORDS[zone] || ZONE_COORDS['MIDC Hingna'];
      const jitterLat = (Math.random() - 0.5) * 0.018;
      const jitterLng = (Math.random() - 0.5) * 0.018;

      const row = {
        part_query: String(part_query).trim(),
        part_number: String(part_number || 'Unverified / Visual Match').trim(),
        category: category || 'Bearings',
        zone,
        requester_factory: String(requester_factory).trim(),
        requester_phone: String(requester_phone || '+91 98230 11420').trim(),
        urgency: 'CRITICAL_LINE_DOWN',
        radius_km: Number(radius_km || 5),
        notes: String(notes || 'Production line halted — immediate bike pickup ready.').trim(),
        notified_count: base.notified,
        responses_count: 1,
        status: 'BROADCASTING',
        matched_supplier: null,
        lat: Number((base.lat + jitterLat).toFixed(4)),
        lng: Number((base.lng + jitterLng).toFixed(4)),
      };

      const { data, error } = await supabase
        .from('alerts')
        .insert(row)
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, status, matched_supplier, responses_count } = req.body || {};
      if (!id) return res.status(400).json({ error: 'Missing alert id' });

      const updates = {};
      if (status !== undefined) updates.status = status;
      if (matched_supplier !== undefined) updates.matched_supplier = matched_supplier;
      if (responses_count !== undefined) updates.responses_count = responses_count;

      const { data, error } = await supabase
        .from('alerts')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const id = req.body?.id || req.query?.id;
      if (!id) return res.status(400).json({ error: 'Missing alert id' });
      const { error } = await supabase.from('alerts').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true, id: Number(id) });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Alerts API error:', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
