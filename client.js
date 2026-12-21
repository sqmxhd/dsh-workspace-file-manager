window.__ModuleLoader__.load({
  id: '@sqmxhd/dsh-workspace-file-manager',
  factory(require) {
    const React = require('react');
    const {createElement:h,useState,useEffect,useRef} = React;
    const slot = 'conversation.view';
    const labels={readOnly:['只读','Read only'],refreshFailed:['文件操作已生效，但列表刷新失败。请刷新。','The change was applied, but the list could not be refreshed. Please refresh.'],manager:['文件管理器','File manager'],root:['工作区','Workspace'],open:['打开','Open'],close:['关闭','Close'],mkdir:['新建文件夹','New folder'],create:['新建文件','New file'],paste:['粘贴','Paste'],pasteInto:['粘贴到此文件夹','Paste into folder'],copy:['复制','Copy'],cut:['剪切','Cut'],rename:['重命名','Rename'],duplicate:['创建副本','Duplicate'],delete:['删除','Delete'],removeWarn:['将永久删除此项及其内容。','This item and its contents will be permanently deleted.'],more:['更多操作','More actions'],save:['保存','Save'],cancel:['取消','Cancel'],back:['返回文件列表','Back to files'],search:['搜索当前目录及子目录','Search this folder and its subfolders'],clear:['清除搜索','Clear search'],refresh:['刷新','Refresh'],name:['名称','Name'],modified:['修改时间','Modified'],size:['大小','Size'],grid:['图标视图','Icon view'],list:['列表视图','List view'],dirty:['尚未保存','Unsaved'],discard:['放弃未保存的更改？','Discard unsaved changes?'],busy:['处理中…','Working…'],none:['没有匹配项','No matching items'],empty:['文件夹为空','This folder is empty'],items:['项','items'],limited:['结果已截断','Results truncated'],saved:['已保存','Saved'],done:['操作完成','Done'],clip:['待粘贴','Ready to paste'],zoom:['原始大小','Actual size'],fit:['适应窗口','Fit to window'],invalid:['请输入不含路径分隔符的有效名称','Enter a valid name without path separators'],unsupported:['此类型无法打开','This item cannot be opened'],same:['源位置和目标位置相同','Source and destination are the same'],failed:['目录未加载','Folder not loaded'],workspace:['无法确认工作目录，请关闭后重新打开文件管理器。','Cannot verify the workspace. Close and reopen the file manager.']};
    const paths={folder:'M3 8V5h6l2 3h10v11H3z',file:'M6 3h8l4 4v14H6z M14 3v5h4',code:'M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 5l-4 14',image:'M3 4h18v16H3z M4 17l5-6 4 4 2-3 5 6',more:'M5 12h.1 M12 12h.1 M19 12h.1',mkdir:'M3 8V5h6l2 3h10v11H3z M12 10v7 M8.5 13.5h7',search:'M16 16l5 5 M18 10a8 8 0 11-16 0 8 8 0 0116 0',list:'M4 6h1 M9 6h11 M4 12h1 M9 12h11 M4 18h1 M9 18h11',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',close:'M6 6l12 12 M18 6L6 18',refresh:'M20 4v6h-6 M20 10a8 8 0 10-.5 6',back:'M19 12H5 M11 6l-6 6 6 6',paste:'M8 5H5v16h14V5h-3 M9 3h6v4H9z'};
    function icon(name,size=18){return h('svg',{width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:name==='more'?3:1.7,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:paths[name]}));}
    const parent=path=>path.split('/').slice(0,-1).join('/');
    const base=path=>path.split('/').pop();
    const join=(dir,name)=>dir?`${dir}/${name}`:name;
    function fileIcon(entry){
      if(entry.type==='directory')return 'folder';
      if(/\.(png|gif|jpe?g|webp|bmp|avif)$/i.test(entry.name))return 'image';
      if(/\.(tsx?|jsx?|html|css|md|json|ya?ml|sh|py|rs|go|java|c|cpp)$/i.test(entry.name))return 'code';
      return 'file';
    }
    function fileSize(n){return n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(1)} MB`;}
    const panelLabels={wordWrap:['自动换行','Word wrap'],parentFolder:['返回上一级','Go to parent folder'],moveHere:['松开以移入','Release to move into folder'],actions:['文件操作','File actions'],tab:['文件','Files'],showHidden:['显示隐藏文件','Show hidden files'],reconnect:['重新打开工作区','Reopen workspace']};
    Object.assign(panelLabels,{
      download:['下载','Download'],downloadFailed:['文件下载失败，请刷新后重试','Download failed. Refresh and try again.'],
      upload:['上传','Upload'],uploading:['正在上传','Uploading'],uploaded:['已上传','Uploaded'],interrupted:['上传中断，未尝试','Interrupted, not started'],
      skipped:['重名跳过','Skipped existing'],tooLarge:['文件超过 100 MiB','File exceeds 100 MiB'],failedUploads:['上传失败','Failed uploads'],
      copyPath:['复制路径','Copy path'],copyCurrent:['复制当前路径','Copy current path'],
      copied:['路径已复制','Path copied'],manualCopy:['请手动复制路径','Copy the path manually']
    });
    paths.copyPath='M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1 M11 9h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z';
    paths.check='M4 12l5 5L20 6';
    function absolutePath({root,separator},relative){
      if(!relative)return root;
      return root+(root.endsWith(separator)?'':separator)+relative.split('/').join(separator);
    }
    async function writeClipboard(value){
      try {await navigator.clipboard.writeText(value);return true;} catch {}
      // Plain HTTP on a LAN often lacks the async Clipboard API.
      const field=document.createElement('textarea');
      field.value=value;field.readOnly=true;field.style.cssText='position:fixed;left:0;top:0;opacity:0';
      const previous=document.activeElement;
      document.body.append(field);
      try{field.select();return document.execCommand('copy');}
      catch{return false;}
      finally{field.remove();previous?.focus();}
    }
    const css=`
.wfm .pathbar>.square{flex:none;margin-inline:4px 12px}.wfm footer{overflow-wrap:anywhere}
.wfm-entry,.wfm button{border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;border-radius:7px;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 9px;min-height:32px}
.wfm-entry{width:32px;color:var(--dsw-alias-label-secondary)}.wfm-entry:hover,.wfm button:not(:disabled):hover,.wfm .row:hover{background:var(--dsw-alias-interactive-bg-hover)}
.wfm :focus-visible,.wfm-entry:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}.wfm,.wfm *{box-sizing:border-box}
.wfm{--line:var(--dsw-alias-border-l3);--muted:var(--dsw-alias-label-secondary);font:inherit;font-size:14px;line-height:1.45;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);position:relative;display:flex;flex-direction:column;flex:1 0 auto;padding:0;margin:0;width:100%;height:clamp(280px,62dvh,900px);min-width:0;overflow:hidden;text-align:start;white-space:normal}
.wfm .hidden-toggle{margin-inline-start:auto;white-space:nowrap}.wfm .switch-track{display:inline-flex;align-items:center;width:30px;height:18px;padding:2px;border-radius:12px;background:var(--dsw-alias-label-secondary)}.wfm .switch-track::before{content:'';width:14px;height:14px;border-radius:50%;background:var(--dsw-alias-bg-base)}.wfm .hidden-toggle[aria-checked=true] .switch-track{background:var(--dsw-alias-state-business-primary);justify-content:flex-end}.wfm button:disabled{opacity:.45;cursor:default}.wfm .square{width:32px;padding:6px;flex:none}.wfm .active,.wfm .row.selected{background:var(--dsw-alias-interactive-bg-active)}.wfm .active,.wfm .folder svg{color:var(--dsw-alias-state-business-primary)}
.wfm .top,.wfm .bar,.wfm nav,.wfm footer,.wfm .actions{display:flex;align-items:center;gap:8px}.wfm .top{padding:14px 18px;border-bottom:1px solid var(--line)}.wfm h2{font-size:17px;margin:0;font-weight:600}.wfm .grow{flex:1;min-width:0}.wfm .bar{padding:10px 16px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.wfm .search{display:flex;align-items:center;gap:6px;flex:1 1 160px;min-width:100px;border:1px solid var(--line);border-radius:8px;padding:0 7px;color:var(--muted)}.wfm input,.wfm textarea{font:inherit;color:inherit}.wfm .search input{padding:7px 0;width:100%;min-width:0;background:transparent;border:0}.wfm nav{padding:6px 12px;overflow-x:auto;white-space:nowrap;flex:none;color:var(--muted)}
.wfm .viewport{flex:1;min-height:0;overflow:auto;padding:0 12px 10px}.wfm .row,.wfm .columns{display:grid;grid-template-columns:minmax(90px,1fr) 78px 145px 32px;align-items:center;gap:8px;padding:3px 8px;border-radius:7px}.wfm .columns{border-bottom:1px solid var(--line);border-radius:0;padding-block:6px;margin-bottom:4px}.wfm .row{min-height:40px;cursor:default}.wfm .row{user-select:none;-webkit-user-select:none}.wfm .row[data-movable=true]{touch-action:none;-webkit-user-drag:none}.wfm[data-dragging=true],.wfm[data-dragging=true] .viewport *{cursor:grabbing}.wfm .viewport{overscroll-behavior:contain}.wfm .pathbar{order:1;display:flex;align-items:center;height:48px;flex:0 0 48px;border-top:1px solid var(--line)}.wfm .count{flex:0 0 10ch;text-align:center;white-space:nowrap;border-inline-end:1px solid var(--line);font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}.wfm .pathbar nav{min-width:0;height:100%;flex:1;border:0;overflow-y:hidden}.wfm .pathbar nav button{flex:none}.wfm nav{border-top:1px solid var(--line)}.wfm .drag-ghost{pointer-events:none;position:absolute;z-index:4;max-width:70%;padding:5px 12px;border-radius:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;background:var(--dsw-alias-bg-layer-3);box-shadow:0 6px 18px color-mix(in srgb,var(--dsw-alias-label-primary) 30%,transparent)}.wfm .row.drop,.wfm .row.drop:hover{background:var(--dsw-alias-interactive-bg-active);box-shadow:inset 0 0 0 2px var(--dsw-alias-state-business-primary),0 3px 8px color-mix(in srgb,var(--dsw-alias-label-primary) 22%,transparent);outline:2px dashed var(--dsw-alias-state-business-primary);outline-offset:-2px}.wfm .name{display:flex;align-items:center;gap:9px;min-width:0}.wfm svg{flex:none}.wfm .ell{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.wfm .columns,.wfm .meta,.wfm footer,.wfm small{font-size:12px;color:var(--muted)}
.wfm .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));align-content:start;gap:8px}.wfm .grid .row{display:flex;min-width:0;justify-content:center;position:relative;border:1px solid var(--line);min-height:100px}.wfm .grid .name{display:flex;flex-direction:column;max-width:100%;padding:20px 4px 4px;text-align:center}.wfm .grid .name>div{max-width:100%}.wfm .grid .name svg{width:28px;height:28px}.wfm .grid .more{position:absolute;right:1px;top:1px}
.wfm footer{padding:8px 16px;border-top:1px solid var(--line);flex-wrap:wrap}.wfm .error{margin:4px 16px;overflow-wrap:anywhere}.wfm .error,.wfm .danger{color:var(--dsw-alias-state-error-primary)}.wfm .empty{padding:60px 10px;text-align:center;color:var(--muted);grid-column:1/-1}.wfm .menu{position:absolute;z-index:2;display:grid;min-width:160px;max-height:90%;overflow:auto;padding:4px;border:1px solid var(--line);border-radius:9px;background:var(--dsw-alias-bg-layer-3)}.wfm .menu button{justify-content:flex-start}.wfm .form{padding:12px 16px;background:var(--dsw-alias-bg-layer-2);border-block:1px solid var(--line)}.wfm .form input{margin:8px 0;width:100%;background:var(--dsw-alias-bg-base);padding:7px;border:1px solid var(--line);border-radius:6px}
.wfm textarea{flex:1;min-height:0;background:var(--dsw-alias-bg-base);border:0;padding:16px;resize:none;font:14px/1.6 ui-monospace,monospace;tab-size:4}.wfm .preview{flex:1;min-height:0;overflow:auto;display:grid;place-items:center;background:var(--dsw-alias-bg-layer-1);padding:12px}.wfm .preview img.fit{max-height:100%;max-width:100%;object-fit:contain}.wfm .clip{max-width:48%}
.wfm button.parent-link{display:flex;width:100%;min-height:40px;justify-content:flex-start;grid-column:1/-1}.wfm button.directory-drop{background:var(--dsw-alias-interactive-bg-active);box-shadow:inset 0 0 0 2px var(--dsw-alias-state-business-primary)}
.wfm-sidebar{display:flex;flex-direction:column;container-type:inline-size;width:100%;height:100%;min-height:0;min-width:0}.wfm-sidebar>.wfm{flex:1 1 0;height:100%;min-height:0}
@container (max-width:600px){.wfm-sidebar .bar{padding:8px;gap:4px}.wfm-sidebar .search{flex-basis:100%}.wfm-sidebar .row,.wfm-sidebar .columns{grid-template-columns:minmax(0,1fr) 56px 32px}.wfm-sidebar .date{display:none}.wfm-sidebar .viewport{padding-inline:4px}.wfm-sidebar .hidden-toggle{margin-inline-start:0}}
@media(max-width:600px){.wfm .top,.wfm .bar{padding:8px}.wfm .row,.wfm .columns{grid-template-columns:minmax(0,1fr) 60px 32px}.wfm .date,.wfm .hint{display:none}.wfm .search{flex-basis:100%}.wfm .viewport{padding-inline:4px}}
`;
    // BEGIN workspace highlight editor
    function wfmEditModel(raw, path) {
      const text = raw.includes('\r') ? raw.replace(/\r\n?/g, '\n') : raw;
      const starts = [0];
      for (let at = text.indexOf('\n'); at !== -1; at = text.indexOf('\n', at + 1)) starts.push(at + 1);
      // Only CRLF consumes an extra UTF-16 unit. Store the affected display offsets.
      const expanded = [];
      if (text !== raw) {
        for (let at = raw.indexOf('\r\n'); at !== -1; at = raw.indexOf('\r\n', at + 2)) expanded.push(at - expanded.length);
      }
      const rawAt = offset => {
        let lo = 0, hi = expanded.length;
        while (lo < hi) {
          const mid = (lo + hi) >>> 1;
          if (expanded[mid] < offset) lo = mid + 1; else hi = mid;
        }
        return offset + lo;
      };
      const markdown = /\.(?:md|mdx|markdown)$/i.test(path);
      // Only fence boundaries are indexed; scrolling does not reparse preceding lines.
      const fences = [];
      if (markdown) {
        let open = null;
        const fence = /^ {0,3}(`{3,}|~{3,})([^\n]*)/gm;
        for (const match of text.matchAll(fence)) {
          const marker = match[1];
          if (!open) {
            open = {marker, lang:match[2].trim().split(/\s/,1)[0].toLowerCase() || 'code'};
            fences.push({at:match.index, lang:open.lang});
          } else if (marker[0] === open.marker[0] && marker.length >= open.marker.length && !match[2].trim()) {
            fences.push({at:match.index, lang:null}); open = null;
          }
        }
      }
      return {raw, text, starts, rawAt, markdown, fences};
    }

    // The native control reports LF-normalized input and a post-edit caret. Try the
    // caret first: repeated equal lines may have different original line endings.
    function wfmEditedValue(model, next, caret) {
      const {raw, text, rawAt} = model;
      if (next === text) return raw;
      if (!raw.includes('\r')) return next;
      let end = text.length, nextEnd = next.length;
      if (Number.isInteger(caret) && caret >= 0 && caret <= next.length) {
        const suffix = next.length - caret;
        if (suffix <= text.length && text.endsWith(next.slice(caret))) { end -= suffix; nextEnd = caret; }
      }
      let start = 0;
      while (start < end && start < nextEnd && text.charCodeAt(start) === next.charCodeAt(start)) start++;
      while (end > start && nextEnd > start && text.charCodeAt(end - 1) === next.charCodeAt(nextEnd - 1)) { end--; nextEnd--; }
      const from = rawAt(start), to = rawAt(end);
      const insertion = next.slice(start,nextEnd);
      const eol = insertion.includes('\n') ? raw.slice(from).match(/\r\n|\r|\n/)?.[0] || raw.match(/\r\n|\r|\n/)?.[0] || '\n' : '\n';
      // If an edit places a bare CR immediately before a bare LF, they would
      // collapse into one display line. Widen that CR to CRLF at the edit seam.
      const left = raw.slice(0,from), right = raw.slice(to), middle = insertion.replace(/\n/g,eol);
      const joinParts = (a,b) => a.endsWith('\r') && b.startsWith('\n') ? a+'\n'+b : a+b;
      return joinParts(joinParts(left,middle),right);
    }

    function wfmLineLanguage(model, offset, path) {
      if (!model.markdown) return (path.split('.').pop() || '').toLowerCase();
      let lo = 0, hi = model.fences.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (model.fences[mid].at <= offset) lo = mid + 1; else hi = mid;
      }
      const prev = model.fences[lo-1];
      return prev?.at === offset ? 'fence' : prev?.lang || 'markdown';
    }

    function wfmPaintLine(line, language, emit) {
      if (language === 'fence') return [emit('keyword',line,0)];
      if (line.length > 4096) return [line];
      const md = language === 'markdown';
      const hashComments = /^(?:py|python|rb|ruby|sh|zsh|bash|ya?ml|toml|r|pl|dockerfile)$/.test(language);
      const sql = language === 'sql';
      const pattern = md
        ? /(^\s{0,3}#{1,6}(?:\s|$).*|^\s*(?:>|[-*+]\s|\d+\.\s))|(`+[^`\n]*`+)|(\[[^\]\n]{0,512}\]\([^()\n]{0,1024}\))|(\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*)/g
        : /("(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`(?:\\.|[^`\\])*`?)|(\/\/|\/\*|#|--)|\b(0x[\da-fA-F]+|\d+(?:\.\d+)?)\b|\b([\w$]+)\b/g;
      const keywords = /^(?:abstract|and|as|assert|async|await|break|case|catch|class|const|continue|def|default|defer|delete|do|elif|else|enum|except|export|extends|finally|fn|for|from|func|function|go|if|impl|implements|import|in|instanceof|interface|lambda|let|match|namespace|new|not|of|or|package|pass|private|public|raise|return|select|static|struct|super|switch|this|throw|trait|try|type|var|void|where|while|with|yield)$/i;
      const pieces = []; let pos = 0, match;
      while ((match = pattern.exec(line))) {
        let color;
        if (md) color = match[1] ? 'keyword' : match[2] ? 'string' : match[3] ? 'link' : 'function';
        else if (match[1]) color = 'string';
        else if (match[2]) {
          if (match[2] === '#' && !hashComments || match[2] === '--' && !sql || match[2] === '//' && hashComments) continue;
          color = 'comment';
          const close = match[2] === '/*' ? line.indexOf('*/',pattern.lastIndex) : -1;
          pattern.lastIndex = close < 0 ? line.length : close + 2;
        } else if (match[3] || /^(?:true|false|null|undefined|nil|None)$/i.test(match[4])) color = 'constant';
        else if (keywords.test(match[4])) color = 'keyword';
        else if (/^\s*\(/.test(line.slice(pattern.lastIndex))) color = 'function';
        else continue;
        if (match.index > pos) pieces.push(line.slice(pos,match.index));
        pieces.push(emit(color,line.slice(match.index,pattern.lastIndex),match.index)); pos = pattern.lastIndex;
        if (pieces.length >= 180) break;
      }
      if (pos < line.length) pieces.push(line.slice(pos));
      return pieces;
    }

    function HighlightEditor({value,onChange,readOnly,path,wordWrap}) {
      const {useLayoutEffect,useMemo,useRef,useState} = React;
      const input = useRef(null), frame = useRef(0);
      const [view,setView] = useState({x:0,y:0,width:0,height:0});
      const [composing,setComposing] = useState(false);
      const model = useMemo(()=>wfmEditModel(value,path),[value,path]);
      const lineHeight = 22, pad = 10;
      function measure() {
        const node = input.current;
        if (!node) return;
        const next = {x:node.scrollLeft,y:node.scrollTop,width:node.clientWidth,height:node.clientHeight};
        setView(prev=>Object.keys(next).every(k=>prev[k] === next[k]) ? prev : next);
      }
      function schedule() {
        if (!frame.current) frame.current = requestAnimationFrame(()=>{frame.current=0;measure();});
      }
      useLayoutEffect(()=>{
        const node = input.current; measure();
        const observer = new ResizeObserver(measure); observer.observe(node);
        return ()=>{ observer.disconnect(); cancelAnimationFrame(frame.current);frame.current=0; };
      },[]);
      useLayoutEffect(measure,[value,wordWrap]);
      const gutter = `calc(${String(model.starts.length).length}ch + 20px)`;
      // Each number is positioned on its logical line, so the browser lays out
      // continuations at exactly the same width as the native soft-wrap input.
      const wrapped = useMemo(()=>{
        if(!wordWrap || model.starts.length>4000 || value.length>262144)return null;
        return model.starts.map((start,i)=>{
          const end=model.starts[i+1]===undefined?model.text.length:model.starts[i+1]-1;
          const line=model.text.slice(start,end);
          const content=wfmPaintLine(line,wfmLineLanguage(model,start,path),(kind,text,key)=>h('span',{key,style:{color:`var(--shiki-token-${kind}, var(--dsw-alias-label-primary))`}},text));
          return h('div',{key:i,style:{position:'relative',minHeight:lineHeight}},
            h('span',{style:{position:'absolute',right:'calc(100% + 18px)',whiteSpace:'nowrap',color:'var(--dsw-alias-label-secondary)'}},i+1),content);
        });
      },[model,wordWrap,path,value]);
      const first = Math.max(0,Math.floor((view.y-pad)/lineHeight)-2);
      const last = wordWrap ? first : Math.min(model.starts.length,Math.ceil((view.y+view.height-pad)/lineHeight)+2);
      const numbers = [], lines = [];
      // A minified megabyte-long line remains visible and editable natively. Never
      // duplicate it into highlighted DOM or run a regexp over the entire line.
      let plain = composing || !view.width || (wordWrap && !wrapped);
      for (let i=first;i<last;i++) {
        const start=model.starts[i], end=i+1<model.starts.length?model.starts[i+1]-1:model.text.length;
        if (end-start>4096) plain=true;
        numbers.push(h('div',{key:i},i+1));
      }
      if (!plain) {
        for (let i=first;i<last;i++) {
          const start=model.starts[i], end=i+1<model.starts.length?model.starts[i+1]-1:model.text.length;
          const content=wfmPaintLine(model.text.slice(start,end),wfmLineLanguage(model,start,path),(kind,text,key)=>h('span',{key,style:{color:`var(--shiki-token-${kind}, var(--dsw-alias-label-primary))`}},text));
          lines.push(h('div',{key:i,style:{height:lineHeight}},content));
        }
      }
      const font = '14px/22px var(--ds-font-family-code, ui-monospace, monospace)';
      const typography = {font,letterSpacing:'normal',wordSpacing:'normal',fontVariantLigatures:'none',tabSize:4,textAlign:'left',whiteSpace:wordWrap?'pre-wrap':'pre',overflowWrap:wordWrap?'break-word':'normal',direction:'ltr',textTransform:'none'};
      const clip = {overflow:'hidden',pointerEvents:'none',userSelect:'none'};
      const originY = pad + first*lineHeight - view.y;
      return h('div',{className:'wfm-highlight-editor',style:{...typography,display:'flex',flex:'1 1 0',minHeight:0,minWidth:0,position:'relative',background:'var(--dsw-alias-bg-base)',color:'var(--dsw-alias-label-primary)'}},
        h('style',null,'@media(forced-colors:active){.wfm-highlight-editor .wfm-highlight-ink{visibility:hidden}.wfm-highlight-editor textarea{color:CanvasText!important}}'),
        h('div',{'aria-hidden':true,style:{...clip,flex:'0 0 auto',position:'relative',width:gutter,textAlign:'right',fontVariantNumeric:'tabular-nums',color:'var(--dsw-alias-label-secondary)',borderRight:'1px solid var(--dsw-alias-border-l3)'}},h('div',{style:{position:'absolute',top:originY,right:8}},numbers)),
        h('div',{style:{position:'relative',minWidth:0,flex:1}},
          wordWrap && !plain && h('div',{'aria-hidden':true,className:'wfm-highlight-ink',style:{...clip,position:'absolute',top:0,left:`calc(0px - ${gutter})`,width:`calc(${view.width}px + ${gutter})`,height:view.height}},
            h('div',{style:{position:'absolute',top:pad-view.y,left:`calc(${gutter} + ${pad}px)`,width:Math.max(1,view.width-2*pad)}},wrapped)),
          !wordWrap&&!plain&&h('div',{'aria-hidden':true,className:'wfm-highlight-ink',style:{...clip,position:'absolute',inset:'0 auto auto 0',width:view.width,height:view.height}},h('div',{style:{position:'absolute',top:originY,left:pad-view.x,width:'max-content'}},lines)),
          h('textarea',{ref:input,value:model.text,readOnly,wrap:wordWrap?'soft':'off',spellCheck:false,autoCorrect:'off',autoCapitalize:'off','aria-label':path,dir:'ltr',onScroll:schedule,
            onCompositionStart:()=>setComposing(true),onCompositionEnd:()=>setComposing(false),
            onKeyDown:event=>{if(event.nativeEvent.isComposing || event.keyCode===229 || composing)event.stopPropagation();},
            onChange:event=>{if(!readOnly){const node=event.currentTarget;onChange(wfmEditedValue(model,node.value,node.selectionEnd));}},
            style:{...typography,position:'absolute',inset:0,boxSizing:'border-box',margin:0,padding:pad,border:0,borderRadius:0,width:'100%',height:'100%',resize:'none',overflow:'auto',background:'transparent',color:plain?'var(--dsw-alias-label-primary)':'transparent',caretColor:'var(--dsw-alias-label-primary)'}})));
    }
    // END workspace highlight editor
    // A drag is scoped to the current panel and to the row where it began.
    function moveTarget(source, target) {
      if (!target || target.type !== 'directory') return null;
      if (target.path === source || target.path.startsWith(source + '/') || target.path === parent(source)) return null;
      return target.path;
    }
    function Panel({sessionId,t,memory}) {
      const box=useRef(null), workspace=useRef(memory.workspace??null), lock=useRef(false), controller=useRef(null), drag=useRef(null), input=useRef(null), menuEl=useRef(null);
      const [dir,setDir]=useState(memory.dir??''),[query,setQuery]=useState(memory.query??''),[term,setTerm]=useState(memory.term??'');
      const [entries,setEntries]=useState(memory.entries??[]),[ready,setReady]=useState(memory.ready??false),[limited,setLimited]=useState(memory.limited??false);
      const [readOnly,setReadOnly]=useState(memory.readOnly??false),[showHidden,setShowHidden]=useState(memory.showHidden??false);
      const [needsReconnect,setNeedsReconnect]=useState(memory.needsReconnect??false);
      const [busy,setBusy]=useState(false),[error,setError]=useState(''),[note,setNote]=useState('');
      const [selected,select]=useState(memory.selected??null),[clip,setClip]=useState(memory.clip??null),[grid,setGrid]=useState(memory.grid??false),[drop,setDrop]=useState(null);
      const [ghost,setGhost]=useState(null);
      const skipClick=useRef(false),picker=useRef(null),copyTimer=useRef(null);
      const [location,setLocation]=useState(null),[copied,setCopied]=useState(false),[progress,setProgress]=useState('');
      const [menu,setMenu]=useState(null),[form,setForm]=useState(null),[name,setName]=useState('');
      const [wordWrap,setWordWrap]=useState(memory.wordWrap??true);
      const [doc,setDoc]=useState(memory.doc??null),[text,setText]=useState(memory.text??''),[fit,setFit]=useState(memory.fit??true);
      // The shell unmounts inactive view slots. Keep only the live Session binding's state.
      React.useLayoutEffect(()=>{Object.assign(memory,{workspace:workspace.current,dir,query,term,entries,ready,limited,readOnly,showHidden,needsReconnect,selected,clip,grid,doc,text,fit,wordWrap});});
      const dirty=doc?.kind==='text'&&text!==doc.text;
      async function rpc(request,file){
        if(readOnly&&!['list','search','read','download'].includes(request.op))throw new Error(t('readOnly'));
        const headers={'Content-Type':'application/json'};
        if(workspace.current)headers['X-Workspace-Key']=workspace.current;
        else if(request.op!=='list')throw new Error(t('workspace'));
        if(file){
          headers['Content-Type']='application/octet-stream';
          headers['X-Upload-Meta']=encodeURIComponent(JSON.stringify({sessionId,path:request.path,name:file.name}));
        }
        const response=await fetch(new URL('api/workspace-file-manager',document.baseURI),{method:'POST',headers,credentials:'same-origin',body:file??JSON.stringify({sessionId,request}),signal:controller.current.signal});
        const binary=request.op==='download'&&response.ok;
        const result=binary?response:await response.json().catch(()=>({}));
        if(file&&response.status===409&&result.code==='EEXIST')return {skipped:true};
        if(response.status===409&&result.code!=='EEXIST')setNeedsReconnect(true);
        if(!response.ok)throw Object.assign(new Error(result.error||`${response.status} ${response.statusText}`),{status:response.status});
        const key=response.headers.get('X-Workspace-Key');
        if(!key||(workspace.current&&workspace.current!==key))throw new Error(t('workspace'));
        workspace.current=key;setReadOnly(response.headers.get('X-Workspace-Read-Only')==='1');return result;
      }
      async function download(entry){
        if(entry.type!=='file')return;
        const response=await rpc({op:'download',path:entry.path});
        if(response.headers.get('content-type')?.split(';')[0]!=='application/octet-stream')throw new Error(t('downloadFailed'));
        const blob=await response.blob();
        const length=response.headers.get('content-length');
        if(length!==null&&blob.size!==Number(length))throw new Error(t('downloadFailed'));
        const link=document.createElement('a');
        link.download=entry.name;
        link.href=URL.createObjectURL(blob);
        try{document.body.appendChild(link);link.click();}
        finally{link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),60000);}
      }
      async function run(fn){
        if(lock.current)return;
        lock.current=true;setBusy(true);setError('');setNote('');setMenu(null);
        try{await fn();}catch(err){if(err.name!=='AbortError')setError(err.message||String(err));}
        finally{lock.current=false;setBusy(false);}
      }
      async function load(next=dir,queryTerm=term,hidden=showHidden,preserve=false){
        const result=await rpc(queryTerm?{op:'search',path:next,query:queryTerm,showHidden:hidden}:{op:'list',path:next,showHidden:hidden});
        setLocation(result.root&&result.separator?{root:result.root,separator:result.separator}:null);
        setEntries(result.entries);setLimited(!!result.truncated);setReady(true);setDir(next);setTerm(queryTerm);setShowHidden(hidden);
        if(!preserve){select(null);setQuery(queryTerm);}
      }
      function toggleHidden(){
        const parts=dir.split('/'),firstHidden=parts.findIndex(part=>part.startsWith('.'));
        const next=showHidden&&firstHidden>=0?parts.slice(0,firstHidden).join('/'):dir;
        run(async()=>{ await load(next,term,!showHidden,true);select(null); });
      }
      useEffect(()=>{
        const ctrl=new AbortController();controller.current=ctrl;
        queueMicrotask(()=>{if(!ctrl.signal.aborted&&!needsReconnect)run(()=>load(dir,term,showHidden,true));});
        return ()=>{ctrl.abort();clearTimeout(copyTimer.current);};
      },[]);
      useEffect(()=>{if(form){input.current?.focus();input.current?.select?.();}},[form]);
      useEffect(()=>{if(menu)(menuEl.current?.querySelector('button:not(:disabled)')??menuEl.current)?.focus();},[menu]);
      function reconnect(){
        if(dirty&&!window.confirm(t('discard')))return;
        run(async()=>{
          // Retain the old draft if opening the replacement workspace fails.
          const oldKey=workspace.current;workspace.current=null;
          try {await load('','',false);} catch(err){workspace.current=oldKey;throw err;}
          setDoc(null);setText('');setClip(null);setForm(null);setNeedsReconnect(false);
        });
      }
      function back(){if(!busy&&(!dirty||window.confirm(t('discard')))){setDoc(null);run(()=>load());}}
      function open(entry){
        run(async()=>{
          if(entry.type==='directory')return load(entry.path,'');
          if(entry.type!=='file')throw new Error(t('unsupported'));
          const result=await rpc({op:'read',path:entry.path});
          setDoc(result);setText(result.text??'');setFit(true);
        });
      }
      function save(){if(dirty)run(async()=>{
        let result;
        try { result=await rpc({op:'write',path:doc.path,text,version:doc.version}); }
        catch(err){
          // A save may finish on the host while the user is switching tabs.
          if(!err.message.includes('文件已变更'))throw err;
          result=await rpc({op:'read',path:doc.path});
          if(result.kind!=='text'||result.text!==text)throw err;
        }
        setDoc({...doc,text,version:result.version});setNote(t('saved'));
      });}
      function ask(kind,entry=null){setMenu(null);setError('');setNote('');setForm({kind,entry});setName(kind==='rename'?entry.name:'');}
      async function mutate(request){
        await rpc(request);setForm(null);
        if(clip&&['delete','rename','move'].includes(request.op)&&(clip.path===request.path||clip.path.startsWith(request.path+'/')))setClip(null);
        try { await load(); setNote(t('done')); }
        catch (err) {setEntries([]);setReady(false);throw new Error(t('refreshFailed')+' '+err.message);}
      }
      function submit(event){
        event.preventDefault();const {kind,entry}=form;
        if(kind==='delete')return run(()=>mutate({op:'delete',path:entry.path}));
        if(!name.trim()||/[/\\\x00]/.test(name)||name==='.'||name==='..')return setError(t('invalid'));
        if(kind==='rename')return run(()=>mutate({op:kind,path:entry.path,to:join(parent(entry.path),name)}));
        run(()=>mutate({op:kind,path:join(dir,name)}));
      }
      function transfer(op,path,destination){
        const to=join(destination,base(path));if(path===to){if(op==='copy')return run(()=>mutate({op:'duplicate',path}));setError(t('same'));setMenu(null);return;}
        run(()=>mutate({op,path,to}));
      }
      function stage(op,entry){setClip({op,path:entry.path});setError('');setNote('');setMenu(null);}
      function copyPath(entry){
        const value=absolutePath(location,entry?entry.path:dir);
        run(async()=>{
          if(!await writeClipboard(value)){window.prompt(t('manualCopy'),value);return;}
          if(controller.current.signal.aborted)return;
          setNote(t('copied'));
          if(!entry){
            setCopied(true);clearTimeout(copyTimer.current);
            copyTimer.current=setTimeout(()=>setCopied(false),1500);
          }
        });
      }
      function uploadFiles(event){
        const files=Array.from(event.target.files);
        event.target.value='';
        if(!files.length||readOnly||!ready||needsReconnect)return;
        run(async()=>{
          let uploaded=0,skipped=0;
          const errors=[];
          try{
            for(const [i,file] of files.entries()){
              setProgress(`${t('uploading')} ${i+1}/${files.length} · ${file.name}`);
              try{
                if(file.size>100*1024*1024){errors.push(`${file.name} · ${t('tooLarge')}`);continue;}
                const result=await rpc({op:'upload',path:dir},file);
                if(result.skipped)skipped++;else uploaded++;
              }catch(err){
                if(err.name==='AbortError')throw err;
                errors.push(`${file.name} · ${err.message}`);
                if(!err.status||[401,403,409].includes(err.status))break;
              }
            }
          }finally{setProgress('');}
          const remaining=files.length-uploaded-skipped-errors.length;
          setNote(`${t('uploaded')} ${uploaded}/${files.length}`+(skipped?` · ${t('skipped')} ${skipped}`:'')+(remaining?` · ${t('interrupted')} ${remaining}`:''));
          if(errors.length)setError(`${t('failedUploads')} ${errors.length} · ${errors.slice(0,3).join(' / ')}`);
          if(uploaded)try{await load(dir,term,showHidden,true);}
          catch(err){setReady(false);setEntries([]);setError(previous=>[previous,t('refreshFailed'),err.message].filter(Boolean).join(' '));}
        });
      }
      function showMenu(event,entry=null,scope='entry'){
        event.preventDefault();event.stopPropagation();
        if(busy||form||!ready||needsReconnect)return;
        const bounds=box.current.getBoundingClientRect(),anchor=event.currentTarget.getBoundingClientRect();
        const context=event.type==='contextmenu';
        const left=(context?event.clientX:anchor.left)-bounds.left;
        const top=(context?event.clientY:anchor.bottom)-bounds.top;
        const height=scope==='entry'?280:scope==='toolbar'?176:144;
        setMenu({entry,scope,trigger:event.currentTarget,left:Math.max(4,Math.min(left,bounds.width-168)),top:Math.max(4,Math.min(top,bounds.height-height))});
        if(entry)select(entry.path);
        if(scope==='background')select(null);
      }
      function button(key,action,opts={}){
        const {graphic,only,disabled,active,allowBusy,...extra}=opts;
        const writeAction=['upload','mkdir','create','save','paste','pasteInto','cut','copy','duplicate','rename','delete'].includes(key);
        return h('button',{type:'button',title:t(key),'aria-label':t(key),disabled:!!((busy&&!allowBusy)||disabled||(writeAction&&readOnly)),className:`${only?'square':''} ${active?'active':''}`,onClick:action,...extra},graphic&&icon(graphic),!only&&t(key));
      }
      function resetClickGuard(e){
        if(e.isPrimary)skipClick.current=false;
      }
      function suppressDragClick(e){
        if(skipClick.current&&e.detail!==0){e.preventDefault();e.stopPropagation();}
      }
      function beginPointer(e,entry){
        if(e.button!==0||!e.isPrimary||e.ctrlKey||e.target.closest('button')||busy||form||readOnly||needsReconnect)return;
        e.stopPropagation();
        e.preventDefault();
        setMenu(null);
        e.currentTarget.focus({preventScroll:true});
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={id:e.pointerId,entry,node:e.currentTarget,x:e.clientX,y:e.clientY,active:false,
          touch:e.pointerType==='touch',started:e.timeStamp,scrolling:false,scrollTop:box.current.querySelector('.viewport').scrollTop};
      }
      function pointerFolder(e,scroll=false){
        const panel=box.current;
        const viewport=panel.querySelector('.viewport');
        const bounds=viewport.getBoundingClientRect();
        const inList=e.clientY>=bounds.top&&e.clientY<bounds.bottom&&e.clientX>=bounds.left&&e.clientX<bounds.right;
        if(scroll&&inList){
          if(e.clientY<bounds.top+24)viewport.scrollTop-=12;
          else if(e.clientY>bounds.bottom-24)viewport.scrollTop+=12;
        }
        const row=panel.ownerDocument.elementFromPoint(e.clientX,e.clientY)?.closest('[data-wfm-path]');
        if(!row||!panel.contains(row))return null;
        return moveTarget(drag.current.entry.path,{type:row.dataset.wfmType,path:row.dataset.wfmPath});
      }
      function movePointer(e){
        const d=drag.current;
        if(!d||d.id!==e.pointerId)return;
        e.stopPropagation();
        if(!d.active){
          if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6&&!d.scrolling)return;
          if(d.touch&&(d.scrolling||e.timeStamp-d.started<300)){
            d.scrolling=true;
            box.current.querySelector('.viewport').scrollTop=d.scrollTop+d.y-e.clientY;
            return;
          }
          d.active=true;select(d.entry.path);setMenu(null);
        }
        e.preventDefault();
        const target=pointerFolder(e,true), bounds=box.current.getBoundingClientRect();
        setDrop(target);setGhost({name:d.entry.name,left:Math.max(0,Math.min(e.clientX-bounds.left+12,bounds.width-100)),top:Math.max(0,Math.min(e.clientY-bounds.top+16,bounds.height-34))});
      }
      function finishPointer(e,commit){
        const d=drag.current;
        if(!d||d.id!==e.pointerId)return;
        const target=d.active&&commit&&!busy&&!form&&!readOnly&&!needsReconnect?pointerFolder(e):null;
        e.stopPropagation?.();
        drag.current=null;skipClick.current=d.active||!!d.scrolling;setGhost(null);setDrop(null);
        if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);
        if(target!==null)transfer('move',d.entry.path,target);
      }
      function row(entry){
        const folder=entry.type==='directory';
        return h('div',{key:entry.path,tabIndex:form||busy?-1:0,className:`row ${selected===entry.path?'selected':''} ${drop===entry.path?'drop':''}`,title:entry.path,'data-wfm-path':entry.path,'data-wfm-type':entry.type,
          onClick:e=>{if(!busy&&!form&&!skipClick.current&&!e.target.closest('button'))select(entry.path);},onDoubleClick:e=>{if(!busy&&!form&&!skipClick.current&&!e.target.closest('button'))open(entry);},onContextMenu:e=>showMenu(e,entry),
          onKeyDown:e=>{if(e.target!==e.currentTarget||busy||form)return;if(readOnly&&e.key!=='Enter')return;if(e.key==='Enter')open(entry);else if(e.key==='F2')ask('rename',entry);else if(e.key==='Delete')ask('delete',entry);else return;e.preventDefault();},
          draggable:false,'data-movable':!readOnly&&!busy&&!form&&!needsReconnect,
          onDragStart:e=>{e.preventDefault();e.stopPropagation();},
          onPointerDown:e=>beginPointer(e,entry),onPointerMove:movePointer,onPointerUp:e=>finishPointer(e,true),
          onPointerCancel:e=>finishPointer(e,false),onLostPointerCapture:e=>finishPointer(e,false)},
          h('div',{className:`name ${folder?'folder':''}`},icon(fileIcon(entry)),h('div',{className:'grow'},h('span',{className:'ell'},entry.name),term&&h('small',{className:'ell'},parent(entry.path)||'/'))),
          !grid&&h('span',{className:'meta'},entry.type==='file'?fileSize(entry.size):'—'),!grid&&h('span',{className:'meta date'},new Date(entry.mtimeMs).toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})),
          button('more',e=>showMenu(e,entry),{graphic:'more',only:true,className:'square more',disabled:!!form,'aria-label':`${t('more')} · ${entry.name}`,'aria-expanded':menu?.entry?.path===entry.path}));
      }
      const item=menu?.entry;
      const selectedEntry=entries.find(entry=>entry.path===selected);
      function directoryLink(path,label,up=false){
        const title=up?t('parentFolder'):(path||t('root'));
        return h('button',{type:'button',title,'aria-label':title,disabled:busy||!!form||needsReconnect,
          'data-wfm-path':path,'data-wfm-type':'directory',className:`${up?'parent-link':''} ${drop===path?'directory-drop':''}`,
          onClick:()=>run(()=>load(path,''))},up&&icon('folder'),label);
      }
      function directoryActions(){
        return h(React.Fragment,null,
          button('create',()=>ask('create')),
          button('mkdir',()=>ask('mkdir')),
          button('upload',()=>{setMenu(null);picker.current.click();}),
          menu.scope==='toolbar'&&button('copy',()=>stage('copy',selectedEntry),{disabled:!selectedEntry}),
          button('paste',()=>transfer(clip.op,clip.path,dir),{disabled:!clip}));
      }
      return h('section',{ref:box,className:'wfm','data-dragging':Boolean(ghost),'aria-label':t('manager'),
        onPointerDownCapture:resetClickGuard,onClickCapture:suppressDragClick,
        onKeyDown:e=>{if(e.key==='Escape'){if(drag.current){const d=drag.current;finishPointer({pointerId:d.id,currentTarget:d.node},false);}else if(menu){menu.trigger.focus();setMenu(null);}else if(form)setForm(null);else return;e.stopPropagation();}if(doc?.kind==='text'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();save();}},onPointerDown:e=>{if(menu&&!menuEl.current?.contains(e.target))setMenu(null);}},
        ghost&&h('div',{className:'drag-ghost','aria-hidden':true,style:{left:ghost.left,top:ghost.top}},drop!==null?`${t('moveHere')} · ${base(drop)||t('root')}`:ghost.name),
        h('style',null,css),h('header',{className:'top'},icon('folder',22),h('h2',null,t('manager')),readOnly&&h('small',null,t('readOnly')),needsReconnect&&button('reconnect',reconnect)),
        !doc&&h(React.Fragment,null,
          h('input',{ref:picker,type:'file',hidden:true,multiple:true,onChange:uploadFiles,disabled:readOnly||busy||!ready||needsReconnect}),
          h('div',{className:'bar'},h('form',{className:'search',onSubmit:e=>{e.preventDefault();if(!busy&&!form)run(()=>load(dir,query.trim()));}},h('button',{type:'submit',className:'square',title:t('search'),'aria-label':t('search'),disabled:busy||!!form},icon('search',16)),h('input',{type:'search',placeholder:t('search'),'aria-label':t('search'),value:query,disabled:busy||!!form,onChange:e=>setQuery(e.target.value)}),
            (query||term)&&button('clear',()=>run(()=>load(dir,'')),{graphic:'close',only:true,disabled:!!form})),
            button('actions',e=>showMenu(e,null,'toolbar'),{disabled:!ready||!!form||needsReconnect||readOnly,'aria-expanded':menu?.scope==='toolbar'}),button('refresh',()=>run(()=>load()),{graphic:'refresh',only:true,disabled:!!form}),
            h('button',{type:'button',role:'switch','aria-checked':showHidden,className:'hidden-toggle',disabled:busy||!!form||!ready,onClick:toggleHidden},h('span',{className:'switch-track','aria-hidden':true}),t('showHidden')),
            button('list',()=>setGrid(false),{graphic:'list',only:true,active:!grid,'aria-pressed':!grid}),button('grid',()=>setGrid(true),{graphic:'grid',only:true,active:grid,'aria-pressed':grid})),
          form&&h('form',{className:'form',onSubmit:submit},h('strong',null,t(form.kind)),form.entry&&h('div',{className:'ell',title:form.entry.path},form.entry.path),form.kind==='delete'?h('p',null,t('removeWarn')):h('input',{ref:input,'aria-label':t('name'),value:name,required:true,disabled:busy,onChange:e=>setName(e.target.value)}),
            h('div',{className:'actions'},button('cancel',()=>{setForm(null);setError('');},{ref:form.kind==='delete'?input:undefined}),h('button',{type:'submit',disabled:busy,className:form.kind==='delete'?'danger':'active'},t(form.kind)))),
          h('div',{className:`viewport ${grid?'grid':''}`,'aria-busy':busy,tabIndex:-1,onContextMenu:e=>showMenu(e,null,'background')},!grid&&entries.length>0&&h('div',{className:'columns'},h('span',null,t('name')),h('span',null,t('size')),h('span',{className:'date'},t('modified'))),dir&&directoryLink(parent(dir),'..',true),...entries.map(row),!entries.length&&h('div',{className:'empty'},t(busy?'busy':!ready?'failed':term?'none':'empty'))),
          h('div',{className:'pathbar'},h('span',{className:'count'},`${entries.length} ${t('items')}`),
            h('nav',{'aria-label':t('root')},directoryLink('',t('root')),...dir.split('/').filter(Boolean).map((part,i,parts)=>h(React.Fragment,{key:i},'/',directoryLink(parts.slice(0,i+1).join('/'),part)))),
            button('copyCurrent',()=>copyPath(null),{graphic:copied?'check':'copyPath',only:true,disabled:!ready||!location||needsReconnect||!!form})),
          menu&&h('div',{className:'menu',ref:menuEl,tabIndex:-1,style:{left:menu.left,top:menu.top},onMouseDown:e=>{if(e.button===0)e.preventDefault();},onBlur:e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setMenu(null);}},item?h(React.Fragment,null,
            button('open',()=>{setMenu(null);open(item);}),
            item.type==='file'&&button('download',()=>run(()=>download(item))),
            button('cut',()=>stage('move',item)),button('copy',()=>stage('copy',item)),
            item.type==='directory'&&button('pasteInto',()=>transfer(clip.op,clip.path,item.path),{disabled:!clip}),
            button('duplicate',()=>run(()=>mutate({op:'duplicate',path:item.path}))),
            button('copyPath',()=>copyPath(item),{disabled:!location}),
            button('rename',()=>ask('rename',item)),button('delete',()=>ask('delete',item),{className:'danger'})):directoryActions())),
        doc&&h(React.Fragment,null,h('div',{className:'bar'},button('back',back,{graphic:'back',only:true}),h('strong',{className:'grow ell',title:doc.path},doc.path),dirty&&h('small',null,t('dirty')),doc.kind==='text'?h(React.Fragment,null,
            h('button',{type:'button',role:'switch','aria-checked':wordWrap,className:'hidden-toggle',onClick:()=>setWordWrap(current=>!current)},h('span',{className:'switch-track','aria-hidden':true}),t('wordWrap')),
            button('save',save,{disabled:!dirty,className:'active'})):button(fit?'zoom':'fit',()=>setFit(!fit))),
          doc.kind==='text'?h(HighlightEditor,{key:doc.path,value:text,path:doc.path,wordWrap,readOnly:busy||readOnly,onChange:next=>{setText(next);setNote('');}}):h('div',{className:'preview'},h('img',{alt:doc.path,src:doc.dataUrl,className:fit?'fit':''}))),
        error&&h('div',{className:'error',role:'alert'},error),(busy||note||(!doc&&(clip||limited)))&&h('footer',{'aria-live':'polite'},busy?(progress||t('busy')):note,!doc&&limited&&h('span',null,t('limited')),!doc&&clip&&h('span',{className:'clip ell',title:clip.path},`${t(clip.op==='move'?'cut':'copy')} · ${clip.path}`)));
    }
    return {inject:['slots','locale','sessions'],apply(ctx){
      const ns='workspaceFileManager';
      const dict=Object.fromEntries(['zh','en'].map((lang,i)=>[lang,Object.fromEntries(Object.entries({...labels,...panelLabels}).map(([key,pair])=>[key,pair[i]]))]));
      ctx.effect(()=>ctx.locale.register(ns,dict));const t=ctx.locale.bind(ns);
      const memories=new WeakMap();
      function memoryFor(sessionId){
        const binding=ctx.sessions.binding(sessionId);
        if(!binding)throw new Error('Session is unavailable');
        if(!memories.has(binding))memories.set(binding,{});
        return {fileSessionMemory:memories.get(binding)};
      }
      function Entry({sessionId,fileSessionMemory}){
        return h(Panel,{key:sessionId,sessionId,t,memory:fileSessionMemory});
      }
      ctx.slots.inject(slot,()=>ctx.slots.register({name:slot,id:'workspace-file-manager',order:5,locale:ns,label:()=>t('tab'),inject:memoryFor},Entry));

      ctx.inject(['sidebarRightTabs'], side => {
        const id = '@sqmxhd/dsh-workspace-file-manager';
        const seat = 'sidebar.right.pane.tab';
        const title = () => t('manager');
        side.effect(() => side.sidebarRightTabs.register({
          id, kind: 'workspace-file-manager', title, keepMounted: true,
          guide: [{id: 'workspace-manager', order: 15, title, icon: () => icon('folder', 22)}]
        }));
        function SidebarFiles({sessionId, useTabInfo}) {
          const {tab} = useTabInfo();
          // Each dock occurrence owns its own navigation and unsaved draft.
          const memory = React.useMemo(() => ({}), [sessionId, tab.signal]);
          return h('div', {className: 'wfm-sidebar'},
            h(Panel, {key: JSON.stringify([sessionId,tab.id]), sessionId, t, memory}));
        }
        side.slots.inject(seat, () => side.slots.register({name: seat, key: id, locale: ns}, SidebarFiles));
      });
    }};
  }
});
