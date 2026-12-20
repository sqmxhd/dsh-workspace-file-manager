import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('../client.js',import.meta.url),'utf8');
const extract=(start,end)=>source.slice(source.indexOf(`function ${start}(`),source.indexOf(`function ${end}(`));
const folder=path=>({type:'directory',path});

test('drop accepts a sibling folder and rejects self, descendants, same parent, files and empty space',()=>{
  const target=vm.runInNewContext(extract('moveTarget','Panel')+';moveTarget',{parent:path=>path.split('/').slice(0,-1).join('/')});
  for(const entry of [null,folder('docs'),folder('docs/child/sub'),folder('docs/child'),{type:'file',path:'docs/readme'}]) {
    assert.equal(target('docs/child',entry),null);
  }
  assert.equal(target('docs/report.md',folder('')),'');
  assert.equal(target('docs/section/subfolder',folder('docs')),'docs');
  assert.equal(target('report.md',folder('')),null);
  assert.equal(target('docs/child',folder('docs/children')),'docs/children');
});

test('post-drag click is suppressed until the next primary press, while keyboard activation passes',()=>{
  const ctx={skipClick:{current:true}};
  const {reset,guard}=vm.runInNewContext(extract('resetClickGuard','beginPointer')+';({reset:resetClickGuard,guard:suppressDragClick})',ctx);
  let suppressed=0;
  const click={detail:1,preventDefault(){suppressed++},stopPropagation(){}};
  guard(click);guard({...click,detail:0});assert.equal(suppressed,1);
  reset({isPrimary:true});guard(click);assert.equal(suppressed,1);
  const row=source.slice(source.indexOf('function row(entry)'),source.indexOf('const item=menu?.entry'));
  assert.ok(row.indexOf('onPointerDown:') < row.indexOf("h('div',{className:`name"));
  assert.ok(!row.includes('drag-handle'));
});

test('a click never moves; dragging selects its own source and dropping commits only once',()=>{
  const moves=[],selected=[];
  const ctx={drag:{current:null},skipClick:{current:false},busy:false,form:null,readOnly:false,needsReconnect:false,
    select:p=>selected.push(p),setMenu(){},setGhost(){},setDrop(){},pointerFolder:()=> 'dest',
    box:{current:{getBoundingClientRect:()=>({left:0,top:0,width:400,height:300})}},transfer:(...args)=>moves.push(args)};
  const {move,finish}=vm.runInNewContext(extract('movePointer','row')+';({move:movePointer,finish:finishPointer})',ctx);
  const event={pointerId:1,clientX:2,clientY:2,stopPropagation(){},preventDefault(){},currentTarget:{hasPointerCapture:()=>false}};
  const start=()=>{ctx.drag.current={id:1,x:0,y:0,active:false,entry:{path:'a',name:'a'}}};
  start();move(event);finish(event,true);assert.equal(moves.length,0);assert.equal(ctx.skipClick.current,false);
  start();event.clientX=22;move(event);assert.deepEqual(selected,['a']);finish(event,false);assert.equal(moves.length,0);
  start();move(event);finish(event,true);finish(event,true);assert.deepEqual(moves,[['move','a','dest']]);assert.equal(ctx.skipClick.current,true);
  ctx.pointerFolder=()=>'';
  start();ctx.drag.current.entry.path='src/nested';move(event);finish(event,true);
  assert.deepEqual(moves.at(-1),['move','src/nested','']);
});
