var It=globalThis,Mt=It.ShadowRoot&&(It.ShadyCSS===void 0||It.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Pn=Symbol(),Hi=new WeakMap,at=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==Pn)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(Mt&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=Hi.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&Hi.set(t,e))}return e}toString(){return this.cssText}},Bi=r=>new at(typeof r=="string"?r:r+"",void 0,Pn),ie=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((n,i,s)=>n+(a=>{if(a._$cssResult$===!0)return a.cssText;if(typeof a=="number")return a;throw Error("Value passed to 'css' function must be a 'css' function result: "+a+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[s+1],r[0]);return new at(t,r,Pn)},Vi=(r,e)=>{if(Mt)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),i=It.litNonce;i!==void 0&&n.setAttribute("nonce",i),n.textContent=t.cssText,r.appendChild(n)}},Cn=Mt?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return Bi(t)})(r):r;var{is:ts,defineProperty:ns,getOwnPropertyDescriptor:is,getOwnPropertyNames:rs,getOwnPropertySymbols:os,getPrototypeOf:ss}=Object,Lt=globalThis,ji=Lt.trustedTypes,as=ji?ji.emptyScript:"",ls=Lt.reactiveElementPolyfillSupport,lt=(r,e)=>r,On={toAttribute(r,e){switch(e){case Boolean:r=r?as:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},qi=(r,e)=>!ts(r,e),zi={attribute:!0,type:String,converter:On,reflect:!1,useDefault:!1,hasChanged:qi};Symbol.metadata??=Symbol("metadata"),Lt.litPropertyMetadata??=new WeakMap;var ue=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=zi){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),i=this.getPropertyDescriptor(e,n,t);i!==void 0&&ns(this.prototype,e,i)}}static getPropertyDescriptor(e,t,n){let{get:i,set:s}=is(this.prototype,e)??{get(){return this[t]},set(a){this[t]=a}};return{get:i,set(a){let p=i?.call(this);s?.call(this,a),this.requestUpdate(e,p,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??zi}static _$Ei(){if(this.hasOwnProperty(lt("elementProperties")))return;let e=ss(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(lt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(lt("properties"))){let t=this.properties,n=[...rs(t),...os(t)];for(let i of n)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,i]of t)this.elementProperties.set(n,i)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let i=this._$Eu(t,n);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let i of n)t.unshift(Cn(i))}else e!==void 0&&t.push(Cn(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Vi(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,n);if(i!==void 0&&n.reflect===!0){let s=(n.converter?.toAttribute!==void 0?n.converter:On).toAttribute(t,n.type);this._$Em=e,s==null?this.removeAttribute(i):this.setAttribute(i,s),this._$Em=null}}_$AK(e,t){let n=this.constructor,i=n._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let s=n.getPropertyOptions(i),a=typeof s.converter=="function"?{fromAttribute:s.converter}:s.converter?.fromAttribute!==void 0?s.converter:On;this._$Em=i;let p=a.fromAttribute(t,s.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(e,t,n,i=!1,s){if(e!==void 0){let a=this.constructor;if(i===!1&&(s=this[e]),n??=a.getPropertyOptions(e),!((n.hasChanged??qi)(s,t)||n.useDefault&&n.reflect&&s===this._$Ej?.get(e)&&!this.hasAttribute(a._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:i,wrapped:s},a){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,a??t??this[e]),s!==!0||a!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,s]of this._$Ep)this[i]=s;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[i,s]of n){let{wrapped:a}=s,p=this[i];a!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,s,p)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};ue.elementStyles=[],ue.shadowRootOptions={mode:"open"},ue[lt("elementProperties")]=new Map,ue[lt("finalized")]=new Map,ls?.({ReactiveElement:ue}),(Lt.reactiveElementVersions??=[]).push("2.1.2");var Mn=globalThis,Gi=r=>r,Ut=Mn.trustedTypes,Ki=Ut?Ut.createPolicy("lit-html",{createHTML:r=>r}):void 0,Ln="$lit$",de=`lit$${Math.random().toFixed(9).slice(2)}$`,Un="?"+de,cs=`<${Un}>`,Ce=document,ut=()=>Ce.createComment(""),dt=r=>r===null||typeof r!="object"&&typeof r!="function",Nn=Array.isArray,er=r=>Nn(r)||typeof r?.[Symbol.iterator]=="function",In=`[ 	
\f\r]`,ct=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Yi=/-->/g,Ji=/>/g,De=RegExp(`>|${In}(?:([^\\s"'>=/]+)(${In}*=${In}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Xi=/'/g,Zi=/"/g,tr=/^(?:script|style|textarea|title)$/i,Wn=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),f=Wn(1),Fn=Wn(2),La=Wn(3),V=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),Qi=new WeakMap,Pe=Ce.createTreeWalker(Ce,129);function nr(r,e){if(!Nn(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return Ki!==void 0?Ki.createHTML(e):e}var ir=(r,e)=>{let t=r.length-1,n=[],i,s=e===2?"<svg>":e===3?"<math>":"",a=ct;for(let p=0;p<t;p++){let u=r[p],b,h,v=-1,E=0;for(;E<u.length&&(a.lastIndex=E,h=a.exec(u),h!==null);)E=a.lastIndex,a===ct?h[1]==="!--"?a=Yi:h[1]!==void 0?a=Ji:h[2]!==void 0?(tr.test(h[2])&&(i=RegExp("</"+h[2],"g")),a=De):h[3]!==void 0&&(a=De):a===De?h[0]===">"?(a=i??ct,v=-1):h[1]===void 0?v=-2:(v=a.lastIndex-h[2].length,b=h[1],a=h[3]===void 0?De:h[3]==='"'?Zi:Xi):a===Zi||a===Xi?a=De:a===Yi||a===Ji?a=ct:(a=De,i=void 0);let w=a===De&&r[p+1].startsWith("/>")?" ":"";s+=a===ct?u+cs:v>=0?(n.push(b),u.slice(0,v)+Ln+u.slice(v)+de+w):u+de+(v===-2?p:w)}return[nr(r,s+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},pt=class r{constructor({strings:e,_$litType$:t},n){let i;this.parts=[];let s=0,a=0,p=e.length-1,u=this.parts,[b,h]=ir(e,t);if(this.el=r.createElement(b,n),Pe.currentNode=this.el.content,t===2||t===3){let v=this.el.content.firstChild;v.replaceWith(...v.childNodes)}for(;(i=Pe.nextNode())!==null&&u.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let v of i.getAttributeNames())if(v.endsWith(Ln)){let E=h[a++],w=i.getAttribute(v).split(de),T=/([.?@])?(.*)/.exec(E);u.push({type:1,index:s,name:T[2],strings:w,ctor:T[1]==="."?Wt:T[1]==="?"?Ft:T[1]==="@"?Ht:Ie}),i.removeAttribute(v)}else v.startsWith(de)&&(u.push({type:6,index:s}),i.removeAttribute(v));if(tr.test(i.tagName)){let v=i.textContent.split(de),E=v.length-1;if(E>0){i.textContent=Ut?Ut.emptyScript:"";for(let w=0;w<E;w++)i.append(v[w],ut()),Pe.nextNode(),u.push({type:2,index:++s});i.append(v[E],ut())}}}else if(i.nodeType===8)if(i.data===Un)u.push({type:2,index:s});else{let v=-1;for(;(v=i.data.indexOf(de,v+1))!==-1;)u.push({type:7,index:s}),v+=de.length-1}s++}}static createElement(e,t){let n=Ce.createElement("template");return n.innerHTML=e,n}};function Oe(r,e,t=r,n){if(e===V)return e;let i=n!==void 0?t._$Co?.[n]:t._$Cl,s=dt(e)?void 0:e._$litDirective$;return i?.constructor!==s&&(i?._$AO?.(!1),s===void 0?i=void 0:(i=new s(r),i._$AT(r,t,n)),n!==void 0?(t._$Co??=[])[n]=i:t._$Cl=i),i!==void 0&&(e=Oe(r,i._$AS(r,e.values),i,n)),e}var Nt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,i=(e?.creationScope??Ce).importNode(t,!0);Pe.currentNode=i;let s=Pe.nextNode(),a=0,p=0,u=n[0];for(;u!==void 0;){if(a===u.index){let b;u.type===2?b=new Ve(s,s.nextSibling,this,e):u.type===1?b=new u.ctor(s,u.name,u.strings,this,e):u.type===6&&(b=new Bt(s,this,e)),this._$AV.push(b),u=n[++p]}a!==u?.index&&(s=Pe.nextNode(),a++)}return Pe.currentNode=Ce,i}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},Ve=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,i){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=Oe(this,e,t),dt(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==V&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):er(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&dt(this._$AH)?this._$AA.nextSibling.data=e:this.T(Ce.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,i=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=pt.createElement(nr(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===i)this._$AH.p(t);else{let s=new Nt(i,this),a=s.u(this.options);s.p(t),this.T(a),this._$AH=s}}_$AC(e){let t=Qi.get(e.strings);return t===void 0&&Qi.set(e.strings,t=new pt(e)),t}k(e){Nn(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,i=0;for(let s of e)i===t.length?t.push(n=new r(this.O(ut()),this.O(ut()),this,this.options)):n=t[i],n._$AI(s),i++;i<t.length&&(this._$AR(n&&n._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=Gi(e).nextSibling;Gi(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Ie=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,i,s){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=s,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(e,t=this,n,i){let s=this.strings,a=!1;if(s===void 0)e=Oe(this,e,t,0),a=!dt(e)||e!==this._$AH&&e!==V,a&&(this._$AH=e);else{let p=e,u,b;for(e=s[0],u=0;u<s.length-1;u++)b=Oe(this,p[n+u],t,u),b===V&&(b=this._$AH[u]),a||=!dt(b)||b!==this._$AH[u],b===m?e=m:e!==m&&(e+=(b??"")+s[u+1]),this._$AH[u]=b}a&&!i&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Wt=class extends Ie{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},Ft=class extends Ie{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},Ht=class extends Ie{constructor(e,t,n,i,s){super(e,t,n,i,s),this.type=5}_$AI(e,t=this){if((e=Oe(this,e,t,0)??m)===V)return;let n=this._$AH,i=e===m&&n!==m||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,s=e!==m&&(n===m||i);i&&this.element.removeEventListener(this.name,this,n),s&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Bt=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Oe(this,e)}},rr={M:Ln,P:de,A:Un,C:1,L:ir,R:Nt,D:er,V:Oe,I:Ve,H:Ie,N:Ft,U:Ht,B:Wt,F:Bt},us=Mn.litHtmlPolyfillSupport;us?.(pt,Ve),(Mn.litHtmlVersions??=[]).push("3.3.3");var or=(r,e,t)=>{let n=t?.renderBefore??e,i=n._$litPart$;if(i===void 0){let s=t?.renderBefore??null;n._$litPart$=i=new Ve(e.insertBefore(ut(),s),s,void 0,t??{})}return i._$AI(r),i};var Hn=globalThis,ge=class extends ue{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=or(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return V}};ge._$litElement$=!0,ge.finalized=!0,Hn.litElementHydrateSupport?.({LitElement:ge});var ds=Hn.litElementPolyfillSupport;ds?.({LitElement:ge});(Hn.litElementVersions??=[]).push("4.2.2");var Z={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},je=r=>(...e)=>({_$litDirective$:r,values:e}),ve=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:ps}=rr,sr=r=>r;var lr=r=>r.strings===void 0,ar=()=>document.createComment(""),ze=(r,e,t)=>{let n=r._$AA.parentNode,i=e===void 0?r._$AB:e._$AA;if(t===void 0){let s=n.insertBefore(ar(),i),a=n.insertBefore(ar(),i);t=new ps(s,a,r,r.options)}else{let s=t._$AB.nextSibling,a=t._$AM,p=a!==r;if(p){let u;t._$AQ?.(r),t._$AM=r,t._$AP!==void 0&&(u=r._$AU)!==a._$AU&&t._$AP(u)}if(s!==i||p){let u=t._$AA;for(;u!==s;){let b=sr(u).nextSibling;sr(n).insertBefore(u,i),u=b}}}return t},be=(r,e,t=r)=>(r._$AI(e,t),r),fs={},Vt=(r,e=fs)=>r._$AH=e,cr=r=>r._$AH,jt=r=>{r._$AR(),r._$AA.remove()};var ye=je(class extends ve{constructor(r){if(super(r),r.type!==Z.PROPERTY&&r.type!==Z.ATTRIBUTE&&r.type!==Z.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!lr(r))throw Error("`live` bindings can only contain a single expression")}render(r){return r}update(r,[e]){if(e===V||e===m)return e;let t=r.element,n=r.name;if(r.type===Z.PROPERTY){if(e===t[n])return V}else if(r.type===Z.BOOLEAN_ATTRIBUTE){if(!!e===t.hasAttribute(n))return V}else if(r.type===Z.ATTRIBUTE&&t.getAttribute(n)===e+"")return V;return Vt(r),e}});var hs=["text","number","date","select","boolean","file","display"],ms="otpCode",we=r=>typeof r=="string"?r:"",ur=r=>typeof r=="string"||typeof r=="number"||typeof r=="boolean";function zt(r){return Array.isArray(r)?r.flatMap((e,t)=>{if(typeof e=="string")return[{value:String(t),label:e}];let{value:n,label:i}=e??{};return ur(n)?[{value:String(n),label:we(i)||String(n)}]:[]}):r&&typeof r=="object"?Object.entries(r).flatMap(([e,t])=>typeof t=="string"?[{value:e,label:t}]:[]):[]}function Bn(r){let e=zt(Array.isArray(r)?r.map(n=>typeof n=="string"?{value:n,label:n}:n):r),t=new Set([""]);return e.flatMap(({value:n,label:i})=>{let s=n.trim()===""?"":n;return t.has(s)?[]:(t.add(s),[{value:n,label:i||n}])})}function qt(r){let e=/^\d{4}-\d{2}-\d{2}$/.test(r)?Date.parse(`${r}T00:00:00Z`):NaN;return!Number.isNaN(e)&&new Date(e).toISOString().startsWith(r)}function Gt(r,e){return ur(e)&&r?.find(t=>t.value===String(e))?.label||null}function Kt(r){let e=r&&typeof r=="object"?r:{},t=Array.isArray(e.fields)?e.fields:[],n=[];for(let i of t){if(!i||typeof i!="object")continue;let s=i,a=we(s.name).trim();if(a===""||a.startsWith("__"))continue;let p=hs.includes(s.type)?s.type:"text",u=p==="select"?Bn(s.options):[],b=p==="select"&&u.length===0||a===ms&&["number","date","select"].includes(p)?"text":p,h=b==="select"?u:zt(s.options);n.push({name:a,label:we(s.label).trim()||a,type:b,handler:b==="file"&&we(s.handler)||null,required:s.required===!0&&b!=="display",...h.length>0?{options:h}:{}})}return{title:we(e.title),description:we(e.description),template:we(e.template)||we(e.templateId)||null,fields:n}}function gs(r){return typeof r=="string"?["1","true","ja","wahr","yes"].includes(r.trim().toLowerCase()):r===!0||r===1}function dr(r,e){let t={};for(let n of r){let i=e[n.name];if(!(n.type==="display"||i===void 0||i===null))if(n.type==="boolean")t[n.name]=gs(i);else if(typeof i=="number"){let s=String(i);t[n.name]=s.includes("e-")?i.toFixed(15).replace(/0+$/,""):s}else(typeof i=="string"||n.type==="select"&&typeof i=="boolean")&&(t[n.name]=String(i))}return t}function pr(r,e){let t={};for(let n of r){let i=e[n.name];switch(n.type){case"display":break;case"boolean":t[n.name]=i===!0;break;case"file":typeof i=="string"&&i!==""&&(t[n.name]=i);break;default:t[n.name]=typeof i=="string"?i:""}}return t}var vs={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function bs(r){return r.replace(/[&<>"']/g,e=>vs[e]??e)}function fr(r,e){return r.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(t,n)=>{let i=e[n];return typeof i=="string"||typeof i=="number"||typeof i=="boolean"?bs(String(i)):""})}function hr(r){return typeof r=="boolean"?r:typeof r=="number"?String(r):typeof r=="string"&&r!==""?r:null}function Vn(r){return r===null?"loading":r.finished?"finished":r.interactive&&r.status==="waiting_event"?"interactive":r.status==="running"?"running":"waiting"}function mr(r,e=!1){if(r.finished)return`status.instance.finishedText.${r.status}`;if(r.status==="running"&&e)return"runner.stillRunning";if(r.status==="waiting_event"&&!r.interactive)switch(r.type){case"approval":return"runner.waitingApproval";case"tasks":return"runner.waitingTasks";default:return"runner.waitingSub"}return`status.instance.waitingText.${r.status}`}function gr(){let r=globalThis.crypto;return r&&typeof r.randomUUID=="function"?r.randomUUID():`ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`}var W=class r extends Error{constructor(t,n,i="",s={},a=[],p={}){super(i);this.status=t;this.code=n;this.fields=s;this.errors=a;this.details=p;this.name="WfApiError"}status;code;fields;errors;details;static from(t){if(t instanceof r)return t;let n=t??{};return new r(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[],n.details??{})}};function _(...r){return r.map(e=>"/"+encodeURIComponent(e)).join("")}function ys(r){return r>=500?"internal_error":r===419?"session_expired":"unknown"}async function ws(r){let e=null;try{e=await r.json()}catch{}let t=e?.error;return typeof t?.code=="string"?new W(r.status,t.code,t.message,t.details?.fields??{},t.details?.errors??[],t.details):new W(r.status,ys(r.status))}function vr(r,e){let t=r.trim().replace(/\/+$/,"");async function n(i,s,a={}){let p=i==="POST"||i==="PUT",u=await e.headers?.()??{},b;try{b=await fetch(t+s,{method:i,headers:{Accept:"application/json",...p?{"Content-Type":"application/json"}:{},...u,...a.headers},credentials:e.credentials??"same-origin",redirect:"manual",...p?{body:JSON.stringify(a.body??{})}:{},...a.signal?{signal:a.signal}:{}})}catch(h){throw new W(0,"network",h instanceof Error?h.message:"")}if(!b.ok)throw await ws(b);return b.status===204?void 0:await b.json()}return{currentStep:(i,s)=>n("GET",_("instances",i,"current-step"),{signal:s}),sendEvent:(i,s,a,p)=>n("POST",_("instances",i,"events"),{body:{event:s,payload:a},headers:{"Idempotency-Key":p}}),back:(i,s)=>n("POST",_("instances",i,"back"),{headers:{"Idempotency-Key":s}}),template:(i,s)=>n("GET",_("templates",i),{signal:s}),approvals:(i,s,a)=>n("GET",`/approvals?limit=${i}&offset=${s}`,{signal:a}),approval:(i,s)=>n("GET",_("approvals",i),{signal:s}),decide:(i,s,a)=>n("POST",_("approvals",i,s),{body:{comment:a}}),definitions:i=>n("GET","/workflows",{signal:i}),versions:(i,s)=>n("GET",_("workflows",i,"versions"),{signal:s}),definitionVersion:(i,s,a)=>n("GET",_("workflows",i,"versions",String(s)),{signal:a}),deleteVersion:(i,s)=>n("DELETE",_("workflows",i,"versions",String(s))),definition:(i,s)=>n("GET",_("workflows",i),{signal:s}),saveDefinition:(i,s)=>n("POST",_("workflows",i),{body:{...s}}),deleteDefinition:(i,s)=>n("DELETE",`${_("workflows",i)}?revision=${encodeURIComponent(s)}`),discardDraft:(i,s)=>n("POST",_("workflows",i,"discard-draft"),{body:{revision:s}}),validateDefinition:i=>n("POST","/workflows/validate",{body:{definition:i}}),actions:i=>n("GET","/actions",{signal:i}),dataModels:(i,s)=>n("GET",`/data-models${i?"?writable=1":""}`,{signal:s}),uploadHandlers:i=>n("GET","/upload-handlers",{signal:i}),apiEndpoints:i=>n("GET","/api-endpoints",{signal:i}),templates:(i,s)=>n("GET",`/templates?type=${i}`,{signal:s}),loadTemplate:(i,s)=>n("GET",_("templates",i),{signal:s}),saveTemplate:(i,s)=>n("POST",_("templates",i),{body:{...s}}),deleteTemplate:i=>n("DELETE",_("templates",i)),templateUsage:(i,s)=>n("GET",_("templates",i,"usage"),{signal:s}),instances:(i,s,a,p)=>n("GET",`/instances?${i===null?"":`status=${i}&`}limit=${s}&offset=${a}`,{signal:p}),instanceHistory:(i,s)=>n("GET",_("instances",i,"history"),{signal:s}),cancelInstance:i=>n("POST",_("instances",i,"cancel")),resumeInstance:i=>n("POST",_("instances",i,"resume")),roles:i=>n("GET","/roles",{signal:i}),capabilities:i=>n("GET","/capabilities",{signal:i}),publications:i=>n("GET","/publications",{signal:i}),publication:(i,s)=>n("GET",_("publications",i),{signal:s}),createPublication:i=>n("POST","/publications",{body:{...i}}),updatePublication:(i,s)=>n("PUT",_("publications",i),{body:{...s}}),deletePublication:i=>n("DELETE",_("publications",i)),connections:i=>n("GET","/data-sources/connections",{signal:i}),connection:(i,s)=>n("GET",_("data-sources","connections",i),{signal:s}),createConnection:i=>n("POST","/data-sources/connections",{body:{...i}}),updateConnection:(i,s)=>n("PUT",_("data-sources","connections",i),{body:{...s}}),replaceSecret:(i,s)=>n("PUT",_("data-sources","connections",i,"secret"),{body:{secret:s}}),deleteConnection:i=>n("DELETE",_("data-sources","connections",i)),testConnection:i=>n("POST",_("data-sources","connections",i,"test")),connectionUsage:(i,s)=>n("GET",_("data-sources","connections",i,"usage"),{signal:s}),endpoints:i=>n("GET","/data-sources/endpoints",{signal:i}),endpoint:(i,s)=>n("GET",_("data-sources","endpoints",i),{signal:s}),createEndpoint:i=>n("POST","/data-sources/endpoints",{body:{...i}}),updateEndpoint:(i,s)=>n("PUT",_("data-sources","endpoints",i),{body:{...s}}),deleteEndpoint:i=>n("DELETE",_("data-sources","endpoints",i)),restModels:i=>n("GET","/data-sources/models",{signal:i}),restModel:(i,s)=>n("GET",_("data-sources","models",i),{signal:s}),createModel:i=>n("POST","/data-sources/models",{body:{...i}}),updateModel:(i,s)=>n("PUT",_("data-sources","models",i),{body:{...s}}),deleteModel:i=>n("DELETE",_("data-sources","models",i)),modelUsage:(i,s)=>n("GET",_("data-sources","models",i,"usage"),{signal:s}),sampleModel:(i,s,a)=>n("POST","/data-sources/models/sample",{body:{model:i,id:s},signal:a}),triggers:i=>n("GET","/data-sources/triggers",{signal:i}),trigger:(i,s)=>n("GET",_("data-sources","triggers",i),{signal:s}),createTrigger:i=>n("POST","/data-sources/triggers",{body:{...i}}),updateTrigger:(i,s)=>n("PUT",_("data-sources","triggers",i),{body:{...s}}),deleteTrigger:i=>n("DELETE",_("data-sources","triggers",i)),checkTrigger:i=>n("POST",_("data-sources","triggers",i,"check-now")),sourceAudit:(i,s,a,p)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(i)}&id=${encodeURIComponent(s)}&limit=${a}`,{signal:p})}}function br(r,e){return e?r.replace(/\{(\w+)\}/g,(t,n)=>n in e?String(e[n]):t):r}var Es=Symbol.for("@apollo29/workflow-elements"),As=globalThis,qe=As[Es]??={config:{},listeners:new Set};function Ss(r){qe.config={...qe.config,...r};for(let e of[...qe.listeners])e()}function jn(){return qe.config}function yr(r){return qe.listeners.add(r),()=>qe.listeners.delete(r)}var wr={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Er={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.rejectContinues":"F\xFCr Ablehnungen sieht der Ablauf einen eigenen Weg vor.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var Ar={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Sr={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.select.none":"\u2014 Bitte w\xE4hlen \u2014","runner.date.format":"JJJJ-MM-TT","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var zn={...wr,...Sr,...Ar,...Er,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var re=class extends ge{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#n=null;#s=null;#r=!1;#e=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#n=yr(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#n?.(),this.#n=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#e=this.entered,this.start(),this.#e=!1)}get settings(){return{...jn(),...this.config}}connect(){let e=this.settings,t=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&t===void 0)return null;let i=this.#s;return this.#s={api:n,base:t},i!==null&&(i.api!==n||i.base!==t)&&(this.#r||=this.#e||this.entered,this.forget(),this.requestUpdate()),n===void 0?vr(t,e):n}renderDiscarded(){return this.#r?f`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#r=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:m}get catalog(){return zn}t(e,t){let i={...this.catalog,...jn().messages,...this.config?.messages}[e];return i?br(i,t):e}errorText(e){let t=`error.${e.code}`,n=this.t(t);return n!==t?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let t=document.activeElement,n=t===null||t===document.body;for(let i=this;i!==null&&!n;){n=i===t;let s=i.getRootNode();i=s instanceof ShadowRoot?s.host:null}n&&e.map(s=>this.renderRoot.querySelector(s)).find(s=>s!==null)?.focus({preventScroll:!0})})}renderBanner(e,t){return e===null?m:f`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${t===null?m:f`<button type="button" part="button" @click=${()=>{t()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}dateTime(e){return this.#t(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#t(e,{dateStyle:"medium"})}calendarDay(e){return this.#t(e,{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"})}#t(e,t){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",t).format(n)}catch{return new Intl.DateTimeFormat("de-CH",t).format(n)}}};var Ee=ie`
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
`,Ge=ie`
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
`;function Yt(r){return[r.subjectType,r.subjectId].filter(Boolean).join(" ")}function Tr(r,e=[]){if(r===null||r==="")return null;try{let{protocol:t,origin:n}=new URL(r,document.baseURI),i=n===location.origin||e.some(s=>Ts(s)===n);return["http:","https:"].includes(t)&&i?r:null}catch{return null}}function Ts(r){try{return new URL(r).origin}catch{return null}}var Jt=ie`
  section section {
    display: grid;
    gap: var(--wfb-space-2, 0.5rem);
  }
  dl {
    display: grid;
    grid-template-columns: minmax(8rem, 1fr) 2fr;
    gap: var(--wfb-space-2, 0.5rem) var(--wfb-space-4, 1rem);
    margin: 0;
  }
  dt {
    color: var(--wfb-text-muted, inherit);
  }
  dd {
    min-width: 0;
    margin: 0;
  }
  .text {
    white-space: pre-wrap;
  }
  .overdue {
    color: var(--wfb-err-fg, inherit);
    font-weight: 600;
  }
  textarea {
    min-height: 6rem;
    resize: vertical;
  }
  @container (max-width: 28rem) {
    dl {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    dd {
      margin-block-end: var(--wfb-space-2, 0.5rem);
    }
  }
`;var _s=[403,404,409],Xt=class extends re{static styles=[Ee,Ge,Jt];static properties={approvalId:{attribute:"approval-id"}};#n=null;#s=null;#r=null;#e=null;#t=null;#i=!1;#o=!1;constructor(){super(),this.approvalId=null}get loaded(){return this.#r!==null}restartsOn(e){return e.has("approvalId")||super.restartsOn(e)}focusTitle(){this.#r!==null?this.moveFocus("h2"):this.#o=!0}async refresh(){let e=this.#n;if(e===null)return;this.#s?.abort();let t=this.#s=new AbortController;try{let n=await e.api.approval(e.id,t.signal);if(t.signal.aborted)return;this.#r=n,this.#e=null,!n.canDecide&&!this.#i&&(this.#t=null),this.requestUpdate(),this.#o&&(this.#o=!1,this.moveFocus("h2"))}catch(n){if(t.signal.aborted)return;this.#e=this.errorText(W.from(n)),this.requestUpdate()}}forget(){this.#r=null}start(){this.stop();let e=String(this.approvalId??"");this.#r!==null&&String(this.#r.id)!==e&&(this.#r=null),this.#e=null;let t=this.connect();e===""||t===null||(this.#n={id:e,api:t},this.refresh())}stop(){this.#n=null,this.#s?.abort(),this.#s=null,this.#t=null,this.#i=!1,this.requestUpdate()}updated(){let e=this.renderRoot.querySelector("dialog");e!==null&&!e.open&&this.isConnected&&e.showModal()}#c(e){this.#t={decision:e,comment:"",commentError:null,error:null},this.requestUpdate()}#f(){this.#i||this.#u()}#u(){this.#t=null,this.renderRoot.querySelector("dialog")?.close(),this.requestUpdate()}async#a(){let e=this.#n,t=this.#t,n=this.#r;if(e===null||t===null||n===null||this.#i)return;this.#i=!0,t.error=null,t.commentError=null,this.requestUpdate();let i;try{let s=t.comment.trim();({status:i}=await e.api.decide(e.id,t.decision,s||null))}catch(s){this.#n===e&&(this.#i=!1,await this.#d(t,W.from(s)));return}if(this.emit("wf-approval-decided",{approvalId:n.id,instanceId:n.instanceId,decision:t.decision,status:i}),this.#n!==e){this.refresh();return}this.#i=!1,this.#u(),await this.#h(e,n)}async#d(e,t){let n=t.fields.comment?.[0];if(t.code==="input_rejected"&&typeof n=="string")e.commentError=n,this.requestUpdate(),this.moveFocus("textarea");else if(_s.includes(t.status)){let i=this.#n;this.#u(),i!==null&&(await this.#h(i,this.#r),this.#n===i&&this.#r?.canDecide!==!1&&(this.#e=t.status===409?this.t("approval.outdated"):this.errorText(t),this.requestUpdate()))}else e.error=this.errorText(t),this.requestUpdate()}async#h(e,t){this.#o=!0,await this.refresh(),this.#n===e&&this.#e!==null&&this.#r===t&&(this.#r=null,this.requestUpdate())}render(){let e=this.#r;return f`
      <div class="sr-only" aria-live="polite">
        ${e===null?m:`${e.title}: ${this.t(`approval.state.${e.state}`)}`}
      </div>
      ${this.renderBanner(this.#e,()=>this.refresh())}
      ${e!==null?this.#m(e):this.#e===null?this.#g():m}
      ${this.#t!==null&&e!==null?this.#A(this.#t,e):m}
    `}#g(){return f`<section class="card" part="card" aria-busy="true">
      <p class="hint" part="hint">${this.t("runner.loading")}</p>
    </section>`}#m(e){return f`<section class="card" part="card" aria-labelledby="title">
      <header part="head">
        <span class="label" part="label">${e.definitionName}</span>
        <h2 id="title" part="title" tabindex="-1">${e.title}</h2>
      </header>
      <dl part="facts">
        ${this.#l("approval.subject",Yt(e))}
        ${this.#l("approval.level",e.level>1?String(e.level):"")}
        ${this.#l("approval.role",e.role)}
        ${this.#l("approval.requested",this.dateTime(e.requestedAt))}
        ${this.#l("approval.due",this.dateTime(e.dueAt),e.overdue)}
      </dl>
      <section part="fields" aria-labelledby="fields">
        <h3 id="fields" part="subtitle">${this.t("approval.fields")}</h3>
        ${e.fields.length===0?f`<p class="hint" part="hint">${this.t("approval.noFields")}</p>`:f`<dl>
                ${e.fields.map(t=>f`<dt part="field-label">${t.label||t.name}</dt>
                      <dd part="value" data-field=${t.name}>${this.#p(e,t)}</dd>`)}
              </dl>`}
      </section>
      ${e.previous.length===0?m:f`<section part="previous" aria-labelledby="previous">
              <h3 id="previous" part="subtitle">${this.t("approval.previous")}</h3>
              <ol>
                ${e.previous.map(t=>f`<li part="item">
                      <strong>${t.title}</strong>${this.#y(t)}
                    </li>`)}
              </ol>
            </section>`}
      ${e.state==="open"?this.#E(e):this.#v(e)}
    </section>`}#l(e,t,n=!1){return t===""?m:f`<dt>${this.t(e)}</dt>
          <dd>
            ${t}
            ${n?f`<span class="overdue" part="overdue">${this.t("approval.overdue")}</span>`:m}
          </dd>`}#p(e,t){if(t.hidden===!0)return f`<em>${this.t("approval.hidden")}</em>`;let{value:n}=t;if(n==null||n==="")return this.t("runner.empty");if(t.type==="file")return this.#b(e,t,n);if(t.type==="date"&&typeof n=="string"&&qt(n))return this.calendarDay(n);let i=(t.type==="select"?Bn:zt)(t.options),s=(Array.isArray(n)?n:[n]).map(a=>{let p=Gt(i,a);return p!==null?p:typeof a=="boolean"?this.t(a?"runner.yes":"runner.no"):typeof a=="string"||typeof a=="number"?String(a):null});return s.includes(null)?f`<em>${this.t("approval.value.complex")}</em>`:f`<span class="text">${s.join(", ")||this.t("runner.empty")}</span>`}#b(e,t,n){let i=null;if(typeof n=="string"){let{id:a,instanceId:p}=e;try{i=this.settings.fileUrl?.({approvalId:a,instanceId:p,step:t.step,field:t.name,value:n})??null}catch(u){console.error(u)}}let s=Tr(i,this.settings.fileOrigins);return s===null?this.t("approval.value.file"):f`<a href=${s} target="_blank" rel="noopener" part="link"
          >${this.t("approval.value.fileOpen")}</a
        >`}#y(e){let t=this.t(`approval.state.${e.state}`),n=e.decidedBy?.name||e.decidedBy?.id;return f`<p>
        ${n?this.t("approval.decidedBy",{state:t,name:n}):t}
        ${e.decidedAt===null?m:f`<span class="hint">${this.dateTime(e.decidedAt)}</span>`}
      </p>
      ${e.comment?f`<p class="text" part="comment">${e.comment}</p>`:m}`}#v(e){return f`<section part="status" aria-labelledby="decision">
      <h3 id="decision" part="subtitle">${this.t("approval.decision")}</h3>
      ${this.#y(e)}
    </section>`}#E(e){if(!e.canDecide){let t=`approval.blocked.${e.blockedReason??"unknown"}`,n=this.t(t,{role:e.role});return f`<p part="text" data-blocked=${e.blockedReason??"unknown"}>
        ${n===t?this.t("approval.blocked.unknown"):n}
      </p>`}return f`<div class="actions" part="actions">
      <button
        type="button"
        class="primary"
        part="button button-primary"
        data-decision="approve"
        @click=${()=>this.#c("approve")}
      >
        ${this.t("approval.approve")}
      </button>
      <button
        type="button"
        part="button button-reject"
        data-decision="reject"
        @click=${()=>this.#c("reject")}
      >
        ${this.t("approval.reject")}
      </button>
    </div>`}#A(e,t){let n=e.decision==="reject",i=[n?"hint":"",e.commentError===null?"":"comment-error"];return f`<dialog
      part="dialog"
      aria-labelledby="question"
      aria-describedby=${n?"hint":m}
      @cancel=${s=>{s.preventDefault(),this.#f()}}
      @close=${()=>{this.#t===e&&!this.#i?this.#u():this.#t===e&&this.requestUpdate()}}
    >
      <form
        novalidate
        aria-busy=${this.#i?"true":m}
        @submit=${s=>{s.preventDefault(),this.#a()}}
      >
        <h2 id="question" part="dialog-title">
          ${this.t(`approval.dialog.${e.decision}`,{title:t.title})}
        </h2>
        ${n?f`<p id="hint" part="text">${this.t(t.rejectContinues===!0?"approval.dialog.rejectContinues":"approval.dialog.rejectHint")}</p>`:m}
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="comment">
            ${this.t("approval.dialog.comment")}
          </label>
          <textarea
            id="comment"
            part="input"
            .value=${ye(e.comment)}
            aria-invalid=${e.commentError===null?m:"true"}
            aria-describedby=${i.filter(Boolean).join(" ")||m}
            @input=${s=>{e.comment=s.target.value}}
          ></textarea>
          ${e.commentError===null?m:f`<span id="comment-error" class="error" part="error">${e.commentError}</span>`}
        </div>
        ${e.error===null?m:f`<div class="banner" part="banner" role="alert">
                ${this.t("runner.error",{message:e.error})}
              </div>`}
        <div class="actions" part="actions">
          <button
            type="submit"
            class="primary"
            part="button button-primary"
            data-confirm
            aria-disabled=${this.#i?"true":m}
          >
            ${this.t(this.#i?"approval.dialog.sending":`approval.${e.decision}`)}
          </button>
          <button
            type="button"
            part="button"
            data-cancel
            aria-disabled=${this.#i?"true":m}
            @click=${()=>this.#f()}
          >
            ${this.t("approval.dialog.cancel")}
          </button>
        </div>
      </form>
    </dialog>`}};var _r=(r,e,t)=>{let n=new Map;for(let i=e;i<=t;i++)n.set(r[i],i);return n},Ke=je(class extends ve{constructor(r){if(super(r),r.type!==Z.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,e,t){let n;t===void 0?t=e:e!==void 0&&(n=e);let i=[],s=[],a=0;for(let p of r)i[a]=n?n(p,a):a,s[a]=t(p,a),a++;return{values:s,keys:i}}render(r,e,t){return this.dt(r,e,t).values}update(r,[e,t,n]){let i=cr(r),{values:s,keys:a}=this.dt(e,t,n);if(!Array.isArray(i))return this.ut=a,s;let p=this.ut??=[],u=[],b,h,v=0,E=i.length-1,w=0,T=s.length-1;for(;v<=E&&w<=T;)if(i[v]===null)v++;else if(i[E]===null)E--;else if(p[v]===a[w])u[w]=be(i[v],s[w]),v++,w++;else if(p[E]===a[T])u[T]=be(i[E],s[T]),E--,T--;else if(p[v]===a[T])u[T]=be(i[v],s[T]),ze(r,u[T+1],i[v]),v++,T--;else if(p[E]===a[w])u[w]=be(i[E],s[w]),ze(r,i[v],i[E]),E--,w++;else if(b===void 0&&(b=_r(a,w,T),h=_r(p,v,E)),b.has(p[v]))if(b.has(p[E])){let x=h.get(a[w]),K=x!==void 0?i[x]:null;if(K===null){let P=ze(r,i[v]);be(P,s[w]),u[w]=P}else u[w]=be(K,s[w]),ze(r,i[v],K),i[x]=null;w++}else jt(i[E]),E--;else jt(i[v]),v++;for(;w<=T;){let x=ze(r,u[T+1]);be(x,s[w]),u[w++]=x}for(;v<=E;){let x=i[v++];x!==null&&jt(x)}return this.ut=a,Vt(r,u),V}});var Ye=20,$s="card, head, label, title, facts, fields, subtitle, field, field-label, value, link, previous, item, comment, status, text, hint, overdue, actions, button, button-primary, button-reject, dialog, dialog-title, input, error, banner",Zt=class extends re{static styles=[Ee,Ge,Jt];static properties={detailUrl:{attribute:"detail-url"}};#n=null;#s=null;#r=null;#e=0;#t=null;#i=null;constructor(){super(),this.detailUrl=null}get loaded(){return this.#r!==null}async refresh(){let e=this.#n;if(e===null)return;this.#s?.abort();let t=this.#s=new AbortController;try{let n=await e.approvals(Ye,this.#e,t.signal);if(n.approvals.length===0&&this.#e>0&&!t.signal.aborted&&(this.#e=Math.max(0,Math.ceil(n.total/Ye)-1)*Ye,n=await e.approvals(Ye,this.#e,t.signal)),t.signal.aborted)return;this.#r=n,this.#t=null}catch(n){if(t.signal.aborted)return;this.#t=this.errorText(W.from(n))}this.requestUpdate()}forget(){this.#r=null,this.#e=0,this.#i=null}start(){this.stop(),this.#t=null,this.#n=this.connect(),this.refresh()}stop(){this.#n=null,this.#s?.abort(),this.#s=null}updated(e){super.updated(e),this.#o&&(this.#o=!1,this.renderRoot.querySelector("wf-approval")?.focusTitle())}#o=!1;#c(e){this.#i=e,this.#o=!0,this.requestUpdate()}async#f(){let e=this.#i;this.#i=null,this.requestUpdate(),await this.refresh(),this.moveFocus(`[data-approval="${e}"]`,"h2")}async#u(e){this.#e=Math.max(0,e),await this.refresh(),this.moveFocus("h2")}render(){if(this.#i!==null)return f`<div class="actions">
          <button
            type="button"
            class="link"
            part="button button-back"
            @click=${()=>{this.#f()}}
          >
            ${this.t("approvals.back")}
          </button>
        </div>
        <wf-approval
          exportparts=${$s}
          .apiBase=${this.apiBase}
          .config=${this.config}
          .approvalId=${String(this.#i)}
        ></wf-approval>`;let e=this.#r;return f`
      ${this.renderBanner(this.#t,()=>this.refresh())}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e===null&&this.#t===null?"true":m}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("approvals.title")}</h2>
        ${e!==null?this.#a(e):this.#t===null?f`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:m}
      </section>
    `}#a(e){if(e.approvals.length===0)return f`<p part="text">${this.t("approvals.empty")}</p>`;let t=this.#e+e.approvals.length;return f`<ul part="list">
        ${Ke(e.approvals,n=>n.id,n=>this.#h(n))}
      </ul>
      ${this.#e===0&&t>=e.total?m:f`<nav class="actions" part="actions" aria-label=${this.t("approvals.pages")}>
              ${this.#d("approvals.previous",this.#e-Ye,this.#e>0)}
              ${this.#d("approvals.next",this.#e+Ye,t<e.total)}
              <p class="hint" part="hint" aria-live="polite">
                ${this.t("approvals.range",{from:this.#e+1,to:t,total:e.total})}
              </p>
            </nav>`}`}#d(e,t,n){return f`<button
      type="button"
      part="button"
      ?disabled=${!n}
      @click=${()=>{this.#u(t)}}
    >
      ${this.t(e)}
    </button>`}#h(e){let t=[e.definitionName,Yt(e),e.level>1?`${this.t("approval.level")} ${e.level}`:"",e.dueAt===null?"":`${this.t("approval.due")}: ${this.dateTime(e.dueAt)}`];return f`<li part="item">
      ${this.detailUrl?f`<a
              class="open"
              part="link"
              data-approval=${e.id}
              href=${this.detailUrl.replaceAll("{id}",encodeURIComponent(String(e.id)))}
              >${e.title}</a
            >`:f`<button
              type="button"
              class="link open"
              part="link"
              data-approval=${e.id}
              @click=${()=>this.#c(e.id)}
            >
              ${e.title}
            </button>`}
      <span class="hint" part="hint">${t.filter(Boolean).join(" \xB7 ")}</span>
      ${e.overdue?f`<span class="overdue" part="overdue">${this.t("approval.overdue")}</span>`:m}
    </li>`}};function Qt(r){return r.activeVersion===void 0?r.status==="active"?r.version:null:r.activeVersion}function xs(r){let e=r.trim(),t=e.toLowerCase();return t==="true"||t==="ja"||t==="wahr"?"true":t==="false"||t==="nein"||t==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function ks(r){return r.field.trim()===""?"true":`context['${r.field}'] ${r.op} ${xs(r.value)}`}function $r(r){let e=new Set(r.steps.map(h=>h.name)),t=new Map(r.steps.map(h=>[h.name,h])),n=h=>(t.get(h)?.transitions??[]).filter(v=>e.has(v.to)),i=h=>{let v=new Map,E=[[h,0]];for(;E.length>0;){let[w,T]=E.shift();if(!v.has(w)){v.set(w,T);for(let x of n(w))E.push([x.to,T+1])}}return v},s=(h,v)=>{if(h.length===0)return null;let E=h.map(i),w=null,T=Number.POSITIVE_INFINITY;for(let x of E[0].keys()){if(x===v||!E.every(P=>P.has(x)))continue;let K=Math.max(...E.map(P=>P.get(x)));K<T&&(T=K,w=x)}return w},a=(h,v)=>{let E=[],w=new Set,T=h;for(;T!==null&&e.has(T)&&T!==v&&!w.has(T);){w.add(T),E.push(T);let x=n(T);if(x.length!==1)break;T=x[0].to}return E},p=[],u=new Set,b=r.startStep&&e.has(r.startStep)?r.startStep:null;for(;b!==null&&!u.has(b);){u.add(b);let h=n(b);if(h.length<2){p.push({kind:"step",name:b}),b=h.length===1?h[0].to:null;continue}let v=s(h.map(w=>w.to),b),E=h.map(w=>({condition:Rs(w),isElse:qn(w),button:qn(w)&&w.event?w.label.trim()||w.event:null,steps:a(w.to,v)}));for(let w of E)for(let T of w.steps)u.add(T);if(p.push({kind:"fork",from:b,lanes:E,merge:v}),v===null){b=null;continue}if(n(v).length>=2){b=v;continue}u.add(v),b=n(v)[0]?.to??null}for(let h of r.steps)u.has(h.name)||p.push({kind:"step",name:h.name});return p}function qn(r){if(r.mode==="raw"){let e=r.raw.trim();return e===""||e==="true"}return r.condition.field.trim()===""}function Rs(r){return qn(r)?"":r.mode==="raw"?r.raw.trim():ks(r.condition)}function xr(r,e){return{name:r,type:e,action:null,config:{},title:e==="interactive"?r:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function Ds(r){return r.isElse?r.button!==null?{kind:"button",text:r.button}:{kind:"else",text:""}:{kind:"condition",text:r.condition}}function Ps(r){let e=new Map(r.steps.map(i=>[i.name,i])),t=new Set,n=e.has(r.startStep)?[r.startStep]:[];for(;n.length>0;){let i=n.shift();if(!t.has(i)){t.add(i);for(let s of e.get(i)?.transitions??[])e.has(s.to)&&n.push(s.to)}}return t}function kr(r){let e=$r(r),t=Ps(r),n=[],i=[],s=[],a=null,p=()=>{s.length>0&&(n.push({kind:"chain",steps:s}),s=[])};for(let u of e){if(u.kind==="step"){t.has(u.name)?a?a.tail.push(u.name):s.push(u.name):i.push(u.name);continue}if(a){let h=n[a.index];h?.kind==="fork"&&(n[a.index]={...h,tail:a.tail,continues:a.tail.length===0})}let b=a?a.tail.at(-1)??null:s.pop()??null;if(a&&a.tail.length>0){let h=n[a.index];h?.kind==="fork"&&(n[a.index]={...h,tail:a.tail.slice(0,-1),continues:!0})}p(),n.push({kind:"fork",prev:b,from:u.from,lanes:u.lanes.map(h=>({label:Ds(h),steps:h.steps})),merge:u.merge,tail:[],continues:!1}),a={tail:[],index:n.length-1}}if(a){let u=n[a.index];u?.kind==="fork"&&(n[a.index]={...u,tail:a.tail})}return p(),i.length>0&&n.push({kind:"unreachable",steps:i}),n}var Me=8,ft=18,G=20,Rr=4,Dr=108,Cs={interactive:"interactive",timer:"timer",automatic:"automatic",workflow:"workflow",check:"data-check",write:"data-write",api:"api-call","otp-request":"otp-request","otp-verify":"otp-verify"};function Os(r){return{id:"",name:"",startStep:r.startStep,inputs:[],steps:r.steps.map(e=>({...xr(e.name,"automatic"),transitions:e.transitions.map(t=>({to:t.to,event:t.event,mode:"raw",condition:{field:"",op:"==",value:""},raw:t.conditional?"bedingt":"true",label:""}))}))}}function Is(r){return r<=1?[G]:r===2?[10,30]:Array.from({length:r},(e,t)=>6+t*28/(r-1))}function Pr(r){if(!r||r.steps.length===0)return{width:Dr,squares:[],paths:[],steps:0,branches:0};let e=new Map(r.steps.map(u=>[u.name,Cs[u.kind]??"automatic"])),t=[],n=[],i=Rr,s=null,a=0,p=(u,b=G)=>{let h=i;return s!==null&&b===G&&n.push(`M${s} ${G}H${h}`),t.push({x:h,y:b-Me/2,kind:e.get(u)??"automatic"}),i+=ft,s=h+Me,h};for(let u of kr(Os(r))){if(u.kind==="chain"){u.steps.forEach(x=>p(x));continue}if(u.kind==="unreachable"){s=null,i+=6,u.steps.forEach(x=>{p(x),s=null});continue}a++,u.prev&&p(u.prev);let h=p(u.from)+Me,v=Is(u.lanes.length),E=h+16,w=[];u.lanes.forEach((x,K)=>{let P=v[K]??G;n.push(P===G?`M${h} ${G}H${E}`:`M${h} ${G}C${h+8} ${G} ${h+8} ${P} ${E} ${P}`);let F=E;x.steps.forEach((fe,Xe)=>{Xe>0&&n.push(`M${F-ft+Me} ${P}H${F}`),t.push({x:F,y:P-Me/2,kind:e.get(fe)??"automatic"}),F+=ft}),w.push(x.steps.length>0?F-ft+Me:E)});let T=Math.max(...w);i=T+16,s=null,u.merge&&(u.lanes.forEach((x,K)=>{let P=v[K]??G,F=w[K]??T,fe=F<T?`M${F} ${P}H${T}`:"";fe&&n.push(fe),n.push(P===G?`M${T} ${G}H${i}`:`M${T} ${P}C${T+8} ${P} ${T+8} ${G} ${i} ${G}`)}),p(u.merge),u.tail.forEach(x=>p(x)))}return{width:Math.max(Dr,i-ft+Me+Rr),squares:t,paths:n,steps:r.steps.length,branches:a}}var en=class{constructor(e){this.host=e;e.addController(this)}host;#n=null;ask(e){return this.#e(!1),new Promise(t=>{this.#n={options:e,resolve:t},this.host.requestUpdate()})}close(){this.#e(!1)}hostUpdated(){let e=this.#s();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#e(!1)}render(){if(this.#n===null)return m;let{title:e,text:t,confirm:n,cancel:i}=this.#n.options;return f`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${s=>this.#r(s.target)}
    >
      <form
        @submit=${s=>{s.preventDefault(),this.#e(!0)}}
      >
        <h2 id="confirm-title" part="dialog-title">${e}</h2>
        <p id="confirm-text" part="text">${t}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#e(!1)}>
            ${i}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${n}
          </button>
        </div>
      </form>
    </dialog>`}#s(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#r(e){e===this.#s()&&!e.open&&this.#e(!1)}#e(e){let t=this.#n;t!==null&&(this.#n=null,this.#s()?.close(),this.host.requestUpdate(),t.resolve(e))}};function Cr(r,e,t){return{title:r("workflow.delete.title",{name:e}),text:`${r("workflow.delete.text")}${t===0?"":` ${r(t===1?"workflow.delete.run":"workflow.delete.runs",{n:t})}`}`,confirm:r("workflow.delete"),cancel:r("action.cancel")}}function Or(r,{code:e,details:t}){if(e==="stale")return r("workflow.delete.stale");let n=e==="not_deletable"?t.reason:null;if(n==="active")return r("workflow.delete.active");if(n==="not_ready")return r("workflow.delete.notReady");if(n==="open_instances"){let i=["running","failed"].filter(s=>Number(t[s])>0).map(s=>r(`workflow.delete.open.${s}`,{n:Number(t[s])}));return r("workflow.delete.open",{list:i.join(", ")})}if(n==="used"){let i=a=>t[a]??[],s=[...i("workflows").map(a=>r("workflow.delete.used.workflow",{id:String(a.definitionId),version:Number(a.version),step:String(a.step)})),...i("triggers").map(a=>r("workflow.delete.used.trigger",{name:String(a.name||a.id)})),...i("publications").map(a=>r("workflow.delete.used.publication",{name:a}))];return r("workflow.delete.used",{list:s.join(", ")})}return null}function Gn(r,e,t){return r.replaceAll("{id}",()=>encodeURIComponent(e)).replaceAll("{version}",String(t??""))}var Ir=ie`
  .filters {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: var(--wfb-space-3, 0.75rem);
  }
  .new {
    justify-self: start;
  }
  .row {
    display: grid;
    grid-template-columns: 9rem minmax(0, 1fr) auto;
    gap: var(--wfb-space-2, 0.5rem) var(--wfb-space-4, 1rem);
    align-items: center;
  }
  .row[data-linked] {
    cursor: pointer;
  }
  .name {
    display: grid;
    min-width: 0;
  }
  .older {
    padding-inline-start: var(--wfb-space-4, 1rem);
  }
  .pill {
    display: inline-block;
    padding: 0.125rem 0.5rem;
    border: 1px solid var(--wfb-border-strong, ButtonBorder);
    border-radius: var(--wfb-radius-full, 999px);
    font-size: 0.875em;
    white-space: nowrap;
  }
  .pill.active {
    border-color: var(--wfb-ok-bd, ButtonBorder);
    background: var(--wfb-ok-bg, transparent);
    color: var(--wfb-ok-fg, inherit);
  }
  .pill.draft {
    border-style: dashed;
  }
  svg {
    display: block;
    width: 100%;
    height: 2.5rem;
  }
  path {
    fill: none;
    stroke: var(--wfb-text-muted, currentColor);
  }
  /* Die Farbe wiederholt nur, was die Vorschau im Editor zeigt; der Text nennt die Schritte. */
  rect {
    fill: var(--wfb-auto-fg, currentColor);
  }
  rect.interactive {
    fill: var(--wfb-int-fg, currentColor);
  }
  rect.timer {
    fill: var(--wfb-tim-fg, currentColor);
  }
  rect.workflow {
    fill: var(--wfb-wf-fg, currentColor);
  }
  rect.data-check {
    fill: var(--wfb-dc-fg, currentColor);
  }
  rect.data-write {
    fill: var(--wfb-dw-fg, currentColor);
  }
  rect.api-call {
    fill: var(--wfb-api-fg, currentColor);
  }
  rect.otp-request,
  rect.otp-verify {
    fill: var(--wfb-otp-fg, currentColor);
  }
  @container (max-width: 40rem) {
    .filters,
    .row {
      grid-template-columns: minmax(0, 1fr);
    }
    .older {
      padding-inline-start: 0;
    }
  }
`;var Ms=["all","active","draft","inactive"],tn=class extends re{static styles=[Ee,Ge,Ir];static properties={editorUrl:{attribute:"editor-url"},versionUrl:{attribute:"version-url"},newUrl:{attribute:"new-url"},hideDelete:{type:Boolean,attribute:"hide-delete"}};#n=new en(this);#s=null;#r=new AbortController;#e=null;#t=null;#i=null;#o=null;#c=!1;#f="";#u="all";#a=new Map;constructor(){super(),this.editorUrl=null,this.versionUrl=null,this.newUrl=null,this.hideDelete=!1}get loaded(){return this.#t!==null}async refresh(){let e=this.#s;if(e===null)return;this.#e?.abort();let t=this.#e=new AbortController;try{let{definitions:n}=await e.definitions(t.signal);if(t.signal.aborted)return;this.#t=n,this.#i=null}catch(n){if(t.signal.aborted)return;this.#i=this.errorText(W.from(n))}this.requestUpdate()}showDeleted(e){this.#o={ok:!0,text:this.t("workflow.delete.done",{name:e})},this.requestUpdate(),this.moveFocus("h2"),this.#l()}forget(){this.#n.close(),this.#t=null,this.#a.clear(),this.#o=null}start(){this.stop(),this.#i=null,this.#r=new AbortController,this.#s=this.connect(),this.refresh();for(let e of this.#a.keys())this.#d(e)}stop(){this.#s=null,this.#r.abort(),this.#e?.abort(),this.#e=null}async#d(e){let{signal:t}=this.#r;if(this.#s===null)return;let n;try{let{versions:i}=await this.#s.versions(e,t);n={list:i.filter(s=>s.deleteBlockedBy!=="latest")}}catch(i){n={error:this.errorText(W.from(i))}}!t.aborted&&this.#a.has(e)&&(this.#a.set(e,n),this.requestUpdate())}#h(e){this.#a.delete(e)||(this.#a.set(e,{}),this.#d(e)),this.requestUpdate()}async#g(e,t){let{signal:n}=this.#r,i=this.#s;if(!(!await this.#n.ask({title:this.t("overview.version.confirm.title",{version:t}),text:this.t("overview.version.confirm.text",{id:e,version:t}),confirm:this.t("overview.version.remove",{version:t}),cancel:this.t("action.cancel")})||i===null||n.aborted)){this.#o=null;try{await i.deleteVersion(e,t),this.#o={ok:!0,text:this.t("overview.version.removed",{id:e,version:t})}}catch(a){this.#o={ok:!1,text:this.errorText(W.from(a))}}if(n.aborted){this.#o=null;return}this.requestUpdate(),await Promise.all([this.#d(e),this.refresh()]),this.moveFocus(`[data-toggle="${CSS.escape(e)}"]`,"h2"),this.#l()}}async#m({id:e,name:t}){let{signal:n}=this.#r,i=this.#s;if(i?.deleteDefinition===void 0||i.definition===void 0||this.#c)return;this.#c=!0,this.#o=null,this.requestUpdate();let s=!1;try{let{revision:a,totalInstances:p}=await i.definition(e,n),u=this.t.bind(this);if(n.aborted||!await this.#n.ask(Cr(u,t,p??0)))return;await i.deleteDefinition(e,a??""),s=!0}catch(a){let p=W.from(a);if(s=p.status===404,!s){let u=Or(this.t.bind(this),p)??this.errorText(p);this.#o={ok:!1,text:u}}}finally{this.#c=!1,this.requestUpdate()}if(s&&this.emit("wf-definition-deleted",{definitionId:e,name:t}),n.aborted){this.#o=null;return}s&&(this.#o={ok:!0,text:this.t("workflow.delete.done",{name:t})},this.#a.delete(e)),await this.refresh(),this.moveFocus(`[data-delete="${CSS.escape(e)}"]`,"h2"),this.#l()}#l(){this.updateComplete.then(()=>this.renderRoot.querySelector("[data-notice]")?.scrollIntoView?.({block:"nearest"}))}#p(e){return e.deletable===!0&&!this.hideDelete&&this.settings.hideDelete!==!0&&this.#s?.deleteDefinition!==void 0&&this.#s.definition!==void 0}#b(e){let t=this.#f.trim().toLocaleLowerCase();return e.filter(n=>(this.#u==="all"||n.status===this.#u||this.#u==="active"&&Qt(n)!==null)&&[n.name,n.id].some(i=>i.toLocaleLowerCase().includes(t)))}#y(e){let t=e.target;this.editorUrl&&!t.closest("a, button")&&e.currentTarget.querySelector("a.open")?.click()}render(){let e=this.#t,t=this.#o;return f`
      ${this.renderBanner(this.#i,()=>this.refresh())}
      ${t===null?m:t.ok?f`<p part="notice" role="status" data-notice>${t.text}</p>`:f`<div class="banner" part="banner" role="alert" data-notice>${t.text}</div>`}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e===null&&this.#i===null?"true":m}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("overview.label")}</h2>
        ${this.newUrl?f`<a class="open new" part="link link-new" href=${this.newUrl}
                >${this.t("overview.new")}</a
              >`:m}
        ${e!==null?this.#v(e):this.#i===null?f`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:m}
      </section>
      ${this.#n.render()}
    `}#v(e){if(e.length===0)return f`<p part="text">${this.t("overview.empty")}</p>`;let t=this.#b(e),n=this.t(this.editorUrl?"overview.footer":"overview.count",{n:t.length});return f`<div class="filters" part="filters">
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="query"
            >${this.t("overview.search")}</label
          >
          <input
            id="query"
            type="search"
            part="input"
            .value=${ye(this.#f)}
            @input=${i=>{this.#f=i.target.value,this.requestUpdate()}}
          />
        </div>
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="filter"
            >${this.t("overview.filter")}</label
          >
          <select
            id="filter"
            part="input"
            @change=${i=>{this.#u=i.target.value,this.requestUpdate()}}
          >
            ${Ms.map(i=>f`<option value=${i} ?selected=${i===this.#u}>
                  ${this.t(i==="all"?"overview.filter.all":`status.definition.${i}`)}
                </option>`)}
          </select>
        </div>
      </div>
      <ul part="list">
        ${Ke(t,i=>i.id,i=>this.#E(i))}
      </ul>
      <p class="hint" part="hint" role="status">
        ${t.length===0?this.t("overview.noMatch"):n}
      </p>`}#E(e){let t=this.#a.get(e.id),n=`older-${encodeURIComponent(e.id)}`,i=Qt(e),s=i===e.version?null:i,a=e.totalInstances===0?this.t("overview.runs.none"):this.t("overview.runs",{running:e.runningInstances,total:e.totalInstances}),p=this.t("overview.steps.meta",{n:e.structure?.steps.length??0,date:this.day(e.updatedAt)});return f`<li part="item" data-workflow=${e.id}>
      <div
        class="row"
        part="row"
        ?data-linked=${!!this.editorUrl}
        @click=${u=>this.#y(u)}
      >
        ${this.#S(e.structure)}
        <div class="name">
          ${this.editorUrl?f`<a class="open" part="link" href=${Gn(this.editorUrl,e.id)}
                  >${e.name}</a
                >`:f`<strong part="name">${e.name}</strong>`}
          <span class="hint" part="hint">${e.id}</span>
          <span part="text">${a}</span>
          ${(e.olderRunning??[]).map(u=>f`<span class="hint" part="hint"
                >${this.t("overview.runs.older",{running:u.running,version:u.version})}</span
              >`)}
          <span class="hint" part="hint">${p}</span>
        </div>
        <span>
          <span class="pill" part="pill">v${e.version}</span>
          <span class="pill ${e.status}" part="pill"
            >${this.t(`status.definition.${e.status}`)}</span
          >
          ${s===null?m:f`<span class="pill active" part="pill" data-active-version
                  >${this.t("overview.activeVersion",{version:s})}</span
                >`}
        </span>
      </div>
      ${this.#p(e)?f`<button
              type="button"
              class="link open"
              part="button button-delete"
              data-delete=${e.id}
              aria-label=${`${e.name}: ${this.t("workflow.delete")}`}
              aria-disabled=${this.#c?"true":m}
              @click=${()=>{this.#m(e)}}
            >
              ${this.t("workflow.delete")}
            </button>`:m}
      ${e.olderVersions===0?m:f`<button
              type="button"
              class="link open"
              part="button button-older"
              data-toggle=${e.id}
              aria-expanded=${t===void 0?"false":"true"}
              aria-controls=${t===void 0?m:n}
              aria-label=${`${e.name}: ${this.t("overview.older.long",{n:e.olderVersions})}`}
              @click=${()=>this.#h(e.id)}
            >
              ${this.t("overview.older.long",{n:e.olderVersions})}
            </button>`}
      ${t===void 0?m:f`<div id=${n} class="older" part="older">${this.#A(e,t)}</div>`}
    </li>`}#A(e,{list:t,error:n}){return n!==void 0?f`<p class="error" part="error" role="alert">${n}</p>`:t===void 0?f`<p class="hint" part="hint">${this.t("overview.older.loading")}</p>`:f`<ul part="list">
      ${t.map(i=>{let{version:s}=i;return f`<li part="item" data-version=${s}>
          <span>
            <span class="pill" part="pill">v${s}</span>
            ${s===Qt(e)?f`<span class="pill active" part="pill"
                    >${this.t("status.definition.active")}</span
                  >`:m}
            ${this.#T(i)} ·
            ${this.t("overview.version.changed",{date:this.day(i.updatedAt)})}
          </span>
          <span class="actions" part="actions">
            ${this.versionUrl?f`<a
                    class="open"
                    part="link"
                    href=${Gn(this.versionUrl,e.id,s)}
                    aria-label=${`${this.t("overview.version.view")}: ${e.name} v${s}`}
                    >${this.t("overview.version.view")}</a
                  >`:m}
            ${i.deletable?f`<button
                    type="button"
                    part="button button-remove"
                    data-remove
                    @click=${()=>{this.#g(e.id,s)}}
                  >
                    ${this.t("overview.version.remove",{version:s})}
                  </button>`:f`<span class="hint" part="hint"
                    >${this.t(i.deleteBlockedBy==="current"?`overview.version.current.${i.status==="active"?"active":"inactive"}`:i.runningInstances>0?"overview.version.referencedRunning":"overview.version.referenced")}</span
                  >`}
          </span>
        </li>`})}
    </ul>`}#T(e){return e.totalInstances===0?this.t("overview.runs.none"):e.runningInstances>0?this.t("overview.version.runs.running",{n:e.runningInstances}):this.t("overview.version.runs.done",{n:e.totalInstances})}#S(e){let{width:t,paths:n,squares:i,steps:s,branches:a}=Pr(e);return f`<svg
      part="thumbnail"
      viewBox="0 0 ${t} 40"
      preserveAspectRatio="xMinYMid meet"
      role="img"
      aria-label=${this.t(a===0?"overview.thumb.altNone":"overview.thumb.alt",{steps:s,branches:a})}
    >
      ${n.map(p=>Fn`<path d=${p} />`)}
      ${i.map(p=>Fn`<rect class=${p.kind} x=${p.x} y=${p.y} width="8" height="8" rx="2" />`)}
    </svg>`}};function Ls(r,e){this.v=r,this.k=e}function Mr(r,e){(e==null||e>r.length)&&(e=r.length);for(var t=0,n=Array(e);t<e;t++)n[t]=r[t];return n}function Us(r,e){var t=r==null?null:typeof Symbol<"u"&&r[Symbol.iterator]||r["@@iterator"];if(Array.isArray(r)&&(t==null||t===(typeof Symbol<"u"&&[][Symbol.iterator])||t===[]["@@iterator"]))return r;if(t!=null){var n,i,s,a,p=[],u=!0,b=!1;try{if(s=(t=t.call(r)).next,e===0){if(Object(t)!==t)return;u=!1}else for(;!(u=(n=s.call(t)).done)&&(p.push(n.value),p.length!==e);u=!0);}catch(h){b=!0,i=h}finally{try{if(!u&&t.return!=null&&(a=t.return(),Object(a)!==a))return}finally{if(b)throw i}}return p}}function Ns(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function Ws(r,e){return Us(r,e)||Fs(r,e)||Ns()}function Fs(r,e){if(r){if(typeof r=="string")return Mr(r,e);var t={}.toString.call(r).slice(8,-1);return t==="Object"&&r.constructor&&(t=r.constructor.name),t==="Map"||t==="Set"?Array.from(r):t==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)?Mr(r,e):void 0}}function nn(r){var e,t;function n(s,a){try{var p=r[s](a),u=p.value,b=u instanceof Ls;Promise.resolve(b?u.v:u).then(function(h){if(b){var v=s==="return"&&u.k?s:"next";if(!u.k||h.done)return n(v,h);h=r[v](h).value}i(!!p.done,h)},function(h){n("throw",h)})}catch(h){i(2,h)}}function i(s,a){s===2?e.reject(a):e.resolve({value:a,done:s}),(e=e.next)?n(e.key,e.arg):t=null}this._invoke=function(s,a){return new Promise(function(p,u){var b={key:s,arg:a,resolve:p,reject:u,next:null};t?t=t.next=b:(e=t=b,n(s,a))})},typeof r.return!="function"&&(this.return=void 0)}nn.prototype[typeof Symbol=="function"&&Symbol.asyncIterator||"@@asyncIterator"]=function(){return this},nn.prototype.next=function(r){return this._invoke("next",r)},nn.prototype.throw=function(r){return this._invoke("throw",r)},nn.prototype.return=function(r){return this._invoke("return",r)};var Zr=Object.entries,Hs=Object.keys,Lr=Object.setPrototypeOf,Bs=Object.isFrozen,Qr=Object.getPrototypeOf,eo=Object.getOwnPropertyDescriptor,N=Object.freeze,I=Object.seal,Se=Object.create,to=typeof Reflect<"u"&&Reflect,on=to.apply,ri=to.construct;N||(N=function(e){return e});I||(I=function(e){return e});on||(on=function(e,t){for(var n=arguments.length,i=new Array(n>2?n-2:0),s=2;s<n;s++)i[s-2]=arguments[s];return e.apply(t,i)});ri||(ri=function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return new e(...n)});var q=D(Array.prototype.forEach),Vs=D(Array.prototype.lastIndexOf),Ur=D(Array.prototype.pop),ht=D(Array.prototype.push),Nr=D(Array.prototype.slice),js=D(Array.prototype.splice),Je=Array.isArray,Kn=oi(Set),Yn=D(Set.prototype.add),mt=D(Set.prototype.has),zs=D(Set.prototype.delete),qs=oi(Map),Wr=D(Map.prototype.get),Fr=D(Map.prototype.set),pe=D(String.prototype.toLowerCase),Jn=D(String.prototype.toString),Gs=D(String.prototype.match),gt=D(String.prototype.replace),Xn=D(String.prototype.indexOf),Ks=D(String.prototype.trim),Ys=D(Number.prototype.toString),Js=D(Boolean.prototype.toString),Hr=typeof BigInt>"u"?null:D(BigInt.prototype.toString),Br=typeof Symbol>"u"?null:D(Symbol.prototype.toString),j=D(Object.prototype.hasOwnProperty),vt=D(Object.prototype.toString),Xs=RegExp.prototype.test,U=function(e,t){return e instanceof RegExp&&(e.lastIndex=0),on(Xs,e,[t])},oe=oi(TypeError);function D(r){return function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return on(r,e,n)}}function oi(r){return function(){for(var e=arguments.length,t=new Array(e),n=0;n<e;n++)t[n]=arguments[n];return ri(r,t)}}function $(r,e){let t=arguments.length>2&&arguments[2]!==void 0?arguments[2]:pe;if(Lr&&Lr(r,null),!Je(e))return r;let n=e.length;for(;n--;){let i=e[n];if(typeof i=="string"){let s=t(i);s!==i&&(Bs(e)||(e[n]=s),i=s)}r[i]=!0}return r}function Zs(r){for(let e=0;e<r.length;e++)j(r,e)||(r[e]=null);return r}function sn(r){let e=Se(null);for(let n of Zr(r)){var t=Ws(n,2);let i=t[0],s=t[1];j(r,i)&&(Je(s)?e[i]=Zs(s):s&&typeof s=="object"&&s.constructor===Object?e[i]=sn(s):e[i]=s)}return e}function bt(r){let e=Se(null),t=Hs(r),n=t.length;for(;n--;)e[t[n]]=r[t[n]];return e}function Qs(r){switch(typeof r){case"string":return r;case"number":return Ys(r);case"boolean":return Js(r);case"bigint":return Hr?Hr(r):"0";case"symbol":return Br?Br(r):"Symbol()";case"undefined":return vt(r);case"function":case"object":{if(r===null)return vt(r);let e=r,t=J(e,"toString");if(typeof t=="function"){let n=t(e);return typeof n=="string"?n:vt(n)}return vt(r)}default:return vt(r)}}function J(r,e){for(;r!==null;){let n=eo(r,e);if(n){if(n.get)return D(n.get);if(typeof n.value=="function")return D(n.value)}r=Qr(r)}function t(){return null}return t}function ea(r,e){for(;r!==null;){let t=eo(r,e);if(t)return t.get?D(t.get):null;r=Qr(r)}return null}function ta(r){if(!r)return!1;try{return U(r,""),!0}catch{return!1}}var Vr=N(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Zn=N(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","filter","font","g","glyph","glyphref","hkern","image","line","lineargradient","marker","mask","metadata","mpath","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Qn=N(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),na=N(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),ei=N(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),ia=N(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","mprescripts","none"]),jr=N(["#text"]),zr=N(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),ti=N(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dominant-baseline","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","pointer-events","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-orientation","text-rendering","textlength","type","u1","u2","unicode","values","vector-effect","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),qr=N(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),rn=N(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),ra=I(/{{[\w\W]*|^[\w\W]*}}/g),oa=I(/<%[\w\W]*|^[\w\W]*%>/g),sa=I(/\${[\w\W]*/g),Gr=I(/{{|}}|\${|<%|%>/),aa=I(/[^\t\n\f\r ]/),Kr=I(/\u0000/g),la=I(/^data-[\-\w.\u00B7-\uFFFF]+$/),ca=I(/^aria-[\-\w]+$/),Yr=I(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),ua=I(/^(?:\w+script|data):/i),da=I(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),pa=I(/^html$/i),fa=I(/^[a-z][.\w]*(-[.\w]+)+$/i),ni=I(/<[/\w!]/g),ha=I(/<[/\w]/g),ma=I(/<[/\w]|^-?>|--!?>|<!-$/g),ga=I(/<\/no(script|embed|frames)/i),Jr=I(/\/>/i),va=I(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i),ba=I(/^[\r\n\t ]+/),R={element:1,text:3,processingInstruction:7,comment:8,document:9,documentFragment:11},ya=N($({},["style","script","xmp","iframe","noembed","noframes","plaintext","noscript"])),wa=N($({},["textarea","title"])),Ea=N($({},["area","base","basefont","bgsound","br","col","embed","frame","hr","img","input","keygen","link","meta","param","source","track","wbr"])),Aa=function(){return typeof window>"u"?null:window},Sa=function(e,t){if(typeof e!="object"||typeof e.createPolicy!="function")return null;let n=null,i="data-tt-policy-suffix";t&&t.hasAttribute(i)&&(n=t.getAttribute(i));let s="dompurify"+(n?"#"+n:"");try{return e.createPolicy(s,{createHTML(a){return a},createScriptURL(a){return a}})}catch{return console.warn("TrustedTypes policy "+s+" could not be created."),null}},Xr=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},Ae=function(e,t,n,i){return j(e,t)&&Je(e[t])?$(i.base?bt(i.base):{},e[t],i.transform):n},ii=function(e,t,n){let i=j(e,t)?e[t]:void 0;return i&&typeof i=="object"?sn(i):n};function no(){let r=arguments.length>0&&arguments[0]!==void 0?arguments[0]:Aa(),e=g=>no(g);if(e.version="3.5.1",e.removed=[],!r||!r.document||r.document.nodeType!==R.document||!r.Element)return e.isSupported=!1,e;let t=r.document,n=t,i=n.currentScript,s=r.HTMLTemplateElement,a=r.Node,p=r.Element,u=r.NodeFilter,b=r.DOMParser,h=r.MutationObserver,v=r.trustedTypes,E=p.prototype,w=J(E,"remove"),T=J(E,"removeChild"),x=J(E,"removeAttributeNode"),K=J(E,"nextSibling"),P=J(E,"childNodes"),F=J(E,"parentNode"),fe=J(E,"shadowRoot"),Xe=J(E,"attributes"),Ze=a&&a.prototype?J(a.prototype,"nodeType"):null,Le=a&&a.prototype?J(a.prototype,"nodeName"):null,ci=a&&a.prototype?J(a.prototype,"ownerDocument"):null,z=function(o){return Ze?Ze(o):o.nodeType},se=function(o){return Le?Le(o):o.nodeName},ui=ea(E,"namespaceURI"),wt=function(o){return ui?ui(o):o.namespaceURI},ao=function(o){return z(o)===R.element?Xe(o):null};if(typeof s=="function"){let g=t.createElement("template");g.content&&g.content.ownerDocument&&(t=g.content.ownerDocument)}let Y,Te="",cn,di=!1,Qe=0,pi=function(){if(Qe>0)throw oe('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},et=function(o){pi(),Qe++;try{return Y.createHTML(o)}finally{Qe--}},fi=function(o){return Y&&gn?et(o):o},lo=function(o){pi(),Qe++;try{return Y.createScriptURL(o)}finally{Qe--}},co=function(){return di||(cn=Sa(v,i),di=!0),cn},Et=t,un=Et.implementation,uo=Et.createNodeIterator,po=Et.createDocumentFragment,fo=Et.getElementsByTagName,ho=n.importNode,L=Xr();e.isSupported=typeof Zr=="function"&&typeof F=="function"&&un&&un.createHTMLDocument!==void 0;let mo=ra,go=oa,vo=sa,bo=la,yo=ca,wo=ua,Eo=da,Ao=fa,hi=Yr,C=null,dn=$({},[...Vr,...Zn,...Qn,...ei,...jr]),O=null,pn=$({},[...zr,...ti,...qr,...rn]),Q=null,tt=null,mi=null,he=Object.seal(Se(null,{tagCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeCheck:{writable:!0,configurable:!1,enumerable:!0,value:null}})),gi=!0,fn=!0,vi=!1,hn=!0,ae=!1,_e=!0,$e=!1,At=!1,St=null,Tt=null,mn=!1,Ue=!1,_t=!1,gn=!1,bi=!0,yi=!1,wi="user-content-",vn=!0,bn=!1,le=null,xe=null,Ne=!1,ke=null,Ei=$({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]),Ai=null,Si=$({},["audio","video","img","source","image","track"]),Ti=null,_i=$({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),$t="http://www.w3.org/1998/Math/MathML",xt="http://www.w3.org/2000/svg",X="http://www.w3.org/1999/xhtml",We=X,yn=!1,$i=null,So=$({},[$t,xt,X],Jn),To=N($({},["mi","mo","mn","ms","mtext"])),wn=null,_o=N($({},["annotation-xml"])),En=null,$o=N(Se(null)),xo=$({},["title","style","font","a","script"]),Fe=null,ko=["application/xhtml+xml","text/html"],Ro="text/html",M=null,nt=null,kt=null,Do=t.createElement("form"),xi=function(o){return o instanceof RegExp||o instanceof Function},Rt=function(){let o=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};(!o||typeof o!="object")&&(o={}),o=sn(o),Fe=ko.indexOf(o.PARSER_MEDIA_TYPE)===-1?Ro:o.PARSER_MEDIA_TYPE,M=Fe==="application/xhtml+xml"?Jn:pe,C=Ae(o,"ALLOWED_TAGS",dn,{transform:M}),O=Ae(o,"ALLOWED_ATTR",pn,{transform:M}),$i=Ae(o,"ALLOWED_NAMESPACES",So,{transform:Jn}),Ti=Ae(o,"ADD_URI_SAFE_ATTR",_i,{transform:M,base:_i}),Ai=Ae(o,"ADD_DATA_URI_TAGS",Si,{transform:M,base:Si}),ke=Ae(o,"FORBID_CONTENTS",Ei,{transform:M}),tt=Ae(o,"FORBID_TAGS",Se(null),{transform:M}),mi=Ae(o,"FORBID_ATTR",Se(null),{transform:M}),Ne=j(o,"USE_PROFILES")?o.USE_PROFILES&&typeof o.USE_PROFILES=="object"?sn(o.USE_PROFILES):o.USE_PROFILES:!1,gi=o.ALLOW_ARIA_ATTR!==!1,fn=o.ALLOW_DATA_ATTR!==!1,vi=o.ALLOW_UNKNOWN_PROTOCOLS||!1,hn=o.ALLOW_SELF_CLOSE_IN_ATTR!==!1,ae=o.SAFE_FOR_TEMPLATES||!1,_e=o.SAFE_FOR_XML!==!1,$e=o.WHOLE_DOCUMENT||!1,Ue=o.RETURN_DOM||!1,_t=o.RETURN_DOM_FRAGMENT||!1,gn=o.RETURN_TRUSTED_TYPE||!1,mn=o.FORCE_BODY||!1,bi=o.SANITIZE_DOM!==!1,yi=o.SANITIZE_NAMED_PROPS||!1,vn=o.KEEP_CONTENT!==!1,bn=o.IN_PLACE||!1,hi=ta(o.ALLOWED_URI_REGEXP)?o.ALLOWED_URI_REGEXP:Yr,We=typeof o.NAMESPACE=="string"?o.NAMESPACE:X,wn=ii(o,"MATHML_TEXT_INTEGRATION_POINTS",To),En=ii(o,"HTML_INTEGRATION_POINTS",_o);let l=ii(o,"CUSTOM_ELEMENT_HANDLING",$o);if(Q=Se(null),j(l,"tagNameCheck")&&xi(l.tagNameCheck)&&(Q.tagNameCheck=l.tagNameCheck),j(l,"attributeNameCheck")&&xi(l.attributeNameCheck)&&(Q.attributeNameCheck=l.attributeNameCheck),j(l,"allowCustomizedBuiltInElements")&&typeof l.allowCustomizedBuiltInElements=="boolean"&&(Q.allowCustomizedBuiltInElements=l.allowCustomizedBuiltInElements),I(Q),ae&&(fn=!1),_t&&(Ue=!0),Ne&&((j(o,"ALLOWED_TAGS")||j(o,"ALLOWED_ATTR"))&&typeof console<"u"&&typeof console.warn=="function"&&console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."),C=$({},jr),O=Se(null),Ne.html===!0&&($(C,Vr),$(O,zr)),Ne.svg===!0&&($(C,Zn),$(O,ti),$(O,rn)),Ne.svgFilters===!0&&($(C,Qn),$(O,ti),$(O,rn)),Ne.mathMl===!0&&($(C,ei),$(O,qr),$(O,rn))),he.tagCheck=null,he.attributeCheck=null,j(o,"ADD_TAGS")&&(typeof o.ADD_TAGS=="function"?he.tagCheck=o.ADD_TAGS:Je(o.ADD_TAGS)&&(C===dn&&(C=bt(C)),$(C,o.ADD_TAGS,M))),j(o,"ADD_ATTR")&&(typeof o.ADD_ATTR=="function"?he.attributeCheck=o.ADD_ATTR:Je(o.ADD_ATTR)&&(O===pn&&(O=bt(O)),$(O,o.ADD_ATTR,M))),j(o,"ADD_FORBID_CONTENTS")&&Je(o.ADD_FORBID_CONTENTS)&&(ke===Ei&&(ke=bt(ke)),$(ke,o.ADD_FORBID_CONTENTS,M)),vn&&(C["#text"]=!0),$e&&$(C,["html","head","body"]),C.table&&(C.tbody=!0,delete tt.tbody),o.TRUSTED_TYPES_POLICY){if(typeof o.TRUSTED_TYPES_POLICY.createHTML!="function")throw oe('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof o.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw oe('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');let c=Y;Y=o.TRUSTED_TYPES_POLICY;try{Te=et("")}catch(d){throw Y=c,d}}else o.TRUSTED_TYPES_POLICY===null?(Y=void 0,Te=""):(Y===void 0&&(Y=co()),Y&&typeof Te=="string"&&(Te=et("")));nt=N(o)},ki=$({},[...Zn,...Qn,...na]),Ri=$({},[...ei,...ia]),Po=function(o,l,c){return l===X?o==="svg":l===$t?o==="svg"&&(c==="annotation-xml"||wn[c]):!!ki[o]},Co=function(o,l,c){return l===X?o==="math":l===xt?o==="math"&&En[c]:!!Ri[o]},Oo=function(o,l,c){return l===xt&&!En[c]||l===$t&&!wn[c]?!1:!Ri[o]&&(xo[o]||!ki[o])},Io=function(o){let l=wt(o),c=pe(se(o)),d=F(o),y=We,A="template";return d&&z(d)===R.element&&(y=wt(d),A=pe(se(d))),$i[l]?l===xt?Po(c,y,A):l===$t?Co(c,y,A):l===X?Oo(c,y,A):Fe==="application/xhtml+xml":!1},me=function(o){ht(e.removed,{element:o}),Oi(o);try{F(o).removeChild(o)}catch{if(w(o),!F(o))throw oe("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place")}},Di=function(o,l,c){try{x(o,l)}catch{try{o.removeAttribute(c)}catch{}}},Mo=function(o){it(o);let l=P(o);l&&q(Nr(l),c=>{try{T(o,c)}catch{}}),z(o)===R.element&&An(o,!1)},He=function(o,l,c){if(!c)try{c=l.getAttributeNode(o)}catch{c=null}if(ht(e.removed,{attribute:c||null,from:l}),c)Di(l,c,o);else try{l.removeAttribute(o)}catch{}if(o==="is")if(Ue||_t)try{me(l)}catch{}else try{l.setAttribute(o,"")}catch{}},An=function(o,l){let c=Xe(o);if(c)for(let d=c.length-1;d>=0;--d){let y=c[d],A=y&&y.name;typeof A=="string"&&!(l&&O[M(A)])&&Di(o,y,A)}},Sn=function(o,l){let c=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1,d=[o];for(;d.length>0;){let y=d.pop();if(l(y)===!1)continue;if(c&&z(y)===R.element){let S=fe(y);Be(S)&&d.push(S)}let A=P(y);if(A)for(let S=A.length-1;S>=0;--S)d.push(A[S])}},it=function(o){Sn(o,l=>{z(l)===R.element&&An(l,!0)})},Tn=function(o){let l=[];return Sn(o,c=>{l.push(c)},!0),l},Lo=function(o){let l=null;return h&&q(o,c=>{z(c)===R.element&&M(se(c))==="selectedcontent"&&(l=l||new h(()=>{}),l.observe(c,{childList:!0}))}),l},Uo=function(o){q(o.takeRecords(),l=>{q(l.addedNodes,it),q(l.removedNodes,it)}),o.disconnect()},No=function(o,l){let c=Kn();q(Tn(o),d=>{z(d)===R.element&&Yn(c,d)}),q(l,d=>{z(d)===R.element&&!mt(c,d)&&An(d,!0)})},Pi=function(o,l){let c=!1;return q(e.removed,d=>{d.element&&(c=c||d.element===o,it(d.element))}),No(o,l),c},_n=function(o,l){Mo(o),Pi(o,l)},Ci=8,Wo=function(o,l){let c=le,d=null,y=()=>(d||(d=Kn(),q(l,A=>{Yn(d,A)})),d);for(let A=0;;A++){let S=Tn(o),k=[o],ce=!1;if(q(S,te=>{z(te)===R.documentFragment?ht(k,te):!ce&&!mt(c,te)&&(ce=mt(y(),te))}),!ce)return;if(A>=Ci)throw oe("the tree kept changing during in-place sanitization; refusing to return it");q(k,(te,ne)=>{Fo(te,ne>0,o,y())})}},Fo=function(o,l,c,d){let y=Dt(o),A;for(;A=y.nextNode();)!mt(d,A)||mt(le,A)||(l&&ee(L.uponSanitizeShadowNode,A,null),kn(A,c))},Ho=function(o){if(!le)return;Yn(le,o);let l=Wr(xe,o);if(l!==void 0){if(l>=Ci)throw oe("the tree kept changing during in-place sanitization; refusing to return it");Fr(xe,o,l+1)}},Oi=function(o){le&&(zs(le,o),Wr(xe,o)===void 0&&Fr(xe,o,0))},Ii=function(o,l){return _e?o==="patchsrc"?!0:o==="for"&&l!=="label"&&l!=="output":!1},Bo=function(o){_e&&Sn(o,l=>{let c=z(l);if(c===R.processingInstruction||c===R.comment&&U(ha,l.data)){try{w(l)}catch{}return!1}if(c===R.element){let d=l,y=M(se(l));try{d.hasAttribute&&d.hasAttribute("patchsrc")&&d.removeAttribute("patchsrc"),d.hasAttribute&&d.hasAttribute("for")&&Ii("for",y)&&d.removeAttribute("for")}catch{}}return!0})},Mi=function(o){let l=null,c=null;if(mn)o="<remove></remove>"+o;else{let A=Gs(o,ba);c=A&&A[0]}Fe==="application/xhtml+xml"&&We===X&&(o='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+o+"</body></html>");let d=Y?et(o):o;if(We===X)try{l=new b().parseFromString(d,Fe)}catch{}if(!l||!l.documentElement){l=un.createDocument(We,"template",null);try{l.documentElement.innerHTML=yn?Te:d}catch{}}let y=l.body||l.documentElement;return o&&c&&y.insertBefore(t.createTextNode(c),y.childNodes[0]||null),We===X?fo.call(l,$e?"html":"body")[0]:$e?l.documentElement:y},Dt=function(o){let l=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1,c=ci?ci(o):o.ownerDocument;return uo.call(c||o,o,(l?0:u.SHOW_ELEMENT)|u.SHOW_COMMENT|u.SHOW_TEXT|u.SHOW_PROCESSING_INSTRUCTION|u.SHOW_CDATA_SECTION,null)},Pt=function(o){return o=gt(o,mo," "),o=gt(o,go," "),o=gt(o,vo," "),o},$n=function(o){var l;xn(o);let c=(l=o.querySelectorAll)===null||l===void 0?void 0:l.call(o,"template");c&&q(c,d=>{Be(d.content)&&$n(d.content)})},Vo="table,tbody,thead,tfoot,tr,colgroup",jo=$({},["caption","colgroup","col","thead","tbody","tfoot","tr","td","th","style","script","template"]),zo=function(o){var l;if(Fe==="application/xhtml+xml")return;let c=(l=o.querySelectorAll)===null||l===void 0?void 0:l.call(o,Vo);!c||c.length===0||q(c,d=>{q(Nr(P(d)),y=>{let A=z(y);if(!(A===R.text?U(aa,y.data):A===R.element&&!jo[pe(se(y))]))return;let S=d;for(;S&&pe(se(S))!=="table";)S=S===o?null:F(S);let k=S&&S!==o?F(S):null;if(k)try{k.insertBefore(y,S)}catch{}})})},xn=function(o){zo(o),o.normalize();let l=Dt(o,!0),c=null,d=l.nextNode();for(;d;){let y=d.data;if(U(Kr,y)&&(y=gt(y,Kr,""),d.data=y),U(Gr,y)&&(y=Pt(y),d.data=y),y&&z(d)===R.text){if(c){let A=c.data,S=A[A.length-1]+y[0];U(Gr,S)&&(c.data=Pt(A+y[0]))}c=d}d=l.nextNode()}},Ct=function(o){let l=Le?Le(o):null;return typeof l!="string"||M(l)!=="form"?!1:typeof o.nodeName!="string"||typeof o.textContent!="string"||typeof o.removeChild!="function"||o.attributes!==Xe(o)||typeof o.removeAttribute!="function"||typeof o.removeAttributeNode!="function"||typeof o.getAttributeNode!="function"||typeof o.setAttribute!="function"||typeof o.namespaceURI!="string"||typeof o.insertBefore!="function"||typeof o.hasChildNodes!="function"||o.nodeType!==Ze(o)||o.childNodes!==P(o)},Li=function(o){if(!Ze||typeof o!="object"||o===null)return null;try{let l=Ze(o);return typeof l=="number"?l:null}catch{return null}},Be=function(o){return Li(o)===R.documentFragment},rt=function(o){return Li(o)!==null};function ee(g,o,l){g.length!==0&&q(g,c=>{c.call(e,o,l,nt)})}let qo=function(o,l){let c=!!Ea[l],d=!!ya[l];return!c&&!d&&!wa[l]||wt(o)!==X?!1:c?o.hasChildNodes():rt(o.firstElementChild)?!0:d&&typeof o.textContent=="string"&&U(ni,o.textContent)},Go=function(o,l,c,d){return!!(_e&&c===R.element&&!(l==="body"&&F(o)===d)&&o.hasChildNodes()&&!rt(o.firstElementChild)&&U(ni,o.textContent)&&U(ni,o.innerHTML)||_e&&c===R.element&&qo(o,l)||c===R.processingInstruction||_e&&c===R.comment&&U(ma,o.data))},Ot=function(o,l){if(o instanceof RegExp)return U(o,l);if(o instanceof Function){for(var c=arguments.length,d=new Array(c>2?c-2:0),y=2;y<c;y++)d[y-2]=arguments[y];return!!o(l,...d)}return!1},Ko=function(o,l,c){if(!tt[l]&&Wi(l)&&Ot(Q.tagNameCheck,l))return!1;if(vn&&!ke[l]&&!ke[pe(l)]){let d=F(o),y=P(o);if(y&&d&&o!==c){let A=y.length;for(let S=A-1;S>=0;--S)d.insertBefore(y[S],K(o))}}return me(o),!0},Ui=function(o,l,c,d){return o.length===0?l:l===c||l===d?bt(l):l},ot=function(o,l){return o===l||F(o)!==null?!1:(bn&&it(o),Oi(o),!0)},Yo=function(o,l){if(Ho(o),ee(L.beforeSanitizeElements,o,null),ot(o,l))return!0;if(Ct(o))return me(o),!0;let c=M(se(o)),d=z(o);if(C=Ui(L.uponSanitizeElement,C,dn,St),ee(L.uponSanitizeElement,o,{tagName:c,allowedTags:C}),ot(o,l))return!0;if(Go(o,c,d,l))return me(o),!0;if((tt[c]||!(he.tagCheck instanceof Function&&he.tagCheck(c))&&!C[c])&&Ko(o,c,l))return!0;if(d===R.element&&!Io(o)||(c==="noscript"||c==="noembed"||c==="noframes")&&U(ga,o.innerHTML))return me(o),!0;if(ae&&d===R.text){let y=o.textContent,A=Pt(y);y!==A&&(ht(e.removed,{element:o.cloneNode()}),o.textContent=A)}return ee(L.afterSanitizeElements,o,null),ot(o,l)},Ni=function(o,l,c){if(mi[l]||Ii(l,o)||bi&&(l==="id"||l==="name")&&(c in t||c in Do))return!1;let d=O[l]||he.attributeCheck instanceof Function&&he.attributeCheck(l,o);if(fn&&U(bo,l)||gi&&U(yo,l))return!0;if(!d)return Wi(o)&&Ot(Q.tagNameCheck,o)&&Ot(Q.attributeNameCheck,l,o)||l==="is"&&Q.allowCustomizedBuiltInElements&&Ot(Q.tagNameCheck,c);if(Ti[l])return!0;let y=gt(c,Eo,"");return U(hi,y)||(l==="src"||l==="xlink:href"||l==="href")&&o!=="script"&&Xn(c,"data:")===0&&Ai[o]||vi&&!U(wo,y)?!0:!c},Jo=$({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),Wi=function(o){return!Jo[pe(o)]&&U(Ao,o)},Xo=function(o,l,c,d){if(Y&&typeof v=="object"&&typeof v.getAttributeType=="function"&&!c)switch(v.getAttributeType(o,l)){case"TrustedHTML":return et(d);case"TrustedScriptURL":return lo(d)}return d},Zo=function(o,l,c,d){try{return c?o.setAttributeNS(c,l,d):o.setAttribute(l,d),Ct(o)?(me(o),!1):!0}catch{return He(l,o),!1}},Fi=function(o,l){return _e&&U(va,l)?!0:pe(o)==="attributename"&&Xn(l,"href")!==-1},Qo=function(o,l){if(ee(L.beforeSanitizeAttributes,o,null),ot(o,l))return;let c=ao(o);if(!c||Ct(o))return;O=Ui(L.uponSanitizeAttribute,O,pn,Tt);let d={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:O,forceKeepAttr:void 0},y=c.length,A=M(se(o));for(;y--;){let S=c[y];if(!S)continue;let k=S.name,ce=S.namespaceURI,te=S.value,ne=M(k),Re=te,H=k==="value"?Re:Ks(Re),B=!1;if(d.attrName=ne,d.attrValue=H,d.keepAttr=!0,d.forceKeepAttr=void 0,ee(L.uponSanitizeAttribute,o,d),H=d.attrValue,yi&&(ne==="id"||ne==="name")&&Xn(H,wi)!==0&&(He(k,o,S),H=wi+H,B=!0),Fi(k,H)){He(k,o,S);continue}if(!d.forceKeepAttr){if(!d.keepAttr){He(k,o,S);continue}if(!hn&&U(Jr,H)){He(k,o,S);continue}if(ae&&(H=Pt(H)),!Ni(A,ne,H)){He(k,o,S);continue}H=Xo(A,ne,ce,H),H!==Re&&Zo(o,k,ce,H)&&B&&Ur(e.removed)}}ee(L.afterSanitizeAttributes,o,null),ot(o,l)},kn=function(o,l){Yo(o,l),Qo(o,l),Be(o.content)&&Rn(o.content)},Rn=function(o){let l=null,c=Dt(o);for(ee(L.beforeSanitizeShadowDOM,o,null);l=c.nextNode();)if(ee(L.uponSanitizeShadowNode,l,null),kn(l,o),z(l)===R.element){let d=fe(l);Be(d)&&(Dn(d),Rn(d))}ae&&xn(o),ee(L.afterSanitizeShadowDOM,o,null)},Dn=function(o){let l=[{node:o,shadow:null}];for(;l.length>0;){let c=l.pop();if(c.shadow){Rn(c.shadow);continue}let d=c.node,y=z(d)===R.element,A=P(d);if(A)for(let S=A.length-1;S>=0;--S)l.push({node:A[S],shadow:null});if(y){let S=Le?Le(d):null;if(typeof S=="string"&&M(S)==="template"){let k=d.content;Be(k)&&l.push({node:k,shadow:null})}}if(y){let S=fe(d);Be(S)&&l.push({node:null,shadow:S},{node:S,shadow:null})}}},es=function(o){let l=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},c=null,d=null,y=null,A=null;if(yn=!o,yn&&(o="<!-->"),typeof o!="string"&&!rt(o)&&(o=Qs(o),typeof o!="string"))throw oe("dirty is not a string, aborting");if(!e.isSupported)return o;At?(C=St,O=Tt):Rt(l),kt=nt,e.removed=[];let S=bn&&typeof o!="string"&&rt(o),k=[],ce=le,te=xe;if(S){Bo(o),k=Tn(o);let B=se(o);if(typeof B=="string"){let st=M(B);if(!C[st]||tt[st])throw _n(o,k),oe("root node is forbidden and cannot be sanitized in-place")}if(Ct(o))throw _n(o,k),oe("root node is clobbered and cannot be sanitized in-place");le=Kn(),xe=qs()}else if(rt(o)){c=Mi("<!---->");let B=c.ownerDocument;d=B.importNode(o,!0);let st=d.nodeType===R.element&&wt(d)===X;st&&B.body&&d.nodeName==="BODY"?(B.documentElement.replaceChild(d,B.body),c=d):st&&d.nodeName==="HTML"?(B.replaceChild(d,B.documentElement),c=d):c.appendChild(d),Dn(c)}else{if(!Ue&&!ae&&!$e&&o.indexOf("<")===-1)return fi(o);if(c=Mi(o),!c)return Ue?null:gn?Te:""}c&&mn&&me(c.firstChild);let ne=S?o:c,Re=null;try{S&&(Re=Lo(k),Dn(o));let B=Dt(ne);for(;y=B.nextNode();)kn(y,ne);S&&Wo(o,k)}catch(B){throw S&&_n(o,k),B}finally{Re&&Uo(Re),le=ce,xe=te}if(S){if(Pi(o,k))throw oe("a node selected for removal could not be safely returned; refusing to sanitize in place");return ae&&$n(o),o}if(Ue){if(ae&&$n(c),_t)for(A=po.call(c.ownerDocument);c.firstChild;)A.appendChild(c.firstChild);else A=c;return(O.shadowroot||O.shadowrootmode)&&(A=ho.call(n,A,!0)),A}ae&&xn(c);let H=$e?c.outerHTML:c.innerHTML;return $e&&C["!doctype"]&&c.ownerDocument&&c.ownerDocument.doctype&&c.ownerDocument.doctype.name&&U(pa,c.ownerDocument.doctype.name)&&(H="<!DOCTYPE "+c.ownerDocument.doctype.name+`>
`+H),fi(H)};return e.sanitize=function(g){let o=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},l=kt,c=C,d=O,y=e.removed;kt=null;try{return es(g,o)}finally{kt=l,l&&(At||Rt(l),C=c,O=d,e.removed=y)}},e.setConfig=function(){let g=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};Rt(g),At=!0,St=C,Tt=O},e.clearConfig=function(){nt=null,At=!1,St=null,Tt=null,Y=cn,Te=""},e.isValidAttribute=function(g,o,l){nt||Rt({});let c=M(g),d=M(o);return typeof l=="string"&&(Fi(o,l)||!hn&&U(Jr,l))?!1:Ni(c,d,l)},e.addHook=function(g,o){typeof o=="function"&&j(L,g)&&ht(L[g],o)},e.removeHook=function(g,o){if(j(L,g)){if(o!==void 0){let l=Vs(L[g],o);return l===-1?void 0:js(L[g],l,1)[0]}return Ur(L[g])}},e.removeHooks=function(g){j(L,g)&&(L[g]=[])},e.removeAllHooks=function(){L=Xr()},e}var si=no();var yt=class extends ve{constructor(e){if(super(e),this.it=m,e.type!==Z.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===m||e==null)return this._t=void 0,this.it=e;if(e===V)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};yt.directiveName="unsafeHTML",yt.resultType=1;var io=je(yt);var Ta="a abbr address article aside b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var".split(" "),_a="href src alt title width height colspan rowspan scope lang dir start target align valign bgcolor border cellpadding cellspacing datetime open".split(" ");si.addHook("afterSanitizeAttributes",r=>{r.nodeName==="A"&&r.setAttribute("rel","noopener")});function $a(r){return si.sanitize(r,{ALLOWED_TAGS:Ta,ALLOWED_ATTR:_a,ALLOW_DATA_ATTR:!1,ALLOW_ARIA_ATTR:!1})}function ro(r,e){return f`${io($a(fr(r,e)))}`}var oo=ie`
  .page {
    overflow-x: auto;
  }
  .page img {
    max-width: 100%;
    height: auto;
  }
  .check {
    display: flex;
    align-items: center;
    gap: var(--wfb-space-2, 0.5rem);
    min-height: 2.75rem;
  }
  .check input {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    margin: 0;
    accent-color: var(--wfb-primary, auto);
  }
  button.back {
    margin-inline-start: auto;
    border-color: transparent;
    background: transparent;
    color: var(--wfb-primary-fg, inherit);
    text-decoration: underline;
  }
  @container (max-width: 28rem) {
    button.back {
      margin-inline-start: 0;
    }
  }
`;var an="otpCode",ai="unvollst\xE4ndig",li="back:",ln=class extends re{static styles=[Ee,oo];static properties={instanceId:{attribute:"instance-id"}};#n=null;#s=null;#r=null;#e=0;#t=null;#i=Kt(null);#o={};#c={};#f={};#u=null;#a=null;#d=null;#h=!1;#g=!1;#m=!1;#l=null;#p=!1;#b=!1;constructor(){super(),this.instanceId=null}get currentStep(){return this.#t}get loaded(){return this.#t!==null}restartsOn(e){return e.has("instanceId")||super.restartsOn(e)}async refresh(){let e=this.#n;if(e===null)return;this.#y();let t=this.#s=new AbortController;try{let n=await e.api.currentStep(e.instanceId,t.signal);t.signal.aborted||(this.#a=null,this.#m=!1,this.#g&&=n.status==="running",this.#E(e,n))}catch(n){if(t.signal.aborted)return;let i=W.from(n);this.#m=this.#g&&(i.status===403||i.status===404),this.#m?(this.#g=!1,this.#v(),this.requestUpdate(),this.#p&&(this.#p=!1,this.moveFocus("h2"))):this.#a=this.errorText(i),this.requestUpdate()}}focus(e){this.renderRoot.querySelector("h2")?.focus(e)}forget(){this.#v(),this.#m=!1}start(){this.stop();let e=this.instanceId??"";this.#t!==null&&this.#t.instanceId!==e&&this.#v(),this.#a=null,this.#d=null,this.#g=!1,this.#m=!1;let t=this.connect();e===""||t===null||(this.#n={instanceId:e,api:t},this.#p=this.#b,this.#b=!1,this.refresh())}stop(){this.#n=null,this.#y(),this.#e=0,this.#p=!1;for(let[e,t]of Object.entries(this.#c))t.status==="checking"&&delete this.#c[e]}#y(){this.#s?.abort(),this.#s=null,this.#r!==null&&(clearTimeout(this.#r),this.#r=null)}#v(){this.#t=null,this.#i=Kt(null),this.#o={},this.#c={},this.#f={},this.#u=null,this.#h=!1}#E(e,t){let n=this.#t,i=n?.step!==t.step||n.status!==t.status;if(i&&(this.#v(),this.#i=Kt(t.ui),this.#o=dr(this.#i.fields,t.context)),this.#t=t,this.#A(t),this.requestUpdate(),t.interactive&&this.#u===null&&this.#T(e,t),!i){this.#p&&=t.status==="running";return}this.#p&&t.status!=="running"&&(this.#p=!1,this.moveFocus("h2")),this.#S("wf-step-change",t),t.finished&&this.#S("wf-finished",t)}#A(e){if(e.status!=="running"){this.#e=0;return}this.#e||=Date.now(),this.#h=Date.now()-this.#e>=12e4,this.#h?this.#e=0:this.#r=setTimeout(()=>{this.refresh()},800)}async#T(e,t){let n=this.#i.template;if(!(n===null||this.#s===null))try{let{body:i}=await e.api.template(n,this.#s.signal);this.#n===e&&this.#t===t&&(this.#u=ro(i,t.context),this.requestUpdate())}catch{}}#S(e,t){this.emit(e,{instanceId:t.instanceId,step:t.step,status:t.status,finished:t.finished})}get#w(){return this.#d!==null||Object.values(this.#c).some(e=>e.status==="checking")}async send(e){let t=this.#n,n=this.#t;if(t===null||n===null||this.#w)return;for(let s of this.renderRoot.querySelectorAll("input[type=date]"))s.validity.badInput&&(this.#o[s.dataset.field??""]=ai);let i=this.#$(t,n,e);this.#f={},await this.#x(t,e,async()=>{let s=pr(this.#i.fields,this.#o);await t.api.sendEvent(t.instanceId,e,s,i),this.#l=null})}#$(e,t,n){let{instanceId:i}=e,s=this.#l,p=s?.instanceId===i&&s.step===t.step&&s.event===n?s.key:gr();return this.#l={instanceId:i,step:t.step,event:n,key:p},p}async back(){let e=this.#n,t=this.#t;if(e!==null&&t?.canGoBack&&!this.#w){let n=this.#$(e,t,li);await this.#x(e,li,async()=>{let{id:i}=await e.api.back(e.instanceId,n);this.#l=null,i!==e.instanceId&&this.instanceId===e.instanceId&&(this.#b=!0,this.setAttribute("instance-id",i),await this.updateComplete)})}}async#x(e,t,n){this.#d=t,this.#a=null,this.requestUpdate();try{await n()}catch(s){let a=W.from(s);a.code!=="network"&&(this.#l=null),this.#n===e&&(this.#d=null,this.#k(a));return}if(this.#n!==e){this.#n?.instanceId===e.instanceId&&this.refresh();return}this.#p=!0,this.#g=!0;let i=this.#t;await this.refresh(),this.#n===e&&(this.#d=null,this.#a!==null&&this.#t===i&&this.#v(),this.requestUpdate())}#k(e){let t={};for(let{name:n}of this.#i.fields){let i=e.fields[n]?.[0];typeof i=="string"&&i!==""&&(t[n]=i)}e.code==="input_rejected"&&Object.keys(t).length>0?(this.#f=t,t[an]!==void 0&&(this.#o[an]=""),this.requestUpdate(),this.moveFocus('[aria-invalid="true"]')):(this.#a=this.errorText(e),this.requestUpdate())}#R(){this.#a=null,this.requestUpdate(),this.#l!==null&&this.#l.step===this.#t?.step?this.#l.event===li?this.back():this.send(this.#l.event):(this.#p=!0,this.refresh())}async#D(e,t){let n=t.files?.[0],i=this.#t,s=this.#_;if(!n||!i||!s)return;let a={status:"checking",text:this.t("runner.file.checking")};this.#c[e.name]=a,this.requestUpdate();let p="",u;try{let b=await s(n,{handler:e.handler,instanceId:i.instanceId,step:i.step,field:e.name});"value"in b?(p=b.value,u={status:"done",text:this.t("runner.file.done",{name:n.name})}):u={status:"rejected",text:b.rejected}}catch{u={status:"rejected",text:this.t("runner.file.failed")}}this.#c[e.name]===a&&(this.#c[e.name]=u,this.#o[e.name]=p,u.status==="rejected"&&(t.value=""),this.requestUpdate())}get#_(){return this.settings.uploadFile}render(){let e=this.#t,t=e?`${this.#i.title||e.step}: ${this.t(`status.instance.${e.status}`)}`:this.#m?this.t("runner.sent.title"):"";return f`
      <div class="sr-only" aria-live="polite">${t}</div>
      ${this.#a===null?m:this.#P(this.#a)}
      ${e===null?this.#m?this.#C():this.#O():Vn(e)==="interactive"?this.#I(e):this.#H(e)}
    `}#P(e){return f`<div class="banner" part="banner" role="alert">
      <span>${this.t("runner.error",{message:e})}</span>
      <button type="button" part="button" @click=${()=>this.#R()}>
        ${this.t("runner.retry")}
      </button>
    </div>`}#C(){return f`<section class="card" part="card" data-state="sent">
      <header part="head">
        <h2 id="title" part="title" tabindex="-1">${this.t("runner.sent.title")}</h2>
      </header>
      <p part="text">${this.t("runner.sent.text")}</p>
    </section>`}#O(){return this.#a!==null?m:f`<section class="card" part="card" aria-busy="true">
          <p class="hint">${this.t("runner.loading")}</p>
        </section>`}#I(e){let t=this.#i,n=e.events[0]?.event;return f`<form
      class="card"
      part="card"
      novalidate
      aria-labelledby="title"
      aria-busy=${this.#w?"true":m}
      @submit=${i=>{i.preventDefault(),n!==void 0&&this.send(n)}}
    >
      <header part="head">
        <span class="label" part="label">${this.t("runner.interactive")}</span>
        <h2 id="title" part="title" tabindex="-1">${t.title||e.step}</h2>
        ${t.description?f`<p class="description" part="description">${t.description}</p>`:m}
      </header>
      ${this.#u===null?m:f`<div class="page" part="page">${this.#u}</div>`}
      ${Ke(t.fields,i=>`${e.step}/${i.name}`,(i,s)=>this.#L(i,`f${s}`,e))}
      <div class="actions" part="actions">
        ${e.events.map((i,s)=>this.#M(i.event,i.label,s===0))}
        ${e.canGoBack?f`<button
                type="button"
                class="back"
                part="button button-back"
                aria-disabled=${this.#w?"true":m}
                @click=${()=>{this.back()}}
              >
                ${this.t("runner.back")}
              </button>`:m}
      </div>
    </form>`}#M(e,t,n){return f`<button
      type=${n?"submit":"button"}
      class=${n?"primary":""}
      part=${n?"button button-primary":"button"}
      data-event=${e}
      aria-disabled=${this.#w?"true":m}
      @click=${n?m:()=>{this.send(e)}}
    >
      ${this.#d===e?this.t("runner.sending"):t}
    </button>`}#L(e,t,n){if(e.type==="display")return f`<div class="field" part="field">
        <span class="field-label" part="field-label">${e.label}</span>
        <span part="value" data-field=${e.name}>${this.#W(e,n)}</span>
      </div>`;let i=this.#c[e.name],s=i?.status==="rejected"?i.text:this.#f[e.name],a=e.type==="file"?this.#F(e,i):"",p=[a&&`${t}-hint`,s&&`${t}-error`].filter(Boolean).join(" "),u=e.label+(e.required?" *":""),b=f`
      ${a?f`<span class="hint" part="hint" id="${t}-hint">${a}</span>`:m}
      ${s?f`<span class="error" part="error" id="${t}-error" role="alert">${s}</span>`:m}
    `,h=s?"true":m,v=e.required?"true":m;if(e.type==="boolean")return f`<div class="field" part="field">
        <label class="check" part="field-label">
          <input
            type="checkbox"
            part="checkbox"
            data-field=${e.name}
            .checked=${ye(this.#o[e.name]===!0)}
            aria-required=${v}
            aria-invalid=${h}
            aria-describedby=${p||m}
            @change=${w=>this.#o[e.name]=w.target.checked}
          />
          <span>${u}</span>
        </label>
        ${b}
      </div>`;let E=e.type==="file"?f`<input
            id=${t}
            type="file"
            part="input"
            data-field=${e.name}
            ?disabled=${this.#_===void 0||this.#w}
            aria-required=${v}
            aria-invalid=${h}
            aria-describedby=${p||m}
            @change=${w=>{this.#D(e,w.target)}}
          />`:e.type==="select"?f`<select
              id=${t}
              part="input"
              data-field=${e.name}
              aria-required=${v}
              aria-invalid=${h}
              aria-describedby=${p||m}
              @change=${w=>this.#o[e.name]=w.target.value}
            >
              ${this.#N(e).map(w=>f`<option
                    value=${w.value}
                    .selected=${ye(w.value===String(this.#o[e.name]??""))}
                  >
                    ${w.label}
                  </option>`)}
            </select>`:this.#U(e,t,{required:v,invalid:h,describedBy:p||m});return f`<div class="field" part="field">
      <label class="field-label" part="field-label" for=${t}>${u}</label>
      ${E}${b}
    </div>`}#U(e,t,n){let i=String(this.#o[e.name]??""),s=i===ai,a=e.type==="date"&&(i===""||s||qt(i));return f`<input
      id=${t}
      type=${a?"date":"text"}
      part="input"
      data-field=${e.name}
      .value=${ye(a&&s?"":i)}
      placeholder=${e.type==="date"?this.t("runner.date.format"):m}
      autocomplete=${e.name===an?"one-time-code":m}
      inputmode=${e.name===an?"numeric":e.type==="number"?"decimal":m}
      aria-required=${n.required}
      aria-invalid=${n.invalid}
      aria-describedby=${n.describedBy}
      @input=${p=>{let u=p.target;this.#o[e.name]=u.validity.badInput?ai:u.value}}
    />`}#N(e){let t=String(this.#o[e.name]??""),n=[{value:"",label:this.t("runner.select.none")},...e.options??[]];return n.some(i=>i.value===t)?n:[...n,{value:t,label:t}]}#W(e,t){let n=t.context[e.name],i=Gt(e.options,n)??hr(n);return typeof i=="boolean"?this.t(i?"runner.yes":"runner.no"):i??this.t("runner.empty")}#F(e,t){return this.#_===void 0?this.t("runner.file.unavailable"):t!==void 0&&t.status!=="rejected"?t.text:this.#o[e.name]?this.t("runner.file.stored"):""}#H(e){return f`<section class="card" part="card" data-state=${Vn(e)}>
      <header part="head">
        <span class="label" part="status">${this.t(`status.instance.${e.status}`)}</span>
        <h2 id="title" part="title" tabindex="-1">${this.#i.title||e.step}</h2>
      </header>
      <p part="text">${this.t(mr(e,this.#h))}</p>
      ${e.finished?m:f`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                @click=${()=>{this.#p=!0,this.refresh()}}
              >
                ${this.t("runner.refresh")}
              </button>
            </div>`}
    </section>`}};var so="4.0.1";var Da=so;var Pa={"wf-runner":ln,"wf-approval":Xt,"wf-approvals":Zt,"wf-overview":tn};for(let[r,e]of Object.entries(Pa))customElements.get(r)||customElements.define(r,e);export{Da as ELEMENTS_VERSION,zn as MESSAGES_ELEMENTS_DE,W as WfApiError,Xt as WfApproval,Zt as WfApprovals,tn as WfOverview,ln as WfRunner,Ss as configureWorkflowElements};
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
lit-html/directives/unsafe-html.js:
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

dompurify/dist/purify.es.mjs:
  (*! @license DOMPurify 3.5.1 | (c) Cure53 and other contributors | Released under the Apache license 2.0 and Mozilla Public License 2.0 | github.com/cure53/DOMPurify/blob/3.5.1/LICENSE *)
  (*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE *)
*/
