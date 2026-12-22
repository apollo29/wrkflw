var oe=globalThis,ae=oe.ShadowRoot&&(oe.ShadyCSS===void 0||oe.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Re=Symbol(),Qe=new WeakMap,K=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==Re)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(ae&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=Qe.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&Qe.set(t,e))}return e}toString(){return this.cssText}},et=r=>new K(typeof r=="string"?r:r+"",void 0,Re),$=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((n,i,s)=>n+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[s+1],r[0]);return new K(t,r,Re)},tt=(r,e)=>{if(ae)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),i=oe.litNonce;i!==void 0&&n.setAttribute("nonce",i),n.textContent=t.cssText,r.appendChild(n)}},Ce=ae?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return et(t)})(r):r;var{is:sn,defineProperty:on,getOwnPropertyDescriptor:an,getOwnPropertyNames:ln,getOwnPropertySymbols:cn,getPrototypeOf:dn}=Object,le=globalThis,nt=le.trustedTypes,un=nt?nt.emptyScript:"",pn=le.reactiveElementPolyfillSupport,Z=(r,e)=>r,Ie={toAttribute(r,e){switch(e){case Boolean:r=r?un:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},rt=(r,e)=>!sn(r,e),it={attribute:!0,type:String,converter:Ie,reflect:!1,useDefault:!1,hasChanged:rt};Symbol.metadata??=Symbol("metadata"),le.litPropertyMetadata??=new WeakMap;var S=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=it){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),i=this.getPropertyDescriptor(e,n,t);i!==void 0&&on(this.prototype,e,i)}}static getPropertyDescriptor(e,t,n){let{get:i,set:s}=an(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:i,set(o){let a=i?.call(this);s?.call(this,o),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??it}static _$Ei(){if(this.hasOwnProperty(Z("elementProperties")))return;let e=dn(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Z("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Z("properties"))){let t=this.properties,n=[...ln(t),...cn(t)];for(let i of n)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,i]of t)this.elementProperties.set(n,i)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let i=this._$Eu(t,n);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let i of n)t.unshift(Ce(i))}else e!==void 0&&t.push(Ce(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return tt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,n);if(i!==void 0&&n.reflect===!0){let s=(n.converter?.toAttribute!==void 0?n.converter:Ie).toAttribute(t,n.type);this._$Em=e,s==null?this.removeAttribute(i):this.setAttribute(i,s),this._$Em=null}}_$AK(e,t){let n=this.constructor,i=n._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let s=n.getPropertyOptions(i),o=typeof s.converter=="function"?{fromAttribute:s.converter}:s.converter?.fromAttribute!==void 0?s.converter:Ie;this._$Em=i;let a=o.fromAttribute(t,s.type);this[i]=a??this._$Ej?.get(i)??a,this._$Em=null}}requestUpdate(e,t,n,i=!1,s){if(e!==void 0){let o=this.constructor;if(i===!1&&(s=this[e]),n??=o.getPropertyOptions(e),!((n.hasChanged??rt)(s,t)||n.useDefault&&n.reflect&&s===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:i,wrapped:s},o){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),s!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,s]of this._$Ep)this[i]=s;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[i,s]of n){let{wrapped:o}=s,a=this[i];o!==!0||this._$AL.has(i)||a===void 0||this.C(i,void 0,s,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};S.elementStyles=[],S.shadowRootOptions={mode:"open"},S[Z("elementProperties")]=new Map,S[Z("finalized")]=new Map,pn?.({ReactiveElement:S}),(le.reactiveElementVersions??=[]).push("2.1.2");var Oe=globalThis,st=r=>r,ce=Oe.trustedTypes,ot=ce?ce.createPolicy("lit-html",{createHTML:r=>r}):void 0,Me="$lit$",A=`lit$${Math.random().toFixed(9).slice(2)}$`,Ne="?"+A,hn=`<${Ne}>`,I=document,Y=()=>I.createComment(""),X=r=>r===null||typeof r!="object"&&typeof r!="function",Fe=Array.isArray,pt=r=>Fe(r)||typeof r?.[Symbol.iterator]=="function",Ue=`[ 	
\f\r]`,J=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,at=/-->/g,lt=/>/g,R=RegExp(`>|${Ue}(?:([^\\s"'>=/]+)(${Ue}*=${Ue}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ct=/'/g,dt=/"/g,ht=/^(?:script|style|textarea|title)$/i,We=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),l=We(1),He=We(2),Ln=We(3),y=Symbol.for("lit-noChange"),d=Symbol.for("lit-nothing"),ut=new WeakMap,C=I.createTreeWalker(I,129);function ft(r,e){if(!Fe(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return ot!==void 0?ot.createHTML(e):e}var mt=(r,e)=>{let t=r.length-1,n=[],i,s=e===2?"<svg>":e===3?"<math>":"",o=J;for(let a=0;a<t;a++){let c=r[a],u,h,p=-1,g=0;for(;g<c.length&&(o.lastIndex=g,h=o.exec(c),h!==null);)g=o.lastIndex,o===J?h[1]==="!--"?o=at:h[1]!==void 0?o=lt:h[2]!==void 0?(ht.test(h[2])&&(i=RegExp("</"+h[2],"g")),o=R):h[3]!==void 0&&(o=R):o===R?h[0]===">"?(o=i??J,p=-1):h[1]===void 0?p=-2:(p=o.lastIndex-h[2].length,u=h[1],o=h[3]===void 0?R:h[3]==='"'?dt:ct):o===dt||o===ct?o=R:o===at||o===lt?o=J:(o=R,i=void 0);let m=o===R&&r[a+1].startsWith("/>")?" ":"";s+=o===J?c+hn:p>=0?(n.push(u),c.slice(0,p)+Me+c.slice(p)+A+m):c+A+(p===-2?a:m)}return[ft(r,s+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},Q=class r{constructor({strings:e,_$litType$:t},n){let i;this.parts=[];let s=0,o=0,a=e.length-1,c=this.parts,[u,h]=mt(e,t);if(this.el=r.createElement(u,n),C.currentNode=this.el.content,t===2||t===3){let p=this.el.content.firstChild;p.replaceWith(...p.childNodes)}for(;(i=C.nextNode())!==null&&c.length<a;){if(i.nodeType===1){if(i.hasAttributes())for(let p of i.getAttributeNames())if(p.endsWith(Me)){let g=h[o++],m=i.getAttribute(p).split(A),v=/([.?@])?(.*)/.exec(g);c.push({type:1,index:s,name:v[2],strings:m,ctor:v[1]==="."?ue:v[1]==="?"?pe:v[1]==="@"?he:O}),i.removeAttribute(p)}else p.startsWith(A)&&(c.push({type:6,index:s}),i.removeAttribute(p));if(ht.test(i.tagName)){let p=i.textContent.split(A),g=p.length-1;if(g>0){i.textContent=ce?ce.emptyScript:"";for(let m=0;m<g;m++)i.append(p[m],Y()),C.nextNode(),c.push({type:2,index:++s});i.append(p[g],Y())}}}else if(i.nodeType===8)if(i.data===Ne)c.push({type:2,index:s});else{let p=-1;for(;(p=i.data.indexOf(A,p+1))!==-1;)c.push({type:7,index:s}),p+=A.length-1}s++}}static createElement(e,t){let n=I.createElement("template");return n.innerHTML=e,n}};function U(r,e,t=r,n){if(e===y)return e;let i=n!==void 0?t._$Co?.[n]:t._$Cl,s=X(e)?void 0:e._$litDirective$;return i?.constructor!==s&&(i?._$AO?.(!1),s===void 0?i=void 0:(i=new s(r),i._$AT(r,t,n)),n!==void 0?(t._$Co??=[])[n]=i:t._$Cl=i),i!==void 0&&(e=U(r,i._$AS(r,e.values),i,n)),e}var de=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,i=(e?.creationScope??I).importNode(t,!0);C.currentNode=i;let s=C.nextNode(),o=0,a=0,c=n[0];for(;c!==void 0;){if(o===c.index){let u;c.type===2?u=new F(s,s.nextSibling,this,e):c.type===1?u=new c.ctor(s,c.name,c.strings,this,e):c.type===6&&(u=new fe(s,this,e)),this._$AV.push(u),c=n[++a]}o!==c?.index&&(s=C.nextNode(),o++)}return C.currentNode=I,i}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},F=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,i){this.type=2,this._$AH=d,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=U(this,e,t),X(e)?e===d||e==null||e===""?(this._$AH!==d&&this._$AR(),this._$AH=d):e!==this._$AH&&e!==y&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):pt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==d&&X(this._$AH)?this._$AA.nextSibling.data=e:this.T(I.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,i=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=Q.createElement(ft(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===i)this._$AH.p(t);else{let s=new de(i,this),o=s.u(this.options);s.p(t),this.T(o),this._$AH=s}}_$AC(e){let t=ut.get(e.strings);return t===void 0&&ut.set(e.strings,t=new Q(e)),t}k(e){Fe(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,i=0;for(let s of e)i===t.length?t.push(n=new r(this.O(Y()),this.O(Y()),this,this.options)):n=t[i],n._$AI(s),i++;i<t.length&&(this._$AR(n&&n._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=st(e).nextSibling;st(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},O=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,i,s){this.type=1,this._$AH=d,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=s,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=d}_$AI(e,t=this,n,i){let s=this.strings,o=!1;if(s===void 0)e=U(this,e,t,0),o=!X(e)||e!==this._$AH&&e!==y,o&&(this._$AH=e);else{let a=e,c,u;for(e=s[0],c=0;c<s.length-1;c++)u=U(this,a[n+c],t,c),u===y&&(u=this._$AH[c]),o||=!X(u)||u!==this._$AH[c],u===d?e=d:e!==d&&(e+=(u??"")+s[c+1]),this._$AH[c]=u}o&&!i&&this.j(e)}j(e){e===d?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},ue=class extends O{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===d?void 0:e}},pe=class extends O{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==d)}},he=class extends O{constructor(e,t,n,i,s){super(e,t,n,i,s),this.type=5}_$AI(e,t=this){if((e=U(this,e,t,0)??d)===y)return;let n=this._$AH,i=e===d&&n!==d||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,s=e!==d&&(n===d||i);i&&this.element.removeEventListener(this.name,this,n),s&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},fe=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){U(this,e)}},gt={M:Me,P:A,A:Ne,C:1,L:mt,R:de,D:pt,V:U,I:F,H:O,N:pe,U:he,B:ue,F:fe},fn=Oe.litHtmlPolyfillSupport;fn?.(Q,F),(Oe.litHtmlVersions??=[]).push("3.3.3");var bt=(r,e,t)=>{let n=t?.renderBefore??e,i=n._$litPart$;if(i===void 0){let s=t?.renderBefore??null;n._$litPart$=i=new F(e.insertBefore(Y(),s),s,void 0,t??{})}return i._$AI(r),i};var Be=globalThis,k=class extends S{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=bt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return y}};k._$litElement$=!0,k.finalized=!0,Be.litElementHydrateSupport?.({LitElement:k});var mn=Be.litElementPolyfillSupport;mn?.({LitElement:k});(Be.litElementVersions??=[]).push("4.2.2");var x={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},me=r=>(...e)=>({_$litDirective$:r,values:e}),W=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:gn}=gt,vt=r=>r;var wt=r=>r.strings===void 0,yt=()=>document.createComment(""),H=(r,e,t)=>{let n=r._$AA.parentNode,i=e===void 0?r._$AB:e._$AA;if(t===void 0){let s=n.insertBefore(yt(),i),o=n.insertBefore(yt(),i);t=new gn(s,o,r,r.options)}else{let s=t._$AB.nextSibling,o=t._$AM,a=o!==r;if(a){let c;t._$AQ?.(r),t._$AM=r,t._$AP!==void 0&&(c=r._$AU)!==o._$AU&&t._$AP(c)}if(s!==i||a){let c=t._$AA;for(;c!==s;){let u=vt(c).nextSibling;vt(n).insertBefore(c,i),c=u}}}return t},T=(r,e,t=r)=>(r._$AI(e,t),r),bn={},ge=(r,e=bn)=>r._$AH=e,$t=r=>r._$AH,be=r=>{r._$AR(),r._$AA.remove()};var Et=(r,e,t)=>{let n=new Map;for(let i=e;i<=t;i++)n.set(r[i],i);return n},B=me(class extends W{constructor(r){if(super(r),r.type!==x.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,e,t){let n;t===void 0?t=e:e!==void 0&&(n=e);let i=[],s=[],o=0;for(let a of r)i[o]=n?n(a,o):o,s[o]=t(a,o),o++;return{values:s,keys:i}}render(r,e,t){return this.dt(r,e,t).values}update(r,[e,t,n]){let i=$t(r),{values:s,keys:o}=this.dt(e,t,n);if(!Array.isArray(i))return this.ut=o,s;let a=this.ut??=[],c=[],u,h,p=0,g=i.length-1,m=0,v=s.length-1;for(;p<=g&&m<=v;)if(i[p]===null)p++;else if(i[g]===null)g--;else if(a[p]===o[m])c[m]=T(i[p],s[m]),p++,m++;else if(a[g]===o[v])c[v]=T(i[g],s[v]),g--,v--;else if(a[p]===o[v])c[v]=T(i[p],s[v]),H(r,c[v+1],i[p]),p++,v--;else if(a[g]===o[m])c[m]=T(i[g],s[m]),H(r,i[p],i[g]),g--,m++;else if(u===void 0&&(u=Et(o,m,v),h=Et(a,p,g)),u.has(a[p]))if(u.has(a[g])){let E=h.get(o[m]),De=E!==void 0?i[E]:null;if(De===null){let Xe=H(r,i[p]);T(Xe,s[m]),c[m]=Xe}else c[m]=T(De,s[m]),H(r,i[p],De),i[E]=null;m++}else be(i[g]),g--;else be(i[p]),p++;for(;m<=v;){let E=H(r,c[v+1]);T(E,s[m]),c[m++]=E}for(;p<=g;){let E=i[p++];E!==null&&be(E)}return this.ut=o,ge(r,c),y}});function ee(r){return Array.isArray(r)?r.filter(e=>typeof e=="string").join(", "):""}function w(r){return typeof r=="string"||typeof r=="number"?String(r):""}function St(r,e){let t=[];for(let n=0;n<r.length;n++){let i=r[n],s=i.detail,o=i.step??"",a=(c,u={},h=!1)=>{t.push({at:i.at,text:e(c,{step:o,...u}),error:h})};switch(i.kind){case"action":{let c=r[n+1];c?.kind==="transition"&&c.step===i.step?(a("history.actionTo",{to:w(c.detail.to),keys:ee(s.resultKeys)}),n++):a("history.action",{keys:ee(s.resultKeys)});break}case"start":a("history.start",{keys:ee(s.contextKeys)});break;case"transition":case"back":a(`history.${i.kind}`,{to:w(s.to)});break;case"event":a("history.event",{event:w(s.event),keys:ee(s.payloadKeys)});break;case"event_duplicate":case"event_payload_rejected":a(`history.${i.kind}`,{event:w(s.event),keys:ee(s.dropped)});break;case"retry":a("history.retry",{attempt:w(s.attempt),max:w(s.maxAttempts)});break;case"error":a("history.error",{message:w(s.message)},!0);break;case"subworkflow_done":a("history.subworkflow_done",{status:e(`status.instance.${w(s.status)}`)});break;case"cancelled":a(s.reason==="parent_cancelled"?"history.cancelled_parent":"history.cancelled");break;case"wait_approval":a("history.wait_approval",{role:w(s.role)});break;case"approved":case"rejected":a(`history.${i.kind}`,{actor:w(s.actorName)||w(s.actorId)});break;case"wait_event":case"wait_timer":case"wait_subworkflow":case"complete":a(`history.${i.kind}`);break;default:a("history.other",{kind:i.kind})}}return t}var Le=["running","waiting_event","waiting_timer","completed","failed","cancelled","rejected"];function ve(r){return Le.find(e=>e===r)??null}function At({status:r}){return!["running","waiting_event","waiting_timer"].includes(r)}var vn={interactive:"interactive",timer:"timer",automatic:"automatic",workflow:"workflow",check:"data-check",write:"data-write",api:"api-call","otp-request":"otp-request","otp-verify":"otp-verify"};function xt(r){return vn[r]??"automatic"}var kt={"instances.label":"Durchl\xE4ufe","instances.filter":"Filter nach Status","instances.filter.all":"Alle","instances.col.workflow":"Workflow","instances.col.subject":"Subjekt","instances.col.step":"Schritt","instances.col.status":"Status","instances.col.next":"N\xE4chster Lauf","instances.col.updated":"Aktualisiert","instances.col.history":"Verlauf","instances.history":"Verlauf","instances.history.title":"Verlauf \xB7 nur Feldnamen, keine Werte","instances.history.loading":"Verlauf wird geladen \u2026","instances.history.empty":"Kein Verlauf.","instances.more":"Weitere laden","instances.empty":"Keine Durchl\xE4ufe.","instances.emptyFiltered":"Keine Durchl\xE4ufe mit diesem Status.","instances.footer":"{total} Durchl\xE4ufe, davon {running} laufend.","instances.cancel":"Durchlauf abbrechen","instances.cancel.title":"Durchlauf abbrechen?","instances.cancel.text":"Der Durchlauf {id} wird beendet und l\xE4sst sich nicht fortsetzen. Unter-Abl\xE4ufe, auf die er wartet, werden mit abgebrochen.","instances.cancel.confirm":"Abbrechen","instances.cancel.keep":"Weiterlaufen lassen","instances.cancelled":"Durchlauf abgebrochen.","instances.edit":"Bearbeiten","history.start":"Gestartet \xB7 Startkontext: {keys}","history.action":"{step} ausgef\xFChrt","history.actionTo":"{step} ausgef\xFChrt \u2192 {to}","history.transition":"{step} \u2192 {to}","history.wait_event":"Wartet in {step} auf eine R\xFCckmeldung","history.wait_timer":"Wartet in {step} auf den n\xE4chsten Termin","history.wait_approval":"Wartet in {step} auf die Freigabe durch {role}","history.approved":"{step} freigegeben von {actor}","history.rejected":"{step} abgelehnt von {actor}","history.wait_subworkflow":"Wartet in {step} auf einen Unter-Ablauf","history.subworkflow_done":"Unter-Ablauf beendet: {status}","history.event":"Ereignis {event} in {step} \xB7 Felder: {keys}","history.event_duplicate":"Ereignis {event} doppelt \u2013 ignoriert","history.event_payload_rejected":"Ereignis {event}: Felder verworfen: {keys}","history.retry":"{step}: Versuch {attempt} von {max} fehlgeschlagen, neuer Versuch geplant","history.error":"Fehlgeschlagen: {message}","history.back":"Ein Schritt zur\xFCck \u2192 {to}","history.cancelled":"Abgebrochen","history.cancelled_parent":"Abgebrochen mit dem \xFCbergeordneten Ablauf","history.complete":"Abgeschlossen","history.other":"{kind} in {step}"};var Tt={"publications.label":"Ver\xF6ffentlichungen","publications.unavailable":"Ver\xF6ffentlichungen sind nicht verf\xFCgbar.","publications.unavailable.hint":"Die Host-App hat keine \xF6ffentlichen Adressen eingerichtet. Daf\xFCr braucht sie einen Pr\xE4fix f\xFCr die Adressen.","publications.empty":"Noch keine Ver\xF6ffentlichungen.","publications.new":"+ Ver\xF6ffentlichung","publications.none":"W\xE4hle links eine Ver\xF6ffentlichung oder lege eine neue an.","publications.starts":"{n} Start(s)","publications.status.active":"aktiv","publications.status.off":"aus","publications.status.expired":"abgelaufen","publications.form":"Ver\xF6ffentlichung {name}","publications.newTitle":"Neue Ver\xF6ffentlichung","publications.name":"Name","publications.name.hint":"Teil der Adresse. Nach dem Speichern nicht mehr \xE4nderbar.","publications.name.invalid":"Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche, h\xF6chstens 64 Zeichen.","publications.name.taken":"Diesen Namen gibt es schon.","publications.workflow":"Workflow","publications.workflow.choose":"\u2014 Workflow w\xE4hlen \u2014","publications.workflow.missing":"Bitte einen Workflow w\xE4hlen.","publications.title":"Titel","publications.title.hint":"\xDCberschrift der Startseite.","publications.description":"Beschreibung","publications.active":"Aktiv","publications.validUntil":"G\xFCltig bis","publications.validUntil.hint":"Leer heisst unbefristet. Der letzte Tag z\xE4hlt mit.","publications.validUntil.invalid":"Bitte ein g\xFCltiges Datum.","publications.inputs":"Startangaben","publications.inputs.input":"Angabe","publications.inputs.fixed":"Fester Wert","publications.inputs.fromUrl":"Aus Adresse erlaubt","publications.inputs.required":"Pflicht","publications.inputs.none":"Der Workflow erwartet keine Startangaben.","publications.inputs.uncovered":"Fester Wert oder aus der Adresse erlauben.","publications.url":"Adresse","publications.url.pending":"Die Adresse erscheint nach dem Speichern.","publications.url.copy":"Kopieren","publications.url.copied":"Adresse kopiert.","publications.url.example":"Mit Angaben aus der Adresse: {url}","publications.writes":"Dieser Workflow schreibt Daten ({steps}). \xDCber die \xF6ffentliche Adresse l\xF6sen jetzt auch Unbekannte diese Schritte aus.","publications.saved":"Gespeichert: {name}.","publications.deleted":"Gel\xF6scht: {name}.","publications.delete.title":"Ver\xF6ffentlichung \xAB{name}\xBB l\xF6schen?","publications.delete.text":"Die Adresse funktioniert danach nicht mehr. Laufende Durchl\xE4ufe und ihre pers\xF6nlichen Links bleiben erhalten.","publications.switch.text":"Die \xC4nderungen an dieser Ver\xF6ffentlichung sind noch nicht gespeichert."};var _t={"sources.title":"Datenquellen","sources.area":"Art","sources.area.connections":"Verbindungen","sources.area.models":"Datenmodelle","sources.area.endpoints":"Endpunkte","sources.area.triggers":"Trigger","sources.none":"W\xE4hle links einen Eintrag oder lege einen neuen an.","sources.unavailable":"Datenquellen sind nicht verf\xFCgbar.","sources.unavailable.hint":"Die Host-App hat sie nicht eingeschaltet. Daf\xFCr braucht der Server einen Schl\xFCssel, mit dem er die Zugangsdaten verschl\xFCsselt.","sources.id":"ID","sources.id.fixed":"Nach dem Speichern fest.","sources.id.invalid":"Die ID besteht aus Kleinbuchstaben, Ziffern, - und _ (h\xF6chstens 64 Zeichen).","sources.id.taken":"Diese ID gibt es schon.","sources.name":"Name","sources.name.taken":"Diesen Namen gibt es schon.","sources.name.missing":"Bitte ausf\xFCllen.","sources.saved":"Gespeichert: {id}.","sources.deleted":"Gel\xF6scht: {id}.","sources.deleteLocked":"L\xF6schen gesperrt: wird noch verwendet.","sources.delete.title":"{id} l\xF6schen?","sources.delete.text":"Der Eintrag wird endg\xFCltig gel\xF6scht.","sources.switch.text":"Die \xC4nderungen an diesem Eintrag sind noch nicht gespeichert.","sources.remove":"entfernen","sources.removeItem":"{name} entfernen","sources.removeLocked":"{name} entfernen \u2013 gesperrt","sources.connection.label":"Verbindung {id}","sources.connection.new":"+ Verbindung","sources.connection.newTitle":"Neue Verbindung","sources.connection.empty":"Noch keine Verbindungen.","sources.connection.baseUrl":"Basis-URL","sources.connection.baseUrl.hint":"Muss mit https:// beginnen. Interne und nicht erlaubte Adressen werden mit Begr\xFCndung abgewiesen, auch \xFCber Weiterleitungen.","sources.connection.https":"Die Adresse muss mit https:// beginnen.","sources.connection.auth":"Anmeldung","sources.connection.auth.none":"Keine","sources.connection.auth.bearer":"Bearer-Token","sources.connection.auth.api_key":"API-Schl\xFCssel","sources.connection.auth.basic":"Benutzername und Passwort","sources.connection.header":"Bitte die Kopfzeile f\xFCr den API-Schl\xFCssel angeben.","sources.connection.headerName":"Kopfzeile","sources.connection.secret.bearer":"Token","sources.connection.secret.api_key":"Schl\xFCssel","sources.connection.secret.basic":"Zugangsdaten","sources.connection.user":"Benutzername","sources.connection.password":"Passwort","sources.connection.stored":"Hinterlegt","sources.connection.notStored":"Nicht hinterlegt","sources.connection.replace":"Ersetzen","sources.connection.replaceApply":"\xDCbernehmen","sources.connection.replaced":"Zugangsdaten ersetzt.","sources.connection.secretHint":"Zugangsdaten lassen sich nur ersetzen, nie wieder anzeigen.","sources.connection.secretPending":"Bitte zuerst die neuen Zugangsdaten \xFCbernehmen oder das Ersetzen abbrechen.","sources.connection.secretMissing":"Bitte die neuen Zugangsdaten angeben.","sources.connection.test":"Verbindung testen","sources.connection.testResult":"{status} \xB7 {ms} ms","sources.connection.testFailed":"Keine Antwort \xB7 {ms} ms","sources.connection.testHint":"Es werden nur Statuscode und Dauer gezeigt, keine Inhalte.","sources.connection.usage":"Verwendet von {n} Datenmodell(en):","sources.connection.usage.none":"Wird von keinem Datenmodell verwendet.","sources.connection.usageEndpoints":"Verwendet von {n} Endpunkt(en):","sources.endpoint.empty":"Noch keine Endpunkte.","sources.endpoint.new":"+ Neuer Endpunkt","sources.endpoint.newTitle":"Neuer Endpunkt","sources.endpoint.listHint":"Ein Endpunkt ist ein Aufruf einer Verbindung, den der Schritt \xABAPI-Aufruf\xBB ausf\xFChrt.","sources.endpoint.label":"Endpunkt {id}","sources.endpoint.title":"Bezeichnung","sources.endpoint.method":"Methode","sources.endpoint.path":"Pfad","sources.endpoint.path.hint":"Relativ zur Basis-Adresse der Verbindung; Parameter in geschweiften Klammern, z. B. {id}.","sources.endpoint.pathParams":"Pfad-Parameter: {params}","sources.endpoint.pathInvalid":"Der Pfad beginnt mit \xAB/\xBB und enth\xE4lt keine Leerzeichen.","sources.endpoint.schema":"JSON Schema des Payloads","sources.endpoint.schema.hint":"Wurzel \xABtype: object\xBB; unterst\xFCtzt sind properties, required, items, enum, format, Grenzen und interne $ref. Leer: Aufruf ohne Payload.","sources.endpoint.schemaJson":"Das ist kein g\xFCltiges JSON.","sources.endpoint.schemaRoot":"Die Wurzel des Schemas muss ein Objekt mit \xABtype: object\xBB sein.","sources.endpoint.noBody":"GET und DELETE senden keinen Payload.","sources.endpoint.response":"Felder der Antwort","sources.endpoint.responseAdd":"+ Feld","sources.endpoint.responseRemove":"Feld {name} entfernen","sources.endpoint.response.hint":"Name und Punkt-Pfad in der Antwort (z. B. data.id, data.items.0.name). Der Schritt legt sie als Variablen ab.","sources.model.label":"Datenmodell {id}","sources.model.new":"+ Datenmodell","sources.model.empty":"Noch keine Datenmodelle.","sources.model.hostHint":"Datenmodelle der Host-App erscheinen im Editor ebenfalls, lassen sich hier aber nicht \xE4ndern.","sources.model.via":"{name} \xB7 \xFCber {connection}","sources.model.title":"Bezeichnung","sources.model.connectionLabel":"Verbindung","sources.model.connectionChoose":"Verbindung w\xE4hlen \u2026","sources.model.connection":"Bitte eine Verbindung w\xE4hlen.","sources.model.name":"Der Name besteht aus Buchstaben, Ziffern, _ und - und beginnt mit einem Buchstaben.","sources.model.operations":"Vorg\xE4nge","sources.model.op.load":"Laden","sources.model.op.find":"Suchen","sources.model.op.update":"\xC4ndern","sources.model.op.create":"Anlegen","sources.model.opMethod":"Methode {op}","sources.model.opPath":"Pfad {op}","sources.model.opEmpty":"leer = nicht verf\xFCgbar","sources.model.opOff":"aus","sources.model.opHint":"L\xF6schen gibt es nicht. Ein leerer Pfad heisst: Der Vorgang ist nicht verf\xFCgbar.","sources.model.idPlaceholder":"Der Pfad braucht den Platzhalter {id}.","sources.model.listPath":"Trefferliste","sources.model.listPath.hint":"Pfad zur Liste in der Antwort der Suche.","sources.model.path":"Der Pfad ist ung\xFCltig (z. B. kontakt.mail).","sources.model.subset":"Teilmenge","sources.model.subsetKey":"Name","sources.model.subsetValue":"Wert","sources.model.subsetAdd":"+ Bedingung","sources.model.subsetRemove":"Bedingung {name} entfernen","sources.model.subset.hint":"Wird bei jeder Anfrage mitgeschickt. Was ausserhalb liegt, gibt es f\xFCr einen Ablauf nicht.","sources.model.sample":"Beispiel abrufen","sources.model.sampleId":"ID f\xFCr das Beispiel","sources.model.sampleResult":"{status} \xB7 {ms} ms","sources.model.sample.hint":"Ein Klick auf einen Wert \xFCbernimmt ihn als Feld. Das Beispiel wird nicht gespeichert.","sources.model.sampleTaken":"als Feld \xFCbernommen","sources.model.sampleTake":"+ \xFCbernehmen","sources.model.sampleList":"Liste mit {n} Eintr\xE4gen","sources.model.fields":"Felder","sources.model.fieldAdd":"+ Feld","sources.model.fieldName":"Der Name besteht aus Buchstaben, Ziffern und _.","sources.model.fieldDuplicate":"Diesen Namen gibt es schon.","sources.model.fieldLabel":"Bezeichnung","sources.model.fieldType":"Typ","sources.model.fieldPath":"Pfad","sources.model.fieldWritable":"schreibbar","sources.model.fieldWritableFor":"{name} schreibbar","sources.model.noFields":"Ein Datenmodell braucht mindestens ein Feld.","sources.model.idField":"Das ID-Feld fehlt in den Feldern.","sources.model.idFieldLocked":"Das ID-Feld l\xE4sst sich nicht entfernen.","sources.model.fieldUsed":"Verwendet in {where}","sources.model.fields.hint":"\xABschreibbar\xBB ist nur aktiv, wenn \xAB\xC4ndern\xBB oder \xABAnlegen\xBB gesetzt ist, und startet leer. Bei verwendeten Feldern ist \xAB\xD7\xBB gesperrt; der Grund steht im Tooltip.","sources.model.usage":"Verwendet in {n} Schritt(en):","sources.model.usageTriggers":"Trigger:","sources.model.usage.none":"Wird derzeit von keinem Ablauf und keinem Trigger verwendet.","sources.type.text":"Text","sources.type.number":"Zahl","sources.type.bool":"Ja/Nein","sources.type.date":"Datum","sources.type.datetime":"Zeitpunkt","sources.trigger.label":"Trigger {id}","sources.trigger.new":"+ Trigger","sources.trigger.empty":"Noch keine Trigger.","sources.trigger.via":"{model} \u2192 {workflow}","sources.trigger.modelLabel":"Datenmodell","sources.trigger.model.hint":"Nur Datenmodelle mit dem Vorgang \xABSuchen\xBB.","sources.trigger.model":"Bitte ein Datenmodell w\xE4hlen.","sources.trigger.workflowLabel":"Ablauf","sources.trigger.workflow.hint":"Nur aktive Abl\xE4ufe.","sources.trigger.workflow":"Bitte einen Ablauf w\xE4hlen.","sources.trigger.choose":"Bitte w\xE4hlen \u2026","sources.trigger.conditions":"Bedingungen","sources.trigger.conditionAdd":"+ Bedingung","sources.trigger.conditionField":"Feld","sources.trigger.conditionOperator":"Vergleich","sources.trigger.conditionValue":"Wert","sources.trigger.conditionRemove":"Bedingung entfernen","sources.trigger.conditions.hint":"Alle Bedingungen m\xFCssen zutreffen (UND).","sources.trigger.conditions.none":"Ohne Bedingung trifft jeder Datensatz zu.","sources.trigger.yes":"ja","sources.trigger.no":"nein","sources.trigger.inputs":"Startkontext","sources.trigger.inputs.none":"Der Ablauf erwartet keine Eingaben.","sources.trigger.inputs.choose":"Ablauf w\xE4hlen, um den Startkontext zuzuordnen.","sources.trigger.required":"(Pflicht)","sources.trigger.inputField":"Feld f\xFCr {name}","sources.trigger.inputNone":"\u2013 nicht \xFCbergeben \u2013","sources.trigger.inputRequired":"Die Pflichtangabe braucht ein Feld.","sources.trigger.every":"Pr\xFCfen alle","sources.trigger.unit":"Einheit","sources.trigger.unit.min":"Minuten","sources.trigger.unit.h":"Stunden","sources.trigger.interval":"Mindestens 5 Minuten.","sources.trigger.lockDays":"Sperrfrist (Tage)","sources.trigger.lockDays.hint":"So lange startet derselbe Datensatz keinen neuen Durchlauf.","sources.trigger.lock":"Die Sperrfrist betr\xE4gt mindestens einen Tag.","sources.trigger.status":"Status","sources.trigger.active":"Aktiv","sources.trigger.active.hint":"Ein neuer Trigger ist aus.","sources.trigger.check":"Jetzt pr\xFCfen","sources.trigger.checkResult":"{n} Datens\xE4tze treffen aktuell zu. Gestartet wird nichts.","sources.op.eq":"ist","sources.op.ne":"ist nicht","sources.op.lt":"kleiner als","sources.op.le":"h\xF6chstens","sources.op.gt":"gr\xF6sser als","sources.op.ge":"mindestens","sources.op.empty":"ist leer","sources.op.notEmpty":"ist nicht leer","sources.audit":"Protokoll","sources.audit.none":"Noch keine Eintr\xE4ge.","sources.audit.entry":"{action} von {actor} \xB7 {when}","sources.audit.changed":": {fields}","sources.audit.created":"Angelegt","sources.audit.updated":"Ge\xE4ndert","sources.audit.deleted":"Gel\xF6scht","sources.audit.secret_replaced":"Zugangsdaten ersetzt","sources.audit.other":"Aktion \xAB{action}\xBB","sources.when.now":"gerade eben","sources.when.minutes":"vor {n} Min.","sources.when.hours":"vor {n} Std.","sources.when.days":"vor {n} Tag(en)"};var Pt={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var M={...Pt,...kt,...Tt,..._t,"publications.none":"W\xE4hle eine Ver\xF6ffentlichung oder lege mit \xAB+ Ver\xF6ffentlichung\xBB eine neue an.","sources.none":"W\xE4hle einen Eintrag oder lege einen neuen an."};var b=class r extends Error{constructor(t,n,i="",s={},o=[]){super(i);this.status=t;this.code=n;this.fields=s;this.errors=o;this.name="WfApiError"}status;code;fields;errors;static from(t){if(t instanceof r)return t;let n=t??{};return new r(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[])}};function f(...r){return r.map(e=>"/"+encodeURIComponent(e)).join("")}function yn(r){return r>=500?"internal_error":r===419?"session_expired":"unknown"}async function wn(r){let e=null;try{e=await r.json()}catch{}let t=e?.error;return typeof t?.code=="string"?new b(r.status,t.code,t.message,t.details?.fields??{},t.details?.errors??[]):new b(r.status,yn(r.status))}function Dt(r,e){let t=r.trim().replace(/\/+$/,"");async function n(i,s,o={}){let a=i==="POST"||i==="PUT",c=await e.headers?.()??{},u;try{u=await fetch(t+s,{method:i,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...c,...o.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(o.body??{})}:{},...o.signal?{signal:o.signal}:{}})}catch(h){throw new b(0,"network",h instanceof Error?h.message:"")}if(!u.ok)throw await wn(u);return u.status===204?void 0:await u.json()}return{currentStep:(i,s)=>n("GET",f("instances",i,"current-step"),{signal:s}),sendEvent:(i,s,o,a)=>n("POST",f("instances",i,"events"),{body:{event:s,payload:o},headers:{"Idempotency-Key":a}}),back:(i,s)=>n("POST",f("instances",i,"back"),{headers:{"Idempotency-Key":s}}),template:(i,s)=>n("GET",f("templates",i),{signal:s}),approvals:(i,s,o)=>n("GET",`/approvals?limit=${i}&offset=${s}`,{signal:o}),approval:(i,s)=>n("GET",f("approvals",i),{signal:s}),decide:(i,s,o)=>n("POST",f("approvals",i,s),{body:{comment:o}}),definitions:i=>n("GET","/workflows",{signal:i}),versions:(i,s)=>n("GET",f("workflows",i,"versions"),{signal:s}),definitionVersion:(i,s,o)=>n("GET",f("workflows",i,"versions",String(s)),{signal:o}),deleteVersion:(i,s)=>n("DELETE",f("workflows",i,"versions",String(s))),definition:(i,s)=>n("GET",f("workflows",i),{signal:s}),saveDefinition:(i,s)=>n("POST",f("workflows",i),{body:{...s}}),validateDefinition:i=>n("POST","/workflows/validate",{body:{definition:i}}),actions:i=>n("GET","/actions",{signal:i}),dataModels:(i,s)=>n("GET",`/data-models${i?"?writable=1":""}`,{signal:s}),uploadHandlers:i=>n("GET","/upload-handlers",{signal:i}),apiEndpoints:i=>n("GET","/api-endpoints",{signal:i}),templates:(i,s)=>n("GET",`/templates?type=${i}`,{signal:s}),loadTemplate:(i,s)=>n("GET",f("templates",i),{signal:s}),saveTemplate:(i,s)=>n("POST",f("templates",i),{body:{...s}}),deleteTemplate:i=>n("DELETE",f("templates",i)),templateUsage:(i,s)=>n("GET",f("templates",i,"usage"),{signal:s}),instances:(i,s,o,a)=>n("GET",`/instances?${i===null?"":`status=${i}&`}limit=${s}&offset=${o}`,{signal:a}),instanceHistory:(i,s)=>n("GET",f("instances",i,"history"),{signal:s}),cancelInstance:i=>n("POST",f("instances",i,"cancel")),capabilities:i=>n("GET","/capabilities",{signal:i}),publications:i=>n("GET","/publications",{signal:i}),publication:(i,s)=>n("GET",f("publications",i),{signal:s}),createPublication:i=>n("POST","/publications",{body:{...i}}),updatePublication:(i,s)=>n("PUT",f("publications",i),{body:{...s}}),deletePublication:i=>n("DELETE",f("publications",i)),connections:i=>n("GET","/data-sources/connections",{signal:i}),connection:(i,s)=>n("GET",f("data-sources","connections",i),{signal:s}),createConnection:i=>n("POST","/data-sources/connections",{body:{...i}}),updateConnection:(i,s)=>n("PUT",f("data-sources","connections",i),{body:{...s}}),replaceSecret:(i,s)=>n("PUT",f("data-sources","connections",i,"secret"),{body:{secret:s}}),deleteConnection:i=>n("DELETE",f("data-sources","connections",i)),testConnection:i=>n("POST",f("data-sources","connections",i,"test")),connectionUsage:(i,s)=>n("GET",f("data-sources","connections",i,"usage"),{signal:s}),endpoints:i=>n("GET","/data-sources/endpoints",{signal:i}),endpoint:(i,s)=>n("GET",f("data-sources","endpoints",i),{signal:s}),createEndpoint:i=>n("POST","/data-sources/endpoints",{body:{...i}}),updateEndpoint:(i,s)=>n("PUT",f("data-sources","endpoints",i),{body:{...s}}),deleteEndpoint:i=>n("DELETE",f("data-sources","endpoints",i)),sourceAudit:(i,s,o,a)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(i)}&id=${encodeURIComponent(s)}&limit=${o}`,{signal:a})}}var _=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#n(!1),new Promise(t=>{this.#e={options:e,resolve:t},this.host.requestUpdate()})}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#n(!1)}render(){if(this.#e===null)return d;let{title:e,text:t,confirm:n,cancel:i}=this.#e.options;return l`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${s=>this.#i(s.target)}
    >
      <form
        @submit=${s=>{s.preventDefault(),this.#n(!0)}}
      >
        <h2 id="confirm-title" part="dialog-title">${e}</h2>
        <p id="confirm-text" part="text">${t}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#n(!1)}>
            ${i}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${n}
          </button>
        </div>
      </form>
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#i(e){e===this.#t()&&!e.open&&this.#n(!1)}#n(e){let t=this.#e;t!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),t.resolve(e))}};function Rt(r,e){return e?r.replace(/\{(\w+)\}/g,(t,n)=>n in e?String(e[n]):t):r}var $n=Symbol.for("@apollo29/workflow-elements"),En=globalThis,L=En[$n]??={config:{},listeners:new Set};function Sn(r){L.config={...L.config,...r};for(let e of[...L.listeners])e()}function Ve(){return L.config}function Ct(r){return L.listeners.add(r),()=>L.listeners.delete(r)}var It={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Ut={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var Ot={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Mt={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var P={...It,...Mt,...Ot,...Ut,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var D=class extends k{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#i=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=Ct(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&this.start()}get settings(){return{...Ve(),...this.config}}connect(){let e=this.settings,t=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&t===void 0)return null;let i=this.#t;return this.#t={api:n,base:t},i!==null&&(i.api!==n||i.base!==t)&&(this.#i||=this.dirty,this.forget(),this.requestUpdate()),n===void 0?Dt(t,e):n}renderDiscarded(){return this.#i?l`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#i=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:d}get catalog(){return P}t(e,t){let i={...this.catalog,...Ve().messages,...this.config?.messages}[e];return i?Rt(i,t):e}errorText(e){let t=`error.${e.code}`,n=this.t(t);return n!==t?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let t=document.activeElement,n=t===null||t===document.body;for(let i=this;i!==null&&!n;){n=i===t;let s=i.getRootNode();i=s instanceof ShadowRoot?s.host:null}n&&e.map(s=>this.renderRoot.querySelector(s)).find(s=>s!==null)?.focus({preventScroll:!0})})}renderBanner(e,t){return e===null?d:l`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${t===null?d:l`<button type="button" part="button" @click=${()=>{t()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}dateTime(e){return this.#n(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#n(e,{dateStyle:"medium"})}#n(e,t){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",t).format(n)}catch{return new Intl.DateTimeFormat("de-CH",t).format(n)}}};var V=$`
  :host {
    display: block;
    container-type: inline-size;
    color: var(--wfb-text, inherit);
  }
  :host([hidden]) {
    display: none;
  }
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  .card {
    display: grid;
    gap: var(--wfb-space-4, 1rem);
    margin: 0;
    padding: var(--wfb-space-4, 1rem);
    border: 1px solid var(--wfb-border, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--wfb-bg, transparent);
    overflow-wrap: anywhere;
  }
  .card > * {
    min-width: 0;
  }
  h2,
  p {
    margin: 0;
  }
  h2 {
    font-size: 1.25em;
    line-height: 1.3;
  }
  header {
    display: grid;
    gap: var(--wfb-space-1, 0.25rem);
  }
  .label,
  .hint,
  .description {
    color: var(--wfb-text-muted, inherit);
  }
  .label,
  .hint,
  .error {
    font-size: 0.875em;
  }
  .field {
    display: grid;
    gap: var(--wfb-space-1, 0.25rem);
  }
  .field-label {
    font-weight: 600;
  }
  input:not([type='checkbox']),
  select,
  textarea {
    width: 100%;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    background: var(--wfb-bg, Field);
    color: var(--wfb-text, FieldText);
    font: inherit;
  }
  [aria-invalid='true'] {
    border-color: var(--wfb-err-fg, currentColor);
    border-width: 2px;
  }
  .error {
    color: var(--wfb-err-fg, inherit);
    font-weight: 600;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--wfb-space-2, 0.5rem);
  }
  button {
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    background: var(--wfb-bg, ButtonFace);
    color: var(--wfb-text, ButtonText);
    font: inherit;
    cursor: pointer;
  }
  button.primary {
    border-color: var(--wfb-primary, ButtonText);
    background: var(--wfb-primary, ButtonText);
    color: var(--wfb-on-primary, ButtonFace);
  }
  button.danger {
    border-color: var(--wfb-err-fg, ButtonBorder);
    color: var(--wfb-err-fg, ButtonText);
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  button[aria-disabled='true'] {
    opacity: 0.6;
    cursor: progress;
  }
  :focus-visible {
    outline: 2px solid var(--wfb-primary, Highlight);
    outline-offset: 2px;
  }
  h2:focus {
    outline: none;
  }
  .banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    margin-block-end: var(--wfb-space-3, 0.75rem);
    padding: var(--wfb-space-3, 0.75rem);
    border: 2px solid var(--wfb-err-bd, currentColor);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    background: var(--wfb-err-bg, transparent);
    color: var(--wfb-err-fg, inherit);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @container (max-width: 28rem) {
    .actions {
      flex-direction: column;
    }
  }
`,j=$`
  h3 {
    margin: 0;
    font-size: 1.05em;
  }
  ol,
  ul {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: grid;
    gap: var(--wfb-space-1, 0.25rem);
    min-width: 0;
    padding-block-start: var(--wfb-space-3, 0.75rem);
    border-block-start: 1px solid var(--wfb-border, ButtonBorder);
  }
  a,
  button.link {
    color: var(--wfb-primary-fg, LinkText);
    text-decoration: underline;
  }
  .open {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    min-height: 2.75rem;
    font-weight: 600;
  }
  button.link {
    padding: 0;
    border: 0;
    background: transparent;
    text-align: start;
  }
  dialog {
    width: min(32rem, calc(100vw - 2rem));
    max-height: calc(100dvh - 2rem);
    margin: auto;
    padding: var(--wfb-space-4, 1rem);
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--wfb-bg, Canvas);
    color: var(--wfb-text, CanvasText);
    overflow-wrap: anywhere;
  }
  dialog form {
    display: grid;
    gap: var(--wfb-space-4, 1rem);
  }
`;function Nt(r,e,t){return r.replaceAll("{id}",()=>encodeURIComponent(e)).replaceAll("{version}",String(t??""))}var Ft=$`
  .bar,
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .bar {
    align-items: start;
    justify-content: space-between;
  }
  .filters {
    flex: 1 1 20rem;
    min-width: 0;
  }
  .filters button {
    display: inline-flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    max-width: 100%;
    border-radius: var(--wfb-radius-full, 999px);
    text-align: start;
  }
  .filters button[aria-pressed='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
    font-weight: 600;
  }
  .dot,
  .square {
    display: inline-block;
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 50%;
    background: var(--_fg, currentColor);
  }
  .square {
    margin-inline-end: var(--wfb-space-1, 0.25rem);
    border-radius: 0.1875rem;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: var(--wfb-space-1, 0.25rem);
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--_bd, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--_bg, transparent);
    color: var(--_fg, inherit);
    font-size: 0.875em;
  }

  /* Die Farbe wiederholt nur, was daneben steht. */
  [data-kind='automatic'] {
    --_fg: var(--wfb-auto-fg);
    --_bg: var(--wfb-auto-bg);
    --_bd: var(--wfb-auto-bd);
  }
  [data-kind='interactive'] {
    --_fg: var(--wfb-int-fg);
    --_bg: var(--wfb-int-bg);
    --_bd: var(--wfb-int-bd);
  }
  [data-kind='timer'] {
    --_fg: var(--wfb-tim-fg);
    --_bg: var(--wfb-tim-bg);
    --_bd: var(--wfb-tim-bd);
  }
  [data-kind='ok'] {
    --_fg: var(--wfb-ok-fg);
    --_bg: var(--wfb-ok-bg);
    --_bd: var(--wfb-ok-bd);
  }
  [data-kind='error'] {
    --_fg: var(--wfb-err-fg);
    --_bg: var(--wfb-err-bg);
    --_bd: var(--wfb-err-bd);
  }
  [data-kind='workflow'] {
    --_fg: var(--wfb-wf-fg);
  }
  [data-kind='data-check'] {
    --_fg: var(--wfb-dc-fg);
  }
  [data-kind='data-write'] {
    --_fg: var(--wfb-dw-fg);
  }
  [data-kind='api-call'] {
    --_fg: var(--wfb-api-fg);
  }
  [data-kind='otp-request'],
  [data-kind='otp-verify'] {
    --_fg: var(--wfb-otp-fg);
  }

  table {
    width: 100%;
    border-collapse: collapse;
  }
  th,
  td {
    padding: var(--wfb-space-2, 0.5rem);
    text-align: start;
    vertical-align: top;
  }
  th {
    color: var(--wfb-text-muted, inherit);
    font-size: 0.875em;
  }
  td {
    border-block-start: 1px solid var(--wfb-border, ButtonBorder);
  }
  .labelled .hint,
  .labelled .error {
    display: block;
  }
  .col {
    display: none;
  }
  .row-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--wfb-space-4, 1rem);
  }
  .row-actions .open {
    font-weight: inherit;
  }
  .history {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
    justify-items: start;
    padding-block-end: var(--wfb-space-3, 0.75rem);
  }
  .history ol {
    gap: var(--wfb-space-2, 0.5rem);
    width: 100%;
  }
  .history li {
    grid-template-columns: 11rem minmax(0, 1fr);
    padding: 0;
    border: 0;
  }
  .more {
    justify-self: start;
  }

  @container (max-width: 60rem) {
    table,
    tbody,
    tr,
    td {
      display: block;
    }
    thead {
      display: none;
    }
    tr {
      padding-block: var(--wfb-space-3, 0.75rem);
      border-block-start: 1px solid var(--wfb-border, ButtonBorder);
    }
    td {
      padding: var(--wfb-space-1, 0.25rem) 0;
      border: 0;
    }
    .labelled {
      display: grid;
      grid-template-columns: 8rem minmax(0, 1fr);
      gap: var(--wfb-space-2, 0.5rem);
    }
    .col {
      display: block;
      color: var(--wfb-text-muted, inherit);
      font-size: 0.875em;
    }
    .history-row {
      padding-block-start: 0;
      border: 0;
    }
  }
  @container (max-width: 28rem) {
    .history li {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
  }
`;var An={...P,...M},Ht={running:"automatic",waiting_event:"interactive",waiting_timer:"timer",completed:"ok",failed:"error",cancelled:"neutral",rejected:"error"},ye=class extends D{static styles=[V,j,Ft];static properties={status:{reflect:!0},instanceUrl:{attribute:"instance-url"}};#e=new _(this);#t=null;#i=new AbortController;#n=null;#u=null;#l=null;#s=null;#c=0;#o=!1;#a=null;#h=null;#r=new Map;#g=null;#p=null;#f=null;#b=new Set;constructor(){super(),this.status=null,this.instanceUrl=null}get catalog(){return An}get loaded(){return this.#s!==null}async refresh(){this.#p=null,this.#k(),await this.#m(!1)}forget(){this.#s=null,this.#o=!1,this.#a=null,this.#h=null,this.#r=new Map}start(){this.stop(),this.#i=new AbortController,this.#t=this.connect(),this.#g=null,this.#p=null,this.#f=null,this.#d(ve(this.status)),this.refresh()}stop(){this.#t=null,this.#i.abort(),this.#n?.abort(),this.#n=null,this.#u?.abort(),this.#u=null}willUpdate(e){super.willUpdate(e),this.isConnected&&this.hasUpdated&&ve(this.status)!==this.#l&&(this.#d(ve(this.status)),this.#m(!1))}#d(e){e!==this.#l&&(this.#l=e,this.#s=null,this.#o=!1,this.#h=null,this.#p=null,this.#f=null)}#v(e){e!==this.#l&&(this.#d(e),this.status=e,this.emit("wf-instances-change",{status:e}),this.#m(!1))}async#m(e){let t=this.#t;if(t===null)return;this.#n?.abort();let n=this.#n=new AbortController;this.requestUpdate();try{let{instances:i,counts:s}=await t.instances(this.#l,50,e?this.#c:0,n.signal);if(n.signal.aborted)return;let o=e?this.#s??[]:[],a=i.filter(c=>!o.some(u=>u.id===c.id));this.#s=[...o,...a],this.#c=(e?this.#c:0)+i.length,this.#o=i.length===50,this.#a={total:Object.values(s).reduce((c,u)=>c+u,0),running:(s.running??0)+(s.waiting_event??0)+(s.waiting_timer??0)},this.#g=null,e?!this.#o&&a[0]!==void 0&&(this.requestUpdate(),this.moveFocus(`[data-instance="${CSS.escape(a[0].id)}"] [data-history]`)):this.#$()}catch(i){if(n.signal.aborted)return;this.#g={text:this.errorText(b.from(i)),append:e}}this.#n=null,this.requestUpdate()}async#k(){let{signal:e}=this.#i;try{let{definitions:t}=await this.#t?.definitions(e)??{definitions:[]};e.aborted||(this.#r=new Map(t.flatMap(n=>(n.structure?.steps??[]).map(i=>[`${n.id}|${i.name}`,xt(i.kind)]))),this.requestUpdate())}catch{}}#y(e){this.#u?.abort(),this.#h=this.#h?.id===e?null:{id:e,entries:null,error:null},this.requestUpdate(),this.#w()}#$(){this.#h!==null&&!this.#s?.some(e=>e.id===this.#h?.id)&&(this.#h=null),this.#w()}async#w(){let e=this.#t,t=this.#h;if(e===null||t===null)return;this.#u?.abort();let{signal:n}=this.#u=new AbortController;t.error=null,this.requestUpdate();try{let{history:i}=await e.instanceHistory(t.id,n);n.aborted||(t.entries=i)}catch(i){n.aborted||(t.error=this.errorText(b.from(i)))}this.requestUpdate()}async#S(e){if(this.#b.has(e.id))return;let{signal:t}=this.#i;await this.#e.ask({title:this.t("instances.cancel.title"),text:this.t("instances.cancel.text",{id:e.subjectId??e.id}),confirm:this.t("instances.cancel.confirm"),cancel:this.t("instances.cancel.keep")})&&!t.aborted&&await this.#x(e.id)}async#x(e){let t=this.#t,{signal:n}=this.#i;if(t===null||this.#b.has(e))return;this.#b.add(e),this.#p=null,this.#f=null,this.requestUpdate();let i=null;try{await t.cancelInstance(e)}catch(s){i=b.from(s)}this.#b.delete(e),n.aborted||(i===null?this.#f=this.t("instances.cancelled"):this.#p={text:this.errorText(i),retry:i.status===409?null:e},this.requestUpdate()),(i===null||i.status===409)&&(await this.#m(!1),i===null&&!n.aborted&&this.moveFocus(`[data-instance="${CSS.escape(e)}"] [data-history]`,"h2"))}render(){let e=this.#n!==null,t=this.#g,n=this.#p,i=n?.retry??null;return l`
      ${this.renderBanner(t?.text??null,()=>this.#m(t?.append??!1))}
      ${this.renderBanner(n?.text??null,i===null?null:()=>this.#x(i))}
      ${this.#f===null?d:l`<p part="notice" role="status">${this.#f}</p>`}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e?"true":d}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("instances.label")}</h2>
        <div class="bar" part="bar">
          <div class="filters" part="filters" role="group" aria-label=${this.t("instances.filter")}>
            ${[null,...Le].map(s=>this.#A(s))}
          </div>
          <button type="button" part="button" data-refresh @click=${()=>{this.refresh()}}>
            ${this.t("action.refresh")}
          </button>
        </div>
        ${this.#s!==null?this.#T(this.#s):t===null?l`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:d}
      </section>
      ${this.#e.render()}
    `}#A(e){return l`<button
      type="button"
      part="button button-filter"
      data-status=${e??"all"}
      aria-pressed=${e===this.#l?"true":"false"}
      @click=${()=>this.#v(e)}
    >
      ${e===null?this.t("instances.filter.all"):l`<span class="dot" data-kind=${Ht[e]} aria-hidden="true"></span>${this.t(`status.instance.${e}`)}`}
    </button>`}#T(e){return e.length===0?l`<p part="text">
          ${this.t(this.#l===null?"instances.empty":"instances.emptyFiltered")}
        </p>
        ${this.#_()}`:l`<table part="table" role="table" aria-labelledby="title">
        <thead role="rowgroup">
          <tr role="row">
            ${["workflow","subject","step","status","next","updated","history"].map(t=>l`<th role="columnheader" scope="col">${this.t(`instances.col.${t}`)}</th>`)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          ${B(e,t=>t.id,t=>this.#P(t))}
        </tbody>
      </table>
      ${this.#o?l`<button
              type="button"
              class="more"
              part="button button-more"
              data-more
              aria-disabled=${this.#n===null?d:"true"}
              @click=${()=>{this.#n===null&&this.#m(!0)}}
            >
              ${this.t("instances.more")}
            </button>`:d}
      ${this.#_()}`}#_(){return this.#a===null?d:l`<p class="hint" part="hint" role="status">
          ${this.t("instances.footer",this.#a)}
        </p>`}#P(e){let t=this.#h?.id===e.id?this.#h:null,n=`history-${encodeURIComponent(e.id)}`,i=`${e.definitionName} ${e.subjectId??e.id}`,s=this.#r.get(`${e.definitionId}|${e.currentStep}`)??"neutral";return l`<tr role="row" part="row" data-instance=${e.id}>
        ${this.#E("workflow",l`<strong part="name">${e.definitionName}</strong>
            <span class="hint" part="hint">${e.definitionId} · v${e.definitionVersion}</span>`)}
        ${this.#E("subject",l`${e.subjectId??"\u2014"}`)}
        ${this.#E("step",l`<span class="square" data-kind=${s} aria-hidden="true"></span>${e.currentStep}`)}
        ${this.#E("status",l`<span class="pill" part="pill" data-kind=${Ht[e.status]}
              ><span class="dot" aria-hidden="true"></span>${this.t(`status.instance.${e.status}`)}</span
            >
            ${e.status==="failed"&&e.lastError?l`<span class="error" part="error" data-error>${e.lastError}</span>`:d}`)}
        ${this.#E("next",l`${e.wakeAt?this.dateTime(e.wakeAt):"\u2014"}`)}
        ${this.#E("updated",l`${this.dateTime(e.updatedAt)}`)}
        <td role="cell">
          <div class="row-actions" part="actions">
            ${e.status==="waiting_event"&&this.instanceUrl?l`<a
                    class="open"
                    part="link"
                    data-edit
                    href=${Nt(this.instanceUrl,e.id)}
                    aria-label=${`${this.t("instances.edit")}: ${i}`}
                    >${this.t("instances.edit")}</a
                  >`:d}
            <button
              type="button"
              class="link open"
              part="button button-history"
              data-history
              aria-expanded=${t===null?"false":"true"}
              aria-controls=${t===null?d:n}
              aria-label=${`${this.t("instances.history")}: ${i}`}
              @click=${()=>this.#y(e.id)}
            >
              ${this.t("instances.history")}
            </button>
          </div>
        </td>
      </tr>
      ${t===null?d:l`<tr role="row" class="history-row" id=${n}>
              <td role="cell" colspan="7">
                <div class="history" part="history">
                  <h3 part="subtitle">${this.t("instances.history.title")}</h3>
                  ${this.#D(t)}
                  ${At(e)?d:l`<button
                          type="button"
                          class="danger"
                          part="button button-danger"
                          data-cancel-instance
                          aria-disabled=${this.#b.has(e.id)?"true":d}
                          @click=${()=>{this.#S(e)}}
                        >
                          ${this.t("instances.cancel")}
                        </button>`}
                </div>
              </td>
            </tr>`}`}#E(e,t){return l`<td role="cell">
      <div class="labelled">
        <span class="col">${this.t(`instances.col.${e}`)}</span>
        <div>${t}</div>
      </div>
    </td>`}#D({entries:e,error:t}){return t!==null?this.renderBanner(t,()=>this.#w()):e===null?l`<p class="hint" part="hint">${this.t("instances.history.loading")}</p>`:e.length===0?l`<p class="hint" part="hint">${this.t("instances.history.empty")}</p>`:l`<ol part="list">
      ${St(e,(n,i)=>this.t(n,i)).map(n=>l`<li part="item">
            <span class="hint" part="hint">${this.dateTime(n.at)}</span>
            <span class=${n.error?"error":d} part=${n.error?"error":"text"}
              >${n.text}</span
            >
          </li>`)}
    </ol>`}};var we=$`
  .layout {
    display: grid;
    grid-template-columns: minmax(12rem, 1fr) 3fr;
    gap: var(--wfb-space-4, 1rem);
    align-items: start;
  }
  .layout > *,
  .form {
    display: grid;
    gap: var(--wfb-space-4, 1rem);
    min-width: 0;
  }
  .form {
    margin: 0;
  }
  button.link[aria-current='true'] {
    text-decoration: none;
  }
  .pill {
    display: inline-block;
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--_bd, ButtonBorder);
    border-radius: var(--wfb-radius, 0.5rem);
    background: var(--_bg, transparent);
    color: var(--_fg, inherit);
    font-size: 0.875rem;
    font-weight: 400;
  }
  [data-state='active'],
  [data-state='ok'] {
    --_fg: var(--wfb-ok-fg);
    --_bg: var(--wfb-ok-bg);
    --_bd: var(--wfb-ok-bd);
  }
  [data-state='expired'],
  [data-state='error'] {
    --_fg: var(--wfb-err-fg);
    --_bg: var(--wfb-err-bg);
    --_bd: var(--wfb-err-bd);
  }
  .inputs {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
  }
  .note {
    padding: var(--wfb-space-3, 0.75rem);
    border: 1px solid var(--wfb-tim-bd, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    background: var(--wfb-tim-bg, transparent);
    color: var(--wfb-tim-fg, inherit);
  }
  .areas,
  .inline {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .areas button[aria-pressed='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
    font-weight: 600;
  }
  button[data-locked] {
    cursor: not-allowed;
  }
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
    gap: var(--wfb-space-3, 0.75rem);
    align-items: start;
  }
  /* Auf der Höhe der Eingaben, unter ihrer Beschriftung. */
  .row > .remove {
    margin-block-start: 1.6em;
  }
  .remove {
    min-width: 2.75rem;
    padding: 0.5rem;
  }
  .remove svg {
    display: block;
    width: 1.25rem;
    height: 1.25rem;
    margin-inline: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  textarea[rows] {
    height: auto;
  }
  summary {
    padding-block: 0.625rem;
    min-height: 2.75rem;
    cursor: pointer;
  }
  .copy {
    display: flex;
    flex-wrap: wrap;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .copy input {
    flex: 1 1 14rem;
    width: auto;
  }
  @container (max-width: 48rem) {
    .layout,
    .columns,
    .row {
      grid-template-columns: minmax(0, 1fr);
    }
    .row {
      padding-block-end: var(--wfb-space-3, 0.75rem);
      border-block-end: 1px solid var(--wfb-border, ButtonBorder);
    }
    .row > .remove {
      margin: 0;
      justify-self: start;
    }
  }
`;var $e=me(class extends W{constructor(r){if(super(r),r.type!==x.PROPERTY&&r.type!==x.ATTRIBUTE&&r.type!==x.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!wt(r))throw Error("`live` bindings can only contain a single expression")}render(r){return r}update(r,[e]){if(e===y||e===d)return e;let t=r.element,n=r.name;if(r.type===x.PROPERTY){if(e===t[n])return y}else if(r.type===x.BOOLEAN_ATTRIBUTE){if(!!e===t.hasAttribute(n))return y}else if(r.type===x.ATTRIBUTE&&t.getAttribute(n)===e+"")return y;return ge(r),e}});var z=class{constructor(e,t){this.t=e;this.focus=t}t;focus;get readOnly(){return!1}text(e){return this.#e(e,l`<input
        id=${e.id}
        part="input"
        class=${e.mono?"mono":d}
        type=${e.type??"text"}
        min=${e.min??d}
        max=${e.max??d}
        list=${e.list??d}
        maxlength=${e.maxLength??d}
        placeholder=${e.placeholder??d}
        inputmode=${e.inputMode??d}
        autocomplete=${e.type==="password"?"new-password":"off"}
        ?readonly=${this.readOnly||e.readOnly}
        aria-invalid=${e.error?"true":d}
        aria-describedby=${Ee(e)}
        .value=${$e(e.value)}
        @input=${t=>e.set(t.target.value)}
      />`)}area(e){return this.#e(e,l`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":d}
        maxlength=${e.maxLength??d}
        rows=${e.rows??d}
        spellcheck=${e.mono?"false":d}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":d}
        aria-describedby=${Ee(e)}
        .value=${$e(e.value)}
        @input=${t=>e.set(t.target.value)}
      ></textarea>`)}select(e){let t=e.value===""||e.options.some(n=>n.value===e.value);return this.#e(e,l`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":d}
          aria-describedby=${Ee(e)}
          @change=${n=>e.set(n.target.value)}
        >
          ${e.none===void 0?d:l`<option value="">${e.none}</option>`}
          ${e.options.map(n=>l`<option value=${n.value}>${n.label}</option>`)}
          ${t?d:l`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??d}`)}check(e){return l`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??d}
          part="checkbox"
          ?disabled=${this.readOnly}
          aria-describedby=${Ee(e)}
          .checked=${$e(e.checked)}
          @change=${t=>e.set(t.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return l`<p class="hint wide" part="hint">${e}</p>`}add(e,t,n,i){return this.readOnly?d:l`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{n(),this.focus(te(i),te(e))}}
        >
          ${t}
        </button>`}order(e,t,n,i,s){let o=(a,c)=>{let u=this.t(`editor.order.${a}`,{name:i}),h=a==="up"?"down":"up";return l`<button
        type="button"
        class="order"
        part="button button-order"
        id="${e(t)}-${a}"
        aria-label=${u}
        title=${u}
        ?disabled=${c<0||c>=n}
        @click=${()=>{s(c),this.focus(`${te(`${e(c)}-${a}`)}:not([disabled])`,te(`${e(c)}-${h}`))}}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${He`<path d=${a==="up"?"M3 10l5-5 5 5":"M3 6l5 5 5-5"} />`}
        </svg>
      </button>`};return this.readOnly||n<2?d:l`${o("up",t-1)} ${o("down",t+1)}`}remove(e,t,n){return this.readOnly?d:l`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${e}
          @click=${()=>{t(),this.focus(te(n))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${He`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,t){return l`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${t} ${this.#t(e)}
    </div>`}#t(e){return l`${e.error?l`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:d}
    ${e.hint?l`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:d}`}},te=r=>`[id="${CSS.escape(r)}"]`;function Ee(r){return[r.error?`${r.id}-error`:"",r.hint?`${r.id}-hint`:""].filter(e=>e).join(" ")||d}function Se(r){for(let e of r.querySelectorAll("select[data-value]")){let t=e.dataset.value;e.value!==t&&(e.value=t)}}var Ae=$`
  .columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--wfb-space-4, 1rem);
  }
  .wide {
    grid-column: 1 / -1;
  }
  .field {
    align-content: start;
    min-width: 0;
  }
  .box,
  fieldset {
    margin: 0;
    padding: var(--wfb-space-3, 0.75rem);
    border: 1px solid var(--wfb-border, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    min-width: 0;
  }
  .box:not(.columns),
  fieldset:not(.columns) {
    display: grid;
    gap: var(--wfb-space-3, 0.75rem);
  }
  legend {
    padding-inline: var(--wfb-space-1, 0.25rem);
  }
  label.check {
    display: flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    min-height: 2.75rem;
  }
  input[type='checkbox'] {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    accent-color: var(--wfb-primary, auto);
  }
  textarea {
    min-height: 6rem;
    resize: vertical;
  }
  .mono {
    font-family: var(--wfb-font-mono, inherit);
  }
  .add {
    justify-self: start;
  }
  li:has([aria-current='true']) {
    padding-inline-start: var(--wfb-space-2, 0.5rem);
    border-inline-start: 3px solid var(--wfb-primary, Highlight);
  }
`;var G=class{constructor(e,t){this.host=e;this.options=t;e.addController(this)}host;options;#e=null;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#i)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#i),window.removeEventListener("beforeunload",je)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",je):window.removeEventListener("beforeunload",je)}save(e){if(this.#e!==null)return this.#e.then(n=>n&&!this.host.dirty);let t=e().finally(()=>this.#e=null);return this.#e=t,this.track(t)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){return this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected)?!1:!this.host.dirty||this.options.ask()}#i=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:t}=e.detail;this.mayDiscard().then(n=>{if(n){this.options.discard();let{Turbo:i}=globalThis;i?i.visit(t):location.assign(t)}})}};function je(r){r.preventDefault(),r.returnValue=""}var xn=/^[a-z0-9][a-z0-9_-]{0,63}$/;var Bt=["none","bearer","api_key","basic"];function ze(r){return{id:r?.id??"",name:r?.name??"",baseUrl:r?.baseUrl??"https://",authType:r?.authType??"none",authHeader:r?.authHeader??"",secret:"",user:"",password:""}}function ne(r){switch(r.authType){case"none":return"";case"basic":return r.user===""&&r.password===""?"":`${r.user}:${r.password}`;default:return r.secret}}function Ge(r){let e=ne(r);return{id:r.id.trim(),name:r.name.trim(),baseUrl:r.baseUrl.trim(),authType:r.authType,...r.authType==="api_key"?{authHeader:r.authHeader.trim()}:{},...e!==""?{secret:e}:{}}}function Lt(r){let e={};return xn.test(r.id.trim())||(e.id="sources.id.invalid"),r.name.trim()===""&&(e.name="sources.name.missing"),/^https:\/\/[^/\s]+/i.test(r.baseUrl.trim())||(e.baseUrl="sources.connection.https"),r.authType==="api_key"&&r.authHeader.trim()===""&&(e.authHeader="sources.connection.header"),e}var kn=/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/,Tn=/^[A-Za-z_][A-Za-z0-9_]{0,63}$/,_n=/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/,Vt=["GET","POST","PUT","PATCH","DELETE"],ie=["POST","PUT","PATCH"];function qe(r){return{name:r?.name??"",label:r?.label??"",connection:r?.connection??"",method:r?.method??"POST",path:r?.path??"",schema:r?.requestSchema?Pn(r.requestSchema):"",responseFields:(r?.responseFields??[]).map(e=>({name:e.name,path:e.path}))}}function Pn(r){try{return JSON.stringify(JSON.parse(r),null,2)}catch{return r}}function jt(r){let e=ie.includes(r.method);return{name:r.name.trim(),label:r.label.trim(),connection:r.connection,method:r.method,path:r.path.trim(),requestSchema:e&&r.schema.trim()!==""?r.schema.trim():null,responseFields:r.responseFields.filter(t=>t.name.trim()!==""||t.path.trim()!=="").map(t=>({name:t.name.trim(),path:t.path.trim()}))}}function zt(r){let e={},t=r.name.trim();t===""?e.name="sources.name.missing":kn.test(t)||(e.name="sources.model.name"),r.label.trim()===""&&(e.label="sources.name.missing"),r.connection===""&&(e.connection="sources.model.connection");let n=r.path.trim();if((!n.startsWith("/")||/^\/\//.test(n)||/\s/.test(n))&&(e.path="sources.endpoint.pathInvalid"),ie.includes(r.method)&&r.schema.trim()!==""){let s;try{s=JSON.parse(r.schema)}catch{e.requestSchema="sources.endpoint.schemaJson"}!e.requestSchema&&(s===null||typeof s!="object"||Array.isArray(s)||s.type!=="object")&&(e.requestSchema="sources.endpoint.schemaRoot")}let i=new Set;return r.responseFields.forEach((s,o)=>{let a=s.name.trim(),c=s.path.trim();a===""&&c===""||(Tn.test(a)?i.has(a)?e[`responseFields.${o}`]="sources.model.fieldDuplicate":_n.test(c)||(e[`responseFields.${o}`]="sources.model.path"):e[`responseFields.${o}`]="sources.model.fieldName",i.add(a))}),e}function Dn(r,e,t=Date.now()){let n=Math.floor((t-new Date(e).getTime())/6e4);if(!(n>=1))return r("sources.when.now");if(n<60)return r("sources.when.minutes",{n});let i=Math.floor(n/60);return i<24?r("sources.when.hours",{n:i}):r("sources.when.days",{n:Math.floor(i/24)})}function Gt(r,e,t=Date.now()){let n=`sources.audit.${e.action.split(".").at(-1)??e.action}`,i=r(n),s=Array.isArray(e.detail.changed)?e.detail.changed.filter(a=>typeof a=="string"):[],o=r("sources.audit.entry",{action:i!==n?i:r("sources.audit.other",{action:e.action}),actor:e.actor.name||e.actor.id,when:Dn(r,e.at,t)});return s.length>0?o+r("sources.audit.changed",{fields:s.join(", ")}):o}var Rn=5,q=class{constructor(e,t,n){this.host=e;this.draft=t;this.id=n;this.#e=this.key(t)}host;draft;id;saving=!1;errors={};usage=null;#e;#t=null;#i=null;#n=new AbortController;key(e){return JSON.stringify(e)}fieldOf(e){return e}loadUsage(e,t,n){return Promise.resolve(null)}forgetSecrets(){}get dirty(){return this.key(this.draft)!==this.#e}get locked(){return this.usage?.some(e=>e.ids.length>0)??!1}close(){this.#n.abort(),this.forgetSecrets()}loadDetails(){this.#n.abort();let{signal:e}=this.#n=new AbortController,{api:t}=this.host,{id:n}=this;t===null||n===null||(this.#i=null,(async()=>this.loadUsage(t,n,e))().then(i=>{e.aborted||(this.usage=i,this.host.update())},()=>{}),(async()=>t.sourceAudit(this.auditType,n,Rn,e))().then(({entries:i})=>()=>this.#t=i,i=>()=>this.#i=this.host.errorText(b.from(i))).then(i=>{e.aborted||(i(),this.host.update())}))}patch(e){this.draft={...this.draft,...e},this.host.notify(this,null)}async save(){let{api:e}=this.host;if(e===null||this.saving)return!1;let t=Object.entries(this.validate(this.draft));if(t.length>0)return this.reject(Object.fromEntries(t.map(([s,o])=>[s,this.host.t(o)]))),!1;let n=this.draft,i=this.id===null;this.errors={},this.saving=!0,this.host.notify(this,null);try{return this.accept(await this.send(e,n),n),this.host.saved(this,i),!0}catch(s){return this.fail(s),!1}finally{this.saving=!1,this.host.update()}}accept(e,t){let n=this.draftOf(e),i=n[this.idField];this.id=i,this.draft=this.draft===t?n:{...this.draft,[this.idField]:i},this.#e=this.key(n)}fail(e){let t=b.from(e),n=Object.entries(t.fields);t.code==="exists"?this.reject({[this.idField]:this.host.t(`sources.${this.idField}.taken`)}):n.length>0?this.reject(Object.fromEntries(n.map(([i,s])=>[this.fieldOf(i),s.join(" ")]))):this.host.notify(this,{ok:!1,text:this.host.errorText(t)})}reject(e){this.errors=e;let t=Object.entries(e),n=t.filter(([s])=>!this.shows(s)).map(([,s])=>s),i=n.length<t.length?[this.host.t("error.fieldsTitle")]:[];this.host.notify(this,{ok:!1,text:[...i,...n].join(" ")}),this.host.fields.focus('[aria-invalid="true"]')}render(e){let{t}=this.host;return l`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="source-title"
      aria-busy=${this.saving?"true":d}
      @submit=${n=>{n.preventDefault(),this.host.save()}}
    >
      <h3 id="source-title" part="subtitle" tabindex="-1">${this.title()}</h3>
      ${this.renderFields()} ${this.#u()}
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${this.saving?"true":d}
        >
          ${t("action.save")}
        </button>
        ${this.id===null?d:l`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                ?data-locked=${this.locked}
                aria-disabled=${this.locked?"true":d}
                aria-describedby=${this.locked?"source-locked":d}
                @click=${()=>{this.locked||e()}}
              >
                ${t("action.delete")}
              </button>`}
        <span role="status" part="hint" class="hint"
          >${this.dirty?t("state.unsaved"):d}</span
        >
      </div>
      ${this.locked?l`<p id="source-locked" class="hint" part="hint">${t("sources.deleteLocked")}</p>`:d}
      ${this.id===null?d:this.#l()}
    </form>`}get unused(){return null}#u(){if(this.usage===null)return d;let e=this.usage.filter(t=>t.ids.length>0);return l`<div data-usage>
      ${e.length===0&&this.unused!==null?l`<p class="hint" part="hint">${this.unused}</p>`:e.map(t=>l`<p class="inline" part="text">
                  <strong>${t.label}</strong>
                  ${t.ids.map(n=>{let i=this.host.link(t.area,n);return i===null?l`<span class="mono">${n}</span>`:l`<button type="button" class="link mono" part="link" @click=${i}>
                          ${n}
                        </button>`})}
                </p>`)}
    </div>`}#l(){let{t:e,dateTime:t}=this.host;return l`<details part="audit" data-audit>
      <summary part="audit-title">${e("sources.audit")}</summary>
      ${this.#i!==null?this.host.banner(this.#i,()=>this.loadDetails()):this.#t===null?l`<p class="hint" part="hint">${e("runner.loading")}</p>`:this.#t.length===0?l`<p class="hint" part="hint">${e("sources.audit.none")}</p>`:l`<ul part="list">
                  ${this.#t.map(n=>l`<li part="item">
                        <span part="text">${Gt(e,n)}</span>
                        <span class="hint" part="hint">${t(n.at)}</span>
                      </li>`)}
                </ul>`}
    </details>`}};var xe={secret:"",user:"",password:""},re=class extends q{area="connections";auditType="connection";idField="id";#e;#t=!1;#i=null;#n=null;constructor(e,t){super(e,ze(t),t?.id??null),this.#e=t?.secretStored??!1}title(){let{t:e}=this.host;return this.id===null?e("sources.connection.newTitle"):e("sources.connection.label",{id:this.id})}key(e){return JSON.stringify(e.id!==""&&e.id===this.id?{...e,...xe}:e)}draftOf(e){return ze(e)}validate(e){let t=this.id!==null&&this.#t&&ne(e)!=="";return{...Lt(e),...t?{secret:"sources.connection.secretPending"}:{}}}send(e,t){return this.id===null?e.createConnection(Ge(t)):e.updateConnection(this.id,Ge({...t,...xe}))}accept(e,t){super.accept(e,t),this.#e=e.secretStored,this.#n=null,this.forgetSecrets()}remove(e,t){return e.deleteConnection(t)}forgetSecrets(){this.#t=!1,(ne({...this.draft,authType:"basic"})!==""||this.draft.secret!=="")&&(this.draft={...this.draft,...xe}),this.host.update()}async loadUsage(e,t,n){let{models:i,endpoints:s=[]}=await e.connectionUsage(t,n),{t:o}=this.host;return[{label:o("sources.connection.usage",{n:i.length}),area:"models",ids:i},{label:o("sources.connection.usageEndpoints",{n:s.length}),area:"endpoints",ids:s}]}get unused(){return this.host.t("sources.connection.usage.none")}shows(e){return["id","name","baseUrl","authType"].includes(e)||e==="authHeader"&&this.draft.authType==="api_key"||e==="secret"&&this.draft.authType!=="none"&&(this.id===null||this.#t)}patch(e){this.#n=null,super.patch(e)}async#u(){let{api:e,t}=this.host,n=ne(this.draft);if(!(e===null||this.id===null||this.#i!==null)){if(n===""){this.reject({secret:t("sources.connection.secretMissing")});return}this.errors={},this.#i="replace",this.host.notify(this,null);try{this.#e=(await e.replaceSecret(this.id,n)).secretStored,this.#n=null,this.forgetSecrets(),this.host.notify(this,{ok:!0,text:t("sources.connection.replaced")}),this.host.fields.focus("[data-replace]"),this.loadDetails()}catch(i){this.fail(i)}finally{this.#i=null,this.host.update()}}}#l(){this.errors={},this.forgetSecrets(),this.host.notify(this,null),this.host.fields.focus("[data-replace]")}async#s(){let{api:e}=this.host;if(!(e===null||this.id===null||this.#i!==null)){this.#i="test",this.#n=null,this.host.notify(this,null);try{this.#n=await e.testConnection(this.id)}catch(t){this.fail(t)}finally{this.#i=null,this.host.update()}}}renderFields(){let{t:e,fields:t}=this.host,{draft:n,errors:i}=this;return l`<div class="columns">
        ${t.text({id:"connection-id",label:e("sources.id"),hint:e("sources.id.fixed"),error:i.id,value:n.id,mono:!0,readOnly:this.id!==null||this.saving,set:s=>this.patch({id:s})})}
        ${t.text({id:"connection-name",label:e("sources.name"),error:i.name,value:n.name,set:s=>this.patch({name:s})})}
        ${t.text({id:"connection-url",label:e("sources.connection.baseUrl"),hint:e("sources.connection.baseUrl.hint"),error:i.baseUrl,value:n.baseUrl,mono:!0,inputMode:"url",wide:!0,set:s=>this.patch({baseUrl:s})})}
        ${t.select({id:"connection-auth",label:e("sources.connection.auth"),error:i.authType,value:n.authType,options:Bt.map(s=>({value:s,label:e(`sources.connection.auth.${s}`)})),set:s=>this.patch({authType:s,...xe})})}
        ${n.authType==="api_key"?t.text({id:"connection-header",label:e("sources.connection.headerName"),error:i.authHeader,value:n.authHeader,mono:!0,placeholder:"X-Api-Key",set:s=>this.patch({authHeader:s})}):d}
      </div>
      ${n.authType==="none"?d:this.#c()}
      ${this.id===null?d:this.#a()}`}#c(){let{t:e}=this.host,t=this.id===null||this.#t;return l`<fieldset part="group" data-secret>
      <legend part="field-label" class="field-label">
        ${e(`sources.connection.secret.${this.draft.authType}`)}
      </legend>
      ${t?this.#o():l`<div class="inline">
              <span class="pill" part="pill" data-stored data-state=${this.#e?"ok":d}
                >${e(`sources.connection.${this.#e?"stored":"notStored"}`)}</span
              >
              <button
                type="button"
                part="button"
                data-replace
                @click=${()=>{this.#t=!0,this.host.notify(this,null),this.host.fields.focus("[data-secret] input")}}
              >
                ${e("sources.connection.replace")}
              </button>
            </div>`}
      <p class="hint" part="hint">${e("sources.connection.secretHint")}</p>
    </fieldset>`}#o(){let{t:e,fields:t}=this.host,{draft:n,errors:i}=this,s=this.id!==null;return l`<div
        class="columns"
        @keydown=${o=>{s&&o.key==="Enter"&&(o.preventDefault(),this.host.track(this.#u()))}}
      >
        ${n.authType==="basic"?l`${t.text({id:"connection-user",label:e("sources.connection.user"),error:i.secret,value:n.user,set:o=>this.patch({user:o})})}
              ${t.text({id:"connection-password",label:e("sources.connection.password"),type:"password",value:n.password,set:o=>this.patch({password:o})})}`:t.text({id:"connection-secret",label:e(`sources.connection.secret.${n.authType}`),error:i.secret,type:"password",wide:!0,value:n.secret,set:o=>this.patch({secret:o})})}
      </div>
      ${s?l`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                data-replace-apply
                aria-disabled=${this.#i==="replace"?"true":d}
                @click=${()=>this.host.track(this.#u())}
              >
                ${e("sources.connection.replaceApply")}
              </button>
              <button
                type="button"
                part="button"
                data-replace-cancel
                @click=${()=>this.#l()}
              >
                ${e("action.cancel")}
              </button>
            </div>`:d}`}#a(){let{t:e}=this.host,t=this.#n;return l`<div class="inline">
        <button
          type="button"
          part="button"
          data-test
          aria-describedby="connection-test-hint"
          aria-disabled=${this.#i==="test"?"true":d}
          @click=${()=>{this.#s()}}
        >
          ${e("sources.connection.test")}
        </button>
        <span role="status" class="inline"
          >${t===null?d:l`<span
                    class="pill"
                    part="pill"
                    data-test-result
                    data-state=${t.ok?"ok":"error"}
                    >${t.status===null?e("sources.connection.testFailed",{ms:t.durationMs}):e("sources.connection.testResult",{status:t.status,ms:t.durationMs})}</span
                  >
                  ${!t.ok&&t.message?l`<span part="text">${t.message}</span>`:d}`}</span
        >
      </div>
      <p id="connection-test-hint" class="hint" part="hint">
        ${e("sources.connection.testHint")}
      </p>`}};var qt=/^responseFields\.(\d+)\.(name|path)$/,se=class extends q{area="endpoints";auditType="endpoint";idField="name";constructor(e,t){super(e,qe(t),t?.name??null)}title(){let{t:e}=this.host;return this.id===null?e("sources.endpoint.newTitle"):e("sources.endpoint.label",{id:this.id})}draftOf(e){return qe(e)}validate(e){return Object.fromEntries(Object.entries(zt(e)).map(([t,n])=>[/^responseFields\.\d+$/.test(t)?`${t}.${n==="sources.model.path"?"path":"name"}`:t,n]))}send(e,t){let n=jt(t);return this.id===null?e.createEndpoint(n):e.updateEndpoint(this.id,n)}remove(e,t){return e.deleteEndpoint(t)}fieldOf(e){let t=/^responseFields\.(.+)$/.exec(e)?.[1],n=this.draft.responseFields.findIndex(i=>i.name.trim()===t);return t!==void 0&&n>=0?`responseFields.${n}.name`:e}shows(e){return["name","label","connection","method","path","responseFields"].includes(e)||e==="requestSchema"&&ie.includes(this.draft.method)||Number(qt.exec(e)?.[1])<this.draft.responseFields.length}#e(e){e.length!==this.draft.responseFields.length&&(this.errors=Object.fromEntries(Object.entries(this.errors).filter(([t])=>!qt.test(t)))),this.patch({responseFields:e})}renderFields(){let{t:e,fields:t,connections:n}=this.host,{draft:i,errors:s}=this,o=[...i.path.matchAll(/\{([A-Za-z_]\w*)\}/g)].map(a=>a[1]);return l`<div class="columns">
        ${t.text({id:"endpoint-name",label:e("sources.name"),hint:e("sources.id.fixed"),error:s.name,value:i.name,mono:!0,readOnly:this.id!==null||this.saving,set:a=>this.patch({name:a})})}
        ${t.text({id:"endpoint-label",label:e("sources.endpoint.title"),error:s.label,value:i.label,set:a=>this.patch({label:a})})}
        ${t.select({id:"endpoint-connection",label:e("sources.model.connectionLabel"),error:s.connection,value:i.connection,none:e("sources.model.connectionChoose"),options:n.map(a=>({value:a.id,label:`${a.name} (${a.id})`})),set:a=>this.patch({connection:a})})}
        ${t.select({id:"endpoint-method",label:e("sources.endpoint.method"),error:s.method,value:i.method,options:Vt.map(a=>({value:a,label:a})),set:a=>this.patch({method:a})})}
        ${t.text({id:"endpoint-path",label:e("sources.endpoint.path"),hint:o.length>0?e("sources.endpoint.pathParams",{params:o.join(", ")}):e("sources.endpoint.path.hint"),error:s.path,value:i.path,mono:!0,wide:!0,placeholder:"/kunden/{kundeId}/kontakte",set:a=>this.patch({path:a})})}
        ${ie.includes(i.method)?t.area({id:"endpoint-schema",label:e("sources.endpoint.schema"),hint:e("sources.endpoint.schema.hint"),error:s.requestSchema,value:i.schema,mono:!0,rows:14,wide:!0,set:a=>this.patch({schema:a})}):t.hint(e("sources.endpoint.noBody"))}
      </div>
      ${this.#t()}`}#t(){let{t:e,fields:t}=this.host,n=this.draft.responseFields,i=this.errors.responseFields,s=(o,a)=>this.#e(n.map((c,u)=>u===o?{...c,...a}:c));return l`<fieldset part="group" data-response>
      <legend part="field-label" class="field-label">${e("sources.endpoint.response")}</legend>
      ${n.map((o,a)=>l`<div class="row" part="row" data-row=${a}>
            ${t.text({id:`response-${a}-name`,label:e("sources.name"),error:this.errors[`responseFields.${a}.name`],value:o.name,mono:!0,set:c=>s(a,{name:c})})}
            ${t.text({id:`response-${a}-path`,label:e("sources.model.fieldPath"),error:this.errors[`responseFields.${a}.path`],value:o.path,mono:!0,placeholder:"data.id",set:c=>s(a,{path:c})})}
            ${t.remove(e("sources.endpoint.responseRemove",{name:o.name||String(a+1)}),()=>this.#e(n.filter((c,u)=>u!==a)),"response-add")}
          </div>`)}
      ${i?l`<p class="error" part="error">${i}</p>`:d}
      ${t.add("response-add",e("sources.endpoint.responseAdd"),()=>this.#e([...n,{name:"",path:""}]),`response-${n.length}-name`)}
      <p class="hint" part="hint">${e("sources.endpoint.response.hint")}</p>
    </fieldset>`}};var Cn={...P,...M},N={connections:{label:"connections",texts:"connection",async lists(r,e){let{connections:t}=await r.connections(e);return{connections:t,items:t.map(n=>({id:n.id,title:n.name,sub:n.id}))}},load:async(r,e,t,n)=>new re(r,await e.connection(t,n)),create:r=>new re(r,null)},endpoints:{label:"endpoints",texts:"endpoint",hint:"sources.endpoint.listHint",async lists(r,e){let[{endpoints:t},{connections:n}]=await Promise.all([r.endpoints(e),r.connections(e)]),i=t.map(s=>({id:s.name,title:s.label,sub:`${s.method} ${s.path} \xB7 ${s.connection}`}));return{connections:n,items:i}},load:async(r,e,t,n)=>new se(r,await e.endpoint(t,n)),create:r=>new se(r,null)}},Ke=Object.keys(N),ke=r=>Ke.find(e=>e===r)??"connections",Te=class extends D{static styles=[V,j,Ae,we];static properties={area:{reflect:!0},sourceId:{attribute:"source-id",reflect:!0}};#e=new _(this);#t=new G(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("sources.switch.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#d()});#i=null;#n=null;#u=null;#l=null;#s="connections";#c=null;#o=null;#a=null;#h=!1;#r=null;#g=null;#p=null;#f;constructor(){super(),this.area=null,this.sourceId=null;let e=()=>this.#i,t=()=>this.#o?.connections??[],n=(i,s)=>this.t(i,s);this.#f={get api(){return e()},get connections(){return t()},t:n,fields:new z(n,(...i)=>this.moveFocus(...i)),update:()=>this.requestUpdate(),notify:(i,s)=>{i===this.#a&&(this.#p=s,this.requestUpdate())},save:()=>{this.save()},track:i=>this.#t.track(i),saved:(i,s)=>this.#w(i,s),errorText:i=>this.errorText(i),dateTime:i=>this.dateTime(i),banner:(i,s)=>this.renderBanner(i,s),link:(i,s)=>{let o=Ke.find(a=>a===i);return o===void 0?null:()=>{this.#v(o,s,!1,!0)}}}}get catalog(){return Cn}get loaded(){return this.#o!==null}get dirty(){return this.#a?.dirty??!1}save(){return this.#t.save(async()=>await this.#a?.save()??!1)}async refresh(){let e=this.#i;if(e===null)return;this.#n?.abort();let{signal:t}=this.#n=new AbortController;try{let{dataSources:n=!1}=await e.capabilities(t);if(t.aborted||(this.#r=null,this.#l=n,this.requestUpdate(),!n))return;this.#a!==null?this.#a.loadDetails():this.#u===null&&this.#$();let i=await N[this.#s].lists(e,t);if(t.aborted)return;this.#o=i}catch(n){if(t.aborted)return;this.#r=this.errorText(b.from(n))}this.requestUpdate()}forget(){this.#d(),this.#l=null,this.#o=null,this.#p=null}start(){this.stop(),this.#r=null,this.#i=this.connect(),this.dirty||(this.#b(ke(this.area)),this.#c=this.sourceId||null,this.#a=null,this.#g=null),this.refresh()}stop(){this.#i=null,this.#n?.abort(),this.#n=null,this.#u?.abort(),this.#u=null,this.#a?.close()}updated(e){super.updated(e),Se(this.renderRoot),!this.#h&&(ke(this.area)!==this.#s||(this.sourceId||null)!==this.#c)&&this.#v(ke(this.area),this.sourceId||null)}#b(e){e!==this.#s&&(this.#s=e,this.#o=null)}#d(){this.#a?.close(),this.#a=null}async#v(e,t,n=!1,i=!1){let s=this.#c;this.#h=!0;let o=await this.#t.mayDiscard();if(this.#h=!1,!o){this.#m(),(!i||this.#c!==s)&&this.#y();return}i||(e=ke(this.area),t=this.sourceId||null);let a=e!==this.#s;this.#d(),this.#b(e),this.#c=t,this.#p=null,this.#a=n?N[e].create(this.#f):null,this.#m(),i&&this.#y(),a&&(this.#r=null,this.refresh()),await this.#$(),i&&(n||t!==null)&&this.moveFocus("#source-title")}#m(){this.area=this.#s,this.sourceId=this.#c,this.requestUpdate()}#k(){this.#h||(this.#m(),this.#y())}#y(){this.emit("wf-source-change",{area:this.#s,sourceId:this.#c})}async#$(){this.#u?.abort(),this.#u=null,this.#g=null,this.requestUpdate();let e=this.#i,t=this.#c;if(e===null||t===null||this.#l!==!0)return;let{signal:n}=this.#u=new AbortController;try{let i=await N[this.#s].load(this.#f,e,t,n);if(n.aborted)return;this.#a=i,i.loadDetails()}catch(i){if(n.aborted)return;this.#g=this.errorText(b.from(i))}this.requestUpdate()}#w(e,t){e===this.#a&&(this.#p={ok:!0,text:this.t("sources.saved",{id:e.id??""})},t&&(this.#c=e.id,this.#k())),this.refresh()}async#S(e){let t=this.#i,{id:n}=e;if(!(n===null||!await this.#e.ask({title:this.t("sources.delete.title",{id:n}),text:this.t("sources.delete.text"),confirm:this.t("action.delete"),cancel:this.t("action.cancel")})||t===null)){this.#p=null;try{await e.remove(t,n)}catch(s){let o=b.from(s),a=Object.values(o.fields).flat().join(" ");this.#f.notify(e,{ok:!1,text:a||this.errorText(o)});return}e===this.#a&&(this.#d(),this.#c=null,this.#p={ok:!0,text:this.t("sources.deleted",{id:n})},this.#m(),this.#y(),this.moveFocus("h2")),this.refresh()}}render(){return l`
      ${this.renderDiscarded()} ${this.renderBanner(this.#r,()=>this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t("sources.title")}</h2>
        ${this.#l===!0?this.#x():this.#l===null&&this.#r===null?l`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:l`<p part="text" data-unavailable>${this.t("sources.unavailable")}</p>
                  ${this.#l===!1?l`<p class="hint" part="hint">${this.t("sources.unavailable.hint")}</p>`:d}`}
      </section>
      ${this.#e.render()}
    `}#x(){let{texts:e,hint:t}=N[this.#s],n=this.#a;return l`<div class="areas" part="areas" role="group" aria-label=${this.t("sources.area")}>
        ${Ke.map(i=>l`<button
              type="button"
              part="button button-area"
              data-area=${i}
              aria-pressed=${i===this.#s?"true":"false"}
              @click=${()=>{i!==this.#s&&this.#v(i,null,!1,!0)}}
            >
              ${this.t(`sources.area.${N[i].label}`)}
            </button>`)}
      </div>
      <div class="layout" part="layout">
        <div>
          ${this.#A()}
          <button
            type="button"
            class="add"
            part="button button-new"
            data-new
            @click=${()=>{this.#v(this.#s,null,!0,!0)}}
          >
            ${this.t(`sources.${e}.new`)}
          </button>
          ${t===void 0?d:l`<p class="hint" part="hint">${this.t(t)}</p>`}
        </div>
        <div>
          ${this.#T()} ${this.renderBanner(this.#g,()=>this.#$())}
          ${n!==null?n.render(()=>{this.#S(n)}):this.#g!==null?d:l`<p class="hint" part="hint">
                    ${this.t(this.#c===null?"sources.none":"runner.loading")}
                  </p>`}
        </div>
      </div>`}#A(){let e=this.#o?.items;return e===void 0?this.#r===null?l`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:d:e.length===0?l`<p class="hint" part="hint">
        ${this.t(`sources.${N[this.#s].texts}.empty`)}
      </p>`:l`<ul part="list">
      ${B(e,t=>t.id,t=>l`<li part="item">
            <button
              type="button"
              class="link open"
              part="link"
              data-source=${t.id}
              aria-current=${t.id===this.#c?"true":d}
              @click=${()=>{this.#v(this.#s,t.id,!1,!0)}}
            >
              ${t.title}
            </button>
            <span class="hint mono" part="hint">${t.sub}</span>
          </li>`)}
    </ul>`}#T(){return this.#p===null?d:this.#p.ok?l`<p part="notice" role="status">${this.#p.text}</p>`:l`<div class="banner" part="banner" role="alert">${this.#p.text}</div>`}};var In=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;function Ye(r){return{name:r?.name??"",definitionId:r?.definitionId??"",title:r?.title??"",description:r?.description??"",active:r?.active??!1,validUntil:r?.validUntil??"",fixedInputs:{...r?.fixedInputs??{}},urlInputs:[...r?.urlInputs??[]]}}function Kt(r,e,t){let n={...r.fixedInputs};t&&delete n[e];let i=r.urlInputs.filter(s=>s!==e);return{...r,fixedInputs:n,urlInputs:t?[...i,e]:i}}function Zt(r,e,t){let n={...r.fixedInputs};return t===""?(delete n[e],{...r,fixedInputs:n}):(n[e]=t,{...r,fixedInputs:n,urlInputs:r.urlInputs.filter(i=>i!==e)})}function _e(r){let e=Object.keys(r.fixedInputs).sort().map(t=>[t,r.fixedInputs[t]]);return JSON.stringify({...r,fixedInputs:e,urlInputs:[...r.urlInputs].sort()})}function Jt(r,e){let t=s=>e===null||e.includes(s),n={};for(let[s,o]of Object.entries(r.fixedInputs)){let a=o.trim();a!==""&&t(s)&&(n[s]=a)}let i=r.validUntil.trim();return{name:r.name.trim(),definitionId:r.definitionId,title:r.title.trim(),description:r.description.trim(),active:r.active,validUntil:i===""?null:i,fixedInputs:n,urlInputs:r.urlInputs.filter(t)}}function Yt(r,e){let t={},n=r.name.trim();(n.length>64||!In.test(n))&&(t.name="publications.name.invalid"),r.definitionId===""&&(t.definitionId="publications.workflow.missing"),r.validUntil.trim()!==""&&!Un(r.validUntil.trim())&&(t.validUntil="publications.validUntil.invalid");for(let i of e??[]){let s=(r.fixedInputs[i.name]??"").trim()!=="";i.required&&!s&&!r.urlInputs.includes(i.name)&&(t[`inputs.${i.name}`]="publications.inputs.uncovered")}return t}function Xt(r,e){return r.active?r.validUntil!==null&&r.validUntil<e?"expired":"active":"off"}function Qt(r){let e=t=>String(t).padStart(2,"0");return`${r.getFullYear()}-${e(r.getMonth()+1)}-${e(r.getDate())}`}function en(r,e){return e.length===0?null:`${r}?${e.map(t=>`${encodeURIComponent(t)}=\u2026`).join("&")}`}function tn(r){let e=r.definition,t=[];for(let i of Array.isArray(e.inputs)?e.inputs:[]){let s=Ze(i),o=Je(s.name);o!==""&&t.push({name:o,label:Je(s.label)||o,required:s.required===!0,example:Je(s.beispiel)})}let n=Object.entries(Ze(e.steps)).filter(([,i])=>Ze(i).action==="write_data").map(([i])=>i);return{inputs:t,writeSteps:n}}function Un(r){if(!/^\d{4}-\d{2}-\d{2}$/.test(r))return!1;let e=new Date(`${r}T00:00:00Z`);return!Number.isNaN(e.getTime())&&e.toISOString().slice(0,10)===r}function Ze(r){return r!==null&&typeof r=="object"&&!Array.isArray(r)?r:{}}function Je(r){return typeof r=="string"?r.trim():""}var On={...P,...M},Mn=["name","definitionId","title","description","validUntil"],nn=["inputs","fixedInputs","urlInputs"],Pe=class extends D{static styles=[V,j,Ae,we];static properties={publication:{reflect:!0}};#e=new _(this);#t=new G(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("publications.switch.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#r=null});#i=new z((e,t)=>this.t(e,t),(...e)=>this.moveFocus(...e));#n=null;#u=null;#l=null;#s=null;#c=null;#o=null;#a=null;#h=[];#r=null;#g=null;#p=!1;#f=null;#b=null;#d=null;constructor(){super(),this.publication=null}get catalog(){return On}get loaded(){return this.#a!==null}get dirty(){return this.#r!==null&&_e(this.#r.draft)!==this.#r.savedKey}async refresh(){let e=this.#n;if(e===null)return;this.#u?.abort();let{signal:t}=this.#u=new AbortController;try{let{publications:n=!1}=await e.capabilities(t);if(t.aborted||(this.#f=null,this.#c=n,this.requestUpdate(),!n))return;this.#r===null&&this.#l===null&&this.#$();let[{publications:i},{definitions:s}]=await Promise.all([e.publications(t),e.definitions(t)]);if(t.aborted)return;this.#a=i,this.#h=s,this.#r!==null&&this.#w(this.#r)}catch(n){if(t.aborted)return;this.#f=this.errorText(b.from(n))}this.requestUpdate()}forget(){this.#r=null,this.#c=null,this.#a=null,this.#h=[],this.#d=null}start(){this.stop(),this.#f=null,this.#n=this.connect(),this.dirty||(this.#o=this.publication||null,this.#r=null,this.#b=null),this.refresh()}stop(){this.#n=null,this.#u?.abort(),this.#u=null,this.#l?.abort(),this.#l=null,this.#s?.abort(),this.#s=null}updated(e){super.updated(e),Se(this.renderRoot),!this.#p&&(this.publication||null)!==this.#o&&this.#v(this.publication||null)}async#v(e,t=!1,n=!1){let i=this.#o;this.#p=!0;let s=await this.#t.mayDiscard();if(this.#p=!1,!s){this.#m(),(!n||this.#o!==i)&&this.#y();return}n||(e=this.publication||null),this.#o=e,this.#d=null,this.#r=t?rn(null):null,this.#m(),n&&this.#y(),await this.#$(),n&&(t||e!==null)&&this.moveFocus("#publication-title")}#m(){this.publication=this.#o,this.requestUpdate()}#k(){this.#p||(this.#m(),this.#y())}#y(){this.emit("wf-publication-change",{publication:this.#o})}async#$(){this.#l?.abort(),this.#l=null,this.#b=null,this.requestUpdate();let e=this.#n,t=this.#o;if(e===null||t===null||this.#c!==!0)return;let{signal:n}=this.#l=new AbortController;try{let i=await e.publication(t,n);if(n.aborted)return;this.#r=rn(i),this.#w(this.#r)}catch(i){if(n.aborted)return;this.#b=this.errorText(b.from(i))}this.requestUpdate()}#w(e){this.#s?.abort();let t=this.#n,n=e.draft.definitionId,i=this.#h.find(a=>a.id===n)?.version;if(e.factsError=null,this.requestUpdate(),t===null||i===void 0)return;let{signal:s}=this.#s=new AbortController,o=a=>{s.aborted||(Object.assign(e,a),this.requestUpdate())};(async()=>t.definitionVersion(n,i,s))().then(a=>o({facts:tn(a)}),a=>o({factsError:this.errorText(b.from(a))}))}#S(e,t){let n=t.definitionId!==e.draft.definitionId;e.draft=t,this.#d=null,n&&(e.facts=null,this.#w(e)),this.requestUpdate()}save(){return this.#t.save(()=>this.#x())}async#x(){let e=this.#n,t=this.#r;if(e===null||t===null||this.#g!==null)return!1;let n=t.draft,i=t.facts?.inputs??null,s={};for(let[c,u]of Object.entries(Yt(n,i)))s[c]=this.t(u);if(this.renderRoot.querySelector("#publication-valid-until")?.validity.badInput&&(s.validUntil=this.t("publications.validUntil.invalid")),Object.keys(s).length>0)return this.#A(t,s),!1;t.errors={},this.#g=t,this.#d=null,this.requestUpdate();let a=Jt(n,i?.map(c=>c.name)??null);try{let c=await(t.saved===null?e.createPublication(a):e.updatePublication(t.saved.name,a)),u=t.saved===null,h=Ye(c);return t.draft=t.draft===n?h:{...t.draft,name:c.name},t.savedKey=_e(h),t.saved=c,this.#r===t&&(this.#d={ok:!0,text:this.t("publications.saved",{name:c.name})},u&&(this.#o=c.name,this.#k())),this.refresh(),!0}catch(c){let u=b.from(c),h=Object.entries(u.fields).map(([p,g])=>[p,g.join(" ")]);return u.code==="exists"?this.#A(t,{name:this.t("publications.name.taken")}):h.length>0?this.#A(t,Object.fromEntries(h)):this.#r===t&&(this.#d={ok:!1,text:this.errorText(u)}),!1}finally{this.#g=null,this.requestUpdate()}}#A(e,t){if(e.errors=t,this.#r===e){let n=s=>Mn.includes(s)||e.facts!==null&&(nn.includes(s)||e.facts.inputs.some(o=>s===`inputs.${o.name}`)),i=Object.entries(t).filter(([s])=>!n(s));this.#d={ok:!1,text:[this.t("error.fieldsTitle"),...i.map(([,s])=>s)].join(" ")},this.requestUpdate(),this.moveFocus('[aria-invalid="true"]')}}async#T(e,{name:t}){let n=this.#n;if(!(!await this.#e.ask({title:this.t("publications.delete.title",{name:t}),text:this.t("publications.delete.text"),confirm:this.t("action.delete"),cancel:this.t("action.cancel")})||n===null)){this.#d=null;try{await n.deletePublication(t)}catch(s){this.#r===e&&(this.#d={ok:!1,text:this.errorText(b.from(s))},this.requestUpdate());return}this.#r===e&&(this.#r=null,this.#o=null,this.#d={ok:!0,text:this.t("publications.deleted",{name:t})},this.#m(),this.#y(),this.moveFocus("h2")),this.refresh()}}async#_(e){try{await navigator.clipboard.writeText(e),this.#d={ok:!0,text:this.t("publications.url.copied")},this.requestUpdate()}catch{this.renderRoot.querySelector("#publication-url")?.select()}}render(){return l`
      ${this.renderDiscarded()} ${this.renderBanner(this.#f,()=>this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t("publications.label")}</h2>
        ${this.#c===!0?this.#P():this.#c===null&&this.#f===null?l`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:l`<p part="text" data-unavailable>${this.t("publications.unavailable")}</p>
                  ${this.#c===!1?l`<p class="hint" part="hint">
                          ${this.t("publications.unavailable.hint")}
                        </p>`:d}`}
      </section>
      ${this.#e.render()}
    `}#P(){let e=this.#a;return l`<div class="layout" part="layout">
      <div>
        ${e===null?this.#f===null?l`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:d:e.length===0?l`<p class="hint" part="hint">${this.t("publications.empty")}</p>`:l`<ul part="list">
                  ${B(e,t=>t.name,t=>this.#D(t))}
                </ul>`}
        <button
          type="button"
          class="add"
          part="button button-new"
          data-new
          @click=${()=>{this.#v(null,!0,!0)}}
        >
          ${this.t("publications.new")}
        </button>
      </div>
      <div>
        ${this.#E()} ${this.renderBanner(this.#b,()=>this.#$())}
        ${this.#r!==null?this.#C(this.#r):this.#b!==null?d:l`<p class="hint" part="hint">
                  ${this.t(this.#o===null?"publications.none":"runner.loading")}
                </p>`}
      </div>
    </div>`}#E(){return this.#d===null?d:this.#d.ok?l`<p part="notice" role="status">${this.#d.text}</p>`:l`<div class="banner" part="banner" role="alert">${this.#d.text}</div>`}#D(e){let t=Xt(e,Qt(new Date));return l`<li part="item">
      <button
        type="button"
        class="link open"
        part="link"
        data-publication=${e.name}
        aria-current=${e.name===this.#o?"true":d}
        @click=${()=>{this.#v(e.name,!1,!0)}}
      >
        ${e.name}
      </button>
      <span class="hint" part="hint">${this.#R(e.definitionId)}</span>
      <span class="hint" part="hint">
        <span class="pill" part="pill" data-state=${t}
          >${this.t(`publications.status.${t}`)}</span
        >
        ${this.t("publications.starts",{n:e.starts})}
      </span>
    </li>`}#R(e){return this.#h.find(t=>t.id===e)?.name||e}#C(e){let{draft:t,saved:n,errors:i}=e,s=this.#i,o=this.#g===e,a=c=>this.#S(e,{...e.draft,...c});return l`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="publication-title"
      aria-busy=${o?"true":d}
      @submit=${c=>{c.preventDefault(),this.save()}}
    >
      <h3 id="publication-title" part="subtitle" tabindex="-1">
        ${n===null?this.t("publications.newTitle"):this.t("publications.form",{name:n.name})}
      </h3>
      <div class="columns">
        ${s.text({id:"publication-name",label:this.t("publications.name"),hint:this.t("publications.name.hint"),error:i.name,value:t.name,mono:!0,readOnly:n!==null||o,set:c=>a({name:c})})}
        ${s.select({id:"publication-workflow",label:this.t("publications.workflow"),error:i.definitionId,value:t.definitionId,none:this.t("publications.workflow.choose"),options:this.#h.filter(c=>c.status==="active"||c.id===t.definitionId).map(c=>({value:c.id,label:c.name||c.id})),set:c=>a({definitionId:c})})}
        ${s.text({id:"publication-heading",label:this.t("publications.title"),hint:this.t("publications.title.hint"),error:i.title,value:t.title,wide:!0,set:c=>a({title:c})})}
        ${s.area({id:"publication-description",label:this.t("publications.description"),error:i.description,value:t.description,wide:!0,set:c=>a({description:c})})}
        ${s.check({id:"publication-active",label:this.t("publications.active"),role:"switch",checked:t.active,set:c=>a({active:c})})}
        ${s.text({id:"publication-valid-until",label:this.t("publications.validUntil"),hint:this.t("publications.validUntil.hint"),error:i.validUntil,type:"date",value:t.validUntil,set:c=>a({validUntil:c})})}
      </div>
      ${this.#I(e)}
      <div class="field" part="field">${this.#O(e)}</div>
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${o?"true":d}
        >
          ${this.t("action.save")}
        </button>
        ${n===null?d:l`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                @click=${()=>{this.#T(e,n)}}
              >
                ${this.t("action.delete")}
              </button>`}
        <span role="status" part="hint" class="hint"
          >${this.dirty?this.t("state.unsaved"):d}</span
        >
      </div>
    </form>`}#I(e){let{facts:t,errors:n}=e;if(t===null)return this.renderBanner(e.factsError,()=>this.#w(e));let i=nn.flatMap(s=>n[s]??[]).join(" ");return l`<div class="inputs" part="inputs" role="group" aria-labelledby="inputs-title">
        <h4 id="inputs-title" part="subtitle">${this.t("publications.inputs")}</h4>
        ${t.inputs.length===0?l`<p class="hint" part="hint">${this.t("publications.inputs.none")}</p>`:t.inputs.map((s,o)=>this.#U(e,s,o))}
        ${i===""?d:l`<p class="error" part="error">${i}</p>`}
      </div>
      ${t.writeSteps.length===0?d:l`<p class="note" part="note" data-writes>
              ${this.t("publications.writes",{steps:t.writeSteps.join(", ")})}
            </p>`}`}#U(e,t,n){let i=this.#i;return l`<fieldset class="columns" part="group" data-input=${t.name}>
      <legend part="field-label">
        ${t.label} <span class="hint mono" part="hint">${t.name}</span>
        ${t.required?l`<span class="pill" part="pill">${this.t("publications.inputs.required")}</span>`:d}
      </legend>
      ${i.text({id:`input-${n}-fixed`,label:this.t("publications.inputs.fixed"),error:e.errors[`inputs.${t.name}`],value:e.draft.fixedInputs[t.name]??"",placeholder:t.example,set:s=>this.#S(e,Zt(e.draft,t.name,s))})}
      ${i.check({id:`input-${n}-url`,label:this.t("publications.inputs.fromUrl"),checked:e.draft.urlInputs.includes(t.name),set:s=>this.#S(e,Kt(e.draft,t.name,s))})}
    </fieldset>`}#O({saved:e,draft:t}){if(e===null)return l`<span class="field-label" part="field-label">${this.t("publications.url")}</span>
        <p class="hint" part="hint">${this.t("publications.url.pending")}</p>`;let n=en(e.url,t.urlInputs);return l`<label class="field-label" part="field-label" for="publication-url"
        >${this.t("publications.url")}</label
      >
      <div class="copy">
        <input id="publication-url" class="mono" part="input" readonly .value=${e.url} />
        <button type="button" part="button" data-copy @click=${()=>{this.#_(e.url)}}>
          ${this.t("publications.url.copy")}
        </button>
      </div>
      ${n===null?d:l`<p class="hint" part="hint" data-example>
              ${this.t("publications.url.example",{url:n})}
            </p>`}`}};function rn(r){let e=Ye(r);return{saved:r,savedKey:_e(e),draft:e,facts:null,factsError:null,errors:{}}}var Nn={"wf-instances":ye,"wf-publication-manager":Pe,"wf-source-manager":Te};for(let[r,e]of Object.entries(Nn))customElements.get(r)||customElements.define(r,e);export{M as MESSAGES_ADMIN,b as WfApiError,ye as WfInstances,Pe as WfPublicationManager,Te as WfSourceManager,Sn as configureWorkflowElements};
/*! Bundled license information:

@lit/reactive-element/css-tag.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

@lit/reactive-element/reactive-element.js:
lit-html/lit-html.js:
lit-element/lit-element.js:
lit-html/directive.js:
lit-html/directives/repeat.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/is-server.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)

lit-html/directive-helpers.js:
lit-html/directives/live.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
