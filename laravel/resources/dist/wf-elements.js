var Mt=globalThis,It=Mt.ShadowRoot&&(Mt.ShadyCSS===void 0||Mt.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,kn=Symbol(),Ui=new WeakMap,at=class{constructor(e,t,n){if(this._$cssResult$=!0,n!==kn)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=t}get styleSheet(){let e=this.o,t=this.t;if(It&&e===void 0){let n=t!==void 0&&t.length===1;n&&(e=Ui.get(t)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&Ui.set(t,e))}return e}toString(){return this.cssText}},Ni=r=>new at(typeof r=="string"?r:r+"",void 0,kn),ie=(r,...e)=>{let t=r.length===1?r[0]:e.reduce((n,i,o)=>n+(l=>{if(l._$cssResult$===!0)return l.cssText;if(typeof l=="number")return l;throw Error("Value passed to 'css' function must be a 'css' function result: "+l+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(i)+r[o+1],r[0]);return new at(t,r,kn)},Fi=(r,e)=>{if(It)r.adoptedStyleSheets=e.map(t=>t instanceof CSSStyleSheet?t:t.styleSheet);else for(let t of e){let n=document.createElement("style"),i=Mt.litNonce;i!==void 0&&n.setAttribute("nonce",i),n.textContent=t.cssText,r.appendChild(n)}},Rn=It?r=>r:r=>r instanceof CSSStyleSheet?(e=>{let t="";for(let n of e.cssRules)t+=n.cssText;return Ni(t)})(r):r;var{is:Ks,defineProperty:Ys,getOwnPropertyDescriptor:Js,getOwnPropertyNames:Xs,getOwnPropertySymbols:Zs,getPrototypeOf:Qs}=Object,Lt=globalThis,Wi=Lt.trustedTypes,eo=Wi?Wi.emptyScript:"",to=Lt.reactiveElementPolyfillSupport,lt=(r,e)=>r,Pn={toAttribute(r,e){switch(e){case Boolean:r=r?eo:null;break;case Object:case Array:r=r==null?r:JSON.stringify(r)}return r},fromAttribute(r,e){let t=r;switch(e){case Boolean:t=r!==null;break;case Number:t=r===null?null:Number(r);break;case Object:case Array:try{t=JSON.parse(r)}catch{t=null}}return t}},Bi=(r,e)=>!Ks(r,e),Hi={attribute:!0,type:String,converter:Pn,reflect:!1,useDefault:!1,hasChanged:Bi};Symbol.metadata??=Symbol("metadata"),Lt.litPropertyMetadata??=new WeakMap;var ue=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,t=Hi){if(t.state&&(t.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((t=Object.create(t)).wrapped=!0),this.elementProperties.set(e,t),!t.noAccessor){let n=Symbol(),i=this.getPropertyDescriptor(e,n,t);i!==void 0&&Ys(this.prototype,e,i)}}static getPropertyDescriptor(e,t,n){let{get:i,set:o}=Js(this.prototype,e)??{get(){return this[t]},set(l){this[t]=l}};return{get:i,set(l){let p=i?.call(this);o?.call(this,l),this.requestUpdate(e,p,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??Hi}static _$Ei(){if(this.hasOwnProperty(lt("elementProperties")))return;let e=Qs(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(lt("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(lt("properties"))){let t=this.properties,n=[...Xs(t),...Zs(t)];for(let i of n)this.createProperty(i,t[i])}let e=this[Symbol.metadata];if(e!==null){let t=litPropertyMetadata.get(e);if(t!==void 0)for(let[n,i]of t)this.elementProperties.set(n,i)}this._$Eh=new Map;for(let[t,n]of this.elementProperties){let i=this._$Eu(t,n);i!==void 0&&this._$Eh.set(i,t)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let t=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let i of n)t.unshift(Rn(i))}else e!==void 0&&t.push(Rn(e));return t}static _$Eu(e,t){let n=t.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,t=this.constructor.elementProperties;for(let n of t.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return Fi(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,t,n){this._$AK(e,n)}_$ET(e,t){let n=this.constructor.elementProperties.get(e),i=this.constructor._$Eu(e,n);if(i!==void 0&&n.reflect===!0){let o=(n.converter?.toAttribute!==void 0?n.converter:Pn).toAttribute(t,n.type);this._$Em=e,o==null?this.removeAttribute(i):this.setAttribute(i,o),this._$Em=null}}_$AK(e,t){let n=this.constructor,i=n._$Eh.get(e);if(i!==void 0&&this._$Em!==i){let o=n.getPropertyOptions(i),l=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:Pn;this._$Em=i;let p=l.fromAttribute(t,o.type);this[i]=p??this._$Ej?.get(i)??p,this._$Em=null}}requestUpdate(e,t,n,i=!1,o){if(e!==void 0){let l=this.constructor;if(i===!1&&(o=this[e]),n??=l.getPropertyOptions(e),!((n.hasChanged??Bi)(o,t)||n.useDefault&&n.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(l._$Eu(e,n))))return;this.C(e,t,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,t,{useDefault:n,reflect:i,wrapped:o},l){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,l??t??this[e]),o!==!0||l!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(t=void 0),this._$AL.set(e,t)),i===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(t){Promise.reject(t)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[i,o]of this._$Ep)this[i]=o;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[i,o]of n){let{wrapped:l}=o,p=this[i];l!==!0||this._$AL.has(i)||p===void 0||this.C(i,void 0,o,p)}}let e=!1,t=this._$AL;try{e=this.shouldUpdate(t),e?(this.willUpdate(t),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(t)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(t)}willUpdate(e){}_$AE(e){this._$EO?.forEach(t=>t.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(t=>this._$ET(t,this[t])),this._$EM()}updated(e){}firstUpdated(e){}};ue.elementStyles=[],ue.shadowRootOptions={mode:"open"},ue[lt("elementProperties")]=new Map,ue[lt("finalized")]=new Map,to?.({ReactiveElement:ue}),(Lt.reactiveElementVersions??=[]).push("2.1.2");var On=globalThis,ji=r=>r,Ut=On.trustedTypes,zi=Ut?Ut.createPolicy("lit-html",{createHTML:r=>r}):void 0,Dn="$lit$",de=`lit$${Math.random().toFixed(9).slice(2)}$`,Mn="?"+de,no=`<${Mn}>`,Ce=document,ut=()=>Ce.createComment(""),dt=r=>r===null||typeof r!="object"&&typeof r!="function",In=Array.isArray,Ji=r=>In(r)||typeof r?.[Symbol.iterator]=="function",Cn=`[ 	
\f\r]`,ct=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,Vi=/-->/g,qi=/>/g,Re=RegExp(`>|${Cn}(?:([^\\s"'>=/]+)(${Cn}*=${Cn}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),Gi=/'/g,Ki=/"/g,Xi=/^(?:script|style|textarea|title)$/i,Ln=r=>(e,...t)=>({_$litType$:r,strings:e,values:t}),f=Ln(1),Un=Ln(2),Ra=Ln(3),j=Symbol.for("lit-noChange"),g=Symbol.for("lit-nothing"),Yi=new WeakMap,Pe=Ce.createTreeWalker(Ce,129);function Zi(r,e){if(!In(r)||!r.hasOwnProperty("raw"))throw Error("invalid template strings array");return zi!==void 0?zi.createHTML(e):e}var Qi=(r,e)=>{let t=r.length-1,n=[],i,o=e===2?"<svg>":e===3?"<math>":"",l=ct;for(let p=0;p<t;p++){let u=r[p],y,m,v=-1,E=0;for(;E<u.length&&(l.lastIndex=E,m=l.exec(u),m!==null);)E=l.lastIndex,l===ct?m[1]==="!--"?l=Vi:m[1]!==void 0?l=qi:m[2]!==void 0?(Xi.test(m[2])&&(i=RegExp("</"+m[2],"g")),l=Re):m[3]!==void 0&&(l=Re):l===Re?m[0]===">"?(l=i??ct,v=-1):m[1]===void 0?v=-2:(v=l.lastIndex-m[2].length,y=m[1],l=m[3]===void 0?Re:m[3]==='"'?Ki:Gi):l===Ki||l===Gi?l=Re:l===Vi||l===qi?l=ct:(l=Re,i=void 0);let w=l===Re&&r[p+1].startsWith("/>")?" ":"";o+=l===ct?u+no:v>=0?(n.push(y),u.slice(0,v)+Dn+u.slice(v)+de+w):u+de+(v===-2?p:w)}return[Zi(r,o+(r[t]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},pt=class r{constructor({strings:e,_$litType$:t},n){let i;this.parts=[];let o=0,l=0,p=e.length-1,u=this.parts,[y,m]=Qi(e,t);if(this.el=r.createElement(y,n),Pe.currentNode=this.el.content,t===2||t===3){let v=this.el.content.firstChild;v.replaceWith(...v.childNodes)}for(;(i=Pe.nextNode())!==null&&u.length<p;){if(i.nodeType===1){if(i.hasAttributes())for(let v of i.getAttributeNames())if(v.endsWith(Dn)){let E=m[l++],w=i.getAttribute(v).split(de),T=/([.?@])?(.*)/.exec(E);u.push({type:1,index:o,name:T[2],strings:w,ctor:T[1]==="."?Ft:T[1]==="?"?Wt:T[1]==="@"?Ht:De}),i.removeAttribute(v)}else v.startsWith(de)&&(u.push({type:6,index:o}),i.removeAttribute(v));if(Xi.test(i.tagName)){let v=i.textContent.split(de),E=v.length-1;if(E>0){i.textContent=Ut?Ut.emptyScript:"";for(let w=0;w<E;w++)i.append(v[w],ut()),Pe.nextNode(),u.push({type:2,index:++o});i.append(v[E],ut())}}}else if(i.nodeType===8)if(i.data===Mn)u.push({type:2,index:o});else{let v=-1;for(;(v=i.data.indexOf(de,v+1))!==-1;)u.push({type:7,index:o}),v+=de.length-1}o++}}static createElement(e,t){let n=Ce.createElement("template");return n.innerHTML=e,n}};function Oe(r,e,t=r,n){if(e===j)return e;let i=n!==void 0?t._$Co?.[n]:t._$Cl,o=dt(e)?void 0:e._$litDirective$;return i?.constructor!==o&&(i?._$AO?.(!1),o===void 0?i=void 0:(i=new o(r),i._$AT(r,t,n)),n!==void 0?(t._$Co??=[])[n]=i:t._$Cl=i),i!==void 0&&(e=Oe(r,i._$AS(r,e.values),i,n)),e}var Nt=class{constructor(e,t){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=t}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:t},parts:n}=this._$AD,i=(e?.creationScope??Ce).importNode(t,!0);Pe.currentNode=i;let o=Pe.nextNode(),l=0,p=0,u=n[0];for(;u!==void 0;){if(l===u.index){let y;u.type===2?y=new je(o,o.nextSibling,this,e):u.type===1?y=new u.ctor(o,u.name,u.strings,this,e):u.type===6&&(y=new Bt(o,this,e)),this._$AV.push(y),u=n[++p]}l!==u?.index&&(o=Pe.nextNode(),l++)}return Pe.currentNode=Ce,i}p(e){let t=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,t),t+=n.strings.length-2):n._$AI(e[t])),t++}},je=class r{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,t,n,i){this.type=2,this._$AH=g,this._$AN=void 0,this._$AA=e,this._$AB=t,this._$AM=n,this.options=i,this._$Cv=i?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,t=this._$AM;return t!==void 0&&e?.nodeType===11&&(e=t.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,t=this){e=Oe(this,e,t),dt(e)?e===g||e==null||e===""?(this._$AH!==g&&this._$AR(),this._$AH=g):e!==this._$AH&&e!==j&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):Ji(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==g&&dt(this._$AH)?this._$AA.nextSibling.data=e:this.T(Ce.createTextNode(e)),this._$AH=e}$(e){let{values:t,_$litType$:n}=e,i=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=pt.createElement(Zi(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===i)this._$AH.p(t);else{let o=new Nt(i,this),l=o.u(this.options);o.p(t),this.T(l),this._$AH=o}}_$AC(e){let t=Yi.get(e.strings);return t===void 0&&Yi.set(e.strings,t=new pt(e)),t}k(e){In(this._$AH)||(this._$AH=[],this._$AR());let t=this._$AH,n,i=0;for(let o of e)i===t.length?t.push(n=new r(this.O(ut()),this.O(ut()),this,this.options)):n=t[i],n._$AI(o),i++;i<t.length&&(this._$AR(n&&n._$AB.nextSibling,i),t.length=i)}_$AR(e=this._$AA.nextSibling,t){for(this._$AP?.(!1,!0,t);e!==this._$AB;){let n=ji(e).nextSibling;ji(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},De=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,t,n,i,o){this.type=1,this._$AH=g,this._$AN=void 0,this.element=e,this.name=t,this._$AM=i,this.options=o,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=g}_$AI(e,t=this,n,i){let o=this.strings,l=!1;if(o===void 0)e=Oe(this,e,t,0),l=!dt(e)||e!==this._$AH&&e!==j,l&&(this._$AH=e);else{let p=e,u,y;for(e=o[0],u=0;u<o.length-1;u++)y=Oe(this,p[n+u],t,u),y===j&&(y=this._$AH[u]),l||=!dt(y)||y!==this._$AH[u],y===g?e=g:e!==g&&(e+=(y??"")+o[u+1]),this._$AH[u]=y}l&&!i&&this.j(e)}j(e){e===g?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ft=class extends De{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===g?void 0:e}},Wt=class extends De{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==g)}},Ht=class extends De{constructor(e,t,n,i,o){super(e,t,n,i,o),this.type=5}_$AI(e,t=this){if((e=Oe(this,e,t,0)??g)===j)return;let n=this._$AH,i=e===g&&n!==g||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,o=e!==g&&(n===g||i);i&&this.element.removeEventListener(this.name,this,n),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Bt=class{constructor(e,t,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=t,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){Oe(this,e)}},er={M:Dn,P:de,A:Mn,C:1,L:Qi,R:Nt,D:Ji,V:Oe,I:je,H:De,N:Wt,U:Ht,B:Ft,F:Bt},io=On.litHtmlPolyfillSupport;io?.(pt,je),(On.litHtmlVersions??=[]).push("3.3.3");var tr=(r,e,t)=>{let n=t?.renderBefore??e,i=n._$litPart$;if(i===void 0){let o=t?.renderBefore??null;n._$litPart$=i=new je(e.insertBefore(ut(),o),o,void 0,t??{})}return i._$AI(r),i};var Nn=globalThis,ge=class extends ue{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let t=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=tr(t,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return j}};ge._$litElement$=!0,ge.finalized=!0,Nn.litElementHydrateSupport?.({LitElement:ge});var ro=Nn.litElementPolyfillSupport;ro?.({LitElement:ge});(Nn.litElementVersions??=[]).push("4.2.2");var Z={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},ze=r=>(...e)=>({_$litDirective$:r,values:e}),ve=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,t,n){this._$Ct=e,this._$AM=t,this._$Ci=n}_$AS(e,t){return this.update(e,t)}update(e,t){return this.render(...t)}};var{I:so}=er,nr=r=>r;var rr=r=>r.strings===void 0,ir=()=>document.createComment(""),Ve=(r,e,t)=>{let n=r._$AA.parentNode,i=e===void 0?r._$AB:e._$AA;if(t===void 0){let o=n.insertBefore(ir(),i),l=n.insertBefore(ir(),i);t=new so(o,l,r,r.options)}else{let o=t._$AB.nextSibling,l=t._$AM,p=l!==r;if(p){let u;t._$AQ?.(r),t._$AM=r,t._$AP!==void 0&&(u=r._$AU)!==l._$AU&&t._$AP(u)}if(o!==i||p){let u=t._$AA;for(;u!==o;){let y=nr(u).nextSibling;nr(n).insertBefore(u,i),u=y}}}return t},be=(r,e,t=r)=>(r._$AI(e,t),r),oo={},jt=(r,e=oo)=>r._$AH=e,sr=r=>r._$AH,zt=r=>{r._$AR(),r._$AA.remove()};var Me=ze(class extends ve{constructor(r){if(super(r),r.type!==Z.PROPERTY&&r.type!==Z.ATTRIBUTE&&r.type!==Z.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!rr(r))throw Error("`live` bindings can only contain a single expression")}render(r){return r}update(r,[e]){if(e===j||e===g)return e;let t=r.element,n=r.name;if(r.type===Z.PROPERTY){if(e===t[n])return j}else if(r.type===Z.BOOLEAN_ATTRIBUTE){if(!!e===t.hasAttribute(n))return j}else if(r.type===Z.ATTRIBUTE&&t.getAttribute(n)===e+"")return j;return jt(r),e}});var ao=["text","boolean","file","display"],ye=r=>typeof r=="string"?r:"",or=r=>typeof r=="string"||typeof r=="number"||typeof r=="boolean";function Fn(r){return Array.isArray(r)?r.flatMap((e,t)=>{if(typeof e=="string")return[{value:String(t),label:e}];let{value:n,label:i}=e??{};return or(n)?[{value:String(n),label:ye(i)||String(n)}]:[]}):r&&typeof r=="object"?Object.entries(r).flatMap(([e,t])=>typeof t=="string"?[{value:e,label:t}]:[]):[]}function Vt(r,e){return or(e)&&r?.find(t=>t.value===String(e))?.label||null}function qt(r){let e=r&&typeof r=="object"?r:{},t=Array.isArray(e.fields)?e.fields:[],n=[];for(let i of t){if(!i||typeof i!="object")continue;let o=i,l=ye(o.name).trim();if(l===""||l.startsWith("__"))continue;let p=ao.includes(o.type)?o.type:"text",u=Fn(o.options);n.push({name:l,label:ye(o.label).trim()||l,type:p,handler:p==="file"&&ye(o.handler)||null,required:o.required===!0&&p!=="display",...u.length>0?{options:u}:{}})}return{title:ye(e.title),description:ye(e.description),template:ye(e.template)||ye(e.templateId)||null,fields:n}}function lo(r){return typeof r=="string"?["1","true","ja","wahr","yes"].includes(r.trim().toLowerCase()):r===!0||r===1}function ar(r,e){let t={};for(let n of r){let i=e[n.name];n.type==="display"||i===void 0||i===null||(n.type==="boolean"?t[n.name]=lo(i):(typeof i=="string"||typeof i=="number")&&(t[n.name]=String(i)))}return t}function lr(r,e){let t={};for(let n of r){let i=e[n.name];switch(n.type){case"display":break;case"boolean":t[n.name]=i===!0;break;case"file":typeof i=="string"&&i!==""&&(t[n.name]=i);break;default:t[n.name]=typeof i=="string"?i:""}}return t}var co={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function uo(r){return r.replace(/[&<>"']/g,e=>co[e]??e)}function cr(r,e){return r.replace(/\{\{\s*([\w.]+)\s*\}\}/g,(t,n)=>{let i=e[n];return typeof i=="string"||typeof i=="number"||typeof i=="boolean"?uo(String(i)):""})}function ur(r){return typeof r=="boolean"?r:typeof r=="number"?String(r):typeof r=="string"&&r!==""?r:null}function Wn(r){return r===null?"loading":r.finished?"finished":r.interactive&&r.status==="waiting_event"?"interactive":r.status==="running"?"running":"waiting"}function dr(r,e=!1){return r.finished?`status.instance.finishedText.${r.status}`:r.status==="running"&&e?"runner.stillRunning":r.status==="waiting_event"&&!r.interactive?r.type==="approval"?"runner.waitingApproval":"runner.waitingSub":`status.instance.waitingText.${r.status}`}function pr(){let r=globalThis.crypto;return r&&typeof r.randomUUID=="function"?r.randomUUID():`ev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,10)}`}var H=class r extends Error{constructor(t,n,i="",o={},l=[]){super(i);this.status=t;this.code=n;this.fields=o;this.errors=l;this.name="WfApiError"}status;code;fields;errors;static from(t){if(t instanceof r)return t;let n=t??{};return new r(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[])}};function _(...r){return r.map(e=>"/"+encodeURIComponent(e)).join("")}function po(r){return r>=500?"internal_error":r===419?"session_expired":"unknown"}async function fo(r){let e=null;try{e=await r.json()}catch{}let t=e?.error;return typeof t?.code=="string"?new H(r.status,t.code,t.message,t.details?.fields??{},t.details?.errors??[]):new H(r.status,po(r.status))}function fr(r,e){let t=r.trim().replace(/\/+$/,"");async function n(i,o,l={}){let p=i==="POST"||i==="PUT",u=await e.headers?.()??{},y;try{y=await fetch(t+o,{method:i,headers:{Accept:"application/json",...p?{"Content-Type":"application/json"}:{},...u,...l.headers},credentials:e.credentials??"same-origin",redirect:"manual",...p?{body:JSON.stringify(l.body??{})}:{},...l.signal?{signal:l.signal}:{}})}catch(m){throw new H(0,"network",m instanceof Error?m.message:"")}if(!y.ok)throw await fo(y);return y.status===204?void 0:await y.json()}return{currentStep:(i,o)=>n("GET",_("instances",i,"current-step"),{signal:o}),sendEvent:(i,o,l,p)=>n("POST",_("instances",i,"events"),{body:{event:o,payload:l},headers:{"Idempotency-Key":p}}),back:(i,o)=>n("POST",_("instances",i,"back"),{headers:{"Idempotency-Key":o}}),template:(i,o)=>n("GET",_("templates",i),{signal:o}),approvals:(i,o,l)=>n("GET",`/approvals?limit=${i}&offset=${o}`,{signal:l}),approval:(i,o)=>n("GET",_("approvals",i),{signal:o}),decide:(i,o,l)=>n("POST",_("approvals",i,o),{body:{comment:l}}),definitions:i=>n("GET","/workflows",{signal:i}),versions:(i,o)=>n("GET",_("workflows",i,"versions"),{signal:o}),definitionVersion:(i,o,l)=>n("GET",_("workflows",i,"versions",String(o)),{signal:l}),deleteVersion:(i,o)=>n("DELETE",_("workflows",i,"versions",String(o))),definition:(i,o)=>n("GET",_("workflows",i),{signal:o}),saveDefinition:(i,o)=>n("POST",_("workflows",i),{body:{...o}}),validateDefinition:i=>n("POST","/workflows/validate",{body:{definition:i}}),actions:i=>n("GET","/actions",{signal:i}),dataModels:(i,o)=>n("GET",`/data-models${i?"?writable=1":""}`,{signal:o}),uploadHandlers:i=>n("GET","/upload-handlers",{signal:i}),apiEndpoints:i=>n("GET","/api-endpoints",{signal:i}),templates:(i,o)=>n("GET",`/templates?type=${i}`,{signal:o}),loadTemplate:(i,o)=>n("GET",_("templates",i),{signal:o}),saveTemplate:(i,o)=>n("POST",_("templates",i),{body:{...o}}),deleteTemplate:i=>n("DELETE",_("templates",i)),templateUsage:(i,o)=>n("GET",_("templates",i,"usage"),{signal:o}),instances:(i,o,l,p)=>n("GET",`/instances?${i===null?"":`status=${i}&`}limit=${o}&offset=${l}`,{signal:p}),instanceHistory:(i,o)=>n("GET",_("instances",i,"history"),{signal:o}),cancelInstance:i=>n("POST",_("instances",i,"cancel")),capabilities:i=>n("GET","/capabilities",{signal:i}),publications:i=>n("GET","/publications",{signal:i}),publication:(i,o)=>n("GET",_("publications",i),{signal:o}),createPublication:i=>n("POST","/publications",{body:{...i}}),updatePublication:(i,o)=>n("PUT",_("publications",i),{body:{...o}}),deletePublication:i=>n("DELETE",_("publications",i)),connections:i=>n("GET","/data-sources/connections",{signal:i}),connection:(i,o)=>n("GET",_("data-sources","connections",i),{signal:o}),createConnection:i=>n("POST","/data-sources/connections",{body:{...i}}),updateConnection:(i,o)=>n("PUT",_("data-sources","connections",i),{body:{...o}}),replaceSecret:(i,o)=>n("PUT",_("data-sources","connections",i,"secret"),{body:{secret:o}}),deleteConnection:i=>n("DELETE",_("data-sources","connections",i)),testConnection:i=>n("POST",_("data-sources","connections",i,"test")),connectionUsage:(i,o)=>n("GET",_("data-sources","connections",i,"usage"),{signal:o}),endpoints:i=>n("GET","/data-sources/endpoints",{signal:i}),endpoint:(i,o)=>n("GET",_("data-sources","endpoints",i),{signal:o}),createEndpoint:i=>n("POST","/data-sources/endpoints",{body:{...i}}),updateEndpoint:(i,o)=>n("PUT",_("data-sources","endpoints",i),{body:{...o}}),deleteEndpoint:i=>n("DELETE",_("data-sources","endpoints",i)),restModels:i=>n("GET","/data-sources/models",{signal:i}),restModel:(i,o)=>n("GET",_("data-sources","models",i),{signal:o}),createModel:i=>n("POST","/data-sources/models",{body:{...i}}),updateModel:(i,o)=>n("PUT",_("data-sources","models",i),{body:{...o}}),deleteModel:i=>n("DELETE",_("data-sources","models",i)),modelUsage:(i,o)=>n("GET",_("data-sources","models",i,"usage"),{signal:o}),sampleModel:(i,o,l)=>n("POST","/data-sources/models/sample",{body:{model:i,id:o},signal:l}),triggers:i=>n("GET","/data-sources/triggers",{signal:i}),trigger:(i,o)=>n("GET",_("data-sources","triggers",i),{signal:o}),createTrigger:i=>n("POST","/data-sources/triggers",{body:{...i}}),updateTrigger:(i,o)=>n("PUT",_("data-sources","triggers",i),{body:{...o}}),deleteTrigger:i=>n("DELETE",_("data-sources","triggers",i)),checkTrigger:i=>n("POST",_("data-sources","triggers",i,"check-now")),sourceAudit:(i,o,l,p)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(i)}&id=${encodeURIComponent(o)}&limit=${l}`,{signal:p})}}function hr(r,e){return e?r.replace(/\{(\w+)\}/g,(t,n)=>n in e?String(e[n]):t):r}var ho=Symbol.for("@apollo29/workflow-elements"),mo=globalThis,qe=mo[ho]??={config:{},listeners:new Set};function go(r){qe.config={...qe.config,...r};for(let e of[...qe.listeners])e()}function Hn(){return qe.config}function mr(r){return qe.listeners.add(r),()=>qe.listeners.delete(r)}var gr={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var vr={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var br={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var yr={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var Bn={...gr,...yr,...br,...vr,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var re=class extends ge{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#n=null;#s=null;#r=!1;#e=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#n=mr(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#n?.(),this.#n=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#e=this.entered,this.start(),this.#e=!1)}get settings(){return{...Hn(),...this.config}}connect(){let e=this.settings,t=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&t===void 0)return null;let i=this.#s;return this.#s={api:n,base:t},i!==null&&(i.api!==n||i.base!==t)&&(this.#r||=this.#e||this.entered,this.forget(),this.requestUpdate()),n===void 0?fr(t,e):n}renderDiscarded(){return this.#r?f`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#r=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:g}get catalog(){return Bn}t(e,t){let i={...this.catalog,...Hn().messages,...this.config?.messages}[e];return i?hr(i,t):e}errorText(e){let t=`error.${e.code}`,n=this.t(t);return n!==t?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let t=document.activeElement,n=t===null||t===document.body;for(let i=this;i!==null&&!n;){n=i===t;let o=i.getRootNode();i=o instanceof ShadowRoot?o.host:null}n&&e.map(o=>this.renderRoot.querySelector(o)).find(o=>o!==null)?.focus({preventScroll:!0})})}renderBanner(e,t){return e===null?g:f`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${t===null?g:f`<button type="button" part="button" @click=${()=>{t()}}>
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
`;function Gt(r){return[r.subjectType,r.subjectId].filter(Boolean).join(" ")}function wr(r,e=[]){if(r===null||r==="")return null;try{let{protocol:t,origin:n}=new URL(r,document.baseURI),i=n===location.origin||e.some(o=>vo(o)===n);return["http:","https:"].includes(t)&&i?r:null}catch{return null}}function vo(r){try{return new URL(r).origin}catch{return null}}var Kt=ie`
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
`;var bo=[403,404,409],Yt=class extends re{static styles=[we,Ge,Kt];static properties={approvalId:{attribute:"approval-id"}};#n=null;#s=null;#r=null;#e=null;#t=null;#i=!1;#o=!1;constructor(){super(),this.approvalId=null}get loaded(){return this.#r!==null}restartsOn(e){return e.has("approvalId")||super.restartsOn(e)}focusTitle(){this.#r!==null?this.moveFocus("h2"):this.#o=!0}async refresh(){let e=this.#n;if(e===null)return;this.#s?.abort();let t=this.#s=new AbortController;try{let n=await e.api.approval(e.id,t.signal);if(t.signal.aborted)return;this.#r=n,this.#e=null,!n.canDecide&&!this.#i&&(this.#t=null),this.requestUpdate(),this.#o&&(this.#o=!1,this.moveFocus("h2"))}catch(n){if(t.signal.aborted)return;this.#e=this.errorText(H.from(n)),this.requestUpdate()}}forget(){this.#r=null}start(){this.stop();let e=String(this.approvalId??"");this.#r!==null&&String(this.#r.id)!==e&&(this.#r=null),this.#e=null;let t=this.connect();e===""||t===null||(this.#n={id:e,api:t},this.refresh())}stop(){this.#n=null,this.#s?.abort(),this.#s=null,this.#t=null,this.#i=!1,this.requestUpdate()}updated(){let e=this.renderRoot.querySelector("dialog");e!==null&&!e.open&&this.isConnected&&e.showModal()}#c(e){this.#t={decision:e,comment:"",commentError:null,error:null},this.requestUpdate()}#d(){this.#i||this.#a()}#a(){this.#t=null,this.renderRoot.querySelector("dialog")?.close(),this.requestUpdate()}async#l(){let e=this.#n,t=this.#t,n=this.#r;if(e===null||t===null||n===null||this.#i)return;this.#i=!0,t.error=null,t.commentError=null,this.requestUpdate();let i;try{let o=t.comment.trim();({status:i}=await e.api.decide(e.id,t.decision,o||null))}catch(o){this.#n===e&&(this.#i=!1,await this.#f(t,H.from(o)));return}if(this.emit("wf-approval-decided",{approvalId:n.id,instanceId:n.instanceId,decision:t.decision,status:i}),this.#n!==e){this.refresh();return}this.#i=!1,this.#a(),await this.#h(e,n)}async#f(e,t){let n=t.fields.comment?.[0];if(t.code==="input_rejected"&&typeof n=="string")e.commentError=n,this.requestUpdate(),this.moveFocus("textarea");else if(bo.includes(t.status)){let i=this.#n;this.#a(),i!==null&&(await this.#h(i,this.#r),this.#n===i&&this.#r?.canDecide!==!1&&(this.#e=t.status===409?this.t("approval.outdated"):this.errorText(t),this.requestUpdate()))}else e.error=this.errorText(t),this.requestUpdate()}async#h(e,t){this.#o=!0,await this.refresh(),this.#n===e&&this.#e!==null&&this.#r===t&&(this.#r=null,this.requestUpdate())}render(){let e=this.#r;return f`
      <div class="sr-only" aria-live="polite">
        ${e===null?g:`${e.title}: ${this.t(`approval.state.${e.state}`)}`}
      </div>
      ${this.renderBanner(this.#e,()=>this.refresh())}
      ${e!==null?this.#m(e):this.#e===null?this.#g():g}
      ${this.#t!==null&&e!==null?this.#A(this.#t,e):g}
    `}#g(){return f`<section class="card" part="card" aria-busy="true">
      <p class="hint" part="hint">${this.t("runner.loading")}</p>
    </section>`}#m(e){return f`<section class="card" part="card" aria-labelledby="title">
      <header part="head">
        <span class="label" part="label">${e.definitionName}</span>
        <h2 id="title" part="title" tabindex="-1">${e.title}</h2>
      </header>
      <dl part="facts">
        ${this.#u("approval.subject",Gt(e))}
        ${this.#u("approval.level",e.level>1?String(e.level):"")}
        ${this.#u("approval.role",e.role)}
        ${this.#u("approval.requested",this.dateTime(e.requestedAt))}
        ${this.#u("approval.due",this.dateTime(e.dueAt),e.overdue)}
      </dl>
      <section part="fields" aria-labelledby="fields">
        <h3 id="fields" part="subtitle">${this.t("approval.fields")}</h3>
        ${e.fields.length===0?f`<p class="hint" part="hint">${this.t("approval.noFields")}</p>`:f`<dl>
                ${e.fields.map(t=>f`<dt part="field-label">${t.label||t.name}</dt>
                      <dd part="value" data-field=${t.name}>${this.#p(e,t)}</dd>`)}
              </dl>`}
      </section>
      ${e.previous.length===0?g:f`<section part="previous" aria-labelledby="previous">
              <h3 id="previous" part="subtitle">${this.t("approval.previous")}</h3>
              <ol>
                ${e.previous.map(t=>f`<li part="item">
                      <strong>${t.title}</strong>${this.#y(t)}
                    </li>`)}
              </ol>
            </section>`}
      ${e.state==="open"?this.#E(e):this.#v(e)}
    </section>`}#u(e,t,n=!1){return t===""?g:f`<dt>${this.t(e)}</dt>
          <dd>
            ${t}
            ${n?f`<span class="overdue" part="overdue">${this.t("approval.overdue")}</span>`:g}
          </dd>`}#p(e,t){if(t.hidden===!0)return f`<em>${this.t("approval.hidden")}</em>`;let{value:n}=t;if(n==null||n==="")return this.t("runner.empty");if(t.type==="file")return this.#b(e,t,n);let i=Fn(t.options),o=(Array.isArray(n)?n:[n]).map(l=>{let p=Vt(i,l);return p!==null?p:typeof l=="boolean"?this.t(l?"runner.yes":"runner.no"):typeof l=="string"||typeof l=="number"?String(l):null});return o.includes(null)?f`<em>${this.t("approval.value.complex")}</em>`:f`<span class="text">${o.join(", ")||this.t("runner.empty")}</span>`}#b(e,t,n){let i=null;if(typeof n=="string"){let{id:l,instanceId:p}=e;try{i=this.settings.fileUrl?.({approvalId:l,instanceId:p,step:t.step,field:t.name,value:n})??null}catch(u){console.error(u)}}let o=wr(i,this.settings.fileOrigins);return o===null?this.t("approval.value.file"):f`<a href=${o} target="_blank" rel="noopener" part="link"
          >${this.t("approval.value.fileOpen")}</a
        >`}#y(e){let t=this.t(`approval.state.${e.state}`),n=e.decidedBy?.name||e.decidedBy?.id;return f`<p>
        ${n?this.t("approval.decidedBy",{state:t,name:n}):t}
        ${e.decidedAt===null?g:f`<span class="hint">${this.dateTime(e.decidedAt)}</span>`}
      </p>
      ${e.comment?f`<p class="text" part="comment">${e.comment}</p>`:g}`}#v(e){return f`<section part="status" aria-labelledby="decision">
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
      aria-describedby=${n?"hint":g}
      @cancel=${o=>{o.preventDefault(),this.#d()}}
      @close=${()=>{this.#t===e&&!this.#i?this.#a():this.#t===e&&this.requestUpdate()}}
    >
      <form
        novalidate
        aria-busy=${this.#i?"true":g}
        @submit=${o=>{o.preventDefault(),this.#l()}}
      >
        <h2 id="question" part="dialog-title">
          ${this.t(`approval.dialog.${e.decision}`,{title:t.title})}
        </h2>
        ${n?f`<p id="hint" part="text">${this.t("approval.dialog.rejectHint")}</p>`:g}
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="comment">
            ${this.t("approval.dialog.comment")}
          </label>
          <textarea
            id="comment"
            part="input"
            .value=${Me(e.comment)}
            aria-invalid=${e.commentError===null?g:"true"}
            aria-describedby=${i.filter(Boolean).join(" ")||g}
            @input=${o=>{e.comment=o.target.value}}
          ></textarea>
          ${e.commentError===null?g:f`<span id="comment-error" class="error" part="error">${e.commentError}</span>`}
        </div>
        ${e.error===null?g:f`<div class="banner" part="banner" role="alert">
                ${this.t("runner.error",{message:e.error})}
              </div>`}
        <div class="actions" part="actions">
          <button
            type="submit"
            class="primary"
            part="button button-primary"
            data-confirm
            aria-disabled=${this.#i?"true":g}
          >
            ${this.t(this.#i?"approval.dialog.sending":`approval.${e.decision}`)}
          </button>
          <button
            type="button"
            part="button"
            data-cancel
            aria-disabled=${this.#i?"true":g}
            @click=${()=>this.#d()}
          >
            ${this.t("approval.dialog.cancel")}
          </button>
        </div>
      </form>
    </dialog>`}};var Er=(r,e,t)=>{let n=new Map;for(let i=e;i<=t;i++)n.set(r[i],i);return n},Ke=ze(class extends ve{constructor(r){if(super(r),r.type!==Z.CHILD)throw Error("repeat() can only be used in text expressions")}dt(r,e,t){let n;t===void 0?t=e:e!==void 0&&(n=e);let i=[],o=[],l=0;for(let p of r)i[l]=n?n(p,l):l,o[l]=t(p,l),l++;return{values:o,keys:i}}render(r,e,t){return this.dt(r,e,t).values}update(r,[e,t,n]){let i=sr(r),{values:o,keys:l}=this.dt(e,t,n);if(!Array.isArray(i))return this.ut=l,o;let p=this.ut??=[],u=[],y,m,v=0,E=i.length-1,w=0,T=o.length-1;for(;v<=E&&w<=T;)if(i[v]===null)v++;else if(i[E]===null)E--;else if(p[v]===l[w])u[w]=be(i[v],o[w]),v++,w++;else if(p[E]===l[T])u[T]=be(i[E],o[T]),E--,T--;else if(p[v]===l[T])u[T]=be(i[v],o[T]),Ve(r,u[T+1],i[v]),v++,T--;else if(p[E]===l[w])u[w]=be(i[E],o[w]),Ve(r,i[v],i[E]),E--,w++;else if(y===void 0&&(y=Er(l,w,T),m=Er(p,v,E)),y.has(p[v]))if(y.has(p[E])){let x=m.get(l[w]),K=x!==void 0?i[x]:null;if(K===null){let C=Ve(r,i[v]);be(C,o[w]),u[w]=C}else u[w]=be(K,o[w]),Ve(r,i[v],K),i[x]=null;w++}else zt(i[E]),E--;else zt(i[v]),v++;for(;w<=T;){let x=Ve(r,u[T+1]);be(x,o[w]),u[w++]=x}for(;v<=E;){let x=i[v++];x!==null&&zt(x)}return this.ut=l,jt(r,u),j}});var Ye=20,yo="card, head, label, title, facts, fields, subtitle, field, field-label, value, link, previous, item, comment, status, text, hint, overdue, actions, button, button-primary, button-reject, dialog, dialog-title, input, error, banner",Jt=class extends re{static styles=[we,Ge,Kt];static properties={detailUrl:{attribute:"detail-url"}};#n=null;#s=null;#r=null;#e=0;#t=null;#i=null;constructor(){super(),this.detailUrl=null}get loaded(){return this.#r!==null}async refresh(){let e=this.#n;if(e===null)return;this.#s?.abort();let t=this.#s=new AbortController;try{let n=await e.approvals(Ye,this.#e,t.signal);if(n.approvals.length===0&&this.#e>0&&!t.signal.aborted&&(this.#e=Math.max(0,Math.ceil(n.total/Ye)-1)*Ye,n=await e.approvals(Ye,this.#e,t.signal)),t.signal.aborted)return;this.#r=n,this.#t=null}catch(n){if(t.signal.aborted)return;this.#t=this.errorText(H.from(n))}this.requestUpdate()}forget(){this.#r=null,this.#e=0,this.#i=null}start(){this.stop(),this.#t=null,this.#n=this.connect(),this.refresh()}stop(){this.#n=null,this.#s?.abort(),this.#s=null}updated(e){super.updated(e),this.#o&&(this.#o=!1,this.renderRoot.querySelector("wf-approval")?.focusTitle())}#o=!1;#c(e){this.#i=e,this.#o=!0,this.requestUpdate()}async#d(){let e=this.#i;this.#i=null,this.requestUpdate(),await this.refresh(),this.moveFocus(`[data-approval="${e}"]`,"h2")}async#a(e){this.#e=Math.max(0,e),await this.refresh(),this.moveFocus("h2")}render(){if(this.#i!==null)return f`<div class="actions">
          <button
            type="button"
            class="link"
            part="button button-back"
            @click=${()=>{this.#d()}}
          >
            ${this.t("approvals.back")}
          </button>
        </div>
        <wf-approval
          exportparts=${yo}
          .apiBase=${this.apiBase}
          .config=${this.config}
          .approvalId=${String(this.#i)}
        ></wf-approval>`;let e=this.#r;return f`
      ${this.renderBanner(this.#t,()=>this.refresh())}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e===null&&this.#t===null?"true":g}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("approvals.title")}</h2>
        ${e!==null?this.#l(e):this.#t===null?f`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:g}
      </section>
    `}#l(e){if(e.approvals.length===0)return f`<p part="text">${this.t("approvals.empty")}</p>`;let t=this.#e+e.approvals.length;return f`<ul part="list">
        ${Ke(e.approvals,n=>n.id,n=>this.#h(n))}
      </ul>
      ${this.#e===0&&t>=e.total?g:f`<nav class="actions" part="actions" aria-label=${this.t("approvals.pages")}>
              ${this.#f("approvals.previous",this.#e-Ye,this.#e>0)}
              ${this.#f("approvals.next",this.#e+Ye,t<e.total)}
              <p class="hint" part="hint" aria-live="polite">
                ${this.t("approvals.range",{from:this.#e+1,to:t,total:e.total})}
              </p>
            </nav>`}`}#f(e,t,n){return f`<button
      type="button"
      part="button"
      ?disabled=${!n}
      @click=${()=>{this.#a(t)}}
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
      ${e.overdue?f`<span class="overdue" part="overdue">${this.t("approval.overdue")}</span>`:g}
    </li>`}};function wo(r){let e=r.trim(),t=e.toLowerCase();return t==="true"||t==="ja"||t==="wahr"?"true":t==="false"||t==="nein"||t==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function Eo(r){return r.field.trim()===""?"true":`context['${r.field}'] ${r.op} ${wo(r.value)}`}function Ar(r){let e=new Set(r.steps.map(m=>m.name)),t=new Map(r.steps.map(m=>[m.name,m])),n=m=>(t.get(m)?.transitions??[]).filter(v=>e.has(v.to)),i=m=>{let v=new Map,E=[[m,0]];for(;E.length>0;){let[w,T]=E.shift();if(!v.has(w)){v.set(w,T);for(let x of n(w))E.push([x.to,T+1])}}return v},o=(m,v)=>{if(m.length===0)return null;let E=m.map(i),w=null,T=Number.POSITIVE_INFINITY;for(let x of E[0].keys()){if(x===v||!E.every(C=>C.has(x)))continue;let K=Math.max(...E.map(C=>C.get(x)));K<T&&(T=K,w=x)}return w},l=(m,v)=>{let E=[],w=new Set,T=m;for(;T!==null&&e.has(T)&&T!==v&&!w.has(T);){w.add(T),E.push(T);let x=n(T);if(x.length!==1)break;T=x[0].to}return E},p=[],u=new Set,y=r.startStep&&e.has(r.startStep)?r.startStep:null;for(;y!==null&&!u.has(y);){u.add(y);let m=n(y);if(m.length<2){p.push({kind:"step",name:y}),y=m.length===1?m[0].to:null;continue}let v=o(m.map(w=>w.to),y),E=m.map(w=>({condition:Ao(w),isElse:jn(w),button:jn(w)&&w.event?w.label.trim()||w.event:null,steps:l(w.to,v)}));for(let w of E)for(let T of w.steps)u.add(T);if(p.push({kind:"fork",from:y,lanes:E,merge:v}),v===null){y=null;continue}if(n(v).length>=2){y=v;continue}u.add(v),y=n(v)[0]?.to??null}for(let m of r.steps)u.has(m.name)||p.push({kind:"step",name:m.name});return p}function jn(r){if(r.mode==="raw"){let e=r.raw.trim();return e===""||e==="true"}return r.condition.field.trim()===""}function Ao(r){return jn(r)?"":r.mode==="raw"?r.raw.trim():Eo(r.condition)}function Sr(r,e){return{name:r,type:e,action:null,config:{},title:e==="interactive"?r:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function So(r){return r.isElse?r.button!==null?{kind:"button",text:r.button}:{kind:"else",text:""}:{kind:"condition",text:r.condition}}function To(r){let e=new Map(r.steps.map(i=>[i.name,i])),t=new Set,n=e.has(r.startStep)?[r.startStep]:[];for(;n.length>0;){let i=n.shift();if(!t.has(i)){t.add(i);for(let o of e.get(i)?.transitions??[])e.has(o.to)&&n.push(o.to)}}return t}function Tr(r){let e=Ar(r),t=To(r),n=[],i=[],o=[],l=null,p=()=>{o.length>0&&(n.push({kind:"chain",steps:o}),o=[])};for(let u of e){if(u.kind==="step"){t.has(u.name)?l?l.tail.push(u.name):o.push(u.name):i.push(u.name);continue}if(l){let m=n[l.index];m?.kind==="fork"&&(n[l.index]={...m,tail:l.tail,continues:l.tail.length===0})}let y=l?l.tail.at(-1)??null:o.pop()??null;if(l&&l.tail.length>0){let m=n[l.index];m?.kind==="fork"&&(n[l.index]={...m,tail:l.tail.slice(0,-1),continues:!0})}p(),n.push({kind:"fork",prev:y,from:u.from,lanes:u.lanes.map(m=>({label:So(m),steps:m.steps})),merge:u.merge,tail:[],continues:!1}),l={tail:[],index:n.length-1}}if(l){let u=n[l.index];u?.kind==="fork"&&(n[l.index]={...u,tail:l.tail})}return p(),i.length>0&&n.push({kind:"unreachable",steps:i}),n}var Ie=8,ft=18,G=20,_r=4,$r=108,_o={interactive:"interactive",timer:"timer",automatic:"automatic",workflow:"workflow",check:"data-check",write:"data-write",api:"api-call","otp-request":"otp-request","otp-verify":"otp-verify"};function $o(r){return{id:"",name:"",startStep:r.startStep,inputs:[],steps:r.steps.map(e=>({...Sr(e.name,"automatic"),transitions:e.transitions.map(t=>({to:t.to,event:t.event,mode:"raw",condition:{field:"",op:"==",value:""},raw:t.conditional?"bedingt":"true",label:""}))}))}}function xo(r){return r<=1?[G]:r===2?[10,30]:Array.from({length:r},(e,t)=>6+t*28/(r-1))}function xr(r){if(!r||r.steps.length===0)return{width:$r,squares:[],paths:[],steps:0,branches:0};let e=new Map(r.steps.map(u=>[u.name,_o[u.kind]??"automatic"])),t=[],n=[],i=_r,o=null,l=0,p=(u,y=G)=>{let m=i;return o!==null&&y===G&&n.push(`M${o} ${G}H${m}`),t.push({x:m,y:y-Ie/2,kind:e.get(u)??"automatic"}),i+=ft,o=m+Ie,m};for(let u of Tr($o(r))){if(u.kind==="chain"){u.steps.forEach(x=>p(x));continue}if(u.kind==="unreachable"){o=null,i+=6,u.steps.forEach(x=>{p(x),o=null});continue}l++,u.prev&&p(u.prev);let m=p(u.from)+Ie,v=xo(u.lanes.length),E=m+16,w=[];u.lanes.forEach((x,K)=>{let C=v[K]??G;n.push(C===G?`M${m} ${G}H${E}`:`M${m} ${G}C${m+8} ${G} ${m+8} ${C} ${E} ${C}`);let F=E;x.steps.forEach((fe,Xe)=>{Xe>0&&n.push(`M${F-ft+Ie} ${C}H${F}`),t.push({x:F,y:C-Ie/2,kind:e.get(fe)??"automatic"}),F+=ft}),w.push(x.steps.length>0?F-ft+Ie:E)});let T=Math.max(...w);i=T+16,o=null,u.merge&&(u.lanes.forEach((x,K)=>{let C=v[K]??G,F=w[K]??T,fe=F<T?`M${F} ${C}H${T}`:"";fe&&n.push(fe),n.push(C===G?`M${T} ${G}H${i}`:`M${T} ${C}C${T+8} ${C} ${T+8} ${G} ${i} ${G}`)}),p(u.merge),u.tail.forEach(x=>p(x)))}return{width:Math.max($r,i-ft+Ie+_r),squares:t,paths:n,steps:r.steps.length,branches:l}}var Xt=class{constructor(e){this.host=e;e.addController(this)}host;#n=null;ask(e){return this.#e(!1),new Promise(t=>{this.#n={options:e,resolve:t},this.host.requestUpdate()})}close(){this.#e(!1)}hostUpdated(){let e=this.#s();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#e(!1)}render(){if(this.#n===null)return g;let{title:e,text:t,confirm:n,cancel:i}=this.#n.options;return f`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${o=>this.#r(o.target)}
    >
      <form
        @submit=${o=>{o.preventDefault(),this.#e(!0)}}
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
    </dialog>`}#s(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#r(e){e===this.#s()&&!e.open&&this.#e(!1)}#e(e){let t=this.#n;t!==null&&(this.#n=null,this.#s()?.close(),this.host.requestUpdate(),t.resolve(e))}};function zn(r,e,t){return r.replaceAll("{id}",()=>encodeURIComponent(e)).replaceAll("{version}",String(t??""))}var kr=ie`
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
`;var ko=["all","active","draft","inactive"],Zt=class extends re{static styles=[we,Ge,kr];static properties={editorUrl:{attribute:"editor-url"},versionUrl:{attribute:"version-url"},newUrl:{attribute:"new-url"}};#n=new Xt(this);#s=null;#r=new AbortController;#e=null;#t=null;#i=null;#o=null;#c="";#d="all";#a=new Map;constructor(){super(),this.editorUrl=null,this.versionUrl=null,this.newUrl=null}get loaded(){return this.#t!==null}async refresh(){let e=this.#s;if(e===null)return;this.#e?.abort();let t=this.#e=new AbortController;try{let{definitions:n}=await e.definitions(t.signal);if(t.signal.aborted)return;this.#t=n,this.#i=null}catch(n){if(t.signal.aborted)return;this.#i=this.errorText(H.from(n))}this.requestUpdate()}forget(){this.#n.close(),this.#t=null,this.#a.clear(),this.#o=null}start(){this.stop(),this.#i=null,this.#r=new AbortController,this.#s=this.connect(),this.refresh();for(let e of this.#a.keys())this.#l(e)}stop(){this.#s=null,this.#r.abort(),this.#e?.abort(),this.#e=null}async#l(e){let{signal:t}=this.#r;if(this.#s===null)return;let n;try{let{versions:i}=await this.#s.versions(e,t);n={list:i.filter(o=>o.deleteBlockedBy!=="latest")}}catch(i){n={error:this.errorText(H.from(i))}}!t.aborted&&this.#a.has(e)&&(this.#a.set(e,n),this.requestUpdate())}#f(e){this.#a.delete(e)||(this.#a.set(e,{}),this.#l(e)),this.requestUpdate()}async#h(e,t){let{signal:n}=this.#r,i=this.#s;if(!(!await this.#n.ask({title:this.t("overview.version.confirm.title",{version:t}),text:this.t("overview.version.confirm.text",{id:e,version:t}),confirm:this.t("overview.version.remove",{version:t}),cancel:this.t("action.cancel")})||i===null||n.aborted)){this.#o=null;try{await i.deleteVersion(e,t),this.#o={ok:!0,text:this.t("overview.version.removed",{id:e,version:t})}}catch(l){this.#o={ok:!1,text:this.errorText(H.from(l))}}if(n.aborted){this.#o=null;return}this.requestUpdate(),await Promise.all([this.#l(e),this.refresh()]),this.moveFocus(`[data-toggle="${CSS.escape(e)}"]`,"h2")}}#g(e){let t=this.#c.trim().toLocaleLowerCase();return e.filter(n=>(this.#d==="all"||n.status===this.#d)&&[n.name,n.id].some(i=>i.toLocaleLowerCase().includes(t)))}#m(e){let t=e.target;this.editorUrl&&!t.closest("a, button")&&e.currentTarget.querySelector("a.open")?.click()}render(){let e=this.#t;return f`
      ${this.renderBanner(this.#i,()=>this.refresh())}
      ${this.#o===null?g:this.#o.ok?f`<p part="notice" role="status">${this.#o.text}</p>`:f`<div class="banner" part="banner" role="alert">${this.#o.text}</div>`}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${e===null&&this.#i===null?"true":g}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t("overview.label")}</h2>
        ${this.newUrl?f`<a class="open new" part="link link-new" href=${this.newUrl}
                >${this.t("overview.new")}</a
              >`:g}
        ${e!==null?this.#u(e):this.#i===null?f`<p class="hint" part="hint">${this.t("runner.loading")}</p>`:g}
      </section>
      ${this.#n.render()}
    `}#u(e){if(e.length===0)return f`<p part="text">${this.t("overview.empty")}</p>`;let t=this.#g(e),n=this.t(this.editorUrl?"overview.footer":"overview.count",{n:t.length});return f`<div class="filters" part="filters">
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="query"
            >${this.t("overview.search")}</label
          >
          <input
            id="query"
            type="search"
            part="input"
            .value=${Me(this.#c)}
            @input=${i=>{this.#c=i.target.value,this.requestUpdate()}}
          />
        </div>
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="filter"
            >${this.t("overview.filter")}</label
          >
          <select
            id="filter"
            part="input"
            @change=${i=>{this.#d=i.target.value,this.requestUpdate()}}
          >
            ${ko.map(i=>f`<option value=${i} ?selected=${i===this.#d}>
                  ${this.t(i==="all"?"overview.filter.all":`status.definition.${i}`)}
                </option>`)}
          </select>
        </div>
      </div>
      <ul part="list">
        ${Ke(t,i=>i.id,i=>this.#p(i))}
      </ul>
      <p class="hint" part="hint" role="status">
        ${t.length===0?this.t("overview.noMatch"):n}
      </p>`}#p(e){let t=this.#a.get(e.id),n=`older-${encodeURIComponent(e.id)}`,i=e.totalInstances===0?this.t("overview.runs.none"):this.t("overview.runs",{running:e.runningInstances,total:e.totalInstances}),o=this.t("overview.steps.meta",{n:e.structure?.steps.length??0,date:this.day(e.updatedAt)});return f`<li part="item" data-workflow=${e.id}>
      <div
        class="row"
        part="row"
        ?data-linked=${!!this.editorUrl}
        @click=${l=>this.#m(l)}
      >
        ${this.#v(e.structure)}
        <div class="name">
          ${this.editorUrl?f`<a class="open" part="link" href=${zn(this.editorUrl,e.id)}
                  >${e.name}</a
                >`:f`<strong part="name">${e.name}</strong>`}
          <span class="hint" part="hint">${e.id}</span>
          <span part="text">${i}</span>
          ${(e.olderRunning??[]).map(l=>f`<span class="hint" part="hint"
                >${this.t("overview.runs.older",{running:l.running,version:l.version})}</span
              >`)}
          <span class="hint" part="hint">${o}</span>
        </div>
        <span>
          <span class="pill" part="pill">v${e.version}</span>
          <span class="pill ${e.status}" part="pill"
            >${this.t(`status.definition.${e.status}`)}</span
          >
        </span>
      </div>
      ${e.olderVersions===0?g:f`<button
              type="button"
              class="link open"
              part="button button-older"
              data-toggle=${e.id}
              aria-expanded=${t===void 0?"false":"true"}
              aria-controls=${t===void 0?g:n}
              aria-label=${`${e.name}: ${this.t("overview.older.long",{n:e.olderVersions})}`}
              @click=${()=>this.#f(e.id)}
            >
              ${this.t("overview.older.long",{n:e.olderVersions})}
            </button>`}
      ${t===void 0?g:f`<div id=${n} class="older" part="older">${this.#b(e,t)}</div>`}
    </li>`}#b(e,{list:t,error:n}){return n!==void 0?f`<p class="error" part="error" role="alert">${n}</p>`:t===void 0?f`<p class="hint" part="hint">${this.t("overview.older.loading")}</p>`:f`<ul part="list">
      ${t.map(i=>{let{version:o}=i;return f`<li part="item" data-version=${o}>
          <span>
            <span class="pill" part="pill">v${o}</span>
            ${this.#y(i)} ·
            ${this.t("overview.version.changed",{date:this.day(i.updatedAt)})}
          </span>
          <span class="actions" part="actions">
            ${this.versionUrl?f`<a
                    class="open"
                    part="link"
                    href=${zn(this.versionUrl,e.id,o)}
                    aria-label=${`${this.t("overview.version.view")}: ${e.name} v${o}`}
                    >${this.t("overview.version.view")}</a
                  >`:g}
            ${i.deletable?f`<button
                    type="button"
                    part="button button-remove"
                    data-remove
                    @click=${()=>{this.#h(e.id,o)}}
                  >
                    ${this.t("overview.version.remove",{version:o})}
                  </button>`:f`<span class="hint" part="hint"
                    >${this.t(i.runningInstances>0?"overview.version.referencedRunning":"overview.version.referenced")}</span
                  >`}
          </span>
        </li>`})}
    </ul>`}#y(e){return e.totalInstances===0?this.t("overview.runs.none"):e.runningInstances>0?this.t("overview.version.runs.running",{n:e.runningInstances}):this.t("overview.version.runs.done",{n:e.totalInstances})}#v(e){let{width:t,paths:n,squares:i,steps:o,branches:l}=xr(e);return f`<svg
      part="thumbnail"
      viewBox="0 0 ${t} 40"
      preserveAspectRatio="xMinYMid meet"
      role="img"
      aria-label=${this.t(l===0?"overview.thumb.altNone":"overview.thumb.alt",{steps:o,branches:l})}
    >
      ${n.map(p=>Un`<path d=${p} />`)}
      ${i.map(p=>Un`<rect class=${p.kind} x=${p.x} y=${p.y} width="8" height="8" rx="2" />`)}
    </svg>`}};function Ro(r,e){this.v=r,this.k=e}function Rr(r,e){(e==null||e>r.length)&&(e=r.length);for(var t=0,n=Array(e);t<e;t++)n[t]=r[t];return n}function Po(r,e){var t=r==null?null:typeof Symbol<"u"&&r[Symbol.iterator]||r["@@iterator"];if(Array.isArray(r)&&(t==null||t===(typeof Symbol<"u"&&[][Symbol.iterator])||t===[]["@@iterator"]))return r;if(t!=null){var n,i,o,l,p=[],u=!0,y=!1;try{if(o=(t=t.call(r)).next,e===0){if(Object(t)!==t)return;u=!1}else for(;!(u=(n=o.call(t)).done)&&(p.push(n.value),p.length!==e);u=!0);}catch(m){y=!0,i=m}finally{try{if(!u&&t.return!=null&&(l=t.return(),Object(l)!==l))return}finally{if(y)throw i}}return p}}function Co(){throw new TypeError(`Invalid attempt to destructure non-iterable instance.
In order to be iterable, non-array objects must have a [Symbol.iterator]() method.`)}function Oo(r,e){return Po(r,e)||Do(r,e)||Co()}function Do(r,e){if(r){if(typeof r=="string")return Rr(r,e);var t={}.toString.call(r).slice(8,-1);return t==="Object"&&r.constructor&&(t=r.constructor.name),t==="Map"||t==="Set"?Array.from(r):t==="Arguments"||/^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t)?Rr(r,e):void 0}}function Qt(r){var e,t;function n(o,l){try{var p=r[o](l),u=p.value,y=u instanceof Ro;Promise.resolve(y?u.v:u).then(function(m){if(y){var v=o==="return"&&u.k?o:"next";if(!u.k||m.done)return n(v,m);m=r[v](m).value}i(!!p.done,m)},function(m){n("throw",m)})}catch(m){i(2,m)}}function i(o,l){o===2?e.reject(l):e.resolve({value:l,done:o}),(e=e.next)?n(e.key,e.arg):t=null}this._invoke=function(o,l){return new Promise(function(p,u){var y={key:o,arg:l,resolve:p,reject:u,next:null};t?t=t.next=y:(e=t=y,n(o,l))})},typeof r.return!="function"&&(this.return=void 0)}Qt.prototype[typeof Symbol=="function"&&Symbol.asyncIterator||"@@asyncIterator"]=function(){return this},Qt.prototype.next=function(r){return this._invoke("next",r)},Qt.prototype.throw=function(r){return this._invoke("throw",r)},Qt.prototype.return=function(r){return this._invoke("return",r)};var qr=Object.entries,Mo=Object.keys,Pr=Object.setPrototypeOf,Io=Object.isFrozen,Gr=Object.getPrototypeOf,Kr=Object.getOwnPropertyDescriptor,N=Object.freeze,M=Object.seal,Ae=Object.create,Yr=typeof Reflect<"u"&&Reflect,tn=Yr.apply,ti=Yr.construct;N||(N=function(e){return e});M||(M=function(e){return e});tn||(tn=function(e,t){for(var n=arguments.length,i=new Array(n>2?n-2:0),o=2;o<n;o++)i[o-2]=arguments[o];return e.apply(t,i)});ti||(ti=function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return new e(...n)});var q=P(Array.prototype.forEach),Lo=P(Array.prototype.lastIndexOf),Cr=P(Array.prototype.pop),ht=P(Array.prototype.push),Or=P(Array.prototype.slice),Uo=P(Array.prototype.splice),Je=Array.isArray,Vn=ni(Set),qn=P(Set.prototype.add),mt=P(Set.prototype.has),No=P(Set.prototype.delete),Fo=ni(Map),Dr=P(Map.prototype.get),Mr=P(Map.prototype.set),pe=P(String.prototype.toLowerCase),Gn=P(String.prototype.toString),Wo=P(String.prototype.match),gt=P(String.prototype.replace),Kn=P(String.prototype.indexOf),Ho=P(String.prototype.trim),Bo=P(Number.prototype.toString),jo=P(Boolean.prototype.toString),Ir=typeof BigInt>"u"?null:P(BigInt.prototype.toString),Lr=typeof Symbol>"u"?null:P(Symbol.prototype.toString),z=P(Object.prototype.hasOwnProperty),vt=P(Object.prototype.toString),zo=RegExp.prototype.test,U=function(e,t){return e instanceof RegExp&&(e.lastIndex=0),tn(zo,e,[t])},se=ni(TypeError);function P(r){return function(e){for(var t=arguments.length,n=new Array(t>1?t-1:0),i=1;i<t;i++)n[i-1]=arguments[i];return tn(r,e,n)}}function ni(r){return function(){for(var e=arguments.length,t=new Array(e),n=0;n<e;n++)t[n]=arguments[n];return ti(r,t)}}function $(r,e){let t=arguments.length>2&&arguments[2]!==void 0?arguments[2]:pe;if(Pr&&Pr(r,null),!Je(e))return r;let n=e.length;for(;n--;){let i=e[n];if(typeof i=="string"){let o=t(i);o!==i&&(Io(e)||(e[n]=o),i=o)}r[i]=!0}return r}function Vo(r){for(let e=0;e<r.length;e++)z(r,e)||(r[e]=null);return r}function nn(r){let e=Ae(null);for(let n of qr(r)){var t=Oo(n,2);let i=t[0],o=t[1];z(r,i)&&(Je(o)?e[i]=Vo(o):o&&typeof o=="object"&&o.constructor===Object?e[i]=nn(o):e[i]=o)}return e}function bt(r){let e=Ae(null),t=Mo(r),n=t.length;for(;n--;)e[t[n]]=r[t[n]];return e}function qo(r){switch(typeof r){case"string":return r;case"number":return Bo(r);case"boolean":return jo(r);case"bigint":return Ir?Ir(r):"0";case"symbol":return Lr?Lr(r):"Symbol()";case"undefined":return vt(r);case"function":case"object":{if(r===null)return vt(r);let e=r,t=J(e,"toString");if(typeof t=="function"){let n=t(e);return typeof n=="string"?n:vt(n)}return vt(r)}default:return vt(r)}}function J(r,e){for(;r!==null;){let n=Kr(r,e);if(n){if(n.get)return P(n.get);if(typeof n.value=="function")return P(n.value)}r=Gr(r)}function t(){return null}return t}function Go(r,e){for(;r!==null;){let t=Kr(r,e);if(t)return t.get?P(t.get):null;r=Gr(r)}return null}function Ko(r){if(!r)return!1;try{return U(r,""),!0}catch{return!1}}var Ur=N(["a","abbr","acronym","address","area","article","aside","audio","b","bdi","bdo","big","blink","blockquote","body","br","button","canvas","caption","center","cite","code","col","colgroup","content","data","datalist","dd","decorator","del","details","dfn","dialog","dir","div","dl","dt","element","em","fieldset","figcaption","figure","font","footer","form","h1","h2","h3","h4","h5","h6","head","header","hgroup","hr","html","i","img","input","ins","kbd","label","legend","li","main","map","mark","marquee","menu","menuitem","meter","nav","nobr","ol","optgroup","option","output","p","picture","pre","progress","q","rp","rt","ruby","s","samp","search","section","select","shadow","slot","small","source","spacer","span","strike","strong","style","sub","summary","sup","table","tbody","td","template","textarea","tfoot","th","thead","time","tr","track","tt","u","ul","var","video","wbr"]),Yn=N(["svg","a","altglyph","altglyphdef","altglyphitem","animatecolor","animatemotion","animatetransform","circle","clippath","defs","desc","ellipse","filter","font","g","glyph","glyphref","hkern","image","line","lineargradient","marker","mask","metadata","mpath","path","pattern","polygon","polyline","radialgradient","rect","stop","style","switch","symbol","text","textpath","title","tref","tspan","view","vkern"]),Jn=N(["feBlend","feColorMatrix","feComponentTransfer","feComposite","feConvolveMatrix","feDiffuseLighting","feDisplacementMap","feDistantLight","feDropShadow","feFlood","feFuncA","feFuncB","feFuncG","feFuncR","feGaussianBlur","feImage","feMerge","feMergeNode","feMorphology","feOffset","fePointLight","feSpecularLighting","feSpotLight","feTile","feTurbulence"]),Yo=N(["animate","color-profile","cursor","discard","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","foreignobject","hatch","hatchpath","mesh","meshgradient","meshpatch","meshrow","missing-glyph","script","set","solidcolor","unknown","use"]),Xn=N(["math","menclose","merror","mfenced","mfrac","mglyph","mi","mlabeledtr","mmultiscripts","mn","mo","mover","mpadded","mphantom","mroot","mrow","ms","mspace","msqrt","mstyle","msub","msup","msubsup","mtable","mtd","mtext","mtr","munder","munderover","mprescripts"]),Jo=N(["maction","maligngroup","malignmark","mlongdiv","mscarries","mscarry","msgroup","mstack","msline","msrow","semantics","annotation","annotation-xml","mprescripts","none"]),Nr=N(["#text"]),Fr=N(["accept","action","align","alt","autocapitalize","autocomplete","autopictureinpicture","autoplay","background","bgcolor","border","capture","cellpadding","cellspacing","checked","cite","class","clear","color","cols","colspan","command","commandfor","controls","controlslist","coords","crossorigin","datetime","decoding","default","dir","disabled","disablepictureinpicture","disableremoteplayback","download","draggable","enctype","enterkeyhint","exportparts","face","for","headers","height","hidden","high","href","hreflang","id","inert","inputmode","integrity","ismap","kind","label","lang","list","loading","loop","low","max","maxlength","media","method","min","minlength","multiple","muted","name","nonce","noshade","novalidate","nowrap","open","optimum","part","pattern","placeholder","playsinline","popover","popovertarget","popovertargetaction","poster","preload","pubdate","radiogroup","readonly","rel","required","rev","reversed","role","rows","rowspan","spellcheck","scope","selected","shape","size","sizes","slot","span","srclang","start","src","srcset","step","style","summary","tabindex","title","translate","type","usemap","valign","value","width","wrap","xmlns"]),Zn=N(["accent-height","accumulate","additive","alignment-baseline","amplitude","ascent","attributename","attributetype","azimuth","basefrequency","baseline-shift","begin","bias","by","class","clip","clippathunits","clip-path","clip-rule","color","color-interpolation","color-interpolation-filters","color-profile","color-rendering","cx","cy","d","dx","dy","diffuseconstant","direction","display","divisor","dominant-baseline","dur","edgemode","elevation","end","exponent","fill","fill-opacity","fill-rule","filter","filterunits","flood-color","flood-opacity","font-family","font-size","font-size-adjust","font-stretch","font-style","font-variant","font-weight","fx","fy","g1","g2","glyph-name","glyphref","gradientunits","gradienttransform","height","href","id","image-rendering","in","in2","intercept","k","k1","k2","k3","k4","kerning","keypoints","keysplines","keytimes","lang","lengthadjust","letter-spacing","kernelmatrix","kernelunitlength","lighting-color","local","marker-end","marker-mid","marker-start","markerheight","markerunits","markerwidth","maskcontentunits","maskunits","max","mask","mask-type","media","method","mode","min","name","numoctaves","offset","operator","opacity","order","orient","orientation","origin","overflow","paint-order","path","pathlength","patterncontentunits","patterntransform","patternunits","pointer-events","points","preservealpha","preserveaspectratio","primitiveunits","r","rx","ry","radius","refx","refy","repeatcount","repeatdur","restart","result","rotate","scale","seed","shape-rendering","slope","specularconstant","specularexponent","spreadmethod","startoffset","stddeviation","stitchtiles","stop-color","stop-opacity","stroke-dasharray","stroke-dashoffset","stroke-linecap","stroke-linejoin","stroke-miterlimit","stroke-opacity","stroke","stroke-width","style","surfacescale","systemlanguage","tabindex","tablevalues","targetx","targety","transform","transform-origin","text-anchor","text-decoration","text-orientation","text-rendering","textlength","type","u1","u2","unicode","values","vector-effect","viewbox","visibility","version","vert-adv-y","vert-origin-x","vert-origin-y","width","word-spacing","wrap","writing-mode","xchannelselector","ychannelselector","x","x1","x2","xmlns","y","y1","y2","z","zoomandpan"]),Wr=N(["accent","accentunder","align","bevelled","close","columnalign","columnlines","columnspacing","columnspan","denomalign","depth","dir","display","displaystyle","encoding","fence","frame","height","href","id","largeop","length","linethickness","lquote","lspace","mathbackground","mathcolor","mathsize","mathvariant","maxsize","minsize","movablelimits","notation","numalign","open","rowalign","rowlines","rowspacing","rowspan","rspace","rquote","scriptlevel","scriptminsize","scriptsizemultiplier","selection","separator","separators","stretchy","subscriptshift","supscriptshift","symmetric","voffset","width","xmlns"]),en=N(["xlink:href","xml:id","xlink:title","xml:space","xmlns:xlink"]),Xo=M(/{{[\w\W]*|^[\w\W]*}}/g),Zo=M(/<%[\w\W]*|^[\w\W]*%>/g),Qo=M(/\${[\w\W]*/g),Hr=M(/{{|}}|\${|<%|%>/),ea=M(/[^\t\n\f\r ]/),Br=M(/\u0000/g),ta=M(/^data-[\-\w.\u00B7-\uFFFF]+$/),na=M(/^aria-[\-\w]+$/),jr=M(/^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|matrix):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i),ia=M(/^(?:\w+script|data):/i),ra=M(/[\u0000-\u0020\u00A0\u1680\u180E\u2000-\u2029\u205F\u3000]/g),sa=M(/^html$/i),oa=M(/^[a-z][.\w]*(-[.\w]+)+$/i),Qn=M(/<[/\w!]/g),aa=M(/<[/\w]/g),la=M(/<[/\w]|^-?>|--!?>|<!-$/g),ca=M(/<\/no(script|embed|frames)/i),zr=M(/\/>/i),ua=M(/((--!?|])>)|<\/(style|script|title|xmp|textarea|noscript|iframe|noembed|noframes)/i),da=M(/^[\r\n\t ]+/),R={element:1,text:3,processingInstruction:7,comment:8,document:9,documentFragment:11},pa=N($({},["style","script","xmp","iframe","noembed","noframes","plaintext","noscript"])),fa=N($({},["textarea","title"])),ha=N($({},["area","base","basefont","bgsound","br","col","embed","frame","hr","img","input","keygen","link","meta","param","source","track","wbr"])),ma=function(){return typeof window>"u"?null:window},ga=function(e,t){if(typeof e!="object"||typeof e.createPolicy!="function")return null;let n=null,i="data-tt-policy-suffix";t&&t.hasAttribute(i)&&(n=t.getAttribute(i));let o="dompurify"+(n?"#"+n:"");try{return e.createPolicy(o,{createHTML(l){return l},createScriptURL(l){return l}})}catch{return console.warn("TrustedTypes policy "+o+" could not be created."),null}},Vr=function(){return{afterSanitizeAttributes:[],afterSanitizeElements:[],afterSanitizeShadowDOM:[],beforeSanitizeAttributes:[],beforeSanitizeElements:[],beforeSanitizeShadowDOM:[],uponSanitizeAttribute:[],uponSanitizeElement:[],uponSanitizeShadowNode:[]}},Ee=function(e,t,n,i){return z(e,t)&&Je(e[t])?$(i.base?bt(i.base):{},e[t],i.transform):n},ei=function(e,t,n){let i=z(e,t)?e[t]:void 0;return i&&typeof i=="object"?nn(i):n};function Jr(){let r=arguments.length>0&&arguments[0]!==void 0?arguments[0]:ma(),e=h=>Jr(h);if(e.version="3.5.1",e.removed=[],!r||!r.document||r.document.nodeType!==R.document||!r.Element)return e.isSupported=!1,e;let t=r.document,n=t,i=n.currentScript,o=r.HTMLTemplateElement,l=r.Node,p=r.Element,u=r.NodeFilter,y=r.DOMParser,m=r.MutationObserver,v=r.trustedTypes,E=p.prototype,w=J(E,"remove"),T=J(E,"removeChild"),x=J(E,"removeAttributeNode"),K=J(E,"nextSibling"),C=J(E,"childNodes"),F=J(E,"parentNode"),fe=J(E,"shadowRoot"),Xe=J(E,"attributes"),Ze=l&&l.prototype?J(l.prototype,"nodeType"):null,Le=l&&l.prototype?J(l.prototype,"nodeName"):null,si=l&&l.prototype?J(l.prototype,"ownerDocument"):null,V=function(s){return Ze?Ze(s):s.nodeType},oe=function(s){return Le?Le(s):s.nodeName},oi=Go(E,"namespaceURI"),wt=function(s){return oi?oi(s):s.namespaceURI},ts=function(s){return V(s)===R.element?Xe(s):null};if(typeof o=="function"){let h=t.createElement("template");h.content&&h.content.ownerDocument&&(t=h.content.ownerDocument)}let Y,Se="",on,ai=!1,Qe=0,li=function(){if(Qe>0)throw se('A configured TRUSTED_TYPES_POLICY callback (createHTML or createScriptURL) must not call DOMPurify.sanitize, as that causes infinite recursion. Do not pass a policy whose callbacks wrap DOMPurify as TRUSTED_TYPES_POLICY; see the "DOMPurify and Trusted Types" section of the README.')},et=function(s){li(),Qe++;try{return Y.createHTML(s)}finally{Qe--}},ci=function(s){return Y&&fn?et(s):s},ns=function(s){li(),Qe++;try{return Y.createScriptURL(s)}finally{Qe--}},is=function(){return ai||(on=ga(v,i),ai=!0),on},Et=t,an=Et.implementation,rs=Et.createNodeIterator,ss=Et.createDocumentFragment,os=Et.getElementsByTagName,as=n.importNode,L=Vr();e.isSupported=typeof qr=="function"&&typeof F=="function"&&an&&an.createHTMLDocument!==void 0;let ls=Xo,cs=Zo,us=Qo,ds=ta,ps=na,fs=ia,hs=ra,ms=oa,ui=jr,O=null,ln=$({},[...Ur,...Yn,...Jn,...Xn,...Nr]),D=null,cn=$({},[...Fr,...Zn,...Wr,...en]),Q=null,tt=null,di=null,he=Object.seal(Ae(null,{tagCheck:{writable:!0,configurable:!1,enumerable:!0,value:null},attributeCheck:{writable:!0,configurable:!1,enumerable:!0,value:null}})),pi=!0,un=!0,fi=!1,dn=!0,ae=!1,Te=!0,_e=!1,At=!1,St=null,Tt=null,pn=!1,Ue=!1,_t=!1,fn=!1,hi=!0,mi=!1,gi="user-content-",hn=!0,mn=!1,le=null,$e=null,Ne=!1,xe=null,vi=$({},["annotation-xml","audio","colgroup","desc","foreignobject","head","iframe","math","mi","mn","mo","ms","mtext","noembed","noframes","noscript","plaintext","script","selectedcontent","style","svg","template","thead","title","video","xmp"]),bi=null,yi=$({},["audio","video","img","source","image","track"]),wi=null,Ei=$({},["alt","class","for","id","label","name","pattern","placeholder","role","summary","title","value","style","xmlns"]),$t="http://www.w3.org/1998/Math/MathML",xt="http://www.w3.org/2000/svg",X="http://www.w3.org/1999/xhtml",Fe=X,gn=!1,Ai=null,gs=$({},[$t,xt,X],Gn),vs=N($({},["mi","mo","mn","ms","mtext"])),vn=null,bs=N($({},["annotation-xml"])),bn=null,ys=N(Ae(null)),ws=$({},["title","style","font","a","script"]),We=null,Es=["application/xhtml+xml","text/html"],As="text/html",I=null,nt=null,kt=null,Ss=t.createElement("form"),Si=function(s){return s instanceof RegExp||s instanceof Function},Rt=function(){let s=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};(!s||typeof s!="object")&&(s={}),s=nn(s),We=Es.indexOf(s.PARSER_MEDIA_TYPE)===-1?As:s.PARSER_MEDIA_TYPE,I=We==="application/xhtml+xml"?Gn:pe,O=Ee(s,"ALLOWED_TAGS",ln,{transform:I}),D=Ee(s,"ALLOWED_ATTR",cn,{transform:I}),Ai=Ee(s,"ALLOWED_NAMESPACES",gs,{transform:Gn}),wi=Ee(s,"ADD_URI_SAFE_ATTR",Ei,{transform:I,base:Ei}),bi=Ee(s,"ADD_DATA_URI_TAGS",yi,{transform:I,base:yi}),xe=Ee(s,"FORBID_CONTENTS",vi,{transform:I}),tt=Ee(s,"FORBID_TAGS",Ae(null),{transform:I}),di=Ee(s,"FORBID_ATTR",Ae(null),{transform:I}),Ne=z(s,"USE_PROFILES")?s.USE_PROFILES&&typeof s.USE_PROFILES=="object"?nn(s.USE_PROFILES):s.USE_PROFILES:!1,pi=s.ALLOW_ARIA_ATTR!==!1,un=s.ALLOW_DATA_ATTR!==!1,fi=s.ALLOW_UNKNOWN_PROTOCOLS||!1,dn=s.ALLOW_SELF_CLOSE_IN_ATTR!==!1,ae=s.SAFE_FOR_TEMPLATES||!1,Te=s.SAFE_FOR_XML!==!1,_e=s.WHOLE_DOCUMENT||!1,Ue=s.RETURN_DOM||!1,_t=s.RETURN_DOM_FRAGMENT||!1,fn=s.RETURN_TRUSTED_TYPE||!1,pn=s.FORCE_BODY||!1,hi=s.SANITIZE_DOM!==!1,mi=s.SANITIZE_NAMED_PROPS||!1,hn=s.KEEP_CONTENT!==!1,mn=s.IN_PLACE||!1,ui=Ko(s.ALLOWED_URI_REGEXP)?s.ALLOWED_URI_REGEXP:jr,Fe=typeof s.NAMESPACE=="string"?s.NAMESPACE:X,vn=ei(s,"MATHML_TEXT_INTEGRATION_POINTS",vs),bn=ei(s,"HTML_INTEGRATION_POINTS",bs);let a=ei(s,"CUSTOM_ELEMENT_HANDLING",ys);if(Q=Ae(null),z(a,"tagNameCheck")&&Si(a.tagNameCheck)&&(Q.tagNameCheck=a.tagNameCheck),z(a,"attributeNameCheck")&&Si(a.attributeNameCheck)&&(Q.attributeNameCheck=a.attributeNameCheck),z(a,"allowCustomizedBuiltInElements")&&typeof a.allowCustomizedBuiltInElements=="boolean"&&(Q.allowCustomizedBuiltInElements=a.allowCustomizedBuiltInElements),M(Q),ae&&(un=!1),_t&&(Ue=!0),Ne&&((z(s,"ALLOWED_TAGS")||z(s,"ALLOWED_ATTR"))&&typeof console<"u"&&typeof console.warn=="function"&&console.warn("DOMPurify: USE_PROFILES overrides ALLOWED_TAGS and ALLOWED_ATTR. Do not use these options together."),O=$({},Nr),D=Ae(null),Ne.html===!0&&($(O,Ur),$(D,Fr)),Ne.svg===!0&&($(O,Yn),$(D,Zn),$(D,en)),Ne.svgFilters===!0&&($(O,Jn),$(D,Zn),$(D,en)),Ne.mathMl===!0&&($(O,Xn),$(D,Wr),$(D,en))),he.tagCheck=null,he.attributeCheck=null,z(s,"ADD_TAGS")&&(typeof s.ADD_TAGS=="function"?he.tagCheck=s.ADD_TAGS:Je(s.ADD_TAGS)&&(O===ln&&(O=bt(O)),$(O,s.ADD_TAGS,I))),z(s,"ADD_ATTR")&&(typeof s.ADD_ATTR=="function"?he.attributeCheck=s.ADD_ATTR:Je(s.ADD_ATTR)&&(D===cn&&(D=bt(D)),$(D,s.ADD_ATTR,I))),z(s,"ADD_FORBID_CONTENTS")&&Je(s.ADD_FORBID_CONTENTS)&&(xe===vi&&(xe=bt(xe)),$(xe,s.ADD_FORBID_CONTENTS,I)),hn&&(O["#text"]=!0),_e&&$(O,["html","head","body"]),O.table&&(O.tbody=!0,delete tt.tbody),s.TRUSTED_TYPES_POLICY){if(typeof s.TRUSTED_TYPES_POLICY.createHTML!="function")throw se('TRUSTED_TYPES_POLICY configuration option must provide a "createHTML" hook.');if(typeof s.TRUSTED_TYPES_POLICY.createScriptURL!="function")throw se('TRUSTED_TYPES_POLICY configuration option must provide a "createScriptURL" hook.');let c=Y;Y=s.TRUSTED_TYPES_POLICY;try{Se=et("")}catch(d){throw Y=c,d}}else s.TRUSTED_TYPES_POLICY===null?(Y=void 0,Se=""):(Y===void 0&&(Y=is()),Y&&typeof Se=="string"&&(Se=et("")));nt=N(s)},Ti=$({},[...Yn,...Jn,...Yo]),_i=$({},[...Xn,...Jo]),Ts=function(s,a,c){return a===X?s==="svg":a===$t?s==="svg"&&(c==="annotation-xml"||vn[c]):!!Ti[s]},_s=function(s,a,c){return a===X?s==="math":a===xt?s==="math"&&bn[c]:!!_i[s]},$s=function(s,a,c){return a===xt&&!bn[c]||a===$t&&!vn[c]?!1:!_i[s]&&(ws[s]||!Ti[s])},xs=function(s){let a=wt(s),c=pe(oe(s)),d=F(s),b=Fe,A="template";return d&&V(d)===R.element&&(b=wt(d),A=pe(oe(d))),Ai[a]?a===xt?Ts(c,b,A):a===$t?_s(c,b,A):a===X?$s(c,b,A):We==="application/xhtml+xml":!1},me=function(s){ht(e.removed,{element:s}),Ri(s);try{F(s).removeChild(s)}catch{if(w(s),!F(s))throw se("a node selected for removal could not be detached from its tree and cannot be safely returned; refusing to sanitize in place")}},$i=function(s,a,c){try{x(s,a)}catch{try{s.removeAttribute(c)}catch{}}},ks=function(s){it(s);let a=C(s);a&&q(Or(a),c=>{try{T(s,c)}catch{}}),V(s)===R.element&&yn(s,!1)},He=function(s,a,c){if(!c)try{c=a.getAttributeNode(s)}catch{c=null}if(ht(e.removed,{attribute:c||null,from:a}),c)$i(a,c,s);else try{a.removeAttribute(s)}catch{}if(s==="is")if(Ue||_t)try{me(a)}catch{}else try{a.setAttribute(s,"")}catch{}},yn=function(s,a){let c=Xe(s);if(c)for(let d=c.length-1;d>=0;--d){let b=c[d],A=b&&b.name;typeof A=="string"&&!(a&&D[I(A)])&&$i(s,b,A)}},wn=function(s,a){let c=arguments.length>2&&arguments[2]!==void 0?arguments[2]:!1,d=[s];for(;d.length>0;){let b=d.pop();if(a(b)===!1)continue;if(c&&V(b)===R.element){let S=fe(b);Be(S)&&d.push(S)}let A=C(b);if(A)for(let S=A.length-1;S>=0;--S)d.push(A[S])}},it=function(s){wn(s,a=>{V(a)===R.element&&yn(a,!0)})},En=function(s){let a=[];return wn(s,c=>{a.push(c)},!0),a},Rs=function(s){let a=null;return m&&q(s,c=>{V(c)===R.element&&I(oe(c))==="selectedcontent"&&(a=a||new m(()=>{}),a.observe(c,{childList:!0}))}),a},Ps=function(s){q(s.takeRecords(),a=>{q(a.addedNodes,it),q(a.removedNodes,it)}),s.disconnect()},Cs=function(s,a){let c=Vn();q(En(s),d=>{V(d)===R.element&&qn(c,d)}),q(a,d=>{V(d)===R.element&&!mt(c,d)&&yn(d,!0)})},xi=function(s,a){let c=!1;return q(e.removed,d=>{d.element&&(c=c||d.element===s,it(d.element))}),Cs(s,a),c},An=function(s,a){ks(s),xi(s,a)},ki=8,Os=function(s,a){let c=le,d=null,b=()=>(d||(d=Vn(),q(a,A=>{qn(d,A)})),d);for(let A=0;;A++){let S=En(s),k=[s],ce=!1;if(q(S,te=>{V(te)===R.documentFragment?ht(k,te):!ce&&!mt(c,te)&&(ce=mt(b(),te))}),!ce)return;if(A>=ki)throw se("the tree kept changing during in-place sanitization; refusing to return it");q(k,(te,ne)=>{Ds(te,ne>0,s,b())})}},Ds=function(s,a,c,d){let b=Pt(s),A;for(;A=b.nextNode();)!mt(d,A)||mt(le,A)||(a&&ee(L.uponSanitizeShadowNode,A,null),_n(A,c))},Ms=function(s){if(!le)return;qn(le,s);let a=Dr($e,s);if(a!==void 0){if(a>=ki)throw se("the tree kept changing during in-place sanitization; refusing to return it");Mr($e,s,a+1)}},Ri=function(s){le&&(No(le,s),Dr($e,s)===void 0&&Mr($e,s,0))},Pi=function(s,a){return Te?s==="patchsrc"?!0:s==="for"&&a!=="label"&&a!=="output":!1},Is=function(s){Te&&wn(s,a=>{let c=V(a);if(c===R.processingInstruction||c===R.comment&&U(aa,a.data)){try{w(a)}catch{}return!1}if(c===R.element){let d=a,b=I(oe(a));try{d.hasAttribute&&d.hasAttribute("patchsrc")&&d.removeAttribute("patchsrc"),d.hasAttribute&&d.hasAttribute("for")&&Pi("for",b)&&d.removeAttribute("for")}catch{}}return!0})},Ci=function(s){let a=null,c=null;if(pn)s="<remove></remove>"+s;else{let A=Wo(s,da);c=A&&A[0]}We==="application/xhtml+xml"&&Fe===X&&(s='<html xmlns="http://www.w3.org/1999/xhtml"><head></head><body>'+s+"</body></html>");let d=Y?et(s):s;if(Fe===X)try{a=new y().parseFromString(d,We)}catch{}if(!a||!a.documentElement){a=an.createDocument(Fe,"template",null);try{a.documentElement.innerHTML=gn?Se:d}catch{}}let b=a.body||a.documentElement;return s&&c&&b.insertBefore(t.createTextNode(c),b.childNodes[0]||null),Fe===X?os.call(a,_e?"html":"body")[0]:_e?a.documentElement:b},Pt=function(s){let a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:!1,c=si?si(s):s.ownerDocument;return rs.call(c||s,s,(a?0:u.SHOW_ELEMENT)|u.SHOW_COMMENT|u.SHOW_TEXT|u.SHOW_PROCESSING_INSTRUCTION|u.SHOW_CDATA_SECTION,null)},Ct=function(s){return s=gt(s,ls," "),s=gt(s,cs," "),s=gt(s,us," "),s},Sn=function(s){var a;Tn(s);let c=(a=s.querySelectorAll)===null||a===void 0?void 0:a.call(s,"template");c&&q(c,d=>{Be(d.content)&&Sn(d.content)})},Ls="table,tbody,thead,tfoot,tr,colgroup",Us=$({},["caption","colgroup","col","thead","tbody","tfoot","tr","td","th","style","script","template"]),Ns=function(s){var a;if(We==="application/xhtml+xml")return;let c=(a=s.querySelectorAll)===null||a===void 0?void 0:a.call(s,Ls);!c||c.length===0||q(c,d=>{q(Or(C(d)),b=>{let A=V(b);if(!(A===R.text?U(ea,b.data):A===R.element&&!Us[pe(oe(b))]))return;let S=d;for(;S&&pe(oe(S))!=="table";)S=S===s?null:F(S);let k=S&&S!==s?F(S):null;if(k)try{k.insertBefore(b,S)}catch{}})})},Tn=function(s){Ns(s),s.normalize();let a=Pt(s,!0),c=null,d=a.nextNode();for(;d;){let b=d.data;if(U(Br,b)&&(b=gt(b,Br,""),d.data=b),U(Hr,b)&&(b=Ct(b),d.data=b),b&&V(d)===R.text){if(c){let A=c.data,S=A[A.length-1]+b[0];U(Hr,S)&&(c.data=Ct(A+b[0]))}c=d}d=a.nextNode()}},Ot=function(s){let a=Le?Le(s):null;return typeof a!="string"||I(a)!=="form"?!1:typeof s.nodeName!="string"||typeof s.textContent!="string"||typeof s.removeChild!="function"||s.attributes!==Xe(s)||typeof s.removeAttribute!="function"||typeof s.removeAttributeNode!="function"||typeof s.getAttributeNode!="function"||typeof s.setAttribute!="function"||typeof s.namespaceURI!="string"||typeof s.insertBefore!="function"||typeof s.hasChildNodes!="function"||s.nodeType!==Ze(s)||s.childNodes!==C(s)},Oi=function(s){if(!Ze||typeof s!="object"||s===null)return null;try{let a=Ze(s);return typeof a=="number"?a:null}catch{return null}},Be=function(s){return Oi(s)===R.documentFragment},rt=function(s){return Oi(s)!==null};function ee(h,s,a){h.length!==0&&q(h,c=>{c.call(e,s,a,nt)})}let Fs=function(s,a){let c=!!ha[a],d=!!pa[a];return!c&&!d&&!fa[a]||wt(s)!==X?!1:c?s.hasChildNodes():rt(s.firstElementChild)?!0:d&&typeof s.textContent=="string"&&U(Qn,s.textContent)},Ws=function(s,a,c,d){return!!(Te&&c===R.element&&!(a==="body"&&F(s)===d)&&s.hasChildNodes()&&!rt(s.firstElementChild)&&U(Qn,s.textContent)&&U(Qn,s.innerHTML)||Te&&c===R.element&&Fs(s,a)||c===R.processingInstruction||Te&&c===R.comment&&U(la,s.data))},Dt=function(s,a){if(s instanceof RegExp)return U(s,a);if(s instanceof Function){for(var c=arguments.length,d=new Array(c>2?c-2:0),b=2;b<c;b++)d[b-2]=arguments[b];return!!s(a,...d)}return!1},Hs=function(s,a,c){if(!tt[a]&&Ii(a)&&Dt(Q.tagNameCheck,a))return!1;if(hn&&!xe[a]&&!xe[pe(a)]){let d=F(s),b=C(s);if(b&&d&&s!==c){let A=b.length;for(let S=A-1;S>=0;--S)d.insertBefore(b[S],K(s))}}return me(s),!0},Di=function(s,a,c,d){return s.length===0?a:a===c||a===d?bt(a):a},st=function(s,a){return s===a||F(s)!==null?!1:(mn&&it(s),Ri(s),!0)},Bs=function(s,a){if(Ms(s),ee(L.beforeSanitizeElements,s,null),st(s,a))return!0;if(Ot(s))return me(s),!0;let c=I(oe(s)),d=V(s);if(O=Di(L.uponSanitizeElement,O,ln,St),ee(L.uponSanitizeElement,s,{tagName:c,allowedTags:O}),st(s,a))return!0;if(Ws(s,c,d,a))return me(s),!0;if((tt[c]||!(he.tagCheck instanceof Function&&he.tagCheck(c))&&!O[c])&&Hs(s,c,a))return!0;if(d===R.element&&!xs(s)||(c==="noscript"||c==="noembed"||c==="noframes")&&U(ca,s.innerHTML))return me(s),!0;if(ae&&d===R.text){let b=s.textContent,A=Ct(b);b!==A&&(ht(e.removed,{element:s.cloneNode()}),s.textContent=A)}return ee(L.afterSanitizeElements,s,null),st(s,a)},Mi=function(s,a,c){if(di[a]||Pi(a,s)||hi&&(a==="id"||a==="name")&&(c in t||c in Ss))return!1;let d=D[a]||he.attributeCheck instanceof Function&&he.attributeCheck(a,s);if(un&&U(ds,a)||pi&&U(ps,a))return!0;if(!d)return Ii(s)&&Dt(Q.tagNameCheck,s)&&Dt(Q.attributeNameCheck,a,s)||a==="is"&&Q.allowCustomizedBuiltInElements&&Dt(Q.tagNameCheck,c);if(wi[a])return!0;let b=gt(c,hs,"");return U(ui,b)||(a==="src"||a==="xlink:href"||a==="href")&&s!=="script"&&Kn(c,"data:")===0&&bi[s]||fi&&!U(fs,b)?!0:!c},js=$({},["annotation-xml","color-profile","font-face","font-face-format","font-face-name","font-face-src","font-face-uri","missing-glyph"]),Ii=function(s){return!js[pe(s)]&&U(ms,s)},zs=function(s,a,c,d){if(Y&&typeof v=="object"&&typeof v.getAttributeType=="function"&&!c)switch(v.getAttributeType(s,a)){case"TrustedHTML":return et(d);case"TrustedScriptURL":return ns(d)}return d},Vs=function(s,a,c,d){try{return c?s.setAttributeNS(c,a,d):s.setAttribute(a,d),Ot(s)?(me(s),!1):!0}catch{return He(a,s),!1}},Li=function(s,a){return Te&&U(ua,a)?!0:pe(s)==="attributename"&&Kn(a,"href")!==-1},qs=function(s,a){if(ee(L.beforeSanitizeAttributes,s,null),st(s,a))return;let c=ts(s);if(!c||Ot(s))return;D=Di(L.uponSanitizeAttribute,D,cn,Tt);let d={attrName:"",attrValue:"",keepAttr:!0,allowedAttributes:D,forceKeepAttr:void 0},b=c.length,A=I(oe(s));for(;b--;){let S=c[b];if(!S)continue;let k=S.name,ce=S.namespaceURI,te=S.value,ne=I(k),ke=te,W=k==="value"?ke:Ho(ke),B=!1;if(d.attrName=ne,d.attrValue=W,d.keepAttr=!0,d.forceKeepAttr=void 0,ee(L.uponSanitizeAttribute,s,d),W=d.attrValue,mi&&(ne==="id"||ne==="name")&&Kn(W,gi)!==0&&(He(k,s,S),W=gi+W,B=!0),Li(k,W)){He(k,s,S);continue}if(!d.forceKeepAttr){if(!d.keepAttr){He(k,s,S);continue}if(!dn&&U(zr,W)){He(k,s,S);continue}if(ae&&(W=Ct(W)),!Mi(A,ne,W)){He(k,s,S);continue}W=zs(A,ne,ce,W),W!==ke&&Vs(s,k,ce,W)&&B&&Cr(e.removed)}}ee(L.afterSanitizeAttributes,s,null),st(s,a)},_n=function(s,a){Bs(s,a),qs(s,a),Be(s.content)&&$n(s.content)},$n=function(s){let a=null,c=Pt(s);for(ee(L.beforeSanitizeShadowDOM,s,null);a=c.nextNode();)if(ee(L.uponSanitizeShadowNode,a,null),_n(a,s),V(a)===R.element){let d=fe(a);Be(d)&&(xn(d),$n(d))}ae&&Tn(s),ee(L.afterSanitizeShadowDOM,s,null)},xn=function(s){let a=[{node:s,shadow:null}];for(;a.length>0;){let c=a.pop();if(c.shadow){$n(c.shadow);continue}let d=c.node,b=V(d)===R.element,A=C(d);if(A)for(let S=A.length-1;S>=0;--S)a.push({node:A[S],shadow:null});if(b){let S=Le?Le(d):null;if(typeof S=="string"&&I(S)==="template"){let k=d.content;Be(k)&&a.push({node:k,shadow:null})}}if(b){let S=fe(d);Be(S)&&a.push({node:null,shadow:S},{node:S,shadow:null})}}},Gs=function(s){let a=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},c=null,d=null,b=null,A=null;if(gn=!s,gn&&(s="<!-->"),typeof s!="string"&&!rt(s)&&(s=qo(s),typeof s!="string"))throw se("dirty is not a string, aborting");if(!e.isSupported)return s;At?(O=St,D=Tt):Rt(a),kt=nt,e.removed=[];let S=mn&&typeof s!="string"&&rt(s),k=[],ce=le,te=$e;if(S){Is(s),k=En(s);let B=oe(s);if(typeof B=="string"){let ot=I(B);if(!O[ot]||tt[ot])throw An(s,k),se("root node is forbidden and cannot be sanitized in-place")}if(Ot(s))throw An(s,k),se("root node is clobbered and cannot be sanitized in-place");le=Vn(),$e=Fo()}else if(rt(s)){c=Ci("<!---->");let B=c.ownerDocument;d=B.importNode(s,!0);let ot=d.nodeType===R.element&&wt(d)===X;ot&&B.body&&d.nodeName==="BODY"?(B.documentElement.replaceChild(d,B.body),c=d):ot&&d.nodeName==="HTML"?(B.replaceChild(d,B.documentElement),c=d):c.appendChild(d),xn(c)}else{if(!Ue&&!ae&&!_e&&s.indexOf("<")===-1)return ci(s);if(c=Ci(s),!c)return Ue?null:fn?Se:""}c&&pn&&me(c.firstChild);let ne=S?s:c,ke=null;try{S&&(ke=Rs(k),xn(s));let B=Pt(ne);for(;b=B.nextNode();)_n(b,ne);S&&Os(s,k)}catch(B){throw S&&An(s,k),B}finally{ke&&Ps(ke),le=ce,$e=te}if(S){if(xi(s,k))throw se("a node selected for removal could not be safely returned; refusing to sanitize in place");return ae&&Sn(s),s}if(Ue){if(ae&&Sn(c),_t)for(A=ss.call(c.ownerDocument);c.firstChild;)A.appendChild(c.firstChild);else A=c;return(D.shadowroot||D.shadowrootmode)&&(A=as.call(n,A,!0)),A}ae&&Tn(c);let W=_e?c.outerHTML:c.innerHTML;return _e&&O["!doctype"]&&c.ownerDocument&&c.ownerDocument.doctype&&c.ownerDocument.doctype.name&&U(sa,c.ownerDocument.doctype.name)&&(W="<!DOCTYPE "+c.ownerDocument.doctype.name+`>
`+W),ci(W)};return e.sanitize=function(h){let s=arguments.length>1&&arguments[1]!==void 0?arguments[1]:{},a=kt,c=O,d=D,b=e.removed;kt=null;try{return Gs(h,s)}finally{kt=a,a&&(At||Rt(a),O=c,D=d,e.removed=b)}},e.setConfig=function(){let h=arguments.length>0&&arguments[0]!==void 0?arguments[0]:{};Rt(h),At=!0,St=O,Tt=D},e.clearConfig=function(){nt=null,At=!1,St=null,Tt=null,Y=on,Se=""},e.isValidAttribute=function(h,s,a){nt||Rt({});let c=I(h),d=I(s);return typeof a=="string"&&(Li(s,a)||!dn&&U(zr,a))?!1:Mi(c,d,a)},e.addHook=function(h,s){typeof s=="function"&&z(L,h)&&ht(L[h],s)},e.removeHook=function(h,s){if(z(L,h)){if(s!==void 0){let a=Lo(L[h],s);return a===-1?void 0:Uo(L[h],a,1)[0]}return Cr(L[h])}},e.removeHooks=function(h){z(L,h)&&(L[h]=[])},e.removeAllHooks=function(){L=Vr()},e}var ii=Jr();var yt=class extends ve{constructor(e){if(super(e),this.it=g,e.type!==Z.CHILD)throw Error(this.constructor.directiveName+"() can only be used in child bindings")}render(e){if(e===g||e==null)return this._t=void 0,this.it=e;if(e===j)return e;if(typeof e!="string")throw Error(this.constructor.directiveName+"() called with a non-string value");if(e===this.it)return this._t;this.it=e;let t=[e];return t.raw=t,this._t={_$litType$:this.constructor.resultType,strings:t,values:[]}}};yt.directiveName="unsafeHTML",yt.resultType=1;var Xr=ze(yt);var va="a abbr address article aside b bdi bdo blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var".split(" "),ba="href src alt title width height colspan rowspan scope lang dir start target align valign bgcolor border cellpadding cellspacing datetime open".split(" ");ii.addHook("afterSanitizeAttributes",r=>{r.nodeName==="A"&&r.setAttribute("rel","noopener")});function ya(r){return ii.sanitize(r,{ALLOWED_TAGS:va,ALLOWED_ATTR:ba,ALLOW_DATA_ATTR:!1,ALLOW_ARIA_ATTR:!1})}function Zr(r,e){return f`${Xr(ya(cr(r,e)))}`}var Qr=ie`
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
`;var rn="otpCode",ri="back:",sn=class extends re{static styles=[we,Qr];static properties={instanceId:{attribute:"instance-id"}};#n=null;#s=null;#r=null;#e=0;#t=null;#i=qt(null);#o={};#c={};#d={};#a=null;#l=null;#f=null;#h=!1;#g=!1;#m=!1;#u=null;#p=!1;#b=!1;constructor(){super(),this.instanceId=null}get currentStep(){return this.#t}get loaded(){return this.#t!==null}restartsOn(e){return e.has("instanceId")||super.restartsOn(e)}async refresh(){let e=this.#n;if(e===null)return;this.#y();let t=this.#s=new AbortController;try{let n=await e.api.currentStep(e.instanceId,t.signal);t.signal.aborted||(this.#l=null,this.#m=!1,this.#g&&=n.status==="running",this.#E(e,n))}catch(n){if(t.signal.aborted)return;let i=H.from(n);this.#m=this.#g&&(i.status===403||i.status===404),this.#m?(this.#g=!1,this.#v(),this.requestUpdate(),this.#p&&(this.#p=!1,this.moveFocus("h2"))):this.#l=this.errorText(i),this.requestUpdate()}}focus(e){this.renderRoot.querySelector("h2")?.focus(e)}forget(){this.#v(),this.#m=!1}start(){this.stop();let e=this.instanceId??"";this.#t!==null&&this.#t.instanceId!==e&&this.#v(),this.#l=null,this.#f=null,this.#g=!1,this.#m=!1;let t=this.connect();e===""||t===null||(this.#n={instanceId:e,api:t},this.#p=this.#b,this.#b=!1,this.refresh())}stop(){this.#n=null,this.#y(),this.#e=0,this.#p=!1;for(let[e,t]of Object.entries(this.#c))t.status==="checking"&&delete this.#c[e]}#y(){this.#s?.abort(),this.#s=null,this.#r!==null&&(clearTimeout(this.#r),this.#r=null)}#v(){this.#t=null,this.#i=qt(null),this.#o={},this.#c={},this.#d={},this.#a=null,this.#h=!1}#E(e,t){let n=this.#t,i=n?.step!==t.step||n.status!==t.status;if(i&&(this.#v(),this.#i=qt(t.ui),this.#o=ar(this.#i.fields,t.context)),this.#t=t,this.#A(t),this.requestUpdate(),t.interactive&&this.#a===null&&this.#x(e,t),!i){this.#p&&=t.status==="running";return}this.#p&&t.status!=="running"&&(this.#p=!1,this.moveFocus("h2")),this.#T("wf-step-change",t),t.finished&&this.#T("wf-finished",t)}#A(e){if(e.status!=="running"){this.#e=0;return}this.#e||=Date.now(),this.#h=Date.now()-this.#e>=12e4,this.#h?this.#e=0:this.#r=setTimeout(()=>{this.refresh()},800)}async#x(e,t){let n=this.#i.template;if(!(n===null||this.#s===null))try{let{body:i}=await e.api.template(n,this.#s.signal);this.#n===e&&this.#t===t&&(this.#a=Zr(i,t.context),this.requestUpdate())}catch{}}#T(e,t){this.emit(e,{instanceId:t.instanceId,step:t.step,status:t.status,finished:t.finished})}get#w(){return this.#f!==null||Object.values(this.#c).some(e=>e.status==="checking")}async send(e){let t=this.#n,n=this.#t;if(t===null||n===null||this.#w)return;let i=this.#_(t,n,e);this.#d={},await this.#$(t,e,async()=>{let o=lr(this.#i.fields,this.#o);await t.api.sendEvent(t.instanceId,e,o,i),this.#u=null})}#_(e,t,n){let{instanceId:i}=e,o=this.#u,p=o?.instanceId===i&&o.step===t.step&&o.event===n?o.key:pr();return this.#u={instanceId:i,step:t.step,event:n,key:p},p}async back(){let e=this.#n,t=this.#t;if(e!==null&&t?.canGoBack&&!this.#w){let n=this.#_(e,t,ri);await this.#$(e,ri,async()=>{let{id:i}=await e.api.back(e.instanceId,n);this.#u=null,i!==e.instanceId&&this.instanceId===e.instanceId&&(this.#b=!0,this.setAttribute("instance-id",i),await this.updateComplete)})}}async#$(e,t,n){this.#f=t,this.#l=null,this.requestUpdate();try{await n()}catch(o){let l=H.from(o);l.code!=="network"&&(this.#u=null),this.#n===e&&(this.#f=null,this.#k(l));return}if(this.#n!==e){this.#n?.instanceId===e.instanceId&&this.refresh();return}this.#p=!0,this.#g=!0;let i=this.#t;await this.refresh(),this.#n===e&&(this.#f=null,this.#l!==null&&this.#t===i&&this.#v(),this.requestUpdate())}#k(e){let t={};for(let{name:n}of this.#i.fields){let i=e.fields[n]?.[0];typeof i=="string"&&i!==""&&(t[n]=i)}e.code==="input_rejected"&&Object.keys(t).length>0?(this.#d=t,t[rn]!==void 0&&(this.#o[rn]=""),this.requestUpdate(),this.moveFocus('[aria-invalid="true"]')):(this.#l=this.errorText(e),this.requestUpdate())}#R(){this.#l=null,this.requestUpdate(),this.#u!==null&&this.#u.step===this.#t?.step?this.#u.event===ri?this.back():this.send(this.#u.event):(this.#p=!0,this.refresh())}async#P(e,t){let n=t.files?.[0],i=this.#t,o=this.#S;if(!n||!i||!o)return;let l={status:"checking",text:this.t("runner.file.checking")};this.#c[e.name]=l,this.requestUpdate();let p="",u;try{let y=await o(n,{handler:e.handler,instanceId:i.instanceId,step:i.step,field:e.name});"value"in y?(p=y.value,u={status:"done",text:this.t("runner.file.done",{name:n.name})}):u={status:"rejected",text:y.rejected}}catch{u={status:"rejected",text:this.t("runner.file.failed")}}this.#c[e.name]===l&&(this.#c[e.name]=u,this.#o[e.name]=p,u.status==="rejected"&&(t.value=""),this.requestUpdate())}get#S(){return this.settings.uploadFile}render(){let e=this.#t,t=e?`${this.#i.title||e.step}: ${this.t(`status.instance.${e.status}`)}`:this.#m?this.t("runner.sent.title"):"";return f`
      <div class="sr-only" aria-live="polite">${t}</div>
      ${this.#l===null?g:this.#C(this.#l)}
      ${e===null?this.#m?this.#O():this.#D():Wn(e)==="interactive"?this.#M(e):this.#F(e)}
    `}#C(e){return f`<div class="banner" part="banner" role="alert">
      <span>${this.t("runner.error",{message:e})}</span>
      <button type="button" part="button" @click=${()=>this.#R()}>
        ${this.t("runner.retry")}
      </button>
    </div>`}#O(){return f`<section class="card" part="card" data-state="sent">
      <header part="head">
        <h2 id="title" part="title" tabindex="-1">${this.t("runner.sent.title")}</h2>
      </header>
      <p part="text">${this.t("runner.sent.text")}</p>
    </section>`}#D(){return this.#l!==null?g:f`<section class="card" part="card" aria-busy="true">
          <p class="hint">${this.t("runner.loading")}</p>
        </section>`}#M(e){let t=this.#i,n=e.events[0]?.event;return f`<form
      class="card"
      part="card"
      novalidate
      aria-labelledby="title"
      aria-busy=${this.#w?"true":g}
      @submit=${i=>{i.preventDefault(),n!==void 0&&this.send(n)}}
    >
      <header part="head">
        <span class="label" part="label">${this.t("runner.interactive")}</span>
        <h2 id="title" part="title" tabindex="-1">${t.title||e.step}</h2>
        ${t.description?f`<p class="description" part="description">${t.description}</p>`:g}
      </header>
      ${this.#a===null?g:f`<div class="page" part="page">${this.#a}</div>`}
      ${Ke(t.fields,i=>`${e.step}/${i.name}`,(i,o)=>this.#L(i,`f${o}`,e))}
      <div class="actions" part="actions">
        ${e.events.map((i,o)=>this.#I(i.event,i.label,o===0))}
        ${e.canGoBack?f`<button
                type="button"
                class="back"
                part="button button-back"
                aria-disabled=${this.#w?"true":g}
                @click=${()=>{this.back()}}
              >
                ${this.t("runner.back")}
              </button>`:g}
      </div>
    </form>`}#I(e,t,n){return f`<button
      type=${n?"submit":"button"}
      class=${n?"primary":""}
      part=${n?"button button-primary":"button"}
      data-event=${e}
      aria-disabled=${this.#w?"true":g}
      @click=${n?g:()=>{this.send(e)}}
    >
      ${this.#f===e?this.t("runner.sending"):t}
    </button>`}#L(e,t,n){if(e.type==="display")return f`<div class="field" part="field">
        <span class="field-label" part="field-label">${e.label}</span>
        <span part="value" data-field=${e.name}>${this.#U(e,n)}</span>
      </div>`;let i=this.#c[e.name],o=i?.status==="rejected"?i.text:this.#d[e.name],l=e.type==="file"?this.#N(e,i):"",p=[l&&`${t}-hint`,o&&`${t}-error`].filter(Boolean).join(" "),u=e.label+(e.required?" *":""),y=f`
      ${l?f`<span class="hint" part="hint" id="${t}-hint">${l}</span>`:g}
      ${o?f`<span class="error" part="error" id="${t}-error" role="alert">${o}</span>`:g}
    `,m=o?"true":g,v=e.required?"true":g;if(e.type==="boolean")return f`<div class="field" part="field">
        <label class="check" part="field-label">
          <input
            type="checkbox"
            part="checkbox"
            data-field=${e.name}
            .checked=${Me(this.#o[e.name]===!0)}
            aria-required=${v}
            aria-invalid=${m}
            aria-describedby=${p||g}
            @change=${w=>this.#o[e.name]=w.target.checked}
          />
          <span>${u}</span>
        </label>
        ${y}
      </div>`;let E=e.type==="file"?f`<input
            id=${t}
            type="file"
            part="input"
            data-field=${e.name}
            ?disabled=${this.#S===void 0||this.#w}
            aria-required=${v}
            aria-invalid=${m}
            aria-describedby=${p||g}
            @change=${w=>{this.#P(e,w.target)}}
          />`:f`<input
            id=${t}
            type="text"
            part="input"
            data-field=${e.name}
            .value=${Me(String(this.#o[e.name]??""))}
            autocomplete=${e.name===rn?"one-time-code":g}
            inputmode=${e.name===rn?"numeric":g}
            aria-required=${v}
            aria-invalid=${m}
            aria-describedby=${p||g}
            @input=${w=>this.#o[e.name]=w.target.value}
          />`;return f`<div class="field" part="field">
      <label class="field-label" part="field-label" for=${t}>${u}</label>
      ${E}${y}
    </div>`}#U(e,t){let n=t.context[e.name],i=Vt(e.options,n)??ur(n);return typeof i=="boolean"?this.t(i?"runner.yes":"runner.no"):i??this.t("runner.empty")}#N(e,t){return this.#S===void 0?this.t("runner.file.unavailable"):t!==void 0&&t.status!=="rejected"?t.text:this.#o[e.name]?this.t("runner.file.stored"):""}#F(e){return f`<section class="card" part="card" data-state=${Wn(e)}>
      <header part="head">
        <span class="label" part="status">${this.t(`status.instance.${e.status}`)}</span>
        <h2 id="title" part="title" tabindex="-1">${this.#i.title||e.step}</h2>
      </header>
      <p part="text">${this.t(dr(e,this.#h))}</p>
      ${e.finished?g:f`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                @click=${()=>{this.#p=!0,this.refresh()}}
              >
                ${this.t("runner.refresh")}
              </button>
            </div>`}
    </section>`}};var es="4.0.1";var Sa=es;var Ta={"wf-runner":sn,"wf-approval":Yt,"wf-approvals":Jt,"wf-overview":Zt};for(let[r,e]of Object.entries(Ta))customElements.get(r)||customElements.define(r,e);export{Sa as ELEMENTS_VERSION,Bn as MESSAGES_ELEMENTS_DE,H as WfApiError,Yt as WfApproval,Jt as WfApprovals,Zt as WfOverview,sn as WfRunner,go as configureWorkflowElements};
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
