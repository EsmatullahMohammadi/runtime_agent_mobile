"use strict";(()=>{function ue(){typeof window<"u"&&(window.onerror=(m,E,w,x,A)=>{A&&A.stack&&(console.log("error====================>",A.stack),ut(String(A.stack)))})}function ut(m){console.log("error====================>",m),window.parent&&window.parent.postMessage({type:"RUN_TIME_ERROR",payload:{error:m}},"*")}window.setupErrorLogging=ue;function He(){if(typeof window>"u")return;let m=L=>{window.parent?.document?.dispatchEvent(new CustomEvent("NEXT_NAV_LOADING",{detail:{loading:L}}))},E=L=>{let T=L.replace(/[0-9a-fA-F\-]{36}/g,":id");return T=T.replace(/\b\d+\b/g,":id"),T=T.replace(/\/+$/,""),T||"/"},w=L=>L.replace(/^\/customer\/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/,""),x=E(w(window.location.pathname))+window.location.search,A=()=>{let L=E(w(window.location.pathname))+window.location.search;L!==x&&(x=L,m(!1))};document.addEventListener("click",L=>{let T=L.target?.closest("a");if(!T||!T.href||T.href.startsWith("#")||T.target==="_blank")return;let X=new URL(T.href,window.location.origin),P=X.pathname;P=w(P);let ee=E(P)+X.search,b=E(w(window.location.pathname))+window.location.search;ee!==b&&m(!0)});let _=history.pushState;history.pushState=function(...L){_.apply(this,L),setTimeout(A,0)};let j=history.replaceState;history.replaceState=function(...L){j.apply(this,L),setTimeout(A,0)},window.addEventListener("popstate",()=>{setTimeout(A,0)})}function pt(m={}){let E=null,w=null,x=null,A=null,_=null,j=[],L=5,T=null,X=!1,P=null,ee=!1,b=null,Lt=null,ge=null,Ee=null,be=null,ve=[],kt=[],ye=!1,we=!1,xe=m.theme||"dark",M=[],G=[],I=-1,U=!1,Ue=50,q=null,H=null,le=[],Le={handleControlClick:()=>{}},V=null,B=null,te=[],K=null,Fe=e=>Array.from(e.childNodes).filter(t=>t.nodeType===Node.TEXT_NODE).map(t=>t.textContent||"").join("").trim(),$e=(e,t,o)=>{let n={},r=e.getAttribute("style");r&&r.split(";").forEach(u=>{let[c,d]=u.split(":").map(s=>s.trim());c&&d&&(n[c]=d)});let l=window.getComputedStyle(e).backgroundImage;l&&l!=="none"&&(n["background-image"]=l);let a={};return Object.keys(n).length>0&&(a.style=n),Array.from(e.attributes).forEach(u=>{u.name!=="style"&&(a[u.name]=u.value)}),{id:e.getAttribute("data-id")||"",afterId:o,index:0,parentId:e.parentElement?.getAttribute("data-id")??void 0,path:e.getAttribute("data-path")||"",type:e.tagName.toLowerCase(),isNew:!0,textContent:Fe(e),children:[],attributes:a,dataset:{...e.dataset}}},je=e=>new Promise((t,o)=>{let n=new FileReader;n.onload=()=>{if(typeof n.result!="string")return o(new Error("FileReader result is not a string"));let r=n.result.split(",")[1],l=e.type||"application/octet-stream",a=e.name||"unknown",u=`data:${l};name=${encodeURIComponent(a)};base64,${r}`;t(u)},n.onerror=()=>o(n.error),n.readAsDataURL(e)}),ne=()=>{typeof window>"u"||(window.parent?.document?.dispatchEvent(new CustomEvent("NEXTJS_TREE_UPDATE",{detail:{tree:M}})),m.onTreeUpdate?.(M))},ke=e=>e.map(({isNew:t,...o})=>(o.children&&(o.children=ke(o.children)),o)),Te=()=>{if(U)return;let e=ke(JSON.parse(JSON.stringify(M))),t=G.slice(0,I+1);t.push(e),t.length>Ue&&t.shift(),G=t,I=t.length-1},_e=e=>{let t=n=>{let r=document.querySelector(`[data-id=${n.id}]`);if(!r)return;let l=null;n.parentId&&(l=document.querySelector(`[data-id=${n.parentId}]`)),l||(l=document.querySelector("#editor-root")),l||(l=document.body),n.index=Array.from(l.children).indexOf(r),n.children&&n.children.forEach(t)};e.forEach(t);let o=n=>{let r=document.querySelectorAll(`[data-id="${n.id}"]`);if(!r.length)return;let l=r.length>1;r.forEach(a=>{n.dataset?.deletedElement==="true"?(a.dataset.deletedElement="true",a.style.display="none"):(delete a.dataset.deletedElement,a.style.removeProperty("display")),Object.keys(a.dataset).forEach(d=>{d!=="deletedElement"&&delete a.dataset[d]}),n.dataset&&Object.entries(n.dataset).forEach(([d,s])=>{d!=="deletedElement"&&(a.dataset[d]=s)}),a.removeAttribute("style"),a.style.cssText="";let c=n.attributes?.style;if(c&&typeof c=="object"&&Object.entries(c).forEach(([d,s])=>{if(d&&s!=null){let i=d.replace(/-([a-z])/g,(p,f)=>f.toUpperCase());a.style[i]=s}}),n.attributes&&Object.entries(n.attributes).forEach(([d,s])=>{d!=="style"&&(s==null||s===""?a.removeAttribute(d):a.setAttribute(d,String(s)))}),!l&&n.textContent!==void 0){let d=a.firstChild;for(;d;){let s=d.nextSibling;d.nodeType===Node.TEXT_NODE&&a.removeChild(d),d=s}n.textContent!==""&&a.appendChild(document.createTextNode(n.textContent))}}),n.children&&n.children.forEach(o)};return e.forEach(o),JSON.parse(JSON.stringify(e))},Me=()=>{if(I<=0)return!1;I--;let e=G[I];return e?(U=!0,M=_e(e),setTimeout(()=>U=!1,0),ne(),!0):!1},Ae=()=>{if(I>=G.length-1)return!1;I++;let e=G[I];return e?(U=!0,M=_e(e),setTimeout(()=>U=!1,0),ne(),!0):!1},We=e=>{let t=o=>{for(let n=0;n<o.length;n++){let r=o[n];if(r.id===e)return o.splice(n,1)[0];if(r.children){let l=t(r.children);if(l)return l}}return null};return t(M)},Ye=(e,t,o)=>{if(t===null){M.push(e);return}let n=l=>{for(let a of l){if(a.id===t)return a;if(a.children){let u=n(a.children);if(u)return u}}return null},r=n(M);if(!r){M.push(e);return}if(r.children||(r.children=[]),o===null)r.children.unshift(e);else{let l=r.children.findIndex(a=>a.id===o);l===-1?r.children.push(e):r.children.splice(l+1,0,e)}},Tt=(e,t,o=null)=>{if(U)return;let n=We(e);n&&(n.parentId=t||void 0,n.afterId=o,Ye(n,t,o),ne(),Te())},Ce=(e,t)=>{if(!e.hasAttribute("data-id"))return null;let o=null,n=e.previousElementSibling;for(;n;){if(n instanceof HTMLElement&&n.hasAttribute("data-id")&&n.getAttribute("data-id")!==""){o=n.getAttribute("data-id");break}n=n.previousElementSibling}let r=$e(e,t,o);return Array.from(e.children).forEach(l=>{if(l instanceof HTMLElement&&l.id!=="main-resize-wrapper"){let a=Ce(l,r.id);a&&r.children.push(a)}}),r},O=e=>{if(U||!e.parentElement||!e.hasAttribute("data-id"))return;(l=>{let a=u=>{for(let c=0;c<u.length;c++){if(u[c].id===l)return u.splice(c,1),!0;if(u[c].children&&a(u[c].children))return!0}return!1};a(M)})(e.getAttribute("data-id"));let o=e.parentElement.getAttribute("data-id")||null,n=Ce(e,o);n&&M.push(n);let r=new Set;return M=M.filter(l=>!l||!l.id||r.has(l.id)?!1:(r.add(l.id),!0)),ne(),Te(),M},Se=()=>{let e=[],t=[],o=document.createElement("div");o.id="element-panel",o.className="control-panel",xe==="dark"&&document.documentElement.classList.add("dark"),o.style.display="none",["pointerdown","mousedown","click"].forEach(g=>o.addEventListener(g,N=>N.stopPropagation()));let n=document.createElement("div");n.className="control-panel__delete-wrapper",n.id="delete-wrapper";let r=document.createElement("div");r.textContent="Delete element",r.className="control-panel__delete-tooltip";let l=document.createElement("button");l.innerHTML=`
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18"
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10 11v6"/><path d="M14 11v6"/>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>
      <path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
      </svg>
    `,l.className="delete-btn",l.addEventListener("mouseenter",()=>r.style.opacity="1"),l.addEventListener("mouseleave",()=>r.style.opacity="0"),l.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),Le.handleControlClick(g,"delete")}),n.appendChild(l),n.appendChild(r);let a=document.createElement("div");a.className="control-panel__separator",a.id="delete-separator";let u=document.createElement("div");u.className="control-panel__textarea-wrapper";let c=document.createElement("textarea");K=c,c.placeholder="Type your AI prompt...",c.rows=1,c.className="control-panel__textarea hide-scrollbar";let d=()=>{c.style.height="auto",c.style.height=`${c.scrollHeight}px`};c.addEventListener("input",d);let s=document.createElement("div");s.className="control-panel__files-preview control-panel__files-preview--hidden";let i=()=>{s.innerHTML="",s.className=`control-panel__files-preview ${t.length?"control-panel__files-preview--visible":"control-panel__files-preview--hidden"}`,t.forEach((g,N)=>{let R=document.createElement("div");R.className="control-panel__file-row";let ie=document.createElement("span");ie.innerHTML=`
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
          stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586"/>
          </svg>
        `;let Q=document.createElement("span");Q.textContent=g.name,Q.className="control-panel__file-name";let k=document.createElement("button");k.textContent="\u2715",k.className="control-panel__file-remove",k.addEventListener("click",()=>{t.splice(N,1),i()}),R.appendChild(ie),R.appendChild(Q),R.appendChild(k),s.appendChild(R)})};u.appendChild(c),u.appendChild(s);let p=document.createElement("div");p.className="control-panel__actions";let f=document.createElement("button");f.innerHTML=`
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-paperclip-icon lucide-paperclip"><path d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"/></svg>
    `,f.className="control-panel__upload-btn";let h=document.createElement("input");h.type="file",h.multiple=!0,h.hidden=!0,f.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),h.click()}),h.addEventListener("change",async()=>{if(h.files){for(let g of h.files){let N=await je(g);e.push({data_url:N,file:g})}t.push(...Array.from(h.files)),i(),h.value=""}});let v=document.createElement("button");v.innerHTML=`
      <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14"
      viewBox="0 0 24 24" fill="none" stroke="white"
      stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="m22 2-7 20-4-9-9-4Z"/>
      <path d="M22 2 11 13"/>
      </svg>
    `,v.className="control-panel__send-btn",v.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),!(!b||!c.value.trim())&&(window.parent.document.dispatchEvent(new CustomEvent("AI_PROMPT_SUBMITTED",{detail:{prompt:c.value,files:e,id:b.id,path:b.getAttribute("data-path"),element:b}})),m.onAIPromptSubmitted?.({prompt:c.value,files:e,id:b.id,path:b.getAttribute("data-path"),element:b}),c.value="",c.style.height="auto",e=[],t=[],i())}),p.appendChild(f),p.appendChild(v),p.appendChild(h);let y=document.createElement("div");return y.className="control-panel__left-row",y.appendChild(n),y.appendChild(a),y.appendChild(u),o.appendChild(y),o.appendChild(p),document.body.appendChild(o),T=o,o},C=10,J=e=>{if(!e)return;let t=q;if(!t){if(t=Se(),!t)return;t.style.position="absolute",t.style.zIndex="1001",t.style.pointerEvents="auto",document.body.appendChild(t),q=t}t.style.display="flex";let o=e.getBoundingClientRect(),n=t.getBoundingClientRect(),r=window.innerWidth,l=window.innerHeight,a={top:o.top,bottom:l-o.bottom,left:o.left,right:r-o.right},u=0,c=0;a.top>=n.height+C?(u=o.top+window.scrollY-n.height-C,c=o.left+o.width/2-n.width/2):a.bottom>=n.height+C?(u=o.bottom+window.scrollY+C,c=o.left+o.width/2-n.width/2):a.right>=n.width+C?(u=o.top+o.height/2-n.height/2+window.scrollY,c=o.right+window.scrollX+C):a.left>=n.width+C?(u=o.top+o.height/2-n.height/2+window.scrollY,c=o.left+window.scrollX-n.width-C):(u=o.bottom+window.scrollY+C,c=o.left+window.scrollX),c=Math.max(C,Math.min(c,r-n.width-C)),u=Math.max(C,Math.min(u,document.documentElement.scrollHeight-n.height-C)),t.style.top=`${u}px`,t.style.left=`${c}px`,K&&setTimeout(()=>{K?.focus()},50)},Z=()=>{q&&(q.remove(),q=null),b=null},Xe=e=>{oe();let t=e instanceof SVGElement,o=e.parentElement;for(;o&&getComputedStyle(o).position==="static";)o=o.parentElement;o||(o=document.body);let n=document.createElement("div");n.className="resize-handles-overlay",n.style.position="absolute",n.style.pointerEvents="none",n.style.zIndex="1000",n.style.border="1px solid green",n.style.boxSizing="border-box",o.appendChild(n),P=n,b=e;let r=(s,i)=>{if(s instanceof SVGElement)try{let y=s.getBoundingClientRect(),g=i.getBoundingClientRect();return{top:y.top-g.top,left:y.left-g.left}}catch(y){return console.warn("Error getting SVG position:",y),{top:0,left:0}}if(getComputedStyle(s).position==="fixed"){let y=s.getBoundingClientRect(),g=i.getBoundingClientRect();return{top:y.top-g.top,left:y.left-g.left}}let f=0,h=0,v=s;for(;v&&v!==i&&(f+=v.offsetTop,h+=v.offsetLeft,v=v.offsetParent,!!v););return i!==document.body&&(f-=i.scrollTop,h-=i.scrollLeft),{top:f,left:h}},l=s=>{if(s instanceof SVGGraphicsElement)try{let v=s.getBBox();return{width:v.width,height:v.height}}catch(v){console.warn("Error getting SVG dimensions:",v)}let i=getComputedStyle(s),p=s.getBoundingClientRect(),f=parseFloat(i.width),h=parseFloat(i.height);return(isNaN(f)||i.position==="fixed"||i.transform!=="none")&&(f=p.width),(isNaN(h)||i.position==="fixed"||i.transform!=="none")&&(h=p.height),{width:f,height:h}},a=()=>{if(!e.isConnected||!n.parentElement){oe();return}let s=e.getBoundingClientRect(),i=o.getBoundingClientRect(),p=l(e),f=r(e,o);n.style.left=`${f.left}px`,n.style.top=`${f.top}px`,n.style.width=`${p.width}px`,n.style.height=`${p.height}px`},u,c=new ResizeObserver(()=>{cancelAnimationFrame(u),u=requestAnimationFrame(a)});if(c.observe(e),t&&e.parentElement?.tagName==="svg"&&c.observe(e.parentElement),H=c,a(),o!==document.body&&c.observe(o),["n","e","s","w","ne","nw","se","sw"].forEach(s=>{let i=document.createElement("div");switch(i.className=`resize-handle resize-handle-${s}`,i.style.pointerEvents="auto",i.style.position="absolute",i.style.width="10px",i.style.height="10px",i.style.backgroundColor="green",i.style.border="1px solid white",i.style.borderRadius="50%",i.style.zIndex="1001",s){case"n":i.style.top="-5px",i.style.left="50%",i.style.transform="translateX(-50%)",i.style.cursor="n-resize";break;case"s":i.style.bottom="-5px",i.style.left="50%",i.style.transform="translateX(-50%)",i.style.cursor="s-resize";break;case"e":i.style.right="-5px",i.style.top="50%",i.style.transform="translateY(-50%)",i.style.cursor="e-resize";break;case"w":i.style.left="-5px",i.style.top="50%",i.style.transform="translateY(-50%)",i.style.cursor="w-resize";break;case"ne":i.style.top="-5px",i.style.right="-5px",i.style.cursor="ne-resize";break;case"nw":i.style.top="-5px",i.style.left="-5px",i.style.cursor="nw-resize";break;case"se":i.style.bottom="-5px",i.style.right="-5px",i.style.cursor="se-resize";break;case"sw":i.style.bottom="-5px",i.style.left="-5px",i.style.cursor="sw-resize";break}let p=f=>{f.stopPropagation(),f.preventDefault(),Ge(f,s)};i.addEventListener("mousedown",p),i.addEventListener("touchstart",p,{passive:!1}),n.appendChild(i)}),t){let s=new MutationObserver(i=>{i.forEach(p=>{p.type==="attributes"&&(p.attributeName==="width"||p.attributeName==="height"||p.attributeName==="viewBox"||p.attributeName==="transform")&&a()})});s.observe(e,{attributes:!0,attributeFilter:["width","height","viewBox","transform"]}),e.__resizeMutationObserver=s}return()=>{H&&H.disconnect(),t&&e.__resizeMutationObserver&&(e.__resizeMutationObserver.disconnect(),delete e.__resizeMutationObserver),n.parentNode&&n.parentNode.removeChild(n)}},W=e=>{e&&Xe(e)},oe=()=>{P&&(P.remove(),P=null),H&&(H.disconnect(),H=null),b=null},Ge=(e,t)=>{let o="touches"in e?e.touches[0].clientX:e.clientX,n="touches"in e?e.touches[0].clientY:e.clientY;e.preventDefault(),e.stopPropagation(),tt(),ee=!0;let r=b;if(!r)return;let l=r.parentElement;if(!l)return;let a=getComputedStyle(r),u=getComputedStyle(l),c=["inline","inline-block","inline-flex","inline-grid"].includes(a.display),d={width:r.style.width,height:r.style.height,padding:r.style.padding,paddingLeft:r.style.paddingLeft,paddingRight:r.style.paddingRight,paddingTop:r.style.paddingTop,paddingBottom:r.style.paddingBottom,boxSizing:r.style.boxSizing,outline:r.style.outline,outlineOffset:r.style.outlineOffset},s=parseFloat(a.width)||r.offsetWidth,i=parseFloat(a.height)||r.offsetHeight,p=parseFloat(a.paddingLeft)||0,f=parseFloat(a.paddingRight)||0,h=parseFloat(a.paddingTop)||0,v=parseFloat(a.paddingBottom)||0;r.style.boxSizing="border-box",r.style.outline="1px dashed #1f883d",r.style.outlineOffset="2px";let y=null,g=R=>{let ie="touches"in R?R.touches[0].clientX:R.clientX,Q="touches"in R?R.touches[0].clientY:R.clientY;Z();let k=ie-o,z=Q-n;y!==null&&cancelAnimationFrame(y),y=requestAnimationFrame(()=>{if(c){let S=p,D=f,F=h,se=v;switch(t){case"e":D=Math.max(f+k,4);break;case"w":S=Math.max(p-k,4);break;case"s":se=Math.max(v+z,4);break;case"n":F=Math.max(h-z,4);break;case"se":D=Math.max(f+k,4),se=Math.max(v+z,4);break;case"sw":S=Math.max(p-k,4),se=Math.max(v+z,4);break;case"ne":D=Math.max(f+k,4),F=Math.max(h-z,4);break;case"nw":S=Math.max(p-k,4),F=Math.max(h-z,4);break}r.style.paddingLeft=`${S}px`,r.style.paddingRight=`${D}px`,r.style.paddingTop=`${F}px`,r.style.paddingBottom=`${se}px`}else{let S=s,D=i;switch(t){case"e":S=Math.max(s+k,20);break;case"w":S=Math.max(s-k,20);break;case"s":D=Math.max(i+z,20);break;case"n":D=Math.max(i-z,20);break;case"ne":S=Math.max(s+k,20),D=Math.max(i-z,20);break;case"nw":S=Math.max(s-k,20),D=Math.max(i-z,20);break;case"se":S=Math.max(s+k,20),D=Math.max(i+z,20);break;case"sw":S=Math.max(s-k,20),D=Math.max(i+z,20);break}r.getAttribute("data-dynamic")==="true"?document.querySelectorAll(`[data-id=${r.getAttribute("data-id")}]`).forEach(F=>{F.style.width=`${S}px`,F.style.height=`${D}px`}):(r.style.width=`${S}px`,r.style.height=`${D}px`)}y=null})},N=()=>{nt(),document.removeEventListener("mousemove",g),document.removeEventListener("mouseup",N),document.removeEventListener("touchmove",g),document.removeEventListener("touchend",N),ee=!1,r.style.outline=d.outline||"",r.style.outlineOffset=d.outlineOffset||"",r.style.boxSizing=d.boxSizing||"",O(r),J(r),W(r)};document.addEventListener("mousemove",g),document.addEventListener("mouseup",N),document.addEventListener("touchmove",g,{passive:!1}),document.addEventListener("touchend",N)},De=e=>{e.hasAttribute("data-dynamic")?document.querySelectorAll(`[data-id=${e.getAttribute("data-id")}]`).forEach(t=>{t.classList.remove("selected-element"),t.removeAttribute("data-selected")}):(e.classList.remove("selected-element"),e.removeAttribute("data-selected")),Z()},qe=(e,t)=>{if(e.stopPropagation(),e.preventDefault(),!!b&&t==="delete"){let o=b;o.style.display="none",o.dataset.deletedElement="true",O(o),Z()}},Ve=e=>{if(!e)return;if(e.dataset.__isEditing==="true"){let d=e.querySelector('[data-editable="true"]');if(d){d.focus({preventScroll:!0});let s=document.createRange();s.selectNodeContents(d);let i=window.getSelection();i?.removeAllRanges(),i?.addRange(s)}return}e.dataset.__isEditing="true";let t=Array.from(e.childNodes).find(d=>d.nodeType===Node.TEXT_NODE&&d.textContent?.trim()!==""),o=t?.textContent||"",n=document.createElement("span");n.textContent=o,n.dataset.editable="true",n.contentEditable="true",n.style.cursor="text",n.setAttribute("role","textbox"),n.setAttribute("aria-multiline","true"),t?e.replaceChild(n,t):e.appendChild(n);let r=!1,l=()=>{if(r)return;r=!0;let d=n.textContent||"",s=document.createTextNode(d);e.replaceChild(s,n),d!==o&&O(e),b===e&&e.classList.add("selected-element"),c()},a=d=>{d.relatedTarget&&e.contains(d.relatedTarget)||l()},u=d=>{d.key==="Enter"&&!d.shiftKey&&(d.preventDefault(),n.blur()),d.key==="Escape"&&(d.preventDefault(),n.textContent=o,l())},c=()=>{n.removeEventListener("blur",a),n.removeEventListener("keydown",u),delete e.dataset.__isEditing,delete e.__cleanupEditable};n.addEventListener("blur",a),n.addEventListener("keydown",u),e.__cleanupEditable=c,setTimeout(()=>{if(!r)try{n.focus({preventScroll:!0});let d=document.createRange();d.selectNodeContents(n);let s=window.getSelection();s?.removeAllRanges(),s?.addRange(d)}catch(d){console.warn("Failed to focus or select text",d)}},10)},Re=e=>{let t=e.target;t&&(t.classList.contains("resize-handle")||t.classList.contains("panel-text-area")||t.classList.contains("control-panel")||t.classList.contains("panel-row")||t?.parentElement?.classList.contains("panel-row")||t?.parentElement?.classList.contains("send-button")||t?.parentElement?.classList.contains("panel-textarea-wrapper")||t.classList.contains("send-button")||(oe(),b=t,!(b.getAttribute("data-dynamic")==="true"||b.getAttribute("data-lock")==="true")&&(t.classList.add("selected-element"),Ve(t))))},Ke=e=>{let t=e.target;t&&(t.classList.contains("resize-handle")||t.classList.contains("panel-text-area")||t.classList.contains("panel-row")||t?.parentElement?.classList.contains("panel-row")||t?.parentElement?.classList.contains("send-button")||t.classList.contains("control-panel")||t?.parentElement?.classList.contains("panel-textarea-wrapper")||t.classList.contains("send-button")||(V&&(V.classList.remove("hover-element"),V=null),t.classList.remove("hover-element"),de(),t.setAttribute("data-selected","true"),x=t,b=t,De(t),W(t),J(t),m.onElementSelected?.(t.getAttribute("data-id")||"")))},ze=e=>{if(e.button!==0)return;let t=e.target;if(t.classList.contains("resize-handle")||t.classList.contains("panel-text-area")||t.classList.contains("panel-row")||t.classList.contains("send-button"))return;let o=t;if(t.matches("input, textarea, label, select, button, a, [contenteditable], svg")&&!o)return;e.preventDefault(),e.stopPropagation(),e.stopImmediatePropagation();let r=t.style.pointerEvents,l=t.style.cursor;t.style.pointerEvents="auto",t.style.cursor="default",t.classList.add("edit-mode-disabled");let a=p=>{let f=window.getSelection();f&&f.toString().length>0||(p.preventDefault(),p.stopPropagation(),p.stopImmediatePropagation())},u=p=>{let f=window.getSelection();f&&f.toString().length>0||(p.preventDefault(),p.stopPropagation())};t.addEventListener("click",a,!0),t.addEventListener("click",u,!1),le.push({element:t,clickCaptureListener:a,clickBubbleListener:u,originalStyles:{pointerEvents:r,cursor:l}}),Ke(e);try{if(O(o),!o.parentElement)return;window.parent?.document?.dispatchEvent(new CustomEvent("ELEMENT_SELECTED",{detail:{id:o.getAttribute("data-id")}}))}catch(p){console.warn("Could not dispatch ELEMENT_SELECTED to parent:",p)}let c=e.clientX,d=e.clientY;if(o.getAttribute("data-dynamic")==="true")return;let s=p=>{let f=Math.abs(p.clientX-c),h=Math.abs(p.clientY-d);(f>L||h>L)&&(document.removeEventListener("mousemove",s),document.removeEventListener("mouseup",i))},i=()=>{document.removeEventListener("mousemove",s),document.removeEventListener("mouseup",i)};document.addEventListener("mousemove",s),document.addEventListener("mouseup",i)},Je=()=>{le.forEach(({element:e,clickCaptureListener:t,clickBubbleListener:o,originalStyles:n})=>{e.removeEventListener("click",t,!0),e.removeEventListener("click",o,!1),e.style.pointerEvents=n.pointerEvents,e.style.cursor=n.cursor,e.classList.remove("edit-mode-disabled"),e.style.outline=""}),le=[]},Ze=()=>{let e=document.createElement("style");if(e.textContent=`
      .resize-container { position: relative; }
      .resizable-element { position: absolute; top: 0; left: 0; box-sizing: border-box; }
      .resize-handles-wrapper { position: absolute; border: 1px solid green; pointer-events: none; box-sizing: border-box; }
      .resize-handle { position: absolute; width: 12px; height: 12px; background: #fff; border: 1px solid green; border-radius: 50%; z-index: 10; pointer-events: auto; }
      .resize-handle-n { top: -5px; left: 50%; transform: translateX(-50%); cursor: n-resize; }
      .resize-handle-e { top: 50%; right: -5px; transform: translateY(-50%); cursor: e-resize; }
      .resize-handle-s { bottom: -5px; left: 50%; transform: translateX(-50%); cursor: s-resize; }
      .resize-handle-w { top: 50%; left: -5px; transform: translateY(-50%); cursor: w-resize; }
      .resize-handle-ne { top: -5px; right: -5px; cursor: ne-resize; }
      .resize-handle-nw { top: -5px; left: -5px; cursor: nw-resize; }
      .resize-handle-se { bottom: -5px; right: -5px; cursor: se-resize; }
      .resize-handle-sw { bottom: -5px; left: -5px; cursor: sw-resize; }
      .scrollable-content { background-color: #16a34a !important; color: white !important; padding: 0.5rem 0.75rem !important; border-radius: 1rem !important; border-top-right-radius: 0 !important; max-width: 100% !important; max-height: 16rem !important; overflow: auto !important; word-break: break-word !important; white-space: pre-wrap !important; scrollbar-width: thin !important; scrollbar-color: rgba(255,255,255,0.5) transparent !important; }
      .scrollable-content::-webkit-scrollbar { width: 6px !important; height: 6px !important; }
      .scrollable-content::-webkit-scrollbar-track { background: transparent !important; }
      .scrollable-content::-webkit-scrollbar-thumb { background-color: rgba(255,255,255,0.5) !important; border-radius: 9999px !important; border: 2px solid transparent !important; }
      .scrollable-content .inner-content { background-color: #22c55e !important; padding: 0.5rem !important; border-radius: 0.75rem !important; overflow: auto !important; max-height: 14rem !important; }
      .delete-btn { width: 28px !important; height: 28px !important; margin-top: 8px !important; border-radius: 9999px !important; display: flex !important; align-items: center !important; justify-content: center !important; cursor: pointer !important; transition: background-color 150ms ease, color 150ms ease, transform 100ms ease !important; }
      .delete-btn:hover { background-color: #fee2e2 !important; color: #dc2626 !important; }
      .delete-btn:active { transform: scale(0.95) !important; }
      .upload-btn { cursor: pointer !important; transition: color 150ms ease !important; }
      .upload-btn:hover { color: #16a34a !important; }
      .guide-line { position: absolute; z-index: 9997; pointer-events: none; }
      .guide-line-horizontal { width: 100%; height: 1px; background: rgba(255, 50, 50, 0.7); left: 0; }
      .guide-line-vertical { width: 1px; height: 100%; background: rgba(255, 50, 50, 0.7); top: 0; }
      .center-crosshair { position: absolute; width: 15px; height: 15px; border-radius: 50%; border: 1px solid rgba(255, 50, 50, 0.7); z-index: 9997; pointer-events: none; }
      .center-crosshair::before, .center-crosshair::after { content: ''; position: absolute; background: rgba(255, 50, 50, 0.7); }
      .center-crosshair::before { width: 1px; height: 100vh; left: 50%; top: -50vh; }
      .center-crosshair::after { width: 100vw; height: 1px; top: 50%; left: -50vw; }
      .hover-element { outline: 2px dashed #22883D; outline-offset: 4px; border-radius: 2px; transition: outline 0.18s ease, outline-offset 0.18s ease; }
      .distance-span { position: absolute; z-index: 9998; pointer-events: none; }
      .distance-line { position: absolute; background: rgba(0, 150, 255, 0.7); }
      .distance-label { position: absolute; background: rgba(0, 100, 255, 0.8); color: white; padding: 2px 4px; border-radius: 3px; font-size: 12px; font-family: sans-serif; white-space: nowrap; transform: translate(-50%, -50%); }

      /* ===== Control Panel Base ===== */

       
        /* ===== Layout Fixes ===== */
        .control-panel__left-row {
            display: flex;
            flex: 1;
            align-items: flex-start;
            min-width: 0; /* Prevents flex item overflow */
        }
        .control-panel__textarea-wrapper {
            flex: 1;
            display: flex;
            flex-direction: column;
            padding: 0.5rem;
            gap: 0.25rem;
            min-width: 0; /* Ensures textarea shrinks correctly */
        }
        .control-panel__actions {
            display: flex;
            align-items: flex-end;
            gap: 0.25rem;
            padding: 0.5rem;
            align-self: flex-end;
            flex-shrink: 0; /* Prevents buttons from shrinking */
        }

        /* ===== Theme Support ===== */
        .control-panel {
            /* ... existing styles ... */
            background-color: white;
            color: #1e293b;
        }
        .dark .control-panel {
            background-color: #1f2937;
            color: white;
        }
        /* Ensure inputs/textareas inherit theme colors */
        .dark .control-panel__textarea {
            background-color: #374151;
            color: white;
        }
        .control-panel__textarea {
            background-color: #f9fafb;
            color: #1e293b;
        }
.control-panel {
  position: absolute;
  z-index: 999999;
  pointer-events: auto;
  display: flex;
  background-color: white;
  border-radius: 0.75rem;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  border: 1px solid #16a34a;
  width: 400px;
  max-width: 95%;
  padding: 0.25rem;
}

.dark .control-panel {
  background-color: #1f2937;
  color: white;
}

/* ===== Delete Wrapper ===== */
.control-panel__delete-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  width: 2.5rem;
  flex-shrink: 0;
  background-color: white;
  position: relative;
}

.dark .control-panel__delete-wrapper {
  background-color: #1f2937;
  color: white;
}

/* ===== Delete Tooltip ===== */
.control-panel__delete-tooltip {
  position: absolute;
  right: 100%;
  top: 0.5rem;
  margin-left: 0.5rem;
  padding: 0.25rem;
  font-size: 0.75rem;
  color: white;
  background-color: #16a34a;
  border-radius: 0.25rem;
  opacity: 0;
  pointer-events: none;
  white-space: nowrap;
  transition: opacity 150ms ease;
}

/* ===== Separator ===== */
.control-panel__separator {
  width: 1px;
  background-color: #d1d5db;
  height: 100%;
  margin: 0 0.25rem;
}

.dark .control-panel__separator {
  background-color: #4b5563;
}

/* ===== Textarea Wrapper ===== */
.control-panel__textarea-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0.5rem;
  gap: 0.25rem;
}

/* ===== AI Textarea ===== */
.control-panel__textarea {
  width: 100%;
  resize: none;
  background-color: transparent;
  font-size: 0.875rem;
  color: #1e293b;
  line-height: 1.25rem;
  outline: none;
  max-height: 150px;
  overflow: auto;
}


.control-panel__textarea {
  background: transparent !important;   
}

.dark .control-panel__textarea {
  background: transparent !important;   
}

.dark .control-panel__textarea {
  color: white;
}

.control-panel__textarea.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.control-panel__textarea.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* ===== Files Preview ===== */
.control-panel__files-preview {
  display: none;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 11px;
  color: #4b5563;
}

.dark .control-panel__files-preview {
  color: #d1d5db;
}

/* ===== File Row ===== */
.control-panel__file-row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  background-color: #f3f4f6;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
}

.dark .control-panel__file-row {
  background-color: #374151;
}

/* ===== File Name ===== */
.control-panel__file-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100px;
}

/* ===== File Remove Button ===== */
.control-panel__file-remove {
  color: #ef4444;
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  font-size: inherit;
  line-height: 1;
}

.control-panel__file-remove:hover {
  color: #b91c1c;
}

/* ===== Action Wrapper ===== */
.control-panel__actions {
  display: flex;
  align-items: flex-end;
  gap: 0.25rem;
  padding: 0.5rem;
  align-self: flex-end;
}

/* ===== Upload Button ===== */
.control-panel__upload-btn {
  cursor: pointer;
  background: none;
  border: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ===== Send Button ===== */
.control-panel__send-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  background-color: #16a34a;
  border-radius: 9999px;
  color: white;
  cursor: pointer;
  pointer-events: auto;
  border: none;
  padding: 0;
  transition: background-color 150ms ease, transform 150ms ease;
}

.control-panel__send-btn:hover {
  background-color: #15803d;
}

.control-panel__send-btn:active {
  transform: scale(0.95);
}

/* ===== Utility: Hidden ===== */
.control-panel__files-preview--hidden {
  display: none;
}
.control-panel__files-preview--visible {
  display: flex;
}




    `,document.head.appendChild(e),te.push(()=>document.head.removeChild(e)),!ge){let t=document.createElement("div");t.className="guide-line guide-line-horizontal",t.style.display="none",ge=t,document.body.appendChild(t)}if(!Ee){let t=document.createElement("div");t.className="guide-line guide-line-vertical",t.style.display="none",Ee=t,document.body.appendChild(t)}if(!be){let t=document.createElement("div");t.className="center-crosshair",t.style.display="none",be=t,document.body.appendChild(t)}},de=()=>{B&&(B.style.opacity="0")},Qe=()=>{if(B)return B;let e=document.createElement("span");return e.className="hover-label-instance",e.style.cssText=`
      position: fixed;
      background: rgb(31,136,61);
      color: #fff;
      padding: 2px 6px;
      border-radius: 4px;
      font-size: 12px;
      pointer-events: none;
      z-index: 99999;
      transition: opacity 0.08s;
      opacity: 0;
    `,document.body.appendChild(e),B=e,e},et=(e,t)=>{requestAnimationFrame(()=>{let o=e.getBoundingClientRect(),n=6,r=t.top-o.height-n;r<4&&(r=t.bottom+n);let l=t.left,a=window.innerWidth-o.width-4;l>a&&(l=a),l<4&&(l=4),e.style.top=`${Math.round(r)}px`,e.style.left=`${Math.round(l)}px`,e.style.opacity="1"})},Ne=e=>{let t=e.target;if(t.nodeType!==Node.ELEMENT_NODE||t.closest("#element-panel")||t.closest(".resize-wrapper")||t.closest(".resize-handle")||t.matches("html, body")||t.hasAttribute("data-selected")){de();return}let o=V;o&&(o.hasAttribute("data-dynamic")&&o.getAttribute("data-id")?document.querySelectorAll(`[data-id="${o.getAttribute("data-id")}"]`).forEach(r=>{r.classList.remove("hover-element")}):o.classList.remove("hover-element")),V=t,t.hasAttribute("data-dynamic")&&t.getAttribute("data-id")?document.querySelectorAll(`[data-id="${t.getAttribute("data-id")}"]`).forEach(r=>{r.classList.add("hover-element")}):t.classList.add("hover-element");let n=t.closest('[data-dynamic="true"]');if(n&&!n.hasAttribute("data-selected")){let r=Qe();r.textContent="Dynamic Element (text content is not editable)";let l=n.getBoundingClientRect();et(r,l)}else de()},tt=()=>{typeof document>"u"||(document.body.classList.add("resizing-active"),document.body.style.userSelect="none",document.body.style.webkitUserSelect="none")},nt=()=>{typeof document>"u"||(document.body.classList.remove("resizing-active"),document.body.style.userSelect="",document.body.style.webkitUserSelect="")},ce=e=>{xe=e,typeof document<"u"&&(e==="dark"?document.documentElement.classList.add("dark"):document.documentElement.classList.remove("dark")),K&&setTimeout(()=>{K?.focus()},50)},ot=()=>{if(typeof document>"u")return;document.addEventListener("mousedown",ze,{passive:!1}),document.addEventListener("dblclick",Re),document.addEventListener("mouseover",Ne),window.addEventListener("UPDATE_THEME",re),document.addEventListener("UPDATE_THEME",re);let e=s=>{T&&!T.contains(s.target)&&b!==s.target&&Z()};document.addEventListener("click",e);let t=s=>{s.detail.isUndo&&Me()},o=s=>{s.detail.isRedo&&Ae()};document.addEventListener("GET_UNDO",t),document.addEventListener("GET_REDO",o);let n=s=>{(s.key==="Control"||s.key==="Meta")&&(ye=!0,we=!0),s.key==="Escape"&&ve.length>0&&s.preventDefault()},r=s=>{(s.key==="Control"||s.key==="Meta")&&(ye=!1,we=!1)};document.addEventListener("keydown",n),document.addEventListener("keyup",r);let l=s=>{let{selectedDomIds:i}=s.detail.payload;if(document.querySelectorAll(".selected-element").forEach(v=>{ve.push(v)}),i.length===0){b=null;return}i.forEach(v=>{let y=document.querySelector(`[data-id=${v}]`);y&&(y.classList.add("selected-element"),y.hasAttribute("tabindex")||(y.tabIndex=-1),y.parentElement&&O(y.parentElement))});let f=i[i.length-1],h=document.querySelector(`[data-id=${f}]`);h&&(b=h,J(h),W(h),h.focus({preventScroll:!0}))};document.addEventListener("SELECTED_EVENT",l);let a=s=>{s.detail.payload&&x&&(O(x),W(x))};document.addEventListener("ELEMENT_UPDATED",a);let u=s=>{s.detail.type===!1&&x&&O(x)};document.addEventListener("DISPATCH_EMPTY_ELEMENTATTRIBUTE",u);let c=s=>{let i=s.detail.elementId;if(i&&x){let p=document.querySelector(`[data-id=${i}]`);if(!p)return;J(p),W(p)}};document.addEventListener("UPDATE_RESIZE_HANDLER",c);let d=s=>{let i=s.detail.isDone};document.addEventListener("UPDATE_BUTTON_STATUS",d),te.push(()=>window.removeEventListener("UPDATE_THEME",re),()=>document.removeEventListener("mousedown",ze),()=>document.removeEventListener("dblclick",Re),()=>document.removeEventListener("mouseover",Ne),()=>document.removeEventListener("click",e),()=>document.removeEventListener("GET_UNDO",t),()=>document.removeEventListener("GET_REDO",o),()=>document.removeEventListener("keydown",n),()=>document.removeEventListener("keyup",r),()=>document.removeEventListener("SELECTED_EVENT",l),()=>document.removeEventListener("ELEMENT_UPDATED",a),()=>document.removeEventListener("DISPATCH_EMPTY_ELEMENTATTRIBUTE",u),()=>document.removeEventListener("UPDATE_RESIZE_HANDLER",c),()=>document.removeEventListener("UPDATE_BUTTON_STATUS",d),()=>document.removeEventListener("UPDATE_THEME",re))},re=e=>{let t=e.detail.theme;ce(t)},rt=()=>{if(typeof document>"u")return;Ze(),ot(),X||(Se(),X=!0);let e=localStorage.getItem("user-theme")||m.theme||"dark";ce(e),Le={handleControlClick:qe}},it=()=>{te.forEach(e=>e()),te.length=0,Je(),Z(),oe(),H&&(H.disconnect(),H=null),B&&(B.remove(),B=null)},st=e=>{O(e)},at=e=>{b=e,J(e),W(e)},lt=()=>{b&&De(b)},dt=e=>{ce(e)},ct=()=>ct;return{init:rt,destroy:it,updateElement:st,selectElement:at,deselectAll:lt,undo:Me,redo:Ae,setTheme:dt}}var $=null;function pe(m){return $||($=pt(m),$.init()),$}function me(){$&&($.destroy(),$=null)}var Pe=!1,fe="preview",Ie=null,he="",Be="",ae=!1,Y=null,mt=[];function Oe(m){if(Pe)return;Pe=!0;let E=m?.builtBy??"craftapp-ai";m?.projectId&&(he=m.projectId),Et(),bt(),vt(),yt(E)}function ft(m,E){fe=m,Ie=E,typeof sessionStorage<"u"&&(sessionStorage.setItem("active_project_id",E),sessionStorage.setItem(`working_mode_${E}`,m)),m==="editing"?(me(),pe()):(me(),document?.querySelector(".resize-handles-overlay")?.remove())}function ht(){ae||typeof document>"u"||(ae=!0,wt())}function gt(){ae&&(ae=!1,xt())}function Et(){if(typeof window>"u"||typeof sessionStorage>"u")return;let m=sessionStorage.getItem("active_project_id");if(m){let E=sessionStorage.getItem(`working_mode_${m}`);(E==="editing"||E==="preview")&&(fe=E,Ie=m)}}function bt(){if(typeof document>"u")return;let m=E=>{let w=E;ft(w.detail.mode,w.detail.projectId)};document.addEventListener("UPDATE_WORKING_MODE",m),mt.push(()=>{document.removeEventListener("UPDATE_WORKING_MODE",m)})}function vt(){typeof window>"u"||typeof document>"u"||fe==="editing"&&pe()}function yt(m){if(typeof window>"u"||typeof document>"u"||typeof process<"u")return;let{pathname:E}=window.parent.location,w=E.split("/customer/")[1]?.split("/")[0];w&&(he=w),Be=window.parent.origin,E.startsWith("/customer/")&&m==="craftapp-ai"&&ht()}function wt(){if(Y||typeof document>"u")return;let m=document.createElement("div");m.style.cssText=`
    position: fixed;
    bottom: 16px;
    right: 16px;
    z-index: 9999;
    opacity: 0;
    transform: translateY(8px);
    transition: opacity 0.3s ease, transform 0.3s ease;
    pointer-events: none;
  `;let E=document.createElement("div");E.style.cssText=`
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    border-radius: 9999px;
    background: rgba(3, 7, 18, 0.9); /* gray-950/90 */
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(255, 255, 255, 0.1); /* white/10 */
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); /* shadow-2xl */
    pointer-events: auto;
  `;let w=document.createElement("div");w.style.cssText=`
    display: flex;
    cursor: pointer;
    align-items: center;
    gap: 6px;
    padding-left: 4px;
    padding-right: 4px;
  `,w.setAttribute("role","button"),w.addEventListener("click",()=>{let j=`${Be}/dashboard/project/${he}?tab=Preview&target=ai`;window.open(j,"_blank")});let x=document.createElement("img");x.src="craftapp_logo.svg",x.alt="CraftApp Logo",x.width=20,x.height=20,x.style.cssText="width:18px;height:18px;display:block";let A=document.createElement("span");A.style.cssText=`
    font-size: 10px;
    font-weight: 700;
    color: #e5e7eb; /* gray-200 */
    letter-spacing: -0.025em; /* tracking-tight */
    user-select: none;
    white-space: nowrap;
  `,A.textContent="Built with CraftApp";let _=document.createElement("button");_.style.cssText=`
    display: flex;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    border-radius: 9999px;
    color: #6b7280; /* gray-500 */
    background: transparent;
    border: none;
    cursor: pointer;
    padding: 0;
    transition: color 0.2s ease, background-color 0.2s ease;
  `,_.setAttribute("title","Close badge"),_.innerHTML=`
    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"
    viewBox="0 0 24 24" fill="none" stroke="currentColor"
    stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 6 6 18"/><path d="M6 6l12 12"/>
    </svg>
  `,_.addEventListener("mouseenter",()=>{_.style.color="#ffffff",_.style.backgroundColor="rgba(255, 255, 255, 0.1)"}),_.addEventListener("mouseleave",()=>{_.style.color="#6b7280",_.style.backgroundColor="transparent"}),_.addEventListener("click",j=>{j.stopPropagation(),gt()}),w.appendChild(x),w.appendChild(A),E.appendChild(w),E.appendChild(_),m.appendChild(E),document.body.appendChild(m),Y=m,requestAnimationFrame(()=>{m.style.opacity="1",m.style.transform="translateY(0)"})}function xt(){Y?.parentNode&&(Y.parentNode.removeChild(Y),Y=null)}(function(){ue(),He(),Oe()})();})();
