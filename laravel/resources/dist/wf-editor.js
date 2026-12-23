var Le=globalThis,Ve=Le.ShadowRoot&&(Le.ShadyCSS===void 0||Le.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,ht=Symbol(),Gt=new WeakMap,ve=class{constructor(e,n,i){if(this._$cssResult$=!0,i!==ht)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=n}get styleSheet(){let e=this.o,n=this.t;if(Ve&&e===void 0){let i=n!==void 0&&n.length===1;i&&(e=Gt.get(n)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),i&&Gt.set(n,e))}return e}toString(){return this.cssText}},Jt=t=>new ve(typeof t=="string"?t:t+"",void 0,ht),F=(t,...e)=>{let n=t.length===1?t[0]:e.reduce((i,r,o)=>i+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+t[o+1],t[0]);return new ve(n,t,ht)},Zt=(t,e)=>{if(Ve)t.adoptedStyleSheets=e.map(n=>n instanceof CSSStyleSheet?n:n.styleSheet);else for(let n of e){let i=document.createElement("style"),r=Le.litNonce;r!==void 0&&i.setAttribute("nonce",r),i.textContent=n.cssText,t.appendChild(i)}},mt=Ve?t=>t:t=>t instanceof CSSStyleSheet?(e=>{let n="";for(let i of e.cssRules)n+=i.cssText;return Jt(n)})(t):t;var{is:An,defineProperty:Tn,getOwnPropertyDescriptor:_n,getOwnPropertyNames:Pn,getOwnPropertySymbols:Dn,getPrototypeOf:Cn}=Object,Fe=globalThis,Yt=Fe.trustedTypes,Rn=Yt?Yt.emptyScript:"",Mn=Fe.reactiveElementPolyfillSupport,ye=(t,e)=>t,gt={toAttribute(t,e){switch(e){case Boolean:t=t?Rn:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let n=t;switch(e){case Boolean:n=t!==null;break;case Number:n=t===null?null:Number(t);break;case Object:case Array:try{n=JSON.parse(t)}catch{n=null}}return n}},Xt=(t,e)=>!An(t,e),Qt={attribute:!0,type:String,converter:gt,reflect:!1,useDefault:!1,hasChanged:Xt};Symbol.metadata??=Symbol("metadata"),Fe.litPropertyMetadata??=new WeakMap;var O=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,n=Qt){if(n.state&&(n.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((n=Object.create(n)).wrapped=!0),this.elementProperties.set(e,n),!n.noAccessor){let i=Symbol(),r=this.getPropertyDescriptor(e,i,n);r!==void 0&&Tn(this.prototype,e,r)}}static getPropertyDescriptor(e,n,i){let{get:r,set:o}=_n(this.prototype,e)??{get(){return this[n]},set(s){this[n]=s}};return{get:r,set(s){let a=r?.call(this);o?.call(this,s),this.requestUpdate(e,a,i)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Qt}static _$Ei(){if(this.hasOwnProperty(ye("elementProperties")))return;let e=Cn(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ye("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ye("properties"))){let n=this.properties,i=[...Pn(n),...Dn(n)];for(let r of i)this.createProperty(r,n[r])}let e=this[Symbol.metadata];if(e!==null){let n=litPropertyMetadata.get(e);if(n!==void 0)for(let[i,r]of n)this.elementProperties.set(i,r)}this._$Eh=new Map;for(let[n,i]of this.elementProperties){let r=this._$Eu(n,i);r!==void 0&&this._$Eh.set(r,n)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let n=[];if(Array.isArray(e)){let i=new Set(e.flat(1/0).reverse());for(let r of i)n.unshift(mt(r))}else e!==void 0&&n.push(mt(e));return n}static _$Eu(e,n){let i=n.attribute;return i===!1?void 0:typeof i=="string"?i:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,n=this.constructor.elementProperties;for(let i of n.keys())this.hasOwnProperty(i)&&(e.set(i,this[i]),delete this[i]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Zt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,n,i){this._$AK(e,i)}_$ET(e,n){let i=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,i);if(r!==void 0&&i.reflect===!0){let o=(i.converter?.toAttribute!==void 0?i.converter:gt).toAttribute(n,i.type);this._$Em=e,o==null?this.removeAttribute(r):this.setAttribute(r,o),this._$Em=null}}_$AK(e,n){let i=this.constructor,r=i._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let o=i.getPropertyOptions(r),s=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:gt;this._$Em=r;let a=s.fromAttribute(n,o.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,n,i,r=!1,o){if(e!==void 0){let s=this.constructor;if(r===!1&&(o=this[e]),i??=s.getPropertyOptions(e),!((i.hasChanged??Xt)(o,n)||i.useDefault&&i.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,i))))return;this.C(e,n,i)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,n,{useDefault:i,reflect:r,wrapped:o},s){i&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??n??this[e]),o!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||i||(n=void 0),this._$AL.set(e,n)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(n){Promise.reject(n)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,o]of this._$Ep)this[r]=o;this._$Ep=void 0}let i=this.constructor.elementProperties;if(i.size>0)for(let[r,o]of i){let{wrapped:s}=o,a=this[r];s!==!0||this._$AL.has(r)||a===void 0||this.C(r,void 0,o,a)}}let e=!1,n=this._$AL;try{e=this.shouldUpdate(n),e?(this.willUpdate(n),this._$EO?.forEach(i=>i.hostUpdate?.()),this.update(n)):this._$EM()}catch(i){throw e=!1,this._$EM(),i}e&&this._$AE(n)}willUpdate(e){}_$AE(e){this._$EO?.forEach(n=>n.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(n=>this._$ET(n,this[n])),this._$EM()}updated(e){}firstUpdated(e){}};O.elementStyles=[],O.shadowRootOptions={mode:"open"},O[ye("elementProperties")]=new Map,O[ye("finalized")]=new Map,Mn?.({ReactiveElement:O}),(Fe.reactiveElementVersions??=[]).push("2.1.2");var vt=globalThis,ei=t=>t,je=vt.trustedTypes,ti=je?je.createPolicy("lit-html",{createHTML:t=>t}):void 0,yt="$lit$",N=`lit$${Math.random().toFixed(9).slice(2)}$`,wt="?"+N,In=`<${wt}>`,Y=document,ke=()=>Y.createComment(""),$e=t=>t===null||typeof t!="object"&&typeof t!="function",kt=Array.isArray,ai=t=>kt(t)||typeof t?.[Symbol.iterator]=="function",bt=`[ 	
\f\r]`,we=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,ii=/-->/g,ni=/>/g,J=RegExp(`>|${bt}(?:([^\\s"'>=/]+)(${bt}*=${bt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),ri=/'/g,oi=/"/g,li=/^(?:script|style|textarea|title)$/i,$t=t=>(e,...n)=>({_$litType$:t,strings:e,values:n}),h=$t(1),T=$t(2),Ir=$t(3),_=Symbol.for("lit-noChange"),g=Symbol.for("lit-nothing"),si=new WeakMap,Z=Y.createTreeWalker(Y,129);function di(t,e){if(!kt(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return ti!==void 0?ti.createHTML(e):e}var ci=(t,e)=>{let n=t.length-1,i=[],r,o=e===2?"<svg>":e===3?"<math>":"",s=we;for(let a=0;a<n;a++){let l=t[a],p,c,d=-1,m=0;for(;m<l.length&&(s.lastIndex=m,c=s.exec(l),c!==null);)m=s.lastIndex,s===we?c[1]==="!--"?s=ii:c[1]!==void 0?s=ni:c[2]!==void 0?(li.test(c[2])&&(r=RegExp("</"+c[2],"g")),s=J):c[3]!==void 0&&(s=J):s===J?c[0]===">"?(s=r??we,d=-1):c[1]===void 0?d=-2:(d=s.lastIndex-c[2].length,p=c[1],s=c[3]===void 0?J:c[3]==='"'?oi:ri):s===oi||s===ri?s=J:s===ii||s===ni?s=we:(s=J,r=void 0);let u=s===J&&t[a+1].startsWith("/>")?" ":"";o+=s===we?l+In:d>=0?(i.push(p),l.slice(0,d)+yt+l.slice(d)+N+u):l+N+(d===-2?a:u)}return[di(t,o+(t[n]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),i]},Se=class t{constructor({strings:e,_$litType$:n},i){let r;this.parts=[];let o=0,s=0,a=e.length-1,l=this.parts,[p,c]=ci(e,n);if(this.el=t.createElement(p,i),Z.currentNode=this.el.content,n===2||n===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(r=Z.nextNode())!==null&&l.length<a;){if(r.nodeType===1){if(r.hasAttributes())for(let d of r.getAttributeNames())if(d.endsWith(yt)){let m=c[s++],u=r.getAttribute(d).split(N),f=/([.?@])?(.*)/.exec(m);l.push({type:1,index:o,name:f[2],strings:u,ctor:f[1]==="."?Be:f[1]==="?"?qe:f[1]==="@"?Ue:X}),r.removeAttribute(d)}else d.startsWith(N)&&(l.push({type:6,index:o}),r.removeAttribute(d));if(li.test(r.tagName)){let d=r.textContent.split(N),m=d.length-1;if(m>0){r.textContent=je?je.emptyScript:"";for(let u=0;u<m;u++)r.append(d[u],ke()),Z.nextNode(),l.push({type:2,index:++o});r.append(d[m],ke())}}}else if(r.nodeType===8)if(r.data===wt)l.push({type:2,index:o});else{let d=-1;for(;(d=r.data.indexOf(N,d+1))!==-1;)l.push({type:7,index:o}),d+=N.length-1}o++}}static createElement(e,n){let i=Y.createElement("template");return i.innerHTML=e,i}};function Q(t,e,n=t,i){if(e===_)return e;let r=i!==void 0?n._$Co?.[i]:n._$Cl,o=$e(e)?void 0:e._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),o===void 0?r=void 0:(r=new o(t),r._$AT(t,n,i)),i!==void 0?(n._$Co??=[])[i]=r:n._$Cl=r),r!==void 0&&(e=Q(t,r._$AS(t,e.values),r,i)),e}var He=class{constructor(e,n){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=n}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:n},parts:i}=this._$AD,r=(e?.creationScope??Y).importNode(n,!0);Z.currentNode=r;let o=Z.nextNode(),s=0,a=0,l=i[0];for(;l!==void 0;){if(s===l.index){let p;l.type===2?p=new re(o,o.nextSibling,this,e):l.type===1?p=new l.ctor(o,l.name,l.strings,this,e):l.type===6&&(p=new ze(o,this,e)),this._$AV.push(p),l=i[++a]}s!==l?.index&&(o=Z.nextNode(),s++)}return Z.currentNode=Y,r}p(e){let n=0;for(let i of this._$AV)i!==void 0&&(i.strings!==void 0?(i._$AI(e,i,n),n+=i.strings.length-2):i._$AI(e[n])),n++}},re=class t{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,n,i,r){this.type=2,this._$AH=g,this._$AN=void 0,this._$AA=e,this._$AB=n,this._$AM=i,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,n=this._$AM;return n!==void 0&&e?.nodeType===11&&(e=n.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,n=this){e=Q(this,e,n),$e(e)?e===g||e==null||e===""?(this._$AH!==g&&this._$AR(),this._$AH=g):e!==this._$AH&&e!==_&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):ai(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==g&&$e(this._$AH)?this._$AA.nextSibling.data=e:this.T(Y.createTextNode(e)),this._$AH=e}$(e){let{values:n,_$litType$:i}=e,r=typeof i=="number"?this._$AC(e):(i.el===void 0&&(i.el=Se.createElement(di(i.h,i.h[0]),this.options)),i);if(this._$AH?._$AD===r)this._$AH.p(n);else{let o=new He(r,this),s=o.u(this.options);o.p(n),this.T(s),this._$AH=o}}_$AC(e){let n=si.get(e.strings);return n===void 0&&si.set(e.strings,n=new Se(e)),n}k(e){kt(this._$AH)||(this._$AH=[],this._$AR());let n=this._$AH,i,r=0;for(let o of e)r===n.length?n.push(i=new t(this.O(ke()),this.O(ke()),this,this.options)):i=n[r],i._$AI(o),r++;r<n.length&&(this._$AR(i&&i._$AB.nextSibling,r),n.length=r)}_$AR(e=this._$AA.nextSibling,n){for(this._$AP?.(!1,!0,n);e!==this._$AB;){let i=ei(e).nextSibling;ei(e).remove(),e=i}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},X=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,n,i,r,o){this.type=1,this._$AH=g,this._$AN=void 0,this.element=e,this.name=n,this._$AM=r,this.options=o,i.length>2||i[0]!==""||i[1]!==""?(this._$AH=Array(i.length-1).fill(new String),this.strings=i):this._$AH=g}_$AI(e,n=this,i,r){let o=this.strings,s=!1;if(o===void 0)e=Q(this,e,n,0),s=!$e(e)||e!==this._$AH&&e!==_,s&&(this._$AH=e);else{let a=e,l,p;for(e=o[0],l=0;l<o.length-1;l++)p=Q(this,a[i+l],n,l),p===_&&(p=this._$AH[l]),s||=!$e(p)||p!==this._$AH[l],p===g?e=g:e!==g&&(e+=(p??"")+o[l+1]),this._$AH[l]=p}s&&!r&&this.j(e)}j(e){e===g?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Be=class extends X{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===g?void 0:e}},qe=class extends X{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==g)}},Ue=class extends X{constructor(e,n,i,r,o){super(e,n,i,r,o),this.type=5}_$AI(e,n=this){if((e=Q(this,e,n,0)??g)===_)return;let i=this._$AH,r=e===g&&i!==g||e.capture!==i.capture||e.once!==i.once||e.passive!==i.passive,o=e!==g&&(i===g||r);r&&this.element.removeEventListener(this.name,this,i),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},ze=class{constructor(e,n,i){this.element=e,this.type=6,this._$AN=void 0,this._$AM=n,this.options=i}get _$AU(){return this._$AM._$AU}_$AI(e){Q(this,e)}},ui={M:yt,P:N,A:wt,C:1,L:ci,R:He,D:ai,V:Q,I:re,H:X,N:qe,U:Ue,B:Be,F:ze},On=vt.litHtmlPolyfillSupport;On?.(Se,re),(vt.litHtmlVersions??=[]).push("3.3.3");var pi=(t,e,n)=>{let i=n?.renderBefore??e,r=i._$litPart$;if(r===void 0){let o=n?.renderBefore??null;i._$litPart$=r=new re(e.insertBefore(ke(),o),o,void 0,n??{})}return r._$AI(t),r};var St=globalThis,j=class extends O{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let n=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=pi(n,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return _}};j._$litElement$=!0,j.finalized=!0,St.litElementHydrateSupport?.({LitElement:j});var Nn=St.litElementPolyfillSupport;Nn?.({LitElement:j});(St.litElementVersions??=[]).push("4.2.2");var W={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},oe=t=>(...e)=>({_$litDirective$:t,values:e}),H=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,n,i){this._$Ct=e,this._$AM=n,this._$Ci=i}_$AS(e,n){return this.update(e,n)}update(e,n){return this.render(...n)}};var{I:Wn}=ui,fi=t=>t;var mi=t=>t.strings===void 0,hi=()=>document.createComment(""),se=(t,e,n)=>{let i=t._$AA.parentNode,r=e===void 0?t._$AB:e._$AA;if(n===void 0){let o=i.insertBefore(hi(),r),s=i.insertBefore(hi(),r);n=new Wn(o,s,t,t.options)}else{let o=n._$AB.nextSibling,s=n._$AM,a=s!==t;if(a){let l;n._$AQ?.(t),n._$AM=t,n._$AP!==void 0&&(l=t._$AU)!==s._$AU&&n._$AP(l)}if(o!==r||a){let l=n._$AA;for(;l!==o;){let p=fi(l).nextSibling;fi(i).insertBefore(l,r),l=p}}}return n},B=(t,e,n=t)=>(t._$AI(e,n),t),Ln={},ae=(t,e=Ln)=>t._$AH=e,gi=t=>t._$AH,Ke=t=>{t._$AR(),t._$AA.remove()};var Ge=oe(class extends H{constructor(){super(...arguments),this.key=g}render(t,e){return this.key=t,e}update(t,[e,n]){return e!==this.key&&(ae(t),this.key=e),n}});var le=oe(class extends H{constructor(t){if(super(t),t.type!==W.PROPERTY&&t.type!==W.ATTRIBUTE&&t.type!==W.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!mi(t))throw Error("`live` bindings can only contain a single expression")}render(t){return t}update(t,[e]){if(e===_||e===g)return e;let n=t.element,i=t.name;if(t.type===W.PROPERTY){if(e===n[i])return _}else if(t.type===W.BOOLEAN_ATTRIBUTE){if(!!e===n.hasAttribute(i))return _}else if(t.type===W.ATTRIBUTE&&n.getAttribute(i)===e+"")return _;return ae(t),e}});var bi=["automatic","interactive","timer","workflow","data-check","data-write","api-call","otp-request","otp-verify"],Et=["otp-request","otp-verify"],vi=bi.filter(t=>t!=="otp-verify"),yi=bi.filter(t=>!Et.includes(t));function wi(t){switch(t.type){case"interactive":switch(t.action){case"otp_request":return"otp-request";case"otp_verify":return"otp-verify";default:return"interactive"}case"timer":return"timer"}switch(t.action){case"start_workflow":return"workflow";case"check_data":return"data-check";case"write_data":return"data-write";case"api_call":return"api-call";default:return"automatic"}}var D=class t extends Error{constructor(n,i,r="",o={},s=[],a={}){super(r);this.status=n;this.code=i;this.fields=o;this.errors=s;this.details=a;this.name="WfApiError"}status;code;fields;errors;details;static from(n){if(n instanceof t)return n;let i=n??{};return new t(typeof i.status=="number"?i.status:0,typeof i.code=="string"?i.code:"unknown",typeof i.message=="string"?i.message:"",i.fields??{},i.errors??[],i.details??{})}};function w(...t){return t.map(e=>"/"+encodeURIComponent(e)).join("")}function Vn(t){return t>=500?"internal_error":t===419?"session_expired":"unknown"}async function Fn(t){let e=null;try{e=await t.json()}catch{}let n=e?.error;return typeof n?.code=="string"?new D(t.status,n.code,n.message,n.details?.fields??{},n.details?.errors??[],n.details):new D(t.status,Vn(t.status))}function ki(t,e){let n=t.trim().replace(/\/+$/,"");async function i(r,o,s={}){let a=r==="POST"||r==="PUT",l=await e.headers?.()??{},p;try{p=await fetch(n+o,{method:r,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...l,...s.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(s.body??{})}:{},...s.signal?{signal:s.signal}:{}})}catch(c){throw new D(0,"network",c instanceof Error?c.message:"")}if(!p.ok)throw await Fn(p);return p.status===204?void 0:await p.json()}return{currentStep:(r,o)=>i("GET",w("instances",r,"current-step"),{signal:o}),sendEvent:(r,o,s,a)=>i("POST",w("instances",r,"events"),{body:{event:o,payload:s},headers:{"Idempotency-Key":a}}),back:(r,o)=>i("POST",w("instances",r,"back"),{headers:{"Idempotency-Key":o}}),template:(r,o)=>i("GET",w("templates",r),{signal:o}),approvals:(r,o,s)=>i("GET",`/approvals?limit=${r}&offset=${o}`,{signal:s}),approval:(r,o)=>i("GET",w("approvals",r),{signal:o}),decide:(r,o,s)=>i("POST",w("approvals",r,o),{body:{comment:s}}),definitions:r=>i("GET","/workflows",{signal:r}),versions:(r,o)=>i("GET",w("workflows",r,"versions"),{signal:o}),definitionVersion:(r,o,s)=>i("GET",w("workflows",r,"versions",String(o)),{signal:s}),deleteVersion:(r,o)=>i("DELETE",w("workflows",r,"versions",String(o))),definition:(r,o)=>i("GET",w("workflows",r),{signal:o}),saveDefinition:(r,o)=>i("POST",w("workflows",r),{body:{...o}}),deleteDefinition:(r,o)=>i("DELETE",`${w("workflows",r)}?revision=${encodeURIComponent(o)}`),discardDraft:(r,o)=>i("POST",w("workflows",r,"discard-draft"),{body:{revision:o}}),validateDefinition:r=>i("POST","/workflows/validate",{body:{definition:r}}),actions:r=>i("GET","/actions",{signal:r}),dataModels:(r,o)=>i("GET",`/data-models${r?"?writable=1":""}`,{signal:o}),uploadHandlers:r=>i("GET","/upload-handlers",{signal:r}),apiEndpoints:r=>i("GET","/api-endpoints",{signal:r}),templates:(r,o)=>i("GET",`/templates?type=${r}`,{signal:o}),loadTemplate:(r,o)=>i("GET",w("templates",r),{signal:o}),saveTemplate:(r,o)=>i("POST",w("templates",r),{body:{...o}}),deleteTemplate:r=>i("DELETE",w("templates",r)),templateUsage:(r,o)=>i("GET",w("templates",r,"usage"),{signal:o}),instances:(r,o,s,a)=>i("GET",`/instances?${r===null?"":`status=${r}&`}limit=${o}&offset=${s}`,{signal:a}),instanceHistory:(r,o)=>i("GET",w("instances",r,"history"),{signal:o}),cancelInstance:r=>i("POST",w("instances",r,"cancel")),resumeInstance:r=>i("POST",w("instances",r,"resume")),capabilities:r=>i("GET","/capabilities",{signal:r}),publications:r=>i("GET","/publications",{signal:r}),publication:(r,o)=>i("GET",w("publications",r),{signal:o}),createPublication:r=>i("POST","/publications",{body:{...r}}),updatePublication:(r,o)=>i("PUT",w("publications",r),{body:{...o}}),deletePublication:r=>i("DELETE",w("publications",r)),connections:r=>i("GET","/data-sources/connections",{signal:r}),connection:(r,o)=>i("GET",w("data-sources","connections",r),{signal:o}),createConnection:r=>i("POST","/data-sources/connections",{body:{...r}}),updateConnection:(r,o)=>i("PUT",w("data-sources","connections",r),{body:{...o}}),replaceSecret:(r,o)=>i("PUT",w("data-sources","connections",r,"secret"),{body:{secret:o}}),deleteConnection:r=>i("DELETE",w("data-sources","connections",r)),testConnection:r=>i("POST",w("data-sources","connections",r,"test")),connectionUsage:(r,o)=>i("GET",w("data-sources","connections",r,"usage"),{signal:o}),endpoints:r=>i("GET","/data-sources/endpoints",{signal:r}),endpoint:(r,o)=>i("GET",w("data-sources","endpoints",r),{signal:o}),createEndpoint:r=>i("POST","/data-sources/endpoints",{body:{...r}}),updateEndpoint:(r,o)=>i("PUT",w("data-sources","endpoints",r),{body:{...o}}),deleteEndpoint:r=>i("DELETE",w("data-sources","endpoints",r)),restModels:r=>i("GET","/data-sources/models",{signal:r}),restModel:(r,o)=>i("GET",w("data-sources","models",r),{signal:o}),createModel:r=>i("POST","/data-sources/models",{body:{...r}}),updateModel:(r,o)=>i("PUT",w("data-sources","models",r),{body:{...o}}),deleteModel:r=>i("DELETE",w("data-sources","models",r)),modelUsage:(r,o)=>i("GET",w("data-sources","models",r,"usage"),{signal:o}),sampleModel:(r,o,s)=>i("POST","/data-sources/models/sample",{body:{model:r,id:o},signal:s}),triggers:r=>i("GET","/data-sources/triggers",{signal:r}),trigger:(r,o)=>i("GET",w("data-sources","triggers",r),{signal:o}),createTrigger:r=>i("POST","/data-sources/triggers",{body:{...r}}),updateTrigger:(r,o)=>i("PUT",w("data-sources","triggers",r),{body:{...o}}),deleteTrigger:r=>i("DELETE",w("data-sources","triggers",r)),checkTrigger:r=>i("POST",w("data-sources","triggers",r,"check-now")),sourceAudit:(r,o,s,a)=>i("GET",`/data-sources/audit?type=${encodeURIComponent(r)}&id=${encodeURIComponent(o)}&limit=${s}`,{signal:a})}}var Je=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#r(!1),new Promise(n=>{this.#e={options:e,resolve:n},this.host.requestUpdate()})}close(){this.#r(!1)}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#r(!1)}render(){if(this.#e===null)return g;let{title:e,text:n,confirm:i,cancel:r}=this.#e.options;return h`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${o=>this.#n(o.target)}
    >
      <form
        @submit=${o=>{o.preventDefault(),this.#r(!0)}}
      >
        <h2 id="confirm-title" part="dialog-title">${e}</h2>
        <p id="confirm-text" part="text">${n}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#r(!1)}>
            ${r}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${i}
          </button>
        </div>
      </form>
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#n(e){e===this.#t()&&!e.open&&this.#r(!1)}#r(e){let n=this.#e;n!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),n.resolve(e))}};function $i(t,e,n){return{title:t("workflow.delete.title",{name:e}),text:`${t("workflow.delete.text")}${n===0?"":` ${t(n===1?"workflow.delete.run":"workflow.delete.runs",{n})}`}`,confirm:t("workflow.delete"),cancel:t("action.cancel")}}function Si(t,{code:e,details:n}){if(e==="stale")return t("workflow.delete.stale");let i=e==="not_deletable"?n.reason:null;if(i==="active")return t("workflow.delete.active");if(i==="not_ready")return t("workflow.delete.notReady");if(i==="open_instances"){let r=["running","failed"].filter(o=>Number(n[o])>0).map(o=>t(`workflow.delete.open.${o}`,{n:Number(n[o])}));return t("workflow.delete.open",{list:r.join(", ")})}if(i==="used"){let r=s=>n[s]??[],o=[...r("workflows").map(s=>t("workflow.delete.used.workflow",{id:String(s.definitionId),version:Number(s.version),step:String(s.step)})),...r("triggers").map(s=>t("workflow.delete.used.trigger",{name:String(s.name||s.id)})),...r("publications").map(s=>t("workflow.delete.used.publication",{name:s}))];return t("workflow.delete.used",{list:o.join(", ")})}return null}function Ei(t,e){return e?t.replace(/\{(\w+)\}/g,(n,i)=>i in e?String(e[i]):n):t}var jn=Symbol.for("@apollo29/workflow-elements"),Hn=globalThis,de=Hn[jn]??={config:{},listeners:new Set};function Bn(t){de.config={...de.config,...t};for(let e of[...de.listeners])e()}function xt(){return de.config}function xi(t){return de.listeners.add(t),()=>de.listeners.delete(t)}var Ai={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Ti={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.rejectContinues":"F\xFCr Ablehnungen sieht der Ablauf einen eigenen Weg vor.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var _i={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Pi={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var Ze={...Ai,...Pi,..._i,...Ti,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var Ye=class extends j{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#n=!1;#r=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=xi(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#r=this.entered,this.start(),this.#r=!1)}get settings(){return{...xt(),...this.config}}connect(){let e=this.settings,n=this.apiBase??e.apiBase,{api:i}=e;if(i===void 0&&n===void 0)return null;let r=this.#t;return this.#t={api:i,base:n},r!==null&&(r.api!==i||r.base!==n)&&(this.#n||=this.#r||this.entered,this.forget(),this.requestUpdate()),i===void 0?ki(n,e):i}renderDiscarded(){return this.#n?h`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#n=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:g}get catalog(){return Ze}t(e,n){let r={...this.catalog,...xt().messages,...this.config?.messages}[e];return r?Ei(r,n):e}errorText(e){let n=`error.${e.code}`,i=this.t(n);return i!==n?i:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let n=document.activeElement,i=n===null||n===document.body;for(let r=this;r!==null&&!i;){i=r===n;let o=r.getRootNode();r=o instanceof ShadowRoot?o.host:null}i&&e.map(o=>this.renderRoot.querySelector(o)).find(o=>o!==null)?.focus({preventScroll:!0})})}renderBanner(e,n){return e===null?g:h`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${n===null?g:h`<button type="button" part="button" @click=${()=>{n()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,n){this.dispatchEvent(new CustomEvent(e,{detail:n,bubbles:!0,composed:!0}))}dateTime(e){return this.#l(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#l(e,{dateStyle:"medium"})}#l(e,n){let i=e===null?null:new Date(e);if(i===null||Number.isNaN(i.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",n).format(i)}catch{return new Intl.DateTimeFormat("de-CH",n).format(i)}}};var Di=F`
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
`;var Ci=F`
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
`,Ri=F`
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
`;var Qe=class{constructor(e,n){this.host=e;this.options=n;e.addController(this)}host;options;#e=null;asking=!1;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#n)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#n),window.removeEventListener("beforeunload",At)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",At):window.removeEventListener("beforeunload",At)}save(e){if(this.#e!==null)return this.#e.then(i=>i&&!this.host.dirty);let n=e().finally(()=>this.#e=null);return this.#e=n,this.track(n)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){if(this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected))return!1;if(!this.host.dirty)return!0;this.asking=!0;try{return await this.options.ask()}finally{this.asking=!1}}#n=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:n}=e.detail;this.mayDiscard().then(i=>{if(i){this.options.discard();let{Turbo:r}=globalThis;r?r.visit(n):location.assign(n)}})}};function At(t){t.preventDefault(),t.returnValue=""}function Xe(t){let e=t*56;return{height:e,mid:e/2,ys:Array.from({length:t},(n,i)=>56/2+56*i)}}function Mi(t){let{mid:e,ys:n}=Xe(t);return n.map(i=>i===e?`M0 ${e}H56`:`M0 ${e}h8C28 ${e} 28 ${i} 48 ${i}h8`)}function Ii(t){let{mid:e,ys:n}=Xe(t);return[...n.map(r=>r===e?`M0 ${e}H50`:`M0 ${r}h8C28 ${r} 28 ${e} 48 ${e}h2`),`M45 ${e-4.5} 50 ${e}l-5 4.5`]}var Oi=(t,e)=>T`<ellipse cx=${t} cy="3.8" rx=${e} ry="1.9" />`,qn={automatic:T`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,interactive:T`<rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M5 5.5h6M5 8h6M5 10.5h3.5" />`,timer:T`<circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2.3 1.5" />`,approval:T`<circle cx="8" cy="8" r="6" /><path d="m5.2 8.2 2 2 3.6-4.2" />`,workflow:T`<circle cx="3.8" cy="8" r="2.2" /><circle cx="12.2" cy="8" r="2.2" /><path d="M6 8h4" />`,"data-check":T`${Oi(8,5)}<path d="M3 3.8v8.4c0 1 2.2 1.9 5 1.9s5-.9 5-1.9V3.8M3 8c0 1 2.2 1.9 5 1.9s5-.9 5-1.9" />`,"data-write":T`${Oi(9.5,4.5)}<path d="M5 3.8v8.4c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V3.8M1 9h5.5M4.5 7l2 2-2 2" />`,"api-call":T`<path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" />`,"otp-request":T`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5" /><path d="m2 4.5 6 4.5 6-4.5" />`,"otp-verify":T`<path d="M8 1.5 13 3.5v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z" /><path d="m5.6 8 1.7 1.7L10.6 6.3" />`},ce=t=>h`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${qn[t]}</svg>`;function Tt(t){return t.activeVersion===void 0?t.status==="active"?t.version:null:t.activeVersion}function Ee(t){return t?.activeInputs??t?.structure?.inputs}function q(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var ue={definition:["id","name","startStep","inputs","steps","version"],input:["name","label","required","beispiel"],step:["type","action","config","actionOn","ui","delaySeconds","until","role","dueDays","transitions"],ui:["title","description","fields","template","templateId","back","public","showSensitive","events","eventLabels"],field:["name","label","type","handler","required","sensitive","options"],transition:["to","event","when","label","skipRequired"]};function pe(t,e){let n=Object.entries(t).filter(([i])=>!e.includes(i));return n.length>0?Object.fromEntries(n):void 0}function fe(t,e){return e===void 0?t:{...t,...e,...t}}function et(t){return Array.isArray(t)?t:[]}function E(t,e=""){return typeof t=="string"?t:e}function Un(t){return et(t).filter(e=>typeof e=="string").map(e=>e.trim()).filter(e=>e!=="")}function Pt(){return{field:"",op:"==",value:""}}function zn(t){let e=t.trim(),n=e.toLowerCase();return n==="true"||n==="ja"||n==="wahr"?"true":n==="false"||n==="nein"||n==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function he(t){return t.field.trim()===""?"true":`context['${t.field}'] ${t.op} ${zn(t.value)}`}function Kn(t){let e=/^context\['([^']+)'\]\s*(==|!=|>=|<=|>|<)\s*('(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)$/.exec(t.trim());if(!e)return null;let n=e[1],i=e[2],r=e[3].trim(),o=/^'(.*)'$/.exec(r),s=o?o[1].replace(/\\'/g,"'"):r;return{field:n,op:i,value:s}}function Dt(t){let e=Kn(t);return e!==null&&he(e)===t.trim()?e:Pt()}function Gn(t,e){let n=E(t.when,"true")||"true",i=Dt(n),r=t.event,o=typeof r=="string"?r:null,s=pe(t,ue.transition);return{to:E(t.to),event:o,mode:n.trim()==="true"?"else":i.field!==""?"assistant":"raw",condition:i,raw:n,label:E(t.label)||(o!==null?E(e[o]):""),...t.skipRequired===!0&&o!==null?{skipRequired:!0}:{},...s?{extra:s}:{}}}function Jn(t,e){let n=E(e.type,"automatic"),i=q(e.ui),r=e.delaySeconds,o=e.action,s=e.actionOn,a=e.role,l=e.dueDays,p=e.until,c=pe(e,ue.step),d=pe(i,ue.ui),m=n==="automatic"||n==="timer";return{name:t,type:n,action:typeof o=="string"?o:null,config:q(e.config),title:E(i.title),description:E(i.description),fields:et(i.fields).map(u=>{let f=q(u),b=E(f.type,"text"),y={name:E(f.name),label:E(f.label,E(f.name)),type:b},v=E(f.handler);b==="file"&&v!==""&&(y.handler=v),f.required===!0&&b!=="display"&&(y.required=!0),f.sensitive===!0&&(y.sensitive=!0),f.options!==void 0&&(y.options=f.options);let $=pe(f,ue.field);return $&&(y.extra=$),y}),pageTemplateId:E(i.template)||E(i.templateId),backAllowed:i.back===!0,sensitiveKeys:Un(i.showSensitive),publicVisible:typeof i.public=="boolean"?i.public:null,delaySeconds:typeof r=="number"?r:null,actionOn:Array.isArray(s)?s.filter(u=>typeof u=="string"):null,...n==="approval"&&typeof a=="string"?{role:a}:{},...n==="approval"&&typeof l=="number"?{dueDays:l}:{},...n==="timer"&&typeof p=="string"?{until:p}:{},...m&&Object.keys(i).length>0?{keepUi:!0}:{},...d?{uiExtra:d}:{},...c?{extra:c}:{},transitions:et(e.transitions).map(u=>Gn(q(u),q(i.eventLabels)))}}function tt(t){let e=E(t.id),n=pe(t,ue.definition);return{id:e,name:E(t.name,e),startStep:E(t.startStep),...n?{extra:n}:{},inputs:et(t.inputs).map(i=>{let r=q(i),o=E(r.name),s=pe(r,ue.input);return{name:o,label:E(r.label,o),required:r.required===!0,beispiel:E(r.beispiel),...s?{extra:s}:{}}}),steps:Object.entries(q(t.steps)).map(([i,r])=>Jn(i,q(r)))}}function Zn(t,e,n=!1){let i=t.mode==="raw"?t.raw.trim()||"true":he(t.condition),r={to:t.to};return(e||n&&t.event==="reject")&&t.event!==null&&t.event!==""&&(r.event=t.event),i!=="true"&&(r.when=i),e&&t.label.trim()!==""&&(r.label=t.label.trim()),e&&t.skipRequired===!0&&t.event!==null&&t.event!==""&&(r.skipRequired=!0),fe(r,t.extra)}function Wi(t){let e={name:t.name,label:t.label,type:t.type};return t.type==="file"&&(t.handler??"")!==""&&(e.handler=t.handler),t.required===!0&&t.type!=="display"&&(e.required=!0),t.sensitive===!0&&(e.sensitive=!0),t.options!==void 0&&(e.options=t.options),fe(e,t.extra)}function Ni(t){return{...t.title!==""?{title:t.title}:{},...t.description!==""?{description:t.description}:{},...t.fields.length>0?{fields:t.fields.map(Wi)}:{},...t.pageTemplateId!==""?{template:t.pageTemplateId}:{},...t.backAllowed?{back:!0}:{},...t.publicVisible!==null?{public:t.publicVisible}:{},...t.sensitiveKeys.length>0?{showSensitive:[...t.sensitiveKeys]}:{}}}function Yn(t){let e={type:t.type},n={};return(t.type==="automatic"||t.type==="interactive")&&t.action&&(e.action=t.action,Object.keys(t.config).length>0&&(e.config=t.config),t.type==="interactive"&&t.actionOn!==null&&(e.actionOn=t.actionOn)),t.type==="approval"?(t.role!==void 0&&(e.role=t.role),t.dueDays!==void 0&&(e.dueDays=t.dueDays),n=Ni(t)):t.type==="interactive"?(n={title:t.title,description:t.description,fields:t.fields.map(Wi)},t.pageTemplateId&&(n.template=t.pageTemplateId),t.backAllowed&&(n.back=!0),t.publicVisible!==null&&(n.public=t.publicVisible),t.sensitiveKeys.length>0&&(n.showSensitive=[...t.sensitiveKeys])):t.keepUi===!0||t.type==="tasks"?n=Ni(t):t.publicVisible!==null&&(n={public:t.publicVisible},t.title!==""&&(n.title=t.title),t.description!==""&&(n.description=t.description),t.pageTemplateId!==""&&(n.template=t.pageTemplateId),t.sensitiveKeys.length>0&&(n.showSensitive=[...t.sensitiveKeys])),n=fe(n,t.uiExtra),Object.keys(n).length>0&&(e.ui=n),t.type==="timer"&&(t.delaySeconds!==null&&(e.delaySeconds=t.delaySeconds),t.until!==void 0&&(e.until=t.until)),e.transitions=t.transitions.map(i=>Zn(i,t.type==="interactive",t.type==="approval")),fe(e,t.extra)}function U(t){let e={};for(let r of t.steps)e[r.name]=Yn(r);let n={id:t.id,name:t.name,startStep:t.startStep,steps:e},i=t.inputs.filter(r=>r.name.trim()!=="").map(r=>fe({name:r.name.trim(),label:r.label.trim()||r.name.trim(),required:r.required,beispiel:r.beispiel.trim()},r.extra));return i.length>0&&(n.inputs=i),fe(n,t.extra)}function Li(t,e){let n=t.steps[e];if(n===void 0)return t;let i=t.steps.filter((a,l)=>l!==e),r=new Set(i.map(a=>a.name)),o=Qn(n,r),s=i.map(a=>({...a,transitions:a.transitions.map(l=>l.to===n.name&&o!==null?{...l,to:o}:l).filter(l=>r.has(l.to)&&l.to!==a.name)}));return{...t,steps:s,startStep:t.startStep===n.name?o??s[0]?.name??"":t.startStep}}function Qn(t,e){let n=new Set(t.transitions.map(i=>i.to).filter(i=>e.has(i)));return n.size===1?[...n][0]:null}function Ct(t){let e=new Set(t.steps.map(s=>s.name)),n=new Map(t.steps.map(s=>[s.name,s])),i=[],r=new Set,o=t.startStep&&e.has(t.startStep)?[t.startStep]:[];for(;o.length>0;){let s=o.shift();if(!r.has(s)){r.add(s),i.push(s);for(let a of n.get(s)?.transitions??[])e.has(a.to)&&!r.has(a.to)&&o.push(a.to)}}for(let s of t.steps)r.has(s.name)||i.push(s.name);return i}function Vi(t){let e=new Set(t.steps.map(c=>c.name)),n=new Map(t.steps.map(c=>[c.name,c])),i=c=>(n.get(c)?.transitions??[]).filter(d=>e.has(d.to)),r=c=>{let d=new Map,m=[[c,0]];for(;m.length>0;){let[u,f]=m.shift();if(!d.has(u)){d.set(u,f);for(let b of i(u))m.push([b.to,f+1])}}return d},o=(c,d)=>{if(c.length===0)return null;let m=c.map(r),u=null,f=Number.POSITIVE_INFINITY;for(let b of m[0].keys()){if(b===d||!m.every(v=>v.has(b)))continue;let y=Math.max(...m.map(v=>v.get(b)));y<f&&(f=y,u=b)}return u},s=(c,d)=>{let m=[],u=new Set,f=c;for(;f!==null&&e.has(f)&&f!==d&&!u.has(f);){u.add(f),m.push(f);let b=i(f);if(b.length!==1)break;f=b[0].to}return m},a=[],l=new Set,p=t.startStep&&e.has(t.startStep)?t.startStep:null;for(;p!==null&&!l.has(p);){l.add(p);let c=i(p);if(c.length<2){a.push({kind:"step",name:p}),p=c.length===1?c[0].to:null;continue}let d=o(c.map(u=>u.to),p),m=c.map(u=>({condition:Xn(u),isElse:_t(u),button:_t(u)&&u.event?u.label.trim()||u.event:null,steps:s(u.to,d)}));for(let u of m)for(let f of u.steps)l.add(f);if(a.push({kind:"fork",from:p,lanes:m,merge:d}),d===null){p=null;continue}if(i(d).length>=2){p=d;continue}l.add(d),p=i(d)[0]?.to??null}for(let c of t.steps)l.has(c.name)||a.push({kind:"step",name:c.name});return a}function _t(t){if(t.mode==="raw"){let e=t.raw.trim();return e===""||e==="true"}return t.condition.field.trim()===""}function Xn(t){return _t(t)?"":t.mode==="raw"?t.raw.trim():he(t.condition)}function xe(t,e){return{name:t,type:e,action:null,config:{},title:e==="interactive"?t:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function Fi(){return{id:"",name:"",startStep:"",inputs:[],steps:[]}}var er={automatic:null,interactive:null,timer:null,workflow:"start_workflow","data-check":"check_data","data-write":"write_data","api-call":"api_call","otp-request":"otp_request","otp-verify":"otp_verify"},ji=["start_workflow","check_data","write_data","api_call","otp_request","otp_verify"],C={identifierField:"otpIdentifier",codeField:"otpCode",sendEvent:"senden",confirmEvent:"bestaetigen",renewEvent:"neu"};function ee(t){return wi(t)}var tr=/^[A-Za-z0-9_][A-Za-z0-9_-]*$/;function Mt(t,e,n){let i=n.trim();return i===""?"empty":tr.test(i)?i!==e&&t.steps.some(r=>r.name===i)?"duplicate":null:"invalid"}function it(t){let e=new Set(t.steps.map(i=>i.name)),n=1;for(;e.has(`schritt_${n}`);)n++;return`schritt_${n}`}function nt(t,e){return{...xe(t,e==="interactive"||e==="timer"||e==="otp-request"||e==="otp-verify"?e==="timer"?"timer":"interactive":"automatic"),action:er[e]}}function Rt(t,e,n){return{to:t,event:e,label:n,mode:"else",condition:Pt(),raw:"true"}}function ir(t,e,n){return[{...nt(t,"otp-request"),title:n.requestTitle,description:n.requestDescription,fields:[{name:C.identifierField,label:n.identifierLabel,type:"text"}],actionOn:[C.sendEvent],transitions:[Rt(e,C.sendEvent,n.sendLabel)]},{...nt(e,"otp-verify"),title:n.verifyTitle,description:n.verifyDescription,fields:[{name:C.codeField,label:n.codeLabel,type:"text"}],actionOn:[C.confirmEvent],transitions:[Rt("",C.confirmEvent,n.confirmLabel),Rt(t,C.renewEvent,n.renewLabel)]}]}function Hi(t,e,n){let i=it(t),r;if(e==="otp-request"||e==="otp-verify"){if(n===void 0)throw new Error("F\xFCr den Best\xE4tigungscode fehlen die Vorgabetexte.");let o=it({...t,steps:[...t.steps,xe(i,"interactive")]});r=ir(i,o,n)}else r=[nt(i,e)];return{name:i,model:{...t,steps:[...t.steps,...r],startStep:t.startStep===""||!t.steps.some(o=>o.name===t.startStep)?i:t.startStep}}}function Bi(t,e,n){let i=n.trim();return i===e||Mt(t,e,i)!==null?t:{...t,startStep:t.startStep===e?i:t.startStep,steps:t.steps.map(r=>({...r,name:r.name===e?i:r.name,transitions:r.transitions.map(o=>o.to===e?{...o,to:i}:o)}))}}function qi(t,e,n){return It(t,e,i=>{if(ee(i)===n)return i;let r=nt(i.name,n),{role:o,dueDays:s,until:a,keepUi:l,...p}=i;return{...p,...l===!0&&r.type!=="interactive"?{keepUi:l}:{},type:r.type,action:r.action,config:{},actionOn:null,title:i.title||r.title,delaySeconds:r.type==="timer"?i.delaySeconds??r.delaySeconds:null}})}function Ui(t,e){let{until:n,...i}=t;return{...i,delaySeconds:e}}function It(t,e,n){return{...t,steps:t.steps.map(i=>i.name===e?n(i):i)}}function Ae(t,e){return typeof t=="string"&&t.trim()!==""?t.trim():e}function rt(t,e){let n=[],i=new Set,r=(o,s)=>{o!==""&&!i.has(o)&&(i.add(o),n.push({name:o,origin:s}))};for(let o of t.inputs)r(o.name.trim(),{kind:"input"});for(let o of t.steps){let s={step:o.name};switch(ee(o)){case"data-check":{let a=Ae(o.config.as,"checkedValue");r(a,{kind:"data-check",...s}),r(`${a}Found`,{kind:"data-check",...s});let l=Array.isArray(o.config.fields)?o.config.fields:[];for(let p of l)typeof p=="string"&&p!==""&&r(`${a}_${p}`,{kind:"data-check",...s});break}case"data-write":{let a=Ae(o.config.as,"written");r(a,{kind:"data-write",...s}),r(`${a}Count`,{kind:"data-write",...s});break}case"api-call":{let a=Ae(o.config.as,"api");r(`${a}Status`,{kind:"api-call",...s}),r(`${a}Ok`,{kind:"api-call",...s});let l=Ae(o.config.endpoint,"");for(let p of l&&e?.(l)?.responseFields||[])r(`${a}_${p.name}`,{kind:"api-call",...s});break}case"workflow":r("startedWorkflow",{kind:"workflow",...s}),r("subWorkflow",{kind:"workflow",...s});break;case"otp-request":r("otpRequested",{kind:"otp",...s});break;case"otp-verify":{let a=Ae(o.config.as,"bestaetigt");r(a,{kind:"otp",...s}),r(`${a}Verified`,{kind:"otp",...s});let l=Array.isArray(o.config.fields)?o.config.fields:[];for(let p of l)typeof p=="string"&&p!==""&&r(`${a}_${p}`,{kind:"otp",...s});break}case"interactive":for(let a of o.fields)a.type!=="display"&&r(a.name.trim(),{kind:"field",...s});break}}return n}function nr(t){return t.isElse?t.button!==null?{kind:"button",text:t.button}:{kind:"else",text:""}:{kind:"condition",text:t.condition}}function rr(t){let e=new Map(t.steps.map(r=>[r.name,r])),n=new Set,i=e.has(t.startStep)?[t.startStep]:[];for(;i.length>0;){let r=i.shift();if(!n.has(r)){n.add(r);for(let o of e.get(r)?.transitions??[])e.has(o.to)&&i.push(o.to)}}return n}function zi(t){let e=Vi(t),n=rr(t),i=[],r=[],o=[],s=null,a=()=>{o.length>0&&(i.push({kind:"chain",steps:o}),o=[])};for(let l of e){if(l.kind==="step"){n.has(l.name)?s?s.tail.push(l.name):o.push(l.name):r.push(l.name);continue}if(s){let c=i[s.index];c?.kind==="fork"&&(i[s.index]={...c,tail:s.tail,continues:s.tail.length===0})}let p=s?s.tail.at(-1)??null:o.pop()??null;if(s&&s.tail.length>0){let c=i[s.index];c?.kind==="fork"&&(i[s.index]={...c,tail:s.tail.slice(0,-1),continues:!0})}a(),i.push({kind:"fork",prev:p,from:l.from,lanes:l.lanes.map(c=>({label:nr(c),steps:c.steps})),merge:l.merge,tail:[],continues:!1}),s={tail:[],index:i.length-1}}if(s){let l=i[s.index];l?.kind==="fork"&&(i[s.index]={...l,tail:s.tail})}return a(),r.length>0&&i.push({kind:"unreachable",steps:r}),i}var or=/^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;function x(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function ot(t){if(!t||t.trim()==="")return null;try{let e=JSON.parse(t);return x(e)?e:null}catch{return null}}function sr(t,e){if(!e.startsWith("#/"))return null;let n=t;for(let i of e.slice(2).split("/")){let r=decodeURIComponent(i).replace(/~1/g,"/").replace(/~0/g,"~");if(!x(n)||!(r in n))return null;n=n[r]}return x(n)?n:null}function Gi(t,e,n=0){let i=e.$ref;if(typeof i!="string"||n>16)return e;let r=sr(t,i);return r?Gi(t,r,n+1):e}function ar(t){let e=t.type,n=Array.isArray(e)?e:[e];for(let i of n)if(i==="string"||i==="number"||i==="integer"||i==="boolean"||i==="object"||i==="array")return i;return x(t.properties)?"object":x(t.items)?"array":"any"}function Ot(t,e){let n=t[e];return typeof n=="string"&&n.trim()!==""?n:null}function Nt(t,e,n){let i=Gi(t,e),r=ar(i),o=Array.isArray(i.required)?i.required.filter(a=>typeof a=="string"):[],s=x(i.properties)?i.properties:{};return{type:r,title:Ot(i,"title"),description:Ot(i,"description"),format:Ot(i,"format"),enumValues:Array.isArray(i.enum)?i.enum:null,properties:n>=16?[]:Object.entries(s).filter(a=>x(a[1])).map(([a,l])=>({name:a,required:o.includes(a),node:Nt(t,l,n+1)})),items:r==="array"&&x(i.items)&&n<16?Nt(t,i.items,n+1):null}}function st(t){return Nt(t,t,0)}function me(t,e){return!x(t)||Object.keys(t).length!==1||!("value"in t)?!1:!e||e.type!=="object"||!e.properties.some(n=>n.name==="value")}function Te(t){return x(t)&&"each"in t}function _e(t){return x(t)&&Array.isArray(t.items)}function Ji(t){return typeof t=="string"?or.exec(t)?.[1]??null:null}function lr(t){return t==null?!1:typeof t=="string"?t.trim()!=="":me(t)?t.value!==null&&t.value!=="":Te(t)?typeof t.each=="string"&&t.each.trim()!=="":_e(t)?t.items.length>0:x(t)?Object.keys(t).length>0:!0}function Pe(t,e,n=""){let i=[];for(let r of t.properties){if(!r.required)continue;let o=e[r.name];r.node.type==="object"&&x(o)&&!me(o,r.node)?i.push(...Pe(r.node,o,`${n}${r.name}.`)):lr(o)||i.push(n+r.name)}return i}function De(t,e,n=""){let i=[];for(let[r,o]of Object.entries(e)){let s=t.properties.find(a=>a.name===r);s?s.node.type==="object"&&x(o)&&!me(o,s.node)&&i.push(...De(s.node,o,`${n}${r}.`)):i.push(n+r)}return i}var L=Symbol("omit");function Ki(t,e){if(typeof t!="string"||/\{\{/.test(t))return t;let n=t.trim();switch(e.type){case"integer":return/^-?\d+$/.test(n)?Number(n):t;case"number":return n!==""&&!Number.isNaN(Number(n))?Number(n):t;case"boolean":{let i=n.toLowerCase();return["1","true","ja","yes","on"].includes(i)?!0:["0","false","nein","no","off"].includes(i)?!1:t}default:return t}}function Wt(t,e,n){if(e==null)return L;if(me(e,t)){let r=e.value;return r===null||typeof r=="string"&&r.trim()===""?L:Ki(r,t)}if(typeof e=="string")return e.trim()===""?L:Ki(e,t);if(typeof e=="number"||typeof e=="boolean")return e;if(t.type==="array"){let r=t.items??dr(),o=Te(e)?[e.item]:_e(e)?e.items:null;if(o===null)return L;let s=o.map(a=>Wt(r,a,!1)).filter(a=>a!==L);return s.length===0&&!n?L:s}if(!x(e))return L;let i={};for(let r of t.properties){let o=Wt(r.node,e[r.name],r.required);o!==L&&(i[r.name]=o)}return Object.keys(i).length===0&&!n?L:i}function dr(){return{type:"any",title:null,description:null,format:null,enumValues:null,properties:[],items:null}}function Zi(t,e){let n=Wt(t,e,!0);return x(n)?n:{}}function Ce(t,e){let n=t;for(let i of e)typeof i=="number"?n=Array.isArray(n)?n[i]:void 0:n=x(n)?n[i]:void 0;return n}function cr(t){return t===void 0||typeof t=="string"&&t.trim()===""||x(t)&&Object.keys(t).length===0}function Yi(t,e,n){let i=Lt(t,e,n);return x(i)?i:{}}function Lt(t,e,n){if(e.length===0)return cr(n)?void 0:n;let[i,...r]=e;if(typeof i=="number"){let a=Array.isArray(t)?[...t]:[];for(;a.length<i;)a.push({});let l=Lt(a[i],r,n);return a[i]=l===void 0?{}:l,a}let o=x(t)?{...t}:{},s=Lt(o[i],r,n);return s===void 0?delete o[i]:o[i]=s,Object.keys(o).length===0?void 0:o}function Qi(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}function ur(t,e,n){if(!n.endpoint)return[];let i=ge(e.endpoint),r=i===""?void 0:n.endpoint(i);if(!r)return[{code:"api_endpoint_missing",step:t,severity:"error"}];let o=[],s=Qi(e.params);(r.pathParams??[]).some(l=>ge(s[l])==="")&&o.push({code:"api_param_missing",step:t,severity:"error"});let a=ot(r.requestSchema);if(a){let l=st(a),p=Qi(e.payload);Pe(l,p).length>0&&o.push({code:"api_required_unmapped",step:t,severity:"error"}),De(l,p).length>0&&o.push({code:"api_unknown_field",step:t,severity:"hint"})}return o}function Vt(t){let e=t.inputs,n={};if(e!==null&&typeof e=="object"&&!Array.isArray(e))for(let[i,r]of Object.entries(e))typeof r=="string"&&r.trim()!==""&&(n[i]=r);return n}function Xi(t,e){let n=[],i=new Set(t.steps.map(s=>s.name)),r=null,o=()=>r??=new Set(rt(t).map(s=>s.name));t.id.trim()===""&&n.push({code:"id_missing",step:null,severity:"error"}),t.steps.length>0&&!i.has(t.startStep)&&n.push({code:"start_step_missing",step:null,severity:"error"});for(let s of t.steps){s.transitions.forEach((l,p)=>{i.has(l.to)||n.push({code:"target_unknown",step:s.name,transition:p,severity:"error"})});let a=ee(s);if(a==="otp-request"&&(ge(s.config.entity)===""?n.push({code:"otp_table_missing",step:s.name,severity:"error"}):(ge(s.config.field)===""||ge(s.config.emailField)==="")&&n.push({code:"otp_field_missing",step:s.name,severity:"error"})),a==="otp-verify"&&!t.steps.some(l=>l.action==="otp_request")&&n.push({code:"otp_request_missing",step:s.name,severity:"error"}),a==="workflow"&&e.startInputs){let l=ge(s.config.workflowId),p=Vt(s.config),c=o();l!==""&&e.startInputs(l).some(d=>d.required&&p[d.name]===void 0&&!c.has(d.name))&&n.push({code:"workflow_input_missing",step:s.name,severity:"error"})}a==="api-call"&&n.push(...ur(s.name,s.config,e)),s.type==="interactive"?(s.transitions.length>0&&!s.transitions.some(l=>(l.event??"")!=="")&&n.push({code:"interactive_without_event",step:s.name,severity:"error"}),s.fields.forEach((l,p)=>{l.type==="file"&&(l.handler??"")===""&&n.push({code:"file_without_handler",step:s.name,field:p,severity:"hint"})})):s.type==="automatic"&&(s.action===null||s.action===""?s.transitions.length>0&&n.push({code:"action_missing",step:s.name,severity:"error"}):e.hasAction(s.action)||n.push({code:"action_unknown",step:s.name,severity:"error"}))}return n}function ge(t){return typeof t=="string"?t.trim():""}var pr=400,be=t=>t.type==="approval"?"approval":ee(t),lt={complete:!1,actions:[],models:[],writableModels:[],uploadHandlers:[],templates:[],definitions:[],endpoints:[]};async function en(t,e){let n=!0,i=async m=>{try{return await m()}catch{return n=!1,[]}},[r,o,s,a,l,p,c,d]=await Promise.all([i(async()=>(await t.actions(e)).actions),i(async()=>(await t.dataModels(!1,e)).models),i(async()=>(await t.dataModels(!0,e)).models),i(async()=>(await t.uploadHandlers(e)).handlers),i(async()=>(await t.templates("email",e)).templates),i(async()=>(await t.templates("page",e)).templates),i(async()=>(await t.definitions(e)).definitions),i(async()=>(await t.apiEndpoints(e)).endpoints)]);return{complete:n,actions:r,models:o,writableModels:s,uploadHandlers:a,templates:[...l,...p],definitions:c,endpoints:d}}function Re(t){let e=null;return(...n)=>((e===null||n.some((i,r)=>i!==e.deps[r]))&&(e={deps:n,result:t(...n)}),e.result)}var Ft=(t,e)=>JSON.stringify({definition:t,status:e}),at=class{constructor(e,n,i,r){this.t=n;this.errorText=i;this.changed=r;this.model=e===null?Fi():tt({...e.definition,id:e.id}),this.status=e?.status??"active",this.savedId=e?.id??null,this.version=e?.version??null,this.savedName=this.model.name,this.savedStatus=e?.status??null,this.activeVersion=e===null?null:e.readOnly?e.activeVersion:Tt(e),this.#t=e?.revision,this.#n=e?.discardable??!1,this.#r=e?.deletable??!1,this.totalInstances=e?.totalInstances??0,this.readOnly=e?.readOnly??!1,this.#e=Ct(this.model)[0]??null,this.#i=Ft(U(this.model),this.status)}t;errorText;changed;model;status;#e;selection=0;view="visual";jsonText="";message=null;saving=!1;savedId;version;savedName;savedStatus;activeVersion;#t;#n;#r;totalInstances;readOnly;#l=lt;#o=null;#a=[];#d=null;#i;#m;#p=new Map;connect(e){this.#o=e,this.#v()}get catalogs(){return this.#l}set catalogs(e){this.#l=e,this.changed()}get isNew(){return this.savedId===null}get discardable(){return this.#n&&!this.readOnly&&this.#t!==void 0&&this.#o?.discardDraft!==void 0}get deletable(){return this.#r&&!this.readOnly&&this.#t!==void 0&&this.#o?.deleteDefinition!==void 0}get selected(){return this.#e}set selected(e){this.#e=e,this.selection++}get step(){return this.model.steps.find(e=>e.name===this.selected)??null}endpoint(e){return this.catalogs.endpoints.find(n=>n.name===e)}#g=Re(e=>Ct(e));get order(){return this.#g(this.model)}#b=Re(e=>zi(e));get sections(){return this.#b(this.model)}get unreachable(){let e=this.sections.at(-1);return e?.kind==="unreachable"?e.steps:[]}#u=Re((e,n)=>rt(e,i=>this.endpoint(i)));get variables(){return this.#u(this.model,this.catalogs)}variablesBefore(e){return this.variables.filter(n=>n.origin.kind==="input"||n.origin.step!==e.name).map(n=>n.name)}#f=Re((e,n,i)=>{let{complete:r,actions:o,definitions:s}=n,a=Xi(e,{hasAction:c=>!r||o.some(d=>d.key===c),...r?{startInputs:c=>Ee(s.find(d=>d.id===c))??[],endpoint:c=>this.endpoint(c)}:{}}),l=c=>`${c.code}|${c.step}|${c.transition??""}`,p=new Set(a.map(l));return[...a.map(c=>({...c,message:this.t(`validation.${c.code}`)})),...i.filter(c=>!p.has(l(c))).map(c=>({...c,severity:"error"}))]});get issues(){return this.#f(this.model,this.catalogs,this.#a)}get errors(){return this.issues.filter(e=>e.severity==="error")}#c=Re((e,n,i)=>{let r=i===null?U(e):jt(i);return r===null?null:Ft(r,n)});get dirty(){let e=this.view==="json"?this.jsonText:null;return!this.readOnly&&this.#c(this.model,this.status,e)!==this.#i}update(e){this.readOnly||(this.message=null,this.model=e(this.model),this.#v(),this.changed())}updateStep(e,n){this.update(i=>It(i,e,n))}setConfig(e,n,i){this.updateStep(e.name,r=>{let{[n]:o,...s}=r.config,a=i===""||i===!1||i===void 0||Array.isArray(i)&&i.length===0;return{...r,config:a?s:{...s,[n]:i}}})}select(e){this.message=null,this.selected=e,this.changed()}setStatus(e){this.message=null,this.status=e,this.changed()}add(e){if(!this.readOnly){if(e==="approval"){let n=it(this.model);this.update(i=>({...i,steps:[...i.steps,{...xe(n,"approval"),role:""}],startStep:i.steps.some(r=>r.name===i.startStep)?i.startStep:n})),this.selected=n}else{let n=o=>this.t(`otp.default.${o}`),{model:i,name:r}=Hi(this.model,e,{requestTitle:n("requestTitle"),requestDescription:n("requestDescription"),identifierLabel:n("identifierLabel"),sendLabel:n("sendLabel"),verifyTitle:n("verifyTitle"),verifyDescription:n("verifyDescription"),codeLabel:n("codeLabel"),confirmLabel:n("confirmLabel"),renewLabel:n("renewLabel")});this.update(()=>i),this.selected=r}this.changed()}}setKind(e,n){this.update(i=>qi(i,e,n))}rename(e,n){let i=Mt(this.model,e,n);return i!==null?this.t(`editor.step.nameError.${i}`):(this.update(r=>Bi(r,e,n)),this.selected===e&&(this.#e=n.trim(),this.changed()),null)}remove(e){let{model:n,selected:i}=this;this.update(r=>Li(r,r.steps.findIndex(o=>o.name===e))),this.model!==n&&(i===e&&(this.selected=this.order[0]??null),this.message={ok:!0,text:this.t("editor.step.deleted",{name:e}),undo:()=>{this.update(()=>n),this.selected=i,this.changed()}},this.changed())}choice(e){return this.#p.get(e)}setChoice(e,n){n===void 0?this.#p.delete(e):this.#p.set(e,n),this.changed()}setView(e){e!==this.view&&(e==="json"?(this.jsonText=JSON.stringify(U(this.model),null,2),this.message=null,this.view="json",this.changed()):this.#w())}setJson(e){this.message=null,this.jsonText=e,this.changed()}#w(){let e=jt(this.jsonText);if(e===null){this.#s(this.t("editor.message.jsonInvalidSwitch"));return}this.readOnly||(this.model=tt(e)),this.step===null&&(this.selected=this.order[0]??null),this.message=null,this.view="visual",this.#v(),this.changed()}#v(){clearTimeout(this.#m);let{model:e}=this;this.#o===null||this.readOnly||e.steps.length===0||(this.#m=setTimeout(()=>{let n=U({...e,id:e.id.trim()||"neu"});this.#o?.validateDefinition(n).then(({errors:i})=>{this.model===e&&(this.#a=i,this.#d=e,this.changed())},()=>{})},pr))}#s(e){return this.message={ok:!1,text:e},this.changed(),null}async save(e=!1){let n=this.#o;if(n===null||this.readOnly||this.saving)return null;let{model:i,status:r,view:o,jsonText:s}=this,a=o==="json"?jt(s):U(i);if(a===null)return this.#s(this.t("editor.message.jsonInvalid"));let l=m=>typeof a[m]=="string"?a[m].trim():"",p=l("id"),c=l("name")||p;if(p==="")return this.#s(this.t("editor.message.idMissing"));let d=this.#f(i,this.catalogs,this.#d===i?this.#a:[]);if(o==="visual"&&r==="active"&&d.some(m=>m.severity==="error"))return this.#s(this.t("editor.issues.activeBlocked"));this.saving=!0,this.message=null,this.changed();try{let m=await n.saveDefinition(p,{definition:a,name:c,status:r,...p!==this.savedId?{create:!0}:e||this.#t===void 0?{}:{revision:this.#t}}),u=o==="json"?tt({...a,id:p,name:c}):{...i,id:p,name:c};return this.#i=Ft(U(u),m.status),o==="json"&&this.view==="json"&&this.jsonText===s?(this.model=u,this.jsonText=JSON.stringify(U(u),null,2)):o==="visual"&&(this.model={...this.model,id:p,name:this.model.name===i.name?c:this.model.name}),this.status===r&&(this.status=m.status),this.savedId=m.id,this.version=m.version,this.savedName=c,this.savedStatus=m.status,this.activeVersion=Tt(m),this.#t=m.revision,this.#n=m.discardable??!1,this.#r=m.deletable??!1,this.totalInstances=m.totalInstances??0,(this.model.steps===i.steps||o==="json")&&(this.#a=m.validation,this.#d=this.model),this.message={ok:!0,text:this.t("editor.message.saved",{id:p,version:m.version,status:this.t(`status.definition.${m.status}`).toLocaleLowerCase("de")})},m}catch(m){let u=D.from(m);if(u.code==="exists")return this.#s(this.t("editor.message.idTaken",{id:p}));if(u.code==="stale")return this.#s(this.t("editor.message.stale")),"stale";let f=["id","name"].flatMap(b=>(u.fields[b]??[]).map(y=>`${this.t(`editor.${b}`)}: ${y}`));return f.length>0?this.#s(f.join(" ")):u.errors.length===0?this.#s(this.errorText(u)):(this.model===i&&(this.#a=u.errors,this.#d=i),this.#s(u.errors.map(b=>b.message).join("; ")))}finally{this.saving=!1,this.changed()}}async delete(){let e=this.#o,n=this.savedId;if(!this.deletable||this.saving||e?.deleteDefinition===void 0||n===null)return!1;this.saving=!0,this.message=null,this.changed();try{return await e.deleteDefinition(n,this.#t??""),!0}catch(i){let r=D.from(i);return r.status===404?!0:(this.#s(Si(this.t,r)??this.errorText(r)),!1)}finally{this.saving=!1,this.changed()}}async discard(){let e=this.#o,n=this.savedId;if(!this.discardable||this.saving||e?.discardDraft===void 0||n===null)return null;this.saving=!0,this.message=null,this.changed();try{return{below:await e.discardDraft(n,this.#t??""),gone:!1}}catch(i){let r=D.from(i);if(r.code!=="stale")return this.#s(this.errorText(r));let o=await e.definition(n,new AbortController().signal).catch(()=>null);return o!==null&&o.version<(this.version??0)?{below:o,gone:!0}:this.#s(this.t("editor.discard.stale"))}finally{this.saving=!1,this.changed()}}};function jt(t){try{let e=JSON.parse(t);return e!==null&&typeof e=="object"&&!Array.isArray(e)?e:null}catch{return null}}var tn=h`<svg class="arrow" viewBox="0 0 22 10" aria-hidden="true">
  <path d="M1 5h18M15 1.5 19 5l-4 3.5" />
</svg>`;function nn(t,e,n){let{store:i,t:r}=t,o=new Map(i.model.steps.map(d=>[d.name,be(d)])),s=new Set(i.errors.map(d=>d.step)),a=d=>{let m=o.get(d)??"automatic";return h`<button
      type="button"
      class="tile ${s.has(d)?"invalid":""}"
      part="tile"
      data-kind=${m}
      aria-pressed=${String(i.selected===d)}
      @click=${()=>i.select(d)}
    >
      ${ce(m)}${d}
      ${s.has(d)?h`<span class="sr-only">(${r("editor.step.issues")})</span>`:g}
    </button>`},l=(d,m=!1)=>d.map((u,f)=>h`${m||f>0?tn:g}${a(u)}`),p=(d,m)=>h`<svg class="bundle" height=${d} viewBox="0 0 56 ${d}" aria-hidden="true">
      ${m.map(u=>T`<path d=${u} />`)}
    </svg>`,c=d=>{let{height:m}=Xe(d.lanes.length);return h`<div class="fork" data-fork>
      ${d.prev===null?g:h`${a(d.prev)}${tn}`} ${a(d.from)}
      ${p(m,Mi(d.lanes.length))}
      <div>
        ${d.lanes.map(({label:u,steps:f})=>h`<div class="lane" data-lane>
              <span class="condition ${u.kind}"
                >${u.kind==="condition"?u.text:u.kind==="button"?r("editor.flow.button",{label:u.text}):r("editor.flow.else")}</span
              >
              ${l(f,!0)}
              ${d.merge===null?g:h`<span class="fill" aria-hidden="true"></span>`}
            </div>`)}
      </div>
      ${d.merge===null?g:h`<span class="sr-only">${r("editor.flow.merge")}</span>
              ${p(m,Ii(d.lanes.length))} ${a(d.merge)} ${l(d.tail,!0)}
              ${d.continues?h`<span aria-hidden="true">…</span>`:g}`}
    </div>`};return h`<section class="block" part="flow" aria-labelledby="flow-title">
    <div class="head">
      <h3 id="flow-title" part="subtitle">${r("editor.flow.title")}</h3>
      <button
        type="button"
        part="button"
        aria-expanded=${String(!e)}
        aria-label="${r("editor.flow.label")}: ${r(e?"editor.flow.expand":"editor.flow.collapse")}"
        @click=${n}
      >
        ${r(e?"editor.flow.expand":"editor.flow.collapse")}
      </button>
    </div>
    ${e?g:i.sections.length===0?t.hint(r("editor.flow.empty")):h`<div class="frame" part="flow-frame">
              ${i.sections.map((d,m)=>d.kind==="chain"?h`<div class="chain">${l(d.steps,m>0)}</div>`:d.kind==="fork"?c(d):h`<div class="chain unreachable">
                        <span class="hint" part="hint">${r("editor.flow.unreachable")}</span>
                        ${d.steps.map(a)}
                      </div>`)}
            </div>`}
  </section>`}var ct=class{constructor(e,n){this.t=e;this.focus=n}t;focus;get readOnly(){return!1}text(e){return this.#e(e,h`<input
        id=${e.id}
        part="input"
        class=${e.mono?"mono":g}
        type=${e.type??"text"}
        min=${e.min??g}
        max=${e.max??g}
        list=${e.list??g}
        maxlength=${e.maxLength??g}
        placeholder=${e.placeholder??g}
        inputmode=${e.inputMode??g}
        autocomplete=${e.type==="password"?"new-password":"off"}
        ?readonly=${this.readOnly||e.readOnly}
        aria-invalid=${e.error?"true":g}
        aria-describedby=${dt(e)}
        .value=${le(e.value)}
        @input=${n=>e.set(n.target.value)}
      />`)}area(e){return this.#e(e,h`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":g}
        maxlength=${e.maxLength??g}
        rows=${e.rows??g}
        spellcheck=${e.mono?"false":g}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":g}
        aria-describedby=${dt(e)}
        .value=${le(e.value)}
        @input=${n=>e.set(n.target.value)}
      ></textarea>`)}select(e){let n=e.value===""||e.options.some(i=>i.value===e.value);return this.#e(e,h`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":g}
          aria-describedby=${dt(e)}
          @change=${i=>e.set(i.target.value)}
        >
          ${e.none===void 0?g:h`<option value="">${e.none}</option>`}
          ${e.options.map(i=>h`<option value=${i.value}>${i.label}</option>`)}
          ${n?g:h`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??g}`)}check(e){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??g}
          part="checkbox"
          ?disabled=${this.readOnly||e.disabled}
          aria-describedby=${dt(e)}
          .checked=${le(e.checked)}
          @change=${n=>e.set(n.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return h`<p class="hint wide" part="hint">${e}</p>`}add(e,n,i,r){return this.readOnly?g:h`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{i(),this.focus(Me(r),Me(e))}}
        >
          ${n}
        </button>`}order(e,n,i,r,o){let s=(a,l)=>{let p=this.t(`editor.order.${a}`,{name:r}),c=a==="up"?"down":"up";return h`<button
        type="button"
        class="order"
        part="button button-order"
        id="${e(n)}-${a}"
        aria-label=${p}
        title=${p}
        ?disabled=${l<0||l>=i}
        @click=${()=>{o(l),this.focus(`${Me(`${e(l)}-${a}`)}:not([disabled])`,Me(`${e(l)}-${c}`))}}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${T`<path d=${a==="up"?"M3 10l5-5 5 5":"M3 6l5 5 5-5"} />`}
        </svg>
      </button>`};return this.readOnly||i<2?g:h`${s("up",n-1)} ${s("down",n+1)}`}remove(e,n,i,r=null){return this.readOnly?g:h`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${r??e}
          ?data-locked=${r!==null}
          aria-disabled=${r===null?g:"true"}
          @click=${()=>{r===null&&(n(),this.focus(Me(i)))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${T`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,n){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${n} ${this.#t(e)}
    </div>`}#t(e){return h`${e.error?h`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:g}
    ${e.hint?h`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:g}`}},Me=t=>`[id="${CSS.escape(t)}"]`;function Ie(t,e,n){let i=[...t];return i.splice(n,0,...i.splice(e,1)),i}function dt(t){return[t.error?`${t.id}-error`:"",t.hint?`${t.id}-hint`:""].filter(e=>e).join(" ")||g}function Ht(t){for(let e of t.querySelectorAll("select[data-value]")){let n=e.dataset.value;e.value!==n&&(e.value=n)}}var ut=class extends ct{constructor(n,i,r){super(i,r);this.store=n}store;get readOnly(){return this.store.readOnly}};function S(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function te(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var Bt=t=>Array.isArray(t)?t.filter(e=>typeof e=="string"):[],z=t=>`{{${t}}}`,Oe=t=>t.map(e=>({value:e.name,label:`${e.label} (${e.name})`})),K=t=>t.map(e=>({value:e.id,label:`${e.name} (${e.id})`}));var rn={"step.kind.automatic":"Automatisch","step.kind.interactive":"Interaktiv","step.kind.timer":"Timer","step.kind.workflow":"Workflow","step.kind.data-check":"Datencheck","step.kind.data-write":"Daten schreiben","step.kind.api-call":"API-Aufruf","step.kind.automatic.description":"L\xE4uft im Hintergrund und f\xFChrt eine Aktion aus.","step.kind.interactive.description":"H\xE4lt an und zeigt dem Benutzer eine Seite.","step.kind.timer.description":"Wartet eine festgelegte Zeit.","step.kind.workflow.description":"St\xF6sst einen anderen Workflow an.","step.kind.data-check.description":"Liest einen Wert aus einer Tabelle.","step.kind.data-write.description":"\xC4ndert Werte in einer Tabelle.","step.kind.api-call.description":"Ruft einen Endpunkt einer REST-Verbindung auf.","step.kind.otp-request":"Code anfordern","step.kind.otp-verify":"Code pr\xFCfen","step.kind.otp-request.description":"Best\xE4tigung per E-Mail-Code: legt \xABCode anfordern\xBB und \xABCode pr\xFCfen\xBB an.","step.kind.otp-verify.description":"Pr\xFCft den Code, der per E-Mail kam.","editor.id":"Workflow-ID","editor.id.placeholder":"workflow-id","editor.name":"Anzeigename","editor.version.title":"Gespeicherte Fassung","editor.version.new":"neu","editor.status.label":"Status beim n\xE4chsten Speichern","editor.status.active.hint":"Aktiv: Speichern erzeugt eine neue Version, neue Durchl\xE4ufe nutzen sie.","editor.status.draft.hint":"Entwurf: wird nicht gestartet. Eine aktive Version bleibt daneben in Betrieb.","editor.status.inactive.hint":"Inaktiv: schaltet den Workflow aus, auch seine fr\xFCheren aktiven Versionen.","editor.status.inactive.hint.draft":"Inaktiv: schaltet den Workflow aus, auch die aktive v{version}. Gespeichert wird der Inhalt dieses Entwurfs, nicht jener von v{version}.","editor.state.active":"Neue Durchl\xE4ufe nutzen diese Version.","editor.state.activeIs":"Aktiv ist v{version}: Damit starten neue Durchl\xE4ufe.","editor.state.off":"Keine Version ist aktiv, der Workflow l\xE4sst sich nicht starten.","editor.view.label":"Ansicht","editor.view.visual":"Visuell","editor.view.json":"JSON","editor.readOnly":"\xC4ltere Version \u2013 schreibgesch\xFCtzt.","editor.state.readOnlyActive":"Aktive Version \u2013 schreibgesch\xFCtzt. Bearbeitet wird der neuere Entwurf.","editor.loading":"Wird geladen \u2026","editor.message.saved":"Gespeichert: {id} v{version} ({status}).","editor.message.idMissing":"Bitte eine ID f\xFCr den Workflow angeben.","editor.message.jsonInvalid":"Ung\xFCltiges JSON.","editor.message.jsonInvalidSwitch":"Ung\xFCltiges JSON \u2013 bitte korrigieren.","editor.issues.title":"{n} Schritt(e) brauchen Aufmerksamkeit","editor.issues.titleOne":"1 Schritt braucht Aufmerksamkeit","editor.issues.general":"Ablauf","editor.issues.activeBlocked":"Mit Status \xABAktiv\xBB kann erst gespeichert werden, wenn alle Hinweise behoben sind. Als Entwurf l\xE4sst sich der Stand sichern.","editor.flow.title":"Ablauf","editor.flow.label":"Ablauf-Vorschau","editor.flow.collapse":"Einklappen","editor.flow.expand":"Ausklappen","editor.flow.empty":"noch keine Schritte","editor.flow.else":"Sonst","editor.flow.merge":"Zusammenf\xFChrung","editor.flow.button":"Knopf \xAB{label}\xBB","editor.flow.unreachable":"Nicht erreichbar","editor.side.label":"Ablauf-Einstellungen","editor.steps.title":"Schritte","editor.steps.add":"+ Schritt","editor.steps.delete":"{name} l\xF6schen","editor.steps.start":"Start","editor.steps.unreachable":"vom Start aus nicht erreichbar","editor.step.deleted":"Schritt \xAB{name}\xBB gel\xF6scht.","editor.startStep":"Start-Schritt","editor.inputs.title":"Startkontext","editor.inputs.add":"+ Angabe","editor.inputs.name":"Name","editor.inputs.required":"Pflicht","editor.inputs.label":"Label","editor.inputs.example":"Beispiel","editor.inputs.remove":"Angabe {name} entfernen","editor.inputs.empty":"Keine Angaben: Beim Start wird nichts gepr\xFCft.","editor.vars.title":"Kontext-Variablen","editor.vars.empty":"Noch keine. Sie entstehen aus dem Startkontext, aus Eingabefeldern und aus Datencheck-Schritten.","editor.vars.origin.input":"Startkontext","editor.vars.origin.data-check":"Datencheck \xAB{step}\xBB","editor.vars.origin.data-write":"Schreib-Schritt \xAB{step}\xBB","editor.vars.origin.otp":"Best\xE4tigungscode \xAB{step}\xBB","editor.vars.origin.workflow":"Workflow-Schritt \xAB{step}\xBB","editor.vars.origin.api-call":"API-Aufruf \xAB{step}\xBB","editor.vars.origin.field":"Eingabe in \xAB{step}\xBB","editor.detail.empty.title":"Kein Schritt ausgew\xE4hlt","editor.detail.empty.text":"W\xE4hle links einen Schritt oder f\xFCge unten einen hinzu.","editor.step.name":"Schrittname","editor.step.nameHint":"Name im Ablauf: {name} \xB7 Umbenennen zieht \xDCberg\xE4nge und Start-Schritt mit.","editor.step.nameHintStart":"Name im Ablauf: {name} \xB7 Start-Schritt \xB7 Umbenennen zieht \xDCberg\xE4nge mit.","editor.step.nameError.empty":"Bitte einen Namen angeben.","editor.step.nameError.invalid":"Nur Buchstaben, Ziffern, _ und -, ohne Leerzeichen.","editor.step.nameError.duplicate":"Diesen Namen hat schon ein anderer Schritt.","editor.step.kind":"Schritt-Art","editor.step.public":"Auf der \xF6ffentlichen Seite","editor.step.public.default":"Standard \u2014 nur Eingabe-Schritte","editor.step.public.show":"Anzeigen","editor.step.public.hide":"Ausblenden","editor.step.template":"Seitenvorlage (optional)","editor.step.template.none":"\u2014 keine \u2014","editor.step.template.hint":"Mit Vorlage erscheint ihr Inhalt oberhalb der Felder.","editor.step.title":"\xDCberschrift","editor.step.titlePublic":"\xDCberschrift (auf der \xF6ffentlichen Seite)","editor.step.description":"Beschreibung","editor.step.sensitive":"Heikle Felder freigeben (optional)","editor.step.sensitive.hint":"Kontext-Schl\xFCssel, mit Komma getrennt \u2014 etwa \xABp_iban, p_ahv_nummer\xBB. Ohne Freigabe bleiben heikle Werte auf der \xF6ffentlichen Seite leer, auch wenn die Seitenvorlage einen Platzhalter darauf hat. Gilt nur f\xFCr diesen Schritt.","editor.step.back":"Ein Schritt zur\xFCck erlaubt","editor.step.back.hint":"F\xFChrt zum zuletzt besuchten interaktiven Schritt. Bereits Geschehenes, etwa eine versendete Mail, wird nicht r\xFCckg\xE4ngig gemacht.","editor.step.issues":"Hinweise zu diesem Schritt","editor.fields.title":"Eingabefelder","editor.fields.add":"+ Feld","editor.fields.name":"Name","editor.fields.label":"Label","editor.fields.type":"Typ","editor.fields.remove":"Feld {name} entfernen","editor.fields.type.text":"Text","editor.fields.type.boolean":"Ja/Nein","editor.fields.type.file":"Datei","editor.fields.type.display":"Nur anzeigen","editor.fields.display.hint":"Zeigt den Kontextwert {{{name}}} und nimmt keine Eingabe an.","editor.fields.handler":"Pr\xFCfung","editor.fields.handler.none":"\u2014 Pr\xFCfung w\xE4hlen \u2014","editor.fields.handler.missing":"Ohne Pr\xFCfung wird jede hochgeladene Datei abgelehnt.","editor.fields.handler.empty":"Die Host-App bietet keine Datei-Pr\xFCfungen an.","editor.fields.new.label":"Feld","editor.fields.required":"Pflichtfeld","editor.fields.required.hint.boolean":"Ohne Haken geht es nicht weiter.","editor.fields.required.hint":"Leer geht es nicht weiter.","editor.action":"Aktion","editor.action.none":"\u2014 Aktion w\xE4hlen \u2014","editor.action.empty":"Keine Aktionen verf\xFCgbar.","editor.action.templateInline":"\u2014 eigenes (inline) \u2014","editor.action.templateOverrides":"Die Vorlage \xFCberschreibt Betreff und Inhalt beim Versand.","editor.action.yes":"Ja","editor.timer.wait":"Wartezeit","editor.timer.unit":"Einheit","editor.timer.minutes":"Minuten","editor.timer.hours":"Stunden","editor.timer.days":"Tage","editor.workflow.target":"Workflow","editor.workflow.none":"\u2014 Workflow w\xE4hlen \u2014","editor.workflow.wait":"Auf Abschluss warten","editor.workflow.inputs":"Startkontext","editor.workflow.inputs.none":"Dieser Ablauf verlangt keinen Startkontext. Er erh\xE4lt den ganzen \xF6ffentlichen Kontext.","editor.workflow.inputs.hint":"Der Ablauf erh\xE4lt den ganzen \xF6ffentlichen Kontext; hier zugeordnete Werte gehen vor.","editor.workflow.inputs.required":"Pflicht","editor.workflow.inputs.unset":"\u2014 nicht zugeordnet \u2014","editor.workflow.inputs.custom":"Eigener Wert \u2026","editor.workflow.inputs.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.workflow.inputs.inherited":"Wird aus {{{name}}} \xFCbernommen.","editor.workflow.inputs.missing":"Pflichtfeld: bitte zuordnen.","editor.api.endpoint":"Endpunkt","editor.api.endpoint.none":"Endpunkt w\xE4hlen \u2026","editor.api.endpoint.empty":"Noch keine Endpunkte. Ein Admin legt sie unter \xABDatenquellen\xBB \u2192 \xABEndpunkte\xBB an.","editor.api.endpoint.info":"{method} {path} \xB7 {connection}","editor.api.endpoint.unknown":"Den Endpunkt \xAB{name}\xBB gibt es nicht (mehr).","editor.api.params":"Pfad-Parameter","editor.api.query":"Query-Parameter","editor.api.query.hint":"Leere Werte werden nicht angeh\xE4ngt.","editor.api.query.add":"+ Parameter","editor.api.query.key":"Name","editor.api.query.remove":"Parameter entfernen","editor.api.payload":"Payload","editor.api.payload.none":"Dieser Endpunkt sendet keinen Payload.","editor.api.payload.hint":"Leere optionale Felder, Objekte und Listen werden nicht gesendet. Pflichtfelder sind markiert.","editor.api.required":"Pflicht","editor.api.unset":"\u2014 nicht zugeordnet \u2014","editor.api.custom":"Eigener Wert \u2026","editor.api.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.api.missing":"Pflichtfeld: bitte zuordnen.","editor.api.array.fixed":"Feste Eintr\xE4ge","editor.api.array.each":"Aus Liste","editor.api.array.whole":"Ganze Variable","editor.api.array.mode":"Belegung der Liste {name}","editor.api.array.source":"Liste aus dem Kontext","editor.api.array.entry":"Eintrag {n}","editor.api.array.add":"+ Eintrag","editor.api.array.remove":"Eintrag entfernen","editor.api.array.itemHint":"Je Element: {{item}} oder {{item.feld}}.","editor.api.array.element":"Je Element","editor.api.preview":"Vorschau des Payloads","editor.api.preview.hint":"Werte als Platzhalter; was zur Laufzeit leer ist, f\xE4llt weg. Bei \xABAus Liste\xBB steht ein Element.","editor.api.as":"Ergebnis-Variable","editor.api.asHint":"Ergebnis in {vars}.","editor.api.unknownFields":"Zugeordnet, aber nicht im Schema (wird nicht gesendet): {paths}.","editor.workflow.wait.hint":"Ohne H\xE4kchen l\xE4uft dieser Ablauf sofort weiter; mit H\xE4kchen wartet er auf das Ergebnis.","editor.data.table":"Tabelle","editor.data.table.none":"\u2014 Tabelle w\xE4hlen \u2014","editor.data.table.writeHint":"Nur Tabellen, die die Host-App zum Schreiben freigegeben hat.","editor.data.table.empty":"Die Host-App hat keine Tabellen freigegeben.","editor.data.id":"Datensatz-ID (z. B. {{antrag_id}})","editor.data.field":"Feld","editor.data.field.none":"\u2014 Feld w\xE4hlen \u2014","editor.data.fields":"Weitere Felder (nur anzeigen)","editor.data.fields.first":"Erst eine Tabelle w\xE4hlen.","editor.data.fields.hint":"Im Kontext als {vars}.","editor.data.as":"Ergebnis-Variable","editor.data.check.asHint":"Ergibt {{{as}}} und {{{as}}Found}, damit der Ablauf auch auf \xABnicht gefunden\xBB verzweigen kann.","editor.data.write.values":"Zu schreibende Felder","editor.data.write.value":"Wert","editor.data.write.valuePlaceholder":"Wert, {{platzhalter}} oder {{now}}","editor.data.write.conditional":"nur unter einer Bedingung","editor.data.write.when":"Nur wenn","editor.data.write.else":"Sonst","editor.data.write.elsePlaceholder":"leer lassen = Spalte unver\xE4ndert","editor.data.write.elseHint":"Leer lassen heisst: Die Spalte bleibt, wie sie ist. Um sie auf leer zu setzen, einen leeren Wert ausdr\xFCcklich eintragen, etwa ''.","editor.data.write.timeHint":"Zeitwerte: {{now}} Datum, {{now.datetime}} Zeitpunkt, {{now.year}} Jahr. Geschrieben wird immer genau ein Datensatz.","editor.data.write.create":"Datensatz anlegen, wenn es ihn noch nicht gibt","editor.data.write.createHint":"Ohne H\xE4kchen \xE4ndert der Schritt nur einen bestehenden Datensatz. Mit H\xE4kchen legt er ihn an, falls er fehlt.","editor.data.write.asHint":"Ergibt {{{as}}} und {{{as}}Count}. \xABNichts geschrieben\xBB ist ein Ergebnis, kein Fehler.","editor.otp.table.hint":"In dieser Tabelle wird die Eingabe gesucht.","editor.otp.field":"Suchfeld","editor.otp.field.hint":"Wird mit der Eingabe verglichen, z. B. E-Mail oder Mitgliedernummer.","editor.otp.emailField":"E-Mail-Feld","editor.otp.emailField.hint":"An diese Adresse geht der Code.","editor.otp.inputLabel":"Beschriftung des Eingabefelds","editor.otp.template":"E-Mail-Vorlage","editor.otp.template.none":"\u2014 Standardtext \u2014","editor.otp.template.hint":"In der Vorlage steht der Code als {{otpCode}}, die G\xFCltigkeit als {{otpMinutes}}.","editor.otp.minutes":"G\xFCltigkeit (Minuten)","editor.otp.neutral":"Gibt es keinen passenden Datensatz, geht keine Mail hinaus; die Person sieht trotzdem die Code-Eingabe. So l\xE4sst sich nicht ausprobieren, welche Angaben es gibt.","editor.otp.verify.request":"Pr\xFCft den Code aus \xAB{name}\xBB.","editor.otp.verify.noRequest":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","editor.otp.verify.asHint":"Ergibt {{{as}}} (ID des Datensatzes) und {{{as}}Verified}. Die weiteren Felder erscheinen als {vars}.","editor.otp.attempts":"Versuche je Code","otp.default.requestTitle":"Best\xE4tigung","otp.default.requestDescription":"Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.","otp.default.identifierLabel":"E-Mail-Adresse","otp.default.sendLabel":"Code senden","otp.default.verifyTitle":"Code eingeben","otp.default.verifyDescription":"Bitte den Code aus der E-Mail eingeben.","otp.default.codeLabel":"Code","otp.default.confirmLabel":"Best\xE4tigen","otp.default.renewLabel":"Neuen Code anfordern","editor.transitions.titleInteractive":"\xDCberg\xE4nge \u2014 was passiert nach dem Absenden?","editor.transitions.title":"\xDCberg\xE4nge \u2014 was passiert danach?","editor.transitions.add":"+ \xDCbergang","editor.transitions.id":"\xFCbergang_{n}","editor.transitions.hint":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft.","editor.transitions.hintInteractive":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft. Jedes Ereignis erscheint als Knopf.","editor.transitions.empty":"Noch keine \xDCberg\xE4nge \u2013 ohne \xDCbergang endet der Ablauf hier.","editor.transitions.on":"bei","editor.transitions.event":"Ereignis","editor.transitions.button":"Knopf","editor.transitions.skipRequired":"ohne Pflichtpr\xFCfung","editor.transitions.skipRequired.title":"Dieser Knopf geht auch mit leeren Pflichtfeldern weiter, etwa \xABAbbrechen\xBB.","editor.transitions.elseGoto":"Sonst \u2192 gehe zu","editor.transitions.goto":"\u2192 gehe zu","editor.transitions.target":"Ziel","editor.transitions.target.none":"\u2014 Ziel w\xE4hlen \u2014","editor.transitions.unconditional":"bedingungslos","editor.transitions.addCondition":"Bedingung\u2026","editor.transitions.remove":"\xDCbergang entfernen","editor.transitions.mode":"Eingabeart der Bedingung","editor.transitions.mode.assistant":"Assistent","editor.transitions.mode.raw":"Erweitert","editor.transitions.if":"Wenn","editor.transitions.field":"Feld","editor.transitions.op":"Vergleich","editor.transitions.value":"Wert","editor.transitions.expression":"Ausdruck","editor.transitions.valueHint":"Zahlen gelten als Zahl, \xABja\xBB, \xABwahr\xBB, \xABtrue\xBB als wahr, alles andere als Text.","editor.transitions.preview":"So sieht die Person den Schritt:","editor.transitions.op.==":"ist","editor.transitions.op.!=":"ist nicht","editor.transitions.op.>":"gr\xF6\xDFer als","editor.transitions.op.<":"kleiner als","editor.transitions.op.>=":"gr\xF6\xDFer/gleich","editor.transitions.op.<=":"kleiner/gleich","editor.add.title":"Schritt hinzuf\xFCgen","editor.add.otp":"Best\xE4tigungscode","editor.json.label":"Definition","editor.json.hint":"\xC4nderungen im JSON werden erst nach der \xDCbernahme in die visuelle Ansicht wirksam. \xABSpeichern\xBB speichert hier den Text.","editor.json.apply":"Zur visuellen Ansicht \xFCbernehmen","validation.id_missing":"Bitte eine ID f\xFCr den Workflow angeben.","validation.start_step_missing":"Der Start-Schritt fehlt.","validation.target_unknown":"Ein \xDCbergang zeigt auf einen Schritt, den es nicht gibt.","validation.interactive_without_event":"Ein interaktiver Schritt braucht mindestens einen \xDCbergang mit Knopf.","validation.action_missing":"Keine Aktion gew\xE4hlt.","validation.action_unknown":"Diese Aktion ist nicht verf\xFCgbar.","validation.file_without_handler":"Ein Datei-Feld hat keine Pr\xFCfung.","validation.otp_table_missing":"Keine Tabelle gew\xE4hlt.","validation.otp_field_missing":"Suchfeld oder E-Mail-Feld fehlt.","validation.otp_request_missing":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","validation.api_endpoint_missing":"Kein oder ein unbekannter Endpunkt gew\xE4hlt.","validation.api_param_missing":"Ein Pfad-Parameter hat keinen Wert.","validation.api_required_unmapped":"Ein Pflichtfeld des Payloads ist nicht zugeordnet.","validation.api_unknown_field":"Zugeordnete Felder, die das Schema nicht kennt.","validation.workflow_input_missing":"Ein Pflichtfeld des Startkontexts ist weder zugeordnet noch als Variable vorhanden.","editor.newTitle":"Neuer Workflow","editor.message.idTaken":"Die ID \xAB{id}\xBB ist schon vergeben.","editor.message.stale":"Nicht gespeichert: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.stale.title":"Workflow inzwischen ge\xE4ndert","editor.stale.text":"Jemand hat diesen Workflow ge\xE4ndert, seit du ihn ge\xF6ffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.","editor.stale.overwrite":"Trotzdem speichern","editor.discard":"Entwurf verwerfen","editor.discard.title":"Entwurf v{version} verwerfen?","editor.discard.text.active":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Neue Durchl\xE4ufe starten weiterhin mit v{active}.","editor.discard.text.off":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Der Workflow bleibt ausgeschaltet.","editor.discard.done":"Entwurf v{version} verworfen. Offen ist jetzt v{current}.","editor.discard.gone":"Entwurf v{version} ist schon verworfen. Offen ist jetzt v{current}.","editor.discard.stale":"Nicht verworfen: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.catalogs.failed":"Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.","step.kind.approval":"Freigabe","step.kind.approval.description":"Wartet, bis eine Person mit der Rolle entscheidet.","editor.approval.role":"Rolle","editor.approval.role.hint":"Wer sie hat, entscheidet. Ein Formular muss vorangehen; Ablehnen beendet den Ablauf.","editor.approval.dueDays":"Frist in Tagen (optional)","editor.approval.dueDays.hint":"Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.","editor.order.up":"{name} nach oben","editor.order.down":"{name} nach unten","editor.order.field":"Feld {name}","editor.order.transition":"\xDCbergang {n}","editor.fields.sensitive":"Heikles Feld","editor.fields.sensitive.hint":"Die API gibt den Wert nicht aus.","editor.fields.options":"Beschriftungen: {list}","editor.fields.options.hint":"Sie benennen gespeicherte Werte und ergeben keine Auswahlliste. \xC4ndern in der JSON-Ansicht.","editor.fields.options.position":"Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. F\xFCr andere Werte braucht es \xABvalue\xBB und \xABlabel\xBB.","editor.timer.until":"Wartet bis \xAB{until}\xBB. Eine Wartezeit ersetzt diesen Ausdruck.","editor.html.failed":"Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext l\xE4sst sich trotzdem bearbeiten."};var on={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var sn={...on,"html.toolbar":"Formatierung","html.bold":"Fett","html.italic":"Kursiv","html.underline":"Unterstrichen","html.strike":"Durchgestrichen","html.bulletList":"\u2022 Liste","html.orderedList":"1. Liste","html.quote":"Zitat","html.alignLeft":"Linksb\xFCndig","html.alignCenter":"Zentriert","html.alignRight":"Rechtsb\xFCndig","html.link":"Link","html.undo":"R\xFCckg\xE4ngig","html.redo":"Wiederholen","html.clear":"Formatierung entfernen","html.placeholder":"Platzhalter","html.placeholder.choose":"Platzhalter\u2026","html.placeholder.custom":"eigener Platzhalter","html.placeholder.insert":"einf\xFCgen","html.image":"Bild","html.imageUrl":"Bild-URL","html.button":"Button","html.rule":"Trenner","html.columns":"2 Spalten","html.table":"Tabelle","html.rowAdd":"Zeile +","html.rowDelete":"Zeile \u2212","html.colAdd":"Spalte +","html.colDelete":"Spalte \u2212","html.headerRow":"Kopfzeile","html.tableDelete":"Tabelle entfernen","html.source":"HTML","html.preview":"Vorschau","html.previewTitle":"Vorschau mit Beispielwerten","html.sample":"[Beispielwert {name}]","html.unlink":"Link entfernen","html.url":"Adresse","html.urlInvalid":"Bitte eine Adresse mit https:// (bei Links auch mailto:) oder einen Platzhalter angeben.","html.text":"Text","html.apply":"\xDCbernehmen","templates.label":"Vorlagen","templates.type":"Art der Vorlage","templates.type.email":"E-Mail","templates.type.page":"Seite","templates.new":"+ Vorlage","templates.empty":"Noch keine Vorlagen.","templates.none":"W\xE4hle links eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an.","templates.newTitle":"Neue Vorlage","templates.formLabel":"Vorlage {id}","templates.id":"ID","templates.id.placeholder":"antrag-ok","templates.id.fixed":"Die ID bleibt nach dem ersten Speichern fest.","templates.name":"Name","templates.subject":"Betreff","templates.body":"Inhalt","templates.bodyPage":"Seiteninhalt","templates.hint":"Platzhalter-Vorschl\xE4ge kommen aus den Abl\xE4ufen, die diese Vorlage verwenden. Tabellen tragen Rahmen und Abst\xE4nde direkt im HTML und Spaltenbreiten in Prozent, damit sie auch in E-Mail-Programmen halten.","templates.previewSubject":"Betreff: {subject}","templates.usage":"Verwendet in {n} Schritt(en):","templates.usage.none":"Wird derzeit von keinem Workflow verwendet.","templates.usage.loading":"Verwendung wird geladen \u2026","templates.usage.failed":"Wo die Vorlage verwendet wird, liess sich nicht laden.","templates.saved":"Gespeichert: {id}.","templates.deleted":"Gel\xF6scht: {id}.","templates.idMissing":"Bitte eine ID angeben.","templates.idTaken":"Diese ID gibt es schon.","templates.idInvalid":"Die ID besteht aus Buchstaben, Ziffern, _, . und - (h\xF6chstens 64 Zeichen).","templates.delete.title":"Vorlage {id} l\xF6schen?","templates.delete.text":"Die Vorlage wird endg\xFCltig gel\xF6scht.","templates.delete.textUsed":"Die Vorlage wird noch von {n} Schritt(en) verwendet; das L\xF6schen wird deshalb abgelehnt.","templates.delete.textUnknown":"Wo die Vorlage verwendet wird, ist nicht bekannt. Verwendet sie noch ein Schritt, wird das L\xF6schen abgelehnt; sonst wird sie endg\xFCltig gel\xF6scht.","templates.stale.title":"Vorlage inzwischen ge\xE4ndert","templates.stale.text":"Jemand hat diese Vorlage ge\xE4ndert oder gel\xF6scht, seit du sie ge\xF6ffnet hast. Speicherst du trotzdem, ersetzt deine Fassung die andere. Um die andere zu sehen, brich ab und w\xE4hle die Vorlage in der Liste nochmals.","templates.stale.overwrite":"Trotzdem speichern","templates.switch.text":"Die \xC4nderungen an dieser Vorlage sind noch nicht gespeichert."};var an={...sn,"templates.none":"W\xE4hle eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an."};var qt={...an,...rn,"nav.backToWorkflows":"\u2190 Alle Workflows"};var ln=(t,e,n)=>{let i=new Map;for(let r=e;r<=n;r++)i.set(t[r],r);return i},dn=oe(class extends H{constructor(t){if(super(t),t.type!==W.CHILD)throw Error("repeat() can only be used in text expressions")}dt(t,e,n){let i;n===void 0?n=e:e!==void 0&&(i=e);let r=[],o=[],s=0;for(let a of t)r[s]=i?i(a,s):s,o[s]=n(a,s),s++;return{values:o,keys:r}}render(t,e,n){return this.dt(t,e,n).values}update(t,[e,n,i]){let r=gi(t),{values:o,keys:s}=this.dt(e,n,i);if(!Array.isArray(r))return this.ut=s,o;let a=this.ut??=[],l=[],p,c,d=0,m=r.length-1,u=0,f=o.length-1;for(;d<=m&&u<=f;)if(r[d]===null)d++;else if(r[m]===null)m--;else if(a[d]===s[u])l[u]=B(r[d],o[u]),d++,u++;else if(a[m]===s[f])l[f]=B(r[m],o[f]),m--,f--;else if(a[d]===s[f])l[f]=B(r[d],o[f]),se(t,l[f+1],r[d]),d++,f--;else if(a[m]===s[u])l[u]=B(r[m],o[u]),se(t,r[d],r[m]),m--,u++;else if(p===void 0&&(p=ln(s,u,f),c=ln(a,d,m)),p.has(a[d]))if(p.has(a[m])){let b=c.get(s[u]),y=b!==void 0?r[b]:null;if(y===null){let v=se(t,r[d]);B(v,o[u]),l[u]=v}else l[u]=B(y,o[u]),se(t,r[d],y),r[b]=null;u++}else Ke(r[m]),m--;else Ke(r[d]),d++;for(;u<=f;){let b=se(t,l[f+1]);B(b,o[u]),l[u++]=b}for(;d<=m;){let b=r[d++];b!==null&&Ke(b)}return this.ut=s,ae(t,l),_}});function cn(t){let{store:e,t:n}=t,{model:i}=e,r=new Set(e.unreachable),o=a=>{let l=be(i.steps.find(d=>d.name===a)),p=e.errors.filter(d=>d.step===a).map(d=>d.message),c=[n(`step.kind.${l}`)+(a===i.startStep?` \xB7 ${n("editor.steps.start")}`:""),...r.has(a)?[n("editor.steps.unreachable")]:[]];return h`<li part="item" data-step=${a}>
      <div class="step" data-kind=${l}>
        <button
          type="button"
          class="link open"
          part="link"
          aria-current=${e.selected===a?"true":g}
          @click=${()=>e.select(a)}
        >
          <span class="dot" aria-hidden="true"></span>${a}
        </button>
        ${t.remove(n("editor.steps.delete",{name:a}),()=>e.remove(a),"steps-title")}
      </div>
      <span class="hint" part="hint">${c.join(" \xB7 ")}</span>
      ${p.map(d=>h`<span class="error" part="error">${d}</span>`)}
    </li>`},s=(a,l)=>e.update(p=>({...p,inputs:p.inputs.map((c,d)=>d===a?{...c,...l}:c)}));return h`<section class="block" aria-labelledby="steps-title">
      <h3 id="steps-title" part="subtitle" tabindex="-1">${n("editor.steps.title")}</h3>
      ${i.steps.length===0?t.hint(n("editor.flow.empty")):h`<ul part="list">
                ${dn(e.order,a=>a,o)}
              </ul>
              ${t.select({id:"start-step",label:n("editor.startStep"),value:i.startStep,options:i.steps.map(a=>({value:a.name,label:a.name})),set:a=>e.update(l=>({...l,startStep:a}))})}`}
    </section>
    <section class="block" aria-labelledby="inputs-title">
      <h3 id="inputs-title" part="subtitle">${n("editor.inputs.title")}</h3>
      ${i.inputs.length===0?t.hint(n("editor.inputs.empty")):g}
      ${i.inputs.map((a,l)=>h`<div class="box" part="group" data-input=${l}>
            ${t.text({id:`input-${l}-name`,label:n("editor.inputs.name"),value:a.name,mono:!0,set:p=>s(l,{name:p})})}
            ${t.text({id:`input-${l}-label`,label:n("editor.inputs.label"),value:a.label,set:p=>s(l,{label:p})})}
            ${t.text({id:`input-${l}-example`,label:n("editor.inputs.example"),value:a.beispiel,set:p=>s(l,{beispiel:p})})}
            <div class="head">
              ${t.check({id:`input-${l}-required`,label:n("editor.inputs.required"),checked:a.required,set:p=>s(l,{required:p})})}
              ${t.remove(n("editor.inputs.remove",{name:a.name}),()=>e.update(p=>({...p,inputs:p.inputs.filter((c,d)=>d!==l)})),"input-add")}
            </div>
          </div>`)}
      ${t.add("input-add",n("editor.inputs.add"),()=>e.update(a=>({...a,inputs:[...a.inputs,{name:"",label:"",required:!0,beispiel:""}]})),`input-${i.inputs.length}-name`)}
    </section>
    <section class="block" aria-labelledby="vars-title">
      <h3 id="vars-title" part="subtitle">${n("editor.vars.title")}</h3>
      ${e.variables.length===0?t.hint(n("editor.vars.empty")):h`<ul class="vars" part="variables">
              ${e.variables.map(a=>h`<li>
                    <span class="mono">${z(a.name)}</span>
                    <span class="hint" part="hint"
                      >${n(`editor.vars.origin.${a.origin.kind}`,a.origin.kind==="input"?{}:{step:a.origin.step})}</span
                    >
                  </li>`)}
            </ul>`}
    </section>`}var fr=t=>typeof t=="string"?t:"",hr=t=>typeof t=="string"||typeof t=="number"||typeof t=="boolean";function un(t){return Array.isArray(t)?t.flatMap((e,n)=>{if(typeof e=="string")return[{value:String(n),label:e}];let{value:i,label:r}=e??{};return hr(i)?[{value:String(i),label:fr(r)||String(i)}]:[]}):t&&typeof t=="object"?Object.entries(t).flatMap(([e,n])=>typeof n=="string"?[{value:e,label:n}]:[]):[]}function zt(t,e,n,i,r){return t.select({id:"entity",label:t.t("editor.data.table"),hint:n.length===0?t.t("editor.data.table.empty"):r,value:S(e.config.entity),none:t.t("editor.data.table.none"),options:Oe(n),set:o=>t.store.updateStep(e.name,s=>{let a=Object.fromEntries(Object.entries(s.config).filter(([l])=>l!=="entity"&&!i.includes(l)));return{...s,config:o===""?a:{...a,entity:o}}})})}function Ne(t,e,n,i,r={}){return t.text({id:n,label:t.t(i),value:S(e.config[n]),mono:!0,...r,set:o=>t.store.setConfig(e,n,o)})}function Ut(t,e,n,i,r,o){return t.select({id:i,label:t.t(r),hint:o,value:S(e.config[i]),none:t.t("editor.data.field.none"),options:Oe(n?.fields??[]),disabled:n===void 0,set:s=>t.store.setConfig(e,i,s)})}function pn(t,e,n){let i=Bt(e.config.fields),r=n?.fields.map(s=>s.name)??[],o=[...r,...i.filter(s=>!r.includes(s))];return h`<fieldset class="wide" part="group">
    <legend class="field-label" part="field-label">${t.t("editor.data.fields")}</legend>
    ${o.length===0?t.hint(t.t("editor.data.fields.first")):h`<div class="checks">
            ${o.map(s=>t.check({id:`fields-${s}`,label:n?.fields.find(a=>a.name===s)?.label??s,checked:i.includes(s),set:a=>t.store.setConfig(e,"fields",o.filter(l=>l===s?a:i.includes(l)))}))}
          </div>`}
  </fieldset>`}var fn=(t,e)=>Bt(t.config.fields).map(n=>z(`${e}_${n}`)).join(", ");function hn(t,e){let{models:n}=t.store.catalogs,i=n.find(s=>s.name===e.config.entity),r=S(e.config.as)||"checkedValue",o=fn(e,r);return h`${zt(t,e,n,["field","fields"])}
  ${Ne(t,e,"id","editor.data.id")}
  ${Ut(t,e,i,"field","editor.data.field")}
  ${Ne(t,e,"as","editor.data.as",{placeholder:"checkedValue",hint:t.t("editor.data.check.asHint",{as:r})})}
  ${pn(t,e,i)}
  ${o===""?g:t.hint(t.t("editor.data.fields.hint",{vars:o}))}`}function mn(t,e){let{store:n,t:i}=t,{writableModels:r}=n.catalogs,o=r.find(c=>c.name===e.config.entity)?.fields.filter(c=>c.writable)??[],s=te(e.config.values),a=[...o.map(c=>c.name),...Object.keys(s).filter(c=>!o.some(d=>d.name===c))],l=(c,d)=>{let{[c]:m,...u}=s,f=d===void 0?u:{...s,[c]:d};n.setConfig(e,"values",Object.keys(f).length>0?f:void 0)},p=c=>{let d=o.find($=>$.name===c)?.label??c,m=c in s,u=s[c],f=u!==null&&typeof u=="object"?te(u):null,b=$=>l(c,{...f,...$}),y=f!==null&&"wenn"in f,v=S(f===null?u:f.wert);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${d}
      data-column=${c}
    >
      ${t.check({id:`write-${c}`,label:d===c?c:`${d} (${c})`,checked:m,wide:!0,set:$=>l(c,$?"":void 0)})}
      ${m?h`${t.text({id:`write-${c}-value`,label:i("editor.data.write.value"),placeholder:i("editor.data.write.valuePlaceholder"),value:v,set:$=>f===null?l(c,$):b({wert:$})})}
            ${t.check({id:`write-${c}-conditional`,label:i("editor.data.write.conditional"),checked:y,set:$=>l(c,$?{wert:v,wenn:""}:v)})}
            ${y?h`${t.text({id:`write-${c}-when`,label:i("editor.data.write.when"),mono:!0,placeholder:"context['x'] == 'y'",value:S(f.wenn),set:$=>b({wenn:$})})}
                  ${t.text({id:`write-${c}-else`,label:i("editor.data.write.else"),hint:i("editor.data.write.elseHint"),placeholder:i("editor.data.write.elsePlaceholder"),value:S(f.sonst),set:$=>{let{sonst:P,...I}=f;l(c,$===""?I:{...I,sonst:$})}})}`:g}`:g}
    </div>`};return h`${zt(t,e,r,["values"],i("editor.data.table.writeHint"))}
    ${Ne(t,e,"id","editor.data.id")}
    <fieldset class="wide" part="group">
      <legend class="field-label" part="field-label">${i("editor.data.write.values")}</legend>
      ${a.length===0?t.hint(i("editor.data.fields.first")):h`${a.map(p)} ${t.hint(i("editor.data.write.timeHint"))}`}
    </fieldset>
    ${t.check({id:"anlegen",label:i("editor.data.write.create"),hint:i("editor.data.write.createHint"),checked:e.config.anlegen===!0,set:c=>n.setConfig(e,"anlegen",c)})}
    ${Ne(t,e,"as","editor.data.as",{placeholder:"written",hint:i("editor.data.write.asHint",{as:S(e.config.as)||"written"})})}`}function gn(t,e,n,i,r,o){return t.text({id:n,label:t.t(i),type:"number",min:1,...o===void 0?{}:{max:o},value:S(e.config[n]),placeholder:String(r),set:s=>{let a=Math.min(Math.round(Number(s)),o??1/0);t.store.setConfig(e,n,a>0?a:void 0)}})}function bn(t,e){let{store:n,t:i}=t,{models:r,templates:o}=n.catalogs,s=r.find(l=>l.name===e.config.entity),a=e.fields.find(l=>l.name===C.identifierField);return h`${zt(t,e,r,["field","emailField"],i("editor.otp.table.hint"))}
  ${t.text({id:"otp-label",label:i("editor.otp.inputLabel"),value:a?.label??"",set:l=>n.updateStep(e.name,p=>({...p,fields:[{type:"text",...a,name:C.identifierField,label:l},...p.fields.filter(c=>c.name!==C.identifierField)]}))})}
  ${Ut(t,e,s,"field","editor.otp.field",i("editor.otp.field.hint"))}
  ${Ut(t,e,s,"emailField","editor.otp.emailField",i("editor.otp.emailField.hint"))}
  ${t.select({id:"templateId",label:i("editor.otp.template"),hint:i("editor.otp.template.hint"),value:S(e.config.templateId),none:i("editor.otp.template.none"),options:K(o.filter(l=>l.type==="email")),set:l=>n.setConfig(e,"templateId",l)})}
  ${gn(t,e,"validMinutes","editor.otp.minutes",10,1440)}
  ${t.hint(i("editor.otp.neutral"))}`}function vn(t,e){let{store:n,t:i}=t,r=n.model.steps.find(a=>a.action==="otp_request"),o=n.catalogs.models.find(a=>a.name===r?.config.entity),s=S(e.config.as)||"bestaetigt";return h`${t.hint(r===void 0?i("editor.otp.verify.noRequest"):i("editor.otp.verify.request",{name:r.name}))}
  ${Ne(t,e,"as","editor.data.as",{placeholder:"bestaetigt",hint:i("editor.otp.verify.asHint",{as:s,vars:fn(e,s)||"\u2013"})})}
  ${gn(t,e,"maxAttempts","editor.otp.attempts",5)} ${pn(t,e,o)}`}var V="__custom__";function G(t,e,n){let{store:i,t:r}=t,o=`${e.name}|${n.id}`,s=S(me(n.value)?n.value.value:n.value),a=Ji(s),l=i.choice(o)===V?V:s.trim()===""?"":a!==null&&n.variables.includes(a)?a:V,p=n.custom!==!1;return t.select({id:n.id,label:n.label,hint:n.hint,error:n.error,wide:n.wide??!1,value:l,none:r("editor.api.unset"),options:[...n.variables.map(c=>({value:c,label:z(c)})),...p||l===V?[{value:V,label:p?r("editor.api.custom"):s}]:[]],set:c=>{i.setChoice(o,c===V?V:void 0),c!==V&&n.set(c===""?"":z(c))},after:l===V&&p?h`<input
            id="${n.id}-custom"
            part="input"
            class="mono"
            autocomplete="off"
            aria-label="${n.label}: ${r("editor.api.custom")}"
            placeholder=${r("editor.api.customPlaceholder")}
            ?readonly=${t.readOnly}
            .value=${s}
            @input=${c=>n.set(c.target.value)}
          />`:g})}function yn(t,e){let{store:n,t:i}=t,{definitions:r}=n.catalogs,o=S(e.config.workflowId),s=Ee(r.find(d=>d.id===o))??[],a=Vt(e.config),l=n.variablesBefore(e),p=d=>{let m=Ee(r.find(f=>f.id===d)),u=Object.entries(a).filter(([f])=>d!==""&&(m===void 0||m.some(b=>b.name===f)));n.updateStep(e.name,f=>{let{workflowId:b,inputs:y,...v}=f.config;return{...f,config:{...v,...d===""?{}:{workflowId:d},...u.length>0?{inputs:Object.fromEntries(u)}:{}}}})},c=(d,m)=>{let{[d]:u,...f}=a,b=m.trim()===""?f:{...a,[d]:m};n.setConfig(e,"inputs",Object.keys(b).length>0?b:void 0)};return h`${t.select({id:"workflowId",label:i("editor.workflow.target"),value:o,none:i("editor.workflow.none"),options:K(r.filter(d=>d.id!==n.model.id)),set:p})}
  ${t.check({id:"waitForCompletion",label:i("editor.workflow.wait"),hint:i("editor.workflow.wait.hint"),checked:e.config.waitForCompletion===!0,set:d=>n.setConfig(e,"waitForCompletion",d)})}
  ${o===""?g:h`<fieldset class="wide columns" part="group">
          <legend class="field-label" part="field-label">${i("editor.workflow.inputs")}</legend>
          ${t.hint(i(s.length===0?"editor.workflow.inputs.none":"editor.workflow.inputs.hint"))}
          ${s.map(({name:d,label:m,required:u})=>{let f=a[d]===void 0&&l.includes(d);return G(t,e,{id:`inputs-${d}`,label:u?`${m} \xB7 ${i("editor.workflow.inputs.required")}`:m,hint:f?i("editor.workflow.inputs.inherited",{name:d}):null,error:u&&a[d]===void 0&&!f?i("editor.workflow.inputs.missing"):null,value:a[d],variables:l,set:b=>c(d,b)})})}
        </fieldset>`}`}function wn(t,e){let{store:n,t:i}=t,{endpoints:r,complete:o}=n.catalogs,s=S(e.config.endpoint),a=n.endpoint(s),l=n.variablesBefore(e),p=te(e.config.params),c=Object.entries(te(e.config.query)),d=te(e.config.payload),m=ot(a?.requestSchema),u=m===null?null:st(m),f=new Set(u===null?[]:Pe(u,d)),b=u===null?[]:De(u,d),y=S(e.config.as).trim()||"api",v=(k,A)=>n.setConfig(e,k,Object.keys(A).length>0?A:void 0),$=(k,A)=>v("payload",Yi(d,k,A)),P=k=>v("query",Object.fromEntries(k)),I=(k,A,R)=>P(c.map((M,ne)=>ne===k?[A,R]:M)),ie=()=>{let k=c.length+1;for(;c.some(([A])=>A===`param${k}`);)k++;return`param${k}`},Kt=k=>n.updateStep(e.name,A=>{let{params:R,payload:M,endpoint:ne,...We}=A.config;return{...A,config:k===""?We:{...We,endpoint:k}}});return h`${t.select({id:"endpoint",label:i("editor.api.endpoint"),hint:a===void 0?r.length===0&&o?i("editor.api.endpoint.empty"):null:i("editor.api.endpoint.info",{method:a.method,path:a.path,connection:a.connectionName}),error:s!==""&&a===void 0&&o?i("editor.api.endpoint.unknown",{name:s}):null,value:s,none:i("editor.api.endpoint.none"),options:r.map(k=>({value:k.name,label:`${k.label} (${k.name})`})),set:Kt})}
  ${t.text({id:"as",label:i("editor.api.as"),hint:i("editor.api.asHint",{vars:[`${y}Status`,`${y}Ok`,...(a?.responseFields??[]).map(k=>`${y}_${k.name}`)].map(z).join(", ")}),placeholder:"api",mono:!0,value:S(e.config.as),set:k=>n.setConfig(e,"as",k)})}
  ${a===void 0?g:h`${(a.pathParams??[]).length===0?g:h`<fieldset class="wide columns" part="group">
                  <legend class="field-label" part="field-label">${i("editor.api.params")}</legend>
                  ${a.pathParams.map(k=>G(t,e,{id:`params-${k}`,label:`${k} \xB7 ${i("editor.api.required")}`,error:S(p[k]).trim()===""?i("editor.api.missing"):null,value:p[k],variables:l,set:A=>{let{[k]:R,...M}=p;v("params",A.trim()===""?M:{...p,[k]:A})}}))}
                </fieldset>`}
          <fieldset class="wide" part="group">
            <legend class="field-label" part="field-label">${i("editor.api.query")}</legend>
            ${t.hint(i("editor.api.query.hint"))}
            ${c.map(([k,A],R)=>h`<div class="box columns" part="group">
                  ${t.text({id:`query-${R}-name`,label:i("editor.api.query.key"),mono:!0,value:k,set:M=>c.some(([ne],We)=>We!==R&&ne===M)?void 0:I(R,M,A)})}
                  ${G(t,e,{id:`query-${R}`,label:i("editor.transitions.value"),value:A,variables:l,set:M=>I(R,k,M)})}
                  ${t.remove(i("editor.api.query.remove"),()=>P(c.filter((M,ne)=>ne!==R)),"query-add")}
                </div>`)}
            ${t.add("query-add",i("editor.api.query.add"),()=>P([...c,[ie(),""]]),`query-${c.length}-name`)}
          </fieldset>
          <fieldset class="wide columns" part="group">
            <legend class="field-label" part="field-label">${i("editor.api.payload")}</legend>
            ${u===null?t.hint(i("editor.api.payload.none")):h`${t.hint(i("editor.api.payload.hint"))}
                    ${pt(t,e,{node:u,path:[],prefix:"",mapping:d,variables:l,missing:f,set:$})}
                    ${b.length===0?g:t.hint(i("editor.api.unknownFields",{paths:b.join(", ")}))}
                    <details class="wide">
                      <summary>${i("editor.api.preview")}</summary>
                      ${t.hint(i("editor.api.preview.hint"))}
                      <pre class="mono" tabindex="0">
${JSON.stringify(Zi(u,d),null,2)}</pre>
                    </details>`}
          </fieldset>`}`}function pt(t,e,n){let{t:i}=t;return h`${n.node.properties.map(r=>{let o=[...n.path,r.name],s=`payload-${o.join(".")}`,{node:a}=r,l=a.title?`${a.title} (${r.name})`:r.name,p=r.required?`${l} \xB7 ${i("editor.api.required")}`:l,c=n.prefix!==null&&n.missing.has(n.prefix+r.name)?i("editor.api.missing"):null;if(a.type==="object")return h`<fieldset class="wide columns" part="group" data-payload=${o.join(".")}>
        <legend class="field-label" part="field-label">${p}</legend>
        ${a.description?t.hint(a.description):g}
        ${pt(t,e,{...n,node:a,path:o,prefix:n.prefix===null?null:`${n.prefix}${r.name}.`})}
      </fieldset>`;if(a.type==="array")return mr(t,e,n,{field:r,path:o,id:s,label:p,error:c});let d=[a.type==="any"?null:a.type,a.format,a.enumValues?.map(m=>JSON.stringify(m)).join(" | ")].filter(m=>m);return G(t,e,{id:s,label:p,error:c,hint:[d.join(" \xB7 "),a.description].filter(m=>m).join(" \u2014 ")||null,value:Ce(n.mapping,o),variables:n.variables,set:m=>n.set(o,m)})})}`}function mr(t,e,n,{field:i,path:r,id:o,label:s,error:a}){let{store:l,t:p}=t,c=Ce(n.mapping,r),d=i.node.items,m=`${e.name}|${o}-mode`,u=Te(c)?"each":_e(c)?"fixed":typeof c=="string"&&c!==""?"whole":l.choice(m)??"fixed",f=_e(c)?c.items:[],b=v=>{l.setChoice(m,v),n.set(r,v==="each"?{each:""}:v==="fixed"?{items:[{}]}:void 0)},y=[...d?.type==="object"?d.properties.map(v=>`item.${v.name}`):["item"],...n.variables];return h`<fieldset class="wide columns" part="group" data-payload=${r.join(".")}>
    <legend class="field-label" part="field-label">${s}</legend>
    ${t.select({id:`${o}-mode`,label:p("editor.api.array.mode",{name:i.name}),error:a,value:u,options:[{value:"fixed",label:p("editor.api.array.fixed")},{value:"each",label:p("editor.api.array.each")},{value:"whole",label:p("editor.api.array.whole")}],set:b})}
    ${u==="each"?h`${G(t,e,{id:`${o}-each`,label:p("editor.api.array.source"),hint:p("editor.api.array.itemHint"),value:Te(c)?c.each:void 0,variables:n.variables,custom:!1,set:v=>n.set([...r,"each"],v)})}
          ${d===null?g:d.type==="object"?pt(t,e,{...n,node:d,path:[...r,"item"],prefix:null,variables:y}):G(t,e,{id:`${o}-item`,label:p("editor.api.array.element"),value:Ce(n.mapping,[...r,"item"]),variables:y,set:v=>n.set([...r,"item"],v)})}`:u==="whole"?G(t,e,{id:o,label:p("editor.api.array.source"),value:c,variables:n.variables,custom:!1,set:v=>n.set(r,v)}):h`${f.map((v,$)=>{let P=[...r,"items",$],I=p("editor.api.array.entry",{n:$+1});return h`<fieldset class="wide columns" part="group">
                <legend class="field-label" part="field-label">${I}</legend>
                ${d?.type==="object"?pt(t,e,{...n,node:d,path:P,prefix:null}):G(t,e,{id:`${o}-${$}`,label:I,value:Ce(n.mapping,P),variables:n.variables,set:ie=>n.set(P,ie)})}
                ${t.remove(`${p("editor.api.array.remove")}: ${I}`,()=>{let ie=f.filter((Kt,k)=>k!==$);n.set(r,ie.length===0?void 0:{items:ie})},`${o}-add`)}
              </fieldset>`})}
            ${t.add(`${o}-add`,p("editor.api.array.add"),()=>n.set([...r,"items"],[...f,d?.type==="object"?{}:""]),`${o}-${f.length}`)}`}
  </fieldset>`}var gr=["==","!=",">","<",">=","<="];function kn(t,e){let{store:n,t:i}=t,r=e.type==="interactive",o=e.fields.some(u=>u.required===!0&&u.type!=="display"),s=n.model.steps.map(u=>u.name),a=u=>n.updateStep(e.name,f=>({...f,transitions:u(f.transitions)})),l=(u,f)=>a(b=>b.map((y,v)=>v===u?{...y,...f}:y)),p=()=>a(u=>[...u,{to:s.find(f=>f!==e.name)??"",event:r?"submit":null,mode:"else",condition:{field:"",op:"==",value:""},raw:"true",label:""}]),c=(u,f,b)=>{if(b==="raw"){let y=f.condition.field.trim()!=="";l(u,{mode:b,raw:y?he(f.condition):f.raw})}else l(u,{mode:"assistant",condition:Dt(f.raw)})},d=(u,f)=>{if(u.mode==="else")return t.readOnly?t.hint(i("editor.transitions.unconditional")):h`<div class="actions wide" part="actions">
            <button
              type="button"
              part="button"
              data-condition
              @click=${()=>{l(f,{mode:"assistant"}),t.focus(`#t${f}-field`)}}
            >
              ${i("editor.transitions.addCondition")}
            </button>
          </div>`;let b=t.select({id:`t${f}-mode`,label:i("editor.transitions.mode"),value:u.mode,options:[{value:"assistant",label:i("editor.transitions.mode.assistant")},{value:"raw",label:i("editor.transitions.mode.raw")}],set:v=>c(f,u,v)});if(u.mode==="raw")return h`${b}
      ${t.text({id:`t${f}-raw`,label:i("editor.transitions.expression"),value:u.raw,mono:!0,placeholder:"context['x'] == 'y'",set:v=>l(f,{raw:v})})}`;let y=v=>l(f,{condition:{...u.condition,...v}});return h`${b}
      ${t.text({id:`t${f}-field`,label:i("editor.transitions.field"),value:u.condition.field,mono:!0,list:"variables",set:v=>y({field:v})})}
      ${t.select({id:`t${f}-op`,label:i("editor.transitions.op"),value:u.condition.op,options:gr.map(v=>({value:v,label:i(`editor.transitions.op.${v}`)})),set:v=>y({op:v})})}
      ${t.text({id:`t${f}-value`,label:i("editor.transitions.value"),hint:i("editor.transitions.valueHint"),value:u.condition.value,set:v=>y({value:v})})}
      <p class="hint wide" part="hint">
        ${i("editor.transitions.expression")}:
        <output class="mono" data-expression>${he(u.condition)}</output>
      </p>`},m=new Map;for(let u of r?e.transitions:[]){let f=(u.event??"").trim();f!==""&&!m.has(f)&&m.set(f,u.label.trim()||f)}return h`<section class="block" aria-labelledby="transitions-title">
    <h4 id="transitions-title" part="subtitle">
      ${i(r?"editor.transitions.titleInteractive":"editor.transitions.title")}
    </h4>
    ${t.hint(i(e.transitions.length===0?"editor.transitions.empty":r?"editor.transitions.hintInteractive":"editor.transitions.hint"))}
    <datalist id="variables">
      ${n.variables.map(u=>h`<option value=${u.name}></option>`)}
    </datalist>
    ${e.transitions.map((u,f)=>h`<div
          class="box columns"
          part="group"
          role="group"
          aria-label=${i("editor.transitions.id",{n:f+1})}
          data-transition=${u.mode}
        >
          ${r?h`${t.text({id:`t${f}-event`,label:i("editor.transitions.event"),value:u.event??"",mono:!0,placeholder:"submit",set:b=>l(f,{event:b===""?null:b})})}
                ${t.text({id:`t${f}-label`,label:i("editor.transitions.button"),value:u.label,set:b=>l(f,{label:b})})}
                ${o?t.check({id:`t${f}-skip`,label:i("editor.transitions.skipRequired"),hint:i("editor.transitions.skipRequired.title"),checked:u.skipRequired===!0,wide:!0,set:b=>l(f,{skipRequired:b||void 0})}):g}`:g}
          ${d(u,f)}
          <div class="head wide">
            ${t.select({id:`t${f}-to`,label:i(u.mode==="else"?"editor.transitions.elseGoto":"editor.transitions.goto"),error:s.includes(u.to)?null:i("validation.target_unknown"),value:u.to,options:s.map(b=>({value:b,label:b})),...u.to===""?{none:i("editor.transitions.target.none")}:{},set:b=>l(f,{to:b})})}
            <div class="tools">
              ${t.order(b=>`t${b}`,f,e.transitions.length,i("editor.order.transition",{n:f+1}),b=>a(y=>Ie(y,f,b)))}
              ${t.remove(i("editor.transitions.remove"),()=>a(b=>b.filter((y,v)=>v!==f)),"transition-add")}
            </div>
          </div>
        </div>`)}
    ${t.add("transition-add",i("editor.transitions.add"),p,`t${e.transitions.length}-${r?"event":"to"}`)}
    ${m.size===0?g:h`<p class="hint" part="hint" data-buttons>
            ${i("editor.transitions.preview")}
            ${[...m.values()].map(u=>h` <span class="pill">${u}</span>`)}
          </p>`}
  </section>`}var br=["text","boolean","file","display"],vr={60:"minutes",3600:"hours",86400:"days"};function Sn(t,e,n){let{store:i,t:r}=t,o=be(e),s=d=>i.updateStep(e.name,m=>({...m,...d})),a=i.issues.filter(d=>d.step===e.name),l=o==="approval"||Et.includes(o),p=l?[o]:yi,c=()=>{let d=n.draft.name??e.name;if(d!==e.name){let m=i.rename(e.name,d);n.setDraft(m===null?{}:{name:d,nameError:m})}};return h`<h3 id="step-title" part="subtitle" class="kind" data-kind=${o}>
      ${ce(o)} ${e.name}
      <span class="pill" part="pill">${r(`step.kind.${o}`)}</span>
    </h3>
    ${a.length===0?g:h`<ul class="issues" part="issues" aria-label=${r("editor.step.issues")}>
            ${a.map(d=>h`<li class=${d.severity==="error"?"error":"hint"}>${d.message}</li>`)}
          </ul>`}
    <div
      class="columns"
      @focusout=${d=>$n(d)?c():void 0}
      @keydown=${d=>$n(d)&&d.key==="Enter"?c():void 0}
    >
      ${t.text({id:"step-name",label:r("editor.step.name"),hint:r(e.name===i.model.startStep?"editor.step.nameHintStart":"editor.step.nameHint",{name:e.name}),error:n.draft.nameError??null,mono:!0,value:n.draft.name??e.name,set:d=>n.setDraft({name:d})})}
      ${t.select({id:"step-kind",label:r("editor.step.kind"),value:o,disabled:l,options:p.map(d=>({value:d,label:r(`step.kind.${d}`)})),set:d=>i.setKind(e.name,d)})}
      ${o==="approval"?yr(t,e,s):g} ${wr(t,e,s,n)}
      ${kr(t,e,o,s,n)}
    </div>
    ${e.type==="interactive"&&o==="interactive"?Er(t,e,s):g}
    ${kn(t,e)}`}var $n=t=>t.target.id==="step-name";function yr(t,e,n){let{t:i}=t;return h`${t.text({id:"role",label:i("editor.approval.role"),hint:i("editor.approval.role.hint"),value:e.role??"",set:r=>n({role:r})})}
  ${t.text({id:"due-days",label:i("editor.approval.dueDays"),hint:i("editor.approval.dueDays.hint"),type:"number",min:0,max:365,value:S(e.dueDays),set:r=>{let o=Math.round(Number(r));t.store.updateStep(e.name,({dueDays:s,...a})=>r.trim()===""||!Number.isFinite(o)?a:{...a,dueDays:o})}})}`}function wr(t,e,n,i){let{store:r,t:o}=t,s=e.type==="interactive"||e.type==="approval",a=e.publicVisible===null?"default":e.publicVisible?"show":"hide";return h`${t.select({id:"step-public",label:o("editor.step.public"),value:a,options:["default","show","hide"].map(l=>({value:l,label:o(`editor.step.public.${l}`)})),set:l=>n({publicVisible:l==="default"?null:l==="show"})})}
  ${!s&&a!=="show"?g:h`${t.select({id:"step-template",label:o("editor.step.template"),hint:o("editor.step.template.hint"),value:e.pageTemplateId,none:o("editor.step.template.none"),options:K(r.catalogs.templates.filter(l=>l.type==="page")),set:l=>n({pageTemplateId:l})})}
        ${t.text({id:"step-heading",label:o(s?"editor.step.title":"editor.step.titlePublic"),value:e.title,set:l=>n({title:l})})}
        ${t.text({id:"step-sensitive",label:o("editor.step.sensitive"),hint:o("editor.step.sensitive.hint"),mono:!0,value:i.draft.sensitive??e.sensitiveKeys.join(", "),set:l=>{i.setDraft({sensitive:l}),n({sensitiveKeys:l.split(",").map(p=>p.trim()).filter(p=>p!=="")})}})}
        ${t.area({id:"step-description",label:o("editor.step.description"),wide:!0,value:e.description,set:l=>n({description:l})})}`}
  ${e.type==="interactive"?t.check({id:"step-back",label:o("editor.step.back"),hint:o("editor.step.back.hint"),wide:!0,checked:e.backAllowed,set:l=>n({backAllowed:l})}):g}`}function kr(t,e,n,i,r){switch(n){case"timer":return $r(t,e);case"workflow":return yn(t,e);case"data-check":return hn(t,e);case"data-write":return mn(t,e);case"api-call":return wn(t,e);case"otp-request":return bn(t,e);case"otp-verify":return vn(t,e);case"automatic":return Sr(t,e,i,r);default:return g}}function $r(t,e){let{store:n,t:i}=t,r=e.delaySeconds,o=Number(n.choice(`${e.name}|unit`)),s=c=>r!==null&&r>0&&r%c===0,a=o&&(r??0)%o===0?o:s(86400)?86400:s(3600)||!r?3600:60,l=(c,d)=>{n.setChoice(`${e.name}|unit`,String(d)),n.updateStep(e.name,m=>Ui(m,Math.max(0,Math.round(Number.isFinite(c)?c:0))*d))},p=r===null?"":String(Math.round(r/a));return h`${e.until!==void 0&&r===null?t.hint(i("editor.timer.until",{until:e.until})):g}
  ${t.text({id:"timer-amount",label:i("editor.timer.wait"),type:"number",min:0,value:p,set:c=>l(Number(c),a)})}
  ${t.select({id:"timer-unit",label:i("editor.timer.unit"),value:String(a),options:Object.entries(vr).map(([c,d])=>({value:c,label:i(`editor.timer.${d}`)})),disabled:r===null,set:c=>l(Number(p),Number(c))})}`}function Sr(t,e,n,i){let{store:r,t:o}=t,{templates:s,definitions:a,actions:l,complete:p}=r.catalogs,c=l.filter(u=>!ji.includes(u.key)),d=c.find(u=>u.key===e.action),m=S(e.config.templateId)!=="";return h`${t.select({id:"step-action",label:o("editor.action"),hint:c.length===0&&p?o("editor.action.empty"):null,value:e.action??"",none:o("editor.action.none"),options:c.map(u=>({value:u.key,label:u.label})),set:u=>n({action:u===""?null:u,config:{}})})}
  ${(d?.fields??[]).map(({name:u,label:f,type:b})=>{let y=`config-${u}`,v=S(e.config[u]),$=P=>r.setConfig(e,u,P);switch(b){case"boolean":return t.check({id:y,label:f,checked:e.config[u]===!0,wide:!0,set:$});case"html":return m?g:i.htmlField(u,f,v,$);case"textarea":return t.area({id:y,label:f,value:v,wide:!0,set:$});case"template-ref":return t.select({id:y,label:f,hint:v===""?null:o("editor.action.templateOverrides"),value:v,none:o("editor.action.templateInline"),options:K(s.filter(P=>P.type==="email")),set:$});case"workflow-ref":return t.select({id:y,label:f,value:v,none:o("editor.workflow.none"),options:K(a),set:$});default:return m&&u==="subject"?g:t.text({id:y,label:f,value:v,set:$})}})}`}function Er(t,e,n){let{store:i,t:r}=t,{uploadHandlers:o,complete:s}=i.catalogs,a=()=>{let p="feld";for(let c=2;e.fields.some(d=>d.name===p);c++)p=`feld_${c}`;n({fields:[...e.fields,{name:p,label:r("editor.fields.new.label"),type:"text"}]})},l=(p,c)=>{let d=u=>n({fields:e.fields.map((f,b)=>b===c?{...f,...u}:f)}),m=o.find(u=>u.key===p.handler);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${p.label||p.name}
      data-field=${c}
    >
      ${t.text({id:`field-${c}-name`,label:r("editor.fields.name"),mono:!0,value:p.name,set:u=>d({name:u})})}
      ${t.text({id:`field-${c}-label`,label:r("editor.fields.label"),value:p.label,set:u=>d({label:u})})}
      ${t.select({id:`field-${c}-type`,label:r("editor.fields.type"),hint:p.type==="display"?r("editor.fields.display.hint",{name:p.name}):null,value:p.type,options:br.map(u=>({value:u,label:r(`editor.fields.type.${u}`)})),set:u=>d({type:u})})}
      ${p.type==="file"?t.select({id:`field-${c}-handler`,label:r("editor.fields.handler"),hint:m?.description??(s?r(o.length===0?"editor.fields.handler.empty":"editor.fields.handler.missing"):null),value:p.handler??"",none:r("editor.fields.handler.none"),options:Oe(o.map(u=>({name:u.key,label:u.label}))),set:u=>d({handler:u||void 0})}):g}
      ${p.type==="display"?g:t.check({id:`field-${c}-required`,label:r("editor.fields.required"),hint:p.required?r(p.type==="boolean"?"editor.fields.required.hint.boolean":"editor.fields.required.hint"):null,checked:p.required===!0,set:u=>d({required:u||void 0})})}
      ${t.check({id:`field-${c}-sensitive`,label:r("editor.fields.sensitive"),hint:r("editor.fields.sensitive.hint"),checked:p.sensitive===!0,set:u=>d({sensitive:u||void 0})})}
      ${xr(t,p)}
      <div class="tools wide">
        ${t.order(u=>`field-${u}`,c,e.fields.length,r("editor.order.field",{name:p.label||p.name}),u=>n({fields:Ie(e.fields,c,u)}))}
        ${t.remove(r("editor.fields.remove",{name:p.name}),()=>n({fields:e.fields.filter((u,f)=>f!==c)}),"field-add")}
      </div>
    </div>`};return h`<section class="block" aria-labelledby="fields-title">
    <h4 id="fields-title" part="subtitle">${r("editor.fields.title")}</h4>
    ${e.fields.map(l)}
    ${t.add("field-add",r("editor.fields.add"),a,`field-${e.fields.length}-name`)}
  </section>`}function xr(t,e){if(e.options===void 0)return g;let{t:n}=t,i=un(e.options).map(o=>`${o.value} \u2192 ${o.label}`).join(", "),r=Array.isArray(e.options)&&e.options.some(o=>typeof o=="string");return h`<div class="wide" data-options>
    ${t.hint(n("editor.fields.options",{list:i||"\u2013"}))}
    ${r?t.hint(n("editor.fields.options.position")):g}
    ${t.hint(n("editor.fields.options.hint"))}
  </div>`}var En=F`
  [data-kind='automatic'] {
    --k-bg: var(--wfb-auto-bg, transparent);
    --k-bd: var(--wfb-auto-bd, ButtonBorder);
    --k-fg: var(--wfb-auto-fg, currentColor);
  }
  [data-kind='interactive'] {
    --k-bg: var(--wfb-int-bg, transparent);
    --k-bd: var(--wfb-int-bd, ButtonBorder);
    --k-fg: var(--wfb-int-fg, currentColor);
  }
  [data-kind='timer'] {
    --k-bg: var(--wfb-tim-bg, transparent);
    --k-bd: var(--wfb-tim-bd, ButtonBorder);
    --k-fg: var(--wfb-tim-fg, currentColor);
  }
  [data-kind='workflow'] {
    --k-bg: var(--wfb-wf-bg, transparent);
    --k-bd: var(--wfb-wf-bd, ButtonBorder);
    --k-fg: var(--wfb-wf-fg, currentColor);
  }
  [data-kind='data-check'] {
    --k-bg: var(--wfb-dc-bg, transparent);
    --k-bd: var(--wfb-dc-bd, ButtonBorder);
    --k-fg: var(--wfb-dc-fg, currentColor);
  }
  [data-kind='data-write'] {
    --k-bg: var(--wfb-dw-bg, transparent);
    --k-bd: var(--wfb-dw-bd, ButtonBorder);
    --k-fg: var(--wfb-dw-fg, currentColor);
  }
  [data-kind='api-call'] {
    --k-bg: var(--wfb-api-bg, transparent);
    --k-bd: var(--wfb-api-bd, ButtonBorder);
    --k-fg: var(--wfb-api-fg, currentColor);
  }
  [data-kind='otp-request'] {
    --k-bg: var(--wfb-otp-bg, transparent);
    --k-bd: var(--wfb-otp-bd, ButtonBorder);
    --k-fg: var(--wfb-otp-fg, currentColor);
  }
  [data-kind='otp-verify'] {
    --k-bg: var(--wfb-otp-bg, transparent);
    --k-bd: var(--wfb-otp-bd, ButtonBorder);
    --k-fg: var(--wfb-otp-fg, currentColor);
  }
  [data-kind='approval'] {
    --k-bg: var(--wfb-bg, transparent);
    --k-bd: var(--wfb-border-strong, ButtonBorder);
    --k-fg: var(--wfb-text, currentColor);
  }
  h4 {
    margin: 0;
    font-size: 1em;
  }
  header,
  .detail,
  .block {
    display: grid;
    gap: var(--wfb-space-4, 1rem);
    align-content: start;
    min-width: 0;
  }
  /* Zwölf Spalten in drei Stufen wie grid.css: 3 + 9, 4 + 8, 12. */
  .layout {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: var(--wfb-space-4, 1rem);
    align-items: start;
  }
  .detail {
    grid-column: span 9;
  }
  .layout > div:first-child {
    grid-column: span 3;
    display: grid;
    gap: var(--wfb-space-6, 1.5rem);
    min-width: 0;
  }
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: var(--wfb-space-2, 0.5rem);
    min-width: 0;
  }
  .head > .field {
    flex: 1 1 10rem;
  }
  .checks {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--wfb-space-4, 1rem);
  }
  textarea.json {
    min-height: 32rem;
  }
  pre {
    max-width: 100%;
    margin: 0;
    padding: var(--wfb-space-3, 0.75rem);
    border: 1px solid var(--wfb-border, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    overflow-x: auto;
  }
  summary {
    min-height: 2.75rem;
    align-content: center;
    cursor: pointer;
  }
  .pill.active {
    --k-bd: var(--wfb-ok-bd, ButtonBorder);
    --k-bg: var(--wfb-ok-bg, transparent);
    --k-fg: var(--wfb-ok-fg, inherit);
  }
  .pill.draft {
    border-style: dashed;
  }
  .pill {
    display: inline-block;
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--k-bd, var(--wfb-border-strong, ButtonBorder));
    border-radius: var(--wfb-radius-full, 999px);
    background: var(--k-bg, transparent);
    color: var(--k-fg, inherit);
    font-size: 0.875rem;
    font-weight: 400;
    white-space: nowrap;
  }
  .views {
    display: flex;
    gap: var(--wfb-space-1, 0.25rem);
  }
  button[aria-pressed='true'] {
    border-color: var(--wfb-primary, Highlight);
    box-shadow: inset 0 0 0 1px var(--wfb-primary, Highlight);
  }
  .remove {
    justify-self: end;
    min-width: 2.75rem;
    padding: 0.5rem;
  }
  .columns > .remove {
    grid-column: 1 / -1;
  }
  .tools {
    display: flex;
    justify-content: end;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .order {
    min-width: 2.75rem;
    padding: 0.5rem;
  }
  .message:not(:has(p, button, .banner)) {
    display: none;
  }
  .message {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem) var(--wfb-space-4, 1rem);
  }
  .message .banner {
    margin: 0;
  }
  .issues {
    display: grid;
    gap: var(--wfb-space-1, 0.25rem);
  }
  ul.issues li {
    display: list-item;
    padding: 0;
    border: 0;
  }

  /* Schritte */
  .step {
    display: flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .step .open {
    flex: 1;
    gap: var(--wfb-space-2, 0.5rem);
    min-width: 0;
  }
  .step .open[aria-current] {
    text-decoration: none;
  }
  .dot {
    flex: none;
    width: 0.625rem;
    height: 0.625rem;
    border-radius: 0.1875rem;
    background: var(--k-fg);
  }
  .vars {
    gap: var(--wfb-space-2, 0.5rem);
  }
  .vars li {
    padding: 0;
    border: 0;
  }
  .kind {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
  }

  /* Zeichen und Linien */
  svg {
    display: block;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .icon,
  :is(.remove, .order) svg {
    width: 1.25rem;
    height: 1.25rem;
    margin-inline: auto;
  }
  .icon {
    margin: 0;
    color: var(--k-fg);
  }

  /* Ablauf-Vorschau; die Höhe einer Spur gehört zu den Kurven (flow-geometry.ts). */
  .frame {
    position: relative; /* hält .sr-only darin fest, sonst wird die Seite so breit wie der Ablauf */
    display: grid;
    justify-items: start;
    gap: var(--wfb-space-3, 0.75rem);
    padding: var(--wfb-space-3, 0.75rem);
    border: 1px solid var(--wfb-border, ButtonBorder);
    border-radius: var(--wfb-radius-sm, 0.375rem);
    overflow-x: auto;
  }
  .chain {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
  }
  .fork,
  .lane {
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
  }
  .lane {
    height: 56px;
  }
  .bundle {
    width: 56px;
    margin-inline: -6px;
  }
  .bundle,
  .arrow,
  .fill {
    color: var(--wfb-text-muted, inherit);
  }
  .arrow {
    width: 22px;
    height: 10px;
  }
  .fill {
    flex: 1;
    min-width: 12px;
    border-block-start: 1.4px solid currentColor;
  }
  .condition {
    padding: 0 0.5rem;
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius-full, 999px);
    font-size: 0.875rem;
  }
  .condition.condition:not(.button, .else) {
    font-family: var(--wfb-font-mono, inherit);
  }
  .condition.else {
    border-style: dashed;
  }
  .tile {
    display: inline-flex;
    align-items: center;
    gap: var(--wfb-space-1, 0.25rem);
    border-color: var(--k-bd);
    background: var(--k-bg);
    color: var(--k-fg);
    white-space: nowrap;
  }
  .tile.invalid {
    border: 2px dashed var(--wfb-err-fg, currentColor);
  }

  /* Schritt hinzufügen */
  .cards {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: var(--wfb-space-3, 0.75rem);
  }
  .add-step {
    display: grid;
    align-content: start;
    gap: var(--wfb-space-1, 0.25rem);
    border-color: var(--k-bd);
    background: var(--k-bg);
    text-align: start;
  }
  .add-step .kind {
    color: var(--k-fg);
    font-weight: 600;
  }
  @container (max-width: 74.99rem) {
    .layout > div:first-child {
      grid-column: span 4;
    }
    .detail {
      grid-column: span 8;
    }
    .cards {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @container (max-width: 47.99rem) {
    .layout,
    .columns {
      grid-template-columns: minmax(0, 1fr);
    }
    .layout > div:first-child,
    .detail {
      grid-column: auto;
    }
    .cards {
      grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr));
    }
  }
`;var Ar={...Ze,...qt},Tr=[...vi,"approval"],xn="wf.editor.flowCollapsed",_r="editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error",ft=class extends Ye{static styles=[Ci,Ri,Di,En];static properties={definitionId:{attribute:"definition-id",reflect:!0},version:{reflect:!0},overviewUrl:{attribute:"overview-url"},hideDelete:{type:Boolean,attribute:"hide-delete"}};#e=new Je(this);#t=new Qe(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("dialog.unsaved.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#h(null)});#n=null;#r=null;#l=null;#o=null;#a=null;#d=null;#i=null;#m=lt;#p=!1;#g=null;#b=null;#u={step:""};#f=Pr();#c="idle";constructor(){super(),this.definitionId=null,this.version=null,this.overviewUrl=null,this.hideDelete=!1}get catalog(){return Ar}get loaded(){return this.#i!==null}get dirty(){return this.#i?.dirty??!1}save(){return this.#t.save(()=>this.#w())}async#w(){let e=this.#i;if(e===null)return!1;let n=e.savedId,i=await e.save();return i==="stale"&&this.#i===e&&(i=await this.#e.ask({title:this.t("editor.stale.title"),text:this.t("editor.stale.text"),confirm:this.t("editor.stale.overwrite"),cancel:this.t("action.cancel")})&&this.#i===e?await e.save(!0):null),i===null||i==="stale"?!1:(this.#i===e&&(this.#o=i.id,this.#d===null&&this.#S()),this.emit("wf-definition-saved",{definitionId:i.id,version:i.version,status:i.status,created:i.id!==n}),!0)}async#v(e){let{version:n,activeVersion:i}=e,o=await this.#e.ask({title:this.t("editor.discard.title",{version:n??""}),text:i==null?this.t("editor.discard.text.off"):this.t("editor.discard.text.active",{active:i}),confirm:this.t("editor.discard"),cancel:this.t("action.cancel")})&&this.#i===e?await e.discard():null;if(o===null)return;let{below:s,gone:a}=o;if(this.#i===e){let l=this.#k(s);this.#h(l),await this.updateComplete,l.message={ok:!0,text:this.t(a?"editor.discard.gone":"editor.discard.done",{version:n??"",current:s.version})},this.requestUpdate(),this.moveFocus("h2")}this.emit("wf-definition-discarded",{definitionId:s.id,version:s.version,status:s.status})}async#s(e){let n=e.savedId??"",i=e.savedName.trim()||n;!await this.#e.ask($i(this.#y,i,e.totalInstances))||this.#i!==e||!await e.delete()||(this.#i===e&&(this.#h(null),this.#b=i,this.requestUpdate(),this.moveFocus("h2")),this.emit("wf-definition-deleted",{definitionId:n,name:i}))}async refresh(){let e=this.#n;if(e===null)return;this.#l?.abort();let n=this.#l=new AbortController,i=await en(e,n.signal);n.signal.aborted||(this.#m=i,this.#p=!i.complete,this.#i!==null&&(this.#i.catalogs=i),this.requestUpdate())}forget(){this.#e.close(),this.#h(null),this.#m=lt,this.#p=!1}start(){this.stop(),this.#n=this.connect(),this.dirty?this.#i?.connect(this.#n):(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.refresh()}stop(){this.#n=null,this.#r?.abort(),this.#r=null,this.#l?.abort(),this.#l=null,this.#i?.connect(null)}updated(e){super.updated(e),Ht(this.renderRoot),(this.definitionId||null)!==this.#o||(this.version||null)!==this.#a?this.#d===null&&this.#E():this.#d==="host"&&this.#t.asking&&this.#e.close()}async#E(){this.#d="host";let e=await this.#t.mayDiscard();this.#d=null,e&&(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.#S()}#S(){this.definitionId=this.#o,this.version=this.#a,this.requestUpdate()}#h(e){this.#i?.connect(null),this.#i=e,this.#b=null,this.#u={step:""},e!==null&&(e.catalogs=this.#m,e.connect(this.#n)),this.requestUpdate()}#y=(e,n)=>this.t(e,n);#k(e){return new at(e,this.#y,n=>this.errorText(n),()=>this.requestUpdate())}async#$(){this.#r?.abort();let e=this.#r=new AbortController,n=this.#n;if(this.#g=null,this.#h(null),n!==null){if(this.#o===null){this.#h(this.#k(null));return}try{let i=await(this.#a===null?n.definition(this.#o,e.signal):n.definitionVersion(this.#o,Number(this.#a),e.signal));e.signal.aborted||this.#h(this.#k(i))}catch(i){e.signal.aborted||(this.#g=this.errorText(D.from(i)),this.requestUpdate())}}}render(){let e=this.#i;return h`${this.renderDiscarded()}
      ${this.renderBanner(this.#g,()=>this.#$())}
      ${this.#p?h`<div class="banner" part="banner" role="alert">
              <span>${this.t("editor.catalogs.failed")}</span>
              <button type="button" part="button" @click=${()=>{this.refresh()}}>
                ${this.t("runner.retry")}
              </button>
            </div>`:g}
      <section class="card" part="card" aria-labelledby="title">
        ${this.overviewUrl?h`<a class="open" part="link" href=${this.overviewUrl}
                >${this.t("nav.backToWorkflows")}</a
              >`:g}
        ${e===null?this.#b!==null?h`<h2 id="title" part="title" tabindex="-1">
                  ${this.t("workflow.delete.done",{name:this.#b})}
                </h2>`:h`<h2 id="title" part="title">${this.#o??this.t("editor.newTitle")}</h2>
                  ${this.#g===null?h`<p class="hint" part="hint">${this.t("editor.loading")}</p>`:g}`:Ge(e,this.#x(new ut(e,this.#y,(...n)=>this.moveFocus(...n))))}
      </section>
      ${this.#e.render()}`}#x(e){let{store:n}=e;return h`${this.#A(e)} ${this.#P(e)}
    ${n.view==="json"?this.#D(e):this.#C(e)}`}#A(e){let{store:n,t:i}=e,{model:r}=n,o=s=>h`<button
        type="button"
        part="button"
        data-view=${s}
        aria-pressed=${String(n.view===s)}
        @click=${()=>n.setView(s)}
      >
        ${i(`editor.view.${s}`)}
      </button>`;return h`<header part="head">
      <h2 id="title" part="title" tabindex="-1">
        ${r.name.trim()||r.id.trim()||i("editor.newTitle")}
        <span class="pill" part="pill" title=${i("editor.version.title")}
          >${n.version===null?i("editor.version.new"):`v${n.version}`}</span
        >
      </h2>
      ${n.savedStatus===null?g:h`<p class="state" part="text" data-state>
              <span class="pill ${n.savedStatus}" part="pill"
                >${i(`status.definition.${n.savedStatus}`)}</span
              >
              ${this.#_(n)}
            </p>`}
      <div class="columns">
        ${n.view==="json"||n.readOnly?g:h`${n.isNew?e.text({id:"definition-id",label:i("editor.id"),mono:!0,placeholder:i("editor.id.placeholder"),value:r.id,set:s=>n.update(a=>({...a,id:s}))}):g}
              ${e.text({id:"definition-name",label:i("editor.name"),value:r.name,set:s=>n.update(a=>({...a,name:s}))})}`}
        ${n.readOnly?g:e.select({id:"definition-status",label:i("editor.status.label"),hint:this.#T(n),value:n.status,options:["active","draft","inactive"].map(s=>({value:s,label:i(`status.definition.${s}`)})),set:s=>n.setStatus(s)})}
      </div>
      <div class="actions" part="actions">
        ${n.readOnly?g:h`<button
                type="button"
                class="primary"
                part="button button-primary"
                data-save
                aria-disabled=${n.saving?"true":g}
                @click=${()=>{this.save()}}
              >
                ${i("action.save")}
              </button>`}
        ${n.discardable?h`<button
                type="button"
                part="button"
                data-discard
                aria-disabled=${n.saving?"true":g}
                @click=${()=>{this.#v(n)}}
              >
                ${i("editor.discard")}
              </button>`:g}
        ${n.deletable&&!this.hideDelete&&this.settings.hideDelete!==!0?h`<button
                type="button"
                part="button button-delete"
                data-delete
                aria-disabled=${n.saving?"true":g}
                @click=${()=>{this.#s(n)}}
              >
                ${i("workflow.delete")}
              </button>`:g}
        <div class="views" role="group" aria-label=${i("editor.view.label")}>
          ${o("visual")} ${o("json")}
        </div>
        <span role="status" part="hint" class="hint"
          >${n.dirty?i("state.unsaved"):g}</span
        >
      </div>
    </header>`}#T({status:e,version:n,activeVersion:i}){return e==="inactive"&&i!=null&&i!==n?this.t("editor.status.inactive.hint.draft",{version:i}):this.t(`editor.status.${e}.hint`)}#_({readOnly:e,version:n,activeVersion:i}){if(i===void 0)return this.t("editor.readOnly");if(i!==null&&i===n)return this.t(e?"editor.state.readOnlyActive":"editor.state.active");let r=i===null?this.t("editor.state.off"):this.t("editor.state.activeIs",{version:i});return e?`${this.t("editor.readOnly")} ${r}`:r}#P({store:e,t:n}){let{message:i}=e;return h`<div class="message">
      <div role="status">${i?.ok?h`<p part="notice">${i.text}</p>`:g}</div>
      ${i?.undo?h`<button
              type="button"
              part="button"
              data-undo
              @click=${()=>{i.undo?.(),this.#u={step:""},this.moveFocus(".step .open[aria-current]","h2")}}
            >
              ${n("action.undo")}
            </button>`:g}
      ${i&&!i.ok?h`<div class="banner" part="banner" role="alert">${i.text}</div>`:g}
    </div>`}#D({store:e,t:n}){return h`<div class="field" part="field">
      <label class="field-label" part="field-label" for="json">${n("editor.json.label")}</label>
      <textarea
        id="json"
        class="mono json"
        part="input source"
        spellcheck="false"
        ?readonly=${e.readOnly}
        aria-describedby="json-hint"
        .value=${le(e.jsonText)}
        @input=${i=>e.setJson(i.target.value)}
      ></textarea>
      ${e.readOnly?g:h`<span id="json-hint" class="hint" part="hint">${n("editor.json.hint")}</span>`}
    </div>`}#C(e){let{store:n,t:i}=e,r=n.errors.filter(a=>a.step===null),o=new Set(n.errors.flatMap(a=>a.step??[])).size,{step:s}=n;return s!==null&&this.#u.step!==s.name&&(this.#u={step:s.name}),h`${n.errors.length===0||n.readOnly?g:h`<div class="issues" part="issues" data-issues>
              ${o===0?g:h`<p class="error" part="error">
                      ${i(o===1?"editor.issues.titleOne":"editor.issues.title",{n:o})}
                    </p>`}
              ${r.map(a=>h`<p class="error" part="error">${a.message}</p>`)}
              ${n.status==="active"?h`<p class="hint" part="hint">${i("editor.issues.activeBlocked")}</p>`:g}
            </div>`}
      ${nn(e,this.#f,()=>this.#O())}
      <div class="layout" part="layout" @focusout=${()=>this.requestUpdate()}>
        <div>${cn(e)}</div>
        <div class="detail" part="detail" role="region" aria-labelledby="step-title">
          ${s===null?h`<h3 id="step-title" part="subtitle">${i("editor.detail.empty.title")}</h3>
                  ${e.hint(i("editor.detail.empty.text"))}`:Ge(n.selection,Sn(e,s,{draft:this.#u,setDraft:a=>{this.#u={...a,step:n.selected??""},this.requestUpdate()},htmlField:(a,l,p,c)=>this.#M(e,a,l,p,c)}))}
        </div>
      </div>
      ${n.readOnly?g:this.#R(e)}`}#R({store:e,t:n}){return h`<section class="block" aria-labelledby="add-title">
      <h3 id="add-title" part="subtitle">${n("editor.add.title")}</h3>
      <div class="cards">
        ${Tr.map(i=>h`<button
              type="button"
              class="add-step"
              part="button button-step"
              data-kind=${i}
              @click=${()=>{e.add(i),this.moveFocus("#step-name"),this.updateComplete.then(()=>this.renderRoot.querySelector("#step-title")?.scrollIntoView?.({block:"nearest"}))}}
            >
              <span class="kind"
                >${ce(i)}
                ${n(i==="otp-request"?"editor.add.otp":`step.kind.${i}`)}</span
              >
              <span class="hint" part="hint">${n(`step.kind.${i}.description`)}</span>
            </button>`)}
      </div>
    </section>`}#M(e,n,i,r,o){return this.#c==="idle"&&this.#I(),this.#c!=="ready"?e.area({id:"html-source",label:i,hint:this.#c==="failed"?this.t("editor.html.failed"):null,mono:!0,wide:!0,value:r,set:o}):h`<div class="field wide" part="field">
      <span class="field-label" part="field-label">${i}</span>
      ${Ge(`${e.store.selection}|${n}`,h`<wf-html-field
          exportparts=${_r}
          .value=${r}
          .label=${i}
          .readOnly=${e.readOnly}
          .placeholders=${e.store.variables.map(s=>s.name)}
          .uploadImage=${this.settings.uploadImage??null}
          .t=${this.#y}
          @wf-html-input=${s=>o(s.detail)}
        ></wf-html-field>`)}
    </div>`}async#I(){if(customElements.get("wf-html-field")){this.#c="ready";return}this.#c="loading";try{await import("./wf-templates.js?v=748d17623be4"),this.#c="ready"}catch(e){console.error(e),this.#c="failed"}this.requestUpdate()}#O(){this.#f=!this.#f;try{localStorage.setItem(xn,this.#f?"1":"0")}catch{}this.requestUpdate()}};function Pr(){try{return localStorage.getItem(xn)==="1"}catch{return!1}}customElements.get("wf-editor")||customElements.define("wf-editor",ft);export{qt as MESSAGES_EDITOR,D as WfApiError,ft as WfEditor,Bn as configureWorkflowElements};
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

lit-html/directives/keyed.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   * SPDX-License-Identifier: BSD-3-Clause
   *)
*/
