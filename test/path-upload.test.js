import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../client.js',import.meta.url),'utf8');
function extract(name,end,ctx={}){
  const start=source.indexOf(`function ${name}(`);
  return vm.runInNewContext(source.slice(start,source.indexOf(end,start))+';'+name,ctx);
}

test('absolute clipboard paths respect the host separator and filesystem roots',()=>{
  const absolute=extract('absolutePath','async function writeClipboard');
  assert.equal(absolute({root:'/work',separator:'/'},''),'/work');
  assert.equal(absolute({root:'/',separator:'/'},'目录/a b'),'/目录/a b');
  assert.equal(absolute({root:'C:\\',separator:'\\'},'foo/bar'),'C:\\foo\\bar');
  assert.equal(absolute({root:'/work',separator:'/'},'src/a.js'),'/work/src/a.js');
});

test('batch upload skips conflicts, counts unattempted items, and refreshes once',async()=>{
  let pending,note,error;
  const calls=[];
  const upload=extract('uploadFiles','function showMenu',{
    readOnly:false,ready:true,needsReconnect:false,dir:'nested',term:'sample',showHidden:true,
    run:fn=>{pending=fn()},t:key=>key,setProgress(){},setNote:v=>note=v,setError:v=>error=v,
    async rpc(request,file){
      calls.push([request.path,file.name]);
      if(file.name==='stop')throw Object.assign(new Error('permission'),{status:403});
      return {skipped:file.name==='same'};
    },async load(...args){calls.push(args)}
  });
  const target={value:'input',files:['same','ok','stop','other'].map(name=>({name,size:10}))};
  upload({target});await pending;
  assert.equal(target.value,'');
  assert.deepEqual(calls,[['nested','same'],['nested','ok'],['nested','stop'],['nested','sample',true,true]]);
  assert.equal(note,'uploaded 1/4 · skipped 1 · interrupted 1');
  assert.match(error,/stop · permission/);
});
