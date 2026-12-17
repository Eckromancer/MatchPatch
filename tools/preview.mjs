// Local review server only. No upload, deployment or ordering endpoints.
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2);
const port=Number(args[args.indexOf('--port')+1])||4173;
const host=args.includes('--host')?args[args.indexOf('--host')+1]:'127.0.0.1';
http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  let content,type='text/html; charset=utf-8';
  try{
    if(url.pathname==='/')content=readFileSync(path.join(root,'index.html'),'utf8');
    else if(url.pathname==='/color-math.js'){
      content=readFileSync(path.join(root,'color-math.js'),'utf8');type='text/javascript; charset=utf-8';
    }
    else if(url.pathname==='/__test__/fixture.js'){
      content=readFileSync(path.join(root,'tests/browser-fixture.js'),'utf8');type='text/javascript; charset=utf-8';
    }else if(/^\/__test__\/(unsupported|rejected|verified|unstable|poor|denied|busy|missing)$/.test(url.pathname)){
      content=readFileSync(path.join(root,'index.html'),'utf8').replace('<script>','<script src="/__test__/fixture.js"></script><script>');
    }else if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
    else{res.writeHead(404);res.end('Not found');return;}
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(content);
  }catch{res.writeHead(500);res.end('Local preview could not load');}
}).listen(port,host,()=>console.log(`Local review server listening on ${host}:${port}`));
