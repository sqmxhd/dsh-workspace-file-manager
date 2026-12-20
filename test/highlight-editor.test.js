import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';

// Run the same pure functions before as well as after the fragment is inlined.
const fragment = new URL('../editor-fragment.js',import.meta.url);
const source = readFileSync(existsSync(fragment)?fragment:new URL('../client.js',import.meta.url),'utf8');
const body = source.split('// BEGIN workspace highlight editor')[1]?.split('// END workspace highlight editor')[0];
assert.ok(body,'missing highlight editor');
const {wfmEditModel:model,wfmEditedValue:edit,wfmLineLanguage:lang,wfmPaintLine:paint} = vm.runInNewContext(`${body}\n;({wfmEditModel,wfmEditedValue,wfmLineLanguage,wfmPaintLine})`);
const normalize = s => s.replace(/\r\n?/g,'\n');

test('native textarea edits retain original BOM, untouched mixed line endings, tabs and final whitespace',()=>{
  const raw='\uFEFFhead\r\n🐱\tcode\n\rblank\r\n';
  const m=model(raw,'a.py');
  assert.equal(edit(m,m.text,0),raw);
  for(let offset=0;offset<=m.text.length;offset++) {
    assert.equal(normalize(raw.slice(0,m.rawAt(offset))),m.text.slice(0,offset));
  }
  assert.equal(edit(m,m.text.replace('code','更改'),m.text.indexOf('code')+2),raw.replace('code','更改'));
  assert.equal(edit(model('A\r\nB\r\n','a.js'),'A\nB\nC\n',5),'A\r\nB\r\nC\r\n');
  // Repeated identical newlines with differing encodings: use the actual caret.
  assert.equal(edit(model('X\r\n\nX','a.md'),'X\nX',1),'X\nX');
  assert.equal(edit(model('X\r\n\nX','a.md'),'X\nX',2),'X\r\nX');
  assert.equal(normalize(edit(model('A\rX\nB','a.md'),'A\n\nB',2)),'A\n\nB');
});

test('line numbers include trailing empty lines and markdown fences are indexed for random scrolling',()=>{
  const m=model('# head\r\n~~~~js\r\nconst x = 1\r\n~~~\r\n~~~~\r\n*em*\r\n','README.MD');
  assert.equal(m.starts.length,7);
  assert.deepEqual(Array.from(m.starts,offset=>lang(m,offset,'README.MD')),['markdown','fence','js','js','fence','markdown','markdown']);
});

test('tokens preserve all source characters and have bounded output for long or pathological lines',()=>{
  const emit=(kind,text)=>({kind,text});
  for(const [language,line] of [['javascript','  const x = "<&\"; // </span>'],['python','  def foo(): # 😀\t尾 '],['markdown','### `a` [<b>](link)'],['markdown','**bold** and `code`'],['js','const x = 3; '.repeat(280)]]) {
    const parts=paint(line,language,emit);
    assert.equal(Array.from(parts,x=>typeof x==='string'?x:x.text).join(''),line);
    assert.ok(parts.some(x=>x.kind));
    assert.ok(parts.length<=182);
  }
  const giant='a'.repeat(1024*1024);
  assert.equal(paint(giant,'js',()=>assert.fail()).length,1);
  assert.equal(model('x\n'.repeat(50000),'x.ts').starts.length,50001);
});
