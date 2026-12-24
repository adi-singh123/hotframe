const {once}=require('node:events');
module.exports=async function serveMedia(req,res,name,info,store){
 const size=info.size;let start=0,end=size-1,status=200;
 const range=req.headers.range;if(range){const m=/^bytes=(\d+)-(\d*)$/.exec(range);if(!m){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1;if(start>end||start>=size){res.writeHead(416,{'Content-Range':`bytes */${size}`});return res.end();}status=206;}
 const headers={'Content-Type':info.content_type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'};if(range)headers['Content-Range']=`bytes ${start}-${end}/${size}`;res.writeHead(status,headers);
 for(let offset=start;offset<=end;offset+=262144){if(res.destroyed)return;const bytes=await store.readMedia(name,offset,Math.min(262144,end-offset+1));if(!bytes){res.destroy();return;}if(!res.write(bytes))await once(res,'drain');}res.end();
};
