'use strict';
const {randomBytes,createCipheriv,createDecipheriv,createHash}=require('node:crypto');
function vault(ctx,writer=false){
  const {KP_BUCKET:bucket,KP_ACCESS_KEY:access,OZON_CLIENT_SECRET:secret}=process.env;
  const iam=ctx?.token?.access_token;
  if(!iam||!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||'')||!access||access.length<40||writer&&(!secret||secret===access))throw Error('vault_config');
  const url=`https://storage.yandexcloud.net/${bucket}/ozon-v1.json`;
  const request=async opts=>fetch(url,{redirect:'error',signal:AbortSignal.timeout(4000),...opts,headers:{Authorization:'Bearer '+iam,...opts?.headers}});
  function key(kind){
    if(kind==='refresh'&&!writer)throw Error('readonly');
    return createHash('sha256').update(`kp:${bucket}:${kind}:`+(kind==='access'?access:secret)).digest();
  }
  function seal(kind,text){
    const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(kind),iv);
    return Buffer.concat([iv,cipher.update(text,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64');
  }
  function open(kind,text){
    const b=Buffer.from(text,'base64'),cipher=createDecipheriv('aes-256-gcm',key(kind),b.subarray(0,12));
    cipher.setAuthTag(b.subarray(-16));
    return Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()]).toString();
  }
  return {
    async read(){
      const r=await request();
      if(r.status===404)return null;
      if(!r.ok)throw Error('storage_read');
      const data=await r.json(),etag=r.headers.get('etag');
      if(!etag||!Number.isFinite(data.expires))throw Error('format');
      return {etag,expires:data.expires,access:open('access',data.access),refresh:writer?open('refresh',data.refresh):undefined};
    },
    async write(data,previous){
      if(!writer||!data?.access_token||!data.refresh_token)throw Error('missing_pair');
      const expires=Date.now()+Math.min(3600,Number(data.expires_in)||3600)*1000;
      const body=JSON.stringify({expires,access:seal('access',data.access_token),refresh:seal('refresh',data.refresh_token)});
      const res=await request({method:'PUT',headers:previous?{'If-Match':previous.etag}:{'If-None-Match':'*'},body});
      if(!res.ok)throw Error('storage_write');
    }
  };
}
module.exports=vault;
