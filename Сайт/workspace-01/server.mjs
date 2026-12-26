import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';

const pages = {'/':readFileSync('index.html'), '/widget.js':readFileSync('widget.js')};
const points = ['Москва, Примерная улица, 7','Москва, Тестовый переулок, 12','Казань, Примерная улица, 3'].map((address,i)=>({address,id:`demo-${i}`,hours:'Ежедневно с 09:00 до 21:00'}));
const key = process.env.TEST_WEBHOOK_KEY;
const db = new DatabaseSync(key ? 'test.sqlite' : ':memory:');
db.exec('CREATE TABLE IF NOT EXISTS inbox (order_id TEXT PRIMARY KEY, point_id TEXT NOT NULL, state TEXT DEFAULT \'unverified\')');
const insert = db.prepare('INSERT INTO inbox(order_id,point_id) VALUES (?,?) ON CONFLICT(order_id) DO NOTHING');
const lookup = db.prepare('SELECT point_id FROM inbox WHERE order_id=?');
createServer(async (req,res)=>{
  function send(code,body,type='text/plain') {
    res.writeHead(code,{'Content-Type':type+'; charset=utf-8'});res.end(body);
  }
  try {
    const {pathname,searchParams}=new URL(req.url,'http://example.test');
    if(req.method==='GET' && Object.hasOwn(pages,pathname)) return send(200,pages[pathname],pathname==='/'?'text/html':'text/javascript');
    if(req.method==='GET' && pathname==='/points') {
      res.setHeader('Access-Control-Allow-Origin','https://krasnayapanda.shop');
      const q=(searchParams.get('q')||'').toLowerCase();
      return send(200,JSON.stringify(points.filter(p=>p.address.toLowerCase().includes(q))),'application/json');
    }
    if(!key || pathname!=='/test-hook' || req.method!=='POST') return send(404,'disabled');
    if(req.headers['x-tilda-key']!==key) return send(403,'forbidden');
    let raw=''; req.setEncoding('utf8');
    for await(const chunk of req){raw+=chunk;if(raw.length>100000)return send(413,'too large')}
    const fields=new URLSearchParams(raw);
    if(fields.get('test')==='test')return send(200,'ok');
    const id=fields.get('payment[orderid]'), point=fields.get('ozon_point_id');
    if(fields.get('formid')!=='form6654653301'||!id||!points.some(p=>p.id===point))return send(422,'check test payload');
    const created=insert.run(id,point).changes;
    if(!created && lookup.get(id).point_id!==point)return send(409,'point conflict');
    send(200,created?'unverified':'duplicate');
  } catch {send(500,'processing error')}
}).listen(Number(process.env.PORT||3000),'0.0.0.0');
