var Ne=globalThis,Fe=Ne.ShadowRoot&&(Ne.ShadyCSS===void 0||Ne.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,mt=Symbol(),zt=new WeakMap,ye=class{constructor(e,i,n){if(this._$cssResult$=!0,n!==mt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=i}get styleSheet(){let e=this.o,i=this.t;if(Fe&&e===void 0){let n=i!==void 0&&i.length===1;n&&(e=zt.get(i)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&zt.set(i,e))}return e}toString(){return this.cssText}},Kt=t=>new ye(typeof t=="string"?t:t+"",void 0,mt),V=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((n,r,o)=>n+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+t[o+1],t[0]);return new ye(i,t,mt)},Gt=(t,e)=>{if(Fe)t.adoptedStyleSheets=e.map(i=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let n=document.createElement("style"),r=Ne.litNonce;r!==void 0&&n.setAttribute("nonce",r),n.textContent=i.cssText,t.appendChild(n)}},ht=Fe?t=>t:t=>t instanceof CSSStyleSheet?(e=>{let i="";for(let n of e.cssRules)i+=n.cssText;return Kt(i)})(t):t;var{is:ki,defineProperty:Si,getOwnPropertyDescriptor:Ei,getOwnPropertyNames:xi,getOwnPropertySymbols:Ai,getPrototypeOf:Ti}=Object,We=globalThis,Jt=We.trustedTypes,_i=Jt?Jt.emptyScript:"",Pi=We.reactiveElementPolyfillSupport,ve=(t,e)=>t,ft={toAttribute(t,e){switch(e){case Boolean:t=t?_i:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch{i=null}}return i}},Yt=(t,e)=>!ki(t,e),Zt={attribute:!0,type:String,converter:ft,reflect:!1,useDefault:!1,hasChanged:Yt};Symbol.metadata??=Symbol("metadata"),We.litPropertyMetadata??=new WeakMap;var I=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,i=Zt){if(i.state&&(i.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((i=Object.create(i)).wrapped=!0),this.elementProperties.set(e,i),!i.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,i);r!==void 0&&Si(this.prototype,e,r)}}static getPropertyDescriptor(e,i,n){let{get:r,set:o}=Ei(this.prototype,e)??{get(){return this[i]},set(s){this[i]=s}};return{get:r,set(s){let a=r?.call(this);o?.call(this,s),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Zt}static _$Ei(){if(this.hasOwnProperty(ve("elementProperties")))return;let e=Ti(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(ve("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(ve("properties"))){let i=this.properties,n=[...xi(i),...Ai(i)];for(let r of n)this.createProperty(r,i[r])}let e=this[Symbol.metadata];if(e!==null){let i=litPropertyMetadata.get(e);if(i!==void 0)for(let[n,r]of i)this.elementProperties.set(n,r)}this._$Eh=new Map;for(let[i,n]of this.elementProperties){let r=this._$Eu(i,n);r!==void 0&&this._$Eh.set(r,i)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let i=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let r of n)i.unshift(ht(r))}else e!==void 0&&i.push(ht(e));return i}static _$Eu(e,i){let n=i.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,i=this.constructor.elementProperties;for(let n of i.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Gt(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,i,n){this._$AK(e,n)}_$ET(e,i){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&n.reflect===!0){let o=(n.converter?.toAttribute!==void 0?n.converter:ft).toAttribute(i,n.type);this._$Em=e,o==null?this.removeAttribute(r):this.setAttribute(r,o),this._$Em=null}}_$AK(e,i){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let o=n.getPropertyOptions(r),s=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:ft;this._$Em=r;let a=s.fromAttribute(i,o.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,i,n,r=!1,o){if(e!==void 0){let s=this.constructor;if(r===!1&&(o=this[e]),n??=s.getPropertyOptions(e),!((n.hasChanged??Yt)(o,i)||n.useDefault&&n.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,n))))return;this.C(e,i,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,i,{useDefault:n,reflect:r,wrapped:o},s){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??i??this[e]),o!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(i=void 0),this._$AL.set(e,i)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(i){Promise.reject(i)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,o]of this._$Ep)this[r]=o;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[r,o]of n){let{wrapped:s}=o,a=this[r];s!==!0||this._$AL.has(r)||a===void 0||this.C(r,void 0,o,a)}}let e=!1,i=this._$AL;try{e=this.shouldUpdate(i),e?(this.willUpdate(i),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(i)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(i)}willUpdate(e){}_$AE(e){this._$EO?.forEach(i=>i.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(i=>this._$ET(i,this[i])),this._$EM()}updated(e){}firstUpdated(e){}};I.elementStyles=[],I.shadowRootOptions={mode:"open"},I[ve("elementProperties")]=new Map,I[ve("finalized")]=new Map,Pi?.({ReactiveElement:I}),(We.reactiveElementVersions??=[]).push("2.1.2");var bt=globalThis,Qt=t=>t,Ve=bt.trustedTypes,Xt=Ve?Ve.createPolicy("lit-html",{createHTML:t=>t}):void 0,yt="$lit$",L=`lit$${Math.random().toFixed(9).slice(2)}$`,vt="?"+L,Ci=`<${vt}>`,Y=document,$e=()=>Y.createComment(""),ke=t=>t===null||typeof t!="object"&&typeof t!="function",wt=Array.isArray,sn=t=>wt(t)||typeof t?.[Symbol.iterator]=="function",gt=`[ 	
\f\r]`,we=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,en=/-->/g,tn=/>/g,J=RegExp(`>|${gt}(?:([^\\s"'>=/]+)(${gt}*=${gt}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),nn=/'/g,rn=/"/g,an=/^(?:script|style|textarea|title)$/i,$t=t=>(e,...i)=>({_$litType$:t,strings:e,values:i}),h=$t(1),T=$t(2),Cr=$t(3),_=Symbol.for("lit-noChange"),g=Symbol.for("lit-nothing"),on=new WeakMap,Z=Y.createTreeWalker(Y,129);function ln(t,e){if(!wt(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return Xt!==void 0?Xt.createHTML(e):e}var dn=(t,e)=>{let i=t.length-1,n=[],r,o=e===2?"<svg>":e===3?"<math>":"",s=we;for(let a=0;a<i;a++){let l=t[a],u,c,d=-1,f=0;for(;f<l.length&&(s.lastIndex=f,c=s.exec(l),c!==null);)f=s.lastIndex,s===we?c[1]==="!--"?s=en:c[1]!==void 0?s=tn:c[2]!==void 0?(an.test(c[2])&&(r=RegExp("</"+c[2],"g")),s=J):c[3]!==void 0&&(s=J):s===J?c[0]===">"?(s=r??we,d=-1):c[1]===void 0?d=-2:(d=s.lastIndex-c[2].length,u=c[1],s=c[3]===void 0?J:c[3]==='"'?rn:nn):s===rn||s===nn?s=J:s===en||s===tn?s=we:(s=J,r=void 0);let p=s===J&&t[a+1].startsWith("/>")?" ":"";o+=s===we?l+Ci:d>=0?(n.push(u),l.slice(0,d)+yt+l.slice(d)+L+p):l+L+(d===-2?a:p)}return[ln(t,o+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},Se=class t{constructor({strings:e,_$litType$:i},n){let r;this.parts=[];let o=0,s=0,a=e.length-1,l=this.parts,[u,c]=dn(e,i);if(this.el=t.createElement(u,n),Z.currentNode=this.el.content,i===2||i===3){let d=this.el.content.firstChild;d.replaceWith(...d.childNodes)}for(;(r=Z.nextNode())!==null&&l.length<a;){if(r.nodeType===1){if(r.hasAttributes())for(let d of r.getAttributeNames())if(d.endsWith(yt)){let f=c[s++],p=r.getAttribute(d).split(L),m=/([.?@])?(.*)/.exec(f);l.push({type:1,index:o,name:m[2],strings:p,ctor:m[1]==="."?je:m[1]==="?"?qe:m[1]==="@"?Be:X}),r.removeAttribute(d)}else d.startsWith(L)&&(l.push({type:6,index:o}),r.removeAttribute(d));if(an.test(r.tagName)){let d=r.textContent.split(L),f=d.length-1;if(f>0){r.textContent=Ve?Ve.emptyScript:"";for(let p=0;p<f;p++)r.append(d[p],$e()),Z.nextNode(),l.push({type:2,index:++o});r.append(d[f],$e())}}}else if(r.nodeType===8)if(r.data===vt)l.push({type:2,index:o});else{let d=-1;for(;(d=r.data.indexOf(L,d+1))!==-1;)l.push({type:7,index:o}),d+=L.length-1}o++}}static createElement(e,i){let n=Y.createElement("template");return n.innerHTML=e,n}};function Q(t,e,i=t,n){if(e===_)return e;let r=n!==void 0?i._$Co?.[n]:i._$Cl,o=ke(e)?void 0:e._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),o===void 0?r=void 0:(r=new o(t),r._$AT(t,i,n)),n!==void 0?(i._$Co??=[])[n]=r:i._$Cl=r),r!==void 0&&(e=Q(t,r._$AS(t,e.values),r,n)),e}var He=class{constructor(e,i){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=i}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:i},parts:n}=this._$AD,r=(e?.creationScope??Y).importNode(i,!0);Z.currentNode=r;let o=Z.nextNode(),s=0,a=0,l=n[0];for(;l!==void 0;){if(s===l.index){let u;l.type===2?u=new re(o,o.nextSibling,this,e):l.type===1?u=new l.ctor(o,l.name,l.strings,this,e):l.type===6&&(u=new Ue(o,this,e)),this._$AV.push(u),l=n[++a]}s!==l?.index&&(o=Z.nextNode(),s++)}return Z.currentNode=Y,r}p(e){let i=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,i),i+=n.strings.length-2):n._$AI(e[i])),i++}},re=class t{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,i,n,r){this.type=2,this._$AH=g,this._$AN=void 0,this._$AA=e,this._$AB=i,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,i=this._$AM;return i!==void 0&&e?.nodeType===11&&(e=i.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,i=this){e=Q(this,e,i),ke(e)?e===g||e==null||e===""?(this._$AH!==g&&this._$AR(),this._$AH=g):e!==this._$AH&&e!==_&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):sn(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==g&&ke(this._$AH)?this._$AA.nextSibling.data=e:this.T(Y.createTextNode(e)),this._$AH=e}$(e){let{values:i,_$litType$:n}=e,r=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=Se.createElement(ln(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(i);else{let o=new He(r,this),s=o.u(this.options);o.p(i),this.T(s),this._$AH=o}}_$AC(e){let i=on.get(e.strings);return i===void 0&&on.set(e.strings,i=new Se(e)),i}k(e){wt(this._$AH)||(this._$AH=[],this._$AR());let i=this._$AH,n,r=0;for(let o of e)r===i.length?i.push(n=new t(this.O($e()),this.O($e()),this,this.options)):n=i[r],n._$AI(o),r++;r<i.length&&(this._$AR(n&&n._$AB.nextSibling,r),i.length=r)}_$AR(e=this._$AA.nextSibling,i){for(this._$AP?.(!1,!0,i);e!==this._$AB;){let n=Qt(e).nextSibling;Qt(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},X=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,i,n,r,o){this.type=1,this._$AH=g,this._$AN=void 0,this.element=e,this.name=i,this._$AM=r,this.options=o,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=g}_$AI(e,i=this,n,r){let o=this.strings,s=!1;if(o===void 0)e=Q(this,e,i,0),s=!ke(e)||e!==this._$AH&&e!==_,s&&(this._$AH=e);else{let a=e,l,u;for(e=o[0],l=0;l<o.length-1;l++)u=Q(this,a[n+l],i,l),u===_&&(u=this._$AH[l]),s||=!ke(u)||u!==this._$AH[l],u===g?e=g:e!==g&&(e+=(u??"")+o[l+1]),this._$AH[l]=u}s&&!r&&this.j(e)}j(e){e===g?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},je=class extends X{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===g?void 0:e}},qe=class extends X{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==g)}},Be=class extends X{constructor(e,i,n,r,o){super(e,i,n,r,o),this.type=5}_$AI(e,i=this){if((e=Q(this,e,i,0)??g)===_)return;let n=this._$AH,r=e===g&&n!==g||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,o=e!==g&&(n===g||r);r&&this.element.removeEventListener(this.name,this,n),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ue=class{constructor(e,i,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=i,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Q(this,e)}},cn={M:yt,P:L,A:vt,C:1,L:dn,R:He,D:sn,V:Q,I:re,H:X,N:qe,U:Be,B:je,F:Ue},Ri=bt.litHtmlPolyfillSupport;Ri?.(Se,re),(bt.litHtmlVersions??=[]).push("3.3.3");var pn=(t,e,i)=>{let n=i?.renderBefore??e,r=n._$litPart$;if(r===void 0){let o=i?.renderBefore??null;n._$litPart$=r=new re(e.insertBefore($e(),o),o,void 0,i??{})}return r._$AI(t),r};var kt=globalThis,H=class extends I{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let i=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=pn(i,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return _}};H._$litElement$=!0,H.finalized=!0,kt.litElementHydrateSupport?.({LitElement:H});var Mi=kt.litElementPolyfillSupport;Mi?.({LitElement:H});(kt.litElementVersions??=[]).push("4.2.2");var N={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},oe=t=>(...e)=>({_$litDirective$:t,values:e}),j=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,i,n){this._$Ct=e,this._$AM=i,this._$Ci=n}_$AS(e,i){return this.update(e,i)}update(e,i){return this.render(...i)}};var{I:Di}=cn,un=t=>t;var hn=t=>t.strings===void 0,mn=()=>document.createComment(""),se=(t,e,i)=>{let n=t._$AA.parentNode,r=e===void 0?t._$AB:e._$AA;if(i===void 0){let o=n.insertBefore(mn(),r),s=n.insertBefore(mn(),r);i=new Di(o,s,t,t.options)}else{let o=i._$AB.nextSibling,s=i._$AM,a=s!==t;if(a){let l;i._$AQ?.(t),i._$AM=t,i._$AP!==void 0&&(l=t._$AU)!==s._$AU&&i._$AP(l)}if(o!==r||a){let l=i._$AA;for(;l!==o;){let u=un(l).nextSibling;un(n).insertBefore(l,r),l=u}}}return i},q=(t,e,i=t)=>(t._$AI(e,i),t),Oi={},ae=(t,e=Oi)=>t._$AH=e,fn=t=>t._$AH,ze=t=>{t._$AR(),t._$AA.remove()};var Ke=oe(class extends j{constructor(){super(...arguments),this.key=g}render(t,e){return this.key=t,e}update(t,[e,i]){return e!==this.key&&(ae(t),this.key=e),i}});var le=oe(class extends j{constructor(t){if(super(t),t.type!==N.PROPERTY&&t.type!==N.ATTRIBUTE&&t.type!==N.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!hn(t))throw Error("`live` bindings can only contain a single expression")}render(t){return t}update(t,[e]){if(e===_||e===g)return e;let i=t.element,n=t.name;if(t.type===N.PROPERTY){if(e===i[n])return _}else if(t.type===N.BOOLEAN_ATTRIBUTE){if(!!e===i.hasAttribute(n))return _}else if(t.type===N.ATTRIBUTE&&i.getAttribute(n)===e+"")return _;return ae(t),e}});var gn=["automatic","interactive","timer","workflow","data-check","data-write","api-call","otp-request","otp-verify"],St=["otp-request","otp-verify"],bn=gn.filter(t=>t!=="otp-verify"),yn=gn.filter(t=>!St.includes(t));function vn(t){switch(t.type){case"interactive":switch(t.action){case"otp_request":return"otp-request";case"otp_verify":return"otp-verify";default:return"interactive"}case"timer":return"timer"}switch(t.action){case"start_workflow":return"workflow";case"check_data":return"data-check";case"write_data":return"data-write";case"api_call":return"api-call";default:return"automatic"}}var D=class t extends Error{constructor(i,n,r="",o={},s=[]){super(r);this.status=i;this.code=n;this.fields=o;this.errors=s;this.name="WfApiError"}status;code;fields;errors;static from(i){if(i instanceof t)return i;let n=i??{};return new t(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[])}};function w(...t){return t.map(e=>"/"+encodeURIComponent(e)).join("")}function Ii(t){return t>=500?"internal_error":t===419?"session_expired":"unknown"}async function Li(t){let e=null;try{e=await t.json()}catch{}let i=e?.error;return typeof i?.code=="string"?new D(t.status,i.code,i.message,i.details?.fields??{},i.details?.errors??[]):new D(t.status,Ii(t.status))}function wn(t,e){let i=t.trim().replace(/\/+$/,"");async function n(r,o,s={}){let a=r==="POST"||r==="PUT",l=await e.headers?.()??{},u;try{u=await fetch(i+o,{method:r,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...l,...s.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(s.body??{})}:{},...s.signal?{signal:s.signal}:{}})}catch(c){throw new D(0,"network",c instanceof Error?c.message:"")}if(!u.ok)throw await Li(u);return u.status===204?void 0:await u.json()}return{currentStep:(r,o)=>n("GET",w("instances",r,"current-step"),{signal:o}),sendEvent:(r,o,s,a)=>n("POST",w("instances",r,"events"),{body:{event:o,payload:s},headers:{"Idempotency-Key":a}}),back:(r,o)=>n("POST",w("instances",r,"back"),{headers:{"Idempotency-Key":o}}),template:(r,o)=>n("GET",w("templates",r),{signal:o}),approvals:(r,o,s)=>n("GET",`/approvals?limit=${r}&offset=${o}`,{signal:s}),approval:(r,o)=>n("GET",w("approvals",r),{signal:o}),decide:(r,o,s)=>n("POST",w("approvals",r,o),{body:{comment:s}}),definitions:r=>n("GET","/workflows",{signal:r}),versions:(r,o)=>n("GET",w("workflows",r,"versions"),{signal:o}),definitionVersion:(r,o,s)=>n("GET",w("workflows",r,"versions",String(o)),{signal:s}),deleteVersion:(r,o)=>n("DELETE",w("workflows",r,"versions",String(o))),definition:(r,o)=>n("GET",w("workflows",r),{signal:o}),saveDefinition:(r,o)=>n("POST",w("workflows",r),{body:{...o}}),validateDefinition:r=>n("POST","/workflows/validate",{body:{definition:r}}),actions:r=>n("GET","/actions",{signal:r}),dataModels:(r,o)=>n("GET",`/data-models${r?"?writable=1":""}`,{signal:o}),uploadHandlers:r=>n("GET","/upload-handlers",{signal:r}),apiEndpoints:r=>n("GET","/api-endpoints",{signal:r}),templates:(r,o)=>n("GET",`/templates?type=${r}`,{signal:o}),loadTemplate:(r,o)=>n("GET",w("templates",r),{signal:o}),saveTemplate:(r,o)=>n("POST",w("templates",r),{body:{...o}}),deleteTemplate:r=>n("DELETE",w("templates",r)),templateUsage:(r,o)=>n("GET",w("templates",r,"usage"),{signal:o}),instances:(r,o,s,a)=>n("GET",`/instances?${r===null?"":`status=${r}&`}limit=${o}&offset=${s}`,{signal:a}),instanceHistory:(r,o)=>n("GET",w("instances",r,"history"),{signal:o}),cancelInstance:r=>n("POST",w("instances",r,"cancel")),capabilities:r=>n("GET","/capabilities",{signal:r}),publications:r=>n("GET","/publications",{signal:r}),publication:(r,o)=>n("GET",w("publications",r),{signal:o}),createPublication:r=>n("POST","/publications",{body:{...r}}),updatePublication:(r,o)=>n("PUT",w("publications",r),{body:{...o}}),deletePublication:r=>n("DELETE",w("publications",r)),connections:r=>n("GET","/data-sources/connections",{signal:r}),connection:(r,o)=>n("GET",w("data-sources","connections",r),{signal:o}),createConnection:r=>n("POST","/data-sources/connections",{body:{...r}}),updateConnection:(r,o)=>n("PUT",w("data-sources","connections",r),{body:{...o}}),replaceSecret:(r,o)=>n("PUT",w("data-sources","connections",r,"secret"),{body:{secret:o}}),deleteConnection:r=>n("DELETE",w("data-sources","connections",r)),testConnection:r=>n("POST",w("data-sources","connections",r,"test")),connectionUsage:(r,o)=>n("GET",w("data-sources","connections",r,"usage"),{signal:o}),endpoints:r=>n("GET","/data-sources/endpoints",{signal:r}),endpoint:(r,o)=>n("GET",w("data-sources","endpoints",r),{signal:o}),createEndpoint:r=>n("POST","/data-sources/endpoints",{body:{...r}}),updateEndpoint:(r,o)=>n("PUT",w("data-sources","endpoints",r),{body:{...o}}),deleteEndpoint:r=>n("DELETE",w("data-sources","endpoints",r)),restModels:r=>n("GET","/data-sources/models",{signal:r}),restModel:(r,o)=>n("GET",w("data-sources","models",r),{signal:o}),createModel:r=>n("POST","/data-sources/models",{body:{...r}}),updateModel:(r,o)=>n("PUT",w("data-sources","models",r),{body:{...o}}),deleteModel:r=>n("DELETE",w("data-sources","models",r)),modelUsage:(r,o)=>n("GET",w("data-sources","models",r,"usage"),{signal:o}),sampleModel:(r,o,s)=>n("POST","/data-sources/models/sample",{body:{model:r,id:o},signal:s}),triggers:r=>n("GET","/data-sources/triggers",{signal:r}),trigger:(r,o)=>n("GET",w("data-sources","triggers",r),{signal:o}),createTrigger:r=>n("POST","/data-sources/triggers",{body:{...r}}),updateTrigger:(r,o)=>n("PUT",w("data-sources","triggers",r),{body:{...o}}),deleteTrigger:r=>n("DELETE",w("data-sources","triggers",r)),checkTrigger:r=>n("POST",w("data-sources","triggers",r,"check-now")),sourceAudit:(r,o,s,a)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(r)}&id=${encodeURIComponent(o)}&limit=${s}`,{signal:a})}}var Ge=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#n(!1),new Promise(i=>{this.#e={options:e,resolve:i},this.host.requestUpdate()})}close(){this.#n(!1)}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#n(!1)}render(){if(this.#e===null)return g;let{title:e,text:i,confirm:n,cancel:r}=this.#e.options;return h`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${o=>this.#i(o.target)}
    >
      <form
        @submit=${o=>{o.preventDefault(),this.#n(!0)}}
      >
        <h2 id="confirm-title" part="dialog-title">${e}</h2>
        <p id="confirm-text" part="text">${i}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#n(!1)}>
            ${r}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${n}
          </button>
        </div>
      </form>
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#i(e){e===this.#t()&&!e.open&&this.#n(!1)}#n(e){let i=this.#e;i!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),i.resolve(e))}};function $n(t,e){return e?t.replace(/\{(\w+)\}/g,(i,n)=>n in e?String(e[n]):i):t}var Ni=Symbol.for("@apollo29/workflow-elements"),Fi=globalThis,de=Fi[Ni]??={config:{},listeners:new Set};function Wi(t){de.config={...de.config,...t};for(let e of[...de.listeners])e()}function Et(){return de.config}function kn(t){return de.listeners.add(t),()=>de.listeners.delete(t)}var Sn={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var En={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var xn={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var An={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var Je={...Sn,...An,...xn,...En,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var Ze=class extends H{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#i=!1;#n=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=kn(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#n=this.entered,this.start(),this.#n=!1)}get settings(){return{...Et(),...this.config}}connect(){let e=this.settings,i=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&i===void 0)return null;let r=this.#t;return this.#t={api:n,base:i},r!==null&&(r.api!==n||r.base!==i)&&(this.#i||=this.#n||this.entered,this.forget(),this.requestUpdate()),n===void 0?wn(i,e):n}renderDiscarded(){return this.#i?h`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#i=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:g}get catalog(){return Je}t(e,i){let r={...this.catalog,...Et().messages,...this.config?.messages}[e];return r?$n(r,i):e}errorText(e){let i=`error.${e.code}`,n=this.t(i);return n!==i?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let i=document.activeElement,n=i===null||i===document.body;for(let r=this;r!==null&&!n;){n=r===i;let o=r.getRootNode();r=o instanceof ShadowRoot?o.host:null}n&&e.map(o=>this.renderRoot.querySelector(o)).find(o=>o!==null)?.focus({preventScroll:!0})})}renderBanner(e,i){return e===null?g:h`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${i===null?g:h`<button type="button" part="button" @click=${()=>{i()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,i){this.dispatchEvent(new CustomEvent(e,{detail:i,bubbles:!0,composed:!0}))}dateTime(e){return this.#s(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#s(e,{dateStyle:"medium"})}#s(e,i){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",i).format(n)}catch{return new Intl.DateTimeFormat("de-CH",i).format(n)}}};var Tn=V`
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
`;var _n=V`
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
`,Pn=V`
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
`;var Ye=class{constructor(e,i){this.host=e;this.options=i;e.addController(this)}host;options;#e=null;asking=!1;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#i)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#i),window.removeEventListener("beforeunload",xt)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",xt):window.removeEventListener("beforeunload",xt)}save(e){if(this.#e!==null)return this.#e.then(n=>n&&!this.host.dirty);let i=e().finally(()=>this.#e=null);return this.#e=i,this.track(i)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){if(this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected))return!1;if(!this.host.dirty)return!0;this.asking=!0;try{return await this.options.ask()}finally{this.asking=!1}}#i=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:i}=e.detail;this.mayDiscard().then(n=>{if(n){this.options.discard();let{Turbo:r}=globalThis;r?r.visit(i):location.assign(i)}})}};function xt(t){t.preventDefault(),t.returnValue=""}function Qe(t){let e=t*56;return{height:e,mid:e/2,ys:Array.from({length:t},(i,n)=>56/2+56*n)}}function Cn(t){let{mid:e,ys:i}=Qe(t);return i.map(n=>n===e?`M0 ${e}H56`:`M0 ${e}h8C28 ${e} 28 ${n} 48 ${n}h8`)}function Rn(t){let{mid:e,ys:i}=Qe(t);return[...i.map(r=>r===e?`M0 ${e}H50`:`M0 ${r}h8C28 ${r} 28 ${e} 48 ${e}h2`),`M45 ${e-4.5} 50 ${e}l-5 4.5`]}var Mn=(t,e)=>T`<ellipse cx=${t} cy="3.8" rx=${e} ry="1.9" />`,Vi={automatic:T`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,interactive:T`<rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M5 5.5h6M5 8h6M5 10.5h3.5" />`,timer:T`<circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2.3 1.5" />`,approval:T`<circle cx="8" cy="8" r="6" /><path d="m5.2 8.2 2 2 3.6-4.2" />`,workflow:T`<circle cx="3.8" cy="8" r="2.2" /><circle cx="12.2" cy="8" r="2.2" /><path d="M6 8h4" />`,"data-check":T`${Mn(8,5)}<path d="M3 3.8v8.4c0 1 2.2 1.9 5 1.9s5-.9 5-1.9V3.8M3 8c0 1 2.2 1.9 5 1.9s5-.9 5-1.9" />`,"data-write":T`${Mn(9.5,4.5)}<path d="M5 3.8v8.4c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V3.8M1 9h5.5M4.5 7l2 2-2 2" />`,"api-call":T`<path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" />`,"otp-request":T`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5" /><path d="m2 4.5 6 4.5 6-4.5" />`,"otp-verify":T`<path d="M8 1.5 13 3.5v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z" /><path d="m5.6 8 1.7 1.7L10.6 6.3" />`},ce=t=>h`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${Vi[t]}</svg>`;function B(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var pe={definition:["id","name","startStep","inputs","steps","version"],input:["name","label","required","beispiel"],step:["type","action","config","actionOn","ui","delaySeconds","until","role","dueDays","transitions"],ui:["title","description","fields","template","templateId","back","public","showSensitive","events","eventLabels"],field:["name","label","type","handler","required","sensitive","options"],transition:["to","event","when","label","skipRequired"]};function ue(t,e){let i=Object.entries(t).filter(([n])=>!e.includes(n));return i.length>0?Object.fromEntries(i):void 0}function me(t,e){return e===void 0?t:{...t,...e,...t}}function Xe(t){return Array.isArray(t)?t:[]}function E(t,e=""){return typeof t=="string"?t:e}function Hi(t){return Xe(t).filter(e=>typeof e=="string").map(e=>e.trim()).filter(e=>e!=="")}function Tt(){return{field:"",op:"==",value:""}}function ji(t){let e=t.trim(),i=e.toLowerCase();return i==="true"||i==="ja"||i==="wahr"?"true":i==="false"||i==="nein"||i==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function he(t){return t.field.trim()===""?"true":`context['${t.field}'] ${t.op} ${ji(t.value)}`}function qi(t){let e=/^context\['([^']+)'\]\s*(==|!=|>=|<=|>|<)\s*('(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)$/.exec(t.trim());if(!e)return null;let i=e[1],n=e[2],r=e[3].trim(),o=/^'(.*)'$/.exec(r),s=o?o[1].replace(/\\'/g,"'"):r;return{field:i,op:n,value:s}}function _t(t){let e=qi(t);return e!==null&&he(e)===t.trim()?e:Tt()}function Bi(t,e){let i=E(t.when,"true")||"true",n=_t(i),r=t.event,o=typeof r=="string"?r:null,s=ue(t,pe.transition);return{to:E(t.to),event:o,mode:i.trim()==="true"?"else":n.field!==""?"assistant":"raw",condition:n,raw:i,label:E(t.label)||(o!==null?E(e[o]):""),...t.skipRequired===!0&&o!==null?{skipRequired:!0}:{},...s?{extra:s}:{}}}function Ui(t,e){let i=E(e.type,"automatic"),n=B(e.ui),r=e.delaySeconds,o=e.action,s=e.actionOn,a=e.role,l=e.dueDays,u=e.until,c=ue(e,pe.step),d=ue(n,pe.ui),f=i==="automatic"||i==="timer";return{name:t,type:i,action:typeof o=="string"?o:null,config:B(e.config),title:E(n.title),description:E(n.description),fields:Xe(n.fields).map(p=>{let m=B(p),b=E(m.type,"text"),v={name:E(m.name),label:E(m.label,E(m.name)),type:b},y=E(m.handler);b==="file"&&y!==""&&(v.handler=y),m.required===!0&&b!=="display"&&(v.required=!0),m.sensitive===!0&&(v.sensitive=!0),m.options!==void 0&&(v.options=m.options);let k=ue(m,pe.field);return k&&(v.extra=k),v}),pageTemplateId:E(n.template)||E(n.templateId),backAllowed:n.back===!0,sensitiveKeys:Hi(n.showSensitive),publicVisible:typeof n.public=="boolean"?n.public:null,delaySeconds:typeof r=="number"?r:null,actionOn:Array.isArray(s)?s.filter(p=>typeof p=="string"):null,...i==="approval"&&typeof a=="string"?{role:a}:{},...i==="approval"&&typeof l=="number"?{dueDays:l}:{},...i==="timer"&&typeof u=="string"?{until:u}:{},...f&&Object.keys(n).length>0?{keepUi:!0}:{},...d?{uiExtra:d}:{},...c?{extra:c}:{},transitions:Xe(e.transitions).map(p=>Bi(B(p),B(n.eventLabels)))}}function et(t){let e=E(t.id),i=ue(t,pe.definition);return{id:e,name:E(t.name,e),startStep:E(t.startStep),...i?{extra:i}:{},inputs:Xe(t.inputs).map(n=>{let r=B(n),o=E(r.name),s=ue(r,pe.input);return{name:o,label:E(r.label,o),required:r.required===!0,beispiel:E(r.beispiel),...s?{extra:s}:{}}}),steps:Object.entries(B(t.steps)).map(([n,r])=>Ui(n,B(r)))}}function zi(t,e){let i=t.mode==="raw"?t.raw.trim()||"true":he(t.condition),n={to:t.to};return e&&t.event!==null&&t.event!==""&&(n.event=t.event),i!=="true"&&(n.when=i),e&&t.label.trim()!==""&&(n.label=t.label.trim()),e&&t.skipRequired===!0&&t.event!==null&&t.event!==""&&(n.skipRequired=!0),me(n,t.extra)}function On(t){let e={name:t.name,label:t.label,type:t.type};return t.type==="file"&&(t.handler??"")!==""&&(e.handler=t.handler),t.required===!0&&t.type!=="display"&&(e.required=!0),t.sensitive===!0&&(e.sensitive=!0),t.options!==void 0&&(e.options=t.options),me(e,t.extra)}function Dn(t){return{...t.title!==""?{title:t.title}:{},...t.description!==""?{description:t.description}:{},...t.fields.length>0?{fields:t.fields.map(On)}:{},...t.pageTemplateId!==""?{template:t.pageTemplateId}:{},...t.backAllowed?{back:!0}:{},...t.publicVisible!==null?{public:t.publicVisible}:{},...t.sensitiveKeys.length>0?{showSensitive:[...t.sensitiveKeys]}:{}}}function Ki(t){let e={type:t.type},i={};return(t.type==="automatic"||t.type==="interactive")&&t.action&&(e.action=t.action,Object.keys(t.config).length>0&&(e.config=t.config),t.type==="interactive"&&t.actionOn!==null&&(e.actionOn=t.actionOn)),t.type==="approval"?(t.role!==void 0&&(e.role=t.role),t.dueDays!==void 0&&(e.dueDays=t.dueDays),i=Dn(t)):t.type==="interactive"?(i={title:t.title,description:t.description,fields:t.fields.map(On)},t.pageTemplateId&&(i.template=t.pageTemplateId),t.backAllowed&&(i.back=!0),t.publicVisible!==null&&(i.public=t.publicVisible),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])):t.keepUi===!0?i=Dn(t):t.publicVisible!==null&&(i={public:t.publicVisible},t.title!==""&&(i.title=t.title),t.description!==""&&(i.description=t.description),t.pageTemplateId!==""&&(i.template=t.pageTemplateId),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])),i=me(i,t.uiExtra),Object.keys(i).length>0&&(e.ui=i),t.type==="timer"&&(t.delaySeconds!==null&&(e.delaySeconds=t.delaySeconds),t.until!==void 0&&(e.until=t.until)),e.transitions=t.transitions.map(n=>zi(n,t.type==="interactive")),me(e,t.extra)}function U(t){let e={};for(let r of t.steps)e[r.name]=Ki(r);let i={id:t.id,name:t.name,startStep:t.startStep,steps:e},n=t.inputs.filter(r=>r.name.trim()!=="").map(r=>me({name:r.name.trim(),label:r.label.trim()||r.name.trim(),required:r.required,beispiel:r.beispiel.trim()},r.extra));return n.length>0&&(i.inputs=n),me(i,t.extra)}function In(t,e){let i=t.steps[e];if(i===void 0)return t;let n=t.steps.filter((a,l)=>l!==e),r=new Set(n.map(a=>a.name)),o=Gi(i,r),s=n.map(a=>({...a,transitions:a.transitions.map(l=>l.to===i.name&&o!==null?{...l,to:o}:l).filter(l=>r.has(l.to)&&l.to!==a.name)}));return{...t,steps:s,startStep:t.startStep===i.name?o??s[0]?.name??"":t.startStep}}function Gi(t,e){let i=new Set(t.transitions.map(n=>n.to).filter(n=>e.has(n)));return i.size===1?[...i][0]:null}function Pt(t){let e=new Set(t.steps.map(s=>s.name)),i=new Map(t.steps.map(s=>[s.name,s])),n=[],r=new Set,o=t.startStep&&e.has(t.startStep)?[t.startStep]:[];for(;o.length>0;){let s=o.shift();if(!r.has(s)){r.add(s),n.push(s);for(let a of i.get(s)?.transitions??[])e.has(a.to)&&!r.has(a.to)&&o.push(a.to)}}for(let s of t.steps)r.has(s.name)||n.push(s.name);return n}function Ln(t){let e=new Set(t.steps.map(c=>c.name)),i=new Map(t.steps.map(c=>[c.name,c])),n=c=>(i.get(c)?.transitions??[]).filter(d=>e.has(d.to)),r=c=>{let d=new Map,f=[[c,0]];for(;f.length>0;){let[p,m]=f.shift();if(!d.has(p)){d.set(p,m);for(let b of n(p))f.push([b.to,m+1])}}return d},o=(c,d)=>{if(c.length===0)return null;let f=c.map(r),p=null,m=Number.POSITIVE_INFINITY;for(let b of f[0].keys()){if(b===d||!f.every(y=>y.has(b)))continue;let v=Math.max(...f.map(y=>y.get(b)));v<m&&(m=v,p=b)}return p},s=(c,d)=>{let f=[],p=new Set,m=c;for(;m!==null&&e.has(m)&&m!==d&&!p.has(m);){p.add(m),f.push(m);let b=n(m);if(b.length!==1)break;m=b[0].to}return f},a=[],l=new Set,u=t.startStep&&e.has(t.startStep)?t.startStep:null;for(;u!==null&&!l.has(u);){l.add(u);let c=n(u);if(c.length<2){a.push({kind:"step",name:u}),u=c.length===1?c[0].to:null;continue}let d=o(c.map(p=>p.to),u),f=c.map(p=>({condition:Ji(p),isElse:At(p),button:At(p)&&p.event?p.label.trim()||p.event:null,steps:s(p.to,d)}));for(let p of f)for(let m of p.steps)l.add(m);if(a.push({kind:"fork",from:u,lanes:f,merge:d}),d===null){u=null;continue}if(n(d).length>=2){u=d;continue}l.add(d),u=n(d)[0]?.to??null}for(let c of t.steps)l.has(c.name)||a.push({kind:"step",name:c.name});return a}function At(t){if(t.mode==="raw"){let e=t.raw.trim();return e===""||e==="true"}return t.condition.field.trim()===""}function Ji(t){return At(t)?"":t.mode==="raw"?t.raw.trim():he(t.condition)}function Ee(t,e){return{name:t,type:e,action:null,config:{},title:e==="interactive"?t:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function Nn(){return{id:"",name:"",startStep:"",inputs:[],steps:[]}}var Zi={automatic:null,interactive:null,timer:null,workflow:"start_workflow","data-check":"check_data","data-write":"write_data","api-call":"api_call","otp-request":"otp_request","otp-verify":"otp_verify"},Fn=["start_workflow","check_data","write_data","api_call","otp_request","otp_verify"],C={identifierField:"otpIdentifier",codeField:"otpCode",sendEvent:"senden",confirmEvent:"bestaetigen",renewEvent:"neu"};function ee(t){return vn(t)}var Yi=/^[A-Za-z0-9_][A-Za-z0-9_-]*$/;function Rt(t,e,i){let n=i.trim();return n===""?"empty":Yi.test(n)?n!==e&&t.steps.some(r=>r.name===n)?"duplicate":null:"invalid"}function tt(t){let e=new Set(t.steps.map(n=>n.name)),i=1;for(;e.has(`schritt_${i}`);)i++;return`schritt_${i}`}function nt(t,e){return{...Ee(t,e==="interactive"||e==="timer"||e==="otp-request"||e==="otp-verify"?e==="timer"?"timer":"interactive":"automatic"),action:Zi[e]}}function Ct(t,e,i){return{to:t,event:e,label:i,mode:"else",condition:Tt(),raw:"true"}}function Qi(t,e,i){return[{...nt(t,"otp-request"),title:i.requestTitle,description:i.requestDescription,fields:[{name:C.identifierField,label:i.identifierLabel,type:"text"}],actionOn:[C.sendEvent],transitions:[Ct(e,C.sendEvent,i.sendLabel)]},{...nt(e,"otp-verify"),title:i.verifyTitle,description:i.verifyDescription,fields:[{name:C.codeField,label:i.codeLabel,type:"text"}],actionOn:[C.confirmEvent],transitions:[Ct("",C.confirmEvent,i.confirmLabel),Ct(t,C.renewEvent,i.renewLabel)]}]}function Wn(t,e,i){let n=tt(t),r;if(e==="otp-request"||e==="otp-verify"){if(i===void 0)throw new Error("F\xFCr den Best\xE4tigungscode fehlen die Vorgabetexte.");let o=tt({...t,steps:[...t.steps,Ee(n,"interactive")]});r=Qi(n,o,i)}else r=[nt(n,e)];return{name:n,model:{...t,steps:[...t.steps,...r],startStep:t.startStep===""||!t.steps.some(o=>o.name===t.startStep)?n:t.startStep}}}function Vn(t,e,i){let n=i.trim();return n===e||Rt(t,e,n)!==null?t:{...t,startStep:t.startStep===e?n:t.startStep,steps:t.steps.map(r=>({...r,name:r.name===e?n:r.name,transitions:r.transitions.map(o=>o.to===e?{...o,to:n}:o)}))}}function Hn(t,e,i){return Mt(t,e,n=>{if(ee(n)===i)return n;let r=nt(n.name,i),{role:o,dueDays:s,until:a,keepUi:l,...u}=n;return{...u,...l===!0&&r.type!=="interactive"?{keepUi:l}:{},type:r.type,action:r.action,config:{},actionOn:null,title:n.title||r.title,delaySeconds:r.type==="timer"?n.delaySeconds??r.delaySeconds:null}})}function jn(t,e){let{until:i,...n}=t;return{...n,delaySeconds:e}}function Mt(t,e,i){return{...t,steps:t.steps.map(n=>n.name===e?i(n):n)}}function xe(t,e){return typeof t=="string"&&t.trim()!==""?t.trim():e}function it(t,e){let i=[],n=new Set,r=(o,s)=>{o!==""&&!n.has(o)&&(n.add(o),i.push({name:o,origin:s}))};for(let o of t.inputs)r(o.name.trim(),{kind:"input"});for(let o of t.steps){let s={step:o.name};switch(ee(o)){case"data-check":{let a=xe(o.config.as,"checkedValue");r(a,{kind:"data-check",...s}),r(`${a}Found`,{kind:"data-check",...s});let l=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of l)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"data-check",...s});break}case"data-write":{let a=xe(o.config.as,"written");r(a,{kind:"data-write",...s}),r(`${a}Count`,{kind:"data-write",...s});break}case"api-call":{let a=xe(o.config.as,"api");r(`${a}Status`,{kind:"api-call",...s}),r(`${a}Ok`,{kind:"api-call",...s});let l=xe(o.config.endpoint,"");for(let u of l&&e?.(l)?.responseFields||[])r(`${a}_${u.name}`,{kind:"api-call",...s});break}case"workflow":r("startedWorkflow",{kind:"workflow",...s}),r("subWorkflow",{kind:"workflow",...s});break;case"otp-request":r("otpRequested",{kind:"otp",...s});break;case"otp-verify":{let a=xe(o.config.as,"bestaetigt");r(a,{kind:"otp",...s}),r(`${a}Verified`,{kind:"otp",...s});let l=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of l)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"otp",...s});break}case"interactive":for(let a of o.fields)a.type!=="display"&&r(a.name.trim(),{kind:"field",...s});break}}return i}function Xi(t){return t.isElse?t.button!==null?{kind:"button",text:t.button}:{kind:"else",text:""}:{kind:"condition",text:t.condition}}function er(t){let e=new Map(t.steps.map(r=>[r.name,r])),i=new Set,n=e.has(t.startStep)?[t.startStep]:[];for(;n.length>0;){let r=n.shift();if(!i.has(r)){i.add(r);for(let o of e.get(r)?.transitions??[])e.has(o.to)&&n.push(o.to)}}return i}function qn(t){let e=Ln(t),i=er(t),n=[],r=[],o=[],s=null,a=()=>{o.length>0&&(n.push({kind:"chain",steps:o}),o=[])};for(let l of e){if(l.kind==="step"){i.has(l.name)?s?s.tail.push(l.name):o.push(l.name):r.push(l.name);continue}if(s){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail,continues:s.tail.length===0})}let u=s?s.tail.at(-1)??null:o.pop()??null;if(s&&s.tail.length>0){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail.slice(0,-1),continues:!0})}a(),n.push({kind:"fork",prev:u,from:l.from,lanes:l.lanes.map(c=>({label:Xi(c),steps:c.steps})),merge:l.merge,tail:[],continues:!1}),s={tail:[],index:n.length-1}}if(s){let l=n[s.index];l?.kind==="fork"&&(n[s.index]={...l,tail:s.tail})}return a(),r.length>0&&n.push({kind:"unreachable",steps:r}),n}var tr=/^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;function x(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function rt(t){if(!t||t.trim()==="")return null;try{let e=JSON.parse(t);return x(e)?e:null}catch{return null}}function nr(t,e){if(!e.startsWith("#/"))return null;let i=t;for(let n of e.slice(2).split("/")){let r=decodeURIComponent(n).replace(/~1/g,"/").replace(/~0/g,"~");if(!x(i)||!(r in i))return null;i=i[r]}return x(i)?i:null}function Un(t,e,i=0){let n=e.$ref;if(typeof n!="string"||i>16)return e;let r=nr(t,n);return r?Un(t,r,i+1):e}function ir(t){let e=t.type,i=Array.isArray(e)?e:[e];for(let n of i)if(n==="string"||n==="number"||n==="integer"||n==="boolean"||n==="object"||n==="array")return n;return x(t.properties)?"object":x(t.items)?"array":"any"}function Dt(t,e){let i=t[e];return typeof i=="string"&&i.trim()!==""?i:null}function Ot(t,e,i){let n=Un(t,e),r=ir(n),o=Array.isArray(n.required)?n.required.filter(a=>typeof a=="string"):[],s=x(n.properties)?n.properties:{};return{type:r,title:Dt(n,"title"),description:Dt(n,"description"),format:Dt(n,"format"),enumValues:Array.isArray(n.enum)?n.enum:null,properties:i>=16?[]:Object.entries(s).filter(a=>x(a[1])).map(([a,l])=>({name:a,required:o.includes(a),node:Ot(t,l,i+1)})),items:r==="array"&&x(n.items)&&i<16?Ot(t,n.items,i+1):null}}function ot(t){return Ot(t,t,0)}function fe(t,e){return!x(t)||Object.keys(t).length!==1||!("value"in t)?!1:!e||e.type!=="object"||!e.properties.some(i=>i.name==="value")}function Ae(t){return x(t)&&"each"in t}function Te(t){return x(t)&&Array.isArray(t.items)}function zn(t){return typeof t=="string"?tr.exec(t)?.[1]??null:null}function rr(t){return t==null?!1:typeof t=="string"?t.trim()!=="":fe(t)?t.value!==null&&t.value!=="":Ae(t)?typeof t.each=="string"&&t.each.trim()!=="":Te(t)?t.items.length>0:x(t)?Object.keys(t).length>0:!0}function _e(t,e,i=""){let n=[];for(let r of t.properties){if(!r.required)continue;let o=e[r.name];r.node.type==="object"&&x(o)&&!fe(o,r.node)?n.push(..._e(r.node,o,`${i}${r.name}.`)):rr(o)||n.push(i+r.name)}return n}function Pe(t,e,i=""){let n=[];for(let[r,o]of Object.entries(e)){let s=t.properties.find(a=>a.name===r);s?s.node.type==="object"&&x(o)&&!fe(o,s.node)&&n.push(...Pe(s.node,o,`${i}${r}.`)):n.push(i+r)}return n}var F=Symbol("omit");function Bn(t,e){if(typeof t!="string"||/\{\{/.test(t))return t;let i=t.trim();switch(e.type){case"integer":return/^-?\d+$/.test(i)?Number(i):t;case"number":return i!==""&&!Number.isNaN(Number(i))?Number(i):t;case"boolean":{let n=i.toLowerCase();return["1","true","ja","yes","on"].includes(n)?!0:["0","false","nein","no","off"].includes(n)?!1:t}default:return t}}function It(t,e,i){if(e==null)return F;if(fe(e,t)){let r=e.value;return r===null||typeof r=="string"&&r.trim()===""?F:Bn(r,t)}if(typeof e=="string")return e.trim()===""?F:Bn(e,t);if(typeof e=="number"||typeof e=="boolean")return e;if(t.type==="array"){let r=t.items??or(),o=Ae(e)?[e.item]:Te(e)?e.items:null;if(o===null)return F;let s=o.map(a=>It(r,a,!1)).filter(a=>a!==F);return s.length===0&&!i?F:s}if(!x(e))return F;let n={};for(let r of t.properties){let o=It(r.node,e[r.name],r.required);o!==F&&(n[r.name]=o)}return Object.keys(n).length===0&&!i?F:n}function or(){return{type:"any",title:null,description:null,format:null,enumValues:null,properties:[],items:null}}function Kn(t,e){let i=It(t,e,!0);return x(i)?i:{}}function Ce(t,e){let i=t;for(let n of e)typeof n=="number"?i=Array.isArray(i)?i[n]:void 0:i=x(i)?i[n]:void 0;return i}function sr(t){return t===void 0||typeof t=="string"&&t.trim()===""||x(t)&&Object.keys(t).length===0}function Gn(t,e,i){let n=Lt(t,e,i);return x(n)?n:{}}function Lt(t,e,i){if(e.length===0)return sr(i)?void 0:i;let[n,...r]=e;if(typeof n=="number"){let a=Array.isArray(t)?[...t]:[];for(;a.length<n;)a.push({});let l=Lt(a[n],r,i);return a[n]=l===void 0?{}:l,a}let o=x(t)?{...t}:{},s=Lt(o[n],r,i);return s===void 0?delete o[n]:o[n]=s,Object.keys(o).length===0?void 0:o}function Jn(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}function ar(t,e,i){if(!i.endpoint)return[];let n=ge(e.endpoint),r=n===""?void 0:i.endpoint(n);if(!r)return[{code:"api_endpoint_missing",step:t,severity:"error"}];let o=[],s=Jn(e.params);(r.pathParams??[]).some(l=>ge(s[l])==="")&&o.push({code:"api_param_missing",step:t,severity:"error"});let a=rt(r.requestSchema);if(a){let l=ot(a),u=Jn(e.payload);_e(l,u).length>0&&o.push({code:"api_required_unmapped",step:t,severity:"error"}),Pe(l,u).length>0&&o.push({code:"api_unknown_field",step:t,severity:"hint"})}return o}function Nt(t){let e=t.inputs,i={};if(e!==null&&typeof e=="object"&&!Array.isArray(e))for(let[n,r]of Object.entries(e))typeof r=="string"&&r.trim()!==""&&(i[n]=r);return i}function Zn(t,e){let i=[],n=new Set(t.steps.map(s=>s.name)),r=null,o=()=>r??=new Set(it(t).map(s=>s.name));t.id.trim()===""&&i.push({code:"id_missing",step:null,severity:"error"}),t.steps.length>0&&!n.has(t.startStep)&&i.push({code:"start_step_missing",step:null,severity:"error"});for(let s of t.steps){s.transitions.forEach((l,u)=>{n.has(l.to)||i.push({code:"target_unknown",step:s.name,transition:u,severity:"error"})});let a=ee(s);if(a==="otp-request"&&(ge(s.config.entity)===""?i.push({code:"otp_table_missing",step:s.name,severity:"error"}):(ge(s.config.field)===""||ge(s.config.emailField)==="")&&i.push({code:"otp_field_missing",step:s.name,severity:"error"})),a==="otp-verify"&&!t.steps.some(l=>l.action==="otp_request")&&i.push({code:"otp_request_missing",step:s.name,severity:"error"}),a==="workflow"&&e.startInputs){let l=ge(s.config.workflowId),u=Nt(s.config),c=o();l!==""&&e.startInputs(l).some(d=>d.required&&u[d.name]===void 0&&!c.has(d.name))&&i.push({code:"workflow_input_missing",step:s.name,severity:"error"})}a==="api-call"&&i.push(...ar(s.name,s.config,e)),s.type==="interactive"?(s.transitions.length>0&&!s.transitions.some(l=>(l.event??"")!=="")&&i.push({code:"interactive_without_event",step:s.name,severity:"error"}),s.fields.forEach((l,u)=>{l.type==="file"&&(l.handler??"")===""&&i.push({code:"file_without_handler",step:s.name,field:u,severity:"hint"})})):s.type==="automatic"&&(s.action===null||s.action===""?s.transitions.length>0&&i.push({code:"action_missing",step:s.name,severity:"error"}):e.hasAction(s.action)||i.push({code:"action_unknown",step:s.name,severity:"error"}))}return i}function ge(t){return typeof t=="string"?t.trim():""}var lr=400,be=t=>t.type==="approval"?"approval":ee(t),at={complete:!1,actions:[],models:[],writableModels:[],uploadHandlers:[],templates:[],definitions:[],endpoints:[]};async function Yn(t,e){let i=!0,n=async f=>{try{return await f()}catch{return i=!1,[]}},[r,o,s,a,l,u,c,d]=await Promise.all([n(async()=>(await t.actions(e)).actions),n(async()=>(await t.dataModels(!1,e)).models),n(async()=>(await t.dataModels(!0,e)).models),n(async()=>(await t.uploadHandlers(e)).handlers),n(async()=>(await t.templates("email",e)).templates),n(async()=>(await t.templates("page",e)).templates),n(async()=>(await t.definitions(e)).definitions),n(async()=>(await t.apiEndpoints(e)).endpoints)]);return{complete:i,actions:r,models:o,writableModels:s,uploadHandlers:a,templates:[...l,...u],definitions:c,endpoints:d}}function Re(t){let e=null;return(...i)=>((e===null||i.some((n,r)=>n!==e.deps[r]))&&(e={deps:i,result:t(...i)}),e.result)}var Ft=(t,e)=>JSON.stringify({definition:t,status:e}),st=class{constructor(e,i,n,r){this.t=i;this.errorText=n;this.changed=r;this.model=e===null?Nn():et({...e.definition,id:e.id}),this.status=e?.status??"active",this.savedId=e?.id??null,this.version=e?.version??null,this.#t=e?.revision,this.readOnly=e?.readOnly??!1,this.#e=Pt(this.model)[0]??null,this.#l=Ft(U(this.model),this.status)}t;errorText;changed;model;status;#e;selection=0;view="visual";jsonText="";message=null;saving=!1;savedId;version;#t;readOnly;#i=at;#n=null;#s=[];#o=null;#l;#p;#r=new Map;connect(e){this.#n=e,this.#g()}get catalogs(){return this.#i}set catalogs(e){this.#i=e,this.changed()}get isNew(){return this.savedId===null}get selected(){return this.#e}set selected(e){this.#e=e,this.selection++}get step(){return this.model.steps.find(e=>e.name===this.selected)??null}endpoint(e){return this.catalogs.endpoints.find(i=>i.name===e)}#h=Re(e=>Pt(e));get order(){return this.#h(this.model)}#f=Re(e=>qn(e));get sections(){return this.#f(this.model)}get unreachable(){let e=this.sections.at(-1);return e?.kind==="unreachable"?e.steps:[]}#u=Re((e,i)=>it(e,n=>this.endpoint(n)));get variables(){return this.#u(this.model,this.catalogs)}variablesBefore(e){return this.variables.filter(i=>i.origin.kind==="input"||i.origin.step!==e.name).map(i=>i.name)}#d=Re((e,i,n)=>{let{complete:r,actions:o,definitions:s}=i,a=Zn(e,{hasAction:c=>!r||o.some(d=>d.key===c),...r?{startInputs:c=>s.find(d=>d.id===c)?.structure?.inputs??[],endpoint:c=>this.endpoint(c)}:{}}),l=c=>`${c.code}|${c.step}|${c.transition??""}`,u=new Set(a.map(l));return[...a.map(c=>({...c,message:this.t(`validation.${c.code}`)})),...n.filter(c=>!u.has(l(c))).map(c=>({...c,severity:"error"}))]});get issues(){return this.#d(this.model,this.catalogs,this.#s)}get errors(){return this.issues.filter(e=>e.severity==="error")}#m=Re((e,i,n)=>{let r=n===null?U(e):Wt(n);return r===null?null:Ft(r,i)});get dirty(){let e=this.view==="json"?this.jsonText:null;return!this.readOnly&&this.#m(this.model,this.status,e)!==this.#l}update(e){this.readOnly||(this.message=null,this.model=e(this.model),this.#g(),this.changed())}updateStep(e,i){this.update(n=>Mt(n,e,i))}setConfig(e,i,n){this.updateStep(e.name,r=>{let{[i]:o,...s}=r.config,a=n===""||n===!1||n===void 0||Array.isArray(n)&&n.length===0;return{...r,config:a?s:{...s,[i]:n}}})}select(e){this.message=null,this.selected=e,this.changed()}setStatus(e){this.message=null,this.status=e,this.changed()}add(e){if(!this.readOnly){if(e==="approval"){let i=tt(this.model);this.update(n=>({...n,steps:[...n.steps,{...Ee(i,"approval"),role:""}],startStep:n.steps.some(r=>r.name===n.startStep)?n.startStep:i})),this.selected=i}else{let i=o=>this.t(`otp.default.${o}`),{model:n,name:r}=Wn(this.model,e,{requestTitle:i("requestTitle"),requestDescription:i("requestDescription"),identifierLabel:i("identifierLabel"),sendLabel:i("sendLabel"),verifyTitle:i("verifyTitle"),verifyDescription:i("verifyDescription"),codeLabel:i("codeLabel"),confirmLabel:i("confirmLabel"),renewLabel:i("renewLabel")});this.update(()=>n),this.selected=r}this.changed()}}setKind(e,i){this.update(n=>Hn(n,e,i))}rename(e,i){let n=Rt(this.model,e,i);return n!==null?this.t(`editor.step.nameError.${n}`):(this.update(r=>Vn(r,e,i)),this.selected===e&&(this.#e=i.trim(),this.changed()),null)}remove(e){let{model:i,selected:n}=this;this.update(r=>In(r,r.steps.findIndex(o=>o.name===e))),this.model!==i&&(n===e&&(this.selected=this.order[0]??null),this.message={ok:!0,text:this.t("editor.step.deleted",{name:e}),undo:()=>{this.update(()=>i),this.selected=n,this.changed()}},this.changed())}choice(e){return this.#r.get(e)}setChoice(e,i){i===void 0?this.#r.delete(e):this.#r.set(e,i),this.changed()}setView(e){e!==this.view&&(e==="json"?(this.jsonText=JSON.stringify(U(this.model),null,2),this.message=null,this.view="json",this.changed()):this.#c())}setJson(e){this.message=null,this.jsonText=e,this.changed()}#c(){let e=Wt(this.jsonText);if(e===null){this.#a(this.t("editor.message.jsonInvalidSwitch"));return}this.readOnly||(this.model=et(e)),this.step===null&&(this.selected=this.order[0]??null),this.message=null,this.view="visual",this.#g(),this.changed()}#g(){clearTimeout(this.#p);let{model:e}=this;this.#n===null||this.readOnly||e.steps.length===0||(this.#p=setTimeout(()=>{let i=U({...e,id:e.id.trim()||"neu"});this.#n?.validateDefinition(i).then(({errors:n})=>{this.model===e&&(this.#s=n,this.#o=e,this.changed())},()=>{})},lr))}#a(e){return this.message={ok:!1,text:e},this.changed(),null}async save(e=!1){let i=this.#n;if(i===null||this.readOnly||this.saving)return null;let{model:n,status:r,view:o,jsonText:s}=this,a=o==="json"?Wt(s):U(n);if(a===null)return this.#a(this.t("editor.message.jsonInvalid"));let l=f=>typeof a[f]=="string"?a[f].trim():"",u=l("id"),c=l("name")||u;if(u==="")return this.#a(this.t("editor.message.idMissing"));let d=this.#d(n,this.catalogs,this.#o===n?this.#s:[]);if(o==="visual"&&r==="active"&&d.some(f=>f.severity==="error"))return this.#a(this.t("editor.issues.activeBlocked"));this.saving=!0,this.message=null,this.changed();try{let f=await i.saveDefinition(u,{definition:a,name:c,status:r,...u!==this.savedId?{create:!0}:e||this.#t===void 0?{}:{revision:this.#t}}),p=o==="json"?et({...a,id:u,name:c}):{...n,id:u,name:c};return this.#l=Ft(U(p),f.status),o==="json"&&this.view==="json"&&this.jsonText===s?(this.model=p,this.jsonText=JSON.stringify(U(p),null,2)):o==="visual"&&(this.model={...this.model,id:u,name:this.model.name===n.name?c:this.model.name}),this.status===r&&(this.status=f.status),this.savedId=f.id,this.version=f.version,this.#t=f.revision,(this.model.steps===n.steps||o==="json")&&(this.#s=f.validation,this.#o=this.model),this.message={ok:!0,text:this.t("editor.message.saved",{id:u,version:f.version,status:this.t(`status.definition.${f.status}`).toLocaleLowerCase("de")})},f}catch(f){let p=D.from(f);if(p.code==="exists")return this.#a(this.t("editor.message.idTaken",{id:u}));if(p.code==="stale")return this.#a(this.t("editor.message.stale")),"stale";let m=["id","name"].flatMap(b=>(p.fields[b]??[]).map(v=>`${this.t(`editor.${b}`)}: ${v}`));return m.length>0?this.#a(m.join(" ")):p.errors.length===0?this.#a(this.errorText(p)):(this.model===n&&(this.#s=p.errors,this.#o=n),this.#a(p.errors.map(b=>b.message).join("; ")))}finally{this.saving=!1,this.changed()}}};function Wt(t){try{let e=JSON.parse(t);return e!==null&&typeof e=="object"&&!Array.isArray(e)?e:null}catch{return null}}var Qn=h`<svg class="arrow" viewBox="0 0 22 10" aria-hidden="true">
  <path d="M1 5h18M15 1.5 19 5l-4 3.5" />
</svg>`;function Xn(t,e,i){let{store:n,t:r}=t,o=new Map(n.model.steps.map(d=>[d.name,be(d)])),s=new Set(n.errors.map(d=>d.step)),a=d=>{let f=o.get(d)??"automatic";return h`<button
      type="button"
      class="tile ${s.has(d)?"invalid":""}"
      part="tile"
      data-kind=${f}
      aria-pressed=${String(n.selected===d)}
      @click=${()=>n.select(d)}
    >
      ${ce(f)}${d}
      ${s.has(d)?h`<span class="sr-only">(${r("editor.step.issues")})</span>`:g}
    </button>`},l=(d,f=!1)=>d.map((p,m)=>h`${f||m>0?Qn:g}${a(p)}`),u=(d,f)=>h`<svg class="bundle" height=${d} viewBox="0 0 56 ${d}" aria-hidden="true">
      ${f.map(p=>T`<path d=${p} />`)}
    </svg>`,c=d=>{let{height:f}=Qe(d.lanes.length);return h`<div class="fork" data-fork>
      ${d.prev===null?g:h`${a(d.prev)}${Qn}`} ${a(d.from)}
      ${u(f,Cn(d.lanes.length))}
      <div>
        ${d.lanes.map(({label:p,steps:m})=>h`<div class="lane" data-lane>
              <span class="condition ${p.kind}"
                >${p.kind==="condition"?p.text:p.kind==="button"?r("editor.flow.button",{label:p.text}):r("editor.flow.else")}</span
              >
              ${l(m,!0)}
              ${d.merge===null?g:h`<span class="fill" aria-hidden="true"></span>`}
            </div>`)}
      </div>
      ${d.merge===null?g:h`<span class="sr-only">${r("editor.flow.merge")}</span>
              ${u(f,Rn(d.lanes.length))} ${a(d.merge)} ${l(d.tail,!0)}
              ${d.continues?h`<span aria-hidden="true">…</span>`:g}`}
    </div>`};return h`<section class="block" part="flow" aria-labelledby="flow-title">
    <div class="head">
      <h3 id="flow-title" part="subtitle">${r("editor.flow.title")}</h3>
      <button
        type="button"
        part="button"
        aria-expanded=${String(!e)}
        aria-label="${r("editor.flow.label")}: ${r(e?"editor.flow.expand":"editor.flow.collapse")}"
        @click=${i}
      >
        ${r(e?"editor.flow.expand":"editor.flow.collapse")}
      </button>
    </div>
    ${e?g:n.sections.length===0?t.hint(r("editor.flow.empty")):h`<div class="frame" part="flow-frame">
              ${n.sections.map((d,f)=>d.kind==="chain"?h`<div class="chain">${l(d.steps,f>0)}</div>`:d.kind==="fork"?c(d):h`<div class="chain unreachable">
                        <span class="hint" part="hint">${r("editor.flow.unreachable")}</span>
                        ${d.steps.map(a)}
                      </div>`)}
            </div>`}
  </section>`}var dt=class{constructor(e,i){this.t=e;this.focus=i}t;focus;get readOnly(){return!1}text(e){return this.#e(e,h`<input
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
        aria-describedby=${lt(e)}
        .value=${le(e.value)}
        @input=${i=>e.set(i.target.value)}
      />`)}area(e){return this.#e(e,h`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":g}
        maxlength=${e.maxLength??g}
        rows=${e.rows??g}
        spellcheck=${e.mono?"false":g}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":g}
        aria-describedby=${lt(e)}
        .value=${le(e.value)}
        @input=${i=>e.set(i.target.value)}
      ></textarea>`)}select(e){let i=e.value===""||e.options.some(n=>n.value===e.value);return this.#e(e,h`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":g}
          aria-describedby=${lt(e)}
          @change=${n=>e.set(n.target.value)}
        >
          ${e.none===void 0?g:h`<option value="">${e.none}</option>`}
          ${e.options.map(n=>h`<option value=${n.value}>${n.label}</option>`)}
          ${i?g:h`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??g}`)}check(e){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??g}
          part="checkbox"
          ?disabled=${this.readOnly||e.disabled}
          aria-describedby=${lt(e)}
          .checked=${le(e.checked)}
          @change=${i=>e.set(i.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return h`<p class="hint wide" part="hint">${e}</p>`}add(e,i,n,r){return this.readOnly?g:h`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{n(),this.focus(Me(r),Me(e))}}
        >
          ${i}
        </button>`}order(e,i,n,r,o){let s=(a,l)=>{let u=this.t(`editor.order.${a}`,{name:r}),c=a==="up"?"down":"up";return h`<button
        type="button"
        class="order"
        part="button button-order"
        id="${e(i)}-${a}"
        aria-label=${u}
        title=${u}
        ?disabled=${l<0||l>=n}
        @click=${()=>{o(l),this.focus(`${Me(`${e(l)}-${a}`)}:not([disabled])`,Me(`${e(l)}-${c}`))}}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${T`<path d=${a==="up"?"M3 10l5-5 5 5":"M3 6l5 5 5-5"} />`}
        </svg>
      </button>`};return this.readOnly||n<2?g:h`${s("up",i-1)} ${s("down",i+1)}`}remove(e,i,n,r=null){return this.readOnly?g:h`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${r??e}
          ?data-locked=${r!==null}
          aria-disabled=${r===null?g:"true"}
          @click=${()=>{r===null&&(i(),this.focus(Me(n)))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${T`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,i){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${i} ${this.#t(e)}
    </div>`}#t(e){return h`${e.error?h`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:g}
    ${e.hint?h`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:g}`}},Me=t=>`[id="${CSS.escape(t)}"]`;function De(t,e,i){let n=[...t];return n.splice(i,0,...n.splice(e,1)),n}function lt(t){return[t.error?`${t.id}-error`:"",t.hint?`${t.id}-hint`:""].filter(e=>e).join(" ")||g}function Vt(t){for(let e of t.querySelectorAll("select[data-value]")){let i=e.dataset.value;e.value!==i&&(e.value=i)}}var ct=class extends dt{constructor(i,n,r){super(n,r);this.store=i}store;get readOnly(){return this.store.readOnly}};function S(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function te(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var Ht=t=>Array.isArray(t)?t.filter(e=>typeof e=="string"):[],z=t=>`{{${t}}}`,Oe=t=>t.map(e=>({value:e.name,label:`${e.label} (${e.name})`})),K=t=>t.map(e=>({value:e.id,label:`${e.name} (${e.id})`}));var ei={"step.kind.automatic":"Automatisch","step.kind.interactive":"Interaktiv","step.kind.timer":"Timer","step.kind.workflow":"Workflow","step.kind.data-check":"Datencheck","step.kind.data-write":"Daten schreiben","step.kind.api-call":"API-Aufruf","step.kind.automatic.description":"L\xE4uft im Hintergrund und f\xFChrt eine Aktion aus.","step.kind.interactive.description":"H\xE4lt an und zeigt dem Benutzer eine Seite.","step.kind.timer.description":"Wartet eine festgelegte Zeit.","step.kind.workflow.description":"St\xF6sst einen anderen Workflow an.","step.kind.data-check.description":"Liest einen Wert aus einer Tabelle.","step.kind.data-write.description":"\xC4ndert Werte in einer Tabelle.","step.kind.api-call.description":"Ruft einen Endpunkt einer REST-Verbindung auf.","step.kind.otp-request":"Code anfordern","step.kind.otp-verify":"Code pr\xFCfen","step.kind.otp-request.description":"Best\xE4tigung per E-Mail-Code: legt \xABCode anfordern\xBB und \xABCode pr\xFCfen\xBB an.","step.kind.otp-verify.description":"Pr\xFCft den Code, der per E-Mail kam.","editor.id":"Workflow-ID","editor.id.placeholder":"workflow-id","editor.name":"Anzeigename","editor.version.title":"Gespeicherte Fassung","editor.version.new":"neu","editor.status.label":"Status beim n\xE4chsten Speichern","editor.status.active.hint":"Aktiv: Speichern erzeugt eine neue Version, neue Durchl\xE4ufe nutzen sie.","editor.status.draft.hint":"Entwurf: keine neue Version, wird nicht gestartet.","editor.status.inactive.hint":"Inaktiv: keine neue Version, wird nicht gestartet.","editor.view.label":"Ansicht","editor.view.visual":"Visuell","editor.view.json":"JSON","editor.readOnly":"\xC4ltere Version \u2013 schreibgesch\xFCtzt.","editor.loading":"Wird geladen \u2026","editor.message.saved":"Gespeichert: {id} v{version} ({status}).","editor.message.idMissing":"Bitte eine ID f\xFCr den Workflow angeben.","editor.message.jsonInvalid":"Ung\xFCltiges JSON.","editor.message.jsonInvalidSwitch":"Ung\xFCltiges JSON \u2013 bitte korrigieren.","editor.issues.title":"{n} Schritt(e) brauchen Aufmerksamkeit","editor.issues.titleOne":"1 Schritt braucht Aufmerksamkeit","editor.issues.general":"Ablauf","editor.issues.activeBlocked":"Mit Status \xABAktiv\xBB kann erst gespeichert werden, wenn alle Hinweise behoben sind. Als Entwurf l\xE4sst sich der Stand sichern.","editor.flow.title":"Ablauf","editor.flow.label":"Ablauf-Vorschau","editor.flow.collapse":"Einklappen","editor.flow.expand":"Ausklappen","editor.flow.empty":"noch keine Schritte","editor.flow.else":"Sonst","editor.flow.merge":"Zusammenf\xFChrung","editor.flow.button":"Knopf \xAB{label}\xBB","editor.flow.unreachable":"Nicht erreichbar","editor.side.label":"Ablauf-Einstellungen","editor.steps.title":"Schritte","editor.steps.add":"+ Schritt","editor.steps.delete":"{name} l\xF6schen","editor.steps.start":"Start","editor.steps.unreachable":"vom Start aus nicht erreichbar","editor.step.deleted":"Schritt \xAB{name}\xBB gel\xF6scht.","editor.startStep":"Start-Schritt","editor.inputs.title":"Startkontext","editor.inputs.add":"+ Angabe","editor.inputs.name":"Name","editor.inputs.required":"Pflicht","editor.inputs.label":"Label","editor.inputs.example":"Beispiel","editor.inputs.remove":"Angabe {name} entfernen","editor.inputs.empty":"Keine Angaben: Beim Start wird nichts gepr\xFCft.","editor.vars.title":"Kontext-Variablen","editor.vars.empty":"Noch keine. Sie entstehen aus dem Startkontext, aus Eingabefeldern und aus Datencheck-Schritten.","editor.vars.origin.input":"Startkontext","editor.vars.origin.data-check":"Datencheck \xAB{step}\xBB","editor.vars.origin.data-write":"Schreib-Schritt \xAB{step}\xBB","editor.vars.origin.otp":"Best\xE4tigungscode \xAB{step}\xBB","editor.vars.origin.workflow":"Workflow-Schritt \xAB{step}\xBB","editor.vars.origin.api-call":"API-Aufruf \xAB{step}\xBB","editor.vars.origin.field":"Eingabe in \xAB{step}\xBB","editor.detail.empty.title":"Kein Schritt ausgew\xE4hlt","editor.detail.empty.text":"W\xE4hle links einen Schritt oder f\xFCge unten einen hinzu.","editor.step.name":"Schrittname","editor.step.nameHint":"Name im Ablauf: {name} \xB7 Umbenennen zieht \xDCberg\xE4nge und Start-Schritt mit.","editor.step.nameHintStart":"Name im Ablauf: {name} \xB7 Start-Schritt \xB7 Umbenennen zieht \xDCberg\xE4nge mit.","editor.step.nameError.empty":"Bitte einen Namen angeben.","editor.step.nameError.invalid":"Nur Buchstaben, Ziffern, _ und -, ohne Leerzeichen.","editor.step.nameError.duplicate":"Diesen Namen hat schon ein anderer Schritt.","editor.step.kind":"Schritt-Art","editor.step.public":"Auf der \xF6ffentlichen Seite","editor.step.public.default":"Standard \u2014 nur Eingabe-Schritte","editor.step.public.show":"Anzeigen","editor.step.public.hide":"Ausblenden","editor.step.template":"Seitenvorlage (optional)","editor.step.template.none":"\u2014 keine \u2014","editor.step.template.hint":"Mit Vorlage erscheint ihr Inhalt oberhalb der Felder.","editor.step.title":"\xDCberschrift","editor.step.titlePublic":"\xDCberschrift (auf der \xF6ffentlichen Seite)","editor.step.description":"Beschreibung","editor.step.sensitive":"Heikle Felder freigeben (optional)","editor.step.sensitive.hint":"Kontext-Schl\xFCssel, mit Komma getrennt \u2014 etwa \xABp_iban, p_ahv_nummer\xBB. Ohne Freigabe bleiben heikle Werte auf der \xF6ffentlichen Seite leer, auch wenn die Seitenvorlage einen Platzhalter darauf hat. Gilt nur f\xFCr diesen Schritt.","editor.step.back":"Ein Schritt zur\xFCck erlaubt","editor.step.back.hint":"F\xFChrt zum zuletzt besuchten interaktiven Schritt. Bereits Geschehenes, etwa eine versendete Mail, wird nicht r\xFCckg\xE4ngig gemacht.","editor.step.issues":"Hinweise zu diesem Schritt","editor.fields.title":"Eingabefelder","editor.fields.add":"+ Feld","editor.fields.name":"Name","editor.fields.label":"Label","editor.fields.type":"Typ","editor.fields.remove":"Feld {name} entfernen","editor.fields.type.text":"Text","editor.fields.type.boolean":"Ja/Nein","editor.fields.type.file":"Datei","editor.fields.type.display":"Nur anzeigen","editor.fields.display.hint":"Zeigt den Kontextwert {{{name}}} und nimmt keine Eingabe an.","editor.fields.handler":"Pr\xFCfung","editor.fields.handler.none":"\u2014 Pr\xFCfung w\xE4hlen \u2014","editor.fields.handler.missing":"Ohne Pr\xFCfung wird jede hochgeladene Datei abgelehnt.","editor.fields.handler.empty":"Die Host-App bietet keine Datei-Pr\xFCfungen an.","editor.fields.new.label":"Feld","editor.fields.required":"Pflichtfeld","editor.fields.required.hint.boolean":"Ohne Haken geht es nicht weiter.","editor.fields.required.hint":"Leer geht es nicht weiter.","editor.action":"Aktion","editor.action.none":"\u2014 Aktion w\xE4hlen \u2014","editor.action.empty":"Keine Aktionen verf\xFCgbar.","editor.action.templateInline":"\u2014 eigenes (inline) \u2014","editor.action.templateOverrides":"Die Vorlage \xFCberschreibt Betreff und Inhalt beim Versand.","editor.action.yes":"Ja","editor.timer.wait":"Wartezeit","editor.timer.unit":"Einheit","editor.timer.minutes":"Minuten","editor.timer.hours":"Stunden","editor.timer.days":"Tage","editor.workflow.target":"Workflow","editor.workflow.none":"\u2014 Workflow w\xE4hlen \u2014","editor.workflow.wait":"Auf Abschluss warten","editor.workflow.inputs":"Startkontext","editor.workflow.inputs.none":"Dieser Ablauf verlangt keinen Startkontext. Er erh\xE4lt den ganzen \xF6ffentlichen Kontext.","editor.workflow.inputs.hint":"Der Ablauf erh\xE4lt den ganzen \xF6ffentlichen Kontext; hier zugeordnete Werte gehen vor.","editor.workflow.inputs.required":"Pflicht","editor.workflow.inputs.unset":"\u2014 nicht zugeordnet \u2014","editor.workflow.inputs.custom":"Eigener Wert \u2026","editor.workflow.inputs.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.workflow.inputs.inherited":"Wird aus {{{name}}} \xFCbernommen.","editor.workflow.inputs.missing":"Pflichtfeld: bitte zuordnen.","editor.api.endpoint":"Endpunkt","editor.api.endpoint.none":"Endpunkt w\xE4hlen \u2026","editor.api.endpoint.empty":"Noch keine Endpunkte. Ein Admin legt sie unter \xABDatenquellen\xBB \u2192 \xABEndpunkte\xBB an.","editor.api.endpoint.info":"{method} {path} \xB7 {connection}","editor.api.endpoint.unknown":"Den Endpunkt \xAB{name}\xBB gibt es nicht (mehr).","editor.api.params":"Pfad-Parameter","editor.api.query":"Query-Parameter","editor.api.query.hint":"Leere Werte werden nicht angeh\xE4ngt.","editor.api.query.add":"+ Parameter","editor.api.query.key":"Name","editor.api.query.remove":"Parameter entfernen","editor.api.payload":"Payload","editor.api.payload.none":"Dieser Endpunkt sendet keinen Payload.","editor.api.payload.hint":"Leere optionale Felder, Objekte und Listen werden nicht gesendet. Pflichtfelder sind markiert.","editor.api.required":"Pflicht","editor.api.unset":"\u2014 nicht zugeordnet \u2014","editor.api.custom":"Eigener Wert \u2026","editor.api.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.api.missing":"Pflichtfeld: bitte zuordnen.","editor.api.array.fixed":"Feste Eintr\xE4ge","editor.api.array.each":"Aus Liste","editor.api.array.whole":"Ganze Variable","editor.api.array.mode":"Belegung der Liste {name}","editor.api.array.source":"Liste aus dem Kontext","editor.api.array.entry":"Eintrag {n}","editor.api.array.add":"+ Eintrag","editor.api.array.remove":"Eintrag entfernen","editor.api.array.itemHint":"Je Element: {{item}} oder {{item.feld}}.","editor.api.array.element":"Je Element","editor.api.preview":"Vorschau des Payloads","editor.api.preview.hint":"Werte als Platzhalter; was zur Laufzeit leer ist, f\xE4llt weg. Bei \xABAus Liste\xBB steht ein Element.","editor.api.as":"Ergebnis-Variable","editor.api.asHint":"Ergebnis in {vars}.","editor.api.unknownFields":"Zugeordnet, aber nicht im Schema (wird nicht gesendet): {paths}.","editor.workflow.wait.hint":"Ohne H\xE4kchen l\xE4uft dieser Ablauf sofort weiter; mit H\xE4kchen wartet er auf das Ergebnis.","editor.data.table":"Tabelle","editor.data.table.none":"\u2014 Tabelle w\xE4hlen \u2014","editor.data.table.writeHint":"Nur Tabellen, die die Host-App zum Schreiben freigegeben hat.","editor.data.table.empty":"Die Host-App hat keine Tabellen freigegeben.","editor.data.id":"Datensatz-ID (z. B. {{antrag_id}})","editor.data.field":"Feld","editor.data.field.none":"\u2014 Feld w\xE4hlen \u2014","editor.data.fields":"Weitere Felder (nur anzeigen)","editor.data.fields.first":"Erst eine Tabelle w\xE4hlen.","editor.data.fields.hint":"Im Kontext als {vars}.","editor.data.as":"Ergebnis-Variable","editor.data.check.asHint":"Ergibt {{{as}}} und {{{as}}Found}, damit der Ablauf auch auf \xABnicht gefunden\xBB verzweigen kann.","editor.data.write.values":"Zu schreibende Felder","editor.data.write.value":"Wert","editor.data.write.valuePlaceholder":"Wert, {{platzhalter}} oder {{now}}","editor.data.write.conditional":"nur unter einer Bedingung","editor.data.write.when":"Nur wenn","editor.data.write.else":"Sonst","editor.data.write.elsePlaceholder":"leer lassen = Spalte unver\xE4ndert","editor.data.write.elseHint":"Leer lassen heisst: Die Spalte bleibt, wie sie ist. Um sie auf leer zu setzen, einen leeren Wert ausdr\xFCcklich eintragen, etwa ''.","editor.data.write.timeHint":"Zeitwerte: {{now}} Datum, {{now.datetime}} Zeitpunkt, {{now.year}} Jahr. Geschrieben wird immer genau ein Datensatz.","editor.data.write.create":"Datensatz anlegen, wenn es ihn noch nicht gibt","editor.data.write.createHint":"Ohne H\xE4kchen \xE4ndert der Schritt nur einen bestehenden Datensatz. Mit H\xE4kchen legt er ihn an, falls er fehlt.","editor.data.write.asHint":"Ergibt {{{as}}} und {{{as}}Count}. \xABNichts geschrieben\xBB ist ein Ergebnis, kein Fehler.","editor.otp.table.hint":"In dieser Tabelle wird die Eingabe gesucht.","editor.otp.field":"Suchfeld","editor.otp.field.hint":"Wird mit der Eingabe verglichen, z. B. E-Mail oder Mitgliedernummer.","editor.otp.emailField":"E-Mail-Feld","editor.otp.emailField.hint":"An diese Adresse geht der Code.","editor.otp.inputLabel":"Beschriftung des Eingabefelds","editor.otp.template":"E-Mail-Vorlage","editor.otp.template.none":"\u2014 Standardtext \u2014","editor.otp.template.hint":"In der Vorlage steht der Code als {{otpCode}}, die G\xFCltigkeit als {{otpMinutes}}.","editor.otp.minutes":"G\xFCltigkeit (Minuten)","editor.otp.neutral":"Gibt es keinen passenden Datensatz, geht keine Mail hinaus; die Person sieht trotzdem die Code-Eingabe. So l\xE4sst sich nicht ausprobieren, welche Angaben es gibt.","editor.otp.verify.request":"Pr\xFCft den Code aus \xAB{name}\xBB.","editor.otp.verify.noRequest":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","editor.otp.verify.asHint":"Ergibt {{{as}}} (ID des Datensatzes) und {{{as}}Verified}. Die weiteren Felder erscheinen als {vars}.","editor.otp.attempts":"Versuche je Code","otp.default.requestTitle":"Best\xE4tigung","otp.default.requestDescription":"Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.","otp.default.identifierLabel":"E-Mail-Adresse","otp.default.sendLabel":"Code senden","otp.default.verifyTitle":"Code eingeben","otp.default.verifyDescription":"Bitte den Code aus der E-Mail eingeben.","otp.default.codeLabel":"Code","otp.default.confirmLabel":"Best\xE4tigen","otp.default.renewLabel":"Neuen Code anfordern","editor.transitions.titleInteractive":"\xDCberg\xE4nge \u2014 was passiert nach dem Absenden?","editor.transitions.title":"\xDCberg\xE4nge \u2014 was passiert danach?","editor.transitions.add":"+ \xDCbergang","editor.transitions.id":"\xFCbergang_{n}","editor.transitions.hint":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft.","editor.transitions.hintInteractive":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft. Jedes Ereignis erscheint als Knopf.","editor.transitions.empty":"Noch keine \xDCberg\xE4nge \u2013 ohne \xDCbergang endet der Ablauf hier.","editor.transitions.on":"bei","editor.transitions.event":"Ereignis","editor.transitions.button":"Knopf","editor.transitions.skipRequired":"ohne Pflichtpr\xFCfung","editor.transitions.skipRequired.title":"Dieser Knopf geht auch mit leeren Pflichtfeldern weiter, etwa \xABAbbrechen\xBB.","editor.transitions.elseGoto":"Sonst \u2192 gehe zu","editor.transitions.goto":"\u2192 gehe zu","editor.transitions.target":"Ziel","editor.transitions.target.none":"\u2014 Ziel w\xE4hlen \u2014","editor.transitions.unconditional":"bedingungslos","editor.transitions.addCondition":"Bedingung\u2026","editor.transitions.remove":"\xDCbergang entfernen","editor.transitions.mode":"Eingabeart der Bedingung","editor.transitions.mode.assistant":"Assistent","editor.transitions.mode.raw":"Erweitert","editor.transitions.if":"Wenn","editor.transitions.field":"Feld","editor.transitions.op":"Vergleich","editor.transitions.value":"Wert","editor.transitions.expression":"Ausdruck","editor.transitions.valueHint":"Zahlen gelten als Zahl, \xABja\xBB, \xABwahr\xBB, \xABtrue\xBB als wahr, alles andere als Text.","editor.transitions.preview":"So sieht die Person den Schritt:","editor.transitions.op.==":"ist","editor.transitions.op.!=":"ist nicht","editor.transitions.op.>":"gr\xF6\xDFer als","editor.transitions.op.<":"kleiner als","editor.transitions.op.>=":"gr\xF6\xDFer/gleich","editor.transitions.op.<=":"kleiner/gleich","editor.add.title":"Schritt hinzuf\xFCgen","editor.add.otp":"Best\xE4tigungscode","editor.json.label":"Definition","editor.json.hint":"\xC4nderungen im JSON werden erst nach der \xDCbernahme in die visuelle Ansicht wirksam. \xABSpeichern\xBB speichert hier den Text.","editor.json.apply":"Zur visuellen Ansicht \xFCbernehmen","validation.id_missing":"Bitte eine ID f\xFCr den Workflow angeben.","validation.start_step_missing":"Der Start-Schritt fehlt.","validation.target_unknown":"Ein \xDCbergang zeigt auf einen Schritt, den es nicht gibt.","validation.interactive_without_event":"Ein interaktiver Schritt braucht mindestens einen \xDCbergang mit Knopf.","validation.action_missing":"Keine Aktion gew\xE4hlt.","validation.action_unknown":"Diese Aktion ist nicht verf\xFCgbar.","validation.file_without_handler":"Ein Datei-Feld hat keine Pr\xFCfung.","validation.otp_table_missing":"Keine Tabelle gew\xE4hlt.","validation.otp_field_missing":"Suchfeld oder E-Mail-Feld fehlt.","validation.otp_request_missing":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","validation.api_endpoint_missing":"Kein oder ein unbekannter Endpunkt gew\xE4hlt.","validation.api_param_missing":"Ein Pfad-Parameter hat keinen Wert.","validation.api_required_unmapped":"Ein Pflichtfeld des Payloads ist nicht zugeordnet.","validation.api_unknown_field":"Zugeordnete Felder, die das Schema nicht kennt.","validation.workflow_input_missing":"Ein Pflichtfeld des Startkontexts ist weder zugeordnet noch als Variable vorhanden.","editor.newTitle":"Neuer Workflow","editor.message.idTaken":"Die ID \xAB{id}\xBB ist schon vergeben.","editor.message.stale":"Nicht gespeichert: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.stale.title":"Workflow inzwischen ge\xE4ndert","editor.stale.text":"Jemand hat diesen Workflow ge\xE4ndert, seit du ihn ge\xF6ffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.","editor.stale.overwrite":"Trotzdem speichern","editor.catalogs.failed":"Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.","step.kind.approval":"Freigabe","step.kind.approval.description":"Wartet, bis eine Person mit der Rolle entscheidet.","editor.approval.role":"Rolle","editor.approval.role.hint":"Wer sie hat, entscheidet. Ein Formular muss vorangehen; Ablehnen beendet den Ablauf.","editor.approval.dueDays":"Frist in Tagen (optional)","editor.approval.dueDays.hint":"Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.","editor.order.up":"{name} nach oben","editor.order.down":"{name} nach unten","editor.order.field":"Feld {name}","editor.order.transition":"\xDCbergang {n}","editor.fields.sensitive":"Heikles Feld","editor.fields.sensitive.hint":"Die API gibt den Wert nicht aus.","editor.fields.options":"Beschriftungen: {list}","editor.fields.options.hint":"Sie benennen gespeicherte Werte und ergeben keine Auswahlliste. \xC4ndern in der JSON-Ansicht.","editor.fields.options.position":"Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. F\xFCr andere Werte braucht es \xABvalue\xBB und \xABlabel\xBB.","editor.timer.until":"Wartet bis \xAB{until}\xBB. Eine Wartezeit ersetzt diesen Ausdruck.","editor.html.failed":"Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext l\xE4sst sich trotzdem bearbeiten."};var ti={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var ni={...ti,"html.toolbar":"Formatierung","html.bold":"Fett","html.italic":"Kursiv","html.underline":"Unterstrichen","html.strike":"Durchgestrichen","html.bulletList":"\u2022 Liste","html.orderedList":"1. Liste","html.quote":"Zitat","html.alignLeft":"Linksb\xFCndig","html.alignCenter":"Zentriert","html.alignRight":"Rechtsb\xFCndig","html.link":"Link","html.undo":"R\xFCckg\xE4ngig","html.redo":"Wiederholen","html.clear":"Formatierung entfernen","html.placeholder":"Platzhalter","html.placeholder.choose":"Platzhalter\u2026","html.placeholder.custom":"eigener Platzhalter","html.placeholder.insert":"einf\xFCgen","html.image":"Bild","html.imageUrl":"Bild-URL","html.button":"Button","html.rule":"Trenner","html.columns":"2 Spalten","html.table":"Tabelle","html.rowAdd":"Zeile +","html.rowDelete":"Zeile \u2212","html.colAdd":"Spalte +","html.colDelete":"Spalte \u2212","html.headerRow":"Kopfzeile","html.tableDelete":"Tabelle entfernen","html.source":"HTML","html.preview":"Vorschau","html.previewTitle":"Vorschau mit Beispielwerten","html.sample":"[Beispielwert {name}]","html.unlink":"Link entfernen","html.url":"Adresse","html.urlInvalid":"Bitte eine Adresse mit https:// (bei Links auch mailto:) oder einen Platzhalter angeben.","html.text":"Text","html.apply":"\xDCbernehmen","templates.label":"Vorlagen","templates.type":"Art der Vorlage","templates.type.email":"E-Mail","templates.type.page":"Seite","templates.new":"+ Vorlage","templates.empty":"Noch keine Vorlagen.","templates.none":"W\xE4hle links eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an.","templates.newTitle":"Neue Vorlage","templates.formLabel":"Vorlage {id}","templates.id":"ID","templates.id.placeholder":"antrag-ok","templates.id.fixed":"Die ID bleibt nach dem ersten Speichern fest.","templates.name":"Name","templates.subject":"Betreff","templates.body":"Inhalt","templates.bodyPage":"Seiteninhalt","templates.hint":"Platzhalter-Vorschl\xE4ge kommen aus den Abl\xE4ufen, die diese Vorlage verwenden. Tabellen tragen Rahmen und Abst\xE4nde direkt im HTML und Spaltenbreiten in Prozent, damit sie auch in E-Mail-Programmen halten.","templates.previewSubject":"Betreff: {subject}","templates.usage":"Verwendet in {n} Schritt(en):","templates.usage.none":"Wird derzeit von keinem Workflow verwendet.","templates.usage.loading":"Verwendung wird geladen \u2026","templates.usage.failed":"Wo die Vorlage verwendet wird, liess sich nicht laden.","templates.saved":"Gespeichert: {id}.","templates.deleted":"Gel\xF6scht: {id}.","templates.idMissing":"Bitte eine ID angeben.","templates.idTaken":"Diese ID gibt es schon.","templates.idInvalid":"Die ID besteht aus Buchstaben, Ziffern, _, . und - (h\xF6chstens 64 Zeichen).","templates.delete.title":"Vorlage {id} l\xF6schen?","templates.delete.text":"Die Vorlage wird endg\xFCltig gel\xF6scht.","templates.delete.textUsed":"Die Vorlage wird noch von {n} Schritt(en) verwendet; das L\xF6schen wird deshalb abgelehnt.","templates.delete.textUnknown":"Wo die Vorlage verwendet wird, ist nicht bekannt. Verwendet sie noch ein Schritt, wird das L\xF6schen abgelehnt; sonst wird sie endg\xFCltig gel\xF6scht.","templates.stale.title":"Vorlage inzwischen ge\xE4ndert","templates.stale.text":"Jemand hat diese Vorlage ge\xE4ndert oder gel\xF6scht, seit du sie ge\xF6ffnet hast. Speicherst du trotzdem, ersetzt deine Fassung die andere. Um die andere zu sehen, brich ab und w\xE4hle die Vorlage in der Liste nochmals.","templates.stale.overwrite":"Trotzdem speichern","templates.switch.text":"Die \xC4nderungen an dieser Vorlage sind noch nicht gespeichert."};var ii={...ni,"templates.none":"W\xE4hle eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an."};var jt={...ii,...ei,"nav.backToWorkflows":"\u2190 Alle Workflows"};var ri=(t,e,i)=>{let n=new Map;for(let r=e;r<=i;r++)n.set(t[r],r);return n},oi=oe(class extends j{constructor(t){if(super(t),t.type!==N.CHILD)throw Error("repeat() can only be used in text expressions")}dt(t,e,i){let n;i===void 0?i=e:e!==void 0&&(n=e);let r=[],o=[],s=0;for(let a of t)r[s]=n?n(a,s):s,o[s]=i(a,s),s++;return{values:o,keys:r}}render(t,e,i){return this.dt(t,e,i).values}update(t,[e,i,n]){let r=fn(t),{values:o,keys:s}=this.dt(e,i,n);if(!Array.isArray(r))return this.ut=s,o;let a=this.ut??=[],l=[],u,c,d=0,f=r.length-1,p=0,m=o.length-1;for(;d<=f&&p<=m;)if(r[d]===null)d++;else if(r[f]===null)f--;else if(a[d]===s[p])l[p]=q(r[d],o[p]),d++,p++;else if(a[f]===s[m])l[m]=q(r[f],o[m]),f--,m--;else if(a[d]===s[m])l[m]=q(r[d],o[m]),se(t,l[m+1],r[d]),d++,m--;else if(a[f]===s[p])l[p]=q(r[f],o[p]),se(t,r[d],r[f]),f--,p++;else if(u===void 0&&(u=ri(s,p,m),c=ri(a,d,f)),u.has(a[d]))if(u.has(a[f])){let b=c.get(s[p]),v=b!==void 0?r[b]:null;if(v===null){let y=se(t,r[d]);q(y,o[p]),l[p]=y}else l[p]=q(v,o[p]),se(t,r[d],v),r[b]=null;p++}else ze(r[f]),f--;else ze(r[d]),d++;for(;p<=m;){let b=se(t,l[m+1]);q(b,o[p]),l[p++]=b}for(;d<=f;){let b=r[d++];b!==null&&ze(b)}return this.ut=s,ae(t,l),_}});function si(t){let{store:e,t:i}=t,{model:n}=e,r=new Set(e.unreachable),o=a=>{let l=be(n.steps.find(d=>d.name===a)),u=e.errors.filter(d=>d.step===a).map(d=>d.message),c=[i(`step.kind.${l}`)+(a===n.startStep?` \xB7 ${i("editor.steps.start")}`:""),...r.has(a)?[i("editor.steps.unreachable")]:[]];return h`<li part="item" data-step=${a}>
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
        ${t.remove(i("editor.steps.delete",{name:a}),()=>e.remove(a),"steps-title")}
      </div>
      <span class="hint" part="hint">${c.join(" \xB7 ")}</span>
      ${u.map(d=>h`<span class="error" part="error">${d}</span>`)}
    </li>`},s=(a,l)=>e.update(u=>({...u,inputs:u.inputs.map((c,d)=>d===a?{...c,...l}:c)}));return h`<section class="block" aria-labelledby="steps-title">
      <h3 id="steps-title" part="subtitle" tabindex="-1">${i("editor.steps.title")}</h3>
      ${n.steps.length===0?t.hint(i("editor.flow.empty")):h`<ul part="list">
                ${oi(e.order,a=>a,o)}
              </ul>
              ${t.select({id:"start-step",label:i("editor.startStep"),value:n.startStep,options:n.steps.map(a=>({value:a.name,label:a.name})),set:a=>e.update(l=>({...l,startStep:a}))})}`}
    </section>
    <section class="block" aria-labelledby="inputs-title">
      <h3 id="inputs-title" part="subtitle">${i("editor.inputs.title")}</h3>
      ${n.inputs.length===0?t.hint(i("editor.inputs.empty")):g}
      ${n.inputs.map((a,l)=>h`<div class="box" part="group" data-input=${l}>
            ${t.text({id:`input-${l}-name`,label:i("editor.inputs.name"),value:a.name,mono:!0,set:u=>s(l,{name:u})})}
            ${t.text({id:`input-${l}-label`,label:i("editor.inputs.label"),value:a.label,set:u=>s(l,{label:u})})}
            ${t.text({id:`input-${l}-example`,label:i("editor.inputs.example"),value:a.beispiel,set:u=>s(l,{beispiel:u})})}
            <div class="head">
              ${t.check({id:`input-${l}-required`,label:i("editor.inputs.required"),checked:a.required,set:u=>s(l,{required:u})})}
              ${t.remove(i("editor.inputs.remove",{name:a.name}),()=>e.update(u=>({...u,inputs:u.inputs.filter((c,d)=>d!==l)})),"input-add")}
            </div>
          </div>`)}
      ${t.add("input-add",i("editor.inputs.add"),()=>e.update(a=>({...a,inputs:[...a.inputs,{name:"",label:"",required:!0,beispiel:""}]})),`input-${n.inputs.length}-name`)}
    </section>
    <section class="block" aria-labelledby="vars-title">
      <h3 id="vars-title" part="subtitle">${i("editor.vars.title")}</h3>
      ${e.variables.length===0?t.hint(i("editor.vars.empty")):h`<ul class="vars" part="variables">
              ${e.variables.map(a=>h`<li>
                    <span class="mono">${z(a.name)}</span>
                    <span class="hint" part="hint"
                      >${i(`editor.vars.origin.${a.origin.kind}`,a.origin.kind==="input"?{}:{step:a.origin.step})}</span
                    >
                  </li>`)}
            </ul>`}
    </section>`}var dr=t=>typeof t=="string"?t:"",cr=t=>typeof t=="string"||typeof t=="number"||typeof t=="boolean";function ai(t){return Array.isArray(t)?t.flatMap((e,i)=>{if(typeof e=="string")return[{value:String(i),label:e}];let{value:n,label:r}=e??{};return cr(n)?[{value:String(n),label:dr(r)||String(n)}]:[]}):t&&typeof t=="object"?Object.entries(t).flatMap(([e,i])=>typeof i=="string"?[{value:e,label:i}]:[]):[]}function Bt(t,e,i,n,r){return t.select({id:"entity",label:t.t("editor.data.table"),hint:i.length===0?t.t("editor.data.table.empty"):r,value:S(e.config.entity),none:t.t("editor.data.table.none"),options:Oe(i),set:o=>t.store.updateStep(e.name,s=>{let a=Object.fromEntries(Object.entries(s.config).filter(([l])=>l!=="entity"&&!n.includes(l)));return{...s,config:o===""?a:{...a,entity:o}}})})}function Ie(t,e,i,n,r={}){return t.text({id:i,label:t.t(n),value:S(e.config[i]),mono:!0,...r,set:o=>t.store.setConfig(e,i,o)})}function qt(t,e,i,n,r,o){return t.select({id:n,label:t.t(r),hint:o,value:S(e.config[n]),none:t.t("editor.data.field.none"),options:Oe(i?.fields??[]),disabled:i===void 0,set:s=>t.store.setConfig(e,n,s)})}function li(t,e,i){let n=Ht(e.config.fields),r=i?.fields.map(s=>s.name)??[],o=[...r,...n.filter(s=>!r.includes(s))];return h`<fieldset class="wide" part="group">
    <legend class="field-label" part="field-label">${t.t("editor.data.fields")}</legend>
    ${o.length===0?t.hint(t.t("editor.data.fields.first")):h`<div class="checks">
            ${o.map(s=>t.check({id:`fields-${s}`,label:i?.fields.find(a=>a.name===s)?.label??s,checked:n.includes(s),set:a=>t.store.setConfig(e,"fields",o.filter(l=>l===s?a:n.includes(l)))}))}
          </div>`}
  </fieldset>`}var di=(t,e)=>Ht(t.config.fields).map(i=>z(`${e}_${i}`)).join(", ");function ci(t,e){let{models:i}=t.store.catalogs,n=i.find(s=>s.name===e.config.entity),r=S(e.config.as)||"checkedValue",o=di(e,r);return h`${Bt(t,e,i,["field","fields"])}
  ${Ie(t,e,"id","editor.data.id")}
  ${qt(t,e,n,"field","editor.data.field")}
  ${Ie(t,e,"as","editor.data.as",{placeholder:"checkedValue",hint:t.t("editor.data.check.asHint",{as:r})})}
  ${li(t,e,n)}
  ${o===""?g:t.hint(t.t("editor.data.fields.hint",{vars:o}))}`}function pi(t,e){let{store:i,t:n}=t,{writableModels:r}=i.catalogs,o=r.find(c=>c.name===e.config.entity)?.fields.filter(c=>c.writable)??[],s=te(e.config.values),a=[...o.map(c=>c.name),...Object.keys(s).filter(c=>!o.some(d=>d.name===c))],l=(c,d)=>{let{[c]:f,...p}=s,m=d===void 0?p:{...s,[c]:d};i.setConfig(e,"values",Object.keys(m).length>0?m:void 0)},u=c=>{let d=o.find(k=>k.name===c)?.label??c,f=c in s,p=s[c],m=p!==null&&typeof p=="object"?te(p):null,b=k=>l(c,{...m,...k}),v=m!==null&&"wenn"in m,y=S(m===null?p:m.wert);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${d}
      data-column=${c}
    >
      ${t.check({id:`write-${c}`,label:d===c?c:`${d} (${c})`,checked:f,wide:!0,set:k=>l(c,k?"":void 0)})}
      ${f?h`${t.text({id:`write-${c}-value`,label:n("editor.data.write.value"),placeholder:n("editor.data.write.valuePlaceholder"),value:y,set:k=>m===null?l(c,k):b({wert:k})})}
            ${t.check({id:`write-${c}-conditional`,label:n("editor.data.write.conditional"),checked:v,set:k=>l(c,k?{wert:y,wenn:""}:y)})}
            ${v?h`${t.text({id:`write-${c}-when`,label:n("editor.data.write.when"),mono:!0,placeholder:"context['x'] == 'y'",value:S(m.wenn),set:k=>b({wenn:k})})}
                  ${t.text({id:`write-${c}-else`,label:n("editor.data.write.else"),hint:n("editor.data.write.elseHint"),placeholder:n("editor.data.write.elsePlaceholder"),value:S(m.sonst),set:k=>{let{sonst:P,...O}=m;l(c,k===""?O:{...O,sonst:k})}})}`:g}`:g}
    </div>`};return h`${Bt(t,e,r,["values"],n("editor.data.table.writeHint"))}
    ${Ie(t,e,"id","editor.data.id")}
    <fieldset class="wide" part="group">
      <legend class="field-label" part="field-label">${n("editor.data.write.values")}</legend>
      ${a.length===0?t.hint(n("editor.data.fields.first")):h`${a.map(u)} ${t.hint(n("editor.data.write.timeHint"))}`}
    </fieldset>
    ${t.check({id:"anlegen",label:n("editor.data.write.create"),hint:n("editor.data.write.createHint"),checked:e.config.anlegen===!0,set:c=>i.setConfig(e,"anlegen",c)})}
    ${Ie(t,e,"as","editor.data.as",{placeholder:"written",hint:n("editor.data.write.asHint",{as:S(e.config.as)||"written"})})}`}function ui(t,e,i,n,r,o){return t.text({id:i,label:t.t(n),type:"number",min:1,...o===void 0?{}:{max:o},value:S(e.config[i]),placeholder:String(r),set:s=>{let a=Math.min(Math.round(Number(s)),o??1/0);t.store.setConfig(e,i,a>0?a:void 0)}})}function mi(t,e){let{store:i,t:n}=t,{models:r,templates:o}=i.catalogs,s=r.find(l=>l.name===e.config.entity),a=e.fields.find(l=>l.name===C.identifierField);return h`${Bt(t,e,r,["field","emailField"],n("editor.otp.table.hint"))}
  ${t.text({id:"otp-label",label:n("editor.otp.inputLabel"),value:a?.label??"",set:l=>i.updateStep(e.name,u=>({...u,fields:[{type:"text",...a,name:C.identifierField,label:l},...u.fields.filter(c=>c.name!==C.identifierField)]}))})}
  ${qt(t,e,s,"field","editor.otp.field",n("editor.otp.field.hint"))}
  ${qt(t,e,s,"emailField","editor.otp.emailField",n("editor.otp.emailField.hint"))}
  ${t.select({id:"templateId",label:n("editor.otp.template"),hint:n("editor.otp.template.hint"),value:S(e.config.templateId),none:n("editor.otp.template.none"),options:K(o.filter(l=>l.type==="email")),set:l=>i.setConfig(e,"templateId",l)})}
  ${ui(t,e,"validMinutes","editor.otp.minutes",10,1440)}
  ${t.hint(n("editor.otp.neutral"))}`}function hi(t,e){let{store:i,t:n}=t,r=i.model.steps.find(a=>a.action==="otp_request"),o=i.catalogs.models.find(a=>a.name===r?.config.entity),s=S(e.config.as)||"bestaetigt";return h`${t.hint(r===void 0?n("editor.otp.verify.noRequest"):n("editor.otp.verify.request",{name:r.name}))}
  ${Ie(t,e,"as","editor.data.as",{placeholder:"bestaetigt",hint:n("editor.otp.verify.asHint",{as:s,vars:di(e,s)||"\u2013"})})}
  ${ui(t,e,"maxAttempts","editor.otp.attempts",5)} ${li(t,e,o)}`}var W="__custom__";function G(t,e,i){let{store:n,t:r}=t,o=`${e.name}|${i.id}`,s=S(fe(i.value)?i.value.value:i.value),a=zn(s),l=n.choice(o)===W?W:s.trim()===""?"":a!==null&&i.variables.includes(a)?a:W,u=i.custom!==!1;return t.select({id:i.id,label:i.label,hint:i.hint,error:i.error,wide:i.wide??!1,value:l,none:r("editor.api.unset"),options:[...i.variables.map(c=>({value:c,label:z(c)})),...u||l===W?[{value:W,label:u?r("editor.api.custom"):s}]:[]],set:c=>{n.setChoice(o,c===W?W:void 0),c!==W&&i.set(c===""?"":z(c))},after:l===W&&u?h`<input
            id="${i.id}-custom"
            part="input"
            class="mono"
            autocomplete="off"
            aria-label="${i.label}: ${r("editor.api.custom")}"
            placeholder=${r("editor.api.customPlaceholder")}
            ?readonly=${t.readOnly}
            .value=${s}
            @input=${c=>i.set(c.target.value)}
          />`:g})}function fi(t,e){let{store:i,t:n}=t,{definitions:r}=i.catalogs,o=S(e.config.workflowId),s=r.find(d=>d.id===o)?.structure?.inputs??[],a=Nt(e.config),l=i.variablesBefore(e),u=d=>{let f=r.find(m=>m.id===d)?.structure?.inputs,p=Object.entries(a).filter(([m])=>d!==""&&(f===void 0||f.some(b=>b.name===m)));i.updateStep(e.name,m=>{let{workflowId:b,inputs:v,...y}=m.config;return{...m,config:{...y,...d===""?{}:{workflowId:d},...p.length>0?{inputs:Object.fromEntries(p)}:{}}}})},c=(d,f)=>{let{[d]:p,...m}=a,b=f.trim()===""?m:{...a,[d]:f};i.setConfig(e,"inputs",Object.keys(b).length>0?b:void 0)};return h`${t.select({id:"workflowId",label:n("editor.workflow.target"),value:o,none:n("editor.workflow.none"),options:K(r.filter(d=>d.id!==i.model.id)),set:u})}
  ${t.check({id:"waitForCompletion",label:n("editor.workflow.wait"),hint:n("editor.workflow.wait.hint"),checked:e.config.waitForCompletion===!0,set:d=>i.setConfig(e,"waitForCompletion",d)})}
  ${o===""?g:h`<fieldset class="wide columns" part="group">
          <legend class="field-label" part="field-label">${n("editor.workflow.inputs")}</legend>
          ${t.hint(n(s.length===0?"editor.workflow.inputs.none":"editor.workflow.inputs.hint"))}
          ${s.map(({name:d,label:f,required:p})=>{let m=a[d]===void 0&&l.includes(d);return G(t,e,{id:`inputs-${d}`,label:p?`${f} \xB7 ${n("editor.workflow.inputs.required")}`:f,hint:m?n("editor.workflow.inputs.inherited",{name:d}):null,error:p&&a[d]===void 0&&!m?n("editor.workflow.inputs.missing"):null,value:a[d],variables:l,set:b=>c(d,b)})})}
        </fieldset>`}`}function gi(t,e){let{store:i,t:n}=t,{endpoints:r,complete:o}=i.catalogs,s=S(e.config.endpoint),a=i.endpoint(s),l=i.variablesBefore(e),u=te(e.config.params),c=Object.entries(te(e.config.query)),d=te(e.config.payload),f=rt(a?.requestSchema),p=f===null?null:ot(f),m=new Set(p===null?[]:_e(p,d)),b=p===null?[]:Pe(p,d),v=S(e.config.as).trim()||"api",y=($,A)=>i.setConfig(e,$,Object.keys(A).length>0?A:void 0),k=($,A)=>y("payload",Gn(d,$,A)),P=$=>y("query",Object.fromEntries($)),O=($,A,R)=>P(c.map((M,ie)=>ie===$?[A,R]:M)),ne=()=>{let $=c.length+1;for(;c.some(([A])=>A===`param${$}`);)$++;return`param${$}`},Ut=$=>i.updateStep(e.name,A=>{let{params:R,payload:M,endpoint:ie,...Le}=A.config;return{...A,config:$===""?Le:{...Le,endpoint:$}}});return h`${t.select({id:"endpoint",label:n("editor.api.endpoint"),hint:a===void 0?r.length===0&&o?n("editor.api.endpoint.empty"):null:n("editor.api.endpoint.info",{method:a.method,path:a.path,connection:a.connectionName}),error:s!==""&&a===void 0&&o?n("editor.api.endpoint.unknown",{name:s}):null,value:s,none:n("editor.api.endpoint.none"),options:r.map($=>({value:$.name,label:`${$.label} (${$.name})`})),set:Ut})}
  ${t.text({id:"as",label:n("editor.api.as"),hint:n("editor.api.asHint",{vars:[`${v}Status`,`${v}Ok`,...(a?.responseFields??[]).map($=>`${v}_${$.name}`)].map(z).join(", ")}),placeholder:"api",mono:!0,value:S(e.config.as),set:$=>i.setConfig(e,"as",$)})}
  ${a===void 0?g:h`${(a.pathParams??[]).length===0?g:h`<fieldset class="wide columns" part="group">
                  <legend class="field-label" part="field-label">${n("editor.api.params")}</legend>
                  ${a.pathParams.map($=>G(t,e,{id:`params-${$}`,label:`${$} \xB7 ${n("editor.api.required")}`,error:S(u[$]).trim()===""?n("editor.api.missing"):null,value:u[$],variables:l,set:A=>{let{[$]:R,...M}=u;y("params",A.trim()===""?M:{...u,[$]:A})}}))}
                </fieldset>`}
          <fieldset class="wide" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.query")}</legend>
            ${t.hint(n("editor.api.query.hint"))}
            ${c.map(([$,A],R)=>h`<div class="box columns" part="group">
                  ${t.text({id:`query-${R}-name`,label:n("editor.api.query.key"),mono:!0,value:$,set:M=>c.some(([ie],Le)=>Le!==R&&ie===M)?void 0:O(R,M,A)})}
                  ${G(t,e,{id:`query-${R}`,label:n("editor.transitions.value"),value:A,variables:l,set:M=>O(R,$,M)})}
                  ${t.remove(n("editor.api.query.remove"),()=>P(c.filter((M,ie)=>ie!==R)),"query-add")}
                </div>`)}
            ${t.add("query-add",n("editor.api.query.add"),()=>P([...c,[ne(),""]]),`query-${c.length}-name`)}
          </fieldset>
          <fieldset class="wide columns" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.payload")}</legend>
            ${p===null?t.hint(n("editor.api.payload.none")):h`${t.hint(n("editor.api.payload.hint"))}
                    ${pt(t,e,{node:p,path:[],prefix:"",mapping:d,variables:l,missing:m,set:k})}
                    ${b.length===0?g:t.hint(n("editor.api.unknownFields",{paths:b.join(", ")}))}
                    <details class="wide">
                      <summary>${n("editor.api.preview")}</summary>
                      ${t.hint(n("editor.api.preview.hint"))}
                      <pre class="mono" tabindex="0">
${JSON.stringify(Kn(p,d),null,2)}</pre>
                    </details>`}
          </fieldset>`}`}function pt(t,e,i){let{t:n}=t;return h`${i.node.properties.map(r=>{let o=[...i.path,r.name],s=`payload-${o.join(".")}`,{node:a}=r,l=a.title?`${a.title} (${r.name})`:r.name,u=r.required?`${l} \xB7 ${n("editor.api.required")}`:l,c=i.prefix!==null&&i.missing.has(i.prefix+r.name)?n("editor.api.missing"):null;if(a.type==="object")return h`<fieldset class="wide columns" part="group" data-payload=${o.join(".")}>
        <legend class="field-label" part="field-label">${u}</legend>
        ${a.description?t.hint(a.description):g}
        ${pt(t,e,{...i,node:a,path:o,prefix:i.prefix===null?null:`${i.prefix}${r.name}.`})}
      </fieldset>`;if(a.type==="array")return pr(t,e,i,{field:r,path:o,id:s,label:u,error:c});let d=[a.type==="any"?null:a.type,a.format,a.enumValues?.map(f=>JSON.stringify(f)).join(" | ")].filter(f=>f);return G(t,e,{id:s,label:u,error:c,hint:[d.join(" \xB7 "),a.description].filter(f=>f).join(" \u2014 ")||null,value:Ce(i.mapping,o),variables:i.variables,set:f=>i.set(o,f)})})}`}function pr(t,e,i,{field:n,path:r,id:o,label:s,error:a}){let{store:l,t:u}=t,c=Ce(i.mapping,r),d=n.node.items,f=`${e.name}|${o}-mode`,p=Ae(c)?"each":Te(c)?"fixed":typeof c=="string"&&c!==""?"whole":l.choice(f)??"fixed",m=Te(c)?c.items:[],b=y=>{l.setChoice(f,y),i.set(r,y==="each"?{each:""}:y==="fixed"?{items:[{}]}:void 0)},v=[...d?.type==="object"?d.properties.map(y=>`item.${y.name}`):["item"],...i.variables];return h`<fieldset class="wide columns" part="group" data-payload=${r.join(".")}>
    <legend class="field-label" part="field-label">${s}</legend>
    ${t.select({id:`${o}-mode`,label:u("editor.api.array.mode",{name:n.name}),error:a,value:p,options:[{value:"fixed",label:u("editor.api.array.fixed")},{value:"each",label:u("editor.api.array.each")},{value:"whole",label:u("editor.api.array.whole")}],set:b})}
    ${p==="each"?h`${G(t,e,{id:`${o}-each`,label:u("editor.api.array.source"),hint:u("editor.api.array.itemHint"),value:Ae(c)?c.each:void 0,variables:i.variables,custom:!1,set:y=>i.set([...r,"each"],y)})}
          ${d===null?g:d.type==="object"?pt(t,e,{...i,node:d,path:[...r,"item"],prefix:null,variables:v}):G(t,e,{id:`${o}-item`,label:u("editor.api.array.element"),value:Ce(i.mapping,[...r,"item"]),variables:v,set:y=>i.set([...r,"item"],y)})}`:p==="whole"?G(t,e,{id:o,label:u("editor.api.array.source"),value:c,variables:i.variables,custom:!1,set:y=>i.set(r,y)}):h`${m.map((y,k)=>{let P=[...r,"items",k],O=u("editor.api.array.entry",{n:k+1});return h`<fieldset class="wide columns" part="group">
                <legend class="field-label" part="field-label">${O}</legend>
                ${d?.type==="object"?pt(t,e,{...i,node:d,path:P,prefix:null}):G(t,e,{id:`${o}-${k}`,label:O,value:Ce(i.mapping,P),variables:i.variables,set:ne=>i.set(P,ne)})}
                ${t.remove(`${u("editor.api.array.remove")}: ${O}`,()=>{let ne=m.filter((Ut,$)=>$!==k);i.set(r,ne.length===0?void 0:{items:ne})},`${o}-add`)}
              </fieldset>`})}
            ${t.add(`${o}-add`,u("editor.api.array.add"),()=>i.set([...r,"items"],[...m,d?.type==="object"?{}:""]),`${o}-${m.length}`)}`}
  </fieldset>`}var ur=["==","!=",">","<",">=","<="];function bi(t,e){let{store:i,t:n}=t,r=e.type==="interactive",o=e.fields.some(p=>p.required===!0&&p.type!=="display"),s=i.model.steps.map(p=>p.name),a=p=>i.updateStep(e.name,m=>({...m,transitions:p(m.transitions)})),l=(p,m)=>a(b=>b.map((v,y)=>y===p?{...v,...m}:v)),u=()=>a(p=>[...p,{to:s.find(m=>m!==e.name)??"",event:r?"submit":null,mode:"else",condition:{field:"",op:"==",value:""},raw:"true",label:""}]),c=(p,m,b)=>{if(b==="raw"){let v=m.condition.field.trim()!=="";l(p,{mode:b,raw:v?he(m.condition):m.raw})}else l(p,{mode:"assistant",condition:_t(m.raw)})},d=(p,m)=>{if(p.mode==="else")return t.readOnly?t.hint(n("editor.transitions.unconditional")):h`<div class="actions wide" part="actions">
            <button
              type="button"
              part="button"
              data-condition
              @click=${()=>{l(m,{mode:"assistant"}),t.focus(`#t${m}-field`)}}
            >
              ${n("editor.transitions.addCondition")}
            </button>
          </div>`;let b=t.select({id:`t${m}-mode`,label:n("editor.transitions.mode"),value:p.mode,options:[{value:"assistant",label:n("editor.transitions.mode.assistant")},{value:"raw",label:n("editor.transitions.mode.raw")}],set:y=>c(m,p,y)});if(p.mode==="raw")return h`${b}
      ${t.text({id:`t${m}-raw`,label:n("editor.transitions.expression"),value:p.raw,mono:!0,placeholder:"context['x'] == 'y'",set:y=>l(m,{raw:y})})}`;let v=y=>l(m,{condition:{...p.condition,...y}});return h`${b}
      ${t.text({id:`t${m}-field`,label:n("editor.transitions.field"),value:p.condition.field,mono:!0,list:"variables",set:y=>v({field:y})})}
      ${t.select({id:`t${m}-op`,label:n("editor.transitions.op"),value:p.condition.op,options:ur.map(y=>({value:y,label:n(`editor.transitions.op.${y}`)})),set:y=>v({op:y})})}
      ${t.text({id:`t${m}-value`,label:n("editor.transitions.value"),hint:n("editor.transitions.valueHint"),value:p.condition.value,set:y=>v({value:y})})}
      <p class="hint wide" part="hint">
        ${n("editor.transitions.expression")}:
        <output class="mono" data-expression>${he(p.condition)}</output>
      </p>`},f=new Map;for(let p of r?e.transitions:[]){let m=(p.event??"").trim();m!==""&&!f.has(m)&&f.set(m,p.label.trim()||m)}return h`<section class="block" aria-labelledby="transitions-title">
    <h4 id="transitions-title" part="subtitle">
      ${n(r?"editor.transitions.titleInteractive":"editor.transitions.title")}
    </h4>
    ${t.hint(n(e.transitions.length===0?"editor.transitions.empty":r?"editor.transitions.hintInteractive":"editor.transitions.hint"))}
    <datalist id="variables">
      ${i.variables.map(p=>h`<option value=${p.name}></option>`)}
    </datalist>
    ${e.transitions.map((p,m)=>h`<div
          class="box columns"
          part="group"
          role="group"
          aria-label=${n("editor.transitions.id",{n:m+1})}
          data-transition=${p.mode}
        >
          ${r?h`${t.text({id:`t${m}-event`,label:n("editor.transitions.event"),value:p.event??"",mono:!0,placeholder:"submit",set:b=>l(m,{event:b===""?null:b})})}
                ${t.text({id:`t${m}-label`,label:n("editor.transitions.button"),value:p.label,set:b=>l(m,{label:b})})}
                ${o?t.check({id:`t${m}-skip`,label:n("editor.transitions.skipRequired"),hint:n("editor.transitions.skipRequired.title"),checked:p.skipRequired===!0,wide:!0,set:b=>l(m,{skipRequired:b||void 0})}):g}`:g}
          ${d(p,m)}
          <div class="head wide">
            ${t.select({id:`t${m}-to`,label:n(p.mode==="else"?"editor.transitions.elseGoto":"editor.transitions.goto"),error:s.includes(p.to)?null:n("validation.target_unknown"),value:p.to,options:s.map(b=>({value:b,label:b})),...p.to===""?{none:n("editor.transitions.target.none")}:{},set:b=>l(m,{to:b})})}
            <div class="tools">
              ${t.order(b=>`t${b}`,m,e.transitions.length,n("editor.order.transition",{n:m+1}),b=>a(v=>De(v,m,b)))}
              ${t.remove(n("editor.transitions.remove"),()=>a(b=>b.filter((v,y)=>y!==m)),"transition-add")}
            </div>
          </div>
        </div>`)}
    ${t.add("transition-add",n("editor.transitions.add"),u,`t${e.transitions.length}-${r?"event":"to"}`)}
    ${f.size===0?g:h`<p class="hint" part="hint" data-buttons>
            ${n("editor.transitions.preview")}
            ${[...f.values()].map(p=>h` <span class="pill">${p}</span>`)}
          </p>`}
  </section>`}var mr=["text","boolean","file","display"],hr={60:"minutes",3600:"hours",86400:"days"};function vi(t,e,i){let{store:n,t:r}=t,o=be(e),s=d=>n.updateStep(e.name,f=>({...f,...d})),a=n.issues.filter(d=>d.step===e.name),l=o==="approval"||St.includes(o),u=l?[o]:yn,c=()=>{let d=i.draft.name??e.name;if(d!==e.name){let f=n.rename(e.name,d);i.setDraft(f===null?{}:{name:d,nameError:f})}};return h`<h3 id="step-title" part="subtitle" class="kind" data-kind=${o}>
      ${ce(o)} ${e.name}
      <span class="pill" part="pill">${r(`step.kind.${o}`)}</span>
    </h3>
    ${a.length===0?g:h`<ul class="issues" part="issues" aria-label=${r("editor.step.issues")}>
            ${a.map(d=>h`<li class=${d.severity==="error"?"error":"hint"}>${d.message}</li>`)}
          </ul>`}
    <div
      class="columns"
      @focusout=${d=>yi(d)?c():void 0}
      @keydown=${d=>yi(d)&&d.key==="Enter"?c():void 0}
    >
      ${t.text({id:"step-name",label:r("editor.step.name"),hint:r(e.name===n.model.startStep?"editor.step.nameHintStart":"editor.step.nameHint",{name:e.name}),error:i.draft.nameError??null,mono:!0,value:i.draft.name??e.name,set:d=>i.setDraft({name:d})})}
      ${t.select({id:"step-kind",label:r("editor.step.kind"),value:o,disabled:l,options:u.map(d=>({value:d,label:r(`step.kind.${d}`)})),set:d=>n.setKind(e.name,d)})}
      ${o==="approval"?fr(t,e,s):g} ${gr(t,e,s,i)}
      ${br(t,e,o,s,i)}
    </div>
    ${e.type==="interactive"&&o==="interactive"?wr(t,e,s):g}
    ${bi(t,e)}`}var yi=t=>t.target.id==="step-name";function fr(t,e,i){let{t:n}=t;return h`${t.text({id:"role",label:n("editor.approval.role"),hint:n("editor.approval.role.hint"),value:e.role??"",set:r=>i({role:r})})}
  ${t.text({id:"due-days",label:n("editor.approval.dueDays"),hint:n("editor.approval.dueDays.hint"),type:"number",min:0,max:365,value:S(e.dueDays),set:r=>{let o=Math.round(Number(r));t.store.updateStep(e.name,({dueDays:s,...a})=>r.trim()===""||!Number.isFinite(o)?a:{...a,dueDays:o})}})}`}function gr(t,e,i,n){let{store:r,t:o}=t,s=e.type==="interactive"||e.type==="approval",a=e.publicVisible===null?"default":e.publicVisible?"show":"hide";return h`${t.select({id:"step-public",label:o("editor.step.public"),value:a,options:["default","show","hide"].map(l=>({value:l,label:o(`editor.step.public.${l}`)})),set:l=>i({publicVisible:l==="default"?null:l==="show"})})}
  ${!s&&a!=="show"?g:h`${t.select({id:"step-template",label:o("editor.step.template"),hint:o("editor.step.template.hint"),value:e.pageTemplateId,none:o("editor.step.template.none"),options:K(r.catalogs.templates.filter(l=>l.type==="page")),set:l=>i({pageTemplateId:l})})}
        ${t.text({id:"step-heading",label:o(s?"editor.step.title":"editor.step.titlePublic"),value:e.title,set:l=>i({title:l})})}
        ${t.text({id:"step-sensitive",label:o("editor.step.sensitive"),hint:o("editor.step.sensitive.hint"),mono:!0,value:n.draft.sensitive??e.sensitiveKeys.join(", "),set:l=>{n.setDraft({sensitive:l}),i({sensitiveKeys:l.split(",").map(u=>u.trim()).filter(u=>u!=="")})}})}
        ${t.area({id:"step-description",label:o("editor.step.description"),wide:!0,value:e.description,set:l=>i({description:l})})}`}
  ${e.type==="interactive"?t.check({id:"step-back",label:o("editor.step.back"),hint:o("editor.step.back.hint"),wide:!0,checked:e.backAllowed,set:l=>i({backAllowed:l})}):g}`}function br(t,e,i,n,r){switch(i){case"timer":return yr(t,e);case"workflow":return fi(t,e);case"data-check":return ci(t,e);case"data-write":return pi(t,e);case"api-call":return gi(t,e);case"otp-request":return mi(t,e);case"otp-verify":return hi(t,e);case"automatic":return vr(t,e,n,r);default:return g}}function yr(t,e){let{store:i,t:n}=t,r=e.delaySeconds,o=Number(i.choice(`${e.name}|unit`)),s=c=>r!==null&&r>0&&r%c===0,a=o&&(r??0)%o===0?o:s(86400)?86400:s(3600)||!r?3600:60,l=(c,d)=>{i.setChoice(`${e.name}|unit`,String(d)),i.updateStep(e.name,f=>jn(f,Math.max(0,Math.round(Number.isFinite(c)?c:0))*d))},u=r===null?"":String(Math.round(r/a));return h`${e.until!==void 0&&r===null?t.hint(n("editor.timer.until",{until:e.until})):g}
  ${t.text({id:"timer-amount",label:n("editor.timer.wait"),type:"number",min:0,value:u,set:c=>l(Number(c),a)})}
  ${t.select({id:"timer-unit",label:n("editor.timer.unit"),value:String(a),options:Object.entries(hr).map(([c,d])=>({value:c,label:n(`editor.timer.${d}`)})),disabled:r===null,set:c=>l(Number(u),Number(c))})}`}function vr(t,e,i,n){let{store:r,t:o}=t,{templates:s,definitions:a,actions:l,complete:u}=r.catalogs,c=l.filter(p=>!Fn.includes(p.key)),d=c.find(p=>p.key===e.action),f=S(e.config.templateId)!=="";return h`${t.select({id:"step-action",label:o("editor.action"),hint:c.length===0&&u?o("editor.action.empty"):null,value:e.action??"",none:o("editor.action.none"),options:c.map(p=>({value:p.key,label:p.label})),set:p=>i({action:p===""?null:p,config:{}})})}
  ${(d?.fields??[]).map(({name:p,label:m,type:b})=>{let v=`config-${p}`,y=S(e.config[p]),k=P=>r.setConfig(e,p,P);switch(b){case"boolean":return t.check({id:v,label:m,checked:e.config[p]===!0,wide:!0,set:k});case"html":return f?g:n.htmlField(p,m,y,k);case"textarea":return t.area({id:v,label:m,value:y,wide:!0,set:k});case"template-ref":return t.select({id:v,label:m,hint:y===""?null:o("editor.action.templateOverrides"),value:y,none:o("editor.action.templateInline"),options:K(s.filter(P=>P.type==="email")),set:k});case"workflow-ref":return t.select({id:v,label:m,value:y,none:o("editor.workflow.none"),options:K(a),set:k});default:return f&&p==="subject"?g:t.text({id:v,label:m,value:y,set:k})}})}`}function wr(t,e,i){let{store:n,t:r}=t,{uploadHandlers:o,complete:s}=n.catalogs,a=()=>{let u="feld";for(let c=2;e.fields.some(d=>d.name===u);c++)u=`feld_${c}`;i({fields:[...e.fields,{name:u,label:r("editor.fields.new.label"),type:"text"}]})},l=(u,c)=>{let d=p=>i({fields:e.fields.map((m,b)=>b===c?{...m,...p}:m)}),f=o.find(p=>p.key===u.handler);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${u.label||u.name}
      data-field=${c}
    >
      ${t.text({id:`field-${c}-name`,label:r("editor.fields.name"),mono:!0,value:u.name,set:p=>d({name:p})})}
      ${t.text({id:`field-${c}-label`,label:r("editor.fields.label"),value:u.label,set:p=>d({label:p})})}
      ${t.select({id:`field-${c}-type`,label:r("editor.fields.type"),hint:u.type==="display"?r("editor.fields.display.hint",{name:u.name}):null,value:u.type,options:mr.map(p=>({value:p,label:r(`editor.fields.type.${p}`)})),set:p=>d({type:p})})}
      ${u.type==="file"?t.select({id:`field-${c}-handler`,label:r("editor.fields.handler"),hint:f?.description??(s?r(o.length===0?"editor.fields.handler.empty":"editor.fields.handler.missing"):null),value:u.handler??"",none:r("editor.fields.handler.none"),options:Oe(o.map(p=>({name:p.key,label:p.label}))),set:p=>d({handler:p||void 0})}):g}
      ${u.type==="display"?g:t.check({id:`field-${c}-required`,label:r("editor.fields.required"),hint:u.required?r(u.type==="boolean"?"editor.fields.required.hint.boolean":"editor.fields.required.hint"):null,checked:u.required===!0,set:p=>d({required:p||void 0})})}
      ${t.check({id:`field-${c}-sensitive`,label:r("editor.fields.sensitive"),hint:r("editor.fields.sensitive.hint"),checked:u.sensitive===!0,set:p=>d({sensitive:p||void 0})})}
      ${$r(t,u)}
      <div class="tools wide">
        ${t.order(p=>`field-${p}`,c,e.fields.length,r("editor.order.field",{name:u.label||u.name}),p=>i({fields:De(e.fields,c,p)}))}
        ${t.remove(r("editor.fields.remove",{name:u.name}),()=>i({fields:e.fields.filter((p,m)=>m!==c)}),"field-add")}
      </div>
    </div>`};return h`<section class="block" aria-labelledby="fields-title">
    <h4 id="fields-title" part="subtitle">${r("editor.fields.title")}</h4>
    ${e.fields.map(l)}
    ${t.add("field-add",r("editor.fields.add"),a,`field-${e.fields.length}-name`)}
  </section>`}function $r(t,e){if(e.options===void 0)return g;let{t:i}=t,n=ai(e.options).map(o=>`${o.value} \u2192 ${o.label}`).join(", "),r=Array.isArray(e.options)&&e.options.some(o=>typeof o=="string");return h`<div class="wide" data-options>
    ${t.hint(i("editor.fields.options",{list:n||"\u2013"}))}
    ${r?t.hint(i("editor.fields.options.position")):g}
    ${t.hint(i("editor.fields.options.hint"))}
  </div>`}var wi=V`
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
`;var kr={...Je,...jt},Sr=[...bn,"approval"],$i="wf.editor.flowCollapsed",Er="editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error",ut=class extends Ze{static styles=[_n,Pn,Tn,wi];static properties={definitionId:{attribute:"definition-id",reflect:!0},version:{reflect:!0},overviewUrl:{attribute:"overview-url"}};#e=new Ge(this);#t=new Ye(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("dialog.unsaved.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#b(null)});#i=null;#n=null;#s=null;#o=null;#l=null;#p=null;#r=null;#h=at;#f=!1;#u=null;#d={step:""};#m=xr();#c="idle";constructor(){super(),this.definitionId=null,this.version=null,this.overviewUrl=null}get catalog(){return kr}get loaded(){return this.#r!==null}get dirty(){return this.#r?.dirty??!1}save(){return this.#t.save(()=>this.#g())}async#g(){let e=this.#r;if(e===null)return!1;let i=e.savedId,n=await e.save();return n==="stale"&&this.#r===e&&(n=await this.#e.ask({title:this.t("editor.stale.title"),text:this.t("editor.stale.text"),confirm:this.t("editor.stale.overwrite"),cancel:this.t("action.cancel")})&&this.#r===e?await e.save(!0):null),n===null||n==="stale"?!1:(this.#r===e&&(this.#o=n.id,this.#p===null&&this.#w()),this.emit("wf-definition-saved",{definitionId:n.id,version:n.version,status:n.status,created:n.id!==i}),!0)}async refresh(){let e=this.#i;if(e===null)return;this.#s?.abort();let i=this.#s=new AbortController,n=await Yn(e,i.signal);i.signal.aborted||(this.#h=n,this.#f=!n.complete,this.#r!==null&&(this.#r.catalogs=n),this.requestUpdate())}forget(){this.#e.close(),this.#b(null),this.#h=at,this.#f=!1}start(){this.stop(),this.#i=this.connect(),this.dirty?this.#r?.connect(this.#i):(this.#o=this.definitionId||null,this.#l=this.version||null,this.#v()),this.refresh()}stop(){this.#i=null,this.#n?.abort(),this.#n=null,this.#s?.abort(),this.#s=null,this.#r?.connect(null)}updated(e){super.updated(e),Vt(this.renderRoot),(this.definitionId||null)!==this.#o||(this.version||null)!==this.#l?this.#p===null&&this.#a():this.#p==="host"&&this.#t.asking&&this.#e.close()}async#a(){this.#p="host";let e=await this.#t.mayDiscard();this.#p=null,e&&(this.#o=this.definitionId||null,this.#l=this.version||null,this.#v()),this.#w()}#w(){this.definitionId=this.#o,this.version=this.#l,this.requestUpdate()}#b(e){this.#r?.connect(null),this.#r=e,this.#d={step:""},e!==null&&(e.catalogs=this.#h,e.connect(this.#i)),this.requestUpdate()}#y=(e,i)=>this.t(e,i);async#v(){this.#n?.abort();let e=this.#n=new AbortController,i=this.#i,n=r=>new st(r,this.#y,o=>this.errorText(o),()=>this.requestUpdate());if(this.#u=null,this.#b(null),i!==null){if(this.#o===null){this.#b(n(null));return}try{let r=await(this.#l===null?i.definition(this.#o,e.signal):i.definitionVersion(this.#o,Number(this.#l),e.signal));e.signal.aborted||this.#b(n(r))}catch(r){e.signal.aborted||(this.#u=this.errorText(D.from(r)),this.requestUpdate())}}}render(){let e=this.#r;return h`${this.renderDiscarded()}
      ${this.renderBanner(this.#u,()=>this.#v())}
      ${this.#f?h`<div class="banner" part="banner" role="alert">
              <span>${this.t("editor.catalogs.failed")}</span>
              <button type="button" part="button" @click=${()=>{this.refresh()}}>
                ${this.t("runner.retry")}
              </button>
            </div>`:g}
      <section class="card" part="card" aria-labelledby="title">
        ${this.overviewUrl?h`<a class="open" part="link" href=${this.overviewUrl}
                >${this.t("nav.backToWorkflows")}</a
              >`:g}
        ${e===null?h`<h2 id="title" part="title">${this.#o??this.t("editor.newTitle")}</h2>
                ${this.#u===null?h`<p class="hint" part="hint">${this.t("editor.loading")}</p>`:g}`:Ke(e,this.#$(new ct(e,this.#y,(...i)=>this.moveFocus(...i))))}
      </section>
      ${this.#e.render()}`}#$(e){let{store:i}=e;return h`${this.#k(e)} ${this.#S(e)}
    ${i.view==="json"?this.#E(e):this.#x(e)}`}#k(e){let{store:i,t:n}=e,{model:r}=i,o=s=>h`<button
        type="button"
        part="button"
        data-view=${s}
        aria-pressed=${String(i.view===s)}
        @click=${()=>i.setView(s)}
      >
        ${n(`editor.view.${s}`)}
      </button>`;return h`<header part="head">
      <h2 id="title" part="title" tabindex="-1">
        ${r.name.trim()||r.id.trim()||n("editor.newTitle")}
        <span class="pill" part="pill" title=${n("editor.version.title")}
          >${i.version===null?n("editor.version.new"):`v${i.version}`}</span
        >
      </h2>
      ${i.readOnly?h`<p part="text">${n("editor.readOnly")}</p>`:g}
      <div class="columns">
        ${i.view==="json"||i.readOnly?g:h`${i.isNew?e.text({id:"definition-id",label:n("editor.id"),mono:!0,placeholder:n("editor.id.placeholder"),value:r.id,set:s=>i.update(a=>({...a,id:s}))}):g}
              ${e.text({id:"definition-name",label:n("editor.name"),value:r.name,set:s=>i.update(a=>({...a,name:s}))})}`}
        ${i.readOnly?g:e.select({id:"definition-status",label:n("editor.status.label"),hint:n(`editor.status.${i.status}.hint`),value:i.status,options:["active","draft","inactive"].map(s=>({value:s,label:n(`status.definition.${s}`)})),set:s=>i.setStatus(s)})}
      </div>
      <div class="actions" part="actions">
        ${i.readOnly?g:h`<button
                type="button"
                class="primary"
                part="button button-primary"
                data-save
                aria-disabled=${i.saving?"true":g}
                @click=${()=>{this.save()}}
              >
                ${n("action.save")}
              </button>`}
        <div class="views" role="group" aria-label=${n("editor.view.label")}>
          ${o("visual")} ${o("json")}
        </div>
        <span role="status" part="hint" class="hint"
          >${i.dirty?n("state.unsaved"):g}</span
        >
      </div>
    </header>`}#S({store:e,t:i}){let{message:n}=e;return h`<div class="message">
      <div role="status">${n?.ok?h`<p part="notice">${n.text}</p>`:g}</div>
      ${n?.undo?h`<button
              type="button"
              part="button"
              data-undo
              @click=${()=>{n.undo?.(),this.#d={step:""},this.moveFocus(".step .open[aria-current]","h2")}}
            >
              ${i("action.undo")}
            </button>`:g}
      ${n&&!n.ok?h`<div class="banner" part="banner" role="alert">${n.text}</div>`:g}
    </div>`}#E({store:e,t:i}){return h`<div class="field" part="field">
      <label class="field-label" part="field-label" for="json">${i("editor.json.label")}</label>
      <textarea
        id="json"
        class="mono json"
        part="input source"
        spellcheck="false"
        ?readonly=${e.readOnly}
        aria-describedby="json-hint"
        .value=${le(e.jsonText)}
        @input=${n=>e.setJson(n.target.value)}
      ></textarea>
      ${e.readOnly?g:h`<span id="json-hint" class="hint" part="hint">${i("editor.json.hint")}</span>`}
    </div>`}#x(e){let{store:i,t:n}=e,r=i.errors.filter(a=>a.step===null),o=new Set(i.errors.flatMap(a=>a.step??[])).size,{step:s}=i;return s!==null&&this.#d.step!==s.name&&(this.#d={step:s.name}),h`${i.errors.length===0||i.readOnly?g:h`<div class="issues" part="issues" data-issues>
              ${o===0?g:h`<p class="error" part="error">
                      ${n(o===1?"editor.issues.titleOne":"editor.issues.title",{n:o})}
                    </p>`}
              ${r.map(a=>h`<p class="error" part="error">${a.message}</p>`)}
              ${i.status==="active"?h`<p class="hint" part="hint">${n("editor.issues.activeBlocked")}</p>`:g}
            </div>`}
      ${Xn(e,this.#m,()=>this.#P())}
      <div class="layout" part="layout" @focusout=${()=>this.requestUpdate()}>
        <div>${si(e)}</div>
        <div class="detail" part="detail" role="region" aria-labelledby="step-title">
          ${s===null?h`<h3 id="step-title" part="subtitle">${n("editor.detail.empty.title")}</h3>
                  ${e.hint(n("editor.detail.empty.text"))}`:Ke(i.selection,vi(e,s,{draft:this.#d,setDraft:a=>{this.#d={...a,step:i.selected??""},this.requestUpdate()},htmlField:(a,l,u,c)=>this.#T(e,a,l,u,c)}))}
        </div>
      </div>
      ${i.readOnly?g:this.#A(e)}`}#A({store:e,t:i}){return h`<section class="block" aria-labelledby="add-title">
      <h3 id="add-title" part="subtitle">${i("editor.add.title")}</h3>
      <div class="cards">
        ${Sr.map(n=>h`<button
              type="button"
              class="add-step"
              part="button button-step"
              data-kind=${n}
              @click=${()=>{e.add(n),this.moveFocus("#step-name"),this.updateComplete.then(()=>this.renderRoot.querySelector("#step-title")?.scrollIntoView?.({block:"nearest"}))}}
            >
              <span class="kind"
                >${ce(n)}
                ${i(n==="otp-request"?"editor.add.otp":`step.kind.${n}`)}</span
              >
              <span class="hint" part="hint">${i(`step.kind.${n}.description`)}</span>
            </button>`)}
      </div>
    </section>`}#T(e,i,n,r,o){return this.#c==="idle"&&this.#_(),this.#c!=="ready"?e.area({id:"html-source",label:n,hint:this.#c==="failed"?this.t("editor.html.failed"):null,mono:!0,wide:!0,value:r,set:o}):h`<div class="field wide" part="field">
      <span class="field-label" part="field-label">${n}</span>
      ${Ke(`${e.store.selection}|${i}`,h`<wf-html-field
          exportparts=${Er}
          .value=${r}
          .label=${n}
          .readOnly=${e.readOnly}
          .placeholders=${e.store.variables.map(s=>s.name)}
          .uploadImage=${this.settings.uploadImage??null}
          .t=${this.#y}
          @wf-html-input=${s=>o(s.detail)}
        ></wf-html-field>`)}
    </div>`}async#_(){if(customElements.get("wf-html-field")){this.#c="ready";return}this.#c="loading";try{await import("./wf-templates.js?v=8e641d49210e"),this.#c="ready"}catch(e){console.error(e),this.#c="failed"}this.requestUpdate()}#P(){this.#m=!this.#m;try{localStorage.setItem($i,this.#m?"1":"0")}catch{}this.requestUpdate()}};function xr(){try{return localStorage.getItem($i)==="1"}catch{return!1}}customElements.get("wf-editor")||customElements.define("wf-editor",ut);export{jt as MESSAGES_EDITOR,D as WfApiError,ut as WfEditor,Wi as configureWorkflowElements};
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
