'use strict';
// Private diagnostic only. No customer data, arbitrary URLs or write operations.
const bounds = { west: 37.58, south: 55.755, east: 37.62, north: 55.78 };
const { west, south, east, north } = bounds;

async function readPoints(token, url, body, stage) {
  const response = await fetch(url, {
    method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    // Never return raw upstream errors, HTML, credentials or request headers.
    const problem = {stage, http:response.status, reason:'other_response'};
    const text = await response.text().catch(()=> '');
    try {
      const error = JSON.parse(text);
      if (Number.isSafeInteger(error?.code)) problem.apiCode = error.code;
      const message = String(error?.message || error?.error_description || '');
      problem.reason = [
        [/offer not signed|оферт/i,'offer_not_signed'],
        [/not connected|not enabled|не подключ/i,'service_not_enabled'],
        [/ip address|ip restricted|ip-address/i,'ip_restriction'],
        [/method is not allowed|scope|role|permission/i,'method_or_permission'],
        [/invalid token|expired token|token expired|invalid_token/i,'token_error'],
        [/client-id|api-key/i,'api_key_or_client_id']
      ].find(([pattern])=>pattern.test(message))?.[1] || 'other_json';
    } catch { if (/^\s*</.test(text)) problem.reason='html_response'; }
    throw problem;
  }
  try {
    return JSON.parse(await response.text(), (key, value, context) => {
      if (typeof value === 'number' && Number.isInteger(value) && !Number.isSafeInteger(value)) {
        if (!context?.source) throw Error('id precision');
        return context.source;
      }
      return value;
    });
  } catch { throw { stage, reason: 'invalid_response' }; }
}

function summary(points, additional = {}) {
  const valid = points.filter(p => p.id && p.city?.trim() && p.address?.trim() &&
    p.lat >= south && p.lat <= north && p.lon >= west && p.lon <= east);
  return { status: valid.length ? 'ok' : 'no_complete_points_in_sample', ...additional, sample: valid.slice(0, 3) };
}

async function yandex(token) {
  const result = await readPoints(token, 'https://b2b-authproxy.taxi.yandex.net/api/b2b/platform/pickup-points/list', {
    latitude: {from: south, to: north}, longitude: {from: west, to: east},
    type: 'pickup_point', operator_ids: ['market_l4g'], payment_methods: ['already_paid']
  }, 'list');
  if (!Array.isArray(result?.points)) return {status: 'unexpected_list_format'};
  return summary(result.points.filter(p=>p.type === 'pickup_point').map(p=>({
    id: String(p.id ?? ''), city: p.address?.locality, address: p.address?.full_address,
    lat: p.position?.latitude, lon: p.position?.longitude
  })), {returned:result.points.length});
}

async function ozon(token) {
  const base = 'https://api-seller.ozon.ru/v1/delivery/';
  const result = await readPoints(token, base+'map', {
    viewport: {left_bottom: {lat:south, long:west}, right_top: {lat:north, long:east}}, zoom: 15
  }, 'map');
  if (!Array.isArray(result?.clusters)) return {status:'unexpected_map_format'};
  const clusters = result.clusters.length;
  const ids = [...new Set(result.clusters.flatMap(c=>c.map_point_ids || []).map(String).filter(id=>/^\d+$/.test(id)))].slice(0,10);
  if (!ids.length) return {status:clusters?'clusters_without_ids':'empty_area',clusters};
  const info = await readPoints(token, base+'point/info', {map_point_ids:ids}, 'point/info');
  if (!Array.isArray(info?.points)) return {status:'unexpected_info_format',clusters};
  return summary(info.points.filter(p=>p.enabled===true).map(p=>p.delivery_method).filter(d=>ids.includes(String(d?.map_point_id))).map(d=>({
    id:String(d.map_point_id), city:d.address_details?.city, address:d.address,
    lat:d.coordinates?.lat, lon:d.coordinates?.long, type:d.delivery_type?.name
  })), {clusters,details:info.points.length});
}

async function probe(fn, token) {
  if (!token?.trim()) return {status:'not_configured'};
  try { return await fn(token.trim()); }
  catch (e) {
    if (e?.stage) return {status:'request_failed',stage:e.stage,http:e.http,reason:e.reason,apiCode:e.apiCode};
    return {status:e?.name==='TimeoutError'?'timeout':'network_or_format_error'};
  }
}

exports.handler = async () => {
  const [o,y]=await Promise.all([probe(ozon, process.env.OZON_SELLER_ACCESS_TOKEN),probe(yandex, process.env.YANDEX_DELIVERY_TOKEN)]);
  return {statusCode:200,headers:{'Content-Type':'application/json','Cache-Control':'no-store'},body:JSON.stringify({bounds,ozon:o,yandex:y})};
};
