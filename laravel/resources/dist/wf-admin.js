var ce=globalThis,ue=ce.ShadowRoot&&(ce.ShadyCSS===void 0||ce.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Fe=Symbol(),ht=new WeakMap,J=class{constructor(e,t,r){if(this._$cssResult$=!0,r!==Fe)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(ue&&e===void 0){let r=t!==void 0&&t.length===1;r&&(e=ht.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),r&&ht.set(t,e))}return e}toString(){return this.cssText}},ft=n=>new J(typeof n=="string"?n:n+"",void 0,Fe),$=(n,...e)=>{let t=n.length===1?n[0]:e.reduce((r,i,s)=>r+(o=>{if(o._$cssResult$===!0)return o.cssText;if(typeof o=="number")return o;throw Error("Value passed to 'css' function must be a 'css' function result: "+o+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+n[s+1],n[0]);return new J(t,n,Fe)},mt=(n,e)=>{if(ue)n.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let r=document.createElement("style"),i=ce.litNonce;i!==void 0&&r.setAttribute("nonce",i),r.textContent=t.cssText,n.appendChild(r)}},We=ue?n=>n:n=>n instanceof CSSStyleSheet?(e=>{let t="";for(let r of e.cssRules)t+=r.cssText;return ft(t)})(n):n;var{is:Ir,defineProperty:Cr,getOwnPropertyDescriptor:Mr,getOwnPropertyNames:Ur,getOwnPropertySymbols:Or,getPrototypeOf:Nr}=Object,pe=globalThis,gt=pe.trustedTypes,Fr=gt?gt.emptyScript:"",Wr=pe.reactiveElementPolyfillSupport,Y=(n,e)=>n,He={toAttribute(n,e){switch(e){case Boolean:n=n?Fr:null;break;case Object:case Array:n=n==null?n:JSON.stringify(n)}return n},fromAttribute(n,e){let t=n;switch(e){case Boolean:t=n!==null;break;case Number:t=n===null?null:Number(n);break;case Object:case Array:try{t=JSON.parse(n)}catch{t=null}}return t}},vt=(n,e)=>!Ir(n,e),bt={attribute:!0,type:String,converter:He,reflect:!1,useDefault:!1,hasChanged:vt};Symbol.metadata??=Symbol("metadata"),pe.litPropertyMetadata??=new WeakMap;var A=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=bt){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let r=Symbol(),i=this.getPropertyDescriptor(e,r,t);i!==void 0&&Cr(this.prototype,e,i)}}static getPropertyDescriptor(e,t,r){let{get:i,set:s}=Mr(this.prototype,e)??{get(){return this[t]},set(o){this[t]=o}};return{get:i,set(o){let a=i?.call(this);s?.call(this,o),this.requestUpdate(e,a,r)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??bt}static _$Ei(){if(this.hasOwnProperty(Y("elementProperties")))return;let e=Nr(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Y("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Y("properties"))){let t=this.properties,r=[...Ur(t),...Or(t)];for(let i of r)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[r,i]of t)this.elementProperties.set(r,i)}this._$Eh=new Map;for(let[t,r]of this.elementProperties){let i=this._$Eu(t,r);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let r=new Set(e.flat(1/0).reverse());for(let i of r)t.unshift(We(i))}else e!==void 0&&t.push(We(e));return t}static _$Eu(e,t){let r=t.attribute;return r===!1?void 0:typeof r=="string"?r:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let r of t.keys())this.hasOwnProperty(r)&&(e.set(r,this[r]),delete this[r]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return mt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,r){this._$AK(e,r)}_$ET(e,t){let r=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,r);if(i!==void 0&&r.reflect===!0){let s=(r.converter?.toAttribute!==void 0?r.converter:He).toAttribute(t,r.type);this._$Em=e,s==null?this.removeAttribute(i):this.setAttribute(i,s),this._$Em=null}}_$AK(e,t){let r=this.constructor,i=r._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let s=r.getPropertyOptions(i),o=typeof s.converter=="function"?{fromAttribute:s.converter}:s.converter?.fromAttribute!==void 0?s.converter:He;this._$Em=i;let a=o.fromAttribute(t,s.type);this[i]=a??this._$Ej?.get(i)??a,this._$Em=null}}requestUpdate(e,t,r,i=!1,s){if(e!==void 0){let o=this.constructor;if(i===!1&&(s=this[e]),r??=o.getPropertyOptions(e),!((r.hasChanged??vt)(s,t)||r.useDefault&&r.reflect&&s===this._$Ej?.get(e)&&!this.hasAttribute(o._$Eu(e,r))))return;this.C(e,t,r)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:r,reflect:i,wrapped:s},o){r&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,o??t??this[e]),s!==!0||o!==void 0)||(this._$AL.has(e)||(this.hasUpdated||r||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,s]of this._$Ep)this[i]=s;this._$Ep=void 0}let r=this.constructor.elementProperties;if(r.size>0)for(let[i,s]of r){let{wrapped:o}=s,a=this[i];o!==!0||this._$AL.has(i)||a===void 0||this.C(i,void 0,s,a)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(r=>r.hostUpdate?.()),this.update(t)):this._$EM()}catch(r){throw e=!1,this._$EM(),r}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};A.elementStyles=[],A.shadowRootOptions={mode:"open"},A[Y("elementProperties")]=new Map,A[Y("finalized")]=new Map,Wr?.({ReactiveElement:A}),(pe.reactiveElementVersions??=[]).push("2.1.2");var Le=globalThis,yt=n=>n,he=Le.trustedTypes,wt=he?he.createPolicy("lit-html",{createHTML:n=>n}):void 0,Ve="$lit$",x=`lit$${Math.random().toFixed(9).slice(2)}$`,je="?"+x,Hr=`<${je}>`,N=document,Q=()=>N.createComment(""),ee=n=>n===null||typeof n!="object"&&typeof n!="function",ze=Array.isArray,xt=n=>ze(n)||typeof n?.[Symbol.iterator]=="function",Be=`[ 	
\f\r]`,X=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,$t=/-->/g,St=/>/g,U=RegExp(`>|${Be}(?:([^\\s"'>=/]+)(${Be}*=${Be}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Et=/'/g,kt=/"/g,Tt=/^(?:script|style|textarea|title)$/i,Ge=n=>(e,...t)=>({_$litType$:n,strings:e,values:t}),d=Ge(1),qe=Ge(2),$i=Ge(3),w=Symbol.for("lit-noChange"),c=Symbol.for("lit-nothing"),At=new WeakMap,O=N.createTreeWalker(N,129);function Pt(n,e){if(!ze(n)||!n.hasOwnProperty("raw"))throw Error("invalid template strings array");return wt!==void 0?wt.createHTML(e):e}var Dt=(n,e)=>{let t=n.length-1,r=[],i,s=e===2?"<svg>":e===3?"<math>":"",o=X;for(let a=0;a<t;a++){let l=n[a],u,p,h=-1,m=0;for(;m<l.length&&(o.lastIndex=m,p=o.exec(l),p!==null);)m=o.lastIndex,o===X?p[1]==="!--"?o=$t:p[1]!==void 0?o=St:p[2]!==void 0?(Tt.test(p[2])&&(i=RegExp("</"+p[2],"g")),o=U):p[3]!==void 0&&(o=U):o===U?p[0]===">"?(o=i??X,h=-1):p[1]===void 0?h=-2:(h=o.lastIndex-p[2].length,u=p[1],o=p[3]===void 0?U:p[3]==='"'?kt:Et):o===kt||o===Et?o=U:o===$t||o===St?o=X:(o=U,i=void 0);let g=o===U&&n[a+1].startsWith("/>")?" ":"";s+=o===X?l+Hr:h>=0?(r.push(u),l.slice(0,h)+Ve+l.slice(h)+x+g):l+x+(h===-2?a:g)}return[Pt(n,s+(n[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),r]},te=class n{constructor({strings:e,_$litType$:t},r){let i;this.parts=[];let s=0,o=0,a=e.length-1,l=this.parts,[u,p]=Dt(e,t);if(this.el=n.createElement(u,r),O.currentNode=this.el.content,t===2||t===3){let h=this.el.content.firstChild;h.replaceWith(...h.childNodes)}for(;(i=O.nextNode())!==null&&l.length<a;){if(i.nodeType===1){if(i.hasAttributes())for(let h of i.getAttributeNames())if(h.endsWith(Ve)){let m=p[o++],g=i.getAttribute(h).split(x),v=/([.?@])?(.*)/.exec(m);l.push({type:1,index:s,name:v[2],strings:g,ctor:v[1]==="."?me:v[1]==="?"?ge:v[1]==="@"?be:W}),i.removeAttribute(h)}else h.startsWith(x)&&(l.push({type:6,index:s}),i.removeAttribute(h));if(Tt.test(i.tagName)){let h=i.textContent.split(x),m=h.length-1;if(m>0){i.textContent=he?he.emptyScript:"";for(let g=0;g<m;g++)i.append(h[g],Q()),O.nextNode(),l.push({type:2,index:++s});i.append(h[m],Q())}}}else if(i.nodeType===8)if(i.data===je)l.push({type:2,index:s});else{let h=-1;for(;(h=i.data.indexOf(x,h+1))!==-1;)l.push({type:7,index:s}),h+=x.length-1}s++}}static createElement(e,t){let r=N.createElement("template");return r.innerHTML=e,r}};function F(n,e,t=n,r){if(e===w)return e;let i=r!==void 0?t._$Co?.[r]:t._$Cl,s=ee(e)?void 0:e._$litDirective$;return i?.constructor!==s&&(i?._$AO?.(!1),s===void 0?i=void 0:(i=new s(n),i._$AT(n,t,r)),r!==void 0?(t._$Co??=[])[r]=i:t._$Cl=i),i!==void 0&&(e=F(n,i._$AS(n,e.values),i,r)),e}var fe=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:r}=this._$AD,i=(e?.creationScope??N).importNode(t,!0);O.currentNode=i;let s=O.nextNode(),o=0,a=0,l=r[0];for(;l!==void 0;){if(o===l.index){let u;l.type===2?u=new H(s,s.nextSibling,this,e):l.type===1?u=new l.ctor(s,l.name,l.strings,this,e):l.type===6&&(u=new ve(s,this,e)),this._$AV.push(u),l=r[++a]}o!==l?.index&&(s=O.nextNode(),o++)}return O.currentNode=N,i}p(e){let t=0;for(let r of this._$AV)r!==void 0&&(r.strings!==void 0?(r._$AI(e,r,t),t+=r.strings.length-2):r._$AI(e[t])),t++}},H=class n{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,r,i){this.type=2,this._$AH=c,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=r,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=F(this,e,t),ee(e)?e===c||e==null||e===""?(this._$AH!==c&&this._$AR(),this._$AH=c):e!==this._$AH&&e!==w&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):xt(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==c&&ee(this._$AH)?this._$AA.nextSibling.data=e:this.T(N.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:r}=e,i=typeof r=="number"?this._$AC(e):(r.el===void 0&&(r.el=te.createElement(Pt(r.h,r.h[0]),this.options)),r);if(this._$AH?._$AD===i)this._$AH.p(t);else{let s=new fe(i,this),o=s.u(this.options);s.p(t),this.T(o),this._$AH=s}}_$AC(e){let t=At.get(e.strings);return t===void 0&&At.set(e.strings,t=new te(e)),t}k(e){ze(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,r,i=0;for(let s of e)i===t.length?t.push(r=new n(this.O(Q()),this.O(Q()),this,this.options)):r=t[i],r._$AI(s),i++;i<t.length&&(this._$AR(r&&r._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let r=yt(e).nextSibling;yt(e).remove(),e=r}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},W=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,r,i,s){this.type=1,this._$AH=c,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=s,r.length>2||r[0]!==""||r[1]!==""?(this._$AH=Array(r.length-1).fill(new String),this.strings=r):this._$AH=c}_$AI(e,t=this,r,i){let s=this.strings,o=!1;if(s===void 0)e=F(this,e,t,0),o=!ee(e)||e!==this._$AH&&e!==w,o&&(this._$AH=e);else{let a=e,l,u;for(e=s[0],l=0;l<s.length-1;l++)u=F(this,a[r+l],t,l),u===w&&(u=this._$AH[l]),o||=!ee(u)||u!==this._$AH[l],u===c?e=c:e!==c&&(e+=(u??"")+s[l+1]),this._$AH[l]=u}o&&!i&&this.j(e)}j(e){e===c?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},me=class extends W{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===c?void 0:e}},ge=class extends W{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==c)}},be=class extends W{constructor(e,t,r,i,s){super(e,t,r,i,s),this.type=5}_$AI(e,t=this){if((e=F(this,e,t,0)??c)===w)return;let r=this._$AH,i=e===c&&r!==c||e.capture!==r.capture||e.once!==r.once||e.passive!==r.passive,s=e!==c&&(r===c||i);i&&this.element.removeEventListener(this.name,this,r),s&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},ve=class{constructor(e,t,r){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=r}get _$AU(){return this._$AM._$AU}_$AI(e){F(this,e)}},_t={M:Ve,P:x,A:je,C:1,L:Dt,R:fe,D:xt,V:F,I:H,H:W,N:ge,U:be,B:me,F:ve},Br=Le.litHtmlPolyfillSupport;Br?.(te,H),(Le.litHtmlVersions??=[]).push("3.3.3");var Rt=(n,e,t)=>{let r=t?.renderBefore??e,i=r._$litPart$;if(i===void 0){let s=t?.renderBefore??null;r._$litPart$=i=new H(e.insertBefore(Q(),s),s,void 0,t??{})}return i._$AI(n),i};var Ke=globalThis,D=class extends A{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Rt(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return w}};D._$litElement$=!0,D.finalized=!0,Ke.litElementHydrateSupport?.({LitElement:D});var Lr=Ke.litElementPolyfillSupport;Lr?.({LitElement:D});(Ke.litElementVersions??=[]).push("4.2.2");var T={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ye=n=>(...e)=>({_$litDirective$:n,values:e}),B=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,r){this._$Ct=e,this._$AM=t,this._$Ci=r}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:Vr}=_t,It=n=>n;var Mt=n=>n.strings===void 0,Ct=()=>document.createComment(""),L=(n,e,t)=>{let r=n._$AA.parentNode,i=e===void 0?n._$AB:e._$AA;if(t===void 0){let s=r.insertBefore(Ct(),i),o=r.insertBefore(Ct(),i);t=new Vr(s,o,n,n.options)}else{let s=t._$AB.nextSibling,o=t._$AM,a=o!==n;if(a){let l;t._$AQ?.(n),t._$AM=n,t._$AP!==void 0&&(l=n._$AU)!==o._$AU&&t._$AP(l)}if(s!==i||a){let l=t._$AA;for(;l!==s;){let u=It(l).nextSibling;It(r).insertBefore(l,i),l=u}}}return t},_=(n,e,t=n)=>(n._$AI(e,t),n),jr={},we=(n,e=jr)=>n._$AH=e,Ut=n=>n._$AH,$e=n=>{n._$AR(),n._$AA.remove()};var Ot=(n,e,t)=>{let r=new Map;for(let i=e;i<=t;i++)r.set(n[i],i);return r},V=ye(class extends B{constructor(n){if(super(n),n.type!==T.CHILD)throw Error("repeat() can only be used in text expressions")}dt(n,e,t){let r;t===void 0?t=e:e!==void 0&&(r=e);let i=[],s=[],o=0;for(let a of n)i[o]=r?r(a,o):o,s[o]=t(a,o),o++;return{values:s,keys:i}}render(n,e,t){return this.dt(n,e,t).values}update(n,[e,t,r]){let i=Ut(n),{values:s,keys:o}=this.dt(e,t,r);if(!Array.isArray(i))return this.ut=o,s;let a=this.ut??=[],l=[],u,p,h=0,m=i.length-1,g=0,v=s.length-1;for(;h<=m&&g<=v;)if(i[h]===null)h++;else if(i[m]===null)m--;else if(a[h]===o[g])l[g]=_(i[h],s[g]),h++,g++;else if(a[m]===o[v])l[v]=_(i[m],s[v]),m--,v--;else if(a[h]===o[v])l[v]=_(i[h],s[v]),L(n,l[v+1],i[h]),h++,v--;else if(a[m]===o[g])l[g]=_(i[m],s[g]),L(n,i[h],i[m]),m--,g++;else if(u===void 0&&(u=Ot(o,g,v),p=Ot(a,h,m)),u.has(a[h]))if(u.has(a[m])){let k=p.get(o[g]),Ne=k!==void 0?i[k]:null;if(Ne===null){let pt=L(n,i[h]);_(pt,s[g]),l[g]=pt}else l[g]=_(Ne,s[g]),L(n,i[h],Ne),i[k]=null;g++}else $e(i[m]),m--;else $e(i[h]),h++;for(;g<=v;){let k=L(n,l[v+1]);_(k,s[g]),l[g++]=k}for(;h<=m;){let k=i[h++];k!==null&&$e(k)}return this.ut=o,we(n,l),w}});function re(n){return Array.isArray(n)?n.filter(e=>typeof e=="string").join(", "):""}function y(n){return typeof n=="string"||typeof n=="number"?String(n):""}function Nt(n,e){let t=[];for(let r=0;r<n.length;r++){let i=n[r],s=i.detail,o=i.step??"",a=(l,u={},p=!1)=>{t.push({at:i.at,text:e(l,{step:o,...u}),error:p})};switch(i.kind){case"action":{let l=n[r+1];l?.kind==="transition"&&l.step===i.step?(a("history.actionTo",{to:y(l.detail.to),keys:re(s.resultKeys)}),r++):a("history.action",{keys:re(s.resultKeys)});break}case"start":a("history.start",{keys:re(s.contextKeys)});break;case"transition":case"back":a(`history.${i.kind}`,{to:y(s.to)});break;case"event":a("history.event",{event:y(s.event),keys:re(s.payloadKeys)});break;case"event_duplicate":case"event_payload_rejected":a(`history.${i.kind}`,{event:y(s.event),keys:re(s.dropped)});break;case"retry":a("history.retry",{attempt:y(s.attempt),max:y(s.maxAttempts)});break;case"error":a("history.error",{message:y(s.message)},!0);break;case"subworkflow_done":a("history.subworkflow_done",{status:e(`status.instance.${y(s.status)}`)});break;case"cancelled":a(s.reason==="parent_cancelled"?"history.cancelled_parent":"history.cancelled");break;case"wait_approval":a("history.wait_approval",{role:y(s.role)});break;case"wait_tasks":a("history.wait_tasks",{total:y(s.total)});break;case"task_done":a("history.task_done",{task:y(s.task),actor:y(s.actorName)||y(s.actorId),done:y(s.done),total:y(s.total)});break;case"approved":case"rejected":a(`history.${i.kind}`,{actor:y(s.actorName)||y(s.actorId)});break;case"complete":a(s.status==="rejected"?"history.completeRejected":"history.complete");break;case"wait_event":case"wait_timer":case"wait_subworkflow":case"resumed":a(`history.${i.kind}`);break;default:a("history.other",{kind:i.kind})}}return t}var Ze=["running","waiting_event","waiting_timer","completed","failed","cancelled","rejected"];function Se(n){return Ze.find(e=>e===n)??null}function Ft({status:n}){return!["running","waiting_event","waiting_timer"].includes(n)}function Wt(n){return n.status==="failed"&&n.resumable===!0}var zr={interactive:"interactive",timer:"timer",automatic:"automatic",workflow:"workflow",check:"data-check",write:"data-write",api:"api-call","otp-request":"otp-request","otp-verify":"otp-verify"};function Ht(n){return zr[n]??"automatic"}var Bt={"instances.label":"Durchl\xE4ufe","instances.filter":"Filter nach Status","instances.filter.all":"Alle","instances.col.workflow":"Workflow","instances.col.subject":"Subjekt","instances.col.step":"Schritt","instances.col.status":"Status","instances.col.next":"N\xE4chster Lauf","instances.col.updated":"Aktualisiert","instances.col.history":"Verlauf","instances.history":"Verlauf","instances.history.title":"Verlauf \xB7 nur Feldnamen, keine Werte","instances.history.loading":"Verlauf wird geladen \u2026","instances.history.empty":"Kein Verlauf.","instances.more":"Weitere laden","instances.empty":"Keine Durchl\xE4ufe.","instances.emptyFiltered":"Keine Durchl\xE4ufe mit diesem Status.","instances.footer":"{total} Durchl\xE4ufe, davon {running} laufend.","instances.cancel":"Durchlauf abbrechen","instances.cancel.title":"Durchlauf abbrechen?","instances.cancel.text":"Der Durchlauf {id} wird beendet und l\xE4sst sich nicht fortsetzen. Unter-Abl\xE4ufe, auf die er wartet, werden mit abgebrochen.","instances.cancel.confirm":"Abbrechen","instances.cancel.keep":"Weiterlaufen lassen","instances.cancel.keepFailed":"So lassen","instances.cancelled":"Durchlauf abgebrochen.","instances.resume":"Fortsetzen","instances.resume.title":"Durchlauf fortsetzen?","instances.resume.text":"Der Durchlauf {id} geht am Schritt {step} weiter. Dessen Aktion l\xE4uft nochmals. Hat sie vor dem Fehler schon etwas bewirkt, etwa eine Mail verschickt oder Daten geschrieben, geschieht das ein zweites Mal.","instances.resume.confirm":"Fortsetzen","instances.resume.keep":"Nicht fortsetzen","instances.resumed":"Durchlauf fortgesetzt.","instances.resumed.failed":"Der Schritt ist wieder fehlgeschlagen. Die Meldung steht beim Durchlauf.","instances.blocked":"Inhalt nicht lesbar seit {since}. N\xE4heres steht im Log.","instances.tasks":"{done} von {total} Aufgaben erledigt","instances.edit":"Bearbeiten","history.start":"Gestartet \xB7 Startkontext: {keys}","history.action":"{step} ausgef\xFChrt","history.actionTo":"{step} ausgef\xFChrt \u2192 {to}","history.transition":"{step} \u2192 {to}","history.wait_event":"Wartet in {step} auf eine R\xFCckmeldung","history.wait_timer":"Wartet in {step} auf den n\xE4chsten Termin","history.wait_approval":"Wartet in {step} auf die Freigabe durch {role}","history.approved":"{step} freigegeben von {actor}","history.rejected":"{step} abgelehnt von {actor}","history.wait_tasks":"Wartet in {step} auf {total} Aufgaben","history.task_done":"Aufgabe {task} in {step} erledigt von {actor} \xB7 {done} von {total}","history.wait_subworkflow":"Wartet in {step} auf einen Unter-Ablauf","history.subworkflow_done":"Unter-Ablauf beendet: {status}","history.event":"Ereignis {event} in {step} \xB7 Felder: {keys}","history.event_duplicate":"Ereignis {event} doppelt \u2013 ignoriert","history.event_payload_rejected":"Ereignis {event}: Felder verworfen: {keys}","history.retry":"{step}: Versuch {attempt} von {max} fehlgeschlagen, neuer Versuch geplant","history.error":"Fehlgeschlagen: {message}","history.back":"Ein Schritt zur\xFCck \u2192 {to}","history.cancelled":"Abgebrochen","history.cancelled_parent":"Abgebrochen mit dem \xFCbergeordneten Ablauf","history.resumed":"Fortgesetzt in {step}","history.complete":"Abgeschlossen","history.completeRejected":"Nach der Ablehnung beendet","history.other":"{kind} in {step}"};var Lt={"nav.label":"Bereiche","nav.workflows":"Workflows","nav.instances":"Instanzen","nav.templates":"Vorlagen","nav.dataSources":"Datenquellen","nav.publications":"Ver\xF6ffentlichungen"};var Vt={"publications.label":"Ver\xF6ffentlichungen","publications.unavailable":"Ver\xF6ffentlichungen sind nicht verf\xFCgbar.","publications.unavailable.hint":"Die Host-App hat keine \xF6ffentlichen Adressen eingerichtet. Daf\xFCr braucht sie einen Pr\xE4fix f\xFCr die Adressen.","publications.empty":"Noch keine Ver\xF6ffentlichungen.","publications.new":"+ Ver\xF6ffentlichung","publications.none":"W\xE4hle links eine Ver\xF6ffentlichung oder lege eine neue an.","publications.starts":"{n} Start(s)","publications.status.active":"aktiv","publications.status.off":"aus","publications.status.expired":"abgelaufen","publications.form":"Ver\xF6ffentlichung {name}","publications.newTitle":"Neue Ver\xF6ffentlichung","publications.name":"Name","publications.name.hint":"Teil der Adresse. Nach dem Speichern nicht mehr \xE4nderbar.","publications.name.invalid":"Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche, h\xF6chstens 64 Zeichen.","publications.name.taken":"Diesen Namen gibt es schon.","publications.workflow":"Workflow","publications.workflow.choose":"\u2014 Workflow w\xE4hlen \u2014","publications.workflow.missing":"Bitte einen Workflow w\xE4hlen.","publications.title":"Titel","publications.title.hint":"\xDCberschrift der Startseite.","publications.description":"Beschreibung","publications.active":"Aktiv","publications.validUntil":"G\xFCltig bis","publications.validUntil.hint":"Leer heisst unbefristet. Der letzte Tag z\xE4hlt mit.","publications.validUntil.invalid":"Bitte ein g\xFCltiges Datum.","publications.inputs":"Startangaben","publications.inputs.input":"Angabe","publications.inputs.fixed":"Fester Wert","publications.inputs.fromUrl":"Aus Adresse erlaubt","publications.inputs.required":"Pflicht","publications.inputs.none":"Der Workflow erwartet keine Startangaben.","publications.inputs.uncovered":"Fester Wert oder aus der Adresse erlauben.","publications.url":"Adresse","publications.url.pending":"Die Adresse erscheint nach dem Speichern.","publications.url.copy":"Kopieren","publications.url.copied":"Adresse kopiert.","publications.url.example":"Mit Angaben aus der Adresse: {url}","publications.writes":"Dieser Workflow schreibt Daten ({steps}). \xDCber die \xF6ffentliche Adresse l\xF6sen jetzt auch Unbekannte diese Schritte aus.","publications.saved":"Gespeichert: {name}.","publications.deleted":"Gel\xF6scht: {name}.","publications.delete.title":"Ver\xF6ffentlichung \xAB{name}\xBB l\xF6schen?","publications.delete.text":"Die Adresse funktioniert danach nicht mehr. Laufende Durchl\xE4ufe und ihre pers\xF6nlichen Links bleiben erhalten.","publications.switch.text":"Die \xC4nderungen an dieser Ver\xF6ffentlichung sind noch nicht gespeichert."};var jt={"sources.title":"Datenquellen","sources.area":"Art","sources.area.connections":"Verbindungen","sources.area.models":"Datenmodelle","sources.area.endpoints":"Endpunkte","sources.area.triggers":"Trigger","sources.none":"W\xE4hle links einen Eintrag oder lege einen neuen an.","sources.unavailable":"Datenquellen sind nicht verf\xFCgbar.","sources.unavailable.hint":"Die Host-App hat sie nicht eingeschaltet. Daf\xFCr braucht der Server einen Schl\xFCssel, mit dem er die Zugangsdaten verschl\xFCsselt.","sources.id":"ID","sources.id.fixed":"Nach dem Speichern fest.","sources.id.invalid":"Die ID besteht aus Kleinbuchstaben, Ziffern, - und _ (h\xF6chstens 64 Zeichen).","sources.id.taken":"Diese ID gibt es schon.","sources.name":"Name","sources.name.taken":"Diesen Namen gibt es schon.","sources.name.missing":"Bitte ausf\xFCllen.","sources.saved":"Gespeichert: {id}.","sources.deleted":"Gel\xF6scht: {id}.","sources.deleteLocked":"L\xF6schen gesperrt: wird noch verwendet.","sources.delete.title":"{id} l\xF6schen?","sources.delete.text":"Der Eintrag wird endg\xFCltig gel\xF6scht.","sources.switch.text":"Die \xC4nderungen an diesem Eintrag sind noch nicht gespeichert.","sources.remove":"entfernen","sources.removeItem":"{name} entfernen","sources.removeLocked":"{name} entfernen \u2013 gesperrt","sources.connection.label":"Verbindung {id}","sources.connection.new":"+ Verbindung","sources.connection.newTitle":"Neue Verbindung","sources.connection.empty":"Noch keine Verbindungen.","sources.connection.baseUrl":"Basis-URL","sources.connection.baseUrl.hint":"Muss mit https:// beginnen. Interne und nicht erlaubte Adressen werden mit Begr\xFCndung abgewiesen, auch \xFCber Weiterleitungen.","sources.connection.https":"Die Adresse muss mit https:// beginnen.","sources.connection.auth":"Anmeldung","sources.connection.auth.none":"Keine","sources.connection.auth.bearer":"Bearer-Token","sources.connection.auth.api_key":"API-Schl\xFCssel","sources.connection.auth.basic":"Benutzername und Passwort","sources.connection.header":"Bitte die Kopfzeile f\xFCr den API-Schl\xFCssel angeben.","sources.connection.headerName":"Kopfzeile","sources.connection.secret.bearer":"Token","sources.connection.secret.api_key":"Schl\xFCssel","sources.connection.secret.basic":"Zugangsdaten","sources.connection.user":"Benutzername","sources.connection.password":"Passwort","sources.connection.stored":"Hinterlegt","sources.connection.notStored":"Nicht hinterlegt","sources.connection.replace":"Ersetzen","sources.connection.replaceApply":"\xDCbernehmen","sources.connection.replaced":"Zugangsdaten ersetzt.","sources.connection.secretHint":"Zugangsdaten lassen sich nur ersetzen, nie wieder anzeigen.","sources.connection.secretPending":"Bitte zuerst die neuen Zugangsdaten \xFCbernehmen oder das Ersetzen abbrechen.","sources.connection.secretMissing":"Bitte die neuen Zugangsdaten angeben.","sources.connection.test":"Verbindung testen","sources.connection.testResult":"{status} \xB7 {ms} ms","sources.connection.testFailed":"Keine Antwort \xB7 {ms} ms","sources.connection.testHint":"Es werden nur Statuscode und Dauer gezeigt, keine Inhalte.","sources.connection.usage":"Verwendet von {n} Datenmodell(en):","sources.connection.usage.none":"Wird von keinem Datenmodell verwendet.","sources.connection.usageEndpoints":"Verwendet von {n} Endpunkt(en):","sources.endpoint.empty":"Noch keine Endpunkte.","sources.endpoint.new":"+ Neuer Endpunkt","sources.endpoint.newTitle":"Neuer Endpunkt","sources.endpoint.listHint":"Ein Endpunkt ist ein Aufruf einer Verbindung, den der Schritt \xABAPI-Aufruf\xBB ausf\xFChrt.","sources.endpoint.label":"Endpunkt {id}","sources.endpoint.title":"Bezeichnung","sources.endpoint.method":"Methode","sources.endpoint.path":"Pfad","sources.endpoint.path.hint":"Relativ zur Basis-Adresse der Verbindung; Parameter in geschweiften Klammern, z. B. {id}.","sources.endpoint.pathParams":"Pfad-Parameter: {params}","sources.endpoint.pathInvalid":"Der Pfad beginnt mit \xAB/\xBB und enth\xE4lt keine Leerzeichen.","sources.endpoint.schema":"JSON Schema des Payloads","sources.endpoint.schema.hint":"Wurzel \xABtype: object\xBB; unterst\xFCtzt sind properties, required, items, enum, format, Grenzen und interne $ref. Leer: Aufruf ohne Payload.","sources.endpoint.schemaJson":"Das ist kein g\xFCltiges JSON.","sources.endpoint.schemaRoot":"Die Wurzel des Schemas muss ein Objekt mit \xABtype: object\xBB sein.","sources.endpoint.noBody":"GET und DELETE senden keinen Payload.","sources.endpoint.response":"Felder der Antwort","sources.endpoint.responseAdd":"+ Feld","sources.endpoint.responseRemove":"Feld {name} entfernen","sources.endpoint.response.hint":"Name und Punkt-Pfad in der Antwort (z. B. data.id, data.items.0.name). Der Schritt legt sie als Variablen ab.","sources.model.label":"Datenmodell {id}","sources.model.new":"+ Datenmodell","sources.model.newTitle":"Neues Datenmodell","sources.model.empty":"Noch keine Datenmodelle.","sources.model.hostHint":"Datenmodelle der Host-App erscheinen im Editor ebenfalls, lassen sich hier aber nicht \xE4ndern.","sources.model.via":"{name} \xB7 \xFCber {connection}","sources.model.title":"Bezeichnung","sources.model.connectionLabel":"Verbindung","sources.model.connectionChoose":"Verbindung w\xE4hlen \u2026","sources.model.connection":"Bitte eine Verbindung w\xE4hlen.","sources.model.name":"Der Name besteht aus Buchstaben, Ziffern, _ und - und beginnt mit einem Buchstaben.","sources.model.operations":"Vorg\xE4nge","sources.model.op.load":"Laden","sources.model.op.find":"Suchen","sources.model.op.update":"\xC4ndern","sources.model.op.create":"Anlegen","sources.model.opMethod":"Methode {op}","sources.model.opPath":"Pfad {op}","sources.model.opEmpty":"leer = nicht verf\xFCgbar","sources.model.opOff":"aus","sources.model.opHint":"L\xF6schen gibt es nicht. Ein leerer Pfad heisst: Der Vorgang ist nicht verf\xFCgbar.","sources.model.idPlaceholder":"Der Pfad braucht den Platzhalter {id}.","sources.model.listPath":"Trefferliste","sources.model.listPath.hint":"Pfad zur Liste in der Antwort der Suche.","sources.model.path":"Der Pfad ist ung\xFCltig (z. B. kontakt.mail).","sources.model.subset":"Teilmenge","sources.model.subsetKey":"Name","sources.model.subsetValue":"Wert","sources.model.subsetAdd":"+ Bedingung","sources.model.subsetRemove":"Bedingung {name} entfernen","sources.model.subset.hint":"Wird bei jeder Anfrage mitgeschickt. Was ausserhalb liegt, gibt es f\xFCr einen Ablauf nicht.","sources.model.sample":"Beispiel abrufen","sources.model.sampleId":"ID f\xFCr das Beispiel","sources.model.sampleResult":"{status} \xB7 {ms} ms","sources.model.sample.hint":"Ein Klick auf einen Wert \xFCbernimmt ihn als Feld. Das Beispiel wird nicht gespeichert.","sources.model.sampleTaken":"als Feld \xFCbernommen","sources.model.sampleTake":"+ \xFCbernehmen","sources.model.sampleList":"Liste mit {n} Eintr\xE4gen","sources.model.fields":"Felder","sources.model.fieldAdd":"+ Feld","sources.model.fieldName":"Der Name besteht aus Buchstaben, Ziffern und _.","sources.model.fieldDuplicate":"Diesen Namen gibt es schon.","sources.model.fieldLabel":"Bezeichnung","sources.model.fieldType":"Typ","sources.model.fieldPath":"Pfad","sources.model.fieldWritable":"schreibbar","sources.model.fieldWritableFor":"{name} schreibbar","sources.model.noFields":"Ein Datenmodell braucht mindestens ein Feld.","sources.model.idField":"Das ID-Feld fehlt in den Feldern.","sources.model.idFieldLocked":"Das ID-Feld l\xE4sst sich nicht entfernen.","sources.model.fieldUsed":"Verwendet in {where}","sources.model.fields.hint":"\xABschreibbar\xBB ist nur aktiv, wenn \xAB\xC4ndern\xBB oder \xABAnlegen\xBB gesetzt ist, und startet leer. Bei verwendeten Feldern ist \xAB\xD7\xBB gesperrt; der Grund steht dabei.","sources.model.usage":"Verwendet in {n} Schritt(en):","sources.model.usageTriggers":"Trigger:","sources.model.usage.none":"Wird derzeit von keinem Ablauf und keinem Trigger verwendet.","sources.type.text":"Text","sources.type.number":"Zahl","sources.type.bool":"Ja/Nein","sources.type.date":"Datum","sources.type.datetime":"Zeitpunkt","sources.trigger.label":"Trigger {id}","sources.trigger.new":"+ Trigger","sources.trigger.newTitle":"Neuer Trigger","sources.trigger.empty":"Noch keine Trigger.","sources.trigger.via":"{model} \u2192 {workflow}","sources.trigger.modelLabel":"Datenmodell","sources.trigger.model.hint":"Nur Datenmodelle mit dem Vorgang \xABSuchen\xBB.","sources.trigger.model":"Bitte ein Datenmodell w\xE4hlen.","sources.trigger.workflowLabel":"Ablauf","sources.trigger.workflow.hint":"Nur aktive Abl\xE4ufe.","sources.trigger.workflow":"Bitte einen Ablauf w\xE4hlen.","sources.trigger.choose":"Bitte w\xE4hlen \u2026","sources.trigger.conditions":"Bedingungen","sources.trigger.conditionAdd":"+ Bedingung","sources.trigger.conditionField":"Feld","sources.trigger.conditionOperator":"Vergleich","sources.trigger.conditionValue":"Wert","sources.trigger.conditionRemove":"Bedingung entfernen","sources.trigger.conditions.hint":"Alle Bedingungen m\xFCssen zutreffen (UND).","sources.trigger.conditions.none":"Ohne Bedingung trifft jeder Datensatz zu.","sources.trigger.yes":"ja","sources.trigger.no":"nein","sources.trigger.inputs":"Startkontext","sources.trigger.inputs.none":"Der Ablauf erwartet keine Eingaben.","sources.trigger.inputs.choose":"Ablauf w\xE4hlen, um den Startkontext zuzuordnen.","sources.trigger.inputs.failed":"Der Startkontext liess sich nicht laden.","sources.trigger.required":"(Pflicht)","sources.trigger.inputField":"Feld f\xFCr {name}","sources.trigger.inputNone":"\u2013 nicht \xFCbergeben \u2013","sources.trigger.inputRequired":"Die Pflichtangabe braucht ein Feld.","sources.trigger.every":"Pr\xFCfen alle","sources.trigger.unit":"Einheit","sources.trigger.unit.min":"Minuten","sources.trigger.unit.h":"Stunden","sources.trigger.interval":"Mindestens 5 Minuten.","sources.trigger.lockDays":"Sperrfrist (Tage)","sources.trigger.lockDays.hint":"So lange startet derselbe Datensatz keinen neuen Durchlauf.","sources.trigger.lock":"Die Sperrfrist betr\xE4gt mindestens einen Tag.","sources.trigger.status":"Status","sources.trigger.active":"Aktiv","sources.trigger.active.hint":"Ein neuer Trigger ist aus.","sources.trigger.check":"Jetzt pr\xFCfen","sources.trigger.checkResult":"{n} Datens\xE4tze treffen aktuell zu. Gestartet wird nichts.","sources.op.eq":"ist","sources.op.ne":"ist nicht","sources.op.lt":"kleiner als","sources.op.le":"h\xF6chstens","sources.op.gt":"gr\xF6sser als","sources.op.ge":"mindestens","sources.op.empty":"ist leer","sources.op.notEmpty":"ist nicht leer","sources.audit":"Protokoll","sources.audit.none":"Noch keine Eintr\xE4ge.","sources.audit.entry":"{action} von {actor} \xB7 {when}","sources.audit.changed":": {fields}","sources.audit.created":"Angelegt","sources.audit.updated":"Ge\xE4ndert","sources.audit.deleted":"Gel\xF6scht","sources.audit.secret_replaced":"Zugangsdaten ersetzt","sources.audit.other":"Aktion \xAB{action}\xBB","sources.when.now":"gerade eben","sources.when.minutes":"vor {n} Min.","sources.when.hours":"vor {n} Std.","sources.when.days":"vor {n} Tag(en)"};var zt={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var P={...zt,...Lt,...Bt,...Vt,...jt,"publications.none":"W\xE4hle eine Ver\xF6ffentlichung oder lege mit \xAB+ Ver\xF6ffentlichung\xBB eine neue an.","sources.none":"W\xE4hle einen Eintrag oder lege einen neuen an."};var b=class n extends Error{constructor(t,r,i="",s={},o=[],a={}){super(i);this.status=t;this.code=r;this.fields=s;this.errors=o;this.details=a;this.name="WfApiError"}status;code;fields;errors;details;static from(t){if(t instanceof n)return t;let r=t??{};return new n(typeof r.status=="number"?r.status:0,typeof r.code=="string"?r.code:"unknown",typeof r.message=="string"?r.message:"",r.fields??{},r.errors??[],r.details??{})}};function f(...n){return n.map(e=>"/"+encodeURIComponent(e)).join("")}function Gr(n){return n>=500?"internal_error":n===419?"session_expired":"unknown"}async function qr(n){let e=null;try{e=await n.json()}catch{}let t=e?.error;return typeof t?.code=="string"?new b(n.status,t.code,t.message,t.details?.fields??{},t.details?.errors??[],t.details):new b(n.status,Gr(n.status))}function Gt(n,e){let t=n.trim().replace(/\/+$/,"");async function r(i,s,o={}){let a=i==="POST"||i==="PUT",l=await e.headers?.()??{},u;try{u=await fetch(t+s,{method:i,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...l,...o.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(o.body??{})}:{},...o.signal?{signal:o.signal}:{}})}catch(p){throw new b(0,"network",p instanceof Error?p.message:"")}if(!u.ok)throw await qr(u);return u.status===204?void 0:await u.json()}return{currentStep:(i,s)=>r("GET",f("instances",i,"current-step"),{signal:s}),sendEvent:(i,s,o,a)=>r("POST",f("instances",i,"events"),{body:{event:s,payload:o},headers:{"Idempotency-Key":a}}),back:(i,s)=>r("POST",f("instances",i,"back"),{headers:{"Idempotency-Key":s}}),template:(i,s)=>r("GET",f("templates",i),{signal:s}),approvals:(i,s,o)=>r("GET",`/approvals?limit=${i}&offset=${s}`,{signal:o}),approval:(i,s)=>r("GET",f("approvals",i),{signal:s}),decide:(i,s,o)=>r("POST",f("approvals",i,s),{body:{comment:o}}),definitions:i=>r("GET","/workflows",{signal:i}),versions:(i,s)=>r("GET",f("workflows",i,"versions"),{signal:s}),definitionVersion:(i,s,o)=>r("GET",f("workflows",i,"versions",String(s)),{signal:o}),deleteVersion:(i,s)=>r("DELETE",f("workflows",i,"versions",String(s))),definition:(i,s)=>r("GET",f("workflows",i),{signal:s}),saveDefinition:(i,s)=>r("POST",f("workflows",i),{body:{...s}}),deleteDefinition:(i,s)=>r("DELETE",`${f("workflows",i)}?revision=${encodeURIComponent(s)}`),discardDraft:(i,s)=>r("POST",f("workflows",i,"discard-draft"),{body:{revision:s}}),validateDefinition:i=>r("POST","/workflows/validate",{body:{definition:i}}),actions:i=>r("GET","/actions",{signal:i}),dataModels:(i,s)=>r("GET",`/data-models${i?"?writable=1":""}`,{signal:s}),uploadHandlers:i=>r("GET","/upload-handlers",{signal:i}),apiEndpoints:i=>r("GET","/api-endpoints",{signal:i}),templates:(i,s)=>r("GET",`/templates?type=${i}`,{signal:s}),loadTemplate:(i,s)=>r("GET",f("templates",i),{signal:s}),saveTemplate:(i,s)=>r("POST",f("templates",i),{body:{...s}}),deleteTemplate:i=>r("DELETE",f("templates",i)),templateUsage:(i,s)=>r("GET",f("templates",i,"usage"),{signal:s}),instances:(i,s,o,a)=>r("GET",`/instances?${i===null?"":`status=${i}&`}limit=${s}&offset=${o}`,{signal:a}),instanceHistory:(i,s)=>r("GET",f("instances",i,"history"),{signal:s}),cancelInstance:i=>r("POST",f("instances",i,"cancel")),resumeInstance:i=>r("POST",f("instances",i,"resume")),roles:i=>r("GET","/roles",{signal:i}),capabilities:i=>r("GET","/capabilities",{signal:i}),publications:i=>r("GET","/publications",{signal:i}),publication:(i,s)=>r("GET",f("publications",i),{signal:s}),createPublication:i=>r("POST","/publications",{body:{...i}}),updatePublication:(i,s)=>r("PUT",f("publications",i),{body:{...s}}),deletePublication:i=>r("DELETE",f("publications",i)),connections:i=>r("GET","/data-sources/connections",{signal:i}),connection:(i,s)=>r("GET",f("data-sources","connections",i),{signal:s}),createConnection:i=>r("POST","/data-sources/connections",{body:{...i}}),updateConnection:(i,s)=>r("PUT",f("data-sources","connections",i),{body:{...s}}),replaceSecret:(i,s)=>r("PUT",f("data-sources","connections",i,"secret"),{body:{secret:s}}),deleteConnection:i=>r("DELETE",f("data-sources","connections",i)),testConnection:i=>r("POST",f("data-sources","connections",i,"test")),connectionUsage:(i,s)=>r("GET",f("data-sources","connections",i,"usage"),{signal:s}),endpoints:i=>r("GET","/data-sources/endpoints",{signal:i}),endpoint:(i,s)=>r("GET",f("data-sources","endpoints",i),{signal:s}),createEndpoint:i=>r("POST","/data-sources/endpoints",{body:{...i}}),updateEndpoint:(i,s)=>r("PUT",f("data-sources","endpoints",i),{body:{...s}}),deleteEndpoint:i=>r("DELETE",f("data-sources","endpoints",i)),restModels:i=>r("GET","/data-sources/models",{signal:i}),restModel:(i,s)=>r("GET",f("data-sources","models",i),{signal:s}),createModel:i=>r("POST","/data-sources/models",{body:{...i}}),updateModel:(i,s)=>r("PUT",f("data-sources","models",i),{body:{...s}}),deleteModel:i=>r("DELETE",f("data-sources","models",i)),modelUsage:(i,s)=>r("GET",f("data-sources","models",i,"usage"),{signal:s}),sampleModel:(i,s,o)=>r("POST","/data-sources/models/sample",{body:{model:i,id:s},signal:o}),triggers:i=>r("GET","/data-sources/triggers",{signal:i}),trigger:(i,s)=>r("GET",f("data-sources","triggers",i),{signal:s}),createTrigger:i=>r("POST","/data-sources/triggers",{body:{...i}}),updateTrigger:(i,s)=>r("PUT",f("data-sources","triggers",i),{body:{...s}}),deleteTrigger:i=>r("DELETE",f("data-sources","triggers",i)),checkTrigger:i=>r("POST",f("data-sources","triggers",i,"check-now")),sourceAudit:(i,s,o,a)=>r("GET",`/data-sources/audit?type=${encodeURIComponent(i)}&id=${encodeURIComponent(s)}&limit=${o}`,{signal:a})}}var R=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#r(!1),new Promise(t=>{this.#e={options:e,resolve:t},this.host.requestUpdate()})}close(){this.#r(!1)}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#r(!1)}render(){if(this.#e===null)return c;let{title:e,text:t,confirm:r,cancel:i}=this.#e.options;return d`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${s=>this.#i(s.target)}
    >
      <form
        @submit=${s=>{s.preventDefault(),this.#r(!0)}}
      >
        <h2 id="confirm-title" part="dialog-title">${e}</h2>
        <p id="confirm-text" part="text">${t}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#r(!1)}>
            ${i}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${r}
          </button>
        </div>
      </form>
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#i(e){e===this.#t()&&!e.open&&this.#r(!1)}#r(e){let t=this.#e;t!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),t.resolve(e))}};function qt(n,e){return e?n.replace(/\{(\w+)\}/g,(t,r)=>r in e?String(e[r]):t):n}var Kr=Symbol.for("@apollo29/workflow-elements"),Zr=globalThis,j=Zr[Kr]??={config:{},listeners:new Set};function Jr(n){j.config={...j.config,...n};for(let e of[...j.listeners])e()}function Je(){return j.config}function Kt(n){return j.listeners.add(n),()=>j.listeners.delete(n)}var Zt={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Jt={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.rejectContinues":"F\xFCr Ablehnungen sieht der Ablauf einen eigenen Weg vor.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var Yt={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Xt={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.select.none":"\u2014 Bitte w\xE4hlen \u2014","runner.date.format":"JJJJ-MM-TT","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var I={...Zt,...Xt,...Yt,...Jt,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var S=class extends D{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#i=!1;#r=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=Kt(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#r=this.entered,this.start(),this.#r=!1)}get settings(){return{...Je(),...this.config}}connect(){let e=this.settings,t=this.apiBase??e.apiBase,{api:r}=e;if(r===void 0&&t===void 0)return null;let i=this.#t;return this.#t={api:r,base:t},i!==null&&(i.api!==r||i.base!==t)&&(this.#i||=this.#r||this.entered,this.forget(),this.requestUpdate()),r===void 0?Gt(t,e):r}renderDiscarded(){return this.#i?d`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#i=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:c}get catalog(){return I}t(e,t){let i={...this.catalog,...Je().messages,...this.config?.messages}[e];return i?qt(i,t):e}errorText(e){let t=`error.${e.code}`,r=this.t(t);return r!==t?r:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let t=document.activeElement,r=t===null||t===document.body;for(let i=this;i!==null&&!r;){r=i===t;let s=i.getRootNode();i=s instanceof ShadowRoot?s.host:null}r&&e.map(s=>this.renderRoot.querySelector(s)).find(s=>s!==null)?.focus({preventScroll:!0})})}renderBanner(e,t){return e===null?c:d`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${t===null?c:d`<button type="button" part="button" @click=${()=>{t()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}dateTime(e){return this.#n(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#n(e,{dateStyle:"medium"})}calendarDay(e){return this.#n(e,{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"})}#n(e,t){let r=e===null?null:new Date(e);if(r===null||Number.isNaN(r.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",t).format(r)}catch{return new Intl.DateTimeFormat("de-CH",t).format(r)}}};var C=$`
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
`,M=$`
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
`;function Qt(n,e,t){return n.replaceAll("{id}",()=>encodeURIComponent(e)).replaceAll("{version}",String(t??""))}var er=$`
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
`;var Yr={...I,...P},rr={running:"automatic",waiting_event:"interactive",waiting_timer:"timer",completed:"ok",failed:"error",cancelled:"neutral",rejected:"error"},Ee=class extends S{static styles=[C,M,er];static properties={status:{reflect:!0},instanceUrl:{attribute:"instance-url"}};#e=new R(this);#t=null;#i=new AbortController;#r=null;#n=null;#c=null;#s=null;#l=0;#a=!1;#d=null;#u=null;#o=new Map;#m=null;#h=null;#f=null;#g=new Set;constructor(){super(),this.status=null,this.instanceUrl=null}get catalog(){return Yr}get loaded(){return this.#s!==null}async refresh(){this.#h=null,this.#x(),await this.#b(!1)}forget(){this.#e.close(),this.#s=null,this.#a=!1,this.#d=null,this.#u=null,this.#o=new Map}start(){this.stop(),this.#i=new AbortController,this.#t=this.connect(),this.#m=null,this.#h=null,this.#f=null,this.#p(Se(this.status)),this.refresh()}stop(){this.#t=null,this.#i.abort(),this.#r?.abort(),this.#r=null,this.#n?.abort(),this.#n=null}willUpdate(e){super.willUpdate(e),this.isConnected&&this.hasUpdated&&Se(this.status)!==this.#c&&(this.#p(Se(this.status)),this.#b(!1))}#p(e){e!==this.#c&&(this.#c=e,this.#s=null,this.#a=!1,this.#u=null,this.#h=null,this.#f=null)}#v(e){e!==this.#c&&(this.#p(e),this.status=e,this.emit("wf-instances-change",{status:e}),this.#b(!1))}async#b(e){let t=this.#t;if(t===null)return;this.#r?.abort();let r=this.#r=new AbortController;this.requestUpdate();try{let{instances:i,counts:s}=await t.instances(this.#c,50,e?this.#l:0,r.signal);if(r.signal.aborted)return;let o=e?this.#s??[]:[],a=i.filter(l=>!o.some(u=>u.id===l.id));this.#s=[...o,...a],this.#l=(e?this.#l:0)+i.length,this.#a=i.length===50,this.#d={total:Object.values(s).reduce((l,u)=>l+u,0),running:(s.running??0)+(s.waiting_event??0)+(s.waiting_timer??0)},this.#m=null,e?!this.#a&&a[0]!==void 0&&(this.requestUpdate(),this.moveFocus(`[data-instance="${CSS.escape(a[0].id)}"] [data-history]`)):this.#$()}catch(i){if(r.signal.aborted)return;this.#m={text:this.errorText(b.from(i)),append:e}}this.#r=null,this.requestUpdate()}async#x(){let{signal:e}=this.#i;try{let{definitions:t}=await this.#t?.definitions(e)??{definitions:[]};e.aborted||(this.#o=new Map(t.flatMap(r=>(r.structure?.steps??[]).map(i=>[`${r.id}|${i.name}`,Ht(i.kind)]))),this.requestUpdate())}catch{}}#y(e){this.#n?.abort(),this.#u=this.#u?.id===e?null:{id:e,entries:null,error:null},this.requestUpdate(),this.#w()}#$(){this.#u!==null&&!this.#s?.some(e=>e.id===this.#u?.id)&&(this.#u=null),this.#w()}async#w(){let e=this.#t,t=this.#u;if(e===null||t===null)return;this.#n?.abort();let{signal:r}=this.#n=new AbortController;t.error=null,this.requestUpdate();try{let{history:i}=await e.instanceHistory(t.id,r);r.aborted||(t.entries=i)}catch(i){r.aborted||(t.error=this.errorText(b.from(i)))}this.requestUpdate()}async#k(e){await this.#S("cancel",e,()=>this.#A(e.id,async t=>(await t.cancelInstance(e.id),"instances.cancelled")))}async#T(e){await this.#S("resume",e,()=>this.#A(e.id,async t=>(await t.resumeInstance?.(e.id))?.status==="failed"?"instances.resumed.failed":"instances.resumed"))}async#S(e,t,r){if(this.#g.has(t.id))return;let{signal:i}=this.#i;await this.#e.ask({title:this.t(`instances.${e}.title`),text:this.t(`instances.${e}.text`,{id:t.subjectId??t.id,step:t.currentStep}),confirm:this.t(`instances.${e}.confirm`),cancel:this.t(e==="cancel"&&t.status==="failed"?"instances.cancel.keepFailed":`instances.${e}.keep`)})&&!i.aborted&&await r()}async#A(e,t){let r=this.#t,{signal:i}=this.#i;if(r===null||this.#g.has(e))return;this.#g.add(e),this.#h=null,this.#f=null,this.requestUpdate();let s=null,o="";try{o=await t(r)}catch(a){s=b.from(a)}this.#g.delete(e),i.aborted||(s===null?this.#f=this.t(o):this.#h={text:this.errorText(s),retry:s.status===409?null:()=>this.#A(e,t)},this.requestUpdate()),(s===null||s.status===409)&&(await this.#b(!1),s===null&&!i.aborted&&this.moveFocus(`[data-instance="${CSS.escape(e)}"] [data-history]`,"h2"))}render(){let e=this.#r!==null,t=this.#m,r=this.#h,i=r?.retry??null;return d`
      ${this.renderBanner(t?.text??null,()=>this.#b(t?.append??!1))}
      ${this.renderBanner(r?.text??null,i)}
      ${this.#f===null?c:d`<p part="notice" role="status">${this.#f}</p>`}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e?"true":c}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("instances.label")}</h2>
        <div class="bar" part="bar">
          <div class="filters" part="filters" role="group" aria-label=${this.t("instances.filter")}>
            ${[null,...Ze].map(s=>this.#D(s))}
          </div>
          <button type="button" part="button" data-refresh @click=${()=>{this.refresh()}}>
            ${this.t("action.refresh")}
          </button>
        </div>
        ${this.#s!==null?this.#_(this.#s):t===null?d`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:c}
      </section>
      ${this.#e.render()}
    `}#D(e){return d`<button
      type="button"
      part="button button-filter"
      data-status=${e??"all"}
      aria-pressed=${e===this.#c?"true":"false"}
      @click=${()=>this.#v(e)}
    >
      ${e===null?this.t("instances.filter.all"):d`<span class="dot" data-kind=${rr[e]} aria-hidden="true"></span>${this.t(`status.instance.${e}`)}`}
    </button>`}#_(e){return e.length===0?d`<p part="text">
          ${this.t(this.#c===null?"instances.empty":"instances.emptyFiltered")}
        </p>
        ${this.#P()}`:d`<table part="table" role="table" aria-labelledby="title">
        <thead role="rowgroup">
          <tr role="row">
            ${["workflow","subject","step","status","next","updated","history"].map(t=>d`<th role="columnheader" scope="col">${this.t(`instances.col.${t}`)}</th>`)}
          </tr>
        </thead>
        <tbody role="rowgroup">
          ${V(e,t=>t.id,t=>this.#R(t))}
        </tbody>
      </table>
      ${this.#a?d`<button
              type="button"
              class="more"
              part="button button-more"
              data-more
              aria-disabled=${this.#r===null?c:"true"}
              @click=${()=>{this.#r===null&&this.#b(!0)}}
            >
              ${this.t("instances.more")}
            </button>`:c}
      ${this.#P()}`}#P(){return this.#d===null?c:d`<p class="hint" part="hint" role="status">
          ${this.t("instances.footer",this.#d)}
        </p>`}#R(e){let t=this.#u?.id===e.id?this.#u:null,r=`history-${encodeURIComponent(e.id)}`,i=`${e.definitionName} ${e.subjectId??e.id}`,s=this.#o.get(`${e.definitionId}|${e.currentStep}`)??"neutral";return d`<tr role="row" part="row" data-instance=${e.id}>
        ${this.#E("workflow",d`<strong part="name">${e.definitionName}</strong>
            <span class="hint" part="hint">${e.definitionId} · v${e.definitionVersion}</span>`)}
        ${this.#E("subject",d`${e.subjectId??"\u2014"}`)}
        ${this.#E("step",d`<span class="square" data-kind=${s} aria-hidden="true"></span>${e.currentStep}`)}
        ${this.#E("status",d`<span class="pill" part="pill" data-kind=${rr[e.status]}
              ><span class="dot" aria-hidden="true"></span>${this.t(`status.instance.${e.status}`)}</span
            >
            ${e.status==="failed"&&e.lastError?d`<span class="error" part="error" data-error>${e.lastError}</span>`:c}
            ${e.tasks?d`<span class="hint" part="hint" data-tasks
                    >${this.t("instances.tasks",{done:String(e.tasks.done),total:String(e.tasks.total)})}</span
                  >`:c}
            ${e.blockedSince?d`<span class="error" part="error" data-blocked
                    >${this.t("instances.blocked",{since:this.dateTime(e.blockedSince)})}</span
                  >`:c}`)}
        ${this.#E("next",d`${e.wakeAt?this.dateTime(e.wakeAt):"\u2014"}`)}
        ${this.#E("updated",d`${this.dateTime(e.updatedAt)}`)}
        <td role="cell">
          <div class="row-actions" part="actions">
            ${e.status==="waiting_event"&&this.instanceUrl?d`<a
                    class="open"
                    part="link"
                    data-edit
                    href=${Qt(this.instanceUrl,e.id)}
                    aria-label=${`${this.t("instances.edit")}: ${i}`}
                    >${this.t("instances.edit")}</a
                  >`:c}
            <button
              type="button"
              class="link open"
              part="button button-history"
              data-history
              aria-expanded=${t===null?"false":"true"}
              aria-controls=${t===null?c:r}
              aria-label=${`${this.t("instances.history")}: ${i}`}
              @click=${()=>this.#y(e.id)}
            >
              ${this.t("instances.history")}
            </button>
          </div>
        </td>
      </tr>
      ${t===null?c:d`<tr role="row" class="history-row" id=${r}>
              <td role="cell" colspan="7">
                <div class="history" part="history">
                  <h3 part="subtitle">${this.t("instances.history.title")}</h3>
                  ${this.#C(t)} ${this.#I(e)}
                </div>
              </td>
            </tr>`}`}#I(e){let t=Wt(e);if(Ft(e)&&!t)return c;let r=this.#g.has(e.id)?"true":c;return d`<div class="row-actions" part="actions">
      ${t&&this.#t?.resumeInstance!==void 0?d`<button
              type="button"
              part="button button-resume"
              data-resume-instance
              aria-disabled=${r}
              @click=${()=>{this.#T(e)}}
            >
              ${this.t("instances.resume")}
            </button>`:c}
      <button
        type="button"
        class="danger"
        part="button button-danger"
        data-cancel-instance
        aria-disabled=${r}
        @click=${()=>{this.#k(e)}}
      >
        ${this.t("instances.cancel")}
      </button>
    </div>`}#E(e,t){return d`<td role="cell">
      <div class="labelled">
        <span class="col">${this.t(`instances.col.${e}`)}</span>
        <div>${t}</div>
      </div>
    </td>`}#C({entries:e,error:t}){return t!==null?this.renderBanner(t,()=>this.#w()):e===null?d`<p class="hint" part="hint">${this.t("instances.history.loading")}</p>`:e.length===0?d`<p class="hint" part="hint">${this.t("instances.history.empty")}</p>`:d`<ol part="list">
      ${Nt(e,(r,i)=>this.t(r,i)).map(r=>d`<li part="item">
            <span class="hint" part="hint">${this.dateTime(r.at)}</span>
            <span class=${r.error?"error":c} part=${r.error?"error":"text"}
              >${r.text}</span
            >
          </li>`)}
    </ol>`}};var Xr=[{page:"overview",url:"overviewUrl",label:"nav.workflows"},{page:"instances",url:"instancesUrl",label:"nav.instances"},{page:"templates",url:"templatesUrl",label:"nav.templates"},{page:"publications",url:"publicationsUrl",label:"nav.publications",requires:"publications"},{page:"data-sources",url:"dataSourcesUrl",label:"nav.dataSources",requires:"dataSources"}],ke=class extends S{static styles=[C,M,$`
      ul {
        display: flex;
        flex-wrap: wrap;
        gap: 0 var(--wfb-space-2, 0.5rem);
        border-block-end: 1px solid var(--wfb-border, ButtonBorder);
      }
      li {
        display: block;
        padding: 0;
        border: 0;
      }
      a {
        display: flex;
        align-items: center;
        min-height: 2.75rem;
        padding-inline: var(--wfb-space-3, 0.75rem);
        border-block-end: 3px solid transparent;
        color: var(--wfb-text-muted, inherit);
        text-decoration: none;
      }
      a:hover {
        color: var(--wfb-text, inherit);
        text-decoration: underline;
      }
      a[aria-current] {
        border-block-end-color: var(--wfb-primary, Highlight);
        color: var(--wfb-text, inherit);
        font-weight: 600;
      }
    `];static properties={current:{},overviewUrl:{attribute:"overview-url"},instancesUrl:{attribute:"instances-url"},templatesUrl:{attribute:"templates-url"},publicationsUrl:{attribute:"publications-url"},dataSourcesUrl:{attribute:"data-sources-url"}};#e=null;#t=null;#i=null;constructor(){super(),this.current=null,this.overviewUrl=null,this.instancesUrl=null,this.templatesUrl=null,this.publicationsUrl=null,this.dataSourcesUrl=null}get catalog(){return P}get loaded(){return this.#i!==null}async refresh(){let e=this.#e;if(e===null)return;this.#t?.abort();let{signal:t}=this.#t=new AbortController,r=null;try{r=await e.capabilities(t)}catch{}t.aborted||(this.#i=r,this.requestUpdate())}forget(){this.#i=null}start(){this.stop(),this.#e=this.connect(),this.refresh()}stop(){this.#e=null,this.#t?.abort(),this.#t=null}render(){return d`<nav part="nav" aria-label=${this.t("nav.label")}>
      <ul part="list">
        ${Xr.map(({page:e,url:t,label:r,requires:i})=>{let s=this[t];return!s||i!==void 0&&this.#i?.[i]!==!0?c:d`<li part="item">
                <a
                  part=${e===this.current?"link link-current":"link"}
                  href=${s}
                  aria-current=${e===this.current?"page":c}
                  >${this.t(r)}</a
                >
              </li>`})}
      </ul>
    </nav>`}};var Ae=$`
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
  .row > .full {
    grid-column: 1 / -1;
  }
  .row.fields {
    grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  }
  .row.fields,
  .row.condition {
    padding-block-end: var(--wfb-space-3, 0.75rem);
    border-block-end: 1px solid var(--wfb-border, ButtonBorder);
  }
  .row.condition {
    grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
  }
  .tree li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    padding-block-start: 0;
    border: 0;
  }
  .tree [data-depth='1'] {
    padding-inline-start: 1rem;
  }
  .tree [data-depth='2'] {
    padding-inline-start: 2rem;
  }
  .tree li:not([data-depth='0'], [data-depth='1'], [data-depth='2']) {
    padding-inline-start: 3rem;
  }
  .tree button {
    text-align: start;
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
    .row,
    .row.fields,
    .row.condition {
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
`;var xe=ye(class extends B{constructor(n){if(super(n),n.type!==T.PROPERTY&&n.type!==T.ATTRIBUTE&&n.type!==T.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Mt(n))throw Error("`live` bindings can only contain a single expression")}render(n){return n}update(n,[e]){if(e===w||e===c)return e;let t=n.element,r=n.name;if(n.type===T.PROPERTY){if(e===t[r])return w}else if(n.type===T.BOOLEAN_ATTRIBUTE){if(!!e===t.hasAttribute(r))return w}else if(n.type===T.ATTRIBUTE&&t.getAttribute(r)===e+"")return w;return we(n),e}});var z=class{constructor(e,t){this.t=e;this.focus=t}t;focus;get readOnly(){return!1}text(e){return this.#e(e,d`<input
        id=${e.id}
        part="input"
        class=${e.mono?"mono":c}
        type=${e.type??"text"}
        min=${e.min??c}
        max=${e.max??c}
        list=${e.list??c}
        maxlength=${e.maxLength??c}
        placeholder=${e.placeholder??c}
        inputmode=${e.inputMode??c}
        autocomplete=${e.type==="password"?"new-password":"off"}
        ?readonly=${this.readOnly||e.readOnly}
        aria-invalid=${e.error?"true":c}
        aria-describedby=${Te(e)}
        .value=${xe(e.value)}
        @input=${t=>e.set(t.target.value)}
      />`)}area(e){return this.#e(e,d`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":c}
        maxlength=${e.maxLength??c}
        rows=${e.rows??c}
        spellcheck=${e.mono?"false":c}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":c}
        aria-describedby=${Te(e)}
        .value=${xe(e.value)}
        @input=${t=>e.set(t.target.value)}
      ></textarea>`)}select(e){let t=e.value===""||e.options.some(r=>r.value===e.value);return this.#e(e,d`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":c}
          aria-describedby=${Te(e)}
          @change=${r=>e.set(r.target.value)}
        >
          ${e.none===void 0?c:d`<option value="">${e.none}</option>`}
          ${e.options.map(r=>d`<option value=${r.value}>${r.label}</option>`)}
          ${t?c:d`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??c}`)}check(e){return d`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??c}
          part="checkbox"
          ?disabled=${this.readOnly||e.disabled}
          aria-describedby=${Te(e)}
          .checked=${xe(e.checked)}
          @change=${t=>e.set(t.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return d`<p class="hint wide" part="hint">${e}</p>`}add(e,t,r,i){return this.readOnly?c:d`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{r(),this.focus(ie(i),ie(e))}}
        >
          ${t}
        </button>`}order(e,t,r,i,s){let o=(a,l)=>{let u=this.t(`editor.order.${a}`,{name:i}),p=a==="up"?"down":"up";return d`<button
        type="button"
        class="order"
        part="button button-order"
        id="${e(t)}-${a}"
        aria-label=${u}
        title=${u}
        ?disabled=${l<0||l>=r}
        @click=${()=>{s(l),this.focus(`${ie(`${e(l)}-${a}`)}:not([disabled])`,ie(`${e(l)}-${p}`))}}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${qe`<path d=${a==="up"?"M3 10l5-5 5 5":"M3 6l5 5 5-5"} />`}
        </svg>
      </button>`};return this.readOnly||r<2?c:d`${o("up",t-1)} ${o("down",t+1)}`}remove(e,t,r,i=null){return this.readOnly?c:d`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${i??e}
          ?data-locked=${i!==null}
          aria-disabled=${i===null?c:"true"}
          @click=${()=>{i===null&&(t(),this.focus(ie(r)))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${qe`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,t){return d`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${t} ${this.#t(e)}
    </div>`}#t(e){return d`${e.error?d`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:c}
    ${e.hint?d`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:c}`}},ie=n=>`[id="${CSS.escape(n)}"]`;function Te(n){return[n.error?`${n.id}-error`:"",n.hint?`${n.id}-hint`:""].filter(e=>e).join(" ")||c}function Pe(n){for(let e of n.querySelectorAll("select[data-value]")){let t=e.dataset.value;e.value!==t&&(e.value=t)}}var De=$`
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
`;var G=class{constructor(e,t){this.host=e;this.options=t;e.addController(this)}host;options;#e=null;asking=!1;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#i)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#i),window.removeEventListener("beforeunload",Ye)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",Ye):window.removeEventListener("beforeunload",Ye)}save(e){if(this.#e!==null)return this.#e.then(r=>r&&!this.host.dirty);let t=e().finally(()=>this.#e=null);return this.#e=t,this.track(t)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){if(this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected))return!1;if(!this.host.dirty)return!0;this.asking=!0;try{return await this.options.ask()}finally{this.asking=!1}}#i=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:t}=e.detail;this.mayDiscard().then(r=>{if(r){this.options.discard();let{Turbo:i}=globalThis;i?i.visit(t):location.assign(t)}})}};function Ye(n){n.preventDefault(),n.returnValue=""}var nr=/^[a-z0-9][a-z0-9_-]{0,63}$/,Qr=/^[A-Za-z_][A-Za-z0-9_-]*$/,ei=/^[A-Za-z_]\w*$/,ir=/^[A-Za-z_]\w*(\.\w+)*$/;var sr=["none","bearer","api_key","basic"];function Xe(n){return{id:n?.id??"",name:n?.name??"",baseUrl:n?.baseUrl??"https://",authType:n?.authType??"none",authHeader:n?.authHeader??"",secret:"",user:"",password:""}}function q(n){switch(n.authType){case"none":return"";case"basic":return n.user===""&&n.password===""?"":`${n.user}:${n.password}`;default:return n.secret}}function Qe(n){let e=q(n);return{id:n.id.trim(),name:n.name.trim(),baseUrl:n.baseUrl.trim(),authType:n.authType,...n.authType==="api_key"?{authHeader:n.authHeader.trim()}:{},...e!==""?{secret:e}:{}}}function or(n){let e={};return nr.test(n.id.trim())||(e.id="sources.id.invalid"),n.name.trim()===""&&(e.name="sources.name.missing"),/^https:\/\/[^/\s]+/i.test(n.baseUrl.trim())||(e.baseUrl="sources.connection.https"),n.authType==="api_key"&&n.authHeader.trim()===""&&(e.authHeader="sources.connection.header"),e}var ne=["load","find","update","create"],et={load:["GET"],find:["GET","POST"],update:["PATCH","PUT","POST"],create:["POST","PUT"]},tt=["text","number","bool","date","datetime"];function _e(n){let e={};for(let t of ne){let r=n?.operations[t];e[t]={method:r?.method??et[t][0],path:r?.path??""}}return{name:n?.name??"",label:n?.label??"",connection:n?.connection??"",idField:n?.idField??"id",listPath:n?.listPath??"",subset:Object.entries(n?.subset??{}).map(([t,r])=>({key:t,value:r})),operations:e,fields:(n?.fields??[]).map(t=>({name:t.name,label:t.label??t.name,type:t.type??"text",path:t.path??t.name,writable:t.writable===!0}))}}function rt(n){return n.operations.update.path.trim()!==""||n.operations.create.path.trim()!==""}function it(n){let e={};for(let r of ne){let i=n.operations[r];i.path.trim()!==""&&(e[r]={method:i.method,path:i.path.trim()})}let t=rt(n);return{name:n.name.trim(),label:n.label.trim(),connection:n.connection,idField:n.idField,listPath:n.listPath.trim(),subset:Object.fromEntries(n.subset.filter(r=>r.key.trim()!=="").map(r=>[r.key.trim(),r.value])),operations:e,fields:n.fields.map(r=>({name:r.name.trim(),label:r.label.trim()||r.name.trim(),type:r.type,path:r.path.trim()||r.name.trim(),writable:t&&r.writable}))}}function ar(n){let e={};n.name.trim()===""?e.name="sources.name.missing":Qr.test(n.name.trim())||(e.name="sources.model.name"),n.label.trim()===""&&(e.label="sources.name.missing"),n.connection===""&&(e.connection="sources.model.connection");for(let r of["load","update"]){let i=n.operations[r].path.trim();i!==""&&!i.includes("{id}")&&(e[`operations.${r}`]="sources.model.idPlaceholder")}if(n.listPath.trim()!==""&&!ir.test(n.listPath.trim())&&(e.listPath="sources.model.path"),n.fields.length===0)return e.fields="sources.model.noFields",e;let t=new Set;return n.fields.forEach((r,i)=>{let s=r.name.trim(),o=r.path.trim()||s;ei.test(s)?t.has(s)?e[`fields.${i}`]="sources.model.fieldDuplicate":ir.test(o)||(e[`fields.${i}`]="sources.model.path"):e[`fields.${i}`]="sources.model.fieldName",t.add(s)}),t.has(n.idField)||(e.idField="sources.model.idField"),e}function lr(n,e){let t=(n.path.split(".").at(-1)??"feld").replace(/^[^A-Za-z_]/,"_$&"),r=t;for(let s=2;e.includes(r);s++)r=`${t}_${s}`;let i=tt.includes(n.type)?n.type:"text";return{name:r,label:r,type:i,path:n.path,writable:!1}}function nt(n,e="",t=0){if(n===null||typeof n!="object"||Array.isArray(n))return[];let r=[];for(let[i,s]of Object.entries(n)){if(!/^[A-Za-z_]\w*$/.test(i))continue;let o=e===""?i:`${e}.${i}`;Array.isArray(s)?r.push({depth:t,key:i,path:o,kind:"list",value:String(s.length)}):s!==null&&typeof s=="object"?(r.push({depth:t,key:i,path:o,kind:"group"}),r.push(...nt(s,o,t+1))):r.push({depth:t,key:i,path:o,kind:"leaf",value:JSON.stringify(s)})}return r}var dr=["=","!=","<","<=",">",">=","empty","not_empty"],cr={"=":"sources.op.eq","!=":"sources.op.ne","<":"sources.op.lt","<=":"sources.op.le",">":"sources.op.gt",">=":"sources.op.ge",empty:"sources.op.empty",not_empty:"sources.op.notEmpty"};function st(n){return n!=="empty"&&n!=="not_empty"}function ot(n){let e=n?.intervalMinutes??15,t=e>=60&&e%60===0;return{id:n?.id??"",name:n?.name??"",model:n?.model??"",conditions:(n?.conditions??[]).map(r=>({field:r.field,operator:r.operator,value:r.value===null?"":String(r.value)})),definitionId:n?.definitionId??"",inputs:{...n?.inputs??{}},every:t?e/60:e,unit:t?"h":"min",lockDays:n?.lockDays??7,active:n?.active??!1}}function ur(n){return Math.round(n.unit==="h"?n.every*60:n.every)}function ti(n,e){if(!st(n.operator))return null;if(e==="number"){let t=Number(n.value.replace(",","."));return n.value.trim()===""||Number.isNaN(t)?null:t}return e==="bool"?n.value==="true":n.value}function pr(n,e){let t=new Map(e.map(r=>[r.name,r.type]));return{id:n.id.trim(),name:n.name.trim()||n.id.trim(),model:n.model,conditions:n.conditions.filter(r=>r.field!=="").map(r=>({field:r.field,operator:r.operator,value:ti(r,t.get(r.field))})),definitionId:n.definitionId,inputs:Object.fromEntries(Object.entries(n.inputs).filter(([,r])=>r!=="")),intervalMinutes:ur(n),lockDays:n.lockDays,active:n.active}}function hr(n,e){let t={};nr.test(n.id.trim())||(t.id="sources.id.invalid"),n.model===""&&(t.model="sources.trigger.model"),n.definitionId===""&&(t.definitionId="sources.trigger.workflow");for(let r of e)r.required&&!n.inputs[r.name]&&(t[`inputs.${r.name}`]="sources.trigger.inputRequired");return ur(n)>=5||(t.intervalMinutes="sources.trigger.interval"),n.lockDays>=1||(t.lockDays="sources.trigger.lock"),t}var ri=/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/,ii=/^[A-Za-z_][A-Za-z0-9_]{0,63}$/,ni=/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/,fr=["GET","POST","PUT","PATCH","DELETE"],se=["POST","PUT","PATCH"];function at(n){return{name:n?.name??"",label:n?.label??"",connection:n?.connection??"",method:n?.method??"POST",path:n?.path??"",schema:n?.requestSchema?si(n.requestSchema):"",responseFields:(n?.responseFields??[]).map(e=>({name:e.name,path:e.path}))}}function si(n){try{return JSON.stringify(JSON.parse(n),null,2)}catch{return n}}function mr(n){let e=se.includes(n.method);return{name:n.name.trim(),label:n.label.trim(),connection:n.connection,method:n.method,path:n.path.trim(),requestSchema:e&&n.schema.trim()!==""?n.schema.trim():null,responseFields:n.responseFields.filter(t=>t.name.trim()!==""||t.path.trim()!=="").map(t=>({name:t.name.trim(),path:t.path.trim()}))}}function gr(n){let e={},t=n.name.trim();t===""?e.name="sources.name.missing":ri.test(t)||(e.name="sources.model.name"),n.label.trim()===""&&(e.label="sources.name.missing"),n.connection===""&&(e.connection="sources.model.connection");let r=n.path.trim();if((!r.startsWith("/")||/^\/\//.test(r)||/\s/.test(r))&&(e.path="sources.endpoint.pathInvalid"),se.includes(n.method)&&n.schema.trim()!==""){let s;try{s=JSON.parse(n.schema)}catch{e.requestSchema="sources.endpoint.schemaJson"}!e.requestSchema&&(s===null||typeof s!="object"||Array.isArray(s)||s.type!=="object")&&(e.requestSchema="sources.endpoint.schemaRoot")}let i=new Set;return n.responseFields.forEach((s,o)=>{let a=s.name.trim(),l=s.path.trim();a===""&&l===""||(ii.test(a)?i.has(a)?e[`responseFields.${o}`]="sources.model.fieldDuplicate":ni.test(l)||(e[`responseFields.${o}`]="sources.model.path"):e[`responseFields.${o}`]="sources.model.fieldName",i.add(a))}),e}function oi(n,e,t=Date.now()){let r=Math.floor((t-new Date(e).getTime())/6e4);if(!(r>=1))return n("sources.when.now");if(r<60)return n("sources.when.minutes",{n:r});let i=Math.floor(r/60);return i<24?n("sources.when.hours",{n:i}):n("sources.when.days",{n:Math.floor(i/24)})}function br(n,e,t=Date.now()){let r=`sources.audit.${e.action.split(".").at(-1)??e.action}`,i=n(r),s=Array.isArray(e.detail.changed)?e.detail.changed.filter(a=>typeof a=="string"):[],o=n("sources.audit.entry",{action:i!==r?i:n("sources.audit.other",{action:e.action}),actor:e.actor.name||e.actor.id,when:oi(n,e.at,t)});return s.length>0?o+n("sources.audit.changed",{fields:s.join(", ")}):o}var ai=5,E=class{constructor(e,t,r){this.host=e;this.draft=t;this.id=r;this.#e=this.key(t)}host;draft;id;saving=!1;errors={};usage=null;#e;#t=null;#i=null;#r=new AbortController;key(e){return JSON.stringify(e)}fieldOf(e){return e}loadUsage(e,t,r){return Promise.resolve(null)}follow(){}forgetSecrets(){}get dirty(){return this.key(this.draft)!==this.#e}get entered(){return this.dirty}get locked(){return this.usage?.some(e=>e.ids.length>0)??!1}close(){this.#r.abort(),this.forgetSecrets()}loadDetails(){this.#r.abort();let{signal:e}=this.#r=new AbortController,{api:t}=this.host,{id:r}=this;t===null||r===null||(this.#i=null,(async()=>this.loadUsage(t,r,e))().then(i=>{e.aborted||(this.usage=i,this.host.update())},()=>{}),(async()=>t.sourceAudit(this.auditType,r,ai,e))().then(({entries:i})=>()=>this.#t=i,i=>()=>this.#i=this.host.errorText(b.from(i))).then(i=>{e.aborted||(i(),this.host.update())}))}patch(e){this.draft={...this.draft,...e},this.host.notify(this,null),this.follow()}async save(){let{api:e}=this.host;if(e===null||this.saving)return!1;let t=Object.entries(this.validate(this.draft));if(t.length>0)return this.reject(Object.fromEntries(t.map(([s,o])=>[s,this.host.t(o)]))),!1;let r=this.draft,i=this.id===null;this.errors={},this.saving=!0,this.host.notify(this,null);try{return this.accept(await this.send(e,r),r),this.host.saved(this,i),!0}catch(s){return this.fail(s),!1}finally{this.saving=!1,this.host.update()}}accept(e,t){let r=this.draftOf(e),i=r[this.idField];this.id=i,this.draft=this.draft===t?r:{...this.draft,[this.idField]:i},this.#e=this.key(r)}fail(e){let t=b.from(e),r=Object.entries(t.fields);t.code==="exists"?this.reject({[this.idField]:this.host.t(`sources.${this.idField}.taken`)}):r.length>0?this.reject(Object.fromEntries(r.map(([i,s])=>[this.fieldOf(i),s.join(" ")]))):this.host.notify(this,{ok:!1,text:this.host.errorText(t)})}reject(e){this.errors=e;let t=Object.entries(e),r=t.filter(([s])=>!this.shows(s)).map(([,s])=>s),i=r.length<t.length?[this.host.t("error.fieldsTitle")]:[];this.host.notify(this,{ok:!1,text:[...i,...r].join(" ")}),this.host.fields.focus('[aria-invalid="true"]')}render(e){let{t}=this.host;return d`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="source-title"
      aria-busy=${this.saving?"true":c}
      @submit=${r=>{r.preventDefault(),this.host.save()}}
    >
      <h3 id="source-title" part="subtitle" tabindex="-1">${this.title()}</h3>
      ${this.renderFields()} ${this.#n()}
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${this.saving?"true":c}
        >
          ${t("action.save")}
        </button>
        ${this.id===null?c:d`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                ?data-locked=${this.locked}
                aria-disabled=${this.locked?"true":c}
                aria-describedby=${this.locked?"source-locked":c}
                @click=${()=>{this.locked||e()}}
              >
                ${t("action.delete")}
              </button>`}
        <span role="status" part="hint" class="hint"
          >${this.dirty?t("state.unsaved"):c}</span
        >
      </div>
      ${this.locked?d`<p id="source-locked" class="hint" part="hint">${t("sources.deleteLocked")}</p>`:c}
      ${this.id===null?c:this.#c()}
    </form>`}get unused(){return null}#n(){if(this.usage===null)return c;let e=this.usage.filter(t=>t.ids.length>0);return d`<div data-usage>
      ${e.length===0&&this.unused!==null?d`<p class="hint" part="hint">${this.unused}</p>`:e.map(t=>d`<p class="inline" part="text">
                  <strong>${t.label}</strong>
                  ${t.ids.map(r=>{let i=this.host.link(t.area,r);return i===null?d`<span class="mono">${r}</span>`:d`<button type="button" class="link mono" part="link" @click=${i}>
                          ${r}
                        </button>`})}
                </p>`)}
    </div>`}#c(){let{t:e,dateTime:t}=this.host;return d`<details part="audit" data-audit>
      <summary part="audit-title">${e("sources.audit")}</summary>
      ${this.#i!==null?this.host.banner(this.#i,()=>this.loadDetails()):this.#t===null?d`<p class="hint" part="hint">${e("runner.loading")}</p>`:this.#t.length===0?d`<p class="hint" part="hint">${e("sources.audit.none")}</p>`:d`<ul part="list">
                  ${this.#t.map(r=>d`<li part="item">
                        <span part="text">${br(e,r)}</span>
                        <span class="hint" part="hint">${t(r.at)}</span>
                      </li>`)}
                </ul>`}
    </details>`}};var Re={secret:"",user:"",password:""},oe=class extends E{area="connections";auditType="connection";idField="id";#e;#t=!1;#i=null;#r=null;constructor(e,t){super(e,Xe(t),t?.id??null),this.#e=t?.secretStored??!1}title(){let{t:e}=this.host;return this.id===null?e("sources.connection.newTitle"):e("sources.connection.label",{id:this.id})}key(e){return JSON.stringify(e.id!==""&&e.id===this.id?{...e,...Re}:e)}get entered(){return this.dirty||q(this.draft)!==""}draftOf(e){return Xe(e)}validate(e){let t=this.id!==null&&this.#t&&q(e)!=="";return{...or(e),...t?{secret:"sources.connection.secretPending"}:{}}}send(e,t){return this.id===null?e.createConnection(Qe(t)):e.updateConnection(this.id,Qe({...t,...Re}))}accept(e,t){super.accept(e,t),this.#e=e.secretStored,this.#r=null,this.forgetSecrets()}remove(e,t){return e.deleteConnection(t)}forgetSecrets(){this.#t=!1,(q({...this.draft,authType:"basic"})!==""||this.draft.secret!=="")&&(this.draft={...this.draft,...Re}),this.host.update()}async loadUsage(e,t,r){let{models:i,endpoints:s=[]}=await e.connectionUsage(t,r),{t:o}=this.host;return[{label:o("sources.connection.usage",{n:i.length}),area:"models",ids:i},{label:o("sources.connection.usageEndpoints",{n:s.length}),area:"endpoints",ids:s}]}get unused(){return this.host.t("sources.connection.usage.none")}shows(e){return["id","name","baseUrl","authType"].includes(e)||e==="authHeader"&&this.draft.authType==="api_key"||e==="secret"&&this.draft.authType!=="none"&&(this.id===null||this.#t)}patch(e){this.#r=null,super.patch(e)}async#n(){let{api:e,t}=this.host,r=q(this.draft);if(!(e===null||this.id===null||this.#i!==null)){if(r===""){this.reject({secret:t("sources.connection.secretMissing")});return}this.errors={},this.#i="replace",this.host.notify(this,null);try{this.#e=(await e.replaceSecret(this.id,r)).secretStored,this.#r=null,this.forgetSecrets(),this.host.notify(this,{ok:!0,text:t("sources.connection.replaced")}),this.host.fields.focus("[data-replace]"),this.loadDetails()}catch(i){this.fail(i)}finally{this.#i=null,this.host.update()}}}#c(){this.errors={},this.forgetSecrets(),this.host.notify(this,null),this.host.fields.focus("[data-replace]")}async#s(){let{api:e}=this.host;if(!(e===null||this.id===null||this.#i!==null)){this.#i="test",this.#r=null,this.host.notify(this,null);try{this.#r=await e.testConnection(this.id)}catch(t){this.fail(t)}finally{this.#i=null,this.host.update()}}}renderFields(){let{t:e,fields:t}=this.host,{draft:r,errors:i}=this;return d`<div class="columns">
        ${t.text({id:"connection-id",label:e("sources.id"),hint:e("sources.id.fixed"),error:i.id,value:r.id,mono:!0,readOnly:this.id!==null||this.saving,set:s=>this.patch({id:s})})}
        ${t.text({id:"connection-name",label:e("sources.name"),error:i.name,value:r.name,set:s=>this.patch({name:s})})}
        ${t.text({id:"connection-url",label:e("sources.connection.baseUrl"),hint:e("sources.connection.baseUrl.hint"),error:i.baseUrl,value:r.baseUrl,mono:!0,inputMode:"url",wide:!0,set:s=>this.patch({baseUrl:s})})}
        ${t.select({id:"connection-auth",label:e("sources.connection.auth"),error:i.authType,value:r.authType,options:sr.map(s=>({value:s,label:e(`sources.connection.auth.${s}`)})),set:s=>this.patch({authType:s,...Re})})}
        ${r.authType==="api_key"?t.text({id:"connection-header",label:e("sources.connection.headerName"),error:i.authHeader,value:r.authHeader,mono:!0,placeholder:"X-Api-Key",set:s=>this.patch({authHeader:s})}):c}
      </div>
      ${r.authType==="none"?c:this.#l()}
      ${this.id===null?c:this.#d()}`}#l(){let{t:e}=this.host,t=this.id===null||this.#t;return d`<fieldset part="group" data-secret>
      <legend part="field-label" class="field-label">
        ${e(`sources.connection.secret.${this.draft.authType}`)}
      </legend>
      ${t?this.#a():d`<div class="inline">
              <span class="pill" part="pill" data-stored data-state=${this.#e?"ok":c}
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
    </fieldset>`}#a(){let{t:e,fields:t}=this.host,{draft:r,errors:i}=this,s=this.id!==null;return d`<div
        class="columns"
        @keydown=${o=>{s&&o.key==="Enter"&&(o.preventDefault(),this.host.track(this.#n()))}}
      >
        ${r.authType==="basic"?d`${t.text({id:"connection-user",label:e("sources.connection.user"),error:i.secret,value:r.user,set:o=>this.patch({user:o})})}
              ${t.text({id:"connection-password",label:e("sources.connection.password"),type:"password",value:r.password,set:o=>this.patch({password:o})})}`:t.text({id:"connection-secret",label:e(`sources.connection.secret.${r.authType}`),error:i.secret,type:"password",wide:!0,value:r.secret,set:o=>this.patch({secret:o})})}
      </div>
      ${s?d`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                data-replace-apply
                aria-disabled=${this.#i==="replace"?"true":c}
                @click=${()=>this.host.track(this.#n())}
              >
                ${e("sources.connection.replaceApply")}
              </button>
              <button
                type="button"
                part="button"
                data-replace-cancel
                @click=${()=>this.#c()}
              >
                ${e("action.cancel")}
              </button>
            </div>`:c}`}#d(){let{t:e}=this.host,t=this.#r;return d`<div class="inline">
        <button
          type="button"
          part="button"
          data-test
          aria-describedby="connection-test-hint"
          aria-disabled=${this.#i==="test"?"true":c}
          @click=${()=>{this.#s()}}
        >
          ${e("sources.connection.test")}
        </button>
        <span role="status" class="inline"
          >${t===null?c:d`<span
                    class="pill"
                    part="pill"
                    data-test-result
                    data-state=${t.ok?"ok":"error"}
                    >${t.status===null?e("sources.connection.testFailed",{ms:t.durationMs}):e("sources.connection.testResult",{status:t.status,ms:t.durationMs})}</span
                  >
                  ${!t.ok&&t.message?d`<span part="text">${t.message}</span>`:c}`}</span
        >
      </div>
      <p id="connection-test-hint" class="hint" part="hint">
        ${e("sources.connection.testHint")}
      </p>`}};var vr=/^responseFields\.(\d+)\.(name|path)$/,ae=class extends E{area="endpoints";auditType="endpoint";idField="name";constructor(e,t){super(e,at(t),t?.name??null)}title(){let{t:e}=this.host;return this.id===null?e("sources.endpoint.newTitle"):e("sources.endpoint.label",{id:this.id})}draftOf(e){return at(e)}validate(e){return Object.fromEntries(Object.entries(gr(e)).map(([t,r])=>[/^responseFields\.\d+$/.test(t)?`${t}.${r==="sources.model.path"?"path":"name"}`:t,r]))}send(e,t){let r=mr(t);return this.id===null?e.createEndpoint(r):e.updateEndpoint(this.id,r)}remove(e,t){return e.deleteEndpoint(t)}fieldOf(e){let t=/^responseFields\.(.+)$/.exec(e)?.[1],r=this.draft.responseFields.findIndex(i=>i.name.trim()===t);return t!==void 0&&r>=0?`responseFields.${r}.name`:e}shows(e){return["name","label","connection","method","path","responseFields"].includes(e)||e==="requestSchema"&&se.includes(this.draft.method)||Number(vr.exec(e)?.[1])<this.draft.responseFields.length}#e(e){e.length!==this.draft.responseFields.length&&(this.errors=Object.fromEntries(Object.entries(this.errors).filter(([t])=>!vr.test(t)))),this.patch({responseFields:e})}renderFields(){let{t:e,fields:t,lists:r}=this.host,{draft:i,errors:s}=this,o=[...i.path.matchAll(/\{([A-Za-z_]\w*)\}/g)].map(a=>a[1]);return d`<div class="columns">
        ${t.text({id:"endpoint-name",label:e("sources.name"),hint:e("sources.id.fixed"),error:s.name,value:i.name,mono:!0,readOnly:this.id!==null||this.saving,set:a=>this.patch({name:a})})}
        ${t.text({id:"endpoint-label",label:e("sources.endpoint.title"),error:s.label,value:i.label,set:a=>this.patch({label:a})})}
        ${t.select({id:"endpoint-connection",label:e("sources.model.connectionLabel"),error:s.connection,value:i.connection,none:e("sources.model.connectionChoose"),options:(r.connections??[]).map(a=>({value:a.id,label:`${a.name} (${a.id})`})),set:a=>this.patch({connection:a})})}
        ${t.select({id:"endpoint-method",label:e("sources.endpoint.method"),error:s.method,value:i.method,options:fr.map(a=>({value:a,label:a})),set:a=>this.patch({method:a})})}
        ${t.text({id:"endpoint-path",label:e("sources.endpoint.path"),hint:o.length>0?e("sources.endpoint.pathParams",{params:o.join(", ")}):e("sources.endpoint.path.hint"),error:s.path,value:i.path,mono:!0,wide:!0,placeholder:"/kunden/{kundeId}/kontakte",set:a=>this.patch({path:a})})}
        ${se.includes(i.method)?t.area({id:"endpoint-schema",label:e("sources.endpoint.schema"),hint:e("sources.endpoint.schema.hint"),error:s.requestSchema,value:i.schema,mono:!0,rows:14,wide:!0,set:a=>this.patch({schema:a})}):t.hint(e("sources.endpoint.noBody"))}
      </div>
      ${this.#t()}`}#t(){let{t:e,fields:t}=this.host,r=this.draft.responseFields,i=this.errors.responseFields,s=(o,a)=>this.#e(r.map((l,u)=>u===o?{...l,...a}:l));return d`<fieldset part="group" data-response>
      <legend part="field-label" class="field-label">${e("sources.endpoint.response")}</legend>
      ${r.map((o,a)=>d`<div class="row" part="row" data-row=${a}>
            ${t.text({id:`response-${a}-name`,label:e("sources.name"),error:this.errors[`responseFields.${a}.name`],value:o.name,mono:!0,set:l=>s(a,{name:l})})}
            ${t.text({id:`response-${a}-path`,label:e("sources.model.fieldPath"),error:this.errors[`responseFields.${a}.path`],value:o.path,mono:!0,placeholder:"data.id",set:l=>s(a,{path:l})})}
            ${t.remove(e("sources.endpoint.responseRemove",{name:o.name||String(a+1)}),()=>this.#e(r.filter((l,u)=>u!==a)),"response-add")}
          </div>`)}
      ${i?d`<p class="error" part="error">${i}</p>`:c}
      ${t.add("response-add",e("sources.endpoint.responseAdd"),()=>this.#e([...r,{name:"",path:""}]),`response-${r.length}-name`)}
      <p class="hint" part="hint">${e("sources.endpoint.response.hint")}</p>
    </fieldset>`}};var yr=/^fields\.(\d+)\.(name|path)$/;function li(){let n=_e(null);return n.fields.push({name:"id",label:"ID",type:"text",path:"id",writable:!1}),n}var le=class extends E{area="models";auditType="model";idField="name";#e=new Map;#t=-1;#i="";#r=null;#n=null;constructor(e,t){super(e,t===null?li():_e(t),t?.name??null),this.#t=this.draft.fields.findIndex(r=>r.name===this.draft.idField)}title(){let{t:e}=this.host;return this.id===null?e("sources.model.newTitle"):e("sources.model.label",{id:this.id})}draftOf(e){return _e(e)}validate(e){return Object.fromEntries(Object.entries(ar(e)).map(([t,r])=>[/^fields\.\d+$/.test(t)?`${t}.${r==="sources.model.path"?"path":"name"}`:t,r]))}send(e,t){let r=it(t);return this.id===null?e.createModel(r):e.updateModel(this.id,r)}remove(e,t){return e.deleteModel(t)}close(){super.close(),this.#n?.abort(),this.#n=null,this.#r=null,this.#i=""}fieldOf(e){let t=/^fields\.(.+)$/.exec(e)?.[1];if(t===void 0)return e;let r=this.draft.fields.findIndex(i=>i.name.trim()===t);return r>=0?`fields.${r}.name`:"fields"}shows(e){return["name","label","connection","listPath","fields","idField"].includes(e)||ne.some(t=>e===`operations.${t}`)||Number(yr.exec(e)?.[1])<this.draft.fields.length}async loadUsage(e,t,r){let i=await e.modelUsage(t,r),{t:s}=this.host;r.aborted||(this.#e=di(i));let o=i.definitions.map(a=>({...a,place:`${a.definitionId} v${a.version}`}));return[{label:s("sources.model.usage",{n:new Set(o.map(a=>`${a.place}|${a.step}`)).size}),area:"workflows",ids:wr(o.map(a=>[a.place,a.step]))},{label:s("sources.model.usageTriggers"),area:"triggers",ids:i.triggers}]}get unused(){return this.host.t("sources.model.usage.none")}get#c(){let{fields:e,idField:t}=this.draft;return e[this.#t]?.name!==t&&(this.#t=e.findIndex(r=>r.name===t)),this.#t}#s(e,t){let{t:r}=this.host;if(this.id!==null&&t===this.#c)return r("sources.model.idFieldLocked");let i=this.#e.get(e.name);return i===void 0?null:r("sources.model.fieldUsed",{where:i})}#l(e,t={}){e.length!==this.draft.fields.length&&(this.errors=Object.fromEntries(Object.entries(this.errors).filter(([r])=>!yr.test(r)))),this.patch({...t,fields:e})}#a(e,t){let r=this.draft.fields[e],{name:i}=t,s=i!==void 0&&(r.path===""||r.path===r.name),o={...r,...t,...s?{path:i}:{}};this.#l(this.draft.fields.map((a,l)=>l===e?o:a),i!==void 0&&e===this.#c?{idField:i}:{})}async#d(){let{api:e}=this.host,t=this.#i.trim();if(e===null||t===""||this.draft.connection===""||this.#n!==null)return;let r=this.#n=new AbortController;this.host.notify(this,null);let i=performance.now();try{let{status:s,tree:o,paths:a}=await e.sampleModel(it(this.draft),t,r.signal);if(!r.signal.aborted){let l=Math.round(performance.now()-i);this.#r={status:s,ms:l,nodes:nt(o),paths:a}}}catch(s){r.signal.aborted||(this.#r=null,this.fail(s))}finally{this.#n===r&&(this.#n=null),this.host.update()}}#u(e){return this.draft.fields.some(t=>(t.path||t.name)===e)}#o({path:e}){let t=this.#r?.paths.find(i=>i.path===e)??{path:e,type:"text"},{fields:r}=this.draft;this.#l([...r,lr(t,r.map(i=>i.name))])}renderFields(){let{t:e,fields:t,lists:r}=this.host,{draft:i,errors:s}=this;return d`<div class="columns">
        ${t.text({id:"model-name",label:e("sources.name"),hint:e("sources.id.fixed"),error:s.name,value:i.name,mono:!0,readOnly:this.id!==null||this.saving,set:o=>this.patch({name:o})})}
        ${t.text({id:"model-label",label:e("sources.model.title"),error:s.label,value:i.label,set:o=>this.patch({label:o})})}
        ${t.select({id:"model-connection",label:e("sources.model.connectionLabel"),error:s.connection,value:i.connection,none:e("sources.model.connectionChoose"),options:(r.connections??[]).map(o=>({value:o.id,label:`${o.name} (${o.id})`})),set:o=>this.patch({connection:o})})}
      </div>
      ${this.#m()}
      ${t.text({id:"model-list",label:e("sources.model.listPath"),hint:e("sources.model.listPath.hint"),error:s.listPath,value:i.listPath,mono:!0,set:o=>this.patch({listPath:o})})}
      ${this.#h()} ${this.#f()} ${this.#p()}`}#m(){let{t:e,fields:t}=this.host,r=(i,s)=>{let{operations:o}=this.draft;this.patch({operations:{...o,[i]:{...o[i],...s}}})};return d`<fieldset part="group">
      <legend part="field-label" class="field-label">${e("sources.model.operations")}</legend>
      ${ne.map(i=>{let s=e(`sources.model.op.${i}`),{method:o,path:a}=this.draft.operations[i];return d`<div class="columns" part="row" data-op=${i}>
          ${t.select({id:`op-${i}-method`,label:e("sources.model.opMethod",{op:s}),value:o,options:et[i].map(l=>({value:l,label:l})),set:l=>r(i,{method:l})})}
          ${t.text({id:`op-${i}-path`,label:e("sources.model.opPath",{op:s}),error:this.errors[`operations.${i}`],value:a,mono:!0,placeholder:e("sources.model.opEmpty"),set:l=>r(i,{path:l})})}
        </div>`})}
      <p class="hint" part="hint">${e("sources.model.opHint")}</p>
    </fieldset>`}#h(){let{t:e,fields:t}=this.host,r=this.draft.subset,i=(s,o)=>this.patch({subset:r.map((a,l)=>l===s?{...a,...o}:a)});return d`<fieldset part="group" data-subset>
      <legend part="field-label" class="field-label">${e("sources.model.subset")}</legend>
      ${r.map((s,o)=>d`<div class="row" part="row">
            ${t.text({id:`subset-${o}-key`,label:e("sources.model.subsetKey"),value:s.key,mono:!0,set:a=>i(o,{key:a})})}
            ${t.text({id:`subset-${o}-value`,label:e("sources.model.subsetValue"),value:s.value,mono:!0,set:a=>i(o,{value:a})})}
            ${t.remove(e("sources.model.subsetRemove",{name:s.key||String(o+1)}),()=>this.patch({subset:r.filter((a,l)=>l!==o)}),"subset-add")}
          </div>`)}
      ${t.add("subset-add",e("sources.model.subsetAdd"),()=>this.patch({subset:[...r,{key:"",value:""}]}),`subset-${r.length}-key`)}
      <p class="hint" part="hint">${e("sources.model.subset.hint")}</p>
    </fieldset>`}#f(){let{t:e,fields:t}=this.host,r=this.#r,i=this.#i.trim()!==""&&this.draft.connection!=="";return d`<fieldset part="group" data-sample>
      <legend part="field-label" class="field-label">${e("sources.model.sample")}</legend>
      <div
        @keydown=${s=>{s.key==="Enter"&&s.target instanceof HTMLInputElement&&(s.preventDefault(),this.#d())}}
      >
        ${t.text({id:"sample-id",label:e("sources.model.sampleId"),hint:e("sources.model.sample.hint"),value:this.#i,mono:!0,set:s=>{this.#i=s,this.host.update()}})}
      </div>
      <div class="inline">
        <button
          type="button"
          part="button"
          data-sample-fetch
          ?disabled=${!i}
          aria-disabled=${this.#n===null?c:"true"}
          @click=${()=>{this.#d()}}
        >
          ${e("sources.model.sample")}
        </button>
        <span role="status"
          >${r===null?c:d`<span
                  class="pill"
                  part="pill"
                  data-sample-result
                  data-state=${r.status<400?"ok":"error"}
                  >${e("sources.model.sampleResult",{status:r.status,ms:r.ms})}</span
                >`}</span
        >
      </div>
      ${r===null||r.nodes.length===0?c:d`<ul class="tree" part="list" data-tree>
              ${r.nodes.map(s=>d`<li part="item" data-depth=${s.depth}>${this.#g(s)}</li>`)}
            </ul>`}
    </fieldset>`}#g(e){let{t}=this.host;if(e.kind!=="leaf")return d`<span class="mono" part="text">${e.key}</span> ${e.kind==="list"?d`<span class="hint" part="hint"
                >${t("sources.model.sampleList",{n:e.value??0})}</span
              >`:c}`;let r=this.#u(e.path);return d`<button
        type="button"
        class="mono"
        part="button"
        data-path=${e.path}
        ?data-locked=${r}
        aria-disabled=${r?"true":c}
        @click=${()=>{r||this.#o(e)}}
      >
        ${e.key}: ${e.value}
      </button>
      <span class="hint" part="hint"
        >${t(r?"sources.model.sampleTaken":"sources.model.sampleTake")}</span
      >`}#p(){let{t:e,fields:t}=this.host,r=this.draft.fields,i=rt(this.draft),s=this.errors.fields??this.errors.idField;return d`<fieldset part="group" data-fields>
      <legend part="field-label" class="field-label">${e("sources.model.fields")}</legend>
      ${r.map((o,a)=>{let l=this.#s(o,a),u=o.name||String(a+1);return d`<div
          class="row fields"
          part="row"
          role="group"
          aria-label=${u}
          data-field=${o.name}
        >
          ${t.text({id:`field-${a}-name`,label:e("sources.name"),error:this.errors[`fields.${a}.name`],value:o.name,mono:!0,set:p=>this.#a(a,{name:p})})}
          ${t.text({id:`field-${a}-label`,label:e("sources.model.fieldLabel"),value:o.label,set:p=>this.#a(a,{label:p})})}
          ${t.select({id:`field-${a}-type`,label:e("sources.model.fieldType"),value:o.type,options:tt.map(p=>({value:p,label:e(`sources.type.${p}`)})),set:p=>this.#a(a,{type:p})})}
          ${t.text({id:`field-${a}-path`,label:e("sources.model.fieldPath"),error:this.errors[`fields.${a}.path`],value:o.path,mono:!0,set:p=>this.#a(a,{path:p})})}
          ${t.remove(e(l===null?"sources.removeItem":"sources.removeLocked",{name:u}),()=>this.#l(r.filter((p,h)=>h!==a)),"field-add",l)}
          <div class="full inline">
            ${t.check({id:`field-${a}-writable`,label:e("sources.model.fieldWritable"),checked:i&&o.writable,disabled:!i,set:p=>this.#a(a,{writable:p})})}
            ${l===null?c:d`<span class="hint" part="hint">${l}</span>`}
          </div>
        </div>`})}
      ${s?d`<p class="error" part="error">${s}</p>`:c}
      ${t.add("field-add",e("sources.model.fieldAdd"),()=>this.#l([...r,{name:"",label:"",type:"text",path:"",writable:!1}]),`field-${r.length}-name`)}
      <p class="hint" part="hint">${e("sources.model.fields.hint")}</p>
    </fieldset>`}};function wr(n){let e=new Map;for(let[t,r]of n)e.set(t,(e.get(t)??new Set).add(r));return[...e].map(([t,r])=>`${t} \xB7 ${[...r].join(", ")}`)}function di(n){let e=new Map;for(let{definitionId:t,version:r,step:i,fields:s}of n.definitions)for(let o of s)e.set(o,[...e.get(o)??[],[`${t} v${r}`,i]]);return new Map([...e].map(([t,r])=>[t,wr(r).join("; ")]))}function K(n){return n.activeVersion===void 0?n.status==="active"?n.version:null:n.activeVersion}var ci=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;function ct(n){return{name:n?.name??"",definitionId:n?.definitionId??"",title:n?.title??"",description:n?.description??"",active:n?.active??!1,validUntil:n?.validUntil??"",fixedInputs:{...n?.fixedInputs??{}},urlInputs:[...n?.urlInputs??[]]}}function $r(n,e,t){let r={...n.fixedInputs};t&&delete r[e];let i=n.urlInputs.filter(s=>s!==e);return{...n,fixedInputs:r,urlInputs:t?[...i,e]:i}}function Sr(n,e,t){let r={...n.fixedInputs};return t===""?(delete r[e],{...n,fixedInputs:r}):(r[e]=t,{...n,fixedInputs:r,urlInputs:n.urlInputs.filter(i=>i!==e)})}function Ie(n){let e=Object.keys(n.fixedInputs).sort().map(t=>[t,n.fixedInputs[t]]);return JSON.stringify({...n,fixedInputs:e,urlInputs:[...n.urlInputs].sort()})}function Er(n,e){let t=s=>e===null||e.includes(s),r={};for(let[s,o]of Object.entries(n.fixedInputs)){let a=o.trim();a!==""&&t(s)&&(r[s]=a)}let i=n.validUntil.trim();return{name:n.name.trim(),definitionId:n.definitionId,title:n.title.trim(),description:n.description.trim(),active:n.active,validUntil:i===""?null:i,fixedInputs:r,urlInputs:n.urlInputs.filter(t)}}function kr(n,e){let t={},r=n.name.trim();(r.length>64||!ci.test(r))&&(t.name="publications.name.invalid"),n.definitionId===""&&(t.definitionId="publications.workflow.missing"),n.validUntil.trim()!==""&&!ui(n.validUntil.trim())&&(t.validUntil="publications.validUntil.invalid");for(let i of e??[]){let s=(n.fixedInputs[i.name]??"").trim()!=="";i.required&&!s&&!n.urlInputs.includes(i.name)&&(t[`inputs.${i.name}`]="publications.inputs.uncovered")}return t}function Ar(n,e){return n.active?n.validUntil!==null&&n.validUntil<e?"expired":"active":"off"}function xr(n){let e=t=>String(t).padStart(2,"0");return`${n.getFullYear()}-${e(n.getMonth()+1)}-${e(n.getDate())}`}function Tr(n,e){return e.length===0?null:`${n}?${e.map(t=>`${encodeURIComponent(t)}=\u2026`).join("&")}`}function Ce(n){let e=n.definition,t=[];for(let i of Array.isArray(e.inputs)?e.inputs:[]){let s=lt(i),o=dt(s.name);o!==""&&t.push({name:o,label:dt(s.label)||o,required:s.required===!0,example:dt(s.beispiel)})}let r=Object.entries(lt(e.steps)).filter(([,i])=>lt(i).action==="write_data").map(([i])=>i);return{inputs:t,writeSteps:r}}function ui(n){if(!/^\d{4}-\d{2}-\d{2}$/.test(n))return!1;let e=new Date(`${n}T00:00:00Z`);return!Number.isNaN(e.getTime())&&e.toISOString().slice(0,10)===n}function lt(n){return n!==null&&typeof n=="object"&&!Array.isArray(n)?n:{}}function dt(n){return typeof n=="string"?n.trim():""}var de=class extends E{area="triggers";auditType="trigger";idField="id";#e=null;#t=null;#i=null;#r=null;#n=!1;#c;#s=null;constructor(e,t){super(e,ot(t),t?.id??null),this.#c=t?.conditions??[]}title(){let{t:e}=this.host;return this.id===null?e("sources.trigger.newTitle"):e("sources.trigger.label",{id:this.id})}draftOf(e){return this.#c=e.conditions,ot(e)}validate(e){return hr(e,this.#e??[])}send(e,t){let r=this.#l?.fields,{conditions:i,...s}=pr(t,r??[]),o={...s,conditions:r?i:i.map(u=>{let p=this.#c.filter(h=>h.field===u.field);return p.find(h=>h.operator===u.operator&&String(h.value)===String(u.value))??{...u,value:pi(p[0]?.value,u.value)}})};if(this.id===null)return e.createTrigger(o);let{id:a,...l}=o;return e.updateTrigger(this.id,l)}remove(e,t){return e.deleteTrigger(t)}close(){super.close(),this.#i?.abort(),this.#e===null&&(this.#t=null)}patch(e){this.#s=null,super.patch(e)}shows(e){return["id","model","definitionId","conditions","intervalMinutes","lockDays"].includes(e)||(this.#e??[]).some(t=>e===`inputs.${t.name}`)}get#l(){return this.host.lists.models?.find(e=>e.name===this.draft.model)??null}follow(){let{api:e,lists:t}=this.host,r=t.workflows?.find(a=>a.id===this.draft.definitionId),i=r&&(K(r)??r.version),s=r===void 0?null:`${r.id}|${i}`;if(s===this.#t||(this.#i?.abort(),this.#t=s,this.#e=null,this.#r=null,this.host.update(),e===null||r===void 0||i===void 0))return;let{signal:o}=this.#i=new AbortController;(async()=>e.definitionVersion(r.id,i,o))().then(a=>()=>this.#e=Ce(a).inputs,a=>()=>this.#r=this.host.errorText(b.from(a))).then(a=>{o.aborted||(a(),this.host.update())})}async#a(){let{api:e}=this.host;if(!(e===null||this.id===null||this.#n)){this.#n=!0,this.#s=null,this.host.notify(this,null);try{this.#s=(await e.checkTrigger(this.id)).matches}catch(t){this.fail(t)}finally{this.#n=!1,this.host.update()}}}renderFields(){let{t:e,fields:t,lists:r}=this.host,{draft:i,errors:s}=this,o=e("sources.trigger.choose");return d`<div class="columns">
        ${t.text({id:"trigger-id",label:e("sources.id"),hint:e("sources.id.fixed"),error:s.id,value:i.id,mono:!0,readOnly:this.id!==null||this.saving,set:a=>this.patch({id:a})})}
        ${t.text({id:"trigger-name",label:e("sources.name"),value:i.name,set:a=>this.patch({name:a})})}
        ${t.select({id:"trigger-model",label:e("sources.trigger.modelLabel"),hint:e("sources.trigger.model.hint"),error:s.model,value:i.model,none:o,options:(r.models??[]).filter(a=>a.operations.find).map(a=>({value:a.name,label:`${a.label} (${a.name})`})),set:a=>this.patch({model:a,conditions:[],inputs:{}})})}
        ${t.select({id:"trigger-workflow",label:e("sources.trigger.workflowLabel"),hint:e("sources.trigger.workflow.hint"),error:s.definitionId,value:i.definitionId,none:o,options:(r.workflows??[]).filter(a=>K(a)!==null||a.id===i.definitionId).map(a=>({value:a.id,label:`${a.name} (${a.id})`})),set:a=>this.patch({definitionId:a})})}
      </div>
      ${this.#d()}
      <fieldset part="group" data-inputs>
        <legend part="field-label" class="field-label">${e("sources.trigger.inputs")}</legend>
        ${this.#u()}
      </fieldset>
      <div class="columns">
        ${t.text({id:"trigger-every",label:e("sources.trigger.every"),hint:e("sources.trigger.interval"),error:s.intervalMinutes,type:"number",min:1,value:Dr(i.every),set:a=>this.patch({every:Pr(a)})})}
        ${t.select({id:"trigger-unit",label:e("sources.trigger.unit"),value:i.unit,options:["min","h"].map(a=>({value:a,label:e(`sources.trigger.unit.${a}`)})),set:a=>this.patch({unit:a})})}
        ${t.text({id:"trigger-lock",label:e("sources.trigger.lockDays"),hint:e("sources.trigger.lockDays.hint"),error:s.lockDays,type:"number",min:1,value:Dr(i.lockDays),set:a=>this.patch({lockDays:Pr(a)})})}
        ${t.check({id:"trigger-active",label:e("sources.trigger.active"),hint:e("sources.trigger.active.hint"),role:"switch",checked:i.active,set:a=>this.patch({active:a})})}
      </div>
      ${this.id===null?c:this.#o()}`}#d(){let{t:e,fields:t}=this.host,r=this.draft.conditions,i=this.#l?.fields??[],s=this.errors.conditions,o=(l,u)=>this.patch({conditions:r.map((p,h)=>h===l?{...p,...u}:p)}),a=(l,u)=>{let p=i.find(m=>m.name===l.field)?.type,h={id:`condition-${u}-value`,label:e("sources.trigger.conditionValue"),set:m=>o(u,{value:m})};return st(l.operator)?p==="bool"?t.select({...h,value:String(l.value==="true"),options:[{value:"true",label:e("sources.trigger.yes")},{value:"false",label:e("sources.trigger.no")}]}):t.text({...h,value:l.value,...p==="number"||p==="date"?{type:p}:{}}):d`<span></span>`};return d`<fieldset part="group" data-conditions>
      <legend part="field-label" class="field-label">${e("sources.trigger.conditions")}</legend>
      ${r.length===0?d`<p class="hint" part="hint">${e("sources.trigger.conditions.none")}</p>`:r.map((l,u)=>d`<div
                  class="row condition"
                  part="row"
                  role="group"
                  aria-label=${l.field||String(u+1)}
                  data-condition=${u}
                >
                  ${t.select({id:`condition-${u}-field`,label:e("sources.trigger.conditionField"),value:l.field,options:i.map(p=>({value:p.name,label:p.label||p.name})),set:p=>o(u,{field:p})})}
                  ${t.select({id:`condition-${u}-operator`,label:e("sources.trigger.conditionOperator"),value:l.operator,options:dr.map(p=>({value:p,label:e(cr[p])})),set:p=>o(u,{operator:p})})}
                  ${a(l,u)}
                  ${t.remove(e("sources.trigger.conditionRemove"),()=>this.patch({conditions:r.filter((p,h)=>h!==u)}),"condition-add")}
                </div>`)}
      ${s?d`<p class="error" part="error">${s}</p>`:c}
      ${i.length===0?c:t.add("condition-add",e("sources.trigger.conditionAdd"),()=>this.patch({conditions:[...r,{field:i[0].name,operator:"=",value:""}]}),`condition-${r.length}-field`)}
      <p class="hint" part="hint">${e("sources.trigger.conditions.hint")}</p>
    </fieldset>`}#u(){let{t:e,fields:t,lists:r,listsFailed:i}=this.host;if(this.draft.definitionId==="")return d`<p class="hint" part="hint">${e("sources.trigger.inputs.choose")}</p>`;if(this.#r!==null)return d`<p part="text">${e("sources.trigger.inputs.failed")}</p>
        ${this.host.banner(this.#r,()=>{this.#t=null,this.follow()})}`;if(this.#e===null)return r.workflows!==void 0&&this.#t===null||r.workflows===void 0&&i?d`<p part="text">${e("sources.trigger.inputs.failed")}</p>`:d`<p class="hint" part="hint">${e("runner.loading")}</p>`;if(this.#e.length===0)return d`<p class="hint" part="hint">${e("sources.trigger.inputs.none")}</p>`;let s=(this.#l?.fields??[]).map(o=>({value:o.name,label:`${o.label||o.name} (${o.name})`}));return d`${this.#e.map((o,a)=>d`<div data-input=${o.name}>
          ${t.select({id:`input-${a}`,label:e("sources.trigger.inputField",{name:o.name}),hint:[o.label,o.required?e("sources.trigger.required"):""].filter(l=>l).join(" "),error:this.errors[`inputs.${o.name}`],value:this.draft.inputs[o.name]??"",none:e("sources.trigger.inputNone"),options:s,set:l=>this.patch({inputs:{...this.draft.inputs,[o.name]:l}})})}
        </div>`)}`}#o(){let{t:e}=this.host;return d`<div class="inline">
      <button
        type="button"
        part="button"
        data-check
        aria-disabled=${this.#n?"true":c}
        @click=${()=>{this.#a()}}
      >
        ${e("sources.trigger.check")}
      </button>
      <span role="status" part="text" data-check-result
        >${this.#s===null?c:e("sources.trigger.checkResult",{n:this.#s})}</span
      >
    </div>`}};function pi(n,e){return typeof e!="string"?e:typeof n=="number"&&e.trim()!==""&&Number.isFinite(Number(e))?Number(e):typeof n=="boolean"&&["true","false"].includes(e)?e==="true":e}var Pr=n=>n===""?Number.NaN:Number(n),Dr=n=>Number.isNaN(n)?"":String(n);var hi={...I,...P},Z={connections:{texts:"connection",async lists(n,e){let{connections:t}=await n.connections(e);return{connections:t,items:t.map(r=>({id:r.id,title:r.name,sub:r.id}))}},load:async(n,e,t,r)=>new oe(n,await e.connection(t,r)),create:n=>new oe(n,null)},models:{texts:"model",hint:"sources.model.hostHint",async lists(n,e,t){let[{models:r},{connections:i}]=await Promise.all([n.restModels(e),n.connections(e)]),s=r.map(o=>({id:o.name,title:o.label,sub:t("sources.model.via",{name:o.name,connection:o.connection})}));return{connections:i,items:s}},load:async(n,e,t,r)=>new le(n,await e.restModel(t,r)),create:n=>new le(n,null)},endpoints:{texts:"endpoint",hint:"sources.endpoint.listHint",async lists(n,e){let[{endpoints:t},{connections:r}]=await Promise.all([n.endpoints(e),n.connections(e)]),i=t.map(s=>({id:s.name,title:s.label,sub:`${s.method} ${s.path} \xB7 ${s.connection}`}));return{connections:r,items:i}},load:async(n,e,t,r)=>new ae(n,await e.endpoint(t,r)),create:n=>new ae(n,null)},triggers:{texts:"trigger",async lists(n,e,t){let[{triggers:r},{models:i},{definitions:s}]=await Promise.all([n.triggers(e),n.dataModels(!1,e),n.definitions(e)]),o=r.map(a=>({id:a.id,title:a.name,sub:t("sources.trigger.via",{model:a.model,workflow:a.definitionId})}));return{models:i,workflows:s,items:o}},load:async(n,e,t,r)=>new de(n,await e.trigger(t,r)),create:n=>new de(n,null)}},ut=Object.keys(Z),Me=n=>ut.find(e=>e===n)??"connections",Ue=class extends S{static styles=[C,M,De,Ae];static properties={area:{reflect:!0},sourceId:{attribute:"source-id",reflect:!0}};#e=new R(this);#t=new G(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("sources.switch.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#p()});#i=null;#r=null;#n=null;#c=null;#s="connections";#l=null;#a=null;#d=null;#u=null;#o=null;#m=null;#h=null;#f;constructor(){super(),this.area=null,this.sourceId=null;let e=()=>this.#i,t=()=>this.#a??{},r=()=>this.#o!==null,i=(s,o)=>this.t(s,o);this.#f={get api(){return e()},get lists(){return t()},get listsFailed(){return r()},t:i,fields:new z(i,(...s)=>this.moveFocus(...s)),update:()=>this.requestUpdate(),notify:(s,o)=>{s===this.#d&&(this.#h=o,this.requestUpdate())},save:()=>{this.save()},track:s=>this.#t.track(s),saved:(s,o)=>this.#w(s,o),errorText:s=>this.errorText(s),dateTime:s=>this.dateTime(s),banner:(s,o)=>this.renderBanner(s,o),link:(s,o)=>{let a=ut.find(l=>l===s);return a===void 0?null:()=>{this.#v(a,o,!1,!0)}}}}get catalog(){return hi}get loaded(){return this.#a!==null}get dirty(){return this.#d?.dirty??!1}get entered(){return this.#d?.entered??!1}save(){return this.#t.save(async()=>await this.#d?.save()??!1)}async refresh(){let e=this.#i;if(e===null)return;this.#r?.abort();let{signal:t}=this.#r=new AbortController;try{let{dataSources:r=!1}=await e.capabilities(t);if(t.aborted||(this.#o=null,this.#c=r,this.requestUpdate(),!r))return;this.#d!==null?this.#d.loadDetails():this.#n===null&&this.#$();let i=await Z[this.#s].lists(e,t,this.#f.t);if(t.aborted)return;this.#a=i,this.#d?.follow()}catch(r){if(t.aborted)return;this.#o=this.errorText(b.from(r))}this.requestUpdate()}forget(){this.#e.close(),this.#p(),this.#c=null,this.#a=null,this.#h=null}start(){this.stop(),this.#o=null,this.#i=this.connect(),this.dirty||(this.#g(Me(this.area)),this.#l=this.sourceId||null,this.#d=null,this.#m=null),this.refresh()}stop(){this.#i=null,this.#r?.abort(),this.#r=null,this.#n?.abort(),this.#n=null,this.#d?.close()}updated(e){super.updated(e),Pe(this.renderRoot),Me(this.area)!==this.#s||(this.sourceId||null)!==this.#l?this.#u===null&&this.#v(Me(this.area),this.sourceId||null):this.#u==="host"&&this.#t.asking&&this.#e.close()}#g(e){e!==this.#s&&(this.#s=e,this.#a=null)}#p(){this.#d?.close(),this.#d=null}async#v(e,t,r=!1,i=!1){let s=this.#l;this.#u=i?"user":"host";let o=await this.#t.mayDiscard();if(this.#u=null,!o){this.#b(),(!i||this.#l!==s)&&this.#y();return}i||(e=Me(this.area),t=this.sourceId||null);let a=e!==this.#s;this.#p(),this.#g(e),this.#l=t,this.#h=null,this.#d=r?Z[e].create(this.#f):null,this.#b(),i&&this.#y(),a&&(this.#o=null,this.refresh()),await this.#$(),i&&(r||t!==null)&&this.moveFocus("#source-title")}#b(){this.area=this.#s,this.sourceId=this.#l,this.requestUpdate()}#x(){this.#u===null&&(this.#b(),this.#y())}#y(){this.emit("wf-source-change",{area:this.#s,sourceId:this.#l})}async#$(){this.#n?.abort(),this.#n=null,this.#m=null,this.requestUpdate();let e=this.#i,t=this.#l;if(e===null||t===null||this.#c!==!0)return;let{signal:r}=this.#n=new AbortController;try{let i=await Z[this.#s].load(this.#f,e,t,r);if(r.aborted)return;this.#d=i,i.loadDetails(),i.follow()}catch(i){if(r.aborted)return;this.#m=this.errorText(b.from(i))}this.requestUpdate()}#w(e,t){e===this.#d&&(this.#h={ok:!0,text:this.t("sources.saved",{id:e.id??""})},t&&(this.#l=e.id,this.#x())),this.refresh()}async#k(e){let t=this.#i,{id:r}=e;if(!(r===null||!await this.#e.ask({title:this.t("sources.delete.title",{id:r}),text:this.t("sources.delete.text"),confirm:this.t("action.delete"),cancel:this.t("action.cancel")})||t===null)){this.#h=null;try{await e.remove(t,r)}catch(s){let o=b.from(s),a=Object.values(o.fields).flat().join(" ");this.#f.notify(e,{ok:!1,text:a||this.errorText(o)});return}e===this.#d&&(this.#p(),this.#l=null,this.#h={ok:!0,text:this.t("sources.deleted",{id:r})},this.#b(),this.#y(),this.moveFocus("h2")),this.refresh()}}render(){return d`
      ${this.renderDiscarded()} ${this.renderBanner(this.#o,()=>this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t("sources.title")}</h2>
        ${this.#c===!0?this.#T():this.#c===null&&this.#o===null?d`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:d`<p part="text" data-unavailable>${this.t("sources.unavailable")}</p>
                  ${this.#c===!1?d`<p class="hint" part="hint">${this.t("sources.unavailable.hint")}</p>`:c}`}
      </section>
      ${this.#e.render()}
    `}#T(){let{texts:e,hint:t}=Z[this.#s],r=this.#d;return d`<div class="areas" part="areas" role="group" aria-label=${this.t("sources.area")}>
        ${ut.map(i=>d`<button
              type="button"
              part="button button-area"
              data-area=${i}
              aria-pressed=${i===this.#s?"true":"false"}
              @click=${()=>{i!==this.#s&&this.#v(i,null,!1,!0)}}
            >
              ${this.t(`sources.area.${i}`)}
            </button>`)}
      </div>
      <div class="layout" part="layout">
        <div>
          ${this.#S()}
          <button
            type="button"
            class="add"
            part="button button-new"
            data-new
            @click=${()=>{this.#v(this.#s,null,!0,!0)}}
          >
            ${this.t(`sources.${e}.new`)}
          </button>
          ${t===void 0?c:d`<p class="hint" part="hint">${this.t(t)}</p>`}
        </div>
        <div>
          ${this.#A()} ${this.renderBanner(this.#m,()=>this.#$())}
          ${r!==null?r.render(()=>{this.#k(r)}):this.#m!==null?c:d`<p class="hint" part="hint">
                    ${this.t(this.#l===null?"sources.none":"runner.loading")}
                  </p>`}
        </div>
      </div>`}#S(){let e=this.#a?.items;return e===void 0?this.#o===null?d`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:c:e.length===0?d`<p class="hint" part="hint">
        ${this.t(`sources.${Z[this.#s].texts}.empty`)}
      </p>`:d`<ul part="list">
      ${V(e,t=>t.id,t=>d`<li part="item">
            <button
              type="button"
              class="link open"
              part="link"
              data-source=${t.id}
              aria-current=${t.id===this.#l?"true":c}
              @click=${()=>{this.#v(this.#s,t.id,!1,!0)}}
            >
              ${t.title}
            </button>
            <span class="hint mono" part="hint">${t.sub}</span>
          </li>`)}
    </ul>`}#A(){return this.#h===null?c:this.#h.ok?d`<p part="notice" role="status">${this.#h.text}</p>`:d`<div class="banner" part="banner" role="alert">${this.#h.text}</div>`}};var fi={...I,...P},mi=["name","definitionId","title","description","validUntil"],_r=["inputs","fixedInputs","urlInputs"],Oe=class extends S{static styles=[C,M,De,Ae];static properties={publication:{reflect:!0}};#e=new R(this);#t=new G(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("publications.switch.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#o=null});#i=new z((e,t)=>this.t(e,t),(...e)=>this.moveFocus(...e));#r=null;#n=null;#c=null;#s=null;#l=null;#a=null;#d=null;#u=[];#o=null;#m=null;#h=null;#f=null;#g=null;#p=null;constructor(){super(),this.publication=null}get catalog(){return fi}get loaded(){return this.#d!==null}get dirty(){return this.#o!==null&&Ie(this.#o.draft)!==this.#o.savedKey}async refresh(){let e=this.#r;if(e===null)return;this.#n?.abort();let{signal:t}=this.#n=new AbortController;try{let{publications:r=!1}=await e.capabilities(t);if(t.aborted||(this.#f=null,this.#l=r,this.requestUpdate(),!r))return;this.#o===null&&this.#c===null&&this.#$();let[{publications:i},{definitions:s}]=await Promise.all([e.publications(t),e.definitions(t)]);if(t.aborted)return;this.#d=i,this.#u=s,this.#o!==null&&this.#w(this.#o)}catch(r){if(t.aborted)return;this.#f=this.errorText(b.from(r))}this.requestUpdate()}forget(){this.#e.close(),this.#o=null,this.#l=null,this.#d=null,this.#u=[],this.#p=null}start(){this.stop(),this.#f=null,this.#r=this.connect(),this.dirty||(this.#a=this.publication||null,this.#o=null,this.#g=null),this.refresh()}stop(){this.#r=null,this.#n?.abort(),this.#n=null,this.#c?.abort(),this.#c=null,this.#s?.abort(),this.#s=null}updated(e){super.updated(e),Pe(this.renderRoot),(this.publication||null)!==this.#a?this.#h===null&&this.#v(this.publication||null):this.#h==="host"&&this.#t.asking&&this.#e.close()}async#v(e,t=!1,r=!1){let i=this.#a;this.#h=r?"user":"host";let s=await this.#t.mayDiscard();if(this.#h=null,!s){this.#b(),(!r||this.#a!==i)&&this.#y();return}r||(e=this.publication||null),this.#a=e,this.#p=null,this.#o=t?Rr(null):null,this.#b(),r&&this.#y(),await this.#$(),r&&(t||e!==null)&&this.moveFocus("#publication-title")}#b(){this.publication=this.#a,this.requestUpdate()}#x(){this.#h===null&&(this.#b(),this.#y())}#y(){this.emit("wf-publication-change",{publication:this.#a})}async#$(){this.#c?.abort(),this.#c=null,this.#g=null,this.requestUpdate();let e=this.#r,t=this.#a;if(e===null||t===null||this.#l!==!0)return;let{signal:r}=this.#c=new AbortController;try{let i=await e.publication(t,r);if(r.aborted)return;this.#o=Rr(i),this.#w(this.#o)}catch(i){if(r.aborted)return;this.#g=this.errorText(b.from(i))}this.requestUpdate()}#w(e){this.#s?.abort();let t=this.#r,r=e.draft.definitionId,i=this.#u.find(l=>l.id===r),s=i&&(K(i)??i.version);if(e.factsError=null,this.requestUpdate(),t===null||s===void 0)return;let{signal:o}=this.#s=new AbortController,a=l=>{o.aborted||(Object.assign(e,l),this.requestUpdate())};(async()=>t.definitionVersion(r,s,o))().then(l=>a({facts:Ce(l)}),l=>a({factsError:this.errorText(b.from(l))}))}#k(e,t){let r=t.definitionId!==e.draft.definitionId;e.draft=t,this.#p=null,r&&(e.facts=null,this.#w(e)),this.requestUpdate()}save(){return this.#t.save(()=>this.#T())}async#T(){let e=this.#r,t=this.#o;if(e===null||t===null||this.#m!==null)return!1;let r=t.draft,i=t.facts?.inputs??null,s={};for(let[l,u]of Object.entries(kr(r,i)))s[l]=this.t(u);if(this.renderRoot.querySelector("#publication-valid-until")?.validity.badInput&&(s.validUntil=this.t("publications.validUntil.invalid")),Object.keys(s).length>0)return this.#S(t,s),!1;t.errors={},this.#m=t,this.#p=null,this.requestUpdate();let a=Er(r,i?.map(l=>l.name)??null);try{let l=await(t.saved===null?e.createPublication(a):e.updatePublication(t.saved.name,a)),u=t.saved===null,p=ct(l);return t.draft=t.draft===r?p:{...t.draft,name:l.name},t.savedKey=Ie(p),t.saved=l,this.#o===t&&(this.#p={ok:!0,text:this.t("publications.saved",{name:l.name})},u&&(this.#a=l.name,this.#x())),this.refresh(),!0}catch(l){let u=b.from(l),p=Object.entries(u.fields).map(([h,m])=>[h,m.join(" ")]);return u.code==="exists"?this.#S(t,{name:this.t("publications.name.taken")}):p.length>0?this.#S(t,Object.fromEntries(p)):this.#o===t&&(this.#p={ok:!1,text:this.errorText(u)}),!1}finally{this.#m=null,this.requestUpdate()}}#S(e,t){if(e.errors=t,this.#o===e){let r=s=>mi.includes(s)||e.facts!==null&&(_r.includes(s)||e.facts.inputs.some(o=>s===`inputs.${o.name}`)),i=Object.entries(t).filter(([s])=>!r(s));this.#p={ok:!1,text:[this.t("error.fieldsTitle"),...i.map(([,s])=>s)].join(" ")},this.requestUpdate(),this.moveFocus('[aria-invalid="true"]')}}async#A(e,{name:t}){let r=this.#r;if(!(!await this.#e.ask({title:this.t("publications.delete.title",{name:t}),text:this.t("publications.delete.text"),confirm:this.t("action.delete"),cancel:this.t("action.cancel")})||r===null)){this.#p=null;try{await r.deletePublication(t)}catch(s){this.#o===e&&(this.#p={ok:!1,text:this.errorText(b.from(s))},this.requestUpdate());return}this.#o===e&&(this.#o=null,this.#a=null,this.#p={ok:!0,text:this.t("publications.deleted",{name:t})},this.#b(),this.#y(),this.moveFocus("h2")),this.refresh()}}async#D(e){try{await navigator.clipboard.writeText(e),this.#p={ok:!0,text:this.t("publications.url.copied")},this.requestUpdate()}catch{this.renderRoot.querySelector("#publication-url")?.select()}}render(){return d`
      ${this.renderDiscarded()} ${this.renderBanner(this.#f,()=>this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t("publications.label")}</h2>
        ${this.#l===!0?this.#_():this.#l===null&&this.#f===null?d`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:d`<p part="text" data-unavailable>${this.t("publications.unavailable")}</p>
                  ${this.#l===!1?d`<p class="hint" part="hint">
                          ${this.t("publications.unavailable.hint")}
                        </p>`:c}`}
      </section>
      ${this.#e.render()}
    `}#_(){let e=this.#d;return d`<div class="layout" part="layout">
      <div>
        ${e===null?this.#f===null?d`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:c:e.length===0?d`<p class="hint" part="hint">${this.t("publications.empty")}</p>`:d`<ul part="list">
                  ${V(e,t=>t.name,t=>this.#R(t))}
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
        ${this.#P()} ${this.renderBanner(this.#g,()=>this.#$())}
        ${this.#o!==null?this.#E(this.#o):this.#g!==null?c:d`<p class="hint" part="hint">
                  ${this.t(this.#a===null?"publications.none":"runner.loading")}
                </p>`}
      </div>
    </div>`}#P(){return this.#p===null?c:this.#p.ok?d`<p part="notice" role="status">${this.#p.text}</p>`:d`<div class="banner" part="banner" role="alert">${this.#p.text}</div>`}#R(e){let t=Ar(e,xr(new Date));return d`<li part="item">
      <button
        type="button"
        class="link open"
        part="link"
        data-publication=${e.name}
        aria-current=${e.name===this.#a?"true":c}
        @click=${()=>{this.#v(e.name,!1,!0)}}
      >
        ${e.name}
      </button>
      <span class="hint" part="hint">${this.#I(e.definitionId)}</span>
      <span class="hint" part="hint">
        <span class="pill" part="pill" data-state=${t}
          >${this.t(`publications.status.${t}`)}</span
        >
        ${this.t("publications.starts",{n:e.starts})}
      </span>
    </li>`}#I(e){return this.#u.find(t=>t.id===e)?.name||e}#E(e){let{draft:t,saved:r,errors:i}=e,s=this.#i,o=this.#m===e,a=l=>this.#k(e,{...e.draft,...l});return d`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="publication-title"
      aria-busy=${o?"true":c}
      @submit=${l=>{l.preventDefault(),this.save()}}
    >
      <h3 id="publication-title" part="subtitle" tabindex="-1">
        ${r===null?this.t("publications.newTitle"):this.t("publications.form",{name:r.name})}
      </h3>
      <div class="columns">
        ${s.text({id:"publication-name",label:this.t("publications.name"),hint:this.t("publications.name.hint"),error:i.name,value:t.name,mono:!0,readOnly:r!==null||o,set:l=>a({name:l})})}
        ${s.select({id:"publication-workflow",label:this.t("publications.workflow"),error:i.definitionId,value:t.definitionId,none:this.t("publications.workflow.choose"),options:this.#u.filter(l=>K(l)!==null||l.id===t.definitionId).map(l=>({value:l.id,label:l.name||l.id})),set:l=>a({definitionId:l})})}
        ${s.text({id:"publication-heading",label:this.t("publications.title"),hint:this.t("publications.title.hint"),error:i.title,value:t.title,wide:!0,set:l=>a({title:l})})}
        ${s.area({id:"publication-description",label:this.t("publications.description"),error:i.description,value:t.description,wide:!0,set:l=>a({description:l})})}
        ${s.check({id:"publication-active",label:this.t("publications.active"),role:"switch",checked:t.active,set:l=>a({active:l})})}
        ${s.text({id:"publication-valid-until",label:this.t("publications.validUntil"),hint:this.t("publications.validUntil.hint"),error:i.validUntil,type:"date",value:t.validUntil,set:l=>a({validUntil:l})})}
      </div>
      ${this.#C(e)}
      <div class="field" part="field">${this.#U(e)}</div>
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${o?"true":c}
        >
          ${this.t("action.save")}
        </button>
        ${r===null?c:d`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                @click=${()=>{this.#A(e,r)}}
              >
                ${this.t("action.delete")}
              </button>`}
        <span role="status" part="hint" class="hint"
          >${this.dirty?this.t("state.unsaved"):c}</span
        >
      </div>
    </form>`}#C(e){let{facts:t,errors:r}=e;if(t===null)return this.renderBanner(e.factsError,()=>this.#w(e));let i=_r.flatMap(s=>r[s]??[]).join(" ");return d`<div class="inputs" part="inputs" role="group" aria-labelledby="inputs-title">
        <h4 id="inputs-title" part="subtitle">${this.t("publications.inputs")}</h4>
        ${t.inputs.length===0?d`<p class="hint" part="hint">${this.t("publications.inputs.none")}</p>`:t.inputs.map((s,o)=>this.#M(e,s,o))}
        ${i===""?c:d`<p class="error" part="error">${i}</p>`}
      </div>
      ${t.writeSteps.length===0?c:d`<p class="note" part="note" data-writes>
              ${this.t("publications.writes",{steps:t.writeSteps.join(", ")})}
            </p>`}`}#M(e,t,r){let i=this.#i;return d`<fieldset class="columns" part="group" data-input=${t.name}>
      <legend part="field-label">
        ${t.label} <span class="hint mono" part="hint">${t.name}</span>
        ${t.required?d`<span class="pill" part="pill">${this.t("publications.inputs.required")}</span>`:c}
      </legend>
      ${i.text({id:`input-${r}-fixed`,label:this.t("publications.inputs.fixed"),error:e.errors[`inputs.${t.name}`],value:e.draft.fixedInputs[t.name]??"",placeholder:t.example,set:s=>this.#k(e,Sr(e.draft,t.name,s))})}
      ${i.check({id:`input-${r}-url`,label:this.t("publications.inputs.fromUrl"),checked:e.draft.urlInputs.includes(t.name),set:s=>this.#k(e,$r(e.draft,t.name,s))})}
    </fieldset>`}#U({saved:e,draft:t}){if(e===null)return d`<span class="field-label" part="field-label">${this.t("publications.url")}</span>
        <p class="hint" part="hint">${this.t("publications.url.pending")}</p>`;let r=Tr(e.url,t.urlInputs);return d`<label class="field-label" part="field-label" for="publication-url"
        >${this.t("publications.url")}</label
      >
      <div class="copy">
        <input id="publication-url" class="mono" part="input" readonly .value=${e.url} />
        <button type="button" part="button" data-copy @click=${()=>{this.#D(e.url)}}>
          ${this.t("publications.url.copy")}
        </button>
      </div>
      ${r===null?c:d`<p class="hint" part="hint" data-example>
              ${this.t("publications.url.example",{url:r})}
            </p>`}`}};function Rr(n){let e=ct(n);return{saved:n,savedKey:Ie(e),draft:e,facts:null,factsError:null,errors:{}}}var gi={"wf-admin-nav":ke,"wf-instances":Ee,"wf-publication-manager":Oe,"wf-source-manager":Ue};for(let[n,e]of Object.entries(gi))customElements.get(n)||customElements.define(n,e);export{P as MESSAGES_ADMIN,ke as WfAdminNav,b as WfApiError,Ee as WfInstances,Oe as WfPublicationManager,Ue as WfSourceManager,Jr as configureWorkflowElements};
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
