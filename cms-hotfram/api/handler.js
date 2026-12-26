const handler=require('../server.cjs');
module.exports=async(req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const route=url.searchParams.get('route');
 if(route){
  if(!route.startsWith('/')||route.startsWith('//')||route.includes('?')||route.includes('#')){res.statusCode=400;return res.end('Invalid route');}
  req.url=route;
 }
 return handler(req,res);
};

