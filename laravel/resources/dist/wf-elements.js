var It=globalThis,Mt=It.ShadowRoot&&(It.ShadyCSS===void 0||It.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,Rn=Symbol(),Ni=new WeakMap,at=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==Rn)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(Mt&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=Ni.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&Ni.set(t,e))}return e}toString(){return this.cssText}},Wi=r=>new at(typeof r=="string"?r:r+"",void 0,Rn),ie=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((n,i,s)=>n+(l=>{if(l._$cssResult$===!0)return l.cssText;if(typeof l=="number")return l;throw Error("Value passed to 'css' function must be a 'css' function result: "+l+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[s+1],r[0]);return new at(t,r,Rn)},Fi=(r,e)=>{if(Mt)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),i=It.litNonce;i!==void 0&&n.setAttribute("nonce",i),n.textContent=t.cssText,r.appendChild(n)}},Dn=Mt?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return Wi(t)})(r):r;var{is:Zo,defineProperty:Qo,getOwnPropertyDescriptor:es,getOwnPropertyNames:ts,getOwnPropertySymbols:ns,getPrototypeOf:is}=Object,Lt=globalThis,Hi=Lt.trustedTypes,rs=Hi?Hi.emptyScript:"",os=Lt.reactiveElementPolyfillSupport,lt=(r,e)=>r,Pn={toAttribute(r,e){switch(e){case Boolean:r=r?rs:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},Vi=(r,e)=>!Zo(r,e),Bi={attribute:!0,type:String,converter:Pn,reflect:!1,useDefault:!1,hasChanged:Vi};Symbol.metadata??=Symbol("metadata"),Lt.litPropertyMetadata??=new WeakMap;var ue=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Bi){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),i=this.getPropertyDescriptor(e,n,t);i!==void 0&&Qo(this.prototype,e,i)}}static getPropertyDescriptor(e,t,n){let{get:i,set:s}=es(this.prototype,e)??{get(){return this[t]},set(l){this[t]=l}};return{get:i,set(l){let p=i?.call(this);s?.call(this,l),this.requestUpdate(e,p,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Bi}static _$Ei(){if(this.hasOwnProperty(lt("elementProperties")))return;let e=is(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(lt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(lt("properties"))){let t=this.properties,n=[...ts(t),...ns(t)];for(let i of n)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,i]of t)this.elementProperties.set(n,i)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let i=this._$Eu(t,n);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let i of n)t.unshift(Dn(i))}else e!==void 0&&t.push(Dn(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Fi(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,n);if(i!==void 0&&n.reflect===!0){let s=(n.converter?.toAttribute!==void 0?n.converter:Pn).toAttribute(t,n.type);this._$Em=e,s==null?this.removeAttribute(i):this.setAttribute(i,s),this._$Em=null}}_$AK(e,t){let n=this.constructor,i=n._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let s=n.getPropertyOptions(i),l=typeof s.converter=="function"?{fromAttribute:s.converter}:s.converter?.fromAttribute!==void 0?s.converter:Pn;this._$Em=i;let p=l.fromAttribute(t,s.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(e,t,n,i=!1,s){if(e!==void 0){let l=this.constructor;if(i===!1&&(s=this[e]),n??=l.getPropertyOptions(e),!((n.hasChanged??Vi)(s,t)||n.useDefault&&n.reflect&&s===this._$Ej?.get(e)&&!this.hasAttribute(l._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:i,wrapped:s},l){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,l??t??this[e]),s!==!0||l!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,s]of this._$Ep)this[i]=s;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[i,s]of n){let{wrapped:l}=s,p=this[i];l!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,s,p)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};ue.elementStyles=[],ue.shadowRootOptions={mode:"open"},ue[lt("elementProperties")]=new Map,ue[lt("finalized")]=new Map,os?.({ReactiveElement:ue}),(Lt.reactiveElementVersions??=[]).push("2.1.2");var On=globalThis,ji=r=>r,Ut=On.trustedTypes,zi=Ut?Ut.createPolicy("lit-html",{createHTML:r=>r}):void 0,In="$lit$",de=`lit$${Math.random().toFixed(9).slice(2)}$`,Mn="?"+de,ss=`<${Mn}>`,Pe=document,ut=()=>Pe.createComment(""),dt=r=>r===null||typeof r!="object"&&typeof r!="function",Ln=Array.isArray,Xi=r=>Ln(r)||typeof r?.[Symbol.iterator]=="function",Cn=`[ 	
\f\r]`,ct=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,qi=/-->/g,Gi=/>/g,Re=RegExp(`>|${Cn}(?:([^\\s"'>=/]+)(${Cn}*=${Cn}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Ki=/'/g,Yi=/"/g,Zi=/^(?:script|style|textarea|title)$/i,Un=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),f=Un(1),Nn=Un(2),Ca=Un(3),V=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),Ji=new WeakMap,De=Pe.createTreeWalker(Pe,129);function Qi(r,e){if(!Ln(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return zi!==void 0?zi.createHTML(e):e}var er=(r,e)=>{let t=r.length-1,n=[],i,s=e===2?"<svg>":e===3?"<math>":"",l=ct;for(let p=0;p<t;p++){let u=r[p],y,g,v=-1,E=0;for(;E<u.length&&(l.lastIndex=E,g=l.exec(u),g!==null);)E=l.lastIndex,l===ct?g[1]==="!--"?l=qi:g[1]!==void 0?l=Gi:g[2]!==void 0?(Zi.test(g[2])&&(i=RegExp("</"+g[2],"g")),l=Re):g[3]!==void 0&&(l=Re):l===Re?g[0]===">"?(l=i??ct,v=-1):g[1]===void 0?v=-2:(v=l.lastIndex-g[2].length,y=g[1],l=g[3]===void 0?Re:g[3]==='"'?Yi:Ki):l===Yi||l===Ki?l=Re:l===qi||l===Gi?l=ct:(l=Re,i=void 0);let w=l===Re&&r[p+1].startsWith("/>")?" ":"";s+=l===ct?u+ss:v>=0?(n.push(y),u.slice(0,v)+In+u.slice(v)+de+w):u+de+(v===-2?p:w)}return[Qi(r,s+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},pt=class r{constructor({strings:e,_$litType$:t},n){let i;this.parts=[];let s=0,l=0,p=e.length-1,u=this.parts,[y,g]=er(e,t);if(this.el=r.createElement(y,n),De.currentNode=this.el.content,t===2||t===3){let v=this.el.content.firstChild;v.replaceWith(...v.childNodes)}for(;(i=De.nextNode())!==null&&u.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let v of i.getAttributeNames())if(v.endsWith(In)){let E=g[l++],w=i.getAttribute(v).split(de),T=/([.?@])?(.*)/.exec(E);u.push({type:1,index:s,name:T[2],strings:w,ctor:T[1]==="."?Wt:T[1]==="?"?Ft:T[1]==="@"?Ht:Oe}),i.removeAttribute(v)}else v.startsWith(de)&&(u.push({type:6,index:s}),i.removeAttribute(v));if(Zi.test(i.tagName)){let v=i.textContent.split(de),E=v.length-1;if(E>0){i.textContent=Ut?Ut.emptyScript:"";for(let w=0;w<E;w++)i.append(v[w],ut()),De.nextNode(),u.push({type:2,index:++s});i.append(v[E],ut())}}}else if(i.nodeType===8)if(i.data===Mn)u.push({type:2,index:s});else{let v=-1;for(;(v=i.data.indexOf(de,v+1))!==-1;)u.push({type:7,index:s}),v+=de.length-1}s++}}static createElement(e,t){let n=Pe.createElement("template");return n.innerHTML=e,n}};function Ce(r,e,t=r,n){if(e===V)return e;let i=n!==void 0?t._$Co?.[n]:t._$Cl,s=dt(e)?void 0:e._$litDirective$;return i?.constructor!==s&&(i?._$AO?.(!1),s===void 0?i=void 0:(i=new s(r),i._$AT(r,t,n)),n!==void 0?(t._$Co??=[])[n]=i:t._$Cl=i),i!==void 0&&(e=Ce(r,i._$AS(r,e.values),i,n)),e}var Nt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,i=(e?.creationScope??Pe).importNode(t,!0);De.currentNode=i;let s=De.nextNode(),l=0,p=0,u=n[0];for(;u!==void 0;){if(l===u.index){let y;u.type===2?y=new Ve(s,s.nextSibling,this,e):u.type===1?y=new u.ctor(s,u.name,u.strings,this,e):u.type===6&&(y=new Bt(s,this,e)),this._$AV.push(y),u=n[++p]}l!==u?.index&&(s=De.nextNode(),l++)}return De.currentNode=Pe,i}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},Ve=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,i){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=Ce(this,e,t),dt(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==V&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Xi(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&dt(this._$AH)?this._$AA.nextSibling.data=e:this.T(Pe.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,i=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=pt.createElement(Qi(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===i)this._$AH.p(t);else{let s=new Nt(i,this),l=s.u(this.options);s.p(t),this.T(l),this._$AH=s}}_$AC(e){let t=Ji.get(e.strings);return t===void 0&&Ji.set(e.strings,t=new pt(e)),t}k(e){Ln(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,i=0;for(let s of e)i===t.length?t.push(n=new r(this.O(ut()),this.O(ut()),this,this.options)):n=t[i],n._$AI(s),i++;i<t.length&&(this._$AR(n&&n._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=ji(e).nextSibling;ji(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},Oe=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,i,s){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=s,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(e,t=this,n,i){let s=this.strings,l=!1;if(s===void 0)e=Ce(this,e,t,0),l=!dt(e)||e!==this._$AH&&e!==V,l&&(this._$AH=e);else{let p=e,u,y;for(e=s[0],u=0;u<s.length-1;u++)y=Ce(this,p[n+u],t,u),y===V&&(y=this._$AH[u]),l||=!dt(y)||y!==this._$AH[u],y===m?e=m:e!==m&&(e+=(y??"")+s[u+1]),this._$AH[u]=y}l&&!i&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Wt=class extends Oe{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},Ft=class extends Oe{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},Ht=class extends Oe{constructor(e,t,n,i,s){super(e,t,n,i,s),this.type=5}_$AI(e,t=this){if((e=Ce(this,e,t,0)??m)===V)return;let n=this._$AH,i=e===m&&n!==m||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,s=e!==m&&(n===m||i);i&&this.element.removeEventListener(this.name,this,n),s&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Bt=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Ce(this,e)}},tr={M:In,P:de,A:Mn,C:1,L:er,R:Nt,D:Xi,V:Ce,I:Ve,H:Oe,N:Ft,U:Ht,B:Wt,F:Bt},as=On.litHtmlPolyfillSupport;as?.(pt,Ve),(On.litHtmlVersions??=[]).push("3.3.3");var nr=(r,e,t)=>{let n=t?.renderBefore??e,i=n._$litPart$;if(i===void 0){let s=t?.renderBefore??null;n._$litPart$=i=new Ve(e.insertBefore(ut(),s),s,void 0,t??{})}return i._$AI(r),i};var Wn=globalThis,ge=class extends ue{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=nr(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return V}};ge._$litElement$=!0,ge.finalized=!0,Wn.litElementHydrateSupport?.({LitElement:ge});var ls=Wn.litElementPolyfillSupport;ls?.({LitElement:ge});(Wn.litElementVersions??=[]).push("4.2.2");var Z={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},je=r=>(...e)=>({_$litDirective$:r,values:e}),ve=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:cs}=tr,ir=r=>r;var or=r=>r.strings===void 0,rr=()=>document.createComment(""),ze=(r,e,t)=>{let n=r._$AA.parentNode,i=e===void 0?r._$AB:e._$AA;if(t===void 0){let s=n.insertBefore(rr(),i),l=n.insertBefore(rr(),i);t=new cs(s,l,r,r.options)}else{let s=t._$AB.nextSibling,l=t._$AM,p=l!==r;if(p){let u;t._$AQ?.(r),t._$AM=r,t._$AP!==void 0&&(u=r._$AU)!==l._$AU&&t._$AP(u)}if(s!==i||p){let u=t._$AA;for(;u!==s;){let y=ir(u).nextSibling;ir(n).insertBefore(u,i),u=y}}}return t},be=(r,e,t=r)=>(r._$AI(e,t),r),us={},Vt=(r,e=us)=>r._$AH=e,sr=r=>r._$AH,jt=r=>{r._$AR(),r._$AA.remove()};var Ie=je(class extends ve{constructor(r){if(super(r),r.type!==Z.PROPERTY&&r.type!==Z.ATTRIBUTE&&r.type!==Z.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!or(r))throw Error("`live` bindings can only contain a single expression")}render(r){return r}update(r,[e]){if(e===V||e===m)return e;let t=r.element,n=r.name;if(r.type===Z.PROPERTY){if(e===t[n])return V}else if(r.type===Z.BOOLEAN_ATTRIBUTE){if(!!e===t.hasAttribute(n))return V}else if(r.type===Z.ATTRIBUTE&&t.getAttribute(n)===e+"")return V;return Vt(r),e}});var ds=["text","boolean","file","display"],ye=r=>typeof r=="string"?r:"",ar=r=>typeof r=="string"||typeof r=="number"||typeof r=="boolean";function Fn(r){return Array.isArray(r)?r.flatMap((e,t)=>{if(typeof e=="string")return[{value:String(t),label:e}];let{value:n,label:i}=e??{};return ar(n)?[{value:String(n),label:ye(i)||String(n)}]:[]}):r&&typeof r=="object"?Object.entries(r).flatMap(([e,t])=>typeof t=="string"?[{value:e,label:t}]:[]):[]}function zt(r,e){return ar(e)&&r?.find(t=>t.value===String(e))?.label||null}function qt(r){let e=r&&typeof r=="object"?r:{},t=Array.isArray(e.fields)?e.fields:[],n=[];for(let i of t){if(!i||typeof i!="object")continue;let s=i,l=ye(s.name).trim();if(l===""||l.startsWith("__"))continue;let p=ds.includes(s.type)?s.type:"text",u=Fn(s.options);n.push({name:l,label:ye(s.label).trim()||l,type:p,handler:p==="file"&&ye(s.handler)||null,required:s.required===!0&&p!=="display",...u.length>0?{options:u}:{}})}return{title:ye(e.title),description:ye(e.description),template:ye(e.template)||ye(e.templateId)||null,fields:n}}function ps(r){return typeof r=="string"?["1","true","ja","wahr","yes"].includes(r.trim().toLowerCase()):r===!0||r===1}function lr(r,e){let t={};for(let n of r){let i=e[n.name];n.type==="display"||i===void 0||i===null||(n.type==="boolean"?t[n.name]=ps(i):(typeof i=="string"||typeof i=="number")&&(t[n.name]=String(i)))}return t}function cr(r,e){let t={};for(let n of r){let i=e[n.name];switch(n.type){case"display":break;case"boolean":t[n.name]=i===!0;break;case"file":typeof i=="string"&&i!==""&&(t[n.name]=i);break;default:t[n.name]=typeof i=="string"?i:""}}return t}var fs={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function hs(r){return r.replace(/[&<>"']/g,e=>fs[e]??e)}function ur(r,e){return r.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(t,n)=>{let i=e[n];return typeof i=="string"||typeof i=="number"||typeof i=="boolean"?hs(String(i)):""})}function dr(r){return typeof r=="boolean"?r:typeof r=="number"?String(r):typeof r=="string"&&r!==""?r:null}function Hn(r){return r===null?"loading":r.finished?"finished":r.interactive&&r.status==="waiting_event"?"interactive":r.status==="running"?"running":"waiting"}function pr(r,e=!1){if(r.finished)return`status.instance.finishedText.${r.status}`;if(r.status==="running"&&e)return"runner.stillRunning";if(r.status==="waiting_event"&&!r.interactive)switch(r.type){case"approval":return"runner.waitingApproval";case"tasks":return"runner.waitingTasks";default:return"runner.waitingSub"}return`status.instance.waitingText.${r.status}`}function fr(){let r=globalThis.crypto;return r&&typeof r.randomUUID=="function"?r.randomUUID():`ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`}var W=class r extends Error{constructor(t,n,i="",s={},l=[],p={}){super(i);this.status=t;this.code=n;this.fields=s;this.errors=l;this.details=p;this.name="WfApiError"}status;code;fields;errors;details;static from(t){if(t instanceof r)return t;let n=t??{};return new r(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[],n.details??{})}};function _(...r){return r.map(e=>"/"+encodeURIComponent(e)).join("")}function ms(r){return r>=500?"internal_error":r===419?"session_expired":"unknown"}async function gs(r){let e=null;try{e=await r.json()}catch{}let t=e?.error;return typeof t?.code=="string"?new W(r.status,t.code,t.message,t.details?.fields??{},t.details?.errors??[],t.details):new W(r.status,ms(r.status))}function hr(r,e){let t=r.trim().replace(/\/+$/,"");async function n(i,s,l={}){let p=i==="POST"||i==="PUT",u=await e.headers?.()??{},y;try{y=await fetch(t+s,{method:i,headers:{Accept:"application/json",...p?{"Content-Type":"application/json"}:{},...u,...l.headers},credentials:e.credentials??"same-origin",redirect:"manual",...p?{body:JSON.stringify(l.body??{})}:{},...l.signal?{signal:l.signal}:{}})}catch(g){throw new W(0,"network",g instanceof Error?g.message:"")}if(!y.ok)throw await gs(y);return y.status===204?void 0:await y.json()}return{currentStep:(i,s)=>n("GET",_("instances",i,"current-step"),{signal:s}),sendEvent:(i,s,l,p)=>n("POST",_("instances",i,"events"),{body:{event:s,payload:l},headers:{"Idempotency-Key":p}}),back:(i,s)=>n("POST",_("instances",i,"back"),{headers:{"Idempotency-Key":s}}),template:(i,s)=>n("GET",_("templates",i),{signal:s}),approvals:(i,s,l)=>n("GET",`/approvals?limit=${i}&offset=${s}`,{signal:l}),approval:(i,s)=>n("GET",_("approvals",i),{signal:s}),decide:(i,s,l)=>n("POST",_("approvals",i,s),{body:{comment:l}}),definitions:i=>n("GET","/workflows",{signal:i}),versions:(i,s)=>n("GET",_("workflows",i,"versions"),{signal:s}),definitionVersion:(i,s,l)=>n("GET",_("workflows",i,"versions",String(s)),{signal:l}),deleteVersion:(i,s)=>n("DELETE",_("workflows",i,"versions",String(s))),definition:(i,s)=>n("GET",_("workflows",i),{signal:s}),saveDefinition:(i,s)=>n("POST",_("workflows",i),{body:{...s}}),deleteDefinition:(i,s)=>n("DELETE",`${_("workflows",i)}?revision=${encodeURIComponent(s)}`),discardDraft:(i,s)=>n("POST",_("workflows",i,"discard-draft"),{body:{revision:s}}),validateDefinition:i=>n("POST","/workflows/validate",{body:{definition:i}}),actions:i=>n("GET","/actions",{signal:i}),dataModels:(i,s)=>n("GET",`/data-models${i?"?writable=1":""}`,{signal:s}),uploadHandlers:i=>n("GET","/upload-handlers",{signal:i}),apiEndpoints:i=>n("GET","/api-endpoints",{signal:i}),templates:(i,s)=>n("GET",`/templates?type=${i}`,{signal:s}),loadTemplate:(i,s)=>n("GET",_("templates",i),{signal:s}),saveTemplate:(i,s)=>n("POST",_("templates",i),{body:{...s}}),deleteTemplate:i=>n("DELETE",_("templates",i)),templateUsage:(i,s)=>n("GET",_("templates",i,"usage"),{signal:s}),instances:(i,s,l,p)=>n("GET",`/instances?${i===null?"":`status=${i}&`}limit=${s}&offset=${l}`,{signal:p}),instanceHistory:(i,s)=>n("GET",_("instances",i,"history"),{signal:s}),cancelInstance:i=>n("POST",_("instances",i,"cancel")),resumeInstance:i=>n("POST",_("instances",i,"resume")),capabilities:i=>n("GET","/capabilities",{signal:i}),publications:i=>n("GET","/publications",{signal:i}),publication:(i,s)=>n("GET",_("publications",i),{signal:s}),createPublication:i=>n("POST","/publications",{body:{...i}}),updatePublication:(i,s)=>n("PUT",_("publications",i),{body:{...s}}),deletePublication:i=>n("DELETE",_("publications",i)),connections:i=>n("GET","/data-sources/connections",{signal:i}),connection:(i,s)=>n("GET",_("data-sources","connections",i),{signal:s}),createConnection:i=>n("POST","/data-sources/connections",{body:{...i}}),updateConnection:(i,s)=>n("PUT",_("data-sources","connections",i),{body:{...s}}),replaceSecret:(i,s)=>n("PUT",_("data-sources","connections",i,"secret"),{body:{secret:s}}),deleteConnection:i=>n("DELETE",_("data-sources","connections",i)),testConnection:i=>n("POST",_("data-sources","connections",i,"test")),connectionUsage:(i,s)=>n("GET",_("data-sources","connections",i,"usage"),{signal:s}),endpoints:i=>n("GET","/data-sources/endpoints",{signal:i}),endpoint:(i,s)=>n("GET",_("data-sources","endpoints",i),{signal:s}),createEndpoint:i=>n("POST","/data-sources/endpoints",{body:{...i}}),updateEndpoint:(i,s)=>n("PUT",_("data-sources","endpoints",i),{body:{...s}}),deleteEndpoint:i=>n("DELETE",_("data-sources","endpoints",i)),restModels:i=>n("GET","/data-sources/models",{signal:i}),restModel:(i,s)=>n("GET",_("data-sources","models",i),{signal:s}),createModel:i=>n("POST","/data-sources/models",{body:{...i}}),updateModel:(i,s)=>n("PUT",_("data-sources","models",i),{body:{...s}}),deleteModel:i=>n("DELETE",_("data-sources","models",i)),modelUsage:(i,s)=>n("GET",_("data-sources","models",i,"usage"),{signal:s}),sampleModel:(i,s,l)=>n("POST","/data-sources/models/sample",{body:{model:i,id:s},signal:l}),triggers:i=>n("GET","/data-sources/triggers",{signal:i}),trigger:(i,s)=>n("GET",_("data-sources","triggers",i),{signal:s}),createTrigger:i=>n("POST","/data-sources/triggers",{body:{...i}}),updateTrigger:(i,s)=>n("PUT",_("data-sources","triggers",i),{body:{...s}}),deleteTrigger:i=>n("DELETE",_("data-sources","triggers",i)),checkTrigger:i=>n("POST",_("data-sources","triggers",i,"check-now")),sourceAudit:(i,s,l,p)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(i)}&id=${encodeURIComponent(s)}&limit=${l}`,{signal:p})}}function mr(r,e){return e?r.replace(/\{(\w+)\}/g,(t,n)=>n in e?String(e[n]):t):r}var vs=Symbol.for("@apollo29/workflow-elements"),bs=globalThis,qe=bs[vs]??={config:{},listeners:new Set};function ys(r){qe.config={...qe.config,...r};for(let e of[...qe.listeners])e()}function Bn(){return qe.config}function gr(r){return qe.listeners.add(r),()=>qe.listeners.delete(r)}var vr={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var br={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.rejectContinues":"F\xFCr Ablehnungen sieht der Ablauf einen eigenen Weg vor.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var yr={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var wr={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var Vn={...vr,...wr,...yr,...br,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var re=class extends ge{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#n=null;#o=null;#r=!1;#e=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#n=gr(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#n?.(),this.#n=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#e=this.entered,this.start(),this.#e=!1)}get settings(){return{...Bn(),...this.config}}connect(){let e=this.settings,t=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&t===void 0)return null;let i=this.#o;return this.#o={api:n,base:t},i!==null&&(i.api!==n||i.base!==t)&&(this.#r||=this.#e||this.entered,this.forget(),this.requestUpdate()),n===void 0?hr(t,e):n}renderDiscarded(){return this.#r?f`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#r=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:m}get catalog(){return Vn}t(e,t){let i={...this.catalog,...Bn().messages,...this.config?.messages}[e];return i?mr(i,t):e}errorText(e){let t=`error.${e.code}`,n=this.t(t);return n!==t?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let t=document.activeElement,n=t===null||t===document.body;for(let i=this;i!==null&&!n;){n=i===t;let s=i.getRootNode();i=s instanceof ShadowRoot?s.host:null}n&&e.map(s=>this.renderRoot.querySelector(s)).find(s=>s!==null)?.focus({preventScroll:!0})})}renderBanner(e,t){return e===null?m:f`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${t===null?m:f`<button type="button" part="button" @click=${()=>{t()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,t){this.dispatchEvent(new CustomEvent(e,{detail:t,bubbles:!0,composed:!0}))}dateTime(e){return this.#t(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#t(e,{dateStyle:"medium"})}#t(e,t){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",t).format(n)}catch{return new Intl.DateTimeFormat("de-CH",t).format(n)}}};var we=ie`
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
`;function Gt(r){return[r.subjectType,r.subjectId].filter(Boolean).join(" ")}function Er(r,e=[]){if(r===null||r==="")return null;try{let{protocol:t,origin:n}=new URL(r,document.baseURI),i=n===location.origin||e.some(s=>ws(s)===n);return["http:","https:"].includes(t)&&i?r:null}catch{return null}}function ws(r){try{return new URL(r).origin}catch{return null}}var Kt=ie`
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
`;var Es=[403,404,409],Yt=class extends re{static styles=[we,Ge,Kt];static properties={approvalId:{attribute:"approval-id"}};#n=null;#o=null;#r=null;#e=null;#t=null;#i=!1;#s=!1;constructor(){super(),this.approvalId=null}get loaded(){return this.#r!==null}restartsOn(e){return e.has("approvalId")||super.restartsOn(e)}focusTitle(){this.#r!==null?this.moveFocus("h2"):this.#s=!0}async refresh(){let e=this.#n;if(e===null)return;this.#o?.abort();let t=this.#o=new AbortController;try{let n=await e.api.approval(e.id,t.signal);if(t.signal.aborted)return;this.#r=n,this.#e=null,!n.canDecide&&!this.#i&&(this.#t=null),this.requestUpdate(),this.#s&&(this.#s=!1,this.moveFocus("h2"))}catch(n){if(t.signal.aborted)return;this.#e=this.errorText(W.from(n)),this.requestUpdate()}}forget(){this.#r=null}start(){this.stop();let e=String(this.approvalId??"");this.#r!==null&&String(this.#r.id)!==e&&(this.#r=null),this.#e=null;let t=this.connect();e===""||t===null||(this.#n={id:e,api:t},this.refresh())}stop(){this.#n=null,this.#o?.abort(),this.#o=null,this.#t=null,this.#i=!1,this.requestUpdate()}updated(){let e=this.renderRoot.querySelector("dialog");e!==null&&!e.open&&this.isConnected&&e.showModal()}#c(e){this.#t={decision:e,comment:"",commentError:null,error:null},this.requestUpdate()}#f(){this.#i||this.#u()}#u(){this.#t=null,this.renderRoot.querySelector("dialog")?.close(),this.requestUpdate()}async#a(){let e=this.#n,t=this.#t,n=this.#r;if(e===null||t===null||n===null||this.#i)return;this.#i=!0,t.error=null,t.commentError=null,this.requestUpdate();let i;try{let s=t.comment.trim();({status:i}=await e.api.decide(e.id,t.decision,s||null))}catch(s){this.#n===e&&(this.#i=!1,await this.#d(t,W.from(s)));return}if(this.emit("wf-approval-decided",{approvalId:n.id,instanceId:n.instanceId,decision:t.decision,status:i}),this.#n!==e){this.refresh();return}this.#i=!1,this.#u(),await this.#h(e,n)}async#d(e,t){let n=t.fields.comment?.[0];if(t.code==="input_rejected"&&typeof n=="string")e.commentError=n,this.requestUpdate(),this.moveFocus("textarea");else if(Es.includes(t.status)){let i=this.#n;this.#u(),i!==null&&(await this.#h(i,this.#r),this.#n===i&&this.#r?.canDecide!==!1&&(this.#e=t.status===409?this.t("approval.outdated"):this.errorText(t),this.requestUpdate()))}else e.error=this.errorText(t),this.requestUpdate()}async#h(e,t){this.#s=!0,await this.refresh(),this.#n===e&&this.#e!==null&&this.#r===t&&(this.#r=null,this.requestUpdate())}render(){let e=this.#r;return f`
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
        ${this.#l("approval.subject",Gt(e))}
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
          </dd>`}#p(e,t){if(t.hidden===!0)return f`<em>${this.t("approval.hidden")}</em>`;let{value:n}=t;if(n==null||n==="")return this.t("runner.empty");if(t.type==="file")return this.#b(e,t,n);let i=Fn(t.options),s=(Array.isArray(n)?n:[n]).map(l=>{let p=zt(i,l);return p!==null?p:typeof l=="boolean"?this.t(l?"runner.yes":"runner.no"):typeof l=="string"||typeof l=="number"?String(l):null});return s.includes(null)?f`<em>${this.t("approval.value.complex")}</em>`:f`<span class="text">${s.join(", ")||this.t("runner.empty")}</span>`}#b(e,t,n){let i=null;if(typeof n=="string"){let{id:l,instanceId:p}=e;try{i=this.settings.fileUrl?.({approvalId:l,instanceId:p,step:t.step,field:t.name,value:n})??null}catch(u){console.error(u)}}let s=Er(i,this.settings.fileOrigins);return s===null?this.t("approval.value.file"):f`<a href=${s} target="_blank" rel="noopener" part="link"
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
            .value=${Ie(e.comment)}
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
    </dialog>`}};var Ar=(r,e,t)=>{let n=new Map;for(let i=e;i<=t;i++)n.set(r[i],i);return n},Ke=je(class extends ve{constructor(r){if(super(r),r.type!==Z.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,e,t){let n;t===void 0?t=e:e!==void 0&&(n=e);let i=[],s=[],l=0;for(let p of r)i[l]=n?n(p,l):l,s[l]=t(p,l),l++;return{values:s,keys:i}}render(r,e,t){return this.dt(r,e,t).values}update(r,[e,t,n]){let i=sr(r),{values:s,keys:l}=this.dt(e,t,n);if(!Array.isArray(i))return this.ut=l,s;let p=this.ut??=[],u=[],y,g,v=0,E=i.length-1,w=0,T=s.length-1;for(;v<=E&&w<=T;)if(i[v]===null)v++;else if(i[E]===null)E--;else if(p[v]===l[w])u[w]=be(i[v],s[w]),v++,w++;else if(p[E]===l[T])u[T]=be(i[E],s[T]),E--,T--;else if(p[v]===l[T])u[T]=be(i[v],s[T]),ze(r,u[T+1],i[v]),v++,T--;else if(p[E]===l[w])u[w]=be(i[E],s[w]),ze(r,i[v],i[E]),E--,w++;else if(y===void 0&&(y=Ar(l,w,T),g=Ar(p,v,E)),y.has(p[v]))if(y.has(p[E])){let x=g.get(l[w]),K=x!==void 0?i[x]:null;if(K===null){let P=ze(r,i[v]);be(P,s[w]),u[w]=P}else u[w]=be(K,s[w]),ze(r,i[v],K),i[x]=null;w++}else jt(i[E]),E--;else jt(i[v]),v++;for(;w<=T;){let x=ze(r,u[T+1]);be(x,s[w]),u[w++]=x}for(;v<=E;){let x=i[v++];x!==null&&jt(x)}return this.ut=l,Vt(r,u),V}});var Ye=20,As="card, head, label, title, facts, fields, subtitle, field, field-label, value, link, previous, item, comment, status, text, hint, overdue, actions, button, button-primary, button-reject, dialog, dialog-title, input, error, banner",Jt=class extends re{static styles=[we,Ge,Kt];static properties={detailUrl:{attribute:"detail-url"}};#n=null;#o=null;#r=null;#e=0;#t=null;#i=null;constructor(){super(),this.detailUrl=null}get loaded(){return this.#r!==null}async refresh(){let e=this.#n;if(e===null)return;this.#o?.abort();let t=this.#o=new AbortController;try{let n=await e.approvals(Ye,this.#e,t.signal);if(n.approvals.length===0&&this.#e>0&&!t.signal.aborted&&(this.#e=Math.max(0,Math.ceil(n.total/Ye)-1)*Ye,n=await e.approvals(Ye,this.#e,t.signal)),t.signal.aborted)return;this.#r=n,this.#t=null}catch(n){if(t.signal.aborted)return;this.#t=this.errorText(W.from(n))}this.requestUpdate()}forget(){this.#r=null,this.#e=0,this.#i=null}start(){this.stop(),this.#t=null,this.#n=this.connect(),this.refresh()}stop(){this.#n=null,this.#o?.abort(),this.#o=null}updated(e){super.updated(e),this.#s&&(this.#s=!1,this.renderRoot.querySelector("wf-approval")?.focusTitle())}#s=!1;#c(e){this.#i=e,this.#s=!0,this.requestUpdate()}async#f(){let e=this.#i;this.#i=null,this.requestUpdate(),await this.refresh(),this.moveFocus(`[data-approval="${e}"]`,"h2")}async#u(e){this.#e=Math.max(0,e),await this.refresh(),this.moveFocus("h2")}render(){if(this.#i!==null)return f`<div class="actions">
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
          exportparts=${As}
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
    </button>`}#h(e){let t=[e.definitionName,Gt(e),e.level>1?`${this.t("approval.level")} ${e.level}`:"",e.dueAt===null?"":`${this.t("approval.due")}: ${this.dateTime(e.dueAt)}`];return f`<li part="item">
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
    </li>`}};function Xt(r){return r.activeVersion===void 0?r.status==="active"?r.version:null:r.activeVersion}function Ss(r){let e=r.trim(),t=e.toLowerCase();return t==="true"||t==="ja"||t==="wahr"?"true":t==="false"||t==="nein"||t==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function Ts(r){return r.field.trim()===""?"true":`context['${r.field}'] ${r.op} ${Ss(r.value)}`}function Sr(r){let e=new Set(r.steps.map(g=>g.name)),t=new Map(r.steps.map(g=>[g.name,g])),n=g=>(t.get(g)?.transitions??[]).filter(v=>e.has(v.to)),i=g=>{let v=new Map,E=[[g,0]];for(;E.length>0;){let[w,T]=E.shift();if(!v.has(w)){v.set(w,T);for(let x of n(w))E.push([x.to,T+1])}}return v},s=(g,v)=>{if(g.length===0)return null;let E=g.map(i),w=null,T=Number.POSITIVE_INFINITY;for(let x of E[0].keys()){if(x===v||!E.every(P=>P.has(x)))continue;let K=Math.max(...E.map(P=>P.get(x)));K<T&&(T=K,w=x)}return w},l=(g,v)=>{let E=[],w=new Set,T=g;for(;T!==null&&e.has(T)&&T!==v&&!w.has(T);){w.add(T),E.push(T);let x=n(T);if(x.length!==1)break;T=x[0].to}return E},p=[],u=new Set,y=r.startStep&&e.has(r.startStep)?r.startStep:null;for(;y!==null&&!u.has(y);){u.add(y);let g=n(y);if(g.length<2){p.push({kind:"step",name:y}),y=g.length===1?g[0].to:null;continue}let v=s(g.map(w=>w.to),y),E=g.map(w=>({condition:_s(w),isElse:jn(w),button:jn(w)&&w.event?w.label.trim()||w.event:null,steps:l(w.to,v)}));for(let w of E)for(let T of w.steps)u.add(T);if(p.push({kind:"fork",from:y,lanes:E,merge:v}),v===null){y=null;continue}if(n(v).length>=2){y=v;continue}u.add(v),y=n(v)[0]?.to??null}for(let g of r.steps)u.has(g.name)||p.push({kind:"step",name:g.name});return p}function jn(r){if(r.mode==="raw"){let e=r.raw.trim();return e===""||e==="true"}return r.condition.field.trim()===""}function _s(r){return jn(r)?"":r.mode==="raw"?r.raw.trim():Ts(r.condition)}function Tr(r,e){return{name:r,type:e,action:null,config:{},title:e==="interactive"?r:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function $s(r){return r.isElse?r.button!==null?{kind:"button",text:r.button}:{kind:"else",text:""}:{kind:"condition",text:r.condition}}function xs(r){let e=new Map(r.steps.map(i=>[i.name,i])),t=new Set,n=e.has(r.startStep)?[r.startStep]:[];for(;n.length>0;){let i=n.shift();if(!t.has(i)){t.add(i);for(let s of e.get(i)?.transitions??[])e.has(s.to)&&n.push(s.to)}}return t}function _r(r){let e=Sr(r),t=xs(r),n=[],i=[],s=[],l=null,p=()=>{s.length>0&&(n.push({kind:"chain",steps:s}),s=[])};for(let u of e){if(u.kind==="step"){t.has(u.name)?l?l.tail.push(u.name):s.push(u.name):i.push(u.name);continue}if(l){let g=n[l.index];g?.kind==="fork"&&(n[l.index]={...g,tail:l.tail,continues:l.tail.length===0})}let y=l?l.tail.at(-1)??null:s.pop()??null;if(l&&l.tail.length>0){let g=n[l.index];g?.kind==="fork"&&(n[l.index]={...g,tail:l.tail.slice(0,-1),continues:!0})}p(),n.push({kind:"fork",prev:y,from:u.from,lanes:u.lanes.map(g=>({label:$s(g),steps:g.steps})),merge:u.merge,tail:[],continues:!1}),l={tail:[],index:n.length-1}}if(l){let u=n[l.index];u?.kind==="fork"&&(n[l.index]={...u,tail:l.tail})}return p(),i.length>0&&n.push({kind:"unreachable",steps:i}),n}var Me=8,ft=18,G=20,$r=4,xr=108,ks={interactive:"interactive",timer:"timer",automatic:"automatic",workflow:"workflow",check:"data-check",write:"data-write",api:"api-call","otp-request":"otp-request","otp-verify":"otp-verify"};function Rs(r){return{id:"",name:"",startStep:r.startStep,inputs:[],steps:r.steps.map(e=>({...Tr(e.name,"automatic"),transitions:e.transitions.map(t=>({to:t.to,event:t.event,mode:"raw",condition:{field:"",op:"==",value:""},raw:t.conditional?"bedingt":"true",label:""}))}))}}function Ds(r){return r<=1?[G]:r===2?[10,30]:Array.from({length:r},(e,t)=>6+t*28/(r-1))}function kr(r){if(!r||r.steps.length===0)return{width:xr,squares:[],paths:[],steps:0,branches:0};let e=new Map(r.steps.map(u=>[u.name,ks[u.kind]??"automatic"])),t=[],n=[],i=$r,s=null,l=0,p=(u,y=G)=>{let g=i;return s!==null&&y===G&&n.push(`M${s} ${G}H${g}`),t.push({x:g,y:y-Me/2,kind:e.get(u)??"automatic"}),i+=ft,s=g+Me,g};for(let u of _r(Rs(r))){if(u.kind==="chain"){u.steps.forEach(x=>p(x));continue}if(u.kind==="unreachable"){s=null,i+=6,u.steps.forEach(x=>{p(x),s=null});continue}l++,u.prev&&p(u.prev);let g=p(u.from)+Me,v=Ds(u.lanes.length),E=g+16,w=[];u.lanes.forEach((x,K)=>{let P=v[K]??G;n.push(P===G?`M${g} ${G}H${E}`:`M${g} ${G}C${g+8} ${G} ${g+8} ${P} ${E} ${P}`);let F=E;x.steps.forEach((fe,Xe)=>{Xe>0&&n.push(`M${F-ft+Me} ${P}H${F}`),t.push({x:F,y:P-Me/2,kind:e.get(fe)??"automatic"}),F+=ft}),w.push(x.steps.length>0?F-ft+Me:E)});let T=Math.max(...w);i=T+16,s=null,u.merge&&(u.lanes.forEach((x,K)=>{let P=v[K]??G,F=w[K]??T,fe=F<T?`M${F} ${P}H${T}`:"";fe&&n.push(fe),n.push(P===G?`M${T} ${G}H${i}`:`M${T} ${P}C${T+8} ${P} ${T+8} ${G} ${i} ${G}`)}),p(u.merge),u.tail.forEach(x=>p(x)))}return{width:Math.max(xr,i-ft+Me+$r),squares:t,paths:n,steps:r.steps.length,branches:l}}var Zt=class{constructor(e){this.host=e;e.addController(this)}host;#n=null;ask(e){return this.#e(!1),new Promise(t=>{this.#n={options:e,resolve:t},this.host.requestUpdate()})}close(){this.#e(!1)}hostUpdated(){let e=this.#o();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#e(!1)}render(){if(this.#n===null)return m;let{title:e,text:t,confirm:n,cancel:i}=this.#n.options;return f`<dialog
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
    </dialog>`}#o(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#r(e){e===this.#o()&&!e.open&&this.#e(!1)}#e(e){let t=this.#n;t!==null&&(this.#n=null,this.#o()?.close(),this.host.requestUpdate(),t.resolve(e))}};function Rr(r,e,t){return{title:r("workflow.delete.title",{name:e}),text:`${r("workflow.delete.text")}${t===0?"":` ${r(t===1?"workflow.delete.run":"workflow.delete.runs",{n:t})}`}`,confirm:r("workflow.delete"),cancel:r("action.cancel")}}function Dr(r,{code:e,details:t}){if(e==="stale")return r("workflow.delete.stale");let n=e==="not_deletable"?t.reason:null;if(n==="active")return r("workflow.delete.active");if(n==="not_ready")return r("workflow.delete.notReady");if(n==="open_instances"){let i=["running","failed"].filter(s=>Number(t[s])>0).map(s=>r(`workflow.delete.open.${s}`,{n:Number(t[s])}));return r("workflow.delete.open",{list:i.join(", ")})}if(n==="used"){let i=l=>t[l]??[],s=[...i("workflows").map(l=>r("workflow.delete.used.workflow",{id:String(l.definitionId),version:Number(l.version),step:String(l.step)})),...i("triggers").map(l=>r("workflow.delete.used.trigger",{name:String(l.name||l.id)})),...i("publications").map(l=>r("workflow.delete.used.publication",{name:l}))];return r("workflow.delete.used",{list:s.join(", ")})}return null}function zn(r,e,t){return r.replaceAll("{id}",()=>encodeURIComponent(e)).replaceAll("{version}",String(t??""))}var Pr=ie`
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
`;var Ps=["all","active","draft","inactive"],Qt=class extends re{static styles=[we,Ge,Pr];static properties={editorUrl:{attribute:"editor-url"},versionUrl:{attribute:"version-url"},newUrl:{attribute:"new-url"},hideDelete:{type:Boolean,attribute:"hide-delete"}};#n=new Zt(this);#o=null;#r=new AbortController;#e=null;#t=null;#i=null;#s=null;#c=!1;#f="";#u="all";#a=new Map;constructor(){super(),this.editorUrl=null,this.versionUrl=null,this.newUrl=null,this.hideDelete=!1}get loaded(){return this.#t!==null}async refresh(){let e=this.#o;if(e===null)return;this.#e?.abort();let t=this.#e=new AbortController;try{let{definitions:n}=await e.definitions(t.signal);if(t.signal.aborted)return;this.#t=n,this.#i=null}catch(n){if(t.signal.aborted)return;this.#i=this.errorText(W.from(n))}this.requestUpdate()}showDeleted(e){this.#s={ok:!0,text:this.t("workflow.delete.done",{name:e})},this.requestUpdate(),this.moveFocus("h2"),this.#l()}forget(){this.#n.close(),this.#t=null,this.#a.clear(),this.#s=null}start(){this.stop(),this.#i=null,this.#r=new AbortController,this.#o=this.connect(),this.refresh();for(let e of this.#a.keys())this.#d(e)}stop(){this.#o=null,this.#r.abort(),this.#e?.abort(),this.#e=null}async#d(e){let{signal:t}=this.#r;if(this.#o===null)return;let n;try{let{versions:i}=await this.#o.versions(e,t);n={list:i.filter(s=>s.deleteBlockedBy!=="latest")}}catch(i){n={error:this.errorText(W.from(i))}}!t.aborted&&this.#a.has(e)&&(this.#a.set(e,n),this.requestUpdate())}#h(e){this.#a.delete(e)||(this.#a.set(e,{}),this.#d(e)),this.requestUpdate()}async#g(e,t){let{signal:n}=this.#r,i=this.#o;if(!(!await this.#n.ask({title:this.t("overview.version.confirm.title",{version:t}),text:this.t("overview.version.confirm.text",{id:e,version:t}),confirm:this.t("overview.version.remove",{version:t}),cancel:this.t("action.cancel")})||i===null||n.aborted)){this.#s=null;try{await i.deleteVersion(e,t),this.#s={ok:!0,text:this.t("overview.version.removed",{id:e,version:t})}}catch(l){this.#s={ok:!1,text:this.errorText(W.from(l))}}if(n.aborted){this.#s=null;return}this.requestUpdate(),await Promise.all([this.#d(e),this.refresh()]),this.moveFocus(`[data-toggle="${CSS.escape(e)}"]`,"h2"),this.#l()}}async#m({id:e,name:t}){let{signal:n}=this.#r,i=this.#o;if(i?.deleteDefinition===void 0||i.definition===void 0||this.#c)return;this.#c=!0,this.#s=null,this.requestUpdate();let s=!1;try{let{revision:l,totalInstances:p}=await i.definition(e,n),u=this.t.bind(this);if(n.aborted||!await this.#n.ask(Rr(u,t,p??0)))return;await i.deleteDefinition(e,l??""),s=!0}catch(l){let p=W.from(l);if(s=p.status===404,!s){let u=Dr(this.t.bind(this),p)??this.errorText(p);this.#s={ok:!1,text:u}}}finally{this.#c=!1,this.requestUpdate()}if(s&&this.emit("wf-definition-deleted",{definitionId:e,name:t}),n.aborted){this.#s=null;return}s&&(this.#s={ok:!0,text:this.t("workflow.delete.done",{name:t})},this.#a.delete(e)),await this.refresh(),this.moveFocus(`[data-delete="${CSS.escape(e)}"]`,"h2"),this.#l()}#l(){this.updateComplete.then(()=>this.renderRoot.querySelector("[data-notice]")?.scrollIntoView?.({block:"nearest"}))}#p(e){return e.deletable===!0&&!this.hideDelete&&this.settings.hideDelete!==!0&&this.#o?.deleteDefinition!==void 0&&this.#o.definition!==void 0}#b(e){let t=this.#f.trim().toLocaleLowerCase();return e.filter(n=>(this.#u==="all"||n.status===this.#u||this.#u==="active"&&Xt(n)!==null)&&[n.name,n.id].some(i=>i.toLocaleLowerCase().includes(t)))}#y(e){let t=e.target;this.editorUrl&&!t.closest("a, button")&&e.currentTarget.querySelector("a.open")?.click()}render(){let e=this.#t,t=this.#s;return f`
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
            .value=${Ie(this.#f)}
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
            ${Ps.map(i=>f`<option value=${i} ?selected=${i===this.#u}>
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
      </p>`}#E(e){let t=this.#a.get(e.id),n=`older-${encodeURIComponent(e.id)}`,i=Xt(e),s=i===e.version?null:i,l=e.totalInstances===0?this.t("overview.runs.none"):this.t("overview.runs",{running:e.runningInstances,total:e.totalInstances}),p=this.t("overview.steps.meta",{n:e.structure?.steps.length??0,date:this.day(e.updatedAt)});return f`<li part="item" data-workflow=${e.id}>
      <div
        class="row"
        part="row"
        ?data-linked=${!!this.editorUrl}
        @click=${u=>this.#y(u)}
      >
        ${this.#S(e.structure)}
        <div class="name">
          ${this.editorUrl?f`<a class="open" part="link" href=${zn(this.editorUrl,e.id)}
                  >${e.name}</a
                >`:f`<strong part="name">${e.name}</strong>`}
          <span class="hint" part="hint">${e.id}</span>
          <span part="text">${l}</span>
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
            ${s===Xt(e)?f`<span class="pill active" part="pill"
                    >${this.t("status.definition.active")}</span
                  >`:m}
            ${this.#T(i)} ·
            ${this.t("overview.version.changed",{date:this.day(i.updatedAt)})}
          </span>
          <span class="actions" part="actions">
            ${this.versionUrl?f`<a
                    class="open"
                    part="link"
                    href=${zn(this.versionUrl,e.id,s)}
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
    </ul>`}#T(e){return e.totalInstances===0?this.t("overview.runs.none"):e.runningInstances>0?this.t("overview.version.runs.running",{n:e.runningInstances}):this.t("overview.version.runs.done",{n:e.totalInstances})}#S(e){let{width:t,paths:n,squares:i,steps:s,branches:l}=kr(e);return f`<svg
      part="thumbnail"
      viewBox="0 0 ${t} 40"
      preserveAspectRatio="xMinYMid meet"
      role="img"
      aria-label=${this.t(l===0?"overview.thumb.altNone":"overview.thumb.alt",{steps:s,branches:l})}
    >
      ${n.map(p=>Nn`<path d=${p} />`)}
      ${i.map(p=>Nn`<rect class=${p.kind} x=${p.x} y=${p.y} width="8" height="8" rx="2" />`)}
    </svg>`}};function Cs(r,e){this.v=r,this.k=e}function Cr(r,e){(e==null||e>r.length)&&(e=r.length);for(var t=0,n=Array(e);t<e;t++)n[t]=r[t];return n}function Os(r,e){var t=r==null?null:typeof Symbol<"u"&&r[Symbol.iterator]||r["@@iterator"];if(Array.isArray(r)&&(t==null||t===(typeof Symbol<"u"&&[][Symbol.iterator])||t===[]["@@iterator"]))return r;if(t!=null){var n,i,s,l,p=[],u=!0,y=!1;try{if(s=(t=t.call(r)).next,e===0){if(Object(t)!==t)return;u=!1}else for(;!(u=(n=s.call(t)).done)&&(p.push(n.value),p.length!==e);u=!0);}catch(g){y=!0,i=g}finally{try{if(!u&&t.return!=null&&(l=t.return(),Object(l)!==l))return}finally{if(y)throw i}}return p}}function Is(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function Ms(r,e){return Os(r,e)||Ls(r,e)||Is()}function Ls(r,e){if(r){if(typeof r=="string")return Cr(r,e);var t={}.toString.call(r).slice(8,-1);return t==="Object"&&r.constructor&&(t=r.constructor.name),t==="Map"||t==="Set"?Array.from(r):t==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)?Cr(r,e):void 0}}function en(r){var e,t;function n(s,l){try{var p=r[s](l),u=p.value,y=u instanceof Cs;Promise.resolve(y?u.v:u).then(function(g){if(y){var v=s==="return"&&u.k?s:"next";if(!u.k||g.done)return n(v,g);g=r[v](g).value}i(!!p.done,g)},function(g){n("throw",g)})}catch(g){i(2,g)}}function i(s,l){s===2?e.reject(l):e.resolve({value:l,done:s}),(e=e.next)?n(e.key,e.arg):t=null}this._invoke=function(s,l){return new Promise(function(p,u){var y={key:s,arg:l,resolve:p,reject:u,next:null};t?t=t.next=y:(e=t=y,n(s,l))})},typeof r.return!="function"&&(this.return=void 0)}en.prototype[typeof Symbol=="function"&&Symbol.asyncIterator||"@@asyncIterator"]=function(){return this},en.prototype.next=function(r){return this._invoke("next",r)},en.prototype.throw=function(r){return this._invoke("throw",r)},en.prototype.return=function(r){return this._invoke("return",r)};var Yr=Object.entries,Us=Object.keys,Or=Object.setPrototypeOf,Ns=Object.isFrozen,Jr=Object.getPrototypeOf,Xr=Object.getOwnPropertyDescriptor,N=Object.freeze,I=Object.seal,Ae=Object.create,Zr=typeof Reflect<"u"&&Reflect,nn=Zr.apply,ni=Zr.construct;N||(N=function(e){return e});I||(I=function(e){return e});nn||(nn=function(e,t){for(var n=arguments.length,i=new Array(n>2?n-2:0),s=2;s<n;s++)i[s-2]=arguments[s];return e.apply(t,i)});ni||(ni=function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return new e(...n)});var q=D(Array.prototype.forEach),Ws=D(Array.prototype.lastIndexOf),Ir=D(Array.prototype.pop),ht=D(Array.prototype.push),Mr=D(Array.prototype.slice),Fs=D(Array.prototype.splice),Je=Array.isArray,qn=ii(Set),Gn=D(Set.prototype.add),mt=D(Set.prototype.has),Hs=D(Set.prototype.delete),Bs=ii(Map),Lr=D(Map.prototype.get),Ur=D(Map.prototype.set),pe=D(String.prototype.toLowerCase),Kn=D(String.prototype.toString),Vs=D(String.prototype.match),gt=D(String.prototype.replace),Yn=D(String.prototype.indexOf),js=D(String.prototype.trim),zs=D(Number.prototype.toString),qs=D(Boolean.prototype.toString),Nr=typeof BigInt>"u"?null:D(BigInt.prototype.toString),Wr=typeof Symbol>"u"?null:D(Symbol.prototype.toString),j=D(Object.prototype.hasOwnProperty),vt=D(Object.prototype.toString),Gs=RegExp.prototype.test,U=function(e,t){return e instanceof RegExp&&(e.lastIndex=0),nn(Gs,e,[t])},oe=ii(TypeError);function D(r){return function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return nn(r,e,n)}}function ii(r){return function(){for(var e=arguments.length,t=new Array(e),n=0;n<e;n++)t[n]=arguments[n];return ni(r,t)}}function $(r,e){let t=arguments.length>2&&arguments[2]!==void 0?arguments[2]:pe;if(Or&&Or(r,null),!Je(e))return r;let n=e.length;for(;n--;){let i=e[n];if(typeof i=="string"){let s=t(i);s!==i&&(Ns(e)||(e[n]=s),i=s)}r[i]=!0}return r}function Ks(r){for(let e=0;e<r.length;e++)j(r,e)||(r[e]=null);return r}function rn(r){let e=Ae(null);for(let n of Yr(r)){var t=Ms(n,2);let i=t[0],s=t[1];j(r,i)&&(Je(s)?e[i]=Ks(s):s&&typeof s=="object"&&s.constructor===Object?e[i]=rn(s):e[i]=s)}return e}function bt(r){let e=Ae(null),t=Us(r),n=t.length;for(;n--;)e[t[n]]=r[t[n]];return e}function Ys(r){switch(typeof r){case"string":return r;case"number":return zs(r);case"boolean":return qs(r);case"bigint":return Nr?Nr(r):"0";case"symbol":return Wr?Wr(r):"Symbol()";case"undefined":return vt(r);case"function":case"object":{if(r===null)return vt(r);let e=r,t=J(e,"toString");if(typeof t=="function"){let n=t(e);return typeof n=="string"?n:vt(n)}return vt(r)}default:return vt(r)}}function J(r,e){for(;r!==null;){let n=Xr(r,e);if(n){if(n.get)return D(n.get);if(typeof n.value=="function")return D(n.value)}r=Jr(r)}function t(){return null}return t}function Js(r,e){for(;r!==null;){let t=Xr(r,e);if(t)return t.get?D(t.get):null;r=Jr(r)}return null}function Xs(r){if(!r)return!1;try{return U(r,""),!0}catch{return!1}}var Fr=N(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Jn=N(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","filter","font","g","glyph","glyphref","hkern","image","line","lineargradient","marker","mask","metadata","mpath","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Xn=N(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),Zs=N(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),Zn=N(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),Qs=N(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","mprescripts","none"]),Hr=N(["#text"]),Br=N(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),Qn=N(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dominant-baseline","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","pointer-events","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-orientation","text-rendering","textlength","type","u1","u2","unicode","values","vector-effect","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),Vr=N(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),tn=N(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),ea=I(/{{[\w\W]*|^[\w\W]*}}/g),ta=I(/<%[\w\W]*|^[\w\W]*%>/g),na=I(/\${[\w\W]*/g),jr=I(/{{|}}|\${|<%|%>/),ia=I(/[^\t\n\f\r ]/),zr=I(/\u0000/g),ra=I(/^data-[\-\w.\u00B7-\uFFFF]+$/),oa=I(/^aria-[\-\w]+$/),qr=I(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),sa=I(/^(?:\w+script|data):/i),aa=I(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),la=I(/^html$/i),ca=I(/^[a-z][.\w]*(-[.\w]+)+$/i),ei=I(/<[/\w!]/g),ua=I(/<[/\w]/g),da=I(/<[/\w]|^-?>|--!?>|<!-$/g),pa=I(/<\/no(script|embed|frames)/i),Gr=I(/\/>/i),fa=I(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i),ha=I(/^[\r\n\t ]+/),R={element:1,text:3,processingInstruction:7,comment:8,document:9,documentFragment:11},ma=N($({},["style","script","xmp","iframe","noembed","noframes","plaintext","noscript"])),ga=N($({},["textarea","title"])),va=N($({},["area","base","basefont","bgsound","br","col","embed","frame","hr","img","input","keygen","link","meta","param","source","track","wbr"])),ba=function(){return typeof window>"u"?null:window},ya=function(e,t){if(typeof e!="object"||typeof e.createPolicy!="function")return null;let n=null,i="data-tt-policy-suffix";t&&t.hasAttribute(i)&&(n=t.getAttribute(i));let s="dompurify"+(n?"#"+n:"");try{return e.createPolicy(s,{createHTML(l){return l},createScriptURL(l){return l}})}catch{return console.warn("TrustedTypes policy "+s+" could not be created."),null}},Kr=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},Ee=function(e,t,n,i){return j(e,t)&&Je(e[t])?$(i.base?bt(i.base):{},e[t],i.transform):n},ti=function(e,t,n){let i=j(e,t)?e[t]:void 0;return i&&typeof i=="object"?rn(i):n};function Qr(){let r=arguments.length>0&&arguments[0]!==void 0?arguments[0]:ba(),e=h=>Qr(h);if(e.version="3.5.1",e.removed=[],!r||!r.document||r.document.nodeType!==R.document||!r.Element)return e.isSupported=!1,e;let t=r.document,n=t,i=n.currentScript,s=r.HTMLTemplateElement,l=r.Node,p=r.Element,u=r.NodeFilter,y=r.DOMParser,g=r.MutationObserver,v=r.trustedTypes,E=p.prototype,w=J(E,"remove"),T=J(E,"removeChild"),x=J(E,"removeAttributeNode"),K=J(E,"nextSibling"),P=J(E,"childNodes"),F=J(E,"parentNode"),fe=J(E,"shadowRoot"),Xe=J(E,"attributes"),Ze=l&&l.prototype?J(l.prototype,"nodeType"):null,Le=l&&l.prototype?J(l.prototype,"nodeName"):null,si=l&&l.prototype?J(l.prototype,"ownerDocument"):null,z=function(o){return Ze?Ze(o):o.nodeType},se=function(o){return Le?Le(o):o.nodeName},ai=Js(E,"namespaceURI"),wt=function(o){return ai?ai(o):o.namespaceURI},ro=function(o){return z(o)===R.element?Xe(o):null};if(typeof s=="function"){let h=t.createElement("template");h.content&&h.content.ownerDocument&&(t=h.content.ownerDocument)}let Y,Se="",an,li=!1,Qe=0,ci=function(){if(Qe>0)throw oe('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},et=function(o){ci(),Qe++;try{return Y.createHTML(o)}finally{Qe--}},ui=function(o){return Y&&hn?et(o):o},oo=function(o){ci(),Qe++;try{return Y.createScriptURL(o)}finally{Qe--}},so=function(){return li||(an=ya(v,i),li=!0),an},Et=t,ln=Et.implementation,ao=Et.createNodeIterator,lo=Et.createDocumentFragment,co=Et.getElementsByTagName,uo=n.importNode,L=Kr();e.isSupported=typeof Yr=="function"&&typeof F=="function"&&ln&&ln.createHTMLDocument!==void 0;let po=ea,fo=ta,ho=na,mo=ra,go=oa,vo=sa,bo=aa,yo=ca,di=qr,C=null,cn=$({},[...Fr,...Jn,...Xn,...Zn,...Hr]),O=null,un=$({},[...Br,...Qn,...Vr,...tn]),Q=null,tt=null,pi=null,he=Object.seal(Ae(null,{tagCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeCheck:{writable:!0,configurable:!1,enumerable:!0,value:null}})),fi=!0,dn=!0,hi=!1,pn=!0,ae=!1,Te=!0,_e=!1,At=!1,St=null,Tt=null,fn=!1,Ue=!1,_t=!1,hn=!1,mi=!0,gi=!1,vi="user-content-",mn=!0,gn=!1,le=null,$e=null,Ne=!1,xe=null,bi=$({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]),yi=null,wi=$({},["audio","video","img","source","image","track"]),Ei=null,Ai=$({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),$t="http://www.w3.org/1998/Math/MathML",xt="http://www.w3.org/2000/svg",X="http://www.w3.org/1999/xhtml",We=X,vn=!1,Si=null,wo=$({},[$t,xt,X],Kn),Eo=N($({},["mi","mo","mn","ms","mtext"])),bn=null,Ao=N($({},["annotation-xml"])),yn=null,So=N(Ae(null)),To=$({},["title","style","font","a","script"]),Fe=null,_o=["application/xhtml+xml","text/html"],$o="text/html",M=null,nt=null,kt=null,xo=t.createElement("form"),Ti=function(o){return o instanceof RegExp||o instanceof Function},Rt=function(){let o=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};(!o||typeof o!="object")&&(o={}),o=rn(o),Fe=_o.indexOf(o.PARSER_MEDIA_TYPE)===-1?$o:o.PARSER_MEDIA_TYPE,M=Fe==="application/xhtml+xml"?Kn:pe,C=Ee(o,"ALLOWED_TAGS",cn,{transform:M}),O=Ee(o,"ALLOWED_ATTR",un,{transform:M}),Si=Ee(o,"ALLOWED_NAMESPACES",wo,{transform:Kn}),Ei=Ee(o,"ADD_URI_SAFE_ATTR",Ai,{transform:M,base:Ai}),yi=Ee(o,"ADD_DATA_URI_TAGS",wi,{transform:M,base:wi}),xe=Ee(o,"FORBID_CONTENTS",bi,{transform:M}),tt=Ee(o,"FORBID_TAGS",Ae(null),{transform:M}),pi=Ee(o,"FORBID_ATTR",Ae(null),{transform:M}),Ne=j(o,"USE_PROFILES")?o.USE_PROFILES&&typeof o.USE_PROFILES=="object"?rn(o.USE_PROFILES):o.USE_PROFILES:!1,fi=o.ALLOW_ARIA_ATTR!==!1,dn=o.ALLOW_DATA_ATTR!==!1,hi=o.ALLOW_UNKNOWN_PROTOCOLS||!1,pn=o.ALLOW_SELF_CLOSE_IN_ATTR!==!1,ae=o.SAFE_FOR_TEMPLATES||!1,Te=o.SAFE_FOR_XML!==!1,_e=o.WHOLE_DOCUMENT||!1,Ue=o.RETURN_DOM||!1,_t=o.RETURN_DOM_FRAGMENT||!1,hn=o.RETURN_TRUSTED_TYPE||!1,fn=o.FORCE_BODY||!1,mi=o.SANITIZE_DOM!==!1,gi=o.SANITIZE_NAMED_PROPS||!1,mn=o.KEEP_CONTENT!==!1,gn=o.IN_PLACE||!1,di=Xs(o.ALLOWED_URI_REGEXP)?o.ALLOWED_URI_REGEXP:qr,We=typeof o.NAMESPACE=="string"?o.NAMESPACE:X,bn=ti(o,"MATHML_TEXT_INTEGRATION_POINTS",Eo),yn=ti(o,"HTML_INTEGRATION_POINTS",Ao);let a=ti(o,"CUSTOM_ELEMENT_HANDLING",So);if(Q=Ae(null),j(a,"tagNameCheck")&&Ti(a.tagNameCheck)&&(Q.tagNameCheck=a.tagNameCheck),j(a,"attributeNameCheck")&&Ti(a.attributeNameCheck)&&(Q.attributeNameCheck=a.attributeNameCheck),j(a,"allowCustomizedBuiltInElements")&&typeof a.allowCustomizedBuiltInElements=="boolean"&&(Q.allowCustomizedBuiltInElements=a.allowCustomizedBuiltInElements),I(Q),ae&&(dn=!1),_t&&(Ue=!0),Ne&&((j(o,"ALLOWED_TAGS")||j(o,"ALLOWED_ATTR"))&&typeof console<"u"&&typeof console.warn=="function"&&console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."),C=$({},Hr),O=Ae(null),Ne.html===!0&&($(C,Fr),$(O,Br)),Ne.svg===!0&&($(C,Jn),$(O,Qn),$(O,tn)),Ne.svgFilters===!0&&($(C,Xn),$(O,Qn),$(O,tn)),Ne.mathMl===!0&&($(C,Zn),$(O,Vr),$(O,tn))),he.tagCheck=null,he.attributeCheck=null,j(o,"ADD_TAGS")&&(typeof o.ADD_TAGS=="function"?he.tagCheck=o.ADD_TAGS:Je(o.ADD_TAGS)&&(C===cn&&(C=bt(C)),$(C,o.ADD_TAGS,M))),j(o,"ADD_ATTR")&&(typeof o.ADD_ATTR=="function"?he.attributeCheck=o.ADD_ATTR:Je(o.ADD_ATTR)&&(O===un&&(O=bt(O)),$(O,o.ADD_ATTR,M))),j(o,"ADD_FORBID_CONTENTS")&&Je(o.ADD_FORBID_CONTENTS)&&(xe===bi&&(xe=bt(xe)),$(xe,o.ADD_FORBID_CONTENTS,M)),mn&&(C["#text"]=!0),_e&&$(C,["html","head","body"]),C.table&&(C.tbody=!0,delete tt.tbody),o.TRUSTED_TYPES_POLICY){if(typeof o.TRUSTED_TYPES_POLICY.createHTML!="function")throw oe('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof o.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw oe('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');let c=Y;Y=o.TRUSTED_TYPES_POLICY;try{Se=et("")}catch(d){throw Y=c,d}}else o.TRUSTED_TYPES_POLICY===null?(Y=void 0,Se=""):(Y===void 0&&(Y=so()),Y&&typeof Se=="string"&&(Se=et("")));nt=N(o)},_i=$({},[...Jn,...Xn,...Zs]),$i=$({},[...Zn,...Qs]),ko=function(o,a,c){return a===X?o==="svg":a===$t?o==="svg"&&(c==="annotation-xml"||bn[c]):!!_i[o]},Ro=function(o,a,c){return a===X?o==="math":a===xt?o==="math"&&yn[c]:!!$i[o]},Do=function(o,a,c){return a===xt&&!yn[c]||a===$t&&!bn[c]?!1:!$i[o]&&(To[o]||!_i[o])},Po=function(o){let a=wt(o),c=pe(se(o)),d=F(o),b=We,A="template";return d&&z(d)===R.element&&(b=wt(d),A=pe(se(d))),Si[a]?a===xt?ko(c,b,A):a===$t?Ro(c,b,A):a===X?Do(c,b,A):Fe==="application/xhtml+xml":!1},me=function(o){ht(e.removed,{element:o}),Di(o);try{F(o).removeChild(o)}catch{if(w(o),!F(o))throw oe("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place")}},xi=function(o,a,c){try{x(o,a)}catch{try{o.removeAttribute(c)}catch{}}},Co=function(o){it(o);let a=P(o);a&&q(Mr(a),c=>{try{T(o,c)}catch{}}),z(o)===R.element&&wn(o,!1)},He=function(o,a,c){if(!c)try{c=a.getAttributeNode(o)}catch{c=null}if(ht(e.removed,{attribute:c||null,from:a}),c)xi(a,c,o);else try{a.removeAttribute(o)}catch{}if(o==="is")if(Ue||_t)try{me(a)}catch{}else try{a.setAttribute(o,"")}catch{}},wn=function(o,a){let c=Xe(o);if(c)for(let d=c.length-1;d>=0;--d){let b=c[d],A=b&&b.name;typeof A=="string"&&!(a&&O[M(A)])&&xi(o,b,A)}},En=function(o,a){let c=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1,d=[o];for(;d.length>0;){let b=d.pop();if(a(b)===!1)continue;if(c&&z(b)===R.element){let S=fe(b);Be(S)&&d.push(S)}let A=P(b);if(A)for(let S=A.length-1;S>=0;--S)d.push(A[S])}},it=function(o){En(o,a=>{z(a)===R.element&&wn(a,!0)})},An=function(o){let a=[];return En(o,c=>{a.push(c)},!0),a},Oo=function(o){let a=null;return g&&q(o,c=>{z(c)===R.element&&M(se(c))==="selectedcontent"&&(a=a||new g(()=>{}),a.observe(c,{childList:!0}))}),a},Io=function(o){q(o.takeRecords(),a=>{q(a.addedNodes,it),q(a.removedNodes,it)}),o.disconnect()},Mo=function(o,a){let c=qn();q(An(o),d=>{z(d)===R.element&&Gn(c,d)}),q(a,d=>{z(d)===R.element&&!mt(c,d)&&wn(d,!0)})},ki=function(o,a){let c=!1;return q(e.removed,d=>{d.element&&(c=c||d.element===o,it(d.element))}),Mo(o,a),c},Sn=function(o,a){Co(o),ki(o,a)},Ri=8,Lo=function(o,a){let c=le,d=null,b=()=>(d||(d=qn(),q(a,A=>{Gn(d,A)})),d);for(let A=0;;A++){let S=An(o),k=[o],ce=!1;if(q(S,te=>{z(te)===R.documentFragment?ht(k,te):!ce&&!mt(c,te)&&(ce=mt(b(),te))}),!ce)return;if(A>=Ri)throw oe("the tree kept changing during in-place sanitization; refusing to return it");q(k,(te,ne)=>{Uo(te,ne>0,o,b())})}},Uo=function(o,a,c,d){let b=Dt(o),A;for(;A=b.nextNode();)!mt(d,A)||mt(le,A)||(a&&ee(L.uponSanitizeShadowNode,A,null),$n(A,c))},No=function(o){if(!le)return;Gn(le,o);let a=Lr($e,o);if(a!==void 0){if(a>=Ri)throw oe("the tree kept changing during in-place sanitization; refusing to return it");Ur($e,o,a+1)}},Di=function(o){le&&(Hs(le,o),Lr($e,o)===void 0&&Ur($e,o,0))},Pi=function(o,a){return Te?o==="patchsrc"?!0:o==="for"&&a!=="label"&&a!=="output":!1},Wo=function(o){Te&&En(o,a=>{let c=z(a);if(c===R.processingInstruction||c===R.comment&&U(ua,a.data)){try{w(a)}catch{}return!1}if(c===R.element){let d=a,b=M(se(a));try{d.hasAttribute&&d.hasAttribute("patchsrc")&&d.removeAttribute("patchsrc"),d.hasAttribute&&d.hasAttribute("for")&&Pi("for",b)&&d.removeAttribute("for")}catch{}}return!0})},Ci=function(o){let a=null,c=null;if(fn)o="<remove></remove>"+o;else{let A=Vs(o,ha);c=A&&A[0]}Fe==="application/xhtml+xml"&&We===X&&(o='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+o+"</body></html>");let d=Y?et(o):o;if(We===X)try{a=new y().parseFromString(d,Fe)}catch{}if(!a||!a.documentElement){a=ln.createDocument(We,"template",null);try{a.documentElement.innerHTML=vn?Se:d}catch{}}let b=a.body||a.documentElement;return o&&c&&b.insertBefore(t.createTextNode(c),b.childNodes[0]||null),We===X?co.call(a,_e?"html":"body")[0]:_e?a.documentElement:b},Dt=function(o){let a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1,c=si?si(o):o.ownerDocument;return ao.call(c||o,o,(a?0:u.SHOW_ELEMENT)|u.SHOW_COMMENT|u.SHOW_TEXT|u.SHOW_PROCESSING_INSTRUCTION|u.SHOW_CDATA_SECTION,null)},Pt=function(o){return o=gt(o,po," "),o=gt(o,fo," "),o=gt(o,ho," "),o},Tn=function(o){var a;_n(o);let c=(a=o.querySelectorAll)===null||a===void 0?void 0:a.call(o,"template");c&&q(c,d=>{Be(d.content)&&Tn(d.content)})},Fo="table,tbody,thead,tfoot,tr,colgroup",Ho=$({},["caption","colgroup","col","thead","tbody","tfoot","tr","td","th","style","script","template"]),Bo=function(o){var a;if(Fe==="application/xhtml+xml")return;let c=(a=o.querySelectorAll)===null||a===void 0?void 0:a.call(o,Fo);!c||c.length===0||q(c,d=>{q(Mr(P(d)),b=>{let A=z(b);if(!(A===R.text?U(ia,b.data):A===R.element&&!Ho[pe(se(b))]))return;let S=d;for(;S&&pe(se(S))!=="table";)S=S===o?null:F(S);let k=S&&S!==o?F(S):null;if(k)try{k.insertBefore(b,S)}catch{}})})},_n=function(o){Bo(o),o.normalize();let a=Dt(o,!0),c=null,d=a.nextNode();for(;d;){let b=d.data;if(U(zr,b)&&(b=gt(b,zr,""),d.data=b),U(jr,b)&&(b=Pt(b),d.data=b),b&&z(d)===R.text){if(c){let A=c.data,S=A[A.length-1]+b[0];U(jr,S)&&(c.data=Pt(A+b[0]))}c=d}d=a.nextNode()}},Ct=function(o){let a=Le?Le(o):null;return typeof a!="string"||M(a)!=="form"?!1:typeof o.nodeName!="string"||typeof o.textContent!="string"||typeof o.removeChild!="function"||o.attributes!==Xe(o)||typeof o.removeAttribute!="function"||typeof o.removeAttributeNode!="function"||typeof o.getAttributeNode!="function"||typeof o.setAttribute!="function"||typeof o.namespaceURI!="string"||typeof o.insertBefore!="function"||typeof o.hasChildNodes!="function"||o.nodeType!==Ze(o)||o.childNodes!==P(o)},Oi=function(o){if(!Ze||typeof o!="object"||o===null)return null;try{let a=Ze(o);return typeof a=="number"?a:null}catch{return null}},Be=function(o){return Oi(o)===R.documentFragment},rt=function(o){return Oi(o)!==null};function ee(h,o,a){h.length!==0&&q(h,c=>{c.call(e,o,a,nt)})}let Vo=function(o,a){let c=!!va[a],d=!!ma[a];return!c&&!d&&!ga[a]||wt(o)!==X?!1:c?o.hasChildNodes():rt(o.firstElementChild)?!0:d&&typeof o.textContent=="string"&&U(ei,o.textContent)},jo=function(o,a,c,d){return!!(Te&&c===R.element&&!(a==="body"&&F(o)===d)&&o.hasChildNodes()&&!rt(o.firstElementChild)&&U(ei,o.textContent)&&U(ei,o.innerHTML)||Te&&c===R.element&&Vo(o,a)||c===R.processingInstruction||Te&&c===R.comment&&U(da,o.data))},Ot=function(o,a){if(o instanceof RegExp)return U(o,a);if(o instanceof Function){for(var c=arguments.length,d=new Array(c>2?c-2:0),b=2;b<c;b++)d[b-2]=arguments[b];return!!o(a,...d)}return!1},zo=function(o,a,c){if(!tt[a]&&Li(a)&&Ot(Q.tagNameCheck,a))return!1;if(mn&&!xe[a]&&!xe[pe(a)]){let d=F(o),b=P(o);if(b&&d&&o!==c){let A=b.length;for(let S=A-1;S>=0;--S)d.insertBefore(b[S],K(o))}}return me(o),!0},Ii=function(o,a,c,d){return o.length===0?a:a===c||a===d?bt(a):a},ot=function(o,a){return o===a||F(o)!==null?!1:(gn&&it(o),Di(o),!0)},qo=function(o,a){if(No(o),ee(L.beforeSanitizeElements,o,null),ot(o,a))return!0;if(Ct(o))return me(o),!0;let c=M(se(o)),d=z(o);if(C=Ii(L.uponSanitizeElement,C,cn,St),ee(L.uponSanitizeElement,o,{tagName:c,allowedTags:C}),ot(o,a))return!0;if(jo(o,c,d,a))return me(o),!0;if((tt[c]||!(he.tagCheck instanceof Function&&he.tagCheck(c))&&!C[c])&&zo(o,c,a))return!0;if(d===R.element&&!Po(o)||(c==="noscript"||c==="noembed"||c==="noframes")&&U(pa,o.innerHTML))return me(o),!0;if(ae&&d===R.text){let b=o.textContent,A=Pt(b);b!==A&&(ht(e.removed,{element:o.cloneNode()}),o.textContent=A)}return ee(L.afterSanitizeElements,o,null),ot(o,a)},Mi=function(o,a,c){if(pi[a]||Pi(a,o)||mi&&(a==="id"||a==="name")&&(c in t||c in xo))return!1;let d=O[a]||he.attributeCheck instanceof Function&&he.attributeCheck(a,o);if(dn&&U(mo,a)||fi&&U(go,a))return!0;if(!d)return Li(o)&&Ot(Q.tagNameCheck,o)&&Ot(Q.attributeNameCheck,a,o)||a==="is"&&Q.allowCustomizedBuiltInElements&&Ot(Q.tagNameCheck,c);if(Ei[a])return!0;let b=gt(c,bo,"");return U(di,b)||(a==="src"||a==="xlink:href"||a==="href")&&o!=="script"&&Yn(c,"data:")===0&&yi[o]||hi&&!U(vo,b)?!0:!c},Go=$({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),Li=function(o){return!Go[pe(o)]&&U(yo,o)},Ko=function(o,a,c,d){if(Y&&typeof v=="object"&&typeof v.getAttributeType=="function"&&!c)switch(v.getAttributeType(o,a)){case"TrustedHTML":return et(d);case"TrustedScriptURL":return oo(d)}return d},Yo=function(o,a,c,d){try{return c?o.setAttributeNS(c,a,d):o.setAttribute(a,d),Ct(o)?(me(o),!1):!0}catch{return He(a,o),!1}},Ui=function(o,a){return Te&&U(fa,a)?!0:pe(o)==="attributename"&&Yn(a,"href")!==-1},Jo=function(o,a){if(ee(L.beforeSanitizeAttributes,o,null),ot(o,a))return;let c=ro(o);if(!c||Ct(o))return;O=Ii(L.uponSanitizeAttribute,O,un,Tt);let d={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:O,forceKeepAttr:void 0},b=c.length,A=M(se(o));for(;b--;){let S=c[b];if(!S)continue;let k=S.name,ce=S.namespaceURI,te=S.value,ne=M(k),ke=te,H=k==="value"?ke:js(ke),B=!1;if(d.attrName=ne,d.attrValue=H,d.keepAttr=!0,d.forceKeepAttr=void 0,ee(L.uponSanitizeAttribute,o,d),H=d.attrValue,gi&&(ne==="id"||ne==="name")&&Yn(H,vi)!==0&&(He(k,o,S),H=vi+H,B=!0),Ui(k,H)){He(k,o,S);continue}if(!d.forceKeepAttr){if(!d.keepAttr){He(k,o,S);continue}if(!pn&&U(Gr,H)){He(k,o,S);continue}if(ae&&(H=Pt(H)),!Mi(A,ne,H)){He(k,o,S);continue}H=Ko(A,ne,ce,H),H!==ke&&Yo(o,k,ce,H)&&B&&Ir(e.removed)}}ee(L.afterSanitizeAttributes,o,null),ot(o,a)},$n=function(o,a){qo(o,a),Jo(o,a),Be(o.content)&&xn(o.content)},xn=function(o){let a=null,c=Dt(o);for(ee(L.beforeSanitizeShadowDOM,o,null);a=c.nextNode();)if(ee(L.uponSanitizeShadowNode,a,null),$n(a,o),z(a)===R.element){let d=fe(a);Be(d)&&(kn(d),xn(d))}ae&&_n(o),ee(L.afterSanitizeShadowDOM,o,null)},kn=function(o){let a=[{node:o,shadow:null}];for(;a.length>0;){let c=a.pop();if(c.shadow){xn(c.shadow);continue}let d=c.node,b=z(d)===R.element,A=P(d);if(A)for(let S=A.length-1;S>=0;--S)a.push({node:A[S],shadow:null});if(b){let S=Le?Le(d):null;if(typeof S=="string"&&M(S)==="template"){let k=d.content;Be(k)&&a.push({node:k,shadow:null})}}if(b){let S=fe(d);Be(S)&&a.push({node:null,shadow:S},{node:S,shadow:null})}}},Xo=function(o){let a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},c=null,d=null,b=null,A=null;if(vn=!o,vn&&(o="<!-->"),typeof o!="string"&&!rt(o)&&(o=Ys(o),typeof o!="string"))throw oe("dirty is not a string, aborting");if(!e.isSupported)return o;At?(C=St,O=Tt):Rt(a),kt=nt,e.removed=[];let S=gn&&typeof o!="string"&&rt(o),k=[],ce=le,te=$e;if(S){Wo(o),k=An(o);let B=se(o);if(typeof B=="string"){let st=M(B);if(!C[st]||tt[st])throw Sn(o,k),oe("root node is forbidden and cannot be sanitized in-place")}if(Ct(o))throw Sn(o,k),oe("root node is clobbered and cannot be sanitized in-place");le=qn(),$e=Bs()}else if(rt(o)){c=Ci("<!---->");let B=c.ownerDocument;d=B.importNode(o,!0);let st=d.nodeType===R.element&&wt(d)===X;st&&B.body&&d.nodeName==="BODY"?(B.documentElement.replaceChild(d,B.body),c=d):st&&d.nodeName==="HTML"?(B.replaceChild(d,B.documentElement),c=d):c.appendChild(d),kn(c)}else{if(!Ue&&!ae&&!_e&&o.indexOf("<")===-1)return ui(o);if(c=Ci(o),!c)return Ue?null:hn?Se:""}c&&fn&&me(c.firstChild);let ne=S?o:c,ke=null;try{S&&(ke=Oo(k),kn(o));let B=Dt(ne);for(;b=B.nextNode();)$n(b,ne);S&&Lo(o,k)}catch(B){throw S&&Sn(o,k),B}finally{ke&&Io(ke),le=ce,$e=te}if(S){if(ki(o,k))throw oe("a node selected for removal could not be safely returned; refusing to sanitize in place");return ae&&Tn(o),o}if(Ue){if(ae&&Tn(c),_t)for(A=lo.call(c.ownerDocument);c.firstChild;)A.appendChild(c.firstChild);else A=c;return(O.shadowroot||O.shadowrootmode)&&(A=uo.call(n,A,!0)),A}ae&&_n(c);let H=_e?c.outerHTML:c.innerHTML;return _e&&C["!doctype"]&&c.ownerDocument&&c.ownerDocument.doctype&&c.ownerDocument.doctype.name&&U(la,c.ownerDocument.doctype.name)&&(H="<!DOCTYPE "+c.ownerDocument.doctype.name+`>
`+H),ui(H)};return e.sanitize=function(h){let o=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=kt,c=C,d=O,b=e.removed;kt=null;try{return Xo(h,o)}finally{kt=a,a&&(At||Rt(a),C=c,O=d,e.removed=b)}},e.setConfig=function(){let h=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};Rt(h),At=!0,St=C,Tt=O},e.clearConfig=function(){nt=null,At=!1,St=null,Tt=null,Y=an,Se=""},e.isValidAttribute=function(h,o,a){nt||Rt({});let c=M(h),d=M(o);return typeof a=="string"&&(Ui(o,a)||!pn&&U(Gr,a))?!1:Mi(c,d,a)},e.addHook=function(h,o){typeof o=="function"&&j(L,h)&&ht(L[h],o)},e.removeHook=function(h,o){if(j(L,h)){if(o!==void 0){let a=Ws(L[h],o);return a===-1?void 0:Fs(L[h],a,1)[0]}return Ir(L[h])}},e.removeHooks=function(h){j(L,h)&&(L[h]=[])},e.removeAllHooks=function(){L=Kr()},e}var ri=Qr();var yt=class extends ve{constructor(e){if(super(e),this.it=m,e.type!==Z.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===m||e==null)return this._t=void 0,this.it=e;if(e===V)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};yt.directiveName="unsafeHTML",yt.resultType=1;var eo=je(yt);var wa="a abbr address article aside b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var".split(" "),Ea="href src alt title width height colspan rowspan scope lang dir start target align valign bgcolor border cellpadding cellspacing datetime open".split(" ");ri.addHook("afterSanitizeAttributes",r=>{r.nodeName==="A"&&r.setAttribute("rel","noopener")});function Aa(r){return ri.sanitize(r,{ALLOWED_TAGS:wa,ALLOWED_ATTR:Ea,ALLOW_DATA_ATTR:!1,ALLOW_ARIA_ATTR:!1})}function to(r,e){return f`${eo(Aa(ur(r,e)))}`}var no=ie`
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
`;var on="otpCode",oi="back:",sn=class extends re{static styles=[we,no];static properties={instanceId:{attribute:"instance-id"}};#n=null;#o=null;#r=null;#e=0;#t=null;#i=qt(null);#s={};#c={};#f={};#u=null;#a=null;#d=null;#h=!1;#g=!1;#m=!1;#l=null;#p=!1;#b=!1;constructor(){super(),this.instanceId=null}get currentStep(){return this.#t}get loaded(){return this.#t!==null}restartsOn(e){return e.has("instanceId")||super.restartsOn(e)}async refresh(){let e=this.#n;if(e===null)return;this.#y();let t=this.#o=new AbortController;try{let n=await e.api.currentStep(e.instanceId,t.signal);t.signal.aborted||(this.#a=null,this.#m=!1,this.#g&&=n.status==="running",this.#E(e,n))}catch(n){if(t.signal.aborted)return;let i=W.from(n);this.#m=this.#g&&(i.status===403||i.status===404),this.#m?(this.#g=!1,this.#v(),this.requestUpdate(),this.#p&&(this.#p=!1,this.moveFocus("h2"))):this.#a=this.errorText(i),this.requestUpdate()}}focus(e){this.renderRoot.querySelector("h2")?.focus(e)}forget(){this.#v(),this.#m=!1}start(){this.stop();let e=this.instanceId??"";this.#t!==null&&this.#t.instanceId!==e&&this.#v(),this.#a=null,this.#d=null,this.#g=!1,this.#m=!1;let t=this.connect();e===""||t===null||(this.#n={instanceId:e,api:t},this.#p=this.#b,this.#b=!1,this.refresh())}stop(){this.#n=null,this.#y(),this.#e=0,this.#p=!1;for(let[e,t]of Object.entries(this.#c))t.status==="checking"&&delete this.#c[e]}#y(){this.#o?.abort(),this.#o=null,this.#r!==null&&(clearTimeout(this.#r),this.#r=null)}#v(){this.#t=null,this.#i=qt(null),this.#s={},this.#c={},this.#f={},this.#u=null,this.#h=!1}#E(e,t){let n=this.#t,i=n?.step!==t.step||n.status!==t.status;if(i&&(this.#v(),this.#i=qt(t.ui),this.#s=lr(this.#i.fields,t.context)),this.#t=t,this.#A(t),this.requestUpdate(),t.interactive&&this.#u===null&&this.#T(e,t),!i){this.#p&&=t.status==="running";return}this.#p&&t.status!=="running"&&(this.#p=!1,this.moveFocus("h2")),this.#S("wf-step-change",t),t.finished&&this.#S("wf-finished",t)}#A(e){if(e.status!=="running"){this.#e=0;return}this.#e||=Date.now(),this.#h=Date.now()-this.#e>=12e4,this.#h?this.#e=0:this.#r=setTimeout(()=>{this.refresh()},800)}async#T(e,t){let n=this.#i.template;if(!(n===null||this.#o===null))try{let{body:i}=await e.api.template(n,this.#o.signal);this.#n===e&&this.#t===t&&(this.#u=to(i,t.context),this.requestUpdate())}catch{}}#S(e,t){this.emit(e,{instanceId:t.instanceId,step:t.step,status:t.status,finished:t.finished})}get#w(){return this.#d!==null||Object.values(this.#c).some(e=>e.status==="checking")}async send(e){let t=this.#n,n=this.#t;if(t===null||n===null||this.#w)return;let i=this.#$(t,n,e);this.#f={},await this.#x(t,e,async()=>{let s=cr(this.#i.fields,this.#s);await t.api.sendEvent(t.instanceId,e,s,i),this.#l=null})}#$(e,t,n){let{instanceId:i}=e,s=this.#l,p=s?.instanceId===i&&s.step===t.step&&s.event===n?s.key:fr();return this.#l={instanceId:i,step:t.step,event:n,key:p},p}async back(){let e=this.#n,t=this.#t;if(e!==null&&t?.canGoBack&&!this.#w){let n=this.#$(e,t,oi);await this.#x(e,oi,async()=>{let{id:i}=await e.api.back(e.instanceId,n);this.#l=null,i!==e.instanceId&&this.instanceId===e.instanceId&&(this.#b=!0,this.setAttribute("instance-id",i),await this.updateComplete)})}}async#x(e,t,n){this.#d=t,this.#a=null,this.requestUpdate();try{await n()}catch(s){let l=W.from(s);l.code!=="network"&&(this.#l=null),this.#n===e&&(this.#d=null,this.#k(l));return}if(this.#n!==e){this.#n?.instanceId===e.instanceId&&this.refresh();return}this.#p=!0,this.#g=!0;let i=this.#t;await this.refresh(),this.#n===e&&(this.#d=null,this.#a!==null&&this.#t===i&&this.#v(),this.requestUpdate())}#k(e){let t={};for(let{name:n}of this.#i.fields){let i=e.fields[n]?.[0];typeof i=="string"&&i!==""&&(t[n]=i)}e.code==="input_rejected"&&Object.keys(t).length>0?(this.#f=t,t[on]!==void 0&&(this.#s[on]=""),this.requestUpdate(),this.moveFocus('[aria-invalid="true"]')):(this.#a=this.errorText(e),this.requestUpdate())}#R(){this.#a=null,this.requestUpdate(),this.#l!==null&&this.#l.step===this.#t?.step?this.#l.event===oi?this.back():this.send(this.#l.event):(this.#p=!0,this.refresh())}async#D(e,t){let n=t.files?.[0],i=this.#t,s=this.#_;if(!n||!i||!s)return;let l={status:"checking",text:this.t("runner.file.checking")};this.#c[e.name]=l,this.requestUpdate();let p="",u;try{let y=await s(n,{handler:e.handler,instanceId:i.instanceId,step:i.step,field:e.name});"value"in y?(p=y.value,u={status:"done",text:this.t("runner.file.done",{name:n.name})}):u={status:"rejected",text:y.rejected}}catch{u={status:"rejected",text:this.t("runner.file.failed")}}this.#c[e.name]===l&&(this.#c[e.name]=u,this.#s[e.name]=p,u.status==="rejected"&&(t.value=""),this.requestUpdate())}get#_(){return this.settings.uploadFile}render(){let e=this.#t,t=e?`${this.#i.title||e.step}: ${this.t(`status.instance.${e.status}`)}`:this.#m?this.t("runner.sent.title"):"";return f`
      <div class="sr-only" aria-live="polite">${t}</div>
      ${this.#a===null?m:this.#P(this.#a)}
      ${e===null?this.#m?this.#C():this.#O():Hn(e)==="interactive"?this.#I(e):this.#W(e)}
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
        <span part="value" data-field=${e.name}>${this.#U(e,n)}</span>
      </div>`;let i=this.#c[e.name],s=i?.status==="rejected"?i.text:this.#f[e.name],l=e.type==="file"?this.#N(e,i):"",p=[l&&`${t}-hint`,s&&`${t}-error`].filter(Boolean).join(" "),u=e.label+(e.required?" *":""),y=f`
      ${l?f`<span class="hint" part="hint" id="${t}-hint">${l}</span>`:m}
      ${s?f`<span class="error" part="error" id="${t}-error" role="alert">${s}</span>`:m}
    `,g=s?"true":m,v=e.required?"true":m;if(e.type==="boolean")return f`<div class="field" part="field">
        <label class="check" part="field-label">
          <input
            type="checkbox"
            part="checkbox"
            data-field=${e.name}
            .checked=${Ie(this.#s[e.name]===!0)}
            aria-required=${v}
            aria-invalid=${g}
            aria-describedby=${p||m}
            @change=${w=>this.#s[e.name]=w.target.checked}
          />
          <span>${u}</span>
        </label>
        ${y}
      </div>`;let E=e.type==="file"?f`<input
            id=${t}
            type="file"
            part="input"
            data-field=${e.name}
            ?disabled=${this.#_===void 0||this.#w}
            aria-required=${v}
            aria-invalid=${g}
            aria-describedby=${p||m}
            @change=${w=>{this.#D(e,w.target)}}
          />`:f`<input
            id=${t}
            type="text"
            part="input"
            data-field=${e.name}
            .value=${Ie(String(this.#s[e.name]??""))}
            autocomplete=${e.name===on?"one-time-code":m}
            inputmode=${e.name===on?"numeric":m}
            aria-required=${v}
            aria-invalid=${g}
            aria-describedby=${p||m}
            @input=${w=>this.#s[e.name]=w.target.value}
          />`;return f`<div class="field" part="field">
      <label class="field-label" part="field-label" for=${t}>${u}</label>
      ${E}${y}
    </div>`}#U(e,t){let n=t.context[e.name],i=zt(e.options,n)??dr(n);return typeof i=="boolean"?this.t(i?"runner.yes":"runner.no"):i??this.t("runner.empty")}#N(e,t){return this.#_===void 0?this.t("runner.file.unavailable"):t!==void 0&&t.status!=="rejected"?t.text:this.#s[e.name]?this.t("runner.file.stored"):""}#W(e){return f`<section class="card" part="card" data-state=${Hn(e)}>
      <header part="head">
        <span class="label" part="status">${this.t(`status.instance.${e.status}`)}</span>
        <h2 id="title" part="title" tabindex="-1">${this.#i.title||e.step}</h2>
      </header>
      <p part="text">${this.t(pr(e,this.#h))}</p>
      ${e.finished?m:f`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                @click=${()=>{this.#p=!0,this.refresh()}}
              >
                ${this.t("runner.refresh")}
              </button>
            </div>`}
    </section>`}};var io="4.0.1";var $a=io;var xa={"wf-runner":sn,"wf-approval":Yt,"wf-approvals":Jt,"wf-overview":Qt};for(let[r,e]of Object.entries(xa))customElements.get(r)||customElements.define(r,e);export{$a as ELEMENTS_VERSION,Vn as MESSAGES_ELEMENTS_DE,W as WfApiError,Yt as WfApproval,Jt as WfApprovals,Qt as WfOverview,sn as WfRunner,ys as configureWorkflowElements};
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
