const routes={star:'/api/cosmos/star/xiaowei',cover:'/api/bili-cover',cheers:'/api/xiaowei/cheers',gallery:'/api/cosmos/gallery/xiaowei',wall:'/api/cosmos/wall/xiaowei'};
export default async function handler(req,res){
  if(!['GET','HEAD'].includes(req.method||'')){res.status(403).json({error:'只读预览，写入操作请在正式站进行'});return;}
  const q=new URL(req.url||'/', 'http://localhost').searchParams;
  const kind=String(req.query?.kind||q.get('kind')||'');const file=String(req.query?.asset||q.get('asset')||'');
  const route=kind==='upload'&&/^[a-zA-Z0-9._/-]+$/.test(file)&&!file.split('/').includes('..')?'/uploads/'+file:routes[kind];
  if(!route){res.status(403).json({error:'此接口未向预览环境开放'});return;}
  const upstream=new URL(route,'https://nncm.top');
  for(const [key,value] of q){if(!['kind','asset','rest'].includes(key))upstream.searchParams.append(key,value)}
  try{
    const response=await fetch(upstream,{method:req.method,redirect:'error',signal:AbortSignal.timeout(8000),headers:{'User-Agent':'xiaowei-readonly-preview/1.0'}});
    res.status(response.status);res.setHeader('Cache-Control',kind==='cover'||kind==='upload'?'public, max-age=600':'no-store');
    res.setHeader('Content-Type',response.headers.get('content-type')||'application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');
    if(req.method==='HEAD'){res.end();return;}res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.status(502).json({error:'暂时无法同步正式站的数据'});}
}
