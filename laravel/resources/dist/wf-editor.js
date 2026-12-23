var He=globalThis,qe=He.ShadowRoot&&(He.ShadyCSS===void 0||He.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,xt=Symbol(),li=new WeakMap,$e=class{constructor(e,i,n){if(this._$cssResult$=!0,n!==xt)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=i}get styleSheet(){let e=this.o,i=this.t;if(qe&&e===void 0){let n=i!==void 0&&i.length===1;n&&(e=li.get(i)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&li.set(i,e))}return e}toString(){return this.cssText}},di=t=>new $e(typeof t=="string"?t:t+"",void 0,xt),U=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((n,r,o)=>n+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+t[o+1],t[0]);return new $e(i,t,xt)},ci=(t,e)=>{if(qe)t.adoptedStyleSheets=e.map(i=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let n=document.createElement("style"),r=He.litNonce;r!==void 0&&n.setAttribute("nonce",r),n.textContent=i.cssText,t.appendChild(n)}},At=qe?t=>t:t=>t instanceof CSSStyleSheet?(e=>{let i="";for(let n of e.cssRules)i+=n.cssText;return di(i)})(t):t;var{is:zn,defineProperty:Kn,getOwnPropertyDescriptor:Gn,getOwnPropertyNames:Jn,getOwnPropertySymbols:Zn,getPrototypeOf:Yn}=Object,Ue=globalThis,ui=Ue.trustedTypes,Qn=ui?ui.emptyScript:"",Xn=Ue.reactiveElementPolyfillSupport,Se=(t,e)=>t,Tt={toAttribute(t,e){switch(e){case Boolean:t=t?Qn:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch{i=null}}return i}},fi=(t,e)=>!zn(t,e),pi={attribute:!0,type:String,converter:Tt,reflect:!1,useDefault:!1,hasChanged:fi};Symbol.metadata??=Symbol("metadata"),Ue.litPropertyMetadata??=new WeakMap;var L=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,i=pi){if(i.state&&(i.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((i=Object.create(i)).wrapped=!0),this.elementProperties.set(e,i),!i.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,i);r!==void 0&&Kn(this.prototype,e,r)}}static getPropertyDescriptor(e,i,n){let{get:r,set:o}=Gn(this.prototype,e)??{get(){return this[i]},set(s){this[i]=s}};return{get:r,set(s){let a=r?.call(this);o?.call(this,s),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??pi}static _$Ei(){if(this.hasOwnProperty(Se("elementProperties")))return;let e=Yn(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty(Se("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty(Se("properties"))){let i=this.properties,n=[...Jn(i),...Zn(i)];for(let r of n)this.createProperty(r,i[r])}let e=this[Symbol.metadata];if(e!==null){let i=litPropertyMetadata.get(e);if(i!==void 0)for(let[n,r]of i)this.elementProperties.set(n,r)}this._$Eh=new Map;for(let[i,n]of this.elementProperties){let r=this._$Eu(i,n);r!==void 0&&this._$Eh.set(r,i)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let i=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let r of n)i.unshift(At(r))}else e!==void 0&&i.push(At(e));return i}static _$Eu(e,i){let n=i.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,i=this.constructor.elementProperties;for(let n of i.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ci(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,i,n){this._$AK(e,n)}_$ET(e,i){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&n.reflect===!0){let o=(n.converter?.toAttribute!==void 0?n.converter:Tt).toAttribute(i,n.type);this._$Em=e,o==null?this.removeAttribute(r):this.setAttribute(r,o),this._$Em=null}}_$AK(e,i){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let o=n.getPropertyOptions(r),s=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:Tt;this._$Em=r;let a=s.fromAttribute(i,o.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,i,n,r=!1,o){if(e!==void 0){let s=this.constructor;if(r===!1&&(o=this[e]),n??=s.getPropertyOptions(e),!((n.hasChanged??fi)(o,i)||n.useDefault&&n.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,n))))return;this.C(e,i,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,i,{useDefault:n,reflect:r,wrapped:o},s){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??i??this[e]),o!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(i=void 0),this._$AL.set(e,i)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(i){Promise.reject(i)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,o]of this._$Ep)this[r]=o;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[r,o]of n){let{wrapped:s}=o,a=this[r];s!==!0||this._$AL.has(r)||a===void 0||this.C(r,void 0,o,a)}}let e=!1,i=this._$AL;try{e=this.shouldUpdate(i),e?(this.willUpdate(i),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(i)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(i)}willUpdate(e){}_$AE(e){this._$EO?.forEach(i=>i.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(i=>this._$ET(i,this[i])),this._$EM()}updated(e){}firstUpdated(e){}};L.elementStyles=[],L.shadowRootOptions={mode:"open"},L[Se("elementProperties")]=new Map,L[Se("finalized")]=new Map,Xn?.({ReactiveElement:L}),(Ue.reactiveElementVersions??=[]).push("2.1.2");var Pt=globalThis,hi=t=>t,ze=Pt.trustedTypes,mi=ze?ze.createPolicy("lit-html",{createHTML:t=>t}):void 0,Rt="$lit$",F=`lit$${Math.random().toFixed(9).slice(2)}$`,Dt="?"+F,er=`<${Dt}>`,ie=document,xe=()=>ie.createComment(""),Ae=t=>t===null||typeof t!="object"&&typeof t!="function",Ct=Array.isArray,ki=t=>Ct(t)||typeof t?.[Symbol.iterator]=="function",_t=`[ 	
\f\r]`,Ee=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,gi=/-->/g,bi=/>/g,ee=RegExp(`>|${_t}(?:([^\\s"'>=/]+)(${_t}*=${_t}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),yi=/'/g,vi=/"/g,$i=/^(?:script|style|textarea|title)$/i,Mt=t=>(e,...i)=>({_$litType$:t,strings:e,values:i}),h=Mt(1),D=Mt(2),io=Mt(3),M=Symbol.for("lit-noChange"),m=Symbol.for("lit-nothing"),wi=new WeakMap,te=ie.createTreeWalker(ie,129);function Si(t,e){if(!Ct(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return mi!==void 0?mi.createHTML(e):e}var Ei=(t,e)=>{let i=t.length-1,n=[],r,o=e===2?"<svg>":e===3?"<math>":"",s=Ee;for(let a=0;a<i;a++){let d=t[a],u,c,l=-1,f=0;for(;f<d.length&&(s.lastIndex=f,c=s.exec(d),c!==null);)f=s.lastIndex,s===Ee?c[1]==="!--"?s=gi:c[1]!==void 0?s=bi:c[2]!==void 0?($i.test(c[2])&&(r=RegExp("</"+c[2],"g")),s=ee):c[3]!==void 0&&(s=ee):s===ee?c[0]===">"?(s=r??Ee,l=-1):c[1]===void 0?l=-2:(l=s.lastIndex-c[2].length,u=c[1],s=c[3]===void 0?ee:c[3]==='"'?vi:yi):s===vi||s===yi?s=ee:s===gi||s===bi?s=Ee:(s=ee,r=void 0);let p=s===ee&&t[a+1].startsWith("/>")?" ":"";o+=s===Ee?d+er:l>=0?(n.push(u),d.slice(0,l)+Rt+d.slice(l)+F+p):d+F+(l===-2?a:p)}return[Si(t,o+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},Te=class t{constructor({strings:e,_$litType$:i},n){let r;this.parts=[];let o=0,s=0,a=e.length-1,d=this.parts,[u,c]=Ei(e,i);if(this.el=t.createElement(u,n),te.currentNode=this.el.content,i===2||i===3){let l=this.el.content.firstChild;l.replaceWith(...l.childNodes)}for(;(r=te.nextNode())!==null&&d.length<a;){if(r.nodeType===1){if(r.hasAttributes())for(let l of r.getAttributeNames())if(l.endsWith(Rt)){let f=c[s++],p=r.getAttribute(l).split(F),g=/([.?@])?(.*)/.exec(f);d.push({type:1,index:o,name:g[2],strings:p,ctor:g[1]==="."?Ge:g[1]==="?"?Je:g[1]==="@"?Ze:re}),r.removeAttribute(l)}else l.startsWith(F)&&(d.push({type:6,index:o}),r.removeAttribute(l));if($i.test(r.tagName)){let l=r.textContent.split(F),f=l.length-1;if(f>0){r.textContent=ze?ze.emptyScript:"";for(let p=0;p<f;p++)r.append(l[p],xe()),te.nextNode(),d.push({type:2,index:++o});r.append(l[f],xe())}}}else if(r.nodeType===8)if(r.data===Dt)d.push({type:2,index:o});else{let l=-1;for(;(l=r.data.indexOf(F,l+1))!==-1;)d.push({type:7,index:o}),l+=F.length-1}o++}}static createElement(e,i){let n=ie.createElement("template");return n.innerHTML=e,n}};function ne(t,e,i=t,n){if(e===M)return e;let r=n!==void 0?i._$Co?.[n]:i._$Cl,o=Ae(e)?void 0:e._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),o===void 0?r=void 0:(r=new o(t),r._$AT(t,i,n)),n!==void 0?(i._$Co??=[])[n]=r:i._$Cl=r),r!==void 0&&(e=ne(t,r._$AS(t,e.values),r,n)),e}var Ke=class{constructor(e,i){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=i}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:i},parts:n}=this._$AD,r=(e?.creationScope??ie).importNode(i,!0);te.currentNode=r;let o=te.nextNode(),s=0,a=0,d=n[0];for(;d!==void 0;){if(s===d.index){let u;d.type===2?u=new le(o,o.nextSibling,this,e):d.type===1?u=new d.ctor(o,d.name,d.strings,this,e):d.type===6&&(u=new Ye(o,this,e)),this._$AV.push(u),d=n[++a]}s!==d?.index&&(o=te.nextNode(),s++)}return te.currentNode=ie,r}p(e){let i=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,i),i+=n.strings.length-2):n._$AI(e[i])),i++}},le=class t{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,i,n,r){this.type=2,this._$AH=m,this._$AN=void 0,this._$AA=e,this._$AB=i,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,i=this._$AM;return i!==void 0&&e?.nodeType===11&&(e=i.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,i=this){e=ne(this,e,i),Ae(e)?e===m||e==null||e===""?(this._$AH!==m&&this._$AR(),this._$AH=m):e!==this._$AH&&e!==M&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):ki(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==m&&Ae(this._$AH)?this._$AA.nextSibling.data=e:this.T(ie.createTextNode(e)),this._$AH=e}$(e){let{values:i,_$litType$:n}=e,r=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=Te.createElement(Si(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(i);else{let o=new Ke(r,this),s=o.u(this.options);o.p(i),this.T(s),this._$AH=o}}_$AC(e){let i=wi.get(e.strings);return i===void 0&&wi.set(e.strings,i=new Te(e)),i}k(e){Ct(this._$AH)||(this._$AH=[],this._$AR());let i=this._$AH,n,r=0;for(let o of e)r===i.length?i.push(n=new t(this.O(xe()),this.O(xe()),this,this.options)):n=i[r],n._$AI(o),r++;r<i.length&&(this._$AR(n&&n._$AB.nextSibling,r),i.length=r)}_$AR(e=this._$AA.nextSibling,i){for(this._$AP?.(!1,!0,i);e!==this._$AB;){let n=hi(e).nextSibling;hi(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},re=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,i,n,r,o){this.type=1,this._$AH=m,this._$AN=void 0,this.element=e,this.name=i,this._$AM=r,this.options=o,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=m}_$AI(e,i=this,n,r){let o=this.strings,s=!1;if(o===void 0)e=ne(this,e,i,0),s=!Ae(e)||e!==this._$AH&&e!==M,s&&(this._$AH=e);else{let a=e,d,u;for(e=o[0],d=0;d<o.length-1;d++)u=ne(this,a[n+d],i,d),u===M&&(u=this._$AH[d]),s||=!Ae(u)||u!==this._$AH[d],u===m?e=m:e!==m&&(e+=(u??"")+o[d+1]),this._$AH[d]=u}s&&!r&&this.j(e)}j(e){e===m?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ge=class extends re{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===m?void 0:e}},Je=class extends re{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==m)}},Ze=class extends re{constructor(e,i,n,r,o){super(e,i,n,r,o),this.type=5}_$AI(e,i=this){if((e=ne(this,e,i,0)??m)===M)return;let n=this._$AH,r=e===m&&n!==m||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,o=e!==m&&(n===m||r);r&&this.element.removeEventListener(this.name,this,n),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ye=class{constructor(e,i,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=i,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){ne(this,e)}},xi={M:Rt,P:F,A:Dt,C:1,L:Ei,R:Ke,D:ki,V:ne,I:le,H:re,N:Je,U:Ze,B:Ge,F:Ye},tr=Pt.litHtmlPolyfillSupport;tr?.(Te,le),(Pt.litHtmlVersions??=[]).push("3.3.3");var Ai=(t,e,i)=>{let n=i?.renderBefore??e,r=n._$litPart$;if(r===void 0){let o=i?.renderBefore??null;n._$litPart$=r=new le(e.insertBefore(xe(),o),o,void 0,i??{})}return r._$AI(t),r};var Ot=globalThis,z=class extends L{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let i=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Ai(i,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return M}};z._$litElement$=!0,z.finalized=!0,Ot.litElementHydrateSupport?.({LitElement:z});var ir=Ot.litElementPolyfillSupport;ir?.({LitElement:z});(Ot.litElementVersions??=[]).push("4.2.2");var V={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},de=t=>(...e)=>({_$litDirective$:t,values:e}),K=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,i,n){this._$Ct=e,this._$AM=i,this._$Ci=n}_$AS(e,i){return this.update(e,i)}update(e,i){return this.render(...i)}};var{I:nr}=xi,Ti=t=>t;var Pi=t=>t.strings===void 0,_i=()=>document.createComment(""),ce=(t,e,i)=>{let n=t._$AA.parentNode,r=e===void 0?t._$AB:e._$AA;if(i===void 0){let o=n.insertBefore(_i(),r),s=n.insertBefore(_i(),r);i=new nr(o,s,t,t.options)}else{let o=i._$AB.nextSibling,s=i._$AM,a=s!==t;if(a){let d;i._$AQ?.(t),i._$AM=t,i._$AP!==void 0&&(d=t._$AU)!==s._$AU&&i._$AP(d)}if(o!==r||a){let d=i._$AA;for(;d!==o;){let u=Ti(d).nextSibling;Ti(n).insertBefore(d,r),d=u}}}return i},G=(t,e,i=t)=>(t._$AI(e,i),t),rr={},ue=(t,e=rr)=>t._$AH=e,Ri=t=>t._$AH,Qe=t=>{t._$AR(),t._$AA.remove()};var Xe=de(class extends K{constructor(){super(...arguments),this.key=m}render(t,e){return this.key=t,e}update(t,[e,i]){return e!==this.key&&(ue(t),this.key=e),i}});var pe=de(class extends K{constructor(t){if(super(t),t.type!==V.PROPERTY&&t.type!==V.ATTRIBUTE&&t.type!==V.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Pi(t))throw Error("`live` bindings can only contain a single expression")}render(t){return t}update(t,[e]){if(e===M||e===m)return e;let i=t.element,n=t.name;if(t.type===V.PROPERTY){if(e===i[n])return M}else if(t.type===V.BOOLEAN_ATTRIBUTE){if(!!e===i.hasAttribute(n))return M}else if(t.type===V.ATTRIBUTE&&i.getAttribute(n)===e+"")return M;return ue(t),e}});var Di=["automatic","interactive","timer","workflow","data-check","data-write","api-call","otp-request","otp-verify"],It=["otp-request","otp-verify"],Ci=Di.filter(t=>t!=="otp-verify"),Mi=Di.filter(t=>!It.includes(t));function Oi(t){switch(t.type){case"interactive":switch(t.action){case"otp_request":return"otp-request";case"otp_verify":return"otp-verify";default:return"interactive"}case"timer":return"timer"}switch(t.action){case"start_workflow":return"workflow";case"check_data":return"data-check";case"write_data":return"data-write";case"api_call":return"api-call";default:return"automatic"}}var I=class t extends Error{constructor(i,n,r="",o={},s=[],a={}){super(r);this.status=i;this.code=n;this.fields=o;this.errors=s;this.details=a;this.name="WfApiError"}status;code;fields;errors;details;static from(i){if(i instanceof t)return i;let n=i??{};return new t(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[],n.details??{})}};function x(...t){return t.map(e=>"/"+encodeURIComponent(e)).join("")}function or(t){return t>=500?"internal_error":t===419?"session_expired":"unknown"}async function sr(t){let e=null;try{e=await t.json()}catch{}let i=e?.error;return typeof i?.code=="string"?new I(t.status,i.code,i.message,i.details?.fields??{},i.details?.errors??[],i.details):new I(t.status,or(t.status))}function Ii(t,e){let i=t.trim().replace(/\/+$/,"");async function n(r,o,s={}){let a=r==="POST"||r==="PUT",d=await e.headers?.()??{},u;try{u=await fetch(i+o,{method:r,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...d,...s.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(s.body??{})}:{},...s.signal?{signal:s.signal}:{}})}catch(c){throw new I(0,"network",c instanceof Error?c.message:"")}if(!u.ok)throw await sr(u);return u.status===204?void 0:await u.json()}return{currentStep:(r,o)=>n("GET",x("instances",r,"current-step"),{signal:o}),sendEvent:(r,o,s,a)=>n("POST",x("instances",r,"events"),{body:{event:o,payload:s},headers:{"Idempotency-Key":a}}),back:(r,o)=>n("POST",x("instances",r,"back"),{headers:{"Idempotency-Key":o}}),template:(r,o)=>n("GET",x("templates",r),{signal:o}),approvals:(r,o,s)=>n("GET",`/approvals?limit=${r}&offset=${o}`,{signal:s}),approval:(r,o)=>n("GET",x("approvals",r),{signal:o}),decide:(r,o,s)=>n("POST",x("approvals",r,o),{body:{comment:s}}),definitions:r=>n("GET","/workflows",{signal:r}),versions:(r,o)=>n("GET",x("workflows",r,"versions"),{signal:o}),definitionVersion:(r,o,s)=>n("GET",x("workflows",r,"versions",String(o)),{signal:s}),deleteVersion:(r,o)=>n("DELETE",x("workflows",r,"versions",String(o))),definition:(r,o)=>n("GET",x("workflows",r),{signal:o}),saveDefinition:(r,o)=>n("POST",x("workflows",r),{body:{...o}}),deleteDefinition:(r,o)=>n("DELETE",`${x("workflows",r)}?revision=${encodeURIComponent(o)}`),discardDraft:(r,o)=>n("POST",x("workflows",r,"discard-draft"),{body:{revision:o}}),validateDefinition:r=>n("POST","/workflows/validate",{body:{definition:r}}),actions:r=>n("GET","/actions",{signal:r}),dataModels:(r,o)=>n("GET",`/data-models${r?"?writable=1":""}`,{signal:o}),uploadHandlers:r=>n("GET","/upload-handlers",{signal:r}),apiEndpoints:r=>n("GET","/api-endpoints",{signal:r}),templates:(r,o)=>n("GET",`/templates?type=${r}`,{signal:o}),loadTemplate:(r,o)=>n("GET",x("templates",r),{signal:o}),saveTemplate:(r,o)=>n("POST",x("templates",r),{body:{...o}}),deleteTemplate:r=>n("DELETE",x("templates",r)),templateUsage:(r,o)=>n("GET",x("templates",r,"usage"),{signal:o}),instances:(r,o,s,a)=>n("GET",`/instances?${r===null?"":`status=${r}&`}limit=${o}&offset=${s}`,{signal:a}),instanceHistory:(r,o)=>n("GET",x("instances",r,"history"),{signal:o}),cancelInstance:r=>n("POST",x("instances",r,"cancel")),resumeInstance:r=>n("POST",x("instances",r,"resume")),roles:r=>n("GET","/roles",{signal:r}),capabilities:r=>n("GET","/capabilities",{signal:r}),publications:r=>n("GET","/publications",{signal:r}),publication:(r,o)=>n("GET",x("publications",r),{signal:o}),createPublication:r=>n("POST","/publications",{body:{...r}}),updatePublication:(r,o)=>n("PUT",x("publications",r),{body:{...o}}),deletePublication:r=>n("DELETE",x("publications",r)),connections:r=>n("GET","/data-sources/connections",{signal:r}),connection:(r,o)=>n("GET",x("data-sources","connections",r),{signal:o}),createConnection:r=>n("POST","/data-sources/connections",{body:{...r}}),updateConnection:(r,o)=>n("PUT",x("data-sources","connections",r),{body:{...o}}),replaceSecret:(r,o)=>n("PUT",x("data-sources","connections",r,"secret"),{body:{secret:o}}),deleteConnection:r=>n("DELETE",x("data-sources","connections",r)),testConnection:r=>n("POST",x("data-sources","connections",r,"test")),connectionUsage:(r,o)=>n("GET",x("data-sources","connections",r,"usage"),{signal:o}),endpoints:r=>n("GET","/data-sources/endpoints",{signal:r}),endpoint:(r,o)=>n("GET",x("data-sources","endpoints",r),{signal:o}),createEndpoint:r=>n("POST","/data-sources/endpoints",{body:{...r}}),updateEndpoint:(r,o)=>n("PUT",x("data-sources","endpoints",r),{body:{...o}}),deleteEndpoint:r=>n("DELETE",x("data-sources","endpoints",r)),restModels:r=>n("GET","/data-sources/models",{signal:r}),restModel:(r,o)=>n("GET",x("data-sources","models",r),{signal:o}),createModel:r=>n("POST","/data-sources/models",{body:{...r}}),updateModel:(r,o)=>n("PUT",x("data-sources","models",r),{body:{...o}}),deleteModel:r=>n("DELETE",x("data-sources","models",r)),modelUsage:(r,o)=>n("GET",x("data-sources","models",r,"usage"),{signal:o}),sampleModel:(r,o,s)=>n("POST","/data-sources/models/sample",{body:{model:r,id:o},signal:s}),triggers:r=>n("GET","/data-sources/triggers",{signal:r}),trigger:(r,o)=>n("GET",x("data-sources","triggers",r),{signal:o}),createTrigger:r=>n("POST","/data-sources/triggers",{body:{...r}}),updateTrigger:(r,o)=>n("PUT",x("data-sources","triggers",r),{body:{...o}}),deleteTrigger:r=>n("DELETE",x("data-sources","triggers",r)),checkTrigger:r=>n("POST",x("data-sources","triggers",r,"check-now")),sourceAudit:(r,o,s,a)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(r)}&id=${encodeURIComponent(o)}&limit=${s}`,{signal:a})}}var et=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#r(!1),new Promise(i=>{this.#e={options:e,resolve:i},this.host.requestUpdate()})}close(){this.#r(!1)}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#r(!1)}render(){if(this.#e===null)return m;let{title:e,text:i,confirm:n,cancel:r}=this.#e.options;return h`<dialog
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
        <p id="confirm-text" part="text">${i}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${()=>this.#r(!1)}>
            ${r}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${n}
          </button>
        </div>
      </form>
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#n(e){e===this.#t()&&!e.open&&this.#r(!1)}#r(e){let i=this.#e;i!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),i.resolve(e))}};function Wi(t,e,i){return{title:t("workflow.delete.title",{name:e}),text:`${t("workflow.delete.text")}${i===0?"":` ${t(i===1?"workflow.delete.run":"workflow.delete.runs",{n:i})}`}`,confirm:t("workflow.delete"),cancel:t("action.cancel")}}function ji(t,{code:e,details:i}){if(e==="stale")return t("workflow.delete.stale");let n=e==="not_deletable"?i.reason:null;if(n==="active")return t("workflow.delete.active");if(n==="not_ready")return t("workflow.delete.notReady");if(n==="open_instances"){let r=["running","failed"].filter(o=>Number(i[o])>0).map(o=>t(`workflow.delete.open.${o}`,{n:Number(i[o])}));return t("workflow.delete.open",{list:r.join(", ")})}if(n==="used"){let r=s=>i[s]??[],o=[...r("workflows").map(s=>t("workflow.delete.used.workflow",{id:String(s.definitionId),version:Number(s.version),step:String(s.step)})),...r("triggers").map(s=>t("workflow.delete.used.trigger",{name:String(s.name||s.id)})),...r("publications").map(s=>t("workflow.delete.used.publication",{name:s}))];return t("workflow.delete.used",{list:o.join(", ")})}return null}function Ni(t,e){return e?t.replace(/\{(\w+)\}/g,(i,n)=>n in e?String(e[n]):i):t}var ar=Symbol.for("@apollo29/workflow-elements"),lr=globalThis,fe=lr[ar]??={config:{},listeners:new Set};function dr(t){fe.config={...fe.config,...t};for(let e of[...fe.listeners])e()}function Wt(){return fe.config}function Li(t){return fe.listeners.add(t),()=>fe.listeners.delete(t)}var Fi={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Vi={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.rejectContinues":"F\xFCr Ablehnungen sieht der Ablauf einen eigenen Weg vor.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var Bi={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Hi={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.select.none":"\u2014 Bitte w\xE4hlen \u2014","runner.date.format":"JJJJ-MM-TT","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var tt={...Fi,...Hi,...Bi,...Vi,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var it=class extends z{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#n=!1;#r=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=Li(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#r=this.entered,this.start(),this.#r=!1)}get settings(){return{...Wt(),...this.config}}connect(){let e=this.settings,i=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&i===void 0)return null;let r=this.#t;return this.#t={api:n,base:i},r!==null&&(r.api!==n||r.base!==i)&&(this.#n||=this.#r||this.entered,this.forget(),this.requestUpdate()),n===void 0?Ii(i,e):n}renderDiscarded(){return this.#n?h`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#n=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:m}get catalog(){return tt}t(e,i){let r={...this.catalog,...Wt().messages,...this.config?.messages}[e];return r?Ni(r,i):e}errorText(e){let i=`error.${e.code}`,n=this.t(i);return n!==i?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let i=document.activeElement,n=i===null||i===document.body;for(let r=this;r!==null&&!n;){n=r===i;let o=r.getRootNode();r=o instanceof ShadowRoot?o.host:null}n&&e.map(o=>this.renderRoot.querySelector(o)).find(o=>o!==null)?.focus({preventScroll:!0})})}renderBanner(e,i){return e===null?m:h`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${i===null?m:h`<button type="button" part="button" @click=${()=>{i()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,i){this.dispatchEvent(new CustomEvent(e,{detail:i,bubbles:!0,composed:!0}))}dateTime(e){return this.#l(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#l(e,{dateStyle:"medium"})}calendarDay(e){return this.#l(e,{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"})}#l(e,i){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",i).format(n)}catch{return new Intl.DateTimeFormat("de-CH",i).format(n)}}};var qi=U`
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
`;var Ui=U`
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
`,zi=U`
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
`;var nt=class{constructor(e,i){this.host=e;this.options=i;e.addController(this)}host;options;#e=null;asking=!1;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#n)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#n),window.removeEventListener("beforeunload",jt)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",jt):window.removeEventListener("beforeunload",jt)}save(e){if(this.#e!==null)return this.#e.then(n=>n&&!this.host.dirty);let i=e().finally(()=>this.#e=null);return this.#e=i,this.track(i)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){if(this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected))return!1;if(!this.host.dirty)return!0;this.asking=!0;try{return await this.options.ask()}finally{this.asking=!1}}#n=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:i}=e.detail;this.mayDiscard().then(n=>{if(n){this.options.discard();let{Turbo:r}=globalThis;r?r.visit(i):location.assign(i)}})}};function jt(t){t.preventDefault(),t.returnValue=""}function rt(t){let e=t*56;return{height:e,mid:e/2,ys:Array.from({length:t},(i,n)=>56/2+56*n)}}function Ki(t){let{mid:e,ys:i}=rt(t);return i.map(n=>n===e?`M0 ${e}H56`:`M0 ${e}h8C28 ${e} 28 ${n} 48 ${n}h8`)}function Gi(t){let{mid:e,ys:i}=rt(t);return[...i.map(r=>r===e?`M0 ${e}H50`:`M0 ${r}h8C28 ${r} 28 ${e} 48 ${e}h2`),`M45 ${e-4.5} 50 ${e}l-5 4.5`]}var Ji=(t,e)=>D`<ellipse cx=${t} cy="3.8" rx=${e} ry="1.9" />`,cr={automatic:D`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,interactive:D`<rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M5 5.5h6M5 8h6M5 10.5h3.5" />`,timer:D`<circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2.3 1.5" />`,approval:D`<circle cx="8" cy="8" r="6" /><path d="m5.2 8.2 2 2 3.6-4.2" />`,tasks:D`<path d="m2 4 1.2 1.2L5.5 3M2 8.5l1.2 1.2 2.3-2.2M2 13l1.2 1.2L5.5 12M8 4.2h6M8 8.7h6M8 13.2h6" />`,workflow:D`<circle cx="3.8" cy="8" r="2.2" /><circle cx="12.2" cy="8" r="2.2" /><path d="M6 8h4" />`,"data-check":D`${Ji(8,5)}<path d="M3 3.8v8.4c0 1 2.2 1.9 5 1.9s5-.9 5-1.9V3.8M3 8c0 1 2.2 1.9 5 1.9s5-.9 5-1.9" />`,"data-write":D`${Ji(9.5,4.5)}<path d="M5 3.8v8.4c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V3.8M1 9h5.5M4.5 7l2 2-2 2" />`,"api-call":D`<path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" />`,"otp-request":D`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5" /><path d="m2 4.5 6 4.5 6-4.5" />`,"otp-verify":D`<path d="M8 1.5 13 3.5v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z" /><path d="m5.6 8 1.7 1.7L10.6 6.3" />`},he=t=>h`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${cr[t]}</svg>`;function Nt(t){return t.activeVersion===void 0?t.status==="active"?t.version:null:t.activeVersion}function _e(t){return t?.activeInputs??t?.structure?.inputs}function J(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var me={definition:["id","name","startStep","inputs","steps","version"],input:["name","label","required","beispiel"],step:["type","action","config","actionOn","ui","delaySeconds","until","role","dueDays","transitions"],ui:["title","description","fields","template","templateId","back","public","showSensitive","events","eventLabels"],field:["name","label","type","handler","required","sensitive","options"],transition:["to","event","when","label","skipRequired"]};function ge(t,e){let i=Object.entries(t).filter(([n])=>!e.includes(n));return i.length>0?Object.fromEntries(i):void 0}function be(t,e){return e===void 0?t:{...t,...e,...t}}function ot(t){return Array.isArray(t)?t:[]}function P(t,e=""){return typeof t=="string"?t:e}function ur(t){return ot(t).filter(e=>typeof e=="string").map(e=>e.trim()).filter(e=>e!=="")}function Ft(){return{field:"",op:"==",value:""}}function pr(t){let e=t.trim(),i=e.toLowerCase();return i==="true"||i==="ja"||i==="wahr"?"true":i==="false"||i==="nein"||i==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function ye(t){return t.field.trim()===""?"true":`context['${t.field}'] ${t.op} ${pr(t.value)}`}function fr(t){let e=/^context\['([^']+)'\]\s*(==|!=|>=|<=|>|<)\s*('(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)$/.exec(t.trim());if(!e)return null;let i=e[1],n=e[2],r=e[3].trim(),o=/^'(.*)'$/.exec(r),s=o?o[1].replace(/\\'/g,"'"):r;return{field:i,op:n,value:s}}function Vt(t){let e=fr(t);return e!==null&&ye(e)===t.trim()?e:Ft()}function hr(t,e){let i=P(t.when,"true")||"true",n=Vt(i),r=t.event,o=typeof r=="string"?r:null,s=ge(t,me.transition);return{to:P(t.to),event:o,mode:i.trim()==="true"?"else":n.field!==""?"assistant":"raw",condition:n,raw:i,label:P(t.label)||(o!==null?P(e[o]):""),...t.skipRequired===!0&&o!==null?{skipRequired:!0}:{},...s?{extra:s}:{}}}function mr(t,e){let i=P(e.type,"automatic"),n=J(e.ui),r=e.delaySeconds,o=e.action,s=e.actionOn,a=e.role,d=e.dueDays,u=e.until,c=ge(e,me.step),l=ge(n,me.ui),f=i==="automatic"||i==="timer";return{name:t,type:i,action:typeof o=="string"?o:null,config:J(e.config),title:P(n.title),description:P(n.description),fields:ot(n.fields).map(p=>{let g=J(p),b=P(g.type,"text"),k={name:P(g.name),label:P(g.label,P(g.name)),type:b},$=P(g.handler);b==="file"&&$!==""&&(k.handler=$),g.required===!0&&b!=="display"&&(k.required=!0),g.sensitive===!0&&(k.sensitive=!0),g.options!==void 0&&(k.options=g.options);let E=ge(g,me.field);return E&&(k.extra=E),k}),pageTemplateId:P(n.template)||P(n.templateId),backAllowed:n.back===!0,sensitiveKeys:ur(n.showSensitive),publicVisible:typeof n.public=="boolean"?n.public:null,delaySeconds:typeof r=="number"?r:null,actionOn:Array.isArray(s)?s.filter(p=>typeof p=="string"):null,...i==="approval"&&typeof a=="string"?{role:a}:{},...i==="approval"&&typeof d=="number"?{dueDays:d}:{},...i==="timer"&&typeof u=="string"?{until:u}:{},...f&&Object.keys(n).length>0?{keepUi:!0}:{},...l?{uiExtra:l}:{},...c?{extra:c}:{},transitions:ot(e.transitions).map(p=>hr(J(p),J(n.eventLabels)))}}function st(t){let e=P(t.id),i=ge(t,me.definition);return{id:e,name:P(t.name,e),startStep:P(t.startStep),...i?{extra:i}:{},inputs:ot(t.inputs).map(n=>{let r=J(n),o=P(r.name),s=ge(r,me.input);return{name:o,label:P(r.label,o),required:r.required===!0,beispiel:P(r.beispiel),...s?{extra:s}:{}}}),steps:Object.entries(J(t.steps)).map(([n,r])=>mr(n,J(r)))}}var at="reject";function gr(t,e,i=!1){let n=t.mode==="raw"?t.raw.trim()||"true":ye(t.condition),r={to:t.to};return(e||i&&B(t))&&t.event!==null&&t.event!==""&&(r.event=t.event),n!=="true"&&(r.when=n),e&&t.label.trim()!==""&&(r.label=t.label.trim()),e&&t.skipRequired===!0&&t.event!==null&&t.event!==""&&(r.skipRequired=!0),be(r,t.extra)}function Yi(t){let e={name:t.name,label:t.label,type:t.type};return t.type==="file"&&(t.handler??"")!==""&&(e.handler=t.handler),t.required===!0&&t.type!=="display"&&(e.required=!0),t.sensitive===!0&&(e.sensitive=!0),t.options!==void 0&&(e.options=t.options),be(e,t.extra)}function Zi(t){return{...t.title!==""?{title:t.title}:{},...t.description!==""?{description:t.description}:{},...t.fields.length>0?{fields:t.fields.map(Yi)}:{},...t.pageTemplateId!==""?{template:t.pageTemplateId}:{},...t.backAllowed?{back:!0}:{},...t.publicVisible!==null?{public:t.publicVisible}:{},...t.sensitiveKeys.length>0?{showSensitive:[...t.sensitiveKeys]}:{}}}function br(t){let e={type:t.type},i={};return(t.type==="automatic"||t.type==="interactive")&&t.action&&(e.action=t.action,Object.keys(t.config).length>0&&(e.config=t.config),t.type==="interactive"&&t.actionOn!==null&&(e.actionOn=t.actionOn)),t.type==="approval"?(t.role!==void 0&&(e.role=t.role),t.dueDays!==void 0&&(e.dueDays=t.dueDays),i=Zi(t)):t.type==="interactive"?(i={title:t.title,description:t.description,fields:t.fields.map(Yi)},t.pageTemplateId&&(i.template=t.pageTemplateId),t.backAllowed&&(i.back=!0),t.publicVisible!==null&&(i.public=t.publicVisible),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])):t.keepUi===!0||t.type==="tasks"?i=Zi(t):t.publicVisible!==null&&(i={public:t.publicVisible},t.title!==""&&(i.title=t.title),t.description!==""&&(i.description=t.description),t.pageTemplateId!==""&&(i.template=t.pageTemplateId),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])),i=be(i,t.uiExtra),Object.keys(i).length>0&&(e.ui=i),t.type==="timer"&&(t.delaySeconds!==null&&(e.delaySeconds=t.delaySeconds),t.until!==void 0&&(e.until=t.until)),e.transitions=t.transitions.map(n=>gr(n,t.type==="interactive",t.type==="approval")),be(e,t.extra)}function Z(t){let e={};for(let r of t.steps)e[r.name]=br(r);let i={id:t.id,name:t.name,startStep:t.startStep,steps:e},n=t.inputs.filter(r=>r.name.trim()!=="").map(r=>be({name:r.name.trim(),label:r.label.trim()||r.name.trim(),required:r.required,beispiel:r.beispiel.trim()},r.extra));return n.length>0&&(i.inputs=n),be(i,t.extra)}function Qi(t,e){let i=t.steps[e];if(i===void 0)return t;let n=t.steps.filter((a,d)=>d!==e),r=new Set(n.map(a=>a.name)),o=Xi(i,r),s=n.map(a=>({...a,transitions:a.transitions.map(d=>d.to===i.name&&o!==null?{...d,to:o}:d).filter(d=>r.has(d.to)&&d.to!==a.name)}));return{...t,steps:s,startStep:t.startStep===i.name?o??yr(i,s):t.startStep}}function Xi(t,e){let i=new Set(t.transitions.filter(n=>!Bt(t,n)).map(n=>n.to).filter(n=>e.has(n)));return i.size===1?[...i][0]:null}function yr(t,e){let i=new Set(t.transitions.filter(n=>Bt(t,n)).map(n=>n.to));return(e.find(n=>!i.has(n.name))??e[0])?.name??""}var Bt=(t,e)=>t.type==="approval"&&B(e);function en(t,e,i){let n=[{key:"editor.step.deleted",params:{name:i}}],r=t.steps.find(u=>u.name===i);if(r===void 0)return n;let o=new Map(e.steps.map(u=>[u.name,u])),s=u=>t.steps.filter(c=>{let l=p=>Bt(c,p)===u,f=o.get(c.name)?.transitions.filter(l).length;return f!==void 0&&c.transitions.some(p=>l(p)&&p.to===i)&&f<c.transitions.filter(l).length}).map(c=>`\xAB${c.name}\xBB`).join(", "),a=r.transitions.some(u=>o.has(u.to))?s(!1):"";a!==""&&n.push({key:"editor.step.deleted.open",params:{steps:a}});let d=s(!0);return d!==""&&n.push({key:"editor.step.deleted.rejection",params:{steps:d}}),t.startStep===i&&e.startStep!==""&&Xi(r,new Set(o.keys()))===null&&n.push({key:"editor.step.deleted.start",params:{name:e.startStep}}),n}function Ht(t){let e=new Set(t.steps.map(s=>s.name)),i=new Map(t.steps.map(s=>[s.name,s])),n=[],r=new Set,o=t.startStep&&e.has(t.startStep)?[t.startStep]:[];for(;o.length>0;){let s=o.shift();if(!r.has(s)){r.add(s),n.push(s);for(let a of i.get(s)?.transitions??[])e.has(a.to)&&!r.has(a.to)&&o.push(a.to)}}for(let s of t.steps)r.has(s.name)||n.push(s.name);return n}var B=t=>t.event===at;function tn(t){let e=new Set(t.steps.map(l=>l.name)),i=new Map(t.steps.map(l=>[l.name,l])),n=l=>(i.get(l)?.transitions??[]).filter(f=>e.has(f.to)),r=l=>{let f=n(l);return f.length>1||i.get(l)?.type==="approval"&&f.some(B)},o=l=>{let f=new Map,p=[[l,0]];for(;p.length>0;){let[g,b]=p.shift();if(!f.has(g)){f.set(g,b);for(let k of n(g))p.push([k.to,b+1])}}return f},s=(l,f)=>{if(l.length===0)return null;let p=l.map(o),g=null,b=Number.POSITIVE_INFINITY;for(let k of p[0].keys()){if(k===f||!p.every(E=>E.has(k)))continue;let $=Math.max(...p.map(E=>E.get(k)));$<b&&(b=$,g=k)}return g},a=(l,f)=>{let p=[],g=new Set,b=l;for(;b!==null&&e.has(b)&&b!==f&&!g.has(b);){g.add(b),p.push(b);let k=n(b);if(k.length!==1||r(b))break;b=k[0].to}return p},d=[],u=new Set,c=t.startStep&&e.has(t.startStep)?t.startStep:null;for(;c!==null&&!u.has(c);){u.add(c);let l=n(c),f=i.get(c)?.type==="approval";if(!r(c)){d.push({kind:"step",name:c}),c=l.length===1?l[0].to:null;continue}let p=s(l.map(b=>b.to),c),g=l.map(b=>({condition:vr(b),isElse:Lt(b),...f&&B(b)?{button:null,rejection:!0}:{button:Lt(b)&&b.event?b.label.trim()||b.event:null},steps:a(b.to,p)}));for(let b of g)for(let k of b.steps)u.add(k);if(d.push({kind:"fork",from:c,lanes:g,merge:p}),p===null){c=null;continue}if(r(p)){c=p;continue}u.add(p),c=n(p)[0]?.to??null}for(let l of t.steps)u.has(l.name)||d.push({kind:"step",name:l.name});return d}function Lt(t){if(t.mode==="raw"){let e=t.raw.trim();return e===""||e==="true"}return t.condition.field.trim()===""}function vr(t){return Lt(t)?"":t.mode==="raw"?t.raw.trim():ye(t.condition)}function Pe(t,e){return{name:t,type:e,action:null,config:{},title:e==="interactive"?t:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function nn(){return{id:"",name:"",startStep:"",inputs:[],steps:[]}}var rn={automatic:null,interactive:null,timer:null,workflow:"start_workflow","data-check":"check_data","data-write":"write_data","api-call":"api_call","otp-request":"otp_request","otp-verify":"otp_verify"},on=["start_workflow","check_data","write_data","api_call","otp_request","otp_verify"];function sn(t){let e=rn[t];return t==="otp-request"?["otp_request","otp_verify"]:e===null?[]:[e]}var W={identifierField:"otpIdentifier",codeField:"otpCode",sendEvent:"senden",confirmEvent:"bestaetigen",renewEvent:"neu"};function oe(t){return Oi(t)}var wr=/^[A-Za-z0-9_][A-Za-z0-9_-]*$/;function Ut(t,e,i){let n=i.trim();return n===""?"empty":wr.test(n)?n!==e&&t.steps.some(r=>r.name===n)?"duplicate":null:"invalid"}function lt(t){let e=new Set(t.steps.map(n=>n.name)),i=1;for(;e.has(`schritt_${i}`);)i++;return`schritt_${i}`}function dt(t,e){return{...Pe(t,e==="interactive"||e==="timer"||e==="otp-request"||e==="otp-verify"?e==="timer"?"timer":"interactive":"automatic"),action:rn[e]}}function qt(t,e,i){return{to:t,event:e,label:i,mode:"else",condition:Ft(),raw:"true"}}function kr(t,e,i){return[{...dt(t,"otp-request"),title:i.requestTitle,description:i.requestDescription,fields:[{name:W.identifierField,label:i.identifierLabel,type:"text"}],actionOn:[W.sendEvent],transitions:[qt(e,W.sendEvent,i.sendLabel)]},{...dt(e,"otp-verify"),title:i.verifyTitle,description:i.verifyDescription,fields:[{name:W.codeField,label:i.codeLabel,type:"text"}],actionOn:[W.confirmEvent],transitions:[qt("",W.confirmEvent,i.confirmLabel),qt(t,W.renewEvent,i.renewLabel)]}]}function an(t,e,i){let n=lt(t),r;if(e==="otp-request"||e==="otp-verify"){if(i===void 0)throw new Error("F\xFCr den Best\xE4tigungscode fehlen die Vorgabetexte.");let o=lt({...t,steps:[...t.steps,Pe(n,"interactive")]});r=kr(n,o,i)}else r=[dt(n,e)];return{name:n,model:{...t,steps:[...t.steps,...r],startStep:t.startStep===""||!t.steps.some(o=>o.name===t.startStep)?n:t.startStep}}}function ln(t,e,i){let n=i.trim();return n===e||Ut(t,e,n)!==null?t:{...t,startStep:t.startStep===e?n:t.startStep,steps:t.steps.map(r=>({...r,name:r.name===e?n:r.name,transitions:r.transitions.map(o=>o.to===e?{...o,to:n}:o)}))}}function dn(t,e,i){return zt(t,e,n=>{if(oe(n)===i)return n;let r=dt(n.name,i),{role:o,dueDays:s,until:a,keepUi:d,...u}=n;return{...u,...d===!0&&r.type!=="interactive"?{keepUi:d}:{},type:r.type,action:r.action,config:{},actionOn:null,title:n.title||r.title,delaySeconds:r.type==="timer"?n.delaySeconds??r.delaySeconds:null}})}function cn(t,e){let{until:i,...n}=t;return{...n,delaySeconds:e}}function zt(t,e,i){return{...t,steps:t.steps.map(n=>n.name===e?i(n):n)}}function Re(t,e){return typeof t=="string"&&t.trim()!==""?t.trim():e}function ct(t,e){let i=[],n=new Set,r=(o,s)=>{o!==""&&!n.has(o)&&(n.add(o),i.push({name:o,origin:s}))};for(let o of t.inputs)r(o.name.trim(),{kind:"input"});for(let o of t.steps){let s={step:o.name};switch(o.type==="approval"&&o.transitions.some(B)&&r("rejection.comment",{kind:"approval",...s}),oe(o)){case"data-check":{let a=Re(o.config.as,"checkedValue");r(a,{kind:"data-check",...s}),r(`${a}Found`,{kind:"data-check",...s});let d=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of d)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"data-check",...s});break}case"data-write":{let a=Re(o.config.as,"written");r(a,{kind:"data-write",...s}),r(`${a}Count`,{kind:"data-write",...s});break}case"api-call":{let a=Re(o.config.as,"api");r(`${a}Status`,{kind:"api-call",...s}),r(`${a}Ok`,{kind:"api-call",...s});let d=Re(o.config.endpoint,"");for(let u of d&&e?.(d)?.responseFields||[])r(`${a}_${u.name}`,{kind:"api-call",...s});break}case"workflow":r("startedWorkflow",{kind:"workflow",...s}),r("subWorkflow",{kind:"workflow",...s});break;case"otp-request":r("otpRequested",{kind:"otp",...s});break;case"otp-verify":{let a=Re(o.config.as,"bestaetigt");r(a,{kind:"otp",...s}),r(`${a}Verified`,{kind:"otp",...s});let d=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of d)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"otp",...s});break}case"interactive":for(let a of o.fields)a.type!=="display"&&r(a.name.trim(),{kind:"field",...s});break}}return i}function $r(t){return t.isElse?t.button!==null?{kind:"button",text:t.button}:{kind:"else",text:""}:{kind:"condition",text:t.condition}}function Sr(t){let e=new Map(t.steps.map(r=>[r.name,r])),i=new Set,n=e.has(t.startStep)?[t.startStep]:[];for(;n.length>0;){let r=n.shift();if(!i.has(r)){i.add(r);for(let o of e.get(r)?.transitions??[])e.has(o.to)&&n.push(o.to)}}return i}function un(t){let e=tn(t),i=Sr(t),n=[],r=[],o=[],s=null,a=()=>{o.length>0&&(n.push({kind:"chain",steps:o}),o=[])};for(let d of e){if(d.kind==="step"){i.has(d.name)?s?s.tail.push(d.name):o.push(d.name):r.push(d.name);continue}if(s){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail,continues:s.tail.length===0})}let u=s?s.tail.at(-1)??null:o.pop()??null;if(s&&s.tail.length>0){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail.slice(0,-1),continues:!0})}a(),n.push({kind:"fork",prev:u,from:d.from,lanes:d.lanes.map(c=>({label:$r(c),...c.rejection?{rejection:!0}:{},steps:c.steps})),merge:d.merge,tail:[],continues:!1}),s={tail:[],index:n.length-1}}if(s){let d=n[s.index];d?.kind==="fork"&&(n[s.index]={...d,tail:s.tail})}return a(),r.length>0&&n.push({kind:"unreachable",steps:r}),n}function ut(t){return Array.isArray(t)?t.flatMap(e=>typeof e=="string"?[{value:e,label:e}]:e!==null&&typeof e=="object"&&!Array.isArray(e)?[e]:[]):t!==null&&typeof t=="object"?Object.entries(t).flatMap(([e,i])=>typeof i=="string"?[{value:e,label:i}]:[]):[]}function De(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function pt(t,e){let i=De(t[e]?.value);return i.trim()===""?"option_empty":t.slice(0,e).some(n=>De(n.value)===i)?"option_duplicate":null}var Er=/^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;function R(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function ft(t){if(!t||t.trim()==="")return null;try{let e=JSON.parse(t);return R(e)?e:null}catch{return null}}function xr(t,e){if(!e.startsWith("#/"))return null;let i=t;for(let n of e.slice(2).split("/")){let r=decodeURIComponent(n).replace(/~1/g,"/").replace(/~0/g,"~");if(!R(i)||!(r in i))return null;i=i[r]}return R(i)?i:null}function fn(t,e,i=0){let n=e.$ref;if(typeof n!="string"||i>16)return e;let r=xr(t,n);return r?fn(t,r,i+1):e}function Ar(t){let e=t.type,i=Array.isArray(e)?e:[e];for(let n of i)if(n==="string"||n==="number"||n==="integer"||n==="boolean"||n==="object"||n==="array")return n;return R(t.properties)?"object":R(t.items)?"array":"any"}function Kt(t,e){let i=t[e];return typeof i=="string"&&i.trim()!==""?i:null}function Gt(t,e,i){let n=fn(t,e),r=Ar(n),o=Array.isArray(n.required)?n.required.filter(a=>typeof a=="string"):[],s=R(n.properties)?n.properties:{};return{type:r,title:Kt(n,"title"),description:Kt(n,"description"),format:Kt(n,"format"),enumValues:Array.isArray(n.enum)?n.enum:null,properties:i>=16?[]:Object.entries(s).filter(a=>R(a[1])).map(([a,d])=>({name:a,required:o.includes(a),node:Gt(t,d,i+1)})),items:r==="array"&&R(n.items)&&i<16?Gt(t,n.items,i+1):null}}function ht(t){return Gt(t,t,0)}function ve(t,e){return!R(t)||Object.keys(t).length!==1||!("value"in t)?!1:!e||e.type!=="object"||!e.properties.some(i=>i.name==="value")}function Ce(t){return R(t)&&"each"in t}function Me(t){return R(t)&&Array.isArray(t.items)}function hn(t){return typeof t=="string"?Er.exec(t)?.[1]??null:null}function Tr(t){return t==null?!1:typeof t=="string"?t.trim()!=="":ve(t)?t.value!==null&&t.value!=="":Ce(t)?typeof t.each=="string"&&t.each.trim()!=="":Me(t)?t.items.length>0:R(t)?Object.keys(t).length>0:!0}function Oe(t,e,i=""){let n=[];for(let r of t.properties){if(!r.required)continue;let o=e[r.name];r.node.type==="object"&&R(o)&&!ve(o,r.node)?n.push(...Oe(r.node,o,`${i}${r.name}.`)):Tr(o)||n.push(i+r.name)}return n}function Ie(t,e,i=""){let n=[];for(let[r,o]of Object.entries(e)){let s=t.properties.find(a=>a.name===r);s?s.node.type==="object"&&R(o)&&!ve(o,s.node)&&n.push(...Ie(s.node,o,`${i}${r}.`)):n.push(i+r)}return n}var H=Symbol("omit");function pn(t,e){if(typeof t!="string"||/\{\{/.test(t))return t;let i=t.trim();switch(e.type){case"integer":return/^-?\d+$/.test(i)?Number(i):t;case"number":return i!==""&&!Number.isNaN(Number(i))?Number(i):t;case"boolean":{let n=i.toLowerCase();return["1","true","ja","yes","on"].includes(n)?!0:["0","false","nein","no","off"].includes(n)?!1:t}default:return t}}function Jt(t,e,i){if(e==null)return H;if(ve(e,t)){let r=e.value;return r===null||typeof r=="string"&&r.trim()===""?H:pn(r,t)}if(typeof e=="string")return e.trim()===""?H:pn(e,t);if(typeof e=="number"||typeof e=="boolean")return e;if(t.type==="array"){let r=t.items??_r(),o=Ce(e)?[e.item]:Me(e)?e.items:null;if(o===null)return H;let s=o.map(a=>Jt(r,a,!1)).filter(a=>a!==H);return s.length===0&&!i?H:s}if(!R(e))return H;let n={};for(let r of t.properties){let o=Jt(r.node,e[r.name],r.required);o!==H&&(n[r.name]=o)}return Object.keys(n).length===0&&!i?H:n}function _r(){return{type:"any",title:null,description:null,format:null,enumValues:null,properties:[],items:null}}function mn(t,e){let i=Jt(t,e,!0);return R(i)?i:{}}function We(t,e){let i=t;for(let n of e)typeof n=="number"?i=Array.isArray(i)?i[n]:void 0:i=R(i)?i[n]:void 0;return i}function Pr(t){return t===void 0||typeof t=="string"&&t.trim()===""||R(t)&&Object.keys(t).length===0}function gn(t,e,i){let n=Zt(t,e,i);return R(n)?n:{}}function Zt(t,e,i){if(e.length===0)return Pr(i)?void 0:i;let[n,...r]=e;if(typeof n=="number"){let a=Array.isArray(t)?[...t]:[];for(;a.length<n;)a.push({});let d=Zt(a[n],r,i);return a[n]=d===void 0?{}:d,a}let o=R(t)?{...t}:{},s=Zt(o[n],r,i);return s===void 0?delete o[n]:o[n]=s,Object.keys(o).length===0?void 0:o}var Yt={key:64,title:255,role:64},Rr=365;function je(t){let e=t.extra?.tasks;return Array.isArray(e)?e.filter(i=>i!==null&&typeof i=="object"&&!Array.isArray(i)):[]}function mt(t,e){return{...t,extra:{...t.extra,tasks:e}}}var N=t=>typeof t=="string"?t:"";function Qt(t,e){let i=t.toLowerCase().replace(/[äöüß]/g,r=>({\u00E4:"ae",\u00F6:"oe",\u00FC:"ue",\u00DF:"ss"})[r]??r).normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,Yt.key)||"aufgabe",n=i;for(let r=2;e.includes(n);r++){let o=`_${r}`;n=i.slice(0,Yt.key-o.length)+o}return n}function bn(t,e){let i=t[e]??{},n={};for(let o of["key","title","role"]){let s=N(i[o]).trim();s===""?n[o]="empty":[...s].length>Yt[o]?n[o]="long":o==="title"&&s.includes("{{")?n[o]="placeholder":o==="key"&&t.slice(0,e).some(a=>N(a.key).trim()===s)&&(n[o]="duplicate")}let r=i.dueDays;return typeof r=="number"&&(r<0||r>Rr)&&(n.dueDays="range"),n}function yn(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}function Xt(t,e){return e!=null&&e!==""&&!(t??[]).some(i=>i.value===String(e))}function Dr(t,e,i){if(!i.endpoint)return[];let n=we(e.endpoint),r=n===""?void 0:i.endpoint(n);if(!r)return[{code:"api_endpoint_missing",step:t,severity:"error"}];let o=[],s=yn(e.params);(r.pathParams??[]).some(d=>we(s[d])==="")&&o.push({code:"api_param_missing",step:t,severity:"error"});let a=ft(r.requestSchema);if(a){let d=ht(a),u=yn(e.payload);Oe(d,u).length>0&&o.push({code:"api_required_unmapped",step:t,severity:"error"}),Ie(d,u).length>0&&o.push({code:"api_unknown_field",step:t,severity:"hint"})}return o}function ei(t){let e=t.inputs,i={};if(e!==null&&typeof e=="object"&&!Array.isArray(e))for(let[n,r]of Object.entries(e))typeof r=="string"&&r.trim()!==""&&(i[n]=r);return i}function vn(t,e){let i=[],n=new Set(t.steps.map(s=>s.name)),r=null,o=()=>r??=new Set(ct(t).map(s=>s.name));t.id.trim()===""&&i.push({code:"id_missing",step:null,severity:"error"}),t.steps.length>0&&!n.has(t.startStep)&&i.push({code:"start_step_missing",step:null,severity:"error"});for(let s of t.steps){s.transitions.forEach((u,c)=>{n.has(u.to)||i.push({code:"target_unknown",step:s.name,transition:c,severity:"error"})});let a=oe(s);if(a==="otp-request"&&(we(s.config.entity)===""?i.push({code:"otp_table_missing",step:s.name,severity:"error"}):(we(s.config.field)===""||we(s.config.emailField)==="")&&i.push({code:"otp_field_missing",step:s.name,severity:"error"})),a==="otp-verify"&&!t.steps.some(u=>u.action==="otp_request")&&i.push({code:"otp_request_missing",step:s.name,severity:"error"}),a==="workflow"&&e.startInputs){let u=we(s.config.workflowId),c=ei(s.config),l=o();u!==""&&e.startInputs(u).some(f=>f.required&&c[f.name]===void 0&&!l.has(f.name))&&i.push({code:"workflow_input_missing",step:s.name,severity:"error"})}a==="api-call"&&e.hasAction("api_call")&&i.push(...Dr(s.name,s.config,e)),(s.type==="approval"?[s.role??""]:s.type==="tasks"?je(s).map(u=>N(u.role)):[]).some(u=>u!==""&&e.hasRole?.(u)===!1)&&i.push({code:"role_unknown",step:s.name,severity:"hint"}),s.type==="interactive"?(s.action&&!e.hasAction(s.action)&&i.push({code:"action_unknown",step:s.name,severity:"error"}),s.transitions.length>0&&!s.transitions.some(u=>(u.event??"")!=="")&&i.push({code:"interactive_without_event",step:s.name,severity:"error"}),s.fields.forEach((u,c)=>{if(u.type==="file"&&(u.handler??"")===""&&i.push({code:"file_without_handler",step:s.name,field:c,severity:"hint"}),u.type==="select"){let l=ut(u.options),f=l.map((g,b)=>pt(l,b)),p=new Set(f.filter(g=>g!==null));for(let g of f.includes(null)?p:[...p,"options_missing"])i.push({code:g,step:s.name,field:c,severity:"hint"})}})):s.type==="automatic"&&(s.action===null||s.action===""?s.transitions.length>0&&i.push({code:"action_missing",step:s.name,severity:"error"}):e.hasAction(s.action)?e.actionFields?.(s.action).some(u=>u.type==="select"&&Xt(u.options,s.config[u.name]))&&i.push({code:"choice_unknown",step:s.name,severity:"hint"}):i.push({code:"action_unknown",step:s.name,severity:"error"}))}return i}function we(t){return typeof t=="string"?t.trim():""}var Cr=400,ke=t=>t.type==="approval"||t.type==="tasks"?t.type:oe(t),bt={complete:!1,actionsLoaded:null,actions:[],models:[],writableModels:[],uploadHandlers:[],templates:[],definitions:[],endpoints:[],roles:null,draftsOnly:!1,tasks:!1};async function wn(t,e,i){let n=!0,r=!1,o=async k=>{try{return await k()}catch{return n=!1,[]}},s=async()=>{let k=await t.capabilities?.(e).catch(()=>null);return{roles:k?.roles===!0&&t.roles!==void 0?await t.roles(e).then(E=>E.roles,()=>(n=!1,null)):null,draftsOnly:k?.draftsOnly===!0,tasks:k?.tasks===!0}},[a,d,u,c,l,f,p,g,b]=await Promise.all([o(async()=>{let{actions:k}=await t.actions(e);return r=!0,i?.({actions:k,actionsLoaded:r}),k}),o(async()=>(await t.dataModels(!1,e)).models),o(async()=>(await t.dataModels(!0,e)).models),o(async()=>(await t.uploadHandlers(e)).handlers),o(async()=>(await t.templates("email",e)).templates),o(async()=>(await t.templates("page",e)).templates),o(async()=>(await t.definitions(e)).definitions),o(async()=>(await t.apiEndpoints(e)).endpoints),s()]);return{complete:n,actionsLoaded:r,actions:a,models:d,writableModels:u,uploadHandlers:c,templates:[...l,...f],definitions:p,endpoints:g,...b}}function Ne(t){let e=null;return(...i)=>((e===null||i.some((n,r)=>n!==e.deps[r]))&&(e={deps:i,result:t(...i)}),e.result)}var ti=(t,e)=>JSON.stringify({definition:t,status:e}),gt=class{constructor(e,i,n,r){this.t=i;this.errorText=n;this.changed=r;this.model=e===null?nn():st({...e.definition,id:e.id}),this.status=e?.status??"active",this.savedId=e?.id??null,this.version=e?.version??null,this.savedName=this.model.name,this.savedStatus=e?.status??null,this.activeVersion=e===null?null:e.readOnly?e.activeVersion:Nt(e),this.#t=e?.revision,this.#n=e?.discardable??!1,this.#r=e?.deletable??!1,this.totalInstances=e?.totalInstances??0,this.archived=e?.readOnly??!1,this.#e=Ht(this.model)[0]??null,this.#i=ti(Z(this.model),this.status)}t;errorText;changed;model;status;#e;selection=0;view="visual";jsonText="";message=null;saving=!1;savedId;version;savedName;savedStatus;activeVersion;#t;#n;#r;totalInstances;archived;locked=!1;onlyDrafts=!1;#l=bt;#o=null;#a=[];#d=null;#i;#p;#f=new Map;connect(e){this.#o=e,this.#y()}get catalogs(){return this.#l}set catalogs(e){this.#l=e,this.changed()}get readOnly(){return this.archived||this.locked}get draftsOnly(){return this.onlyDrafts||this.catalogs.draftsOnly}get target(){return this.draftsOnly?"draft":this.status}offers(e){if(e==="tasks")return this.catalogs.tasks;let{actionsLoaded:i,actions:n}=this.catalogs;return i===!1||e==="approval"||sn(e).every(r=>n.some(o=>o.key===r))}get isNew(){return this.savedId===null}get discardable(){return this.#n&&!this.readOnly&&this.#t!==void 0&&this.#o?.discardDraft!==void 0}get deletable(){return this.#r&&!this.readOnly&&this.#t!==void 0&&this.#o?.deleteDefinition!==void 0}get selected(){return this.#e}set selected(e){this.#e=e,this.selection++}get step(){return this.model.steps.find(e=>e.name===this.selected)??null}endpoint(e){return this.catalogs.endpoints.find(i=>i.name===e)}#g=Ne(e=>Ht(e));get order(){return this.#g(this.model)}#b=Ne(e=>un(e));get sections(){return this.#b(this.model)}get unreachable(){let e=this.sections.at(-1);return e?.kind==="unreachable"?e.steps:[]}#u=Ne((e,i)=>ct(e,n=>this.endpoint(n)));get variables(){return this.#u(this.model,this.catalogs)}variablesBefore(e){return this.variables.filter(i=>i.origin.kind==="input"||i.origin.step!==e.name).map(i=>i.name)}#h=Ne((e,i,n)=>{let{complete:r,actionsLoaded:o,actions:s,definitions:a,roles:d}=i,u=vn(e,{hasAction:f=>!o||s.some(p=>p.key===f),...r?{actionFields:f=>s.find(p=>p.key===f)?.fields??[],startInputs:f=>_e(a.find(p=>p.id===f))??[],endpoint:f=>this.endpoint(f)}:{},...d===null?{}:{hasRole:f=>d.some(p=>p.key===f)}}),c=f=>`${f.code}|${f.step}|${f.transition??""}`,l=new Set(u.map(c));return[...u.map(f=>({...f,message:this.t(`validation.${f.code}`)})),...n.filter(f=>!l.has(c(f))).map(f=>({...f,severity:"error"}))]});get issues(){return this.#h(this.model,this.catalogs,this.#a)}get errors(){return this.issues.filter(e=>e.severity==="error")}#c=Ne((e,i,n)=>{let r=n===null?Z(e):ii(n);return r===null?null:ti(r,i)});get dirty(){let e=this.view==="json"?this.jsonText:null;return!this.archived&&this.#c(this.model,this.status,e)!==this.#i}update(e){this.readOnly||(this.message=null,this.model=e(this.model),this.#y(),this.changed())}updateStep(e,i){this.update(n=>zt(n,e,i))}setConfig(e,i,n){this.updateStep(e.name,r=>{let{[i]:o,...s}=r.config,a=n===""||n===!1||n===void 0||Array.isArray(n)&&n.length===0;return{...r,config:a?s:{...s,[i]:n}}})}select(e){this.message=null,this.selected=e,this.changed()}setStatus(e){this.message=null,this.status=e,this.changed()}add(e){if(!this.readOnly){if(e==="approval"||e==="tasks"){let i=lt(this.model),n=Pe(i,e);this.update(r=>({...r,steps:[...r.steps,e==="tasks"?mt(n,[]):{...n,role:""}],startStep:r.steps.some(o=>o.name===r.startStep)?r.startStep:i})),this.selected=i}else{let i=o=>this.t(`otp.default.${o}`),{model:n,name:r}=an(this.model,e,{requestTitle:i("requestTitle"),requestDescription:i("requestDescription"),identifierLabel:i("identifierLabel"),sendLabel:i("sendLabel"),verifyTitle:i("verifyTitle"),verifyDescription:i("verifyDescription"),codeLabel:i("codeLabel"),confirmLabel:i("confirmLabel"),renewLabel:i("renewLabel")});this.update(()=>n),this.selected=r}this.changed()}}setKind(e,i){this.update(n=>dn(n,e,i))}rename(e,i){let n=Ut(this.model,e,i);return n!==null?this.t(`editor.step.nameError.${n}`):(this.update(r=>ln(r,e,i)),this.selected===e&&(this.#e=i.trim(),this.changed()),null)}remove(e){let{model:i,selected:n}=this;this.update(r=>Qi(r,r.steps.findIndex(o=>o.name===e))),this.model!==i&&(n===e&&(this.selected=this.order[0]??null),this.message={ok:!0,text:en(i,this.model,e).map(({key:r,params:o})=>this.t(r,o)).join(" "),undo:()=>{this.update(()=>i),this.selected=n,this.changed()}},this.changed())}choice(e){return this.#f.get(e)}setChoice(e,i){i===void 0?this.#f.delete(e):this.#f.set(e,i),this.changed()}setView(e){e!==this.view&&(e==="json"?(this.jsonText=JSON.stringify(Z(this.model),null,2),this.message=null,this.view="json",this.changed()):this.#w())}setJson(e){this.message=null,this.jsonText=e,this.changed()}#w(){let e=ii(this.jsonText);if(e===null){this.#s(this.t("editor.message.jsonInvalidSwitch"));return}this.archived||(this.model=st(e)),this.step===null&&(this.selected=this.order[0]??null),this.message=null,this.view="visual",this.#y(),this.changed()}#y(){clearTimeout(this.#p);let{model:e}=this;this.#o===null||this.readOnly||e.steps.length===0||(this.#p=setTimeout(()=>{let i=Z({...e,id:e.id.trim()||"neu"});this.#o?.validateDefinition(i).then(({errors:n})=>{this.model===e&&(this.#a=n,this.#d=e,this.changed())},()=>{})},Cr))}#s(e){return this.message={ok:!1,text:e},this.changed(),null}async save(e=!1){let i=this.#o;if(i===null||this.readOnly||this.saving)return null;let{model:n,target:r,view:o,jsonText:s}=this,a=o==="json"?ii(s):Z(n);if(a===null)return this.#s(this.t("editor.message.jsonInvalid"));let d=f=>typeof a[f]=="string"?a[f].trim():"",u=d("id"),c=d("name")||u;if(u==="")return this.#s(this.t("editor.message.idMissing"));let l=this.#h(n,this.catalogs,this.#d===n?this.#a:[]);if(o==="visual"&&r==="active"&&l.some(f=>f.severity==="error"))return this.#s(this.t("editor.issues.activeBlocked"));this.saving=!0,this.message=null,this.changed();try{let f=await i.saveDefinition(u,{definition:a,name:c,status:r,...u!==this.savedId?{create:!0}:e||this.#t===void 0?{}:{revision:this.#t}}),p=o==="json"?st({...a,id:u,name:c}):{...n,id:u,name:c};return this.#i=ti(Z(p),f.status),o==="json"&&this.view==="json"&&this.jsonText===s?(this.model=p,this.jsonText=JSON.stringify(Z(p),null,2)):o==="visual"&&(this.model={...this.model,id:u,name:this.model.name===n.name?c:this.model.name}),(this.status===r||this.draftsOnly)&&(this.status=f.status),this.savedId=f.id,this.version=f.version,this.savedName=c,this.savedStatus=f.status,this.activeVersion=Nt(f),this.#t=f.revision,this.#n=f.discardable??!1,this.#r=f.deletable??!1,this.totalInstances=f.totalInstances??0,(this.model.steps===n.steps||o==="json")&&(this.#a=f.validation,this.#d=this.model),this.message={ok:!0,text:this.t("editor.message.saved",{id:u,version:f.version,status:this.t(`status.definition.${f.status}`).toLocaleLowerCase("de")})},f}catch(f){let p=I.from(f);if(p.code==="exists")return this.#s(this.t("editor.message.idTaken",{id:u}));if(p.code==="stale")return this.#s(this.t("editor.message.stale")),"stale";let g=["id","name"].flatMap(b=>(p.fields[b]??[]).map(k=>`${this.t(`editor.${b}`)}: ${k}`));return g.length>0?this.#s(g.join(" ")):p.errors.length===0?this.#s(this.errorText(p)):(this.model===n&&(this.#a=p.errors,this.#d=n),this.#s(p.errors.map(b=>b.message).join("; ")))}finally{this.saving=!1,this.changed()}}async delete(){let e=this.#o,i=this.savedId;if(!this.deletable||this.saving||e?.deleteDefinition===void 0||i===null)return!1;this.saving=!0,this.message=null,this.changed();try{return await e.deleteDefinition(i,this.#t??""),!0}catch(n){let r=I.from(n);return r.status===404?!0:(this.#s(ji(this.t,r)??this.errorText(r)),!1)}finally{this.saving=!1,this.changed()}}async discard(){let e=this.#o,i=this.savedId;if(!this.discardable||this.saving||e?.discardDraft===void 0||i===null)return null;this.saving=!0,this.message=null,this.changed();try{return{below:await e.discardDraft(i,this.#t??""),gone:!1}}catch(n){let r=I.from(n);if(r.code!=="stale")return this.#s(this.errorText(r));let o=await e.definition(i,new AbortController().signal).catch(()=>null);return o!==null&&o.version<(this.version??0)?{below:o,gone:!0}:this.#s(this.t("editor.discard.stale"))}finally{this.saving=!1,this.changed()}}};function ii(t){try{let e=JSON.parse(t);return e!==null&&typeof e=="object"&&!Array.isArray(e)?e:null}catch{return null}}var kn=h`<svg class="arrow" viewBox="0 0 22 10" aria-hidden="true">
  <path d="M1 5h18M15 1.5 19 5l-4 3.5" />
</svg>`;function $n(t,e,i){let{store:n,t:r}=t,o=new Map(n.model.steps.map(l=>[l.name,ke(l)])),s=new Set(n.errors.map(l=>l.step)),a=l=>{let f=o.get(l)??"automatic";return h`<button
      type="button"
      class="tile ${s.has(l)?"invalid":""}"
      part="tile"
      data-kind=${f}
      aria-pressed=${String(n.selected===l)}
      @click=${()=>n.select(l)}
    >
      ${he(f)}${l}
      ${s.has(l)?h`<span class="sr-only">(${r("editor.step.issues")})</span>`:m}
    </button>`},d=(l,f=!1)=>l.map((p,g)=>h`${f||g>0?kn:m}${a(p)}`),u=(l,f)=>h`<svg class="bundle" height=${l} viewBox="0 0 56 ${l}" aria-hidden="true">
      ${f.map(p=>D`<path d=${p} />`)}
    </svg>`,c=l=>{let{height:f}=rt(l.lanes.length),p=l.lanes.some(g=>g.rejection)&&l.lanes.filter(g=>!g.rejection).length===1;return h`<div class="fork" data-fork>
      ${l.prev===null?m:h`${a(l.prev)}${kn}`} ${a(l.from)}
      ${u(f,Ki(l.lanes.length))}
      <div>
        ${l.lanes.map(({label:g,rejection:b,steps:k})=>h`<div class="lane" data-lane>
              ${b?h`<span class="condition button">${r("editor.flow.rejected")}</span>`:m}
              ${b&&g.kind==="else"?m:h`<span class="condition ${g.kind}"
                      >${g.kind==="condition"?g.text:g.kind==="button"?r("editor.flow.button",{label:g.text}):r(p?"editor.flow.approved":"editor.flow.else")}</span
                    >`}
              ${d(k,!0)}
              ${l.merge===null?m:h`<span class="fill" aria-hidden="true"></span>`}
            </div>`)}
      </div>
      ${l.merge===null?m:h`<span class="sr-only">${r("editor.flow.merge")}</span>
              ${u(f,Gi(l.lanes.length))} ${a(l.merge)} ${d(l.tail,!0)}
              ${l.continues?h`<span aria-hidden="true">…</span>`:m}`}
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
    ${e?m:n.sections.length===0?t.hint(r("editor.flow.empty")):h`<div class="frame" part="flow-frame">
              ${n.sections.map((l,f)=>l.kind==="chain"?h`<div class="chain">${d(l.steps,f>0)}</div>`:l.kind==="fork"?c(l):h`<div class="chain unreachable">
                        <span class="hint" part="hint">${r("editor.flow.unreachable")}</span>
                        ${l.steps.map(a)}
                      </div>`)}
            </div>`}
  </section>`}var vt=class{constructor(e,i){this.t=e;this.focus=i}t;focus;get readOnly(){return!1}text(e){return this.#e(e,h`<input
        id=${e.id}
        part="input"
        class=${e.mono?"mono":m}
        type=${e.type??"text"}
        min=${e.min??m}
        max=${e.max??m}
        list=${e.list??m}
        maxlength=${e.maxLength??m}
        placeholder=${e.placeholder??m}
        inputmode=${e.inputMode??m}
        autocomplete=${e.type==="password"?"new-password":"off"}
        ?readonly=${this.readOnly||e.readOnly}
        aria-invalid=${e.error?"true":m}
        aria-describedby=${yt(e)}
        .value=${pe(e.value)}
        @input=${i=>e.set(i.target.value)}
      />`)}area(e){return this.#e(e,h`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":m}
        maxlength=${e.maxLength??m}
        rows=${e.rows??m}
        spellcheck=${e.mono?"false":m}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":m}
        aria-describedby=${yt(e)}
        .value=${pe(e.value)}
        @input=${i=>e.set(i.target.value)}
      ></textarea>`)}select(e){let i=e.value===""||e.options.some(n=>n.value===e.value);return this.#e(e,h`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":m}
          aria-describedby=${yt(e)}
          @change=${n=>e.set(n.target.value)}
        >
          ${e.none===void 0?m:h`<option value="">${e.none}</option>`}
          ${e.options.map(n=>h`<option value=${n.value}>${n.label}</option>`)}
          ${i?m:h`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??m}`)}check(e){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??m}
          part="checkbox"
          ?disabled=${this.readOnly||e.disabled}
          aria-describedby=${yt(e)}
          .checked=${pe(e.checked)}
          @change=${i=>e.set(i.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return h`<p class="hint wide" part="hint">${e}</p>`}add(e,i,n,r){return this.readOnly?m:h`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{n(),this.focus(Le(r),Le(e))}}
        >
          ${i}
        </button>`}order(e,i,n,r,o){let s=(a,d)=>{let u=this.t(`editor.order.${a}`,{name:r}),c=a==="up"?"down":"up";return h`<button
        type="button"
        class="order"
        part="button button-order"
        id="${e(i)}-${a}"
        aria-label=${u}
        title=${u}
        ?disabled=${d<0||d>=n}
        @click=${()=>{o(d),this.focus(`${Le(`${e(d)}-${a}`)}:not([disabled])`,Le(`${e(d)}-${c}`))}}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${D`<path d=${a==="up"?"M3 10l5-5 5 5":"M3 6l5 5 5-5"} />`}
        </svg>
      </button>`};return this.readOnly||n<2?m:h`${s("up",i-1)} ${s("down",i+1)}`}remove(e,i,n,r=null){return this.readOnly?m:h`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${r??e}
          ?data-locked=${r!==null}
          aria-disabled=${r===null?m:"true"}
          @click=${()=>{r===null&&(i(),this.focus(Le(n)))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${D`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,i){return h`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${i} ${this.#t(e)}
    </div>`}#t(e){return h`${e.error?h`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:m}
    ${e.hint?h`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:m}`}},Le=t=>`[id="${CSS.escape(t)}"]`;function Y(t,e,i){let n=[...t];return n.splice(i,0,...n.splice(e,1)),n}function yt(t){return[t.error?`${t.id}-error`:"",t.hint?`${t.id}-hint`:""].filter(e=>e).join(" ")||m}function ni(t){for(let e of t.querySelectorAll("select[data-value]")){let i=e.dataset.value;e.value!==i&&(e.value=i)}}var wt=class extends vt{constructor(i,n,r){super(n,r);this.store=i}store;get readOnly(){return this.store.readOnly}};function _(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function se(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var ri=t=>Array.isArray(t)?t.filter(e=>typeof e=="string"):[],j=t=>`{{${t}}}`,Fe=t=>t.map(e=>({value:e.name,label:`${e.label} (${e.name})`})),Q=t=>t.map(e=>({value:e.id,label:`${e.name} (${e.id})`}));var Sn={"step.kind.automatic":"Automatisch","step.kind.interactive":"Interaktiv","step.kind.timer":"Timer","step.kind.workflow":"Workflow","step.kind.data-check":"Datencheck","step.kind.data-write":"Daten schreiben","step.kind.api-call":"API-Aufruf","step.kind.automatic.description":"L\xE4uft im Hintergrund und f\xFChrt eine Aktion aus.","step.kind.interactive.description":"H\xE4lt an und zeigt dem Benutzer eine Seite.","step.kind.timer.description":"Wartet eine festgelegte Zeit.","step.kind.workflow.description":"St\xF6sst einen anderen Workflow an.","step.kind.data-check.description":"Liest einen Wert aus einer Tabelle.","step.kind.data-write.description":"\xC4ndert Werte in einer Tabelle.","step.kind.api-call.description":"Ruft einen Endpunkt einer REST-Verbindung auf.","step.kind.otp-request":"Code anfordern","step.kind.otp-verify":"Code pr\xFCfen","step.kind.otp-request.description":"Best\xE4tigung per E-Mail-Code: legt \xABCode anfordern\xBB und \xABCode pr\xFCfen\xBB an.","step.kind.otp-verify.description":"Pr\xFCft den Code, der per E-Mail kam.","editor.id":"Workflow-ID","editor.id.placeholder":"workflow-id","editor.name":"Anzeigename","editor.version.title":"Gespeicherte Fassung","editor.version.new":"neu","editor.status.label":"Status beim n\xE4chsten Speichern","editor.status.active.hint":"Aktiv: Speichern erzeugt eine neue Version, neue Durchl\xE4ufe nutzen sie.","editor.status.draft.hint":"Entwurf: wird nicht gestartet. Eine aktive Version bleibt daneben in Betrieb.","editor.status.inactive.hint":"Inaktiv: schaltet den Workflow aus, auch seine fr\xFCheren aktiven Versionen.","editor.status.inactive.hint.draft":"Inaktiv: schaltet den Workflow aus, auch die aktive v{version}. Gespeichert wird der Inhalt dieses Entwurfs, nicht jener von v{version}.","editor.draftsOnly":"Speichern legt einen Entwurf ab. Ver\xF6ffentlicht wird er in der Anwendung, nicht hier.","editor.state.active":"Neue Durchl\xE4ufe nutzen diese Version.","editor.state.activeIs":"Aktiv ist v{version}: Damit starten neue Durchl\xE4ufe.","editor.state.off":"Keine Version ist aktiv, der Workflow l\xE4sst sich nicht starten.","editor.view.label":"Ansicht","editor.view.visual":"Visuell","editor.view.json":"JSON","editor.readOnly":"\xC4ltere Version \u2013 schreibgesch\xFCtzt.","editor.readOnly.host":"Schreibgesch\xFCtzt.","editor.state.readOnlyActive":"Aktive Version \u2013 schreibgesch\xFCtzt. Bearbeitet wird der neuere Entwurf.","editor.loading":"Wird geladen \u2026","editor.message.saved":"Gespeichert: {id} v{version} ({status}).","editor.message.idMissing":"Bitte eine ID f\xFCr den Workflow angeben.","editor.message.jsonInvalid":"Ung\xFCltiges JSON.","editor.message.jsonInvalidSwitch":"Ung\xFCltiges JSON \u2013 bitte korrigieren.","editor.issues.title":"{n} Schritt(e) brauchen Aufmerksamkeit","editor.issues.titleOne":"1 Schritt braucht Aufmerksamkeit","editor.issues.general":"Ablauf","editor.issues.activeBlocked":"Mit Status \xABAktiv\xBB kann erst gespeichert werden, wenn alle Hinweise behoben sind. Als Entwurf l\xE4sst sich der Stand sichern.","editor.flow.title":"Ablauf","editor.flow.label":"Ablauf-Vorschau","editor.flow.collapse":"Einklappen","editor.flow.expand":"Ausklappen","editor.flow.empty":"noch keine Schritte","editor.flow.else":"Sonst","editor.flow.approved":"Freigegeben","editor.flow.rejected":"Abgelehnt","editor.flow.merge":"Zusammenf\xFChrung","editor.flow.button":"Knopf \xAB{label}\xBB","editor.flow.unreachable":"Nicht erreichbar","editor.side.label":"Ablauf-Einstellungen","editor.steps.title":"Schritte","editor.steps.add":"+ Schritt","editor.steps.delete":"{name} l\xF6schen","editor.steps.start":"Start","editor.steps.unreachable":"vom Start aus nicht erreichbar","editor.step.deleted":"Schritt \xAB{name}\xBB gel\xF6scht.","editor.step.deleted.open":"Nach {steps} fehlt jetzt ein Weg, der hierher f\xFChrte. Bitte neu verbinden.","editor.step.deleted.rejection":"Bei {steps} ist damit auch der Weg nach einer Ablehnung weg.","editor.step.deleted.start":"Der Ablauf beginnt jetzt mit \xAB{name}\xBB.","editor.startStep":"Start-Schritt","editor.inputs.title":"Startkontext","editor.inputs.add":"+ Angabe","editor.inputs.name":"Name","editor.inputs.required":"Pflicht","editor.inputs.label":"Label","editor.inputs.example":"Beispiel","editor.inputs.remove":"Angabe {name} entfernen","editor.inputs.empty":"Keine Angaben: Beim Start wird nichts gepr\xFCft.","editor.vars.title":"Kontext-Variablen","editor.vars.empty":"Noch keine. Sie entstehen aus dem Startkontext, aus Eingabefeldern und aus Datencheck-Schritten.","editor.vars.origin.input":"Startkontext","editor.vars.origin.data-check":"Datencheck \xAB{step}\xBB","editor.vars.origin.data-write":"Schreib-Schritt \xAB{step}\xBB","editor.vars.origin.otp":"Best\xE4tigungscode \xAB{step}\xBB","editor.vars.origin.workflow":"Workflow-Schritt \xAB{step}\xBB","editor.vars.origin.api-call":"API-Aufruf \xAB{step}\xBB","editor.vars.origin.approval":"Kommentar der Ablehnung in \xAB{step}\xBB","editor.vars.origin.field":"Eingabe in \xAB{step}\xBB","editor.detail.empty.title":"Kein Schritt ausgew\xE4hlt","editor.detail.empty.text":"W\xE4hle links einen Schritt oder f\xFCge unten einen hinzu.","editor.step.name":"Schrittname","editor.step.nameHint":"Name im Ablauf: {name} \xB7 Umbenennen zieht \xDCberg\xE4nge und Start-Schritt mit.","editor.step.nameHintStart":"Name im Ablauf: {name} \xB7 Start-Schritt \xB7 Umbenennen zieht \xDCberg\xE4nge mit.","editor.step.nameError.empty":"Bitte einen Namen angeben.","editor.step.nameError.invalid":"Nur Buchstaben, Ziffern, _ und -, ohne Leerzeichen.","editor.step.nameError.duplicate":"Diesen Namen hat schon ein anderer Schritt.","editor.step.kind":"Schritt-Art","editor.step.public":"Auf der \xF6ffentlichen Seite","editor.step.public.default":"Standard \u2014 nur Eingabe-Schritte","editor.step.public.show":"Anzeigen","editor.step.public.hide":"Ausblenden","editor.step.template":"Seitenvorlage (optional)","editor.step.template.none":"\u2014 keine \u2014","editor.step.template.hint":"Mit Vorlage erscheint ihr Inhalt oberhalb der Felder.","editor.step.title":"\xDCberschrift","editor.step.titlePublic":"\xDCberschrift (auf der \xF6ffentlichen Seite)","editor.step.description":"Beschreibung","editor.step.sensitive":"Heikle Felder freigeben (optional)","editor.step.sensitive.hint":"Kontext-Schl\xFCssel, mit Komma getrennt \u2014 etwa \xABp_iban, p_ahv_nummer\xBB. Ohne Freigabe bleiben heikle Werte auf der \xF6ffentlichen Seite leer, auch wenn die Seitenvorlage einen Platzhalter darauf hat. Gilt nur f\xFCr diesen Schritt.","editor.step.back":"Ein Schritt zur\xFCck erlaubt","editor.step.back.hint":"F\xFChrt zum zuletzt besuchten interaktiven Schritt. Bereits Geschehenes, etwa eine versendete Mail, wird nicht r\xFCckg\xE4ngig gemacht.","editor.step.issues":"Hinweise zu diesem Schritt","editor.fields.title":"Eingabefelder","editor.fields.add":"+ Feld","editor.fields.name":"Name","editor.fields.label":"Label","editor.fields.type":"Typ","editor.fields.remove":"Feld {name} entfernen","editor.fields.type.text":"Text","editor.fields.type.number":"Zahl","editor.fields.type.date":"Datum","editor.fields.type.select":"Auswahl","editor.fields.type.boolean":"Ja/Nein","editor.fields.type.file":"Datei","editor.fields.type.display":"Nur anzeigen","editor.fields.display.hint":"Zeigt den Kontextwert {{{name}}} und nimmt keine Eingabe an.","editor.fields.handler":"Pr\xFCfung","editor.fields.handler.none":"\u2014 Pr\xFCfung w\xE4hlen \u2014","editor.fields.handler.missing":"Ohne Pr\xFCfung wird jede hochgeladene Datei abgelehnt.","editor.fields.handler.empty":"Die Host-App bietet keine Datei-Pr\xFCfungen an.","editor.fields.new.label":"Feld","editor.fields.required":"Pflichtfeld","editor.fields.required.hint.boolean":"Ohne Haken geht es nicht weiter.","editor.fields.required.hint":"Leer geht es nicht weiter.","editor.action":"Aktion","editor.action.none":"\u2014 Aktion w\xE4hlen \u2014","editor.action.choice.none":"\u2014 Bitte w\xE4hlen \u2014","editor.action.choice.unknown":"Diesen Wert gibt es nicht mehr. Bitte neu w\xE4hlen.","editor.action.empty":"Keine Aktionen verf\xFCgbar.","editor.action.templateInline":"\u2014 eigenes (inline) \u2014","editor.action.templateOverrides":"Die Vorlage \xFCberschreibt Betreff und Inhalt beim Versand.","editor.action.yes":"Ja","editor.timer.wait":"Wartezeit","editor.timer.unit":"Einheit","editor.timer.minutes":"Minuten","editor.timer.hours":"Stunden","editor.timer.days":"Tage","editor.workflow.target":"Workflow","editor.workflow.none":"\u2014 Workflow w\xE4hlen \u2014","editor.workflow.wait":"Auf Abschluss warten","editor.workflow.inputs":"Startkontext","editor.workflow.inputs.none":"Dieser Ablauf verlangt keinen Startkontext. Er erh\xE4lt den ganzen \xF6ffentlichen Kontext.","editor.workflow.inputs.hint":"Der Ablauf erh\xE4lt den ganzen \xF6ffentlichen Kontext; hier zugeordnete Werte gehen vor.","editor.workflow.inputs.required":"Pflicht","editor.workflow.inputs.unset":"\u2014 nicht zugeordnet \u2014","editor.workflow.inputs.custom":"Eigener Wert \u2026","editor.workflow.inputs.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.workflow.inputs.inherited":"Wird aus {{{name}}} \xFCbernommen.","editor.workflow.inputs.missing":"Pflichtfeld: bitte zuordnen.","editor.api.endpoint":"Endpunkt","editor.api.endpoint.none":"Endpunkt w\xE4hlen \u2026","editor.api.endpoint.empty":"Noch keine Endpunkte. Ein Admin legt sie unter \xABDatenquellen\xBB \u2192 \xABEndpunkte\xBB an.","editor.api.endpoint.info":"{method} {path} \xB7 {connection}","editor.api.endpoint.unknown":"Den Endpunkt \xAB{name}\xBB gibt es nicht (mehr).","editor.api.params":"Pfad-Parameter","editor.api.query":"Query-Parameter","editor.api.query.hint":"Leere Werte werden nicht angeh\xE4ngt.","editor.api.query.add":"+ Parameter","editor.api.query.key":"Name","editor.api.query.remove":"Parameter entfernen","editor.api.payload":"Payload","editor.api.payload.none":"Dieser Endpunkt sendet keinen Payload.","editor.api.payload.hint":"Leere optionale Felder, Objekte und Listen werden nicht gesendet. Pflichtfelder sind markiert.","editor.api.required":"Pflicht","editor.api.unset":"\u2014 nicht zugeordnet \u2014","editor.api.custom":"Eigener Wert \u2026","editor.api.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.api.missing":"Pflichtfeld: bitte zuordnen.","editor.api.array.fixed":"Feste Eintr\xE4ge","editor.api.array.each":"Aus Liste","editor.api.array.whole":"Ganze Variable","editor.api.array.mode":"Belegung der Liste {name}","editor.api.array.source":"Liste aus dem Kontext","editor.api.array.entry":"Eintrag {n}","editor.api.array.add":"+ Eintrag","editor.api.array.remove":"Eintrag entfernen","editor.api.array.itemHint":"Je Element: {{item}} oder {{item.feld}}.","editor.api.array.element":"Je Element","editor.api.preview":"Vorschau des Payloads","editor.api.preview.hint":"Werte als Platzhalter; was zur Laufzeit leer ist, f\xE4llt weg. Bei \xABAus Liste\xBB steht ein Element.","editor.api.as":"Ergebnis-Variable","editor.api.asHint":"Ergebnis in {vars}.","editor.api.unknownFields":"Zugeordnet, aber nicht im Schema (wird nicht gesendet): {paths}.","editor.workflow.wait.hint":"Ohne H\xE4kchen l\xE4uft dieser Ablauf sofort weiter; mit H\xE4kchen wartet er auf das Ergebnis.","editor.data.table":"Tabelle","editor.data.table.none":"\u2014 Tabelle w\xE4hlen \u2014","editor.data.table.writeHint":"Nur Tabellen, die die Host-App zum Schreiben freigegeben hat.","editor.data.table.empty":"Die Host-App hat keine Tabellen freigegeben.","editor.data.id":"Datensatz-ID (z. B. {{antrag_id}})","editor.data.field":"Feld","editor.data.field.none":"\u2014 Feld w\xE4hlen \u2014","editor.data.fields":"Weitere Felder (nur anzeigen)","editor.data.fields.first":"Erst eine Tabelle w\xE4hlen.","editor.data.fields.hint":"Im Kontext als {vars}.","editor.data.as":"Ergebnis-Variable","editor.data.check.asHint":"Ergibt {{{as}}} und {{{as}}Found}, damit der Ablauf auch auf \xABnicht gefunden\xBB verzweigen kann.","editor.data.write.values":"Zu schreibende Felder","editor.data.write.value":"Wert","editor.data.write.valuePlaceholder":"Wert, {{platzhalter}} oder {{now}}","editor.data.write.conditional":"nur unter einer Bedingung","editor.data.write.when":"Nur wenn","editor.data.write.else":"Sonst","editor.data.write.elsePlaceholder":"leer lassen = Spalte unver\xE4ndert","editor.data.write.elseHint":"Leer lassen heisst: Die Spalte bleibt, wie sie ist. Um sie auf leer zu setzen, einen leeren Wert ausdr\xFCcklich eintragen, etwa ''.","editor.data.write.timeHint":"Zeitwerte: {{now}} Datum, {{now.datetime}} Zeitpunkt, {{now.year}} Jahr. Geschrieben wird immer genau ein Datensatz.","editor.data.write.create":"Datensatz anlegen, wenn es ihn noch nicht gibt","editor.data.write.createHint":"Ohne H\xE4kchen \xE4ndert der Schritt nur einen bestehenden Datensatz. Mit H\xE4kchen legt er ihn an, falls er fehlt.","editor.data.write.asHint":"Ergibt {{{as}}} und {{{as}}Count}. \xABNichts geschrieben\xBB ist ein Ergebnis, kein Fehler.","editor.otp.table.hint":"In dieser Tabelle wird die Eingabe gesucht.","editor.otp.field":"Suchfeld","editor.otp.field.hint":"Wird mit der Eingabe verglichen, z. B. E-Mail oder Mitgliedernummer.","editor.otp.emailField":"E-Mail-Feld","editor.otp.emailField.hint":"An diese Adresse geht der Code.","editor.otp.inputLabel":"Beschriftung des Eingabefelds","editor.otp.template":"E-Mail-Vorlage","editor.otp.template.none":"\u2014 Standardtext \u2014","editor.otp.template.hint":"In der Vorlage steht der Code als {{otpCode}}, die G\xFCltigkeit als {{otpMinutes}}.","editor.otp.minutes":"G\xFCltigkeit (Minuten)","editor.otp.neutral":"Gibt es keinen passenden Datensatz, geht keine Mail hinaus; die Person sieht trotzdem die Code-Eingabe. So l\xE4sst sich nicht ausprobieren, welche Angaben es gibt.","editor.otp.verify.request":"Pr\xFCft den Code aus \xAB{name}\xBB.","editor.otp.verify.noRequest":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","editor.otp.verify.asHint":"Ergibt {{{as}}} (ID des Datensatzes) und {{{as}}Verified}. Die weiteren Felder erscheinen als {vars}.","editor.otp.attempts":"Versuche je Code","otp.default.requestTitle":"Best\xE4tigung","otp.default.requestDescription":"Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.","otp.default.identifierLabel":"E-Mail-Adresse","otp.default.sendLabel":"Code senden","otp.default.verifyTitle":"Code eingeben","otp.default.verifyDescription":"Bitte den Code aus der E-Mail eingeben.","otp.default.codeLabel":"Code","otp.default.confirmLabel":"Best\xE4tigen","otp.default.renewLabel":"Neuen Code anfordern","editor.transitions.titleInteractive":"\xDCberg\xE4nge \u2014 was passiert nach dem Absenden?","editor.transitions.title":"\xDCberg\xE4nge \u2014 was passiert danach?","editor.transitions.add":"+ \xDCbergang","editor.transitions.id":"\xFCbergang_{n}","editor.transitions.hint":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft.","editor.transitions.hintInteractive":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft. Jedes Ereignis erscheint als Knopf.","editor.transitions.empty":"Noch keine \xDCberg\xE4nge \u2013 ohne \xDCbergang endet der Ablauf hier.","editor.transitions.on":"bei","editor.transitions.event":"Ereignis","editor.transitions.button":"Knopf","editor.transitions.skipRequired":"ohne Pflichtpr\xFCfung","editor.transitions.skipRequired.title":"Dieser Knopf geht auch mit leeren Pflichtfeldern weiter, etwa \xABAbbrechen\xBB.","editor.transitions.elseGoto":"Sonst \u2192 gehe zu","editor.transitions.goto":"\u2192 gehe zu","editor.transitions.target":"Ziel","editor.transitions.target.none":"\u2014 Ziel w\xE4hlen \u2014","editor.transitions.unconditional":"bedingungslos","editor.transitions.addCondition":"Bedingung\u2026","editor.transitions.remove":"\xDCbergang entfernen","editor.transitions.mode":"Eingabeart der Bedingung","editor.transitions.mode.assistant":"Assistent","editor.transitions.mode.raw":"Erweitert","editor.transitions.if":"Wenn","editor.transitions.field":"Feld","editor.transitions.op":"Vergleich","editor.transitions.value":"Wert","editor.transitions.expression":"Ausdruck","editor.transitions.valueHint":"Zahlen gelten als Zahl, \xABja\xBB, \xABwahr\xBB, \xABtrue\xBB als wahr, alles andere als Text.","editor.transitions.preview":"So sieht die Person den Schritt:","editor.transitions.op.==":"ist","editor.transitions.op.!=":"ist nicht","editor.transitions.op.>":"gr\xF6\xDFer als","editor.transitions.op.<":"kleiner als","editor.transitions.op.>=":"gr\xF6\xDFer/gleich","editor.transitions.op.<=":"kleiner/gleich","editor.add.title":"Schritt hinzuf\xFCgen","editor.add.otp":"Best\xE4tigungscode","editor.json.label":"Definition","editor.json.hint":"\xC4nderungen im JSON werden erst nach der \xDCbernahme in die visuelle Ansicht wirksam. \xABSpeichern\xBB speichert hier den Text.","editor.json.apply":"Zur visuellen Ansicht \xFCbernehmen","validation.id_missing":"Bitte eine ID f\xFCr den Workflow angeben.","validation.start_step_missing":"Der Start-Schritt fehlt.","validation.target_unknown":"Ein \xDCbergang zeigt auf einen Schritt, den es nicht gibt.","validation.interactive_without_event":"Ein interaktiver Schritt braucht mindestens einen \xDCbergang mit Knopf.","validation.action_missing":"Keine Aktion gew\xE4hlt.","validation.action_unknown":"Diese Aktion ist nicht verf\xFCgbar.","validation.choice_unknown":"Eine Einstellung hat einen Wert, den es nicht mehr gibt.","validation.role_unknown":"Diese Rolle kennt die Anwendung nicht (mehr).","validation.file_without_handler":"Ein Datei-Feld hat keine Pr\xFCfung.","validation.options_missing":"Eine Auswahl hat keine Optionen und bleibt ein Textfeld.","validation.option_empty":"Eine Auswahl hat eine Option ohne Wert.","validation.option_duplicate":"Eine Auswahl hat denselben Wert mehrmals.","validation.otp_table_missing":"Keine Tabelle gew\xE4hlt.","validation.otp_field_missing":"Suchfeld oder E-Mail-Feld fehlt.","validation.otp_request_missing":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","validation.api_endpoint_missing":"Kein oder ein unbekannter Endpunkt gew\xE4hlt.","validation.api_param_missing":"Ein Pfad-Parameter hat keinen Wert.","validation.api_required_unmapped":"Ein Pflichtfeld des Payloads ist nicht zugeordnet.","validation.api_unknown_field":"Zugeordnete Felder, die das Schema nicht kennt.","validation.workflow_input_missing":"Ein Pflichtfeld des Startkontexts ist weder zugeordnet noch als Variable vorhanden.","editor.newTitle":"Neuer Workflow","editor.message.idTaken":"Die ID \xAB{id}\xBB ist schon vergeben.","editor.message.stale":"Nicht gespeichert: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.stale.title":"Workflow inzwischen ge\xE4ndert","editor.stale.text":"Jemand hat diesen Workflow ge\xE4ndert, seit du ihn ge\xF6ffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.","editor.stale.overwrite":"Trotzdem speichern","editor.discard":"Entwurf verwerfen","editor.discard.title":"Entwurf v{version} verwerfen?","editor.discard.text.active":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Neue Durchl\xE4ufe starten weiterhin mit v{active}.","editor.discard.text.off":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Der Workflow bleibt ausgeschaltet.","editor.discard.done":"Entwurf v{version} verworfen. Offen ist jetzt v{current}.","editor.discard.gone":"Entwurf v{version} ist schon verworfen. Offen ist jetzt v{current}.","editor.discard.stale":"Nicht verworfen: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.catalogs.failed":"Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.","step.kind.approval":"Freigabe","step.kind.approval.description":"Wartet, bis eine Person mit der Rolle entscheidet.","editor.approval.role":"Rolle","editor.approval.role.hint":"Wer sie hat, entscheidet. Ein Formular muss vorangehen.","editor.role.none":"\u2014 Rolle w\xE4hlen \u2014","editor.role.empty":"Die Anwendung hat noch keine Rollen.","editor.approval.dueDays":"Frist in Tagen (optional)","editor.approval.dueDays.hint":"Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.","editor.approval.transitions":"\xDCberg\xE4nge \u2014 was passiert nach der Freigabe?","editor.rejection.title":"Nach einer Ablehnung","editor.rejection.goto":"Weiter mit","editor.rejection.end":"Der Ablauf endet","editor.rejection.hint":"Etwa f\xFCr eine Absage mit {token}. Am Ende steht \xABabgelehnt\xBB; eine weitere Freigabe darf nicht folgen.","editor.rejection.hintConditions":"Trifft keine Bedingung zu, endet der Ablauf.","editor.rejection.add":"+ Weg nach einer Ablehnung","step.kind.tasks":"Aufgaben","step.kind.tasks.description":"Mehrere Aufgaben zugleich; weiter geht es, wenn alle erledigt sind.","editor.tasks.heading":"Aufgaben","editor.tasks.hint":"Alle sind zugleich offen. Sind alle erledigt, geht der Ablauf weiter.","editor.tasks.empty":"Noch keine Aufgaben. Der Schritt braucht mindestens eine.","editor.tasks.add":"+ Aufgabe","editor.tasks.item":"Aufgabe {n}","editor.tasks.remove":"Aufgabe {name} entfernen","editor.tasks.title":"Titel","editor.tasks.role.hint":"Wer sie hat, erledigt die Aufgabe.","editor.tasks.dueDays.hint":"Ab dem Erreichen des Schritts, 0 bis 365. Sie sortiert die Liste.","editor.tasks.key":"Schl\xFCssel","editor.tasks.key.hint":"Steht im Verlauf. Er entsteht aus dem Titel und bleibt danach gleich.","editor.tasks.problem.empty":"Bitte ausf\xFCllen.","editor.tasks.problem.long":"Der Text ist zu lang.","editor.tasks.problem.duplicate":"Diesen Schl\xFCssel hat schon eine andere Aufgabe.","editor.tasks.problem.placeholder":"Platzhalter gehen hier nicht; der Titel ist fester Text.","editor.tasks.problem.range":"Bitte 0 bis 365 Tage angeben.","editor.order.up":"{name} nach oben","editor.order.down":"{name} nach unten","editor.order.field":"Feld {name}","editor.order.transition":"\xDCbergang {n}","editor.fields.sensitive":"Heikles Feld","editor.fields.sensitive.hint":"Die API gibt den Wert nicht aus.","editor.fields.options":"Beschriftungen: {list}","editor.fields.options.hint":"Sie benennen gespeicherte Werte. Eine Liste ergeben sie nur bei der Art \xABAuswahl\xBB. \xC4ndern in der JSON-Ansicht.","editor.fields.options.position":"Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. F\xFCr andere Werte braucht es \xABvalue\xBB und \xABlabel\xBB.","editor.fields.options.title":"Optionen","editor.fields.options.texts":"Diese Optionen sind einfache Texte: Der Text ist zugleich der gespeicherte Wert. Mit der ersten \xC4nderung bekommen sie Wert und Beschriftung.","editor.fields.options.none":"Ohne Optionen bleibt das Feld ein Textfeld.","editor.fields.option.name":"Option {n}","editor.fields.option.value":"Wert","editor.fields.option.value.hint":"Wird gespeichert.","editor.fields.option.label":"Beschriftung","editor.fields.option.label.hint":"Sieht die Person; leer erscheint der Wert.","editor.fields.option.add":"+ Option","editor.fields.option.remove":"Option {name} entfernen","editor.fields.option.empty":"Ohne Wert erscheint diese Option nicht.","editor.fields.option.duplicate":"Diesen Wert gibt es schon; nur die erste Option z\xE4hlt.","editor.timer.until":"Wartet bis \xAB{until}\xBB. Eine Wartezeit ersetzt diesen Ausdruck.","editor.html.failed":"Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext l\xE4sst sich trotzdem bearbeiten."};var En={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var xn={...En,"html.toolbar":"Formatierung","html.bold":"Fett","html.italic":"Kursiv","html.underline":"Unterstrichen","html.strike":"Durchgestrichen","html.bulletList":"\u2022 Liste","html.orderedList":"1. Liste","html.quote":"Zitat","html.alignLeft":"Linksb\xFCndig","html.alignCenter":"Zentriert","html.alignRight":"Rechtsb\xFCndig","html.link":"Link","html.undo":"R\xFCckg\xE4ngig","html.redo":"Wiederholen","html.clear":"Formatierung entfernen","html.placeholder":"Platzhalter","html.placeholder.choose":"Platzhalter\u2026","html.placeholder.custom":"eigener Platzhalter","html.placeholder.insert":"einf\xFCgen","html.image":"Bild","html.imageUrl":"Bild-URL","html.button":"Button","html.rule":"Trenner","html.columns":"2 Spalten","html.table":"Tabelle","html.rowAdd":"Zeile +","html.rowDelete":"Zeile \u2212","html.colAdd":"Spalte +","html.colDelete":"Spalte \u2212","html.headerRow":"Kopfzeile","html.tableDelete":"Tabelle entfernen","html.source":"HTML","html.preview":"Vorschau","html.previewTitle":"Vorschau mit Beispielwerten","html.sample":"[Beispielwert {name}]","html.unlink":"Link entfernen","html.url":"Adresse","html.urlInvalid":"Bitte eine Adresse mit https:// (bei Links auch mailto:) oder einen Platzhalter angeben.","html.text":"Text","html.apply":"\xDCbernehmen","templates.label":"Vorlagen","templates.type":"Art der Vorlage","templates.type.email":"E-Mail","templates.type.page":"Seite","templates.new":"+ Vorlage","templates.empty":"Noch keine Vorlagen.","templates.none":"W\xE4hle links eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an.","templates.newTitle":"Neue Vorlage","templates.formLabel":"Vorlage {id}","templates.id":"ID","templates.id.placeholder":"antrag-ok","templates.id.fixed":"Die ID bleibt nach dem ersten Speichern fest.","templates.name":"Name","templates.subject":"Betreff","templates.body":"Inhalt","templates.bodyPage":"Seiteninhalt","templates.hint":"Platzhalter-Vorschl\xE4ge kommen aus den Abl\xE4ufen, die diese Vorlage verwenden. Tabellen tragen Rahmen und Abst\xE4nde direkt im HTML und Spaltenbreiten in Prozent, damit sie auch in E-Mail-Programmen halten.","templates.previewSubject":"Betreff: {subject}","templates.usage":"Verwendet in {n} Schritt(en):","templates.usage.none":"Wird derzeit von keinem Workflow verwendet.","templates.usage.loading":"Verwendung wird geladen \u2026","templates.usage.failed":"Wo die Vorlage verwendet wird, liess sich nicht laden.","templates.saved":"Gespeichert: {id}.","templates.deleted":"Gel\xF6scht: {id}.","templates.idMissing":"Bitte eine ID angeben.","templates.idTaken":"Diese ID gibt es schon.","templates.idInvalid":"Die ID besteht aus Buchstaben, Ziffern, _, . und - (h\xF6chstens 64 Zeichen).","templates.delete.title":"Vorlage {id} l\xF6schen?","templates.delete.text":"Die Vorlage wird endg\xFCltig gel\xF6scht.","templates.delete.textUsed":"Die Vorlage wird noch von {n} Schritt(en) verwendet; das L\xF6schen wird deshalb abgelehnt.","templates.delete.textUnknown":"Wo die Vorlage verwendet wird, ist nicht bekannt. Verwendet sie noch ein Schritt, wird das L\xF6schen abgelehnt; sonst wird sie endg\xFCltig gel\xF6scht.","templates.stale.title":"Vorlage inzwischen ge\xE4ndert","templates.stale.text":"Jemand hat diese Vorlage ge\xE4ndert oder gel\xF6scht, seit du sie ge\xF6ffnet hast. Speicherst du trotzdem, ersetzt deine Fassung die andere. Um die andere zu sehen, brich ab und w\xE4hle die Vorlage in der Liste nochmals.","templates.stale.overwrite":"Trotzdem speichern","templates.switch.text":"Die \xC4nderungen an dieser Vorlage sind noch nicht gespeichert."};var An={...xn,"templates.none":"W\xE4hle eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an."};var oi={...An,...Sn,"nav.backToWorkflows":"\u2190 Alle Workflows"};var Tn=(t,e,i)=>{let n=new Map;for(let r=e;r<=i;r++)n.set(t[r],r);return n},_n=de(class extends K{constructor(t){if(super(t),t.type!==V.CHILD)throw Error("repeat() can only be used in text expressions")}dt(t,e,i){let n;i===void 0?i=e:e!==void 0&&(n=e);let r=[],o=[],s=0;for(let a of t)r[s]=n?n(a,s):s,o[s]=i(a,s),s++;return{values:o,keys:r}}render(t,e,i){return this.dt(t,e,i).values}update(t,[e,i,n]){let r=Ri(t),{values:o,keys:s}=this.dt(e,i,n);if(!Array.isArray(r))return this.ut=s,o;let a=this.ut??=[],d=[],u,c,l=0,f=r.length-1,p=0,g=o.length-1;for(;l<=f&&p<=g;)if(r[l]===null)l++;else if(r[f]===null)f--;else if(a[l]===s[p])d[p]=G(r[l],o[p]),l++,p++;else if(a[f]===s[g])d[g]=G(r[f],o[g]),f--,g--;else if(a[l]===s[g])d[g]=G(r[l],o[g]),ce(t,d[g+1],r[l]),l++,g--;else if(a[f]===s[p])d[p]=G(r[f],o[p]),ce(t,r[l],r[f]),f--,p++;else if(u===void 0&&(u=Tn(s,p,g),c=Tn(a,l,f)),u.has(a[l]))if(u.has(a[f])){let b=c.get(s[p]),k=b!==void 0?r[b]:null;if(k===null){let $=ce(t,r[l]);G($,o[p]),d[p]=$}else d[p]=G(k,o[p]),ce(t,r[l],k),r[b]=null;p++}else Qe(r[f]),f--;else Qe(r[l]),l++;for(;p<=g;){let b=ce(t,d[g+1]);G(b,o[p]),d[p++]=b}for(;l<=f;){let b=r[l++];b!==null&&Qe(b)}return this.ut=s,ue(t,d),M}});function Pn(t){let{store:e,t:i}=t,{model:n}=e,r=new Set(e.unreachable),o=a=>{let d=ke(n.steps.find(l=>l.name===a)),u=e.errors.filter(l=>l.step===a).map(l=>l.message),c=[i(`step.kind.${d}`)+(a===n.startStep?` \xB7 ${i("editor.steps.start")}`:""),...r.has(a)?[i("editor.steps.unreachable")]:[]];return h`<li part="item" data-step=${a}>
      <div class="step" data-kind=${d}>
        <button
          type="button"
          class="link open"
          part="link"
          aria-current=${e.selected===a?"true":m}
          @click=${()=>e.select(a)}
        >
          <span class="dot" aria-hidden="true"></span>${a}
        </button>
        ${t.remove(i("editor.steps.delete",{name:a}),()=>e.remove(a),"steps-title")}
      </div>
      <span class="hint" part="hint">${c.join(" \xB7 ")}</span>
      ${u.map(l=>h`<span class="error" part="error">${l}</span>`)}
    </li>`},s=(a,d)=>e.update(u=>({...u,inputs:u.inputs.map((c,l)=>l===a?{...c,...d}:c)}));return h`<section class="block" aria-labelledby="steps-title">
      <h3 id="steps-title" part="subtitle" tabindex="-1">${i("editor.steps.title")}</h3>
      ${n.steps.length===0?t.hint(i("editor.flow.empty")):h`<ul part="list">
                ${_n(e.order,a=>a,o)}
              </ul>
              ${t.select({id:"start-step",label:i("editor.startStep"),value:n.startStep,options:n.steps.map(a=>({value:a.name,label:a.name})),set:a=>e.update(d=>({...d,startStep:a}))})}`}
    </section>
    <section class="block" aria-labelledby="inputs-title">
      <h3 id="inputs-title" part="subtitle">${i("editor.inputs.title")}</h3>
      ${n.inputs.length===0?t.hint(i("editor.inputs.empty")):m}
      ${n.inputs.map((a,d)=>h`<div class="box" part="group" data-input=${d}>
            ${t.text({id:`input-${d}-name`,label:i("editor.inputs.name"),value:a.name,mono:!0,set:u=>s(d,{name:u})})}
            ${t.text({id:`input-${d}-label`,label:i("editor.inputs.label"),value:a.label,set:u=>s(d,{label:u})})}
            ${t.text({id:`input-${d}-example`,label:i("editor.inputs.example"),value:a.beispiel,set:u=>s(d,{beispiel:u})})}
            <div class="head">
              ${t.check({id:`input-${d}-required`,label:i("editor.inputs.required"),checked:a.required,set:u=>s(d,{required:u})})}
              ${t.remove(i("editor.inputs.remove",{name:a.name}),()=>e.update(u=>({...u,inputs:u.inputs.filter((c,l)=>l!==d)})),"input-add")}
            </div>
          </div>`)}
      ${t.add("input-add",i("editor.inputs.add"),()=>e.update(a=>({...a,inputs:[...a.inputs,{name:"",label:"",required:!0,beispiel:""}]})),`input-${n.inputs.length}-name`)}
    </section>
    <section class="block" aria-labelledby="vars-title">
      <h3 id="vars-title" part="subtitle">${i("editor.vars.title")}</h3>
      ${e.variables.length===0?t.hint(i("editor.vars.empty")):h`<ul class="vars" part="variables">
              ${e.variables.map(a=>h`<li>
                    <span class="mono">${j(a.name)}</span>
                    <span class="hint" part="hint"
                      >${i(`editor.vars.origin.${a.origin.kind}`,a.origin.kind==="input"?{}:{step:a.origin.step})}</span
                    >
                  </li>`)}
            </ul>`}
    </section>`}var Mr=t=>typeof t=="string"?t:"",Or=t=>typeof t=="string"||typeof t=="number"||typeof t=="boolean";function Rn(t){return Array.isArray(t)?t.flatMap((e,i)=>{if(typeof e=="string")return[{value:String(i),label:e}];let{value:n,label:r}=e??{};return Or(n)?[{value:String(n),label:Mr(r)||String(n)}]:[]}):t&&typeof t=="object"?Object.entries(t).flatMap(([e,i])=>typeof i=="string"?[{value:e,label:i}]:[]):[]}function ai(t,e,i,n,r){return t.select({id:"entity",label:t.t("editor.data.table"),hint:i.length===0?t.t("editor.data.table.empty"):r,value:_(e.config.entity),none:t.t("editor.data.table.none"),options:Fe(i),set:o=>t.store.updateStep(e.name,s=>{let a=Object.fromEntries(Object.entries(s.config).filter(([d])=>d!=="entity"&&!n.includes(d)));return{...s,config:o===""?a:{...a,entity:o}}})})}function Ve(t,e,i,n,r={}){return t.text({id:i,label:t.t(n),value:_(e.config[i]),mono:!0,...r,set:o=>t.store.setConfig(e,i,o)})}function si(t,e,i,n,r,o){return t.select({id:n,label:t.t(r),hint:o,value:_(e.config[n]),none:t.t("editor.data.field.none"),options:Fe(i?.fields??[]),disabled:i===void 0,set:s=>t.store.setConfig(e,n,s)})}function Dn(t,e,i){let n=ri(e.config.fields),r=i?.fields.map(s=>s.name)??[],o=[...r,...n.filter(s=>!r.includes(s))];return h`<fieldset class="wide" part="group">
    <legend class="field-label" part="field-label">${t.t("editor.data.fields")}</legend>
    ${o.length===0?t.hint(t.t("editor.data.fields.first")):h`<div class="checks">
            ${o.map(s=>t.check({id:`fields-${s}`,label:i?.fields.find(a=>a.name===s)?.label??s,checked:n.includes(s),set:a=>t.store.setConfig(e,"fields",o.filter(d=>d===s?a:n.includes(d)))}))}
          </div>`}
  </fieldset>`}var Cn=(t,e)=>ri(t.config.fields).map(i=>j(`${e}_${i}`)).join(", ");function Mn(t,e){let{models:i}=t.store.catalogs,n=i.find(s=>s.name===e.config.entity),r=_(e.config.as)||"checkedValue",o=Cn(e,r);return h`${ai(t,e,i,["field","fields"])}
  ${Ve(t,e,"id","editor.data.id")}
  ${si(t,e,n,"field","editor.data.field")}
  ${Ve(t,e,"as","editor.data.as",{placeholder:"checkedValue",hint:t.t("editor.data.check.asHint",{as:r})})}
  ${Dn(t,e,n)}
  ${o===""?m:t.hint(t.t("editor.data.fields.hint",{vars:o}))}`}function On(t,e){let{store:i,t:n}=t,{writableModels:r}=i.catalogs,o=r.find(c=>c.name===e.config.entity)?.fields.filter(c=>c.writable)??[],s=se(e.config.values),a=[...o.map(c=>c.name),...Object.keys(s).filter(c=>!o.some(l=>l.name===c))],d=(c,l)=>{let{[c]:f,...p}=s,g=l===void 0?p:{...s,[c]:l};i.setConfig(e,"values",Object.keys(g).length>0?g:void 0)},u=c=>{let l=o.find(E=>E.name===c)?.label??c,f=c in s,p=s[c],g=p!==null&&typeof p=="object"?se(p):null,b=E=>d(c,{...g,...E}),k=g!==null&&"wenn"in g,$=_(g===null?p:g.wert);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${l}
      data-column=${c}
    >
      ${t.check({id:`write-${c}`,label:l===c?c:`${l} (${c})`,checked:f,wide:!0,set:E=>d(c,E?"":void 0)})}
      ${f?h`${t.text({id:`write-${c}-value`,label:n("editor.data.write.value"),placeholder:n("editor.data.write.valuePlaceholder"),value:$,set:E=>g===null?d(c,E):b({wert:E})})}
            ${t.check({id:`write-${c}-conditional`,label:n("editor.data.write.conditional"),checked:k,set:E=>d(c,E?{wert:$,wenn:""}:$)})}
            ${k?h`${t.text({id:`write-${c}-when`,label:n("editor.data.write.when"),mono:!0,placeholder:"context['x'] == 'y'",value:_(g.wenn),set:E=>b({wenn:E})})}
                  ${t.text({id:`write-${c}-else`,label:n("editor.data.write.else"),hint:n("editor.data.write.elseHint"),placeholder:n("editor.data.write.elsePlaceholder"),value:_(g.sonst),set:E=>{let{sonst:v,...y}=g;d(c,E===""?y:{...y,sonst:E})}})}`:m}`:m}
    </div>`};return h`${ai(t,e,r,["values"],n("editor.data.table.writeHint"))}
    ${Ve(t,e,"id","editor.data.id")}
    <fieldset class="wide" part="group">
      <legend class="field-label" part="field-label">${n("editor.data.write.values")}</legend>
      ${a.length===0?t.hint(n("editor.data.fields.first")):h`${a.map(u)} ${t.hint(n("editor.data.write.timeHint"))}`}
    </fieldset>
    ${t.check({id:"anlegen",label:n("editor.data.write.create"),hint:n("editor.data.write.createHint"),checked:e.config.anlegen===!0,set:c=>i.setConfig(e,"anlegen",c)})}
    ${Ve(t,e,"as","editor.data.as",{placeholder:"written",hint:n("editor.data.write.asHint",{as:_(e.config.as)||"written"})})}`}function In(t,e,i,n,r,o){return t.text({id:i,label:t.t(n),type:"number",min:1,...o===void 0?{}:{max:o},value:_(e.config[i]),placeholder:String(r),set:s=>{let a=Math.min(Math.round(Number(s)),o??1/0);t.store.setConfig(e,i,a>0?a:void 0)}})}function Wn(t,e){let{store:i,t:n}=t,{models:r,templates:o}=i.catalogs,s=r.find(d=>d.name===e.config.entity),a=e.fields.find(d=>d.name===W.identifierField);return h`${ai(t,e,r,["field","emailField"],n("editor.otp.table.hint"))}
  ${t.text({id:"otp-label",label:n("editor.otp.inputLabel"),value:a?.label??"",set:d=>i.updateStep(e.name,u=>({...u,fields:[{type:"text",...a,name:W.identifierField,label:d},...u.fields.filter(c=>c.name!==W.identifierField)]}))})}
  ${si(t,e,s,"field","editor.otp.field",n("editor.otp.field.hint"))}
  ${si(t,e,s,"emailField","editor.otp.emailField",n("editor.otp.emailField.hint"))}
  ${t.select({id:"templateId",label:n("editor.otp.template"),hint:n("editor.otp.template.hint"),value:_(e.config.templateId),none:n("editor.otp.template.none"),options:Q(o.filter(d=>d.type==="email")),set:d=>i.setConfig(e,"templateId",d)})}
  ${In(t,e,"validMinutes","editor.otp.minutes",10,1440)}
  ${t.hint(n("editor.otp.neutral"))}`}function jn(t,e){let{store:i,t:n}=t,r=i.model.steps.find(a=>a.action==="otp_request"),o=i.catalogs.models.find(a=>a.name===r?.config.entity),s=_(e.config.as)||"bestaetigt";return h`${t.hint(r===void 0?n("editor.otp.verify.noRequest"):n("editor.otp.verify.request",{name:r.name}))}
  ${Ve(t,e,"as","editor.data.as",{placeholder:"bestaetigt",hint:n("editor.otp.verify.asHint",{as:s,vars:Cn(e,s)||"\u2013"})})}
  ${In(t,e,"maxAttempts","editor.otp.attempts",5)} ${Dn(t,e,o)}`}var q="__custom__";function X(t,e,i){let{store:n,t:r}=t,o=`${e.name}|${i.id}`,s=_(ve(i.value)?i.value.value:i.value),a=hn(s),d=n.choice(o)===q?q:s.trim()===""?"":a!==null&&i.variables.includes(a)?a:q,u=i.custom!==!1;return t.select({id:i.id,label:i.label,hint:i.hint,error:i.error,wide:i.wide??!1,value:d,none:r("editor.api.unset"),options:[...i.variables.map(c=>({value:c,label:j(c)})),...u||d===q?[{value:q,label:u?r("editor.api.custom"):s}]:[]],set:c=>{n.setChoice(o,c===q?q:void 0),c!==q&&i.set(c===""?"":j(c))},after:d===q&&u?h`<input
            id="${i.id}-custom"
            part="input"
            class="mono"
            autocomplete="off"
            aria-label="${i.label}: ${r("editor.api.custom")}"
            placeholder=${r("editor.api.customPlaceholder")}
            ?readonly=${t.readOnly}
            .value=${s}
            @input=${c=>i.set(c.target.value)}
          />`:m})}function Nn(t,e){let{store:i,t:n}=t,{definitions:r}=i.catalogs,o=_(e.config.workflowId),s=_e(r.find(l=>l.id===o))??[],a=ei(e.config),d=i.variablesBefore(e),u=l=>{let f=_e(r.find(g=>g.id===l)),p=Object.entries(a).filter(([g])=>l!==""&&(f===void 0||f.some(b=>b.name===g)));i.updateStep(e.name,g=>{let{workflowId:b,inputs:k,...$}=g.config;return{...g,config:{...$,...l===""?{}:{workflowId:l},...p.length>0?{inputs:Object.fromEntries(p)}:{}}}})},c=(l,f)=>{let{[l]:p,...g}=a,b=f.trim()===""?g:{...a,[l]:f};i.setConfig(e,"inputs",Object.keys(b).length>0?b:void 0)};return h`${t.select({id:"workflowId",label:n("editor.workflow.target"),value:o,none:n("editor.workflow.none"),options:Q(r.filter(l=>l.id!==i.model.id)),set:u})}
  ${t.check({id:"waitForCompletion",label:n("editor.workflow.wait"),hint:n("editor.workflow.wait.hint"),checked:e.config.waitForCompletion===!0,set:l=>i.setConfig(e,"waitForCompletion",l)})}
  ${o===""?m:h`<fieldset class="wide columns" part="group">
          <legend class="field-label" part="field-label">${n("editor.workflow.inputs")}</legend>
          ${t.hint(n(s.length===0?"editor.workflow.inputs.none":"editor.workflow.inputs.hint"))}
          ${s.map(({name:l,label:f,required:p})=>{let g=a[l]===void 0&&d.includes(l);return X(t,e,{id:`inputs-${l}`,label:p?`${f} \xB7 ${n("editor.workflow.inputs.required")}`:f,hint:g?n("editor.workflow.inputs.inherited",{name:l}):null,error:p&&a[l]===void 0&&!g?n("editor.workflow.inputs.missing"):null,value:a[l],variables:d,set:b=>c(l,b)})})}
        </fieldset>`}`}function Ln(t,e){let{store:i,t:n}=t,{endpoints:r,complete:o}=i.catalogs,s=_(e.config.endpoint),a=i.endpoint(s),d=i.variablesBefore(e),u=se(e.config.params),c=Object.entries(se(e.config.query)),l=se(e.config.payload),f=ft(a?.requestSchema),p=f===null?null:ht(f),g=new Set(p===null?[]:Oe(p,l)),b=p===null?[]:Ie(p,l),k=_(e.config.as).trim()||"api",$=(w,A)=>i.setConfig(e,w,Object.keys(A).length>0?A:void 0),E=(w,A)=>$("payload",gn(l,w,A)),v=w=>$("query",Object.fromEntries(w)),y=(w,A,C)=>v(c.map((O,ae)=>ae===w?[A,C]:O)),S=()=>{let w=c.length+1;for(;c.some(([A])=>A===`param${w}`);)w++;return`param${w}`},T=w=>i.updateStep(e.name,A=>{let{params:C,payload:O,endpoint:ae,...Be}=A.config;return{...A,config:w===""?Be:{...Be,endpoint:w}}});return h`${t.select({id:"endpoint",label:n("editor.api.endpoint"),hint:a===void 0?r.length===0&&o?n("editor.api.endpoint.empty"):null:n("editor.api.endpoint.info",{method:a.method,path:a.path,connection:a.connectionName}),error:s!==""&&a===void 0&&o?n("editor.api.endpoint.unknown",{name:s}):null,value:s,none:n("editor.api.endpoint.none"),options:r.map(w=>({value:w.name,label:`${w.label} (${w.name})`})),set:T})}
  ${t.text({id:"as",label:n("editor.api.as"),hint:n("editor.api.asHint",{vars:[`${k}Status`,`${k}Ok`,...(a?.responseFields??[]).map(w=>`${k}_${w.name}`)].map(j).join(", ")}),placeholder:"api",mono:!0,value:_(e.config.as),set:w=>i.setConfig(e,"as",w)})}
  ${a===void 0?m:h`${(a.pathParams??[]).length===0?m:h`<fieldset class="wide columns" part="group">
                  <legend class="field-label" part="field-label">${n("editor.api.params")}</legend>
                  ${a.pathParams.map(w=>X(t,e,{id:`params-${w}`,label:`${w} \xB7 ${n("editor.api.required")}`,error:_(u[w]).trim()===""?n("editor.api.missing"):null,value:u[w],variables:d,set:A=>{let{[w]:C,...O}=u;$("params",A.trim()===""?O:{...u,[w]:A})}}))}
                </fieldset>`}
          <fieldset class="wide" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.query")}</legend>
            ${t.hint(n("editor.api.query.hint"))}
            ${c.map(([w,A],C)=>h`<div class="box columns" part="group">
                  ${t.text({id:`query-${C}-name`,label:n("editor.api.query.key"),mono:!0,value:w,set:O=>c.some(([ae],Be)=>Be!==C&&ae===O)?void 0:y(C,O,A)})}
                  ${X(t,e,{id:`query-${C}`,label:n("editor.transitions.value"),value:A,variables:d,set:O=>y(C,w,O)})}
                  ${t.remove(n("editor.api.query.remove"),()=>v(c.filter((O,ae)=>ae!==C)),"query-add")}
                </div>`)}
            ${t.add("query-add",n("editor.api.query.add"),()=>v([...c,[S(),""]]),`query-${c.length}-name`)}
          </fieldset>
          <fieldset class="wide columns" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.payload")}</legend>
            ${p===null?t.hint(n("editor.api.payload.none")):h`${t.hint(n("editor.api.payload.hint"))}
                    ${kt(t,e,{node:p,path:[],prefix:"",mapping:l,variables:d,missing:g,set:E})}
                    ${b.length===0?m:t.hint(n("editor.api.unknownFields",{paths:b.join(", ")}))}
                    <details class="wide">
                      <summary>${n("editor.api.preview")}</summary>
                      ${t.hint(n("editor.api.preview.hint"))}
                      <pre class="mono" tabindex="0">
${JSON.stringify(mn(p,l),null,2)}</pre>
                    </details>`}
          </fieldset>`}`}function kt(t,e,i){let{t:n}=t;return h`${i.node.properties.map(r=>{let o=[...i.path,r.name],s=`payload-${o.join(".")}`,{node:a}=r,d=a.title?`${a.title} (${r.name})`:r.name,u=r.required?`${d} \xB7 ${n("editor.api.required")}`:d,c=i.prefix!==null&&i.missing.has(i.prefix+r.name)?n("editor.api.missing"):null;if(a.type==="object")return h`<fieldset class="wide columns" part="group" data-payload=${o.join(".")}>
        <legend class="field-label" part="field-label">${u}</legend>
        ${a.description?t.hint(a.description):m}
        ${kt(t,e,{...i,node:a,path:o,prefix:i.prefix===null?null:`${i.prefix}${r.name}.`})}
      </fieldset>`;if(a.type==="array")return Ir(t,e,i,{field:r,path:o,id:s,label:u,error:c});let l=[a.type==="any"?null:a.type,a.format,a.enumValues?.map(f=>JSON.stringify(f)).join(" | ")].filter(f=>f);return X(t,e,{id:s,label:u,error:c,hint:[l.join(" \xB7 "),a.description].filter(f=>f).join(" \u2014 ")||null,value:We(i.mapping,o),variables:i.variables,set:f=>i.set(o,f)})})}`}function Ir(t,e,i,{field:n,path:r,id:o,label:s,error:a}){let{store:d,t:u}=t,c=We(i.mapping,r),l=n.node.items,f=`${e.name}|${o}-mode`,p=Ce(c)?"each":Me(c)?"fixed":typeof c=="string"&&c!==""?"whole":d.choice(f)??"fixed",g=Me(c)?c.items:[],b=$=>{d.setChoice(f,$),i.set(r,$==="each"?{each:""}:$==="fixed"?{items:[{}]}:void 0)},k=[...l?.type==="object"?l.properties.map($=>`item.${$.name}`):["item"],...i.variables];return h`<fieldset class="wide columns" part="group" data-payload=${r.join(".")}>
    <legend class="field-label" part="field-label">${s}</legend>
    ${t.select({id:`${o}-mode`,label:u("editor.api.array.mode",{name:n.name}),error:a,value:p,options:[{value:"fixed",label:u("editor.api.array.fixed")},{value:"each",label:u("editor.api.array.each")},{value:"whole",label:u("editor.api.array.whole")}],set:b})}
    ${p==="each"?h`${X(t,e,{id:`${o}-each`,label:u("editor.api.array.source"),hint:u("editor.api.array.itemHint"),value:Ce(c)?c.each:void 0,variables:i.variables,custom:!1,set:$=>i.set([...r,"each"],$)})}
          ${l===null?m:l.type==="object"?kt(t,e,{...i,node:l,path:[...r,"item"],prefix:null,variables:k}):X(t,e,{id:`${o}-item`,label:u("editor.api.array.element"),value:We(i.mapping,[...r,"item"]),variables:k,set:$=>i.set([...r,"item"],$)})}`:p==="whole"?X(t,e,{id:o,label:u("editor.api.array.source"),value:c,variables:i.variables,custom:!1,set:$=>i.set(r,$)}):h`${g.map(($,E)=>{let v=[...r,"items",E],y=u("editor.api.array.entry",{n:E+1});return h`<fieldset class="wide columns" part="group">
                <legend class="field-label" part="field-label">${y}</legend>
                ${l?.type==="object"?kt(t,e,{...i,node:l,path:v,prefix:null}):X(t,e,{id:`${o}-${E}`,label:y,value:We(i.mapping,v),variables:i.variables,set:S=>i.set(v,S)})}
                ${t.remove(`${u("editor.api.array.remove")}: ${y}`,()=>{let S=g.filter((T,w)=>w!==E);i.set(r,S.length===0?void 0:{items:S})},`${o}-add`)}
              </fieldset>`})}
            ${t.add(`${o}-add`,u("editor.api.array.add"),()=>i.set([...r,"items"],[...g,l?.type==="object"?{}:""]),`${o}-${g.length}`)}`}
  </fieldset>`}function $t(t,e){let{t:i}=t,{roles:n}=t.store.catalogs,r={...e,label:i("editor.approval.role")};return n===null?t.text({...r,maxLength:64}):t.select({...r,hint:n.length===0?i("editor.role.empty"):e.hint,error:e.value!==""&&!n.some(o=>o.key===e.value)?i("validation.role_unknown"):e.error,none:i("editor.role.none"),options:n.map(o=>({value:o.key,label:o.label}))})}function St(t,{set:e,value:i,...n}){return t.text({...n,label:t.t("editor.approval.dueDays"),type:"number",min:0,max:365,value:_(i),set:r=>{let o=Math.round(Number(r));e(r.trim()===""||!Number.isFinite(o)?null:o)}})}function Fn(t,e){let{store:i,t:n}=t,r=je(e),o=c=>i.updateStep(e.name,l=>mt(l,c(je(l)))),s=c=>`task-${c}`,a=c=>`${e.name}|task|${c}`,d=()=>{let c=Qt("",r.map(l=>N(l.key)));i.setChoice(a(c),"new"),o(l=>[...l,{key:c,title:"",role:""}])},u=(c,l)=>{let f=N(c.key),p=N(c.title),g=p.trim()||n("editor.tasks.item",{n:l+1}),b=i.choice(a(f))!==void 0,k=bn(r,l),$=y=>{let S=k[y];return S===void 0||b&&S==="empty"?null:n(`editor.tasks.problem.${S}`)},E=y=>o(S=>S.map((T,w)=>w===l?{...T,...y}:T)),v=()=>{b&&p.trim()!==""&&(i.setChoice(a(f),void 0),E({key:Qt(p,r.filter((y,S)=>S!==l).map(y=>N(y.key)))}))};return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${n("editor.tasks.item",{n:l+1})}
      data-task=${l}
      @focusout=${y=>y.target.id===`${s(l)}-title`?v():void 0}
    >
      ${t.text({id:`${s(l)}-title`,label:n("editor.tasks.title"),error:$("title"),value:p,set:y=>E({title:y})})}
      ${$t(t,{id:`${s(l)}-role`,value:N(c.role),hint:l===0?n("editor.tasks.role.hint"):null,error:$("role"),set:y=>E({role:y})})}
      ${St(t,{id:`${s(l)}-due`,value:c.dueDays,hint:l===0?n("editor.tasks.dueDays.hint"):null,error:$("dueDays"),set:y=>o(S=>S.map((T,w)=>{let{dueDays:A,...C}=T;return w!==l?T:y===null?C:{...C,dueDays:y}}))})}
      ${t.text({id:`${s(l)}-key`,label:n("editor.tasks.key"),hint:l===0?n("editor.tasks.key.hint"):null,error:$("key"),mono:!0,value:f,set:y=>E({key:y})})}
      <div class="tools wide">
        ${t.order(s,l,r.length,g,y=>o(S=>Y(S,l,y)))}
        ${t.remove(n("editor.tasks.remove",{name:g}),()=>o(y=>y.filter((S,T)=>T!==l)),"task-add")}
      </div>
    </div>`};return h`<section class="block" aria-labelledby="tasks-title">
    <h4 id="tasks-title" part="subtitle">${n("editor.tasks.heading")}</h4>
    ${t.hint(n(r.length===0?"editor.tasks.empty":"editor.tasks.hint"))} ${r.map(u)}
    ${r.length<50?t.add("task-add",n("editor.tasks.add"),d,`${s(r.length)}-title`):m}
  </section>`}var jr=["==","!=",">","<",">=","<="];function Vn(t,e){let{store:i,t:n}=t,r=e.type==="interactive",o=e.type==="approval",s=e.fields.some(v=>v.required===!0&&v.type!=="display"),a=i.model.steps.map(v=>v.name),d=v=>i.updateStep(e.name,y=>({...y,transitions:v(y.transitions)})),u=(v,y)=>d(S=>S.map((T,w)=>w===v?{...T,...y}:T)),c=(v,y=a.find(S=>S!==e.name)??"")=>d(S=>[...S,{to:y,event:v,mode:"else",condition:{field:"",op:"==",value:""},raw:"true",label:""}]),l=(v,y,S)=>{if(S==="raw"){let T=y.condition.field.trim()!=="";u(v,{mode:S,raw:T?ye(y.condition):y.raw})}else u(v,{mode:"assistant",condition:Vt(y.raw)})},f=(v,y)=>{if(v.mode==="else")return t.readOnly?t.hint(n("editor.transitions.unconditional")):h`<div class="actions wide" part="actions">
            <button
              type="button"
              part="button"
              data-condition
              @click=${()=>{u(y,{mode:"assistant"}),t.focus(`#t${y}-field`)}}
            >
              ${n("editor.transitions.addCondition")}
            </button>
          </div>`;let S=t.select({id:`t${y}-mode`,label:n("editor.transitions.mode"),value:v.mode,options:[{value:"assistant",label:n("editor.transitions.mode.assistant")},{value:"raw",label:n("editor.transitions.mode.raw")}],set:w=>l(y,v,w)});if(v.mode==="raw")return h`${S}
      ${t.text({id:`t${y}-raw`,label:n("editor.transitions.expression"),value:v.raw,mono:!0,placeholder:"context['x'] == 'y'",set:w=>u(y,{raw:w})})}`;let T=w=>u(y,{condition:{...v.condition,...w}});return h`${S}
      ${t.text({id:`t${y}-field`,label:n("editor.transitions.field"),value:v.condition.field,mono:!0,list:"variables",set:w=>T({field:w})})}
      ${t.select({id:`t${y}-op`,label:n("editor.transitions.op"),value:v.condition.op,options:jr.map(w=>({value:w,label:n(`editor.transitions.op.${w}`)})),set:w=>T({op:w})})}
      ${t.text({id:`t${y}-value`,label:n("editor.transitions.value"),hint:n("editor.transitions.valueHint"),value:v.condition.value,set:w=>T({value:w})})}
      <p class="hint wide" part="hint">
        ${n("editor.transitions.expression")}:
        <output class="mono" data-expression>${ye(v.condition)}</output>
      </p>`},p=new Map;for(let v of r?e.transitions:[]){let y=(v.event??"").trim();y!==""&&!p.has(y)&&p.set(y,v.label.trim()||y)}let g=(v,y)=>{let S=v[y],T=e.transitions[S],w=o&&B(T);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${n("editor.transitions.id",{n:S+1})}
      data-transition=${T.mode}
    >
      ${r?h`${t.text({id:`t${S}-event`,label:n("editor.transitions.event"),value:T.event??"",mono:!0,placeholder:"submit",set:A=>u(S,{event:A===""?null:A})})}
            ${t.text({id:`t${S}-label`,label:n("editor.transitions.button"),value:T.label,set:A=>u(S,{label:A})})}
            ${s?t.check({id:`t${S}-skip`,label:n("editor.transitions.skipRequired"),hint:n("editor.transitions.skipRequired.title"),checked:T.skipRequired===!0,wide:!0,set:A=>u(S,{skipRequired:A||void 0})}):m}`:m}
      ${f(T,S)}
      <div class="head wide">
        ${t.select({id:`t${S}-to`,label:n(T.mode==="else"?"editor.transitions.elseGoto":"editor.transitions.goto"),error:a.includes(T.to)?null:n("validation.target_unknown"),value:T.to,options:a.map(A=>({value:A,label:A})),...T.to===""?{none:n("editor.transitions.target.none")}:{},set:A=>u(S,{to:A})})}
        <div class="tools">
          ${t.order(A=>`t${v[A]}`,y,v.length,n("editor.order.transition",{n:S+1}),A=>d(C=>Y(C,S,v[A])))}
          ${t.remove(n("editor.transitions.remove"),()=>d(A=>A.filter((C,O)=>O!==S)),w?v.length>1?"rejection-add":"rejection-to":"transition-add")}
        </div>
      </div>
    </div>`},b=e.transitions.map((v,y)=>y),k=b.filter(v=>o&&B(e.transitions[v])),$=b.filter(v=>!k.includes(v)),E=v=>h`<section class="block" aria-labelledby="rejection-title" data-rejection>
      <h4 id="rejection-title" part="subtitle">${n("editor.rejection.title")}</h4>
      ${v.length===0?h`<div class="columns">
              ${t.select({id:"rejection-to",label:n("editor.rejection.goto"),hint:n("editor.rejection.hint",{token:j("rejection.comment")}),value:"",none:n("editor.rejection.end"),options:a.filter(y=>y!==e.name).map(y=>({value:y,label:y})),set:y=>{c(at,y),t.focus(`#t${e.transitions.length}-to`)}})}
            </div>`:h`${t.hint(n("editor.rejection.hint",{token:j("rejection.comment")}))}
            ${v.some(y=>e.transitions[y].mode!=="else")?t.hint(n("editor.rejection.hintConditions")):m}
            ${v.map((y,S)=>g(v,S))}
            ${t.add("rejection-add",n("editor.rejection.add"),()=>c(at),`t${e.transitions.length}-to`)}`}
    </section>`;return h`<section class="block" aria-labelledby="transitions-title">
      <h4 id="transitions-title" part="subtitle">
        ${n(r?"editor.transitions.titleInteractive":o?"editor.approval.transitions":"editor.transitions.title")}
      </h4>
      ${t.hint(n($.length===0?"editor.transitions.empty":r?"editor.transitions.hintInteractive":"editor.transitions.hint"))}
      <datalist id="variables">
        ${i.variables.filter(v=>!v.name.includes(".")).map(v=>h`<option value=${v.name}></option>`)}
      </datalist>
      ${$.map((v,y)=>g($,y))}
      ${t.add("transition-add",n("editor.transitions.add"),()=>c(r?"submit":null),`t${e.transitions.length}-${r?"event":"to"}`)}
      ${p.size===0?m:h`<p class="hint" part="hint" data-buttons>
              ${n("editor.transitions.preview")}
              ${[...p.values()].map(v=>h` <span class="pill">${v}</span>`)}
            </p>`}
    </section>
    ${o?E(k):m}`}var Nr=["text","number","date","select","boolean","file","display"],Lr={60:"minutes",3600:"hours",86400:"days"};function Hn(t,e,i){let{store:n,t:r}=t,o=ke(e),s=l=>n.updateStep(e.name,f=>({...f,...l})),a=n.issues.filter(l=>l.step===e.name),d=o==="approval"||o==="tasks"||It.includes(o),u=d?[o]:Mi.filter(l=>l===o||n.offers(l)),c=()=>{let l=i.draft.name??e.name;if(l!==e.name){let f=n.rename(e.name,l);i.setDraft(f===null?{}:{name:l,nameError:f})}};return h`<h3 id="step-title" part="subtitle" class="kind" data-kind=${o}>
      ${he(o)} ${e.name}
      <span class="pill" part="pill">${r(`step.kind.${o}`)}</span>
    </h3>
    ${a.length===0?m:h`<ul class="issues" part="issues" aria-label=${r("editor.step.issues")}>
            ${a.map(l=>h`<li class=${l.severity==="error"?"error":"hint"}>${l.message}</li>`)}
          </ul>`}
    <div
      class="columns"
      @focusout=${l=>Bn(l)?c():void 0}
      @keydown=${l=>Bn(l)&&l.key==="Enter"?c():void 0}
    >
      ${t.text({id:"step-name",label:r("editor.step.name"),hint:r(e.name===n.model.startStep?"editor.step.nameHintStart":"editor.step.nameHint",{name:e.name}),error:i.draft.nameError??null,mono:!0,value:i.draft.name??e.name,set:l=>i.setDraft({name:l})})}
      ${t.select({id:"step-kind",label:r("editor.step.kind"),value:o,disabled:d,options:u.map(l=>({value:l,label:r(`step.kind.${l}`)})),set:l=>n.setKind(e.name,l)})}
      ${o==="approval"?Fr(t,e,s):m} ${Vr(t,e,s,i)}
      ${Br(t,e,o,s,i)}
    </div>
    ${e.type==="interactive"&&o==="interactive"?Ur(t,e,s):m}
    ${o==="tasks"?Fn(t,e):m} ${Vn(t,e)}`}var Bn=t=>t.target.id==="step-name";function Fr(t,e,i){let{t:n}=t;return h`${$t(t,{id:"role",hint:n("editor.approval.role.hint"),value:e.role??"",set:r=>i({role:r})})}
  ${St(t,{id:"due-days",hint:n("editor.approval.dueDays.hint"),value:e.dueDays,set:r=>t.store.updateStep(e.name,({dueDays:o,...s})=>r===null?s:{...s,dueDays:r})})}`}function Vr(t,e,i,n){let{store:r,t:o}=t,s=["interactive","approval","tasks"].includes(e.type),a=e.publicVisible===null?"default":e.publicVisible?"show":"hide";return h`${t.select({id:"step-public",label:o("editor.step.public"),value:a,options:["default","show","hide"].map(d=>({value:d,label:o(`editor.step.public.${d}`)})),set:d=>i({publicVisible:d==="default"?null:d==="show"})})}
  ${!s&&a!=="show"?m:h`${t.select({id:"step-template",label:o("editor.step.template"),hint:o("editor.step.template.hint"),value:e.pageTemplateId,none:o("editor.step.template.none"),options:Q(r.catalogs.templates.filter(d=>d.type==="page")),set:d=>i({pageTemplateId:d})})}
        ${t.text({id:"step-heading",label:o(s?"editor.step.title":"editor.step.titlePublic"),value:e.title,set:d=>i({title:d})})}
        ${t.text({id:"step-sensitive",label:o("editor.step.sensitive"),hint:o("editor.step.sensitive.hint"),mono:!0,value:n.draft.sensitive??e.sensitiveKeys.join(", "),set:d=>{n.setDraft({sensitive:d}),i({sensitiveKeys:d.split(",").map(u=>u.trim()).filter(u=>u!=="")})}})}
        ${t.area({id:"step-description",label:o("editor.step.description"),wide:!0,value:e.description,set:d=>i({description:d})})}`}
  ${e.type==="interactive"?t.check({id:"step-back",label:o("editor.step.back"),hint:o("editor.step.back.hint"),wide:!0,checked:e.backAllowed,set:d=>i({backAllowed:d})}):m}`}function Br(t,e,i,n,r){switch(i){case"timer":return Hr(t,e);case"workflow":return Nn(t,e);case"data-check":return Mn(t,e);case"data-write":return On(t,e);case"api-call":return Ln(t,e);case"otp-request":return Wn(t,e);case"otp-verify":return jn(t,e);case"automatic":return qr(t,e,n,r);default:return m}}function Hr(t,e){let{store:i,t:n}=t,r=e.delaySeconds,o=Number(i.choice(`${e.name}|unit`)),s=c=>r!==null&&r>0&&r%c===0,a=o&&(r??0)%o===0?o:s(86400)?86400:s(3600)||!r?3600:60,d=(c,l)=>{i.setChoice(`${e.name}|unit`,String(l)),i.updateStep(e.name,f=>cn(f,Math.max(0,Math.round(Number.isFinite(c)?c:0))*l))},u=r===null?"":String(Math.round(r/a));return h`${e.until!==void 0&&r===null?t.hint(n("editor.timer.until",{until:e.until})):m}
  ${t.text({id:"timer-amount",label:n("editor.timer.wait"),type:"number",min:0,value:u,set:c=>d(Number(c),a)})}
  ${t.select({id:"timer-unit",label:n("editor.timer.unit"),value:String(a),options:Object.entries(Lr).map(([c,l])=>({value:c,label:n(`editor.timer.${l}`)})),disabled:r===null,set:c=>d(Number(u),Number(c))})}`}function qr(t,e,i,n){let{store:r,t:o}=t,{templates:s,definitions:a,actions:d,complete:u}=r.catalogs,c=d.filter(p=>!on.includes(p.key)),l=c.find(p=>p.key===e.action),f=_(e.config.templateId)!=="";return h`${t.select({id:"step-action",label:o("editor.action"),hint:c.length===0&&u?o("editor.action.empty"):null,value:e.action??"",none:o("editor.action.none"),options:c.map(p=>({value:p.key,label:p.label})),set:p=>i({action:p===""?null:p,config:{}})})}
  ${(l?.fields??[]).map(({name:p,label:g,type:b,options:k})=>{let $=`config-${p}`,E=_(e.config[p]),v=y=>r.setConfig(e,p,y);switch(b){case"boolean":return t.check({id:$,label:g,checked:e.config[p]===!0,wide:!0,set:v});case"html":return f?m:n.htmlField(p,g,E,v);case"textarea":return t.area({id:$,label:g,value:E,wide:!0,set:v});case"template-ref":return t.select({id:$,label:g,hint:E===""?null:o("editor.action.templateOverrides"),value:E,none:o("editor.action.templateInline"),options:Q(s.filter(y=>y.type==="email")),set:v});case"select":return t.select({id:$,label:g,error:Xt(k,E)?o("editor.action.choice.unknown"):null,value:E,none:o("editor.action.choice.none"),options:k??[],set:v});case"workflow-ref":return t.select({id:$,label:g,value:E,none:o("editor.workflow.none"),options:Q(a),set:v});default:return f&&p==="subject"?m:t.text({id:$,label:g,value:E,set:v})}})}`}function Ur(t,e,i){let{store:n,t:r}=t,{uploadHandlers:o,complete:s}=n.catalogs,a=()=>{let u="feld";for(let c=2;e.fields.some(l=>l.name===u);c++)u=`feld_${c}`;i({fields:[...e.fields,{name:u,label:r("editor.fields.new.label"),type:"text"}]})},d=(u,c)=>{let l=p=>i({fields:e.fields.map((g,b)=>b===c?{...g,...p}:g)}),f=o.find(p=>p.key===u.handler);return h`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${u.label||u.name}
      data-field=${c}
    >
      ${t.text({id:`field-${c}-name`,label:r("editor.fields.name"),mono:!0,value:u.name,set:p=>l({name:p})})}
      ${t.text({id:`field-${c}-label`,label:r("editor.fields.label"),value:u.label,set:p=>l({label:p})})}
      ${t.select({id:`field-${c}-type`,label:r("editor.fields.type"),hint:u.type==="display"?r("editor.fields.display.hint",{name:u.name}):null,value:u.type,options:Nr.map(p=>({value:p,label:r(`editor.fields.type.${p}`)})),set:p=>l({type:p})})}
      ${u.type==="file"?t.select({id:`field-${c}-handler`,label:r("editor.fields.handler"),hint:f?.description??(s?r(o.length===0?"editor.fields.handler.empty":"editor.fields.handler.missing"):null),value:u.handler??"",none:r("editor.fields.handler.none"),options:Fe(o.map(p=>({name:p.key,label:p.label}))),set:p=>l({handler:p||void 0})}):m}
      ${u.type==="display"?m:t.check({id:`field-${c}-required`,label:r("editor.fields.required"),hint:u.required?r(u.type==="boolean"?"editor.fields.required.hint.boolean":"editor.fields.required.hint"):null,checked:u.required===!0,set:p=>l({required:p||void 0})})}
      ${t.check({id:`field-${c}-sensitive`,label:r("editor.fields.sensitive"),hint:r("editor.fields.sensitive.hint"),checked:u.sensitive===!0,set:p=>l({sensitive:p||void 0})})}
      ${u.type==="select"?zr(t,u,c,p=>l({options:p})):Kr(t,u)}
      <div class="tools wide">
        ${t.order(p=>`field-${p}`,c,e.fields.length,r("editor.order.field",{name:u.label||u.name}),p=>i({fields:Y(e.fields,c,p)}))}
        ${t.remove(r("editor.fields.remove",{name:u.name}),()=>i({fields:e.fields.filter((p,g)=>g!==c)}),"field-add")}
      </div>
    </div>`};return h`<section class="block" aria-labelledby="fields-title">
    <h4 id="fields-title" part="subtitle">${r("editor.fields.title")}</h4>
    ${e.fields.map(d)}
    ${t.add("field-add",r("editor.fields.add"),a,`field-${e.fields.length}-name`)}
  </section>`}function zr(t,e,i,n){let{t:r}=t,o=ut(e.options),s=u=>`field-${i}-option-${u}`,a=(u,c)=>n(o.map((l,f)=>f===u?{...l,...c}:l)),d=Array.isArray(e.options)&&e.options.some(u=>typeof u=="string");return h`<div
    class="wide options"
    role="group"
    aria-labelledby="field-${i}-options"
    data-choices
  >
    <h5 id="field-${i}-options" part="subtitle">${r("editor.fields.options.title")}</h5>
    ${o.length===0?t.hint(r("editor.fields.options.none")):m}
    ${d?t.hint(r("editor.fields.options.texts")):m}
    ${o.map((u,c)=>{let l=De(u.value),f=De(u.label),p=f||l||r("editor.fields.option.name",{n:c+1}),g=pt(o,c);return h`<div
        class="option"
        role="group"
        aria-label=${r("editor.fields.option.name",{n:c+1})}
        data-option=${c}
      >
        ${t.text({id:`${s(c)}-value`,label:r("editor.fields.option.value"),hint:c===0?r("editor.fields.option.value.hint"):null,error:g&&r(g==="option_empty"?"editor.fields.option.empty":"editor.fields.option.duplicate"),mono:!0,value:l,set:b=>a(c,{value:b})})}
        ${t.text({id:`${s(c)}-label`,label:r("editor.fields.option.label"),hint:c===0?r("editor.fields.option.label.hint"):null,value:f,set:b=>a(c,{label:b})})}
        <div class="tools">
          ${t.order(s,c,o.length,p,b=>n(Y(o,c,b)))}
          ${t.remove(r("editor.fields.option.remove",{name:p}),()=>n(o.filter((b,k)=>k!==c)),`field-${i}-option-add`)}
        </div>
      </div>`})}
    ${t.add(`field-${i}-option-add`,r("editor.fields.option.add"),()=>n([...o,{value:"",label:""}]),`${s(o.length)}-value`)}
  </div>`}function Kr(t,e){if(e.options===void 0)return m;let{t:i}=t,n=Rn(e.options).map(o=>`${o.value} \u2192 ${o.label}`).join(", "),r=Array.isArray(e.options)&&e.options.some(o=>typeof o=="string");return h`<div class="wide" data-options>
    ${t.hint(i("editor.fields.options",{list:n||"\u2013"}))}
    ${r?t.hint(i("editor.fields.options.position")):m}
    ${t.hint(i("editor.fields.options.hint"))}
  </div>`}var qn=U`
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
  [data-kind='approval'],
  [data-kind='tasks'] {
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
  .options {
    display: grid;
    justify-items: start;
    gap: var(--wfb-space-3, 0.75rem);
    min-width: 0;
  }
  .options h5 {
    margin: 0;
    font-size: 1em;
  }
  .option {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
    align-items: start;
    gap: var(--wfb-space-3, 0.75rem);
    width: 100%;
  }
  .option .tools {
    padding-top: 1.75rem;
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
    .columns,
    .option {
      grid-template-columns: minmax(0, 1fr);
    }
    .option .tools {
      padding-top: 0;
    }
    .layout > div:first-child,
    .detail {
      grid-column: auto;
    }
    .cards {
      grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr));
    }
  }
`;var Gr={...tt,...oi},Jr=[...Ci,"approval","tasks"],Un="wf.editor.flowCollapsed",Zr="editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error",Et=class extends it{static styles=[Ui,zi,qi,qn];static properties={definitionId:{attribute:"definition-id",reflect:!0},version:{reflect:!0},overviewUrl:{attribute:"overview-url"},hideDelete:{type:Boolean,attribute:"hide-delete"},readOnly:{type:Boolean,attribute:"readonly"},draftsOnly:{type:Boolean,attribute:"drafts-only"}};#e=new et(this);#t=new nt(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("dialog.unsaved.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#m(null)});#n=null;#r=null;#l=null;#o=null;#a=null;#d=null;#i=null;#p=bt;#f=!1;#g=null;#b=null;#u={step:""};#h=Yr();#c="idle";constructor(){super(),this.definitionId=null,this.version=null,this.overviewUrl=null,this.hideDelete=!1,this.readOnly=!1,this.draftsOnly=!1}get catalog(){return Gr}get loaded(){return this.#i!==null}get dirty(){return this.#i?.dirty??!1}save(){return this.#t.save(()=>this.#w())}async#w(){let e=this.#i;if(e===null)return!1;let i=e.savedId,n=await e.save();return n==="stale"&&this.#i===e&&(n=await this.#e.ask({title:this.t("editor.stale.title"),text:this.t("editor.stale.text"),confirm:this.t("editor.stale.overwrite"),cancel:this.t("action.cancel")})&&this.#i===e?await e.save(!0):null),n===null||n==="stale"?!1:(this.#i===e&&(this.#o=n.id,this.#d===null&&this.#S()),this.emit("wf-definition-saved",{definitionId:n.id,version:n.version,status:n.status,created:n.id!==i}),!0)}async#y(e){let{version:i,activeVersion:n}=e,o=await this.#e.ask({title:this.t("editor.discard.title",{version:i??""}),text:n==null?this.t("editor.discard.text.off"):this.t("editor.discard.text.active",{active:n}),confirm:this.t("editor.discard"),cancel:this.t("action.cancel")})&&this.#i===e?await e.discard():null;if(o===null)return;let{below:s,gone:a}=o;if(this.#i===e){let d=this.#k(s);this.#m(d),await this.updateComplete,d.message={ok:!0,text:this.t(a?"editor.discard.gone":"editor.discard.done",{version:i??"",current:s.version})},this.requestUpdate(),this.moveFocus("h2")}this.emit("wf-definition-discarded",{definitionId:s.id,version:s.version,status:s.status})}async#s(e){let i=e.savedId??"",n=e.savedName.trim()||i;!await this.#e.ask(Wi(this.#v,n,e.totalInstances))||this.#i!==e||!await e.delete()||(this.#i===e&&(this.#m(null),this.#b=n,this.requestUpdate(),this.moveFocus("h2")),this.emit("wf-definition-deleted",{definitionId:i,name:n}))}async refresh(){let e=this.#n;if(e===null)return;this.#l?.abort();let i=this.#l=new AbortController,n=o=>{this.#p=o,this.#i!==null&&(this.#i.catalogs=o),this.requestUpdate()},r=await wn(e,i.signal,o=>{i.signal.aborted||n({...this.#p,...o})});i.signal.aborted||(this.#f=!r.complete,n(r))}forget(){this.#e.close(),this.#m(null),this.#p=bt,this.#f=!1}start(){this.stop(),this.#n=this.connect(),this.dirty?this.#i?.connect(this.#n):(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.refresh()}stop(){this.#n=null,this.#r?.abort(),this.#r=null,this.#l?.abort(),this.#l=null,this.#i?.connect(null)}updated(e){super.updated(e),ni(this.renderRoot),(this.definitionId||null)!==this.#o||(this.version||null)!==this.#a?this.#d===null&&this.#x():this.#d==="host"&&this.#t.asking&&this.#e.close()}async#x(){this.#d="host";let e=await this.#t.mayDiscard();this.#d=null,e&&(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.#S()}#S(){this.definitionId=this.#o,this.version=this.#a,this.requestUpdate()}#m(e){this.#i?.connect(null),this.#i=e,this.#b=null,this.#u={step:""},e!==null&&(this.#E(e),e.catalogs=this.#p,e.connect(this.#n)),this.requestUpdate()}#E(e){e.locked=this.readOnly||this.settings.editorReadOnly===!0,e.onlyDrafts=this.draftsOnly||this.settings.draftsOnly===!0}#v=(e,i)=>this.t(e,i);#k(e){return new gt(e,this.#v,i=>this.errorText(i),()=>this.requestUpdate())}async#$(){this.#r?.abort();let e=this.#r=new AbortController,i=this.#n;if(this.#g=null,this.#m(null),i!==null){if(this.#o===null){this.#m(this.#k(null));return}try{let n=await(this.#a===null?i.definition(this.#o,e.signal):i.definitionVersion(this.#o,Number(this.#a),e.signal));e.signal.aborted||this.#m(this.#k(n))}catch(n){e.signal.aborted||(this.#g=this.errorText(I.from(n)),this.requestUpdate())}}}render(){let e=this.#i;return e!==null&&this.#E(e),h`${this.renderDiscarded()}
      ${this.renderBanner(this.#g,()=>this.#$())}
      ${this.#f?h`<div class="banner" part="banner" role="alert">
              <span>${this.t("editor.catalogs.failed")}</span>
              <button type="button" part="button" @click=${()=>{this.refresh()}}>
                ${this.t("runner.retry")}
              </button>
            </div>`:m}
      <section class="card" part="card" aria-labelledby="title">
        ${this.overviewUrl?h`<a class="open" part="link" href=${this.overviewUrl}
                >${this.t("nav.backToWorkflows")}</a
              >`:m}
        ${e===null?this.#b!==null?h`<h2 id="title" part="title" tabindex="-1">
                  ${this.t("workflow.delete.done",{name:this.#b})}
                </h2>`:h`<h2 id="title" part="title">${this.#o??this.t("editor.newTitle")}</h2>
                  ${this.#g===null?h`<p class="hint" part="hint">${this.t("editor.loading")}</p>`:m}`:Xe(e,this.#A(new wt(e,this.#v,(...i)=>this.moveFocus(...i))))}
      </section>
      ${this.#e.render()}`}#A(e){let{store:i}=e;return h`${this.#T(e)} ${this.#R(e)}
    ${i.view==="json"?this.#D(e):this.#C(e)}`}#T(e){let{store:i,t:n}=e,{model:r}=i,o=s=>h`<button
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
      ${i.savedStatus===null?i.readOnly?h`<p class="state" part="text" data-state>${n("editor.readOnly.host")}</p>`:m:h`<p class="state" part="text" data-state>
              <span class="pill ${i.savedStatus}" part="pill"
                >${n(`status.definition.${i.savedStatus}`)}</span
              >
              ${this.#P(i)}
            </p>`}
      <div class="columns">
        ${i.view==="json"||i.readOnly?m:h`${i.isNew?e.text({id:"definition-id",label:n("editor.id"),mono:!0,placeholder:n("editor.id.placeholder"),value:r.id,set:s=>i.update(a=>({...a,id:s}))}):m}
              ${e.text({id:"definition-name",label:n("editor.name"),value:r.name,set:s=>i.update(a=>({...a,name:s}))})}`}
        ${i.readOnly?m:i.draftsOnly?e.hint(n("editor.draftsOnly")):e.select({id:"definition-status",label:n("editor.status.label"),hint:this.#_(i),value:i.status,options:["active","draft","inactive"].map(s=>({value:s,label:n(`status.definition.${s}`)})),set:s=>i.setStatus(s)})}
      </div>
      <div class="actions" part="actions">
        ${i.readOnly?m:h`<button
                type="button"
                class="primary"
                part="button button-primary"
                data-save
                aria-disabled=${i.saving?"true":m}
                @click=${()=>{this.save()}}
              >
                ${n("action.save")}
              </button>`}
        ${i.discardable?h`<button
                type="button"
                part="button"
                data-discard
                aria-disabled=${i.saving?"true":m}
                @click=${()=>{this.#y(i)}}
              >
                ${n("editor.discard")}
              </button>`:m}
        ${i.deletable&&!this.hideDelete&&this.settings.hideDelete!==!0?h`<button
                type="button"
                part="button button-delete"
                data-delete
                aria-disabled=${i.saving?"true":m}
                @click=${()=>{this.#s(i)}}
              >
                ${n("workflow.delete")}
              </button>`:m}
        <div class="views" role="group" aria-label=${n("editor.view.label")}>
          ${o("visual")} ${o("json")}
        </div>
        <span role="status" part="hint" class="hint"
          >${i.dirty?n("state.unsaved"):m}</span
        >
      </div>
    </header>`}#_({status:e,version:i,activeVersion:n}){return e==="inactive"&&n!=null&&n!==i?this.t("editor.status.inactive.hint.draft",{version:n}):this.t(`editor.status.${e}.hint`)}#P({archived:e,locked:i,version:n,activeVersion:r}){if(r===void 0)return this.t("editor.readOnly");let o=i&&!e?`${this.t("editor.readOnly.host")} `:"";if(r!==null&&r===n)return o+this.t(e?"editor.state.readOnlyActive":"editor.state.active");let s=r===null?this.t("editor.state.off"):this.t("editor.state.activeIs",{version:r});return e?`${this.t("editor.readOnly")} ${s}`:o+s}#R({store:e,t:i}){let{message:n}=e;return h`<div class="message">
      <div role="status">${n?.ok?h`<p part="notice">${n.text}</p>`:m}</div>
      ${n?.undo?h`<button
              type="button"
              part="button"
              data-undo
              @click=${()=>{n.undo?.(),this.#u={step:""},this.moveFocus(".step .open[aria-current]","h2")}}
            >
              ${i("action.undo")}
            </button>`:m}
      ${n&&!n.ok?h`<div class="banner" part="banner" role="alert">${n.text}</div>`:m}
    </div>`}#D({store:e,t:i}){return h`<div class="field" part="field">
      <label class="field-label" part="field-label" for="json">${i("editor.json.label")}</label>
      <textarea
        id="json"
        class="mono json"
        part="input source"
        spellcheck="false"
        ?readonly=${e.readOnly}
        aria-describedby="json-hint"
        .value=${pe(e.jsonText)}
        @input=${n=>e.setJson(n.target.value)}
      ></textarea>
      ${e.readOnly?m:h`<span id="json-hint" class="hint" part="hint">${i("editor.json.hint")}</span>`}
    </div>`}#C(e){let{store:i,t:n}=e,r=i.errors.filter(a=>a.step===null),o=new Set(i.errors.flatMap(a=>a.step??[])).size,{step:s}=i;return s!==null&&this.#u.step!==s.name&&(this.#u={step:s.name}),h`${i.errors.length===0||i.readOnly?m:h`<div class="issues" part="issues" data-issues>
              ${o===0?m:h`<p class="error" part="error">
                      ${n(o===1?"editor.issues.titleOne":"editor.issues.title",{n:o})}
                    </p>`}
              ${r.map(a=>h`<p class="error" part="error">${a.message}</p>`)}
              ${i.target==="active"?h`<p class="hint" part="hint">${n("editor.issues.activeBlocked")}</p>`:m}
            </div>`}
      ${$n(e,this.#h,()=>this.#W())}
      <div class="layout" part="layout" @focusout=${()=>this.requestUpdate()}>
        <div>${Pn(e)}</div>
        <div class="detail" part="detail" role="region" aria-labelledby="step-title">
          ${s===null?h`<h3 id="step-title" part="subtitle">${n("editor.detail.empty.title")}</h3>
                  ${e.hint(n("editor.detail.empty.text"))}`:Xe(i.selection,Hn(e,s,{draft:this.#u,setDraft:a=>{this.#u={...a,step:i.selected??""},this.requestUpdate()},htmlField:(a,d,u,c)=>this.#O(e,a,d,u,c)}))}
        </div>
      </div>
      ${i.readOnly?m:this.#M(e)}`}#M({store:e,t:i}){return h`<section class="block" aria-labelledby="add-title">
      <h3 id="add-title" part="subtitle">${i("editor.add.title")}</h3>
      <div class="cards">
        ${Jr.filter(n=>e.offers(n)).map(n=>h`<button
              type="button"
              class="add-step"
              part="button button-step"
              data-kind=${n}
              @click=${()=>{e.add(n),this.moveFocus("#step-name"),this.updateComplete.then(()=>this.renderRoot.querySelector("#step-title")?.scrollIntoView?.({block:"nearest"}))}}
            >
              <span class="kind"
                >${he(n)}
                ${i(n==="otp-request"?"editor.add.otp":`step.kind.${n}`)}</span
              >
              <span class="hint" part="hint">${i(`step.kind.${n}.description`)}</span>
            </button>`)}
      </div>
    </section>`}#O(e,i,n,r,o){return this.#c==="idle"&&this.#I(),this.#c!=="ready"?e.area({id:"html-source",label:n,hint:this.#c==="failed"?this.t("editor.html.failed"):null,mono:!0,wide:!0,value:r,set:o}):h`<div class="field wide" part="field">
      <span class="field-label" part="field-label">${n}</span>
      ${Xe(`${e.store.selection}|${i}`,h`<wf-html-field
          exportparts=${Zr}
          .value=${r}
          .label=${n}
          .readOnly=${e.readOnly}
          .placeholders=${e.store.variables.map(s=>s.name)}
          .uploadImage=${this.settings.uploadImage??null}
          .t=${this.#v}
          @wf-html-input=${s=>o(s.detail)}
        ></wf-html-field>`)}
    </div>`}async#I(){if(customElements.get("wf-html-field")){this.#c="ready";return}this.#c="loading";try{await import("./wf-templates.js?v=7f006ef772e3"),this.#c="ready"}catch(e){console.error(e),this.#c="failed"}this.requestUpdate()}#W(){this.#h=!this.#h;try{localStorage.setItem(Un,this.#h?"1":"0")}catch{}this.requestUpdate()}};function Yr(){try{return localStorage.getItem(Un)==="1"}catch{return!1}}customElements.get("wf-editor")||customElements.define("wf-editor",Et);export{oi as MESSAGES_EDITOR,I as WfApiError,Et as WfEditor,dr as configureWorkflowElements};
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
