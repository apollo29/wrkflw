var Be=globalThis,He=Be.ShadowRoot&&(Be.ShadyCSS===void 0||Be.ShadyCSS.nativeShadow)&&"adoptedStyleSheets"in Document.prototype&&"replace"in CSSStyleSheet.prototype,St=Symbol(),oi=new WeakMap,ke=class{constructor(e,i,n){if(this._$cssResult$=!0,n!==St)throw Error("CSSResult is not constructable. Use `unsafeCSS` or `css` instead.");this.cssText=e,this.t=i}get styleSheet(){let e=this.o,i=this.t;if(He&&e===void 0){let n=i!==void 0&&i.length===1;n&&(e=oi.get(i)),e===void 0&&((this.o=e=new CSSStyleSheet).replaceSync(this.cssText),n&&oi.set(i,e))}return e}toString(){return this.cssText}},si=t=>new ke(typeof t=="string"?t:t+"",void 0,St),H=(t,...e)=>{let i=t.length===1?t[0]:e.reduce((n,r,o)=>n+(s=>{if(s._$cssResult$===!0)return s.cssText;if(typeof s=="number")return s;throw Error("Value passed to 'css' function must be a 'css' function result: "+s+". Use 'unsafeCSS' to pass non-literal values, but take care to ensure page security.")})(r)+t[o+1],t[0]);return new ke(i,t,St)},ai=(t,e)=>{if(He)t.adoptedStyleSheets=e.map(i=>i instanceof CSSStyleSheet?i:i.styleSheet);else for(let i of e){let n=document.createElement("style"),r=Be.litNonce;r!==void 0&&n.setAttribute("nonce",r),n.textContent=i.cssText,t.appendChild(n)}},Et=He?t=>t:t=>t instanceof CSSStyleSheet?(e=>{let i="";for(let n of e.cssRules)i+=n.cssText;return si(i)})(t):t;var{is:jn,defineProperty:Bn,getOwnPropertyDescriptor:Hn,getOwnPropertyNames:qn,getOwnPropertySymbols:Un,getPrototypeOf:zn}=Object,qe=globalThis,li=qe.trustedTypes,Kn=li?li.emptyScript:"",Gn=qe.reactiveElementPolyfillSupport,$e=(t,e)=>t,xt={toAttribute(t,e){switch(e){case Boolean:t=t?Kn:null;break;case Object:case Array:t=t==null?t:JSON.stringify(t)}return t},fromAttribute(t,e){let i=t;switch(e){case Boolean:i=t!==null;break;case Number:i=t===null?null:Number(t);break;case Object:case Array:try{i=JSON.parse(t)}catch{i=null}}return i}},ci=(t,e)=>!jn(t,e),di={attribute:!0,type:String,converter:xt,reflect:!1,useDefault:!1,hasChanged:ci};Symbol.metadata??=Symbol("metadata"),qe.litPropertyMetadata??=new WeakMap;var L=class extends HTMLElement{static addInitializer(e){this._$Ei(),(this.l??=[]).push(e)}static get observedAttributes(){return this.finalize(),this._$Eh&&[...this._$Eh.keys()]}static createProperty(e,i=di){if(i.state&&(i.attribute=!1),this._$Ei(),this.prototype.hasOwnProperty(e)&&((i=Object.create(i)).wrapped=!0),this.elementProperties.set(e,i),!i.noAccessor){let n=Symbol(),r=this.getPropertyDescriptor(e,n,i);r!==void 0&&Bn(this.prototype,e,r)}}static getPropertyDescriptor(e,i,n){let{get:r,set:o}=Hn(this.prototype,e)??{get(){return this[i]},set(s){this[i]=s}};return{get:r,set(s){let a=r?.call(this);o?.call(this,s),this.requestUpdate(e,a,n)},configurable:!0,enumerable:!0}}static getPropertyOptions(e){return this.elementProperties.get(e)??di}static _$Ei(){if(this.hasOwnProperty($e("elementProperties")))return;let e=zn(this);e.finalize(),e.l!==void 0&&(this.l=[...e.l]),this.elementProperties=new Map(e.elementProperties)}static finalize(){if(this.hasOwnProperty($e("finalized")))return;if(this.finalized=!0,this._$Ei(),this.hasOwnProperty($e("properties"))){let i=this.properties,n=[...qn(i),...Un(i)];for(let r of n)this.createProperty(r,i[r])}let e=this[Symbol.metadata];if(e!==null){let i=litPropertyMetadata.get(e);if(i!==void 0)for(let[n,r]of i)this.elementProperties.set(n,r)}this._$Eh=new Map;for(let[i,n]of this.elementProperties){let r=this._$Eu(i,n);r!==void 0&&this._$Eh.set(r,i)}this.elementStyles=this.finalizeStyles(this.styles)}static finalizeStyles(e){let i=[];if(Array.isArray(e)){let n=new Set(e.flat(1/0).reverse());for(let r of n)i.unshift(Et(r))}else e!==void 0&&i.push(Et(e));return i}static _$Eu(e,i){let n=i.attribute;return n===!1?void 0:typeof n=="string"?n:typeof e=="string"?e.toLowerCase():void 0}constructor(){super(),this._$Ep=void 0,this.isUpdatePending=!1,this.hasUpdated=!1,this._$Em=null,this._$Ev()}_$Ev(){this._$ES=new Promise(e=>this.enableUpdating=e),this._$AL=new Map,this._$E_(),this.requestUpdate(),this.constructor.l?.forEach(e=>e(this))}addController(e){(this._$EO??=new Set).add(e),this.renderRoot!==void 0&&this.isConnected&&e.hostConnected?.()}removeController(e){this._$EO?.delete(e)}_$E_(){let e=new Map,i=this.constructor.elementProperties;for(let n of i.keys())this.hasOwnProperty(n)&&(e.set(n,this[n]),delete this[n]);e.size>0&&(this._$Ep=e)}createRenderRoot(){let e=this.shadowRoot??this.attachShadow(this.constructor.shadowRootOptions);return ai(e,this.constructor.elementStyles),e}connectedCallback(){this.renderRoot??=this.createRenderRoot(),this.enableUpdating(!0),this._$EO?.forEach(e=>e.hostConnected?.())}enableUpdating(e){}disconnectedCallback(){this._$EO?.forEach(e=>e.hostDisconnected?.())}attributeChangedCallback(e,i,n){this._$AK(e,n)}_$ET(e,i){let n=this.constructor.elementProperties.get(e),r=this.constructor._$Eu(e,n);if(r!==void 0&&n.reflect===!0){let o=(n.converter?.toAttribute!==void 0?n.converter:xt).toAttribute(i,n.type);this._$Em=e,o==null?this.removeAttribute(r):this.setAttribute(r,o),this._$Em=null}}_$AK(e,i){let n=this.constructor,r=n._$Eh.get(e);if(r!==void 0&&this._$Em!==r){let o=n.getPropertyOptions(r),s=typeof o.converter=="function"?{fromAttribute:o.converter}:o.converter?.fromAttribute!==void 0?o.converter:xt;this._$Em=r;let a=s.fromAttribute(i,o.type);this[r]=a??this._$Ej?.get(r)??a,this._$Em=null}}requestUpdate(e,i,n,r=!1,o){if(e!==void 0){let s=this.constructor;if(r===!1&&(o=this[e]),n??=s.getPropertyOptions(e),!((n.hasChanged??ci)(o,i)||n.useDefault&&n.reflect&&o===this._$Ej?.get(e)&&!this.hasAttribute(s._$Eu(e,n))))return;this.C(e,i,n)}this.isUpdatePending===!1&&(this._$ES=this._$EP())}C(e,i,{useDefault:n,reflect:r,wrapped:o},s){n&&!(this._$Ej??=new Map).has(e)&&(this._$Ej.set(e,s??i??this[e]),o!==!0||s!==void 0)||(this._$AL.has(e)||(this.hasUpdated||n||(i=void 0),this._$AL.set(e,i)),r===!0&&this._$Em!==e&&(this._$Eq??=new Set).add(e))}async _$EP(){this.isUpdatePending=!0;try{await this._$ES}catch(i){Promise.reject(i)}let e=this.scheduleUpdate();return e!=null&&await e,!this.isUpdatePending}scheduleUpdate(){return this.performUpdate()}performUpdate(){if(!this.isUpdatePending)return;if(!this.hasUpdated){if(this.renderRoot??=this.createRenderRoot(),this._$Ep){for(let[r,o]of this._$Ep)this[r]=o;this._$Ep=void 0}let n=this.constructor.elementProperties;if(n.size>0)for(let[r,o]of n){let{wrapped:s}=o,a=this[r];s!==!0||this._$AL.has(r)||a===void 0||this.C(r,void 0,o,a)}}let e=!1,i=this._$AL;try{e=this.shouldUpdate(i),e?(this.willUpdate(i),this._$EO?.forEach(n=>n.hostUpdate?.()),this.update(i)):this._$EM()}catch(n){throw e=!1,this._$EM(),n}e&&this._$AE(i)}willUpdate(e){}_$AE(e){this._$EO?.forEach(i=>i.hostUpdated?.()),this.hasUpdated||(this.hasUpdated=!0,this.firstUpdated(e)),this.updated(e)}_$EM(){this._$AL=new Map,this.isUpdatePending=!1}get updateComplete(){return this.getUpdateComplete()}getUpdateComplete(){return this._$ES}shouldUpdate(e){return!0}update(e){this._$Eq&&=this._$Eq.forEach(i=>this._$ET(i,this[i])),this._$EM()}updated(e){}firstUpdated(e){}};L.elementStyles=[],L.shadowRootOptions={mode:"open"},L[$e("elementProperties")]=new Map,L[$e("finalized")]=new Map,Gn?.({ReactiveElement:L}),(qe.reactiveElementVersions??=[]).push("2.1.2");var Tt=globalThis,ui=t=>t,Ue=Tt.trustedTypes,pi=Ue?Ue.createPolicy("lit-html",{createHTML:t=>t}):void 0,_t="$lit$",F=`lit$${Math.random().toFixed(9).slice(2)}$`,Pt="?"+F,Jn=`<${Pt}>`,te=document,Ee=()=>te.createComment(""),xe=t=>t===null||typeof t!="object"&&typeof t!="function",Dt=Array.isArray,yi=t=>Dt(t)||typeof t?.[Symbol.iterator]=="function",At=`[ 	
\f\r]`,Se=/<(?:(!--|\/[^a-zA-Z])|(\/?[a-zA-Z][^>\s]*)|(\/?$))/g,fi=/-->/g,hi=/>/g,X=RegExp(`>|${At}(?:([^\\s"'>=/]+)(${At}*=${At}*(?:[^ 	
\f\r"'\`<>=]|("|')|))|$)`,"g"),mi=/'/g,gi=/"/g,vi=/^(?:script|style|textarea|title)$/i,Rt=t=>(e,...i)=>({_$litType$:t,strings:e,values:i}),m=Rt(1),D=Rt(2),Yr=Rt(3),R=Symbol.for("lit-noChange"),g=Symbol.for("lit-nothing"),bi=new WeakMap,ee=te.createTreeWalker(te,129);function wi(t,e){if(!Dt(t)||!t.hasOwnProperty("raw"))throw Error("invalid template strings array");return pi!==void 0?pi.createHTML(e):e}var ki=(t,e)=>{let i=t.length-1,n=[],r,o=e===2?"<svg>":e===3?"<math>":"",s=Se;for(let a=0;a<i;a++){let d=t[a],u,c,l=-1,h=0;for(;h<d.length&&(s.lastIndex=h,c=s.exec(d),c!==null);)h=s.lastIndex,s===Se?c[1]==="!--"?s=fi:c[1]!==void 0?s=hi:c[2]!==void 0?(vi.test(c[2])&&(r=RegExp("</"+c[2],"g")),s=X):c[3]!==void 0&&(s=X):s===X?c[0]===">"?(s=r??Se,l=-1):c[1]===void 0?l=-2:(l=s.lastIndex-c[2].length,u=c[1],s=c[3]===void 0?X:c[3]==='"'?gi:mi):s===gi||s===mi?s=X:s===fi||s===hi?s=Se:(s=X,r=void 0);let p=s===X&&t[a+1].startsWith("/>")?" ":"";o+=s===Se?d+Jn:l>=0?(n.push(u),d.slice(0,l)+_t+d.slice(l)+F+p):d+F+(l===-2?a:p)}return[wi(t,o+(t[i]||"<?>")+(e===2?"</svg>":e===3?"</math>":"")),n]},Ae=class t{constructor({strings:e,_$litType$:i},n){let r;this.parts=[];let o=0,s=0,a=e.length-1,d=this.parts,[u,c]=ki(e,i);if(this.el=t.createElement(u,n),ee.currentNode=this.el.content,i===2||i===3){let l=this.el.content.firstChild;l.replaceWith(...l.childNodes)}for(;(r=ee.nextNode())!==null&&d.length<a;){if(r.nodeType===1){if(r.hasAttributes())for(let l of r.getAttributeNames())if(l.endsWith(_t)){let h=c[s++],p=r.getAttribute(l).split(F),f=/([.?@])?(.*)/.exec(h);d.push({type:1,index:o,name:f[2],strings:p,ctor:f[1]==="."?Ke:f[1]==="?"?Ge:f[1]==="@"?Je:ne}),r.removeAttribute(l)}else l.startsWith(F)&&(d.push({type:6,index:o}),r.removeAttribute(l));if(vi.test(r.tagName)){let l=r.textContent.split(F),h=l.length-1;if(h>0){r.textContent=Ue?Ue.emptyScript:"";for(let p=0;p<h;p++)r.append(l[p],Ee()),ee.nextNode(),d.push({type:2,index:++o});r.append(l[h],Ee())}}}else if(r.nodeType===8)if(r.data===Pt)d.push({type:2,index:o});else{let l=-1;for(;(l=r.data.indexOf(F,l+1))!==-1;)d.push({type:7,index:o}),l+=F.length-1}o++}}static createElement(e,i){let n=te.createElement("template");return n.innerHTML=e,n}};function ie(t,e,i=t,n){if(e===R)return e;let r=n!==void 0?i._$Co?.[n]:i._$Cl,o=xe(e)?void 0:e._$litDirective$;return r?.constructor!==o&&(r?._$AO?.(!1),o===void 0?r=void 0:(r=new o(t),r._$AT(t,i,n)),n!==void 0?(i._$Co??=[])[n]=r:i._$Cl=r),r!==void 0&&(e=ie(t,r._$AS(t,e.values),r,n)),e}var ze=class{constructor(e,i){this._$AV=[],this._$AN=void 0,this._$AD=e,this._$AM=i}get parentNode(){return this._$AM.parentNode}get _$AU(){return this._$AM._$AU}u(e){let{el:{content:i},parts:n}=this._$AD,r=(e?.creationScope??te).importNode(i,!0);ee.currentNode=r;let o=ee.nextNode(),s=0,a=0,d=n[0];for(;d!==void 0;){if(s===d.index){let u;d.type===2?u=new ae(o,o.nextSibling,this,e):d.type===1?u=new d.ctor(o,d.name,d.strings,this,e):d.type===6&&(u=new Ze(o,this,e)),this._$AV.push(u),d=n[++a]}s!==d?.index&&(o=ee.nextNode(),s++)}return ee.currentNode=te,r}p(e){let i=0;for(let n of this._$AV)n!==void 0&&(n.strings!==void 0?(n._$AI(e,n,i),i+=n.strings.length-2):n._$AI(e[i])),i++}},ae=class t{get _$AU(){return this._$AM?._$AU??this._$Cv}constructor(e,i,n,r){this.type=2,this._$AH=g,this._$AN=void 0,this._$AA=e,this._$AB=i,this._$AM=n,this.options=r,this._$Cv=r?.isConnected??!0}get parentNode(){let e=this._$AA.parentNode,i=this._$AM;return i!==void 0&&e?.nodeType===11&&(e=i.parentNode),e}get startNode(){return this._$AA}get endNode(){return this._$AB}_$AI(e,i=this){e=ie(this,e,i),xe(e)?e===g||e==null||e===""?(this._$AH!==g&&this._$AR(),this._$AH=g):e!==this._$AH&&e!==R&&this._(e):e._$litType$!==void 0?this.$(e):e.nodeType!==void 0?this.T(e):yi(e)?this.k(e):this._(e)}O(e){return this._$AA.parentNode.insertBefore(e,this._$AB)}T(e){this._$AH!==e&&(this._$AR(),this._$AH=this.O(e))}_(e){this._$AH!==g&&xe(this._$AH)?this._$AA.nextSibling.data=e:this.T(te.createTextNode(e)),this._$AH=e}$(e){let{values:i,_$litType$:n}=e,r=typeof n=="number"?this._$AC(e):(n.el===void 0&&(n.el=Ae.createElement(wi(n.h,n.h[0]),this.options)),n);if(this._$AH?._$AD===r)this._$AH.p(i);else{let o=new ze(r,this),s=o.u(this.options);o.p(i),this.T(s),this._$AH=o}}_$AC(e){let i=bi.get(e.strings);return i===void 0&&bi.set(e.strings,i=new Ae(e)),i}k(e){Dt(this._$AH)||(this._$AH=[],this._$AR());let i=this._$AH,n,r=0;for(let o of e)r===i.length?i.push(n=new t(this.O(Ee()),this.O(Ee()),this,this.options)):n=i[r],n._$AI(o),r++;r<i.length&&(this._$AR(n&&n._$AB.nextSibling,r),i.length=r)}_$AR(e=this._$AA.nextSibling,i){for(this._$AP?.(!1,!0,i);e!==this._$AB;){let n=ui(e).nextSibling;ui(e).remove(),e=n}}setConnected(e){this._$AM===void 0&&(this._$Cv=e,this._$AP?.(e))}},ne=class{get tagName(){return this.element.tagName}get _$AU(){return this._$AM._$AU}constructor(e,i,n,r,o){this.type=1,this._$AH=g,this._$AN=void 0,this.element=e,this.name=i,this._$AM=r,this.options=o,n.length>2||n[0]!==""||n[1]!==""?(this._$AH=Array(n.length-1).fill(new String),this.strings=n):this._$AH=g}_$AI(e,i=this,n,r){let o=this.strings,s=!1;if(o===void 0)e=ie(this,e,i,0),s=!xe(e)||e!==this._$AH&&e!==R,s&&(this._$AH=e);else{let a=e,d,u;for(e=o[0],d=0;d<o.length-1;d++)u=ie(this,a[n+d],i,d),u===R&&(u=this._$AH[d]),s||=!xe(u)||u!==this._$AH[d],u===g?e=g:e!==g&&(e+=(u??"")+o[d+1]),this._$AH[d]=u}s&&!r&&this.j(e)}j(e){e===g?this.element.removeAttribute(this.name):this.element.setAttribute(this.name,e??"")}},Ke=class extends ne{constructor(){super(...arguments),this.type=3}j(e){this.element[this.name]=e===g?void 0:e}},Ge=class extends ne{constructor(){super(...arguments),this.type=4}j(e){this.element.toggleAttribute(this.name,!!e&&e!==g)}},Je=class extends ne{constructor(e,i,n,r,o){super(e,i,n,r,o),this.type=5}_$AI(e,i=this){if((e=ie(this,e,i,0)??g)===R)return;let n=this._$AH,r=e===g&&n!==g||e.capture!==n.capture||e.once!==n.once||e.passive!==n.passive,o=e!==g&&(n===g||r);r&&this.element.removeEventListener(this.name,this,n),o&&this.element.addEventListener(this.name,this,e),this._$AH=e}handleEvent(e){typeof this._$AH=="function"?this._$AH.call(this.options?.host??this.element,e):this._$AH.handleEvent(e)}},Ze=class{constructor(e,i,n){this.element=e,this.type=6,this._$AN=void 0,this._$AM=i,this.options=n}get _$AU(){return this._$AM._$AU}_$AI(e){ie(this,e)}},$i={M:_t,P:F,A:Pt,C:1,L:ki,R:ze,D:yi,V:ie,I:ae,H:ne,N:Ge,U:Je,B:Ke,F:Ze},Zn=Tt.litHtmlPolyfillSupport;Zn?.(Ae,ae),(Tt.litHtmlVersions??=[]).push("3.3.3");var Si=(t,e,i)=>{let n=i?.renderBefore??e,r=n._$litPart$;if(r===void 0){let o=i?.renderBefore??null;n._$litPart$=r=new ae(e.insertBefore(Ee(),o),o,void 0,i??{})}return r._$AI(t),r};var Ct=globalThis,q=class extends L{constructor(){super(...arguments),this.renderOptions={host:this},this._$Do=void 0}createRenderRoot(){let e=super.createRenderRoot();return this.renderOptions.renderBefore??=e.firstChild,e}update(e){let i=this.render();this.hasUpdated||(this.renderOptions.isConnected=this.isConnected),super.update(e),this._$Do=Si(i,this.renderRoot,this.renderOptions)}connectedCallback(){super.connectedCallback(),this._$Do?.setConnected(!0)}disconnectedCallback(){super.disconnectedCallback(),this._$Do?.setConnected(!1)}render(){return R}};q._$litElement$=!0,q.finalized=!0,Ct.litElementHydrateSupport?.({LitElement:q});var Yn=Ct.litElementPolyfillSupport;Yn?.({LitElement:q});(Ct.litElementVersions??=[]).push("4.2.2");var V={ATTRIBUTE:1,CHILD:2,PROPERTY:3,BOOLEAN_ATTRIBUTE:4,EVENT:5,ELEMENT:6},le=t=>(...e)=>({_$litDirective$:t,values:e}),U=class{constructor(e){}get _$AU(){return this._$AM._$AU}_$AT(e,i,n){this._$Ct=e,this._$AM=i,this._$Ci=n}_$AS(e,i){return this.update(e,i)}update(e,i){return this.render(...i)}};var{I:Qn}=$i,Ei=t=>t;var Ai=t=>t.strings===void 0,xi=()=>document.createComment(""),de=(t,e,i)=>{let n=t._$AA.parentNode,r=e===void 0?t._$AB:e._$AA;if(i===void 0){let o=n.insertBefore(xi(),r),s=n.insertBefore(xi(),r);i=new Qn(o,s,t,t.options)}else{let o=i._$AB.nextSibling,s=i._$AM,a=s!==t;if(a){let d;i._$AQ?.(t),i._$AM=t,i._$AP!==void 0&&(d=t._$AU)!==s._$AU&&i._$AP(d)}if(o!==r||a){let d=i._$AA;for(;d!==o;){let u=Ei(d).nextSibling;Ei(n).insertBefore(d,r),d=u}}}return i},z=(t,e,i=t)=>(t._$AI(e,i),t),Xn={},ce=(t,e=Xn)=>t._$AH=e,Ti=t=>t._$AH,Ye=t=>{t._$AR(),t._$AA.remove()};var Qe=le(class extends U{constructor(){super(...arguments),this.key=g}render(t,e){return this.key=t,e}update(t,[e,i]){return e!==this.key&&(ce(t),this.key=e),i}});var ue=le(class extends U{constructor(t){if(super(t),t.type!==V.PROPERTY&&t.type!==V.ATTRIBUTE&&t.type!==V.BOOLEAN_ATTRIBUTE)throw Error("The `live` directive is not allowed on child or event bindings");if(!Ai(t))throw Error("`live` bindings can only contain a single expression")}render(t){return t}update(t,[e]){if(e===R||e===g)return e;let i=t.element,n=t.name;if(t.type===V.PROPERTY){if(e===i[n])return R}else if(t.type===V.BOOLEAN_ATTRIBUTE){if(!!e===i.hasAttribute(n))return R}else if(t.type===V.ATTRIBUTE&&i.getAttribute(n)===e+"")return R;return ce(t),e}});var _i=["automatic","interactive","timer","workflow","data-check","data-write","api-call","otp-request","otp-verify"],Mt=["otp-request","otp-verify"],Pi=_i.filter(t=>t!=="otp-verify"),Di=_i.filter(t=>!Mt.includes(t));function Ri(t){switch(t.type){case"interactive":switch(t.action){case"otp_request":return"otp-request";case"otp_verify":return"otp-verify";default:return"interactive"}case"timer":return"timer"}switch(t.action){case"start_workflow":return"workflow";case"check_data":return"data-check";case"write_data":return"data-write";case"api_call":return"api-call";default:return"automatic"}}var M=class t extends Error{constructor(i,n,r="",o={},s=[],a={}){super(r);this.status=i;this.code=n;this.fields=o;this.errors=s;this.details=a;this.name="WfApiError"}status;code;fields;errors;details;static from(i){if(i instanceof t)return i;let n=i??{};return new t(typeof n.status=="number"?n.status:0,typeof n.code=="string"?n.code:"unknown",typeof n.message=="string"?n.message:"",n.fields??{},n.errors??[],n.details??{})}};function w(...t){return t.map(e=>"/"+encodeURIComponent(e)).join("")}function er(t){return t>=500?"internal_error":t===419?"session_expired":"unknown"}async function tr(t){let e=null;try{e=await t.json()}catch{}let i=e?.error;return typeof i?.code=="string"?new M(t.status,i.code,i.message,i.details?.fields??{},i.details?.errors??[],i.details):new M(t.status,er(t.status))}function Ci(t,e){let i=t.trim().replace(/\/+$/,"");async function n(r,o,s={}){let a=r==="POST"||r==="PUT",d=await e.headers?.()??{},u;try{u=await fetch(i+o,{method:r,headers:{Accept:"application/json",...a?{"Content-Type":"application/json"}:{},...d,...s.headers},credentials:e.credentials??"same-origin",redirect:"manual",...a?{body:JSON.stringify(s.body??{})}:{},...s.signal?{signal:s.signal}:{}})}catch(c){throw new M(0,"network",c instanceof Error?c.message:"")}if(!u.ok)throw await tr(u);return u.status===204?void 0:await u.json()}return{currentStep:(r,o)=>n("GET",w("instances",r,"current-step"),{signal:o}),sendEvent:(r,o,s,a)=>n("POST",w("instances",r,"events"),{body:{event:o,payload:s},headers:{"Idempotency-Key":a}}),back:(r,o)=>n("POST",w("instances",r,"back"),{headers:{"Idempotency-Key":o}}),template:(r,o)=>n("GET",w("templates",r),{signal:o}),approvals:(r,o,s)=>n("GET",`/approvals?limit=${r}&offset=${o}`,{signal:s}),approval:(r,o)=>n("GET",w("approvals",r),{signal:o}),decide:(r,o,s)=>n("POST",w("approvals",r,o),{body:{comment:s}}),definitions:r=>n("GET","/workflows",{signal:r}),versions:(r,o)=>n("GET",w("workflows",r,"versions"),{signal:o}),definitionVersion:(r,o,s)=>n("GET",w("workflows",r,"versions",String(o)),{signal:s}),deleteVersion:(r,o)=>n("DELETE",w("workflows",r,"versions",String(o))),definition:(r,o)=>n("GET",w("workflows",r),{signal:o}),saveDefinition:(r,o)=>n("POST",w("workflows",r),{body:{...o}}),deleteDefinition:(r,o)=>n("DELETE",`${w("workflows",r)}?revision=${encodeURIComponent(o)}`),discardDraft:(r,o)=>n("POST",w("workflows",r,"discard-draft"),{body:{revision:o}}),validateDefinition:r=>n("POST","/workflows/validate",{body:{definition:r}}),actions:r=>n("GET","/actions",{signal:r}),dataModels:(r,o)=>n("GET",`/data-models${r?"?writable=1":""}`,{signal:o}),uploadHandlers:r=>n("GET","/upload-handlers",{signal:r}),apiEndpoints:r=>n("GET","/api-endpoints",{signal:r}),templates:(r,o)=>n("GET",`/templates?type=${r}`,{signal:o}),loadTemplate:(r,o)=>n("GET",w("templates",r),{signal:o}),saveTemplate:(r,o)=>n("POST",w("templates",r),{body:{...o}}),deleteTemplate:r=>n("DELETE",w("templates",r)),templateUsage:(r,o)=>n("GET",w("templates",r,"usage"),{signal:o}),instances:(r,o,s,a)=>n("GET",`/instances?${r===null?"":`status=${r}&`}limit=${o}&offset=${s}`,{signal:a}),instanceHistory:(r,o)=>n("GET",w("instances",r,"history"),{signal:o}),cancelInstance:r=>n("POST",w("instances",r,"cancel")),resumeInstance:r=>n("POST",w("instances",r,"resume")),roles:r=>n("GET","/roles",{signal:r}),capabilities:r=>n("GET","/capabilities",{signal:r}),publications:r=>n("GET","/publications",{signal:r}),publication:(r,o)=>n("GET",w("publications",r),{signal:o}),createPublication:r=>n("POST","/publications",{body:{...r}}),updatePublication:(r,o)=>n("PUT",w("publications",r),{body:{...o}}),deletePublication:r=>n("DELETE",w("publications",r)),connections:r=>n("GET","/data-sources/connections",{signal:r}),connection:(r,o)=>n("GET",w("data-sources","connections",r),{signal:o}),createConnection:r=>n("POST","/data-sources/connections",{body:{...r}}),updateConnection:(r,o)=>n("PUT",w("data-sources","connections",r),{body:{...o}}),replaceSecret:(r,o)=>n("PUT",w("data-sources","connections",r,"secret"),{body:{secret:o}}),deleteConnection:r=>n("DELETE",w("data-sources","connections",r)),testConnection:r=>n("POST",w("data-sources","connections",r,"test")),connectionUsage:(r,o)=>n("GET",w("data-sources","connections",r,"usage"),{signal:o}),endpoints:r=>n("GET","/data-sources/endpoints",{signal:r}),endpoint:(r,o)=>n("GET",w("data-sources","endpoints",r),{signal:o}),createEndpoint:r=>n("POST","/data-sources/endpoints",{body:{...r}}),updateEndpoint:(r,o)=>n("PUT",w("data-sources","endpoints",r),{body:{...o}}),deleteEndpoint:r=>n("DELETE",w("data-sources","endpoints",r)),restModels:r=>n("GET","/data-sources/models",{signal:r}),restModel:(r,o)=>n("GET",w("data-sources","models",r),{signal:o}),createModel:r=>n("POST","/data-sources/models",{body:{...r}}),updateModel:(r,o)=>n("PUT",w("data-sources","models",r),{body:{...o}}),deleteModel:r=>n("DELETE",w("data-sources","models",r)),modelUsage:(r,o)=>n("GET",w("data-sources","models",r,"usage"),{signal:o}),sampleModel:(r,o,s)=>n("POST","/data-sources/models/sample",{body:{model:r,id:o},signal:s}),triggers:r=>n("GET","/data-sources/triggers",{signal:r}),trigger:(r,o)=>n("GET",w("data-sources","triggers",r),{signal:o}),createTrigger:r=>n("POST","/data-sources/triggers",{body:{...r}}),updateTrigger:(r,o)=>n("PUT",w("data-sources","triggers",r),{body:{...o}}),deleteTrigger:r=>n("DELETE",w("data-sources","triggers",r)),checkTrigger:r=>n("POST",w("data-sources","triggers",r,"check-now")),sourceAudit:(r,o,s,a)=>n("GET",`/data-sources/audit?type=${encodeURIComponent(r)}&id=${encodeURIComponent(o)}&limit=${s}`,{signal:a})}}var Xe=class{constructor(e){this.host=e;e.addController(this)}host;#e=null;ask(e){return this.#r(!1),new Promise(i=>{this.#e={options:e,resolve:i},this.host.requestUpdate()})}close(){this.#r(!1)}hostUpdated(){let e=this.#t();e!==null&&!e.open&&this.host.isConnected&&e.showModal()}hostDisconnected(){this.#r(!1)}render(){if(this.#e===null)return g;let{title:e,text:i,confirm:n,cancel:r}=this.#e.options;return m`<dialog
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
    </dialog>`}#t(){return this.host.renderRoot.querySelector("dialog[data-confirm-dialog]")}#n(e){e===this.#t()&&!e.open&&this.#r(!1)}#r(e){let i=this.#e;i!==null&&(this.#e=null,this.#t()?.close(),this.host.requestUpdate(),i.resolve(e))}};function Mi(t,e,i){return{title:t("workflow.delete.title",{name:e}),text:`${t("workflow.delete.text")}${i===0?"":` ${t(i===1?"workflow.delete.run":"workflow.delete.runs",{n:i})}`}`,confirm:t("workflow.delete"),cancel:t("action.cancel")}}function Oi(t,{code:e,details:i}){if(e==="stale")return t("workflow.delete.stale");let n=e==="not_deletable"?i.reason:null;if(n==="active")return t("workflow.delete.active");if(n==="not_ready")return t("workflow.delete.notReady");if(n==="open_instances"){let r=["running","failed"].filter(o=>Number(i[o])>0).map(o=>t(`workflow.delete.open.${o}`,{n:Number(i[o])}));return t("workflow.delete.open",{list:r.join(", ")})}if(n==="used"){let r=s=>i[s]??[],o=[...r("workflows").map(s=>t("workflow.delete.used.workflow",{id:String(s.definitionId),version:Number(s.version),step:String(s.step)})),...r("triggers").map(s=>t("workflow.delete.used.trigger",{name:String(s.name||s.id)})),...r("publications").map(s=>t("workflow.delete.used.publication",{name:s}))];return t("workflow.delete.used",{list:o.join(", ")})}return null}function Ii(t,e){return e?t.replace(/\{(\w+)\}/g,(i,n)=>n in e?String(e[n]):i):t}var ir=Symbol.for("@apollo29/workflow-elements"),nr=globalThis,pe=nr[ir]??={config:{},listeners:new Set};function rr(t){pe.config={...pe.config,...t};for(let e of[...pe.listeners])e()}function Ot(){return pe.config}function Wi(t){return pe.listeners.add(t),()=>pe.listeners.delete(t)}var Ni={"action.save":"Speichern","action.cancel":"Abbrechen","action.close":"Schliessen","action.delete":"L\xF6schen","action.undo":"R\xFCckg\xE4ngig","action.redo":"Wiederholen","action.retry":"Erneut versuchen","action.refresh":"Aktualisieren","action.add":"Hinzuf\xFCgen","action.open":"\xD6ffnen"};var Li={"approvals.title":"Meine Freigaben","approvals.empty":"Zurzeit wartet nichts auf eine Freigabe.","approvals.range":"{from}\u2013{to} von {total}","approvals.previous":"Vorherige","approvals.next":"N\xE4chste","approvals.pages":"Seiten","approvals.back":"Zur\xFCck zur Liste","approval.outdated":"Der Stand hat sich inzwischen ge\xE4ndert.","approval.subject":"Bezug","approval.level":"Stufe","approval.role":"Rolle","approval.requested":"Angefragt","approval.due":"Frist","approval.overdue":"\xDCberf\xE4llig","approval.state.open":"Offen","approval.state.approved":"Freigegeben","approval.state.rejected":"Abgelehnt","approval.state.skipped":"Entfallen","approval.fields":"Eingereichte Angaben","approval.noFields":"Es liegen keine Angaben vor.","approval.hidden":"Verborgen","approval.value.file":"Datei vorhanden","approval.value.fileOpen":"Datei \xF6ffnen","approval.value.complex":"Nicht darstellbar","approval.previous":"Fr\xFChere Entscheide","approval.decision":"Entscheid","approval.decidedBy":"{state} von {name}","approval.approve":"Freigeben","approval.reject":"Ablehnen","approval.blocked.submitter":"Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.other_level":"Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist daf\xFCr n\xF6tig.","approval.blocked.role":"Hier entscheidet nur, wer die Rolle \xAB{role}\xBB hat.","approval.blocked.not_open":"Diese Freigabe ist nicht mehr offen.","approval.blocked.unknown":"Hier ist kein Entscheid m\xF6glich.","approval.dialog.approve":"\xAB{title}\xBB freigeben?","approval.dialog.reject":"\xAB{title}\xBB ablehnen?","approval.dialog.rejectHint":"Der Ablauf endet damit.","approval.dialog.comment":"Kommentar (freiwillig)","approval.dialog.cancel":"Abbrechen","approval.dialog.sending":"Wird gespeichert \u2026","error.approval_denied":"Hier ist kein Entscheid m\xF6glich."};var Fi={"status.definition.active":"Aktiv","status.definition.draft":"Entwurf","status.definition.inactive":"Inaktiv","overview.activeVersion":"v{version} aktiv","overview.label":"Alle Workflows","overview.search":"Suche nach Name oder ID","overview.filter":"Filter nach Status","overview.filter.all":"Alle","overview.new":"+ Neuer Workflow","overview.col.preview":"Vorschau","overview.col.workflow":"Workflow","overview.col.version":"Version","overview.col.status":"Status","overview.col.steps":"Schritte","overview.col.runs":"Durchl\xE4ufe","overview.col.changed":"Ge\xE4ndert","overview.col.versions":"Versionen","overview.runs":"{running} laufend \xB7 {total} gesamt","overview.runs.none":"keine Durchl\xE4ufe","overview.runs.older":"{running} laufend auf v{version}","overview.steps.meta":"{n} Schritte \xB7 ge\xE4ndert {date}","overview.older":"{n} \xE4ltere","overview.older.long":"{n} \xE4ltere Versionen","overview.older.title":"\xC4ltere Versionen \xB7 \xF6ffnen schreibgesch\xFCtzt","overview.older.loading":"Versionen werden geladen \u2026","overview.archive":"Archiv","overview.version.view":"Ansehen","overview.version.runs.running":"{n} laufend","overview.version.runs.done":"{n} abgeschlossen","overview.version.changed":"ge\xE4ndert {date}","overview.version.remove":"Version v{version} entfernen","overview.version.removeLocked":"Version v{version} entfernen \u2013 gesperrt","overview.version.locked":"Gesperrt: {reason}","overview.version.current.active":"Neue Durchl\xE4ufe nutzen diese Version.","overview.version.current.inactive":"Diese Version schaltet den Workflow aus.","overview.version.referenced":"Ein abgeschlossener Durchlauf verweist noch darauf.","overview.version.referencedRunning":"Ein laufender Durchlauf verweist noch darauf.","overview.version.confirm.title":"Version v{version} entfernen?","overview.version.confirm.text":"Die Version {id} v{version} wird endg\xFCltig entfernt. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","overview.version.removed":"{id} v{version} entfernt.","workflow.delete":"Workflow l\xF6schen","workflow.delete.title":"\xAB{name}\xBB l\xF6schen?","workflow.delete.text":"Der Workflow wird mit allen Versionen gel\xF6scht. Das l\xE4sst sich nicht r\xFCckg\xE4ngig machen.","workflow.delete.run":"Sein Durchlauf bleibt samt Verlauf lesbar.","workflow.delete.runs":"Seine {n} Durchl\xE4ufe bleiben samt Verlauf lesbar.","workflow.delete.done":"\xAB{name}\xBB gel\xF6scht.","workflow.delete.stale":"Nicht gel\xF6scht: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","workflow.delete.active":"Nicht gel\xF6scht: Der Workflow ist aktiv. Bitte zuerst als \xABInaktiv\xBB speichern.","workflow.delete.open":"Nicht gel\xF6scht: Es gibt noch offene Durchl\xE4ufe: {list}.","workflow.delete.open.running":"{n} laufend oder wartend","workflow.delete.open.failed":"{n} fehlgeschlagen (fortsetzen oder abbrechen)","workflow.delete.notReady":"Nicht gel\xF6scht: Zuerst muss die Datenbank-Migration der neuen Version laufen (4.1.0-002).","workflow.delete.used":"Nicht gel\xF6scht: Der Workflow wird noch verwendet: {list}.","workflow.delete.used.workflow":"Workflow {id} v{version}, Schritt {step}","workflow.delete.used.trigger":"Trigger \xAB{name}\xBB","workflow.delete.used.publication":"Ver\xF6ffentlichung {name}","overview.thumb.alt":"{steps} Schritte, {branches} Verzweigung(en)","overview.thumb.altNone":"{steps} Schritte, keine Verzweigung","overview.empty":"Noch keine Workflows.","overview.noMatch":"Keine Workflows gefunden.","overview.footer":"{n} Workflows. Ein Klick auf eine Zeile \xF6ffnet den Editor mit der neuesten Version."};var Vi={"status.instance.running":"L\xE4uft","status.instance.waiting_event":"Wartet auf eine R\xFCckmeldung","status.instance.waiting_timer":"Wartet auf den n\xE4chsten Termin","status.instance.completed":"Abgeschlossen","status.instance.failed":"Fehlgeschlagen","status.instance.cancelled":"Abgebrochen","status.instance.rejected":"Abgelehnt","status.instance.waitingText.running":"L\xE4uft im Hintergrund \u2026","status.instance.waitingText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.waitingText.waiting_event":"Wartet auf eine R\xFCckmeldung von aussen \u2013 hier ist gerade nichts zu tun.","status.instance.waitingText.waiting_timer":"Wartet auf den n\xE4chsten Termin \u2013 es geht automatisch weiter.","status.instance.finishedText.completed":"Der Ablauf ist abgeschlossen.","status.instance.finishedText.failed":"Der Ablauf ist abgebrochen.","status.instance.finishedText.cancelled":"Der Ablauf wurde abgebrochen.","status.instance.finishedText.rejected":"Die Freigabe wurde abgelehnt.","runner.label":"Schritt","runner.loading":"Wird geladen \u2026","runner.interactive":"Bitte ausf\xFCllen","runner.waitingSub":"Wartet auf einen Unter-Ablauf \u2013 es geht automatisch weiter.","runner.waitingTasks":"Wartet auf Aufgaben \u2013 sind alle erledigt, geht es automatisch weiter.","runner.waitingApproval":"Wartet auf eine Freigabe \u2013 es geht danach automatisch weiter.","runner.refresh":"Aktualisieren","runner.retry":"Erneut versuchen","runner.back":"Ein Schritt zur\xFCck","runner.error":"Das hat nicht geklappt: {message}","runner.sending":"Wird gesendet \u2026","runner.stillRunning":"Das dauert l\xE4nger als erwartet. Sp\xE4ter nochmals nachsehen.","runner.sent.title":"Gespeichert","runner.sent.text":"Hier gibt es nichts mehr zu tun.","runner.yes":"Ja","runner.no":"Nein","runner.empty":"\u2014","runner.select.none":"\u2014 Bitte w\xE4hlen \u2014","runner.date.format":"JJJJ-MM-TT","runner.file.choose":"Datei w\xE4hlen","runner.file.checking":"Wird gepr\xFCft \u2026","runner.file.done":"Hochgeladen: {name}","runner.file.stored":"Bereits hochgeladen.","runner.file.unavailable":"Datei-Upload nur \xFCber die Seite der Anwendung.","runner.file.failed":"Der Upload hat nicht geklappt. Bitte nochmals versuchen.","error.network":"Der Server ist nicht erreichbar. Bitte die Verbindung pr\xFCfen.","error.unauthorized":"Bitte anmelden.","error.forbidden":"Daf\xFCr fehlt das Recht.","error.session_expired":"Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.","error.not_found":"Nicht gefunden.","error.internal_error":"Auf dem Server ist ein Fehler aufgetreten.","error.unknown":"Etwas hat nicht geklappt.","error.fieldsTitle":"Bitte die markierten Angaben pr\xFCfen."};var et={...Ni,...Vi,...Fi,...Li,"state.discarded":"Der Zugang zur API hat gewechselt. Die ungespeicherten \xC4nderungen geh\xF6rten zum vorigen und sind verworfen.","overview.count":"{n} Workflows."};var tt=class extends q{static properties={apiBase:{attribute:"api-base"},config:{attribute:!1}};#e=null;#t=null;#n=!1;#r=!1;constructor(){super(),this.apiBase=null,this.config=null}get dirty(){return!1}get entered(){return this.dirty}forget(){}restartsOn(e){return e.has("apiBase")||e.has("config")}connectedCallback(){super.connectedCallback(),this.#e=Wi(()=>{this.loaded||this.start(),this.requestUpdate()}),this.hasUpdated&&this.start()}disconnectedCallback(){super.disconnectedCallback(),this.#e?.(),this.#e=null,this.stop()}willUpdate(e){this.isConnected&&this.restartsOn(e)&&(this.#r=this.entered,this.start(),this.#r=!1)}get settings(){return{...Ot(),...this.config}}connect(){let e=this.settings,i=this.apiBase??e.apiBase,{api:n}=e;if(n===void 0&&i===void 0)return null;let r=this.#t;return this.#t={api:n,base:i},r!==null&&(r.api!==n||r.base!==i)&&(this.#n||=this.#r||this.entered,this.forget(),this.requestUpdate()),n===void 0?Ci(i,e):n}renderDiscarded(){return this.#n?m`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t("state.discarded")}</span>
          <button
            type="button"
            part="button"
            @click=${()=>{this.#n=!1,this.requestUpdate(),this.moveFocus("h2")}}
          >
            ${this.t("action.close")}
          </button>
        </div>`:g}get catalog(){return et}t(e,i){let r={...this.catalog,...Ot().messages,...this.config?.messages}[e];return r?Ii(r,i):e}errorText(e){let i=`error.${e.code}`,n=this.t(i);return n!==i?n:e.message||this.t("error.unknown")}moveFocus(...e){this.updateComplete.then(()=>{let i=document.activeElement,n=i===null||i===document.body;for(let r=this;r!==null&&!n;){n=r===i;let o=r.getRootNode();r=o instanceof ShadowRoot?o.host:null}n&&e.map(o=>this.renderRoot.querySelector(o)).find(o=>o!==null)?.focus({preventScroll:!0})})}renderBanner(e,i){return e===null?g:m`<div class="banner" part="banner" role="alert">
          <span>${this.t("runner.error",{message:e})}</span>
          ${i===null?g:m`<button type="button" part="button" @click=${()=>{i()}}>
                  ${this.t("runner.retry")}
                </button>`}
        </div>`}emit(e,i){this.dispatchEvent(new CustomEvent(e,{detail:i,bubbles:!0,composed:!0}))}dateTime(e){return this.#l(e,{dateStyle:"medium",timeStyle:"short"})}day(e){return this.#l(e,{dateStyle:"medium"})}calendarDay(e){return this.#l(e,{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"})}#l(e,i){let n=e===null?null:new Date(e);if(n===null||Number.isNaN(n.getTime()))return e??"";try{return new Intl.DateTimeFormat(this.settings.locale??"de-CH",i).format(n)}catch{return new Intl.DateTimeFormat("de-CH",i).format(n)}}};var ji=H`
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
`;var Bi=H`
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
`,Hi=H`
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
`;var it=class{constructor(e,i){this.host=e;this.options=i;e.addController(this)}host;options;#e=null;asking=!1;#t=new Set;hostConnected(){document.addEventListener("turbo:before-visit",this.#n)}hostDisconnected(){document.removeEventListener("turbo:before-visit",this.#n),window.removeEventListener("beforeunload",It)}hostUpdated(){this.host.dirty&&this.host.isConnected?window.addEventListener("beforeunload",It):window.removeEventListener("beforeunload",It)}save(e){if(this.#e!==null)return this.#e.then(n=>n&&!this.host.dirty);let i=e().finally(()=>this.#e=null);return this.#e=i,this.track(i)}track(e){return this.#t.add(e),e.finally(()=>this.#t.delete(e)),e}async mayDiscard(){if(this.#t.size>0&&(await Promise.allSettled(this.#t),!this.host.isConnected))return!1;if(!this.host.dirty)return!0;this.asking=!0;try{return await this.options.ask()}finally{this.asking=!1}}#n=e=>{if(e.defaultPrevented||!this.host.dirty)return;e.preventDefault();let{url:i}=e.detail;this.mayDiscard().then(n=>{if(n){this.options.discard();let{Turbo:r}=globalThis;r?r.visit(i):location.assign(i)}})}};function It(t){t.preventDefault(),t.returnValue=""}function nt(t){let e=t*56;return{height:e,mid:e/2,ys:Array.from({length:t},(i,n)=>56/2+56*n)}}function qi(t){let{mid:e,ys:i}=nt(t);return i.map(n=>n===e?`M0 ${e}H56`:`M0 ${e}h8C28 ${e} 28 ${n} 48 ${n}h8`)}function Ui(t){let{mid:e,ys:i}=nt(t);return[...i.map(r=>r===e?`M0 ${e}H50`:`M0 ${r}h8C28 ${r} 28 ${e} 48 ${e}h2`),`M45 ${e-4.5} 50 ${e}l-5 4.5`]}var zi=(t,e)=>D`<ellipse cx=${t} cy="3.8" rx=${e} ry="1.9" />`,or={automatic:D`<path d="M9 1.5 3.5 9H8l-1 5.5L12.5 7H8z" />`,interactive:D`<rect x="2.5" y="2" width="11" height="12" rx="1.5" /><path d="M5 5.5h6M5 8h6M5 10.5h3.5" />`,timer:D`<circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2.3 1.5" />`,approval:D`<circle cx="8" cy="8" r="6" /><path d="m5.2 8.2 2 2 3.6-4.2" />`,tasks:D`<path d="m2 4 1.2 1.2L5.5 3M2 8.5l1.2 1.2 2.3-2.2M2 13l1.2 1.2L5.5 12M8 4.2h6M8 8.7h6M8 13.2h6" />`,workflow:D`<circle cx="3.8" cy="8" r="2.2" /><circle cx="12.2" cy="8" r="2.2" /><path d="M6 8h4" />`,"data-check":D`${zi(8,5)}<path d="M3 3.8v8.4c0 1 2.2 1.9 5 1.9s5-.9 5-1.9V3.8M3 8c0 1 2.2 1.9 5 1.9s5-.9 5-1.9" />`,"data-write":D`${zi(9.5,4.5)}<path d="M5 3.8v8.4c0 1 2 1.8 4.5 1.8s4.5-.8 4.5-1.8V3.8M1 9h5.5M4.5 7l2 2-2 2" />`,"api-call":D`<path d="M5.5 4 2 8l3.5 4M10.5 4 14 8l-3.5 4M9 3 7 13" />`,"otp-request":D`<rect x="1.5" y="3.5" width="13" height="9" rx="1.5" /><path d="m2 4.5 6 4.5 6-4.5" />`,"otp-verify":D`<path d="M8 1.5 13 3.5v4c0 3.2-2.2 5.6-5 7-2.8-1.4-5-3.8-5-7v-4z" /><path d="m5.6 8 1.7 1.7L10.6 6.3" />`},fe=t=>m`<svg class="icon" viewBox="0 0 16 16" aria-hidden="true">${or[t]}</svg>`;function Wt(t){return t.activeVersion===void 0?t.status==="active"?t.version:null:t.activeVersion}function Te(t){return t?.activeInputs??t?.structure?.inputs}function K(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var he={definition:["id","name","startStep","inputs","steps","version"],input:["name","label","required","beispiel"],step:["type","action","config","actionOn","ui","delaySeconds","until","role","dueDays","transitions"],ui:["title","description","fields","template","templateId","back","public","showSensitive","events","eventLabels"],field:["name","label","type","handler","required","sensitive","options"],transition:["to","event","when","label","skipRequired"]};function me(t,e){let i=Object.entries(t).filter(([n])=>!e.includes(n));return i.length>0?Object.fromEntries(i):void 0}function ge(t,e){return e===void 0?t:{...t,...e,...t}}function rt(t){return Array.isArray(t)?t:[]}function x(t,e=""){return typeof t=="string"?t:e}function sr(t){return rt(t).filter(e=>typeof e=="string").map(e=>e.trim()).filter(e=>e!=="")}function Lt(){return{field:"",op:"==",value:""}}function ar(t){let e=t.trim(),i=e.toLowerCase();return i==="true"||i==="ja"||i==="wahr"?"true":i==="false"||i==="nein"||i==="falsch"?"false":/^-?\d+(\.\d+)?$/.test(e)?e:`'${e.replace(/'/g,"\\'")}'`}function be(t){return t.field.trim()===""?"true":`context['${t.field}'] ${t.op} ${ar(t.value)}`}function lr(t){let e=/^context\['([^']+)'\]\s*(==|!=|>=|<=|>|<)\s*('(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)$/.exec(t.trim());if(!e)return null;let i=e[1],n=e[2],r=e[3].trim(),o=/^'(.*)'$/.exec(r),s=o?o[1].replace(/\\'/g,"'"):r;return{field:i,op:n,value:s}}function Ft(t){let e=lr(t);return e!==null&&be(e)===t.trim()?e:Lt()}function dr(t,e){let i=x(t.when,"true")||"true",n=Ft(i),r=t.event,o=typeof r=="string"?r:null,s=me(t,he.transition);return{to:x(t.to),event:o,mode:i.trim()==="true"?"else":n.field!==""?"assistant":"raw",condition:n,raw:i,label:x(t.label)||(o!==null?x(e[o]):""),...t.skipRequired===!0&&o!==null?{skipRequired:!0}:{},...s?{extra:s}:{}}}function cr(t,e){let i=x(e.type,"automatic"),n=K(e.ui),r=e.delaySeconds,o=e.action,s=e.actionOn,a=e.role,d=e.dueDays,u=e.until,c=me(e,he.step),l=me(n,he.ui),h=i==="automatic"||i==="timer";return{name:t,type:i,action:typeof o=="string"?o:null,config:K(e.config),title:x(n.title),description:x(n.description),fields:rt(n.fields).map(p=>{let f=K(p),b=x(f.type,"text"),v={name:x(f.name),label:x(f.label,x(f.name)),type:b},y=x(f.handler);b==="file"&&y!==""&&(v.handler=y),f.required===!0&&b!=="display"&&(v.required=!0),f.sensitive===!0&&(v.sensitive=!0),f.options!==void 0&&(v.options=f.options);let k=me(f,he.field);return k&&(v.extra=k),v}),pageTemplateId:x(n.template)||x(n.templateId),backAllowed:n.back===!0,sensitiveKeys:sr(n.showSensitive),publicVisible:typeof n.public=="boolean"?n.public:null,delaySeconds:typeof r=="number"?r:null,actionOn:Array.isArray(s)?s.filter(p=>typeof p=="string"):null,...i==="approval"&&typeof a=="string"?{role:a}:{},...i==="approval"&&typeof d=="number"?{dueDays:d}:{},...i==="timer"&&typeof u=="string"?{until:u}:{},...h&&Object.keys(n).length>0?{keepUi:!0}:{},...l?{uiExtra:l}:{},...c?{extra:c}:{},transitions:rt(e.transitions).map(p=>dr(K(p),K(n.eventLabels)))}}function ot(t){let e=x(t.id),i=me(t,he.definition);return{id:e,name:x(t.name,e),startStep:x(t.startStep),...i?{extra:i}:{},inputs:rt(t.inputs).map(n=>{let r=K(n),o=x(r.name),s=me(r,he.input);return{name:o,label:x(r.label,o),required:r.required===!0,beispiel:x(r.beispiel),...s?{extra:s}:{}}}),steps:Object.entries(K(t.steps)).map(([n,r])=>cr(n,K(r)))}}function ur(t,e){let i=t.mode==="raw"?t.raw.trim()||"true":be(t.condition),n={to:t.to};return e&&t.event!==null&&t.event!==""&&(n.event=t.event),i!=="true"&&(n.when=i),e&&t.label.trim()!==""&&(n.label=t.label.trim()),e&&t.skipRequired===!0&&t.event!==null&&t.event!==""&&(n.skipRequired=!0),ge(n,t.extra)}function Gi(t){let e={name:t.name,label:t.label,type:t.type};return t.type==="file"&&(t.handler??"")!==""&&(e.handler=t.handler),t.required===!0&&t.type!=="display"&&(e.required=!0),t.sensitive===!0&&(e.sensitive=!0),t.options!==void 0&&(e.options=t.options),ge(e,t.extra)}function Ki(t){return{...t.title!==""?{title:t.title}:{},...t.description!==""?{description:t.description}:{},...t.fields.length>0?{fields:t.fields.map(Gi)}:{},...t.pageTemplateId!==""?{template:t.pageTemplateId}:{},...t.backAllowed?{back:!0}:{},...t.publicVisible!==null?{public:t.publicVisible}:{},...t.sensitiveKeys.length>0?{showSensitive:[...t.sensitiveKeys]}:{}}}function pr(t){let e={type:t.type},i={};return(t.type==="automatic"||t.type==="interactive")&&t.action&&(e.action=t.action,Object.keys(t.config).length>0&&(e.config=t.config),t.type==="interactive"&&t.actionOn!==null&&(e.actionOn=t.actionOn)),t.type==="approval"?(t.role!==void 0&&(e.role=t.role),t.dueDays!==void 0&&(e.dueDays=t.dueDays),i=Ki(t)):t.type==="interactive"?(i={title:t.title,description:t.description,fields:t.fields.map(Gi)},t.pageTemplateId&&(i.template=t.pageTemplateId),t.backAllowed&&(i.back=!0),t.publicVisible!==null&&(i.public=t.publicVisible),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])):t.keepUi===!0||t.type==="tasks"?i=Ki(t):t.publicVisible!==null&&(i={public:t.publicVisible},t.title!==""&&(i.title=t.title),t.description!==""&&(i.description=t.description),t.pageTemplateId!==""&&(i.template=t.pageTemplateId),t.sensitiveKeys.length>0&&(i.showSensitive=[...t.sensitiveKeys])),i=ge(i,t.uiExtra),Object.keys(i).length>0&&(e.ui=i),t.type==="timer"&&(t.delaySeconds!==null&&(e.delaySeconds=t.delaySeconds),t.until!==void 0&&(e.until=t.until)),e.transitions=t.transitions.map(n=>ur(n,t.type==="interactive")),ge(e,t.extra)}function G(t){let e={};for(let r of t.steps)e[r.name]=pr(r);let i={id:t.id,name:t.name,startStep:t.startStep,steps:e},n=t.inputs.filter(r=>r.name.trim()!=="").map(r=>ge({name:r.name.trim(),label:r.label.trim()||r.name.trim(),required:r.required,beispiel:r.beispiel.trim()},r.extra));return n.length>0&&(i.inputs=n),ge(i,t.extra)}function Ji(t,e){let i=t.steps[e];if(i===void 0)return t;let n=t.steps.filter((a,d)=>d!==e),r=new Set(n.map(a=>a.name)),o=fr(i,r),s=n.map(a=>({...a,transitions:a.transitions.map(d=>d.to===i.name&&o!==null?{...d,to:o}:d).filter(d=>r.has(d.to)&&d.to!==a.name)}));return{...t,steps:s,startStep:t.startStep===i.name?o??s[0]?.name??"":t.startStep}}function fr(t,e){let i=new Set(t.transitions.map(n=>n.to).filter(n=>e.has(n)));return i.size===1?[...i][0]:null}function Vt(t){let e=new Set(t.steps.map(s=>s.name)),i=new Map(t.steps.map(s=>[s.name,s])),n=[],r=new Set,o=t.startStep&&e.has(t.startStep)?[t.startStep]:[];for(;o.length>0;){let s=o.shift();if(!r.has(s)){r.add(s),n.push(s);for(let a of i.get(s)?.transitions??[])e.has(a.to)&&!r.has(a.to)&&o.push(a.to)}}for(let s of t.steps)r.has(s.name)||n.push(s.name);return n}function Zi(t){let e=new Set(t.steps.map(c=>c.name)),i=new Map(t.steps.map(c=>[c.name,c])),n=c=>(i.get(c)?.transitions??[]).filter(l=>e.has(l.to)),r=c=>{let l=new Map,h=[[c,0]];for(;h.length>0;){let[p,f]=h.shift();if(!l.has(p)){l.set(p,f);for(let b of n(p))h.push([b.to,f+1])}}return l},o=(c,l)=>{if(c.length===0)return null;let h=c.map(r),p=null,f=Number.POSITIVE_INFINITY;for(let b of h[0].keys()){if(b===l||!h.every(y=>y.has(b)))continue;let v=Math.max(...h.map(y=>y.get(b)));v<f&&(f=v,p=b)}return p},s=(c,l)=>{let h=[],p=new Set,f=c;for(;f!==null&&e.has(f)&&f!==l&&!p.has(f);){p.add(f),h.push(f);let b=n(f);if(b.length!==1)break;f=b[0].to}return h},a=[],d=new Set,u=t.startStep&&e.has(t.startStep)?t.startStep:null;for(;u!==null&&!d.has(u);){d.add(u);let c=n(u);if(c.length<2){a.push({kind:"step",name:u}),u=c.length===1?c[0].to:null;continue}let l=o(c.map(p=>p.to),u),h=c.map(p=>({condition:hr(p),isElse:Nt(p),button:Nt(p)&&p.event?p.label.trim()||p.event:null,steps:s(p.to,l)}));for(let p of h)for(let f of p.steps)d.add(f);if(a.push({kind:"fork",from:u,lanes:h,merge:l}),l===null){u=null;continue}if(n(l).length>=2){u=l;continue}d.add(l),u=n(l)[0]?.to??null}for(let c of t.steps)d.has(c.name)||a.push({kind:"step",name:c.name});return a}function Nt(t){if(t.mode==="raw"){let e=t.raw.trim();return e===""||e==="true"}return t.condition.field.trim()===""}function hr(t){return Nt(t)?"":t.mode==="raw"?t.raw.trim():be(t.condition)}function _e(t,e){return{name:t,type:e,action:null,config:{},title:e==="interactive"?t:"",description:"",fields:[],pageTemplateId:"",backAllowed:!1,publicVisible:null,sensitiveKeys:[],delaySeconds:e==="timer"?3600:null,actionOn:null,transitions:[]}}function Yi(){return{id:"",name:"",startStep:"",inputs:[],steps:[]}}var Qi={automatic:null,interactive:null,timer:null,workflow:"start_workflow","data-check":"check_data","data-write":"write_data","api-call":"api_call","otp-request":"otp_request","otp-verify":"otp_verify"},Xi=["start_workflow","check_data","write_data","api_call","otp_request","otp_verify"];function en(t){let e=Qi[t];return t==="otp-request"?["otp_request","otp_verify"]:e===null?[]:[e]}var O={identifierField:"otpIdentifier",codeField:"otpCode",sendEvent:"senden",confirmEvent:"bestaetigen",renewEvent:"neu"};function re(t){return Ri(t)}var mr=/^[A-Za-z0-9_][A-Za-z0-9_-]*$/;function Bt(t,e,i){let n=i.trim();return n===""?"empty":mr.test(n)?n!==e&&t.steps.some(r=>r.name===n)?"duplicate":null:"invalid"}function st(t){let e=new Set(t.steps.map(n=>n.name)),i=1;for(;e.has(`schritt_${i}`);)i++;return`schritt_${i}`}function at(t,e){return{..._e(t,e==="interactive"||e==="timer"||e==="otp-request"||e==="otp-verify"?e==="timer"?"timer":"interactive":"automatic"),action:Qi[e]}}function jt(t,e,i){return{to:t,event:e,label:i,mode:"else",condition:Lt(),raw:"true"}}function gr(t,e,i){return[{...at(t,"otp-request"),title:i.requestTitle,description:i.requestDescription,fields:[{name:O.identifierField,label:i.identifierLabel,type:"text"}],actionOn:[O.sendEvent],transitions:[jt(e,O.sendEvent,i.sendLabel)]},{...at(e,"otp-verify"),title:i.verifyTitle,description:i.verifyDescription,fields:[{name:O.codeField,label:i.codeLabel,type:"text"}],actionOn:[O.confirmEvent],transitions:[jt("",O.confirmEvent,i.confirmLabel),jt(t,O.renewEvent,i.renewLabel)]}]}function tn(t,e,i){let n=st(t),r;if(e==="otp-request"||e==="otp-verify"){if(i===void 0)throw new Error("F\xFCr den Best\xE4tigungscode fehlen die Vorgabetexte.");let o=st({...t,steps:[...t.steps,_e(n,"interactive")]});r=gr(n,o,i)}else r=[at(n,e)];return{name:n,model:{...t,steps:[...t.steps,...r],startStep:t.startStep===""||!t.steps.some(o=>o.name===t.startStep)?n:t.startStep}}}function nn(t,e,i){let n=i.trim();return n===e||Bt(t,e,n)!==null?t:{...t,startStep:t.startStep===e?n:t.startStep,steps:t.steps.map(r=>({...r,name:r.name===e?n:r.name,transitions:r.transitions.map(o=>o.to===e?{...o,to:n}:o)}))}}function rn(t,e,i){return Ht(t,e,n=>{if(re(n)===i)return n;let r=at(n.name,i),{role:o,dueDays:s,until:a,keepUi:d,...u}=n;return{...u,...d===!0&&r.type!=="interactive"?{keepUi:d}:{},type:r.type,action:r.action,config:{},actionOn:null,title:n.title||r.title,delaySeconds:r.type==="timer"?n.delaySeconds??r.delaySeconds:null}})}function on(t,e){let{until:i,...n}=t;return{...n,delaySeconds:e}}function Ht(t,e,i){return{...t,steps:t.steps.map(n=>n.name===e?i(n):n)}}function Pe(t,e){return typeof t=="string"&&t.trim()!==""?t.trim():e}function lt(t,e){let i=[],n=new Set,r=(o,s)=>{o!==""&&!n.has(o)&&(n.add(o),i.push({name:o,origin:s}))};for(let o of t.inputs)r(o.name.trim(),{kind:"input"});for(let o of t.steps){let s={step:o.name};switch(re(o)){case"data-check":{let a=Pe(o.config.as,"checkedValue");r(a,{kind:"data-check",...s}),r(`${a}Found`,{kind:"data-check",...s});let d=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of d)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"data-check",...s});break}case"data-write":{let a=Pe(o.config.as,"written");r(a,{kind:"data-write",...s}),r(`${a}Count`,{kind:"data-write",...s});break}case"api-call":{let a=Pe(o.config.as,"api");r(`${a}Status`,{kind:"api-call",...s}),r(`${a}Ok`,{kind:"api-call",...s});let d=Pe(o.config.endpoint,"");for(let u of d&&e?.(d)?.responseFields||[])r(`${a}_${u.name}`,{kind:"api-call",...s});break}case"workflow":r("startedWorkflow",{kind:"workflow",...s}),r("subWorkflow",{kind:"workflow",...s});break;case"otp-request":r("otpRequested",{kind:"otp",...s});break;case"otp-verify":{let a=Pe(o.config.as,"bestaetigt");r(a,{kind:"otp",...s}),r(`${a}Verified`,{kind:"otp",...s});let d=Array.isArray(o.config.fields)?o.config.fields:[];for(let u of d)typeof u=="string"&&u!==""&&r(`${a}_${u}`,{kind:"otp",...s});break}case"interactive":for(let a of o.fields)a.type!=="display"&&r(a.name.trim(),{kind:"field",...s});break}}return i}function br(t){return t.isElse?t.button!==null?{kind:"button",text:t.button}:{kind:"else",text:""}:{kind:"condition",text:t.condition}}function yr(t){let e=new Map(t.steps.map(r=>[r.name,r])),i=new Set,n=e.has(t.startStep)?[t.startStep]:[];for(;n.length>0;){let r=n.shift();if(!i.has(r)){i.add(r);for(let o of e.get(r)?.transitions??[])e.has(o.to)&&n.push(o.to)}}return i}function sn(t){let e=Zi(t),i=yr(t),n=[],r=[],o=[],s=null,a=()=>{o.length>0&&(n.push({kind:"chain",steps:o}),o=[])};for(let d of e){if(d.kind==="step"){i.has(d.name)?s?s.tail.push(d.name):o.push(d.name):r.push(d.name);continue}if(s){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail,continues:s.tail.length===0})}let u=s?s.tail.at(-1)??null:o.pop()??null;if(s&&s.tail.length>0){let c=n[s.index];c?.kind==="fork"&&(n[s.index]={...c,tail:s.tail.slice(0,-1),continues:!0})}a(),n.push({kind:"fork",prev:u,from:d.from,lanes:d.lanes.map(c=>({label:br(c),steps:c.steps})),merge:d.merge,tail:[],continues:!1}),s={tail:[],index:n.length-1}}if(s){let d=n[s.index];d?.kind==="fork"&&(n[s.index]={...d,tail:s.tail})}return a(),r.length>0&&n.push({kind:"unreachable",steps:r}),n}function dt(t){return Array.isArray(t)?t.flatMap(e=>typeof e=="string"?[{value:e,label:e}]:e!==null&&typeof e=="object"&&!Array.isArray(e)?[e]:[]):t!==null&&typeof t=="object"?Object.entries(t).flatMap(([e,i])=>typeof i=="string"?[{value:e,label:i}]:[]):[]}function De(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function ct(t,e){let i=De(t[e]?.value);return i.trim()===""?"option_empty":t.slice(0,e).some(n=>De(n.value)===i)?"option_duplicate":null}var vr=/^\s*\{\{\s*([\w.]+)\s*\}\}\s*$/;function A(t){return typeof t=="object"&&t!==null&&!Array.isArray(t)}function ut(t){if(!t||t.trim()==="")return null;try{let e=JSON.parse(t);return A(e)?e:null}catch{return null}}function wr(t,e){if(!e.startsWith("#/"))return null;let i=t;for(let n of e.slice(2).split("/")){let r=decodeURIComponent(n).replace(/~1/g,"/").replace(/~0/g,"~");if(!A(i)||!(r in i))return null;i=i[r]}return A(i)?i:null}function ln(t,e,i=0){let n=e.$ref;if(typeof n!="string"||i>16)return e;let r=wr(t,n);return r?ln(t,r,i+1):e}function kr(t){let e=t.type,i=Array.isArray(e)?e:[e];for(let n of i)if(n==="string"||n==="number"||n==="integer"||n==="boolean"||n==="object"||n==="array")return n;return A(t.properties)?"object":A(t.items)?"array":"any"}function qt(t,e){let i=t[e];return typeof i=="string"&&i.trim()!==""?i:null}function Ut(t,e,i){let n=ln(t,e),r=kr(n),o=Array.isArray(n.required)?n.required.filter(a=>typeof a=="string"):[],s=A(n.properties)?n.properties:{};return{type:r,title:qt(n,"title"),description:qt(n,"description"),format:qt(n,"format"),enumValues:Array.isArray(n.enum)?n.enum:null,properties:i>=16?[]:Object.entries(s).filter(a=>A(a[1])).map(([a,d])=>({name:a,required:o.includes(a),node:Ut(t,d,i+1)})),items:r==="array"&&A(n.items)&&i<16?Ut(t,n.items,i+1):null}}function pt(t){return Ut(t,t,0)}function ye(t,e){return!A(t)||Object.keys(t).length!==1||!("value"in t)?!1:!e||e.type!=="object"||!e.properties.some(i=>i.name==="value")}function Re(t){return A(t)&&"each"in t}function Ce(t){return A(t)&&Array.isArray(t.items)}function dn(t){return typeof t=="string"?vr.exec(t)?.[1]??null:null}function $r(t){return t==null?!1:typeof t=="string"?t.trim()!=="":ye(t)?t.value!==null&&t.value!=="":Re(t)?typeof t.each=="string"&&t.each.trim()!=="":Ce(t)?t.items.length>0:A(t)?Object.keys(t).length>0:!0}function Me(t,e,i=""){let n=[];for(let r of t.properties){if(!r.required)continue;let o=e[r.name];r.node.type==="object"&&A(o)&&!ye(o,r.node)?n.push(...Me(r.node,o,`${i}${r.name}.`)):$r(o)||n.push(i+r.name)}return n}function Oe(t,e,i=""){let n=[];for(let[r,o]of Object.entries(e)){let s=t.properties.find(a=>a.name===r);s?s.node.type==="object"&&A(o)&&!ye(o,s.node)&&n.push(...Oe(s.node,o,`${i}${r}.`)):n.push(i+r)}return n}var j=Symbol("omit");function an(t,e){if(typeof t!="string"||/\{\{/.test(t))return t;let i=t.trim();switch(e.type){case"integer":return/^-?\d+$/.test(i)?Number(i):t;case"number":return i!==""&&!Number.isNaN(Number(i))?Number(i):t;case"boolean":{let n=i.toLowerCase();return["1","true","ja","yes","on"].includes(n)?!0:["0","false","nein","no","off"].includes(n)?!1:t}default:return t}}function zt(t,e,i){if(e==null)return j;if(ye(e,t)){let r=e.value;return r===null||typeof r=="string"&&r.trim()===""?j:an(r,t)}if(typeof e=="string")return e.trim()===""?j:an(e,t);if(typeof e=="number"||typeof e=="boolean")return e;if(t.type==="array"){let r=t.items??Sr(),o=Re(e)?[e.item]:Ce(e)?e.items:null;if(o===null)return j;let s=o.map(a=>zt(r,a,!1)).filter(a=>a!==j);return s.length===0&&!i?j:s}if(!A(e))return j;let n={};for(let r of t.properties){let o=zt(r.node,e[r.name],r.required);o!==j&&(n[r.name]=o)}return Object.keys(n).length===0&&!i?j:n}function Sr(){return{type:"any",title:null,description:null,format:null,enumValues:null,properties:[],items:null}}function cn(t,e){let i=zt(t,e,!0);return A(i)?i:{}}function Ie(t,e){let i=t;for(let n of e)typeof n=="number"?i=Array.isArray(i)?i[n]:void 0:i=A(i)?i[n]:void 0;return i}function Er(t){return t===void 0||typeof t=="string"&&t.trim()===""||A(t)&&Object.keys(t).length===0}function un(t,e,i){let n=Kt(t,e,i);return A(n)?n:{}}function Kt(t,e,i){if(e.length===0)return Er(i)?void 0:i;let[n,...r]=e;if(typeof n=="number"){let a=Array.isArray(t)?[...t]:[];for(;a.length<n;)a.push({});let d=Kt(a[n],r,i);return a[n]=d===void 0?{}:d,a}let o=A(t)?{...t}:{},s=Kt(o[n],r,i);return s===void 0?delete o[n]:o[n]=s,Object.keys(o).length===0?void 0:o}var Gt={key:64,title:255,role:64},xr=365;function We(t){let e=t.extra?.tasks;return Array.isArray(e)?e.filter(i=>i!==null&&typeof i=="object"&&!Array.isArray(i)):[]}function ft(t,e){return{...t,extra:{...t.extra,tasks:e}}}var N=t=>typeof t=="string"?t:"";function Jt(t,e){let i=t.toLowerCase().replace(/[äöüß]/g,r=>({\u00E4:"ae",\u00F6:"oe",\u00FC:"ue",\u00DF:"ss"})[r]??r).normalize("NFD").replace(/\p{M}/gu,"").replace(/[^a-z0-9]+/g,"_").replace(/^_|_$/g,"").slice(0,Gt.key)||"aufgabe",n=i;for(let r=2;e.includes(n);r++){let o=`_${r}`;n=i.slice(0,Gt.key-o.length)+o}return n}function pn(t,e){let i=t[e]??{},n={};for(let o of["key","title","role"]){let s=N(i[o]).trim();s===""?n[o]="empty":[...s].length>Gt[o]?n[o]="long":o==="title"&&s.includes("{{")?n[o]="placeholder":o==="key"&&t.slice(0,e).some(a=>N(a.key).trim()===s)&&(n[o]="duplicate")}let r=i.dueDays;return typeof r=="number"&&(r<0||r>xr)&&(n.dueDays="range"),n}function fn(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}function Zt(t,e){return e!=null&&e!==""&&!(t??[]).some(i=>i.value===String(e))}function Ar(t,e,i){if(!i.endpoint)return[];let n=ve(e.endpoint),r=n===""?void 0:i.endpoint(n);if(!r)return[{code:"api_endpoint_missing",step:t,severity:"error"}];let o=[],s=fn(e.params);(r.pathParams??[]).some(d=>ve(s[d])==="")&&o.push({code:"api_param_missing",step:t,severity:"error"});let a=ut(r.requestSchema);if(a){let d=pt(a),u=fn(e.payload);Me(d,u).length>0&&o.push({code:"api_required_unmapped",step:t,severity:"error"}),Oe(d,u).length>0&&o.push({code:"api_unknown_field",step:t,severity:"hint"})}return o}function Yt(t){let e=t.inputs,i={};if(e!==null&&typeof e=="object"&&!Array.isArray(e))for(let[n,r]of Object.entries(e))typeof r=="string"&&r.trim()!==""&&(i[n]=r);return i}function hn(t,e){let i=[],n=new Set(t.steps.map(s=>s.name)),r=null,o=()=>r??=new Set(lt(t).map(s=>s.name));t.id.trim()===""&&i.push({code:"id_missing",step:null,severity:"error"}),t.steps.length>0&&!n.has(t.startStep)&&i.push({code:"start_step_missing",step:null,severity:"error"});for(let s of t.steps){s.transitions.forEach((u,c)=>{n.has(u.to)||i.push({code:"target_unknown",step:s.name,transition:c,severity:"error"})});let a=re(s);if(a==="otp-request"&&(ve(s.config.entity)===""?i.push({code:"otp_table_missing",step:s.name,severity:"error"}):(ve(s.config.field)===""||ve(s.config.emailField)==="")&&i.push({code:"otp_field_missing",step:s.name,severity:"error"})),a==="otp-verify"&&!t.steps.some(u=>u.action==="otp_request")&&i.push({code:"otp_request_missing",step:s.name,severity:"error"}),a==="workflow"&&e.startInputs){let u=ve(s.config.workflowId),c=Yt(s.config),l=o();u!==""&&e.startInputs(u).some(h=>h.required&&c[h.name]===void 0&&!l.has(h.name))&&i.push({code:"workflow_input_missing",step:s.name,severity:"error"})}a==="api-call"&&e.hasAction("api_call")&&i.push(...Ar(s.name,s.config,e)),(s.type==="approval"?[s.role??""]:s.type==="tasks"?We(s).map(u=>N(u.role)):[]).some(u=>u!==""&&e.hasRole?.(u)===!1)&&i.push({code:"role_unknown",step:s.name,severity:"hint"}),s.type==="interactive"?(s.action&&!e.hasAction(s.action)&&i.push({code:"action_unknown",step:s.name,severity:"error"}),s.transitions.length>0&&!s.transitions.some(u=>(u.event??"")!=="")&&i.push({code:"interactive_without_event",step:s.name,severity:"error"}),s.fields.forEach((u,c)=>{if(u.type==="file"&&(u.handler??"")===""&&i.push({code:"file_without_handler",step:s.name,field:c,severity:"hint"}),u.type==="select"){let l=dt(u.options),h=l.map((f,b)=>ct(l,b)),p=new Set(h.filter(f=>f!==null));for(let f of h.includes(null)?p:[...p,"options_missing"])i.push({code:f,step:s.name,field:c,severity:"hint"})}})):s.type==="automatic"&&(s.action===null||s.action===""?s.transitions.length>0&&i.push({code:"action_missing",step:s.name,severity:"error"}):e.hasAction(s.action)?e.actionFields?.(s.action).some(u=>u.type==="select"&&Zt(u.options,s.config[u.name]))&&i.push({code:"choice_unknown",step:s.name,severity:"hint"}):i.push({code:"action_unknown",step:s.name,severity:"error"}))}return i}function ve(t){return typeof t=="string"?t.trim():""}var Tr=400,we=t=>t.type==="approval"||t.type==="tasks"?t.type:re(t),mt={complete:!1,actions:[],models:[],writableModels:[],uploadHandlers:[],templates:[],definitions:[],endpoints:[],roles:null,draftsOnly:!1,tasks:!1};async function mn(t,e){let i=!0,n=async f=>{try{return await f()}catch{return i=!1,[]}},r=async()=>{let f=await t.capabilities?.(e).catch(()=>null);return{roles:f?.roles===!0&&t.roles!==void 0?await t.roles(e).then(v=>v.roles,()=>(i=!1,null)):null,draftsOnly:f?.draftsOnly===!0,tasks:f?.tasks===!0}},[o,s,a,d,u,c,l,h,p]=await Promise.all([n(async()=>(await t.actions(e)).actions),n(async()=>(await t.dataModels(!1,e)).models),n(async()=>(await t.dataModels(!0,e)).models),n(async()=>(await t.uploadHandlers(e)).handlers),n(async()=>(await t.templates("email",e)).templates),n(async()=>(await t.templates("page",e)).templates),n(async()=>(await t.definitions(e)).definitions),n(async()=>(await t.apiEndpoints(e)).endpoints),r()]);return{complete:i,actions:o,models:s,writableModels:a,uploadHandlers:d,templates:[...u,...c],definitions:l,endpoints:h,...p}}function Ne(t){let e=null;return(...i)=>((e===null||i.some((n,r)=>n!==e.deps[r]))&&(e={deps:i,result:t(...i)}),e.result)}var Qt=(t,e)=>JSON.stringify({definition:t,status:e}),ht=class{constructor(e,i,n,r){this.t=i;this.errorText=n;this.changed=r;this.model=e===null?Yi():ot({...e.definition,id:e.id}),this.status=e?.status??"active",this.savedId=e?.id??null,this.version=e?.version??null,this.savedName=this.model.name,this.savedStatus=e?.status??null,this.activeVersion=e===null?null:e.readOnly?e.activeVersion:Wt(e),this.#t=e?.revision,this.#n=e?.discardable??!1,this.#r=e?.deletable??!1,this.totalInstances=e?.totalInstances??0,this.archived=e?.readOnly??!1,this.#e=Vt(this.model)[0]??null,this.#i=Qt(G(this.model),this.status)}t;errorText;changed;model;status;#e;selection=0;view="visual";jsonText="";message=null;saving=!1;savedId;version;savedName;savedStatus;activeVersion;#t;#n;#r;totalInstances;archived;locked=!1;onlyDrafts=!1;#l=mt;#o=null;#a=[];#d=null;#i;#m;#p=new Map;connect(e){this.#o=e,this.#y()}get catalogs(){return this.#l}set catalogs(e){this.#l=e,this.changed()}get readOnly(){return this.archived||this.locked}get draftsOnly(){return this.onlyDrafts||this.catalogs.draftsOnly}get target(){return this.draftsOnly?"draft":this.status}offers(e){if(e==="tasks")return this.catalogs.tasks;let{complete:i,actions:n}=this.catalogs;return!i||e==="approval"||en(e).every(r=>n.some(o=>o.key===r))}get isNew(){return this.savedId===null}get discardable(){return this.#n&&!this.readOnly&&this.#t!==void 0&&this.#o?.discardDraft!==void 0}get deletable(){return this.#r&&!this.readOnly&&this.#t!==void 0&&this.#o?.deleteDefinition!==void 0}get selected(){return this.#e}set selected(e){this.#e=e,this.selection++}get step(){return this.model.steps.find(e=>e.name===this.selected)??null}endpoint(e){return this.catalogs.endpoints.find(i=>i.name===e)}#g=Ne(e=>Vt(e));get order(){return this.#g(this.model)}#b=Ne(e=>sn(e));get sections(){return this.#b(this.model)}get unreachable(){let e=this.sections.at(-1);return e?.kind==="unreachable"?e.steps:[]}#u=Ne((e,i)=>lt(e,n=>this.endpoint(n)));get variables(){return this.#u(this.model,this.catalogs)}variablesBefore(e){return this.variables.filter(i=>i.origin.kind==="input"||i.origin.step!==e.name).map(i=>i.name)}#f=Ne((e,i,n)=>{let{complete:r,actions:o,definitions:s,roles:a}=i,d=hn(e,{hasAction:l=>!r||o.some(h=>h.key===l),...r?{actionFields:l=>o.find(h=>h.key===l)?.fields??[],startInputs:l=>Te(s.find(h=>h.id===l))??[],endpoint:l=>this.endpoint(l)}:{},...a===null?{}:{hasRole:l=>a.some(h=>h.key===l)}}),u=l=>`${l.code}|${l.step}|${l.transition??""}`,c=new Set(d.map(u));return[...d.map(l=>({...l,message:this.t(`validation.${l.code}`)})),...n.filter(l=>!c.has(u(l))).map(l=>({...l,severity:"error"}))]});get issues(){return this.#f(this.model,this.catalogs,this.#a)}get errors(){return this.issues.filter(e=>e.severity==="error")}#c=Ne((e,i,n)=>{let r=n===null?G(e):Xt(n);return r===null?null:Qt(r,i)});get dirty(){let e=this.view==="json"?this.jsonText:null;return!this.archived&&this.#c(this.model,this.status,e)!==this.#i}update(e){this.readOnly||(this.message=null,this.model=e(this.model),this.#y(),this.changed())}updateStep(e,i){this.update(n=>Ht(n,e,i))}setConfig(e,i,n){this.updateStep(e.name,r=>{let{[i]:o,...s}=r.config,a=n===""||n===!1||n===void 0||Array.isArray(n)&&n.length===0;return{...r,config:a?s:{...s,[i]:n}}})}select(e){this.message=null,this.selected=e,this.changed()}setStatus(e){this.message=null,this.status=e,this.changed()}add(e){if(!this.readOnly){if(e==="approval"||e==="tasks"){let i=st(this.model),n=_e(i,e);this.update(r=>({...r,steps:[...r.steps,e==="tasks"?ft(n,[]):{...n,role:""}],startStep:r.steps.some(o=>o.name===r.startStep)?r.startStep:i})),this.selected=i}else{let i=o=>this.t(`otp.default.${o}`),{model:n,name:r}=tn(this.model,e,{requestTitle:i("requestTitle"),requestDescription:i("requestDescription"),identifierLabel:i("identifierLabel"),sendLabel:i("sendLabel"),verifyTitle:i("verifyTitle"),verifyDescription:i("verifyDescription"),codeLabel:i("codeLabel"),confirmLabel:i("confirmLabel"),renewLabel:i("renewLabel")});this.update(()=>n),this.selected=r}this.changed()}}setKind(e,i){this.update(n=>rn(n,e,i))}rename(e,i){let n=Bt(this.model,e,i);return n!==null?this.t(`editor.step.nameError.${n}`):(this.update(r=>nn(r,e,i)),this.selected===e&&(this.#e=i.trim(),this.changed()),null)}remove(e){let{model:i,selected:n}=this;this.update(r=>Ji(r,r.steps.findIndex(o=>o.name===e))),this.model!==i&&(n===e&&(this.selected=this.order[0]??null),this.message={ok:!0,text:this.t("editor.step.deleted",{name:e}),undo:()=>{this.update(()=>i),this.selected=n,this.changed()}},this.changed())}choice(e){return this.#p.get(e)}setChoice(e,i){i===void 0?this.#p.delete(e):this.#p.set(e,i),this.changed()}setView(e){e!==this.view&&(e==="json"?(this.jsonText=JSON.stringify(G(this.model),null,2),this.message=null,this.view="json",this.changed()):this.#w())}setJson(e){this.message=null,this.jsonText=e,this.changed()}#w(){let e=Xt(this.jsonText);if(e===null){this.#s(this.t("editor.message.jsonInvalidSwitch"));return}this.archived||(this.model=ot(e)),this.step===null&&(this.selected=this.order[0]??null),this.message=null,this.view="visual",this.#y(),this.changed()}#y(){clearTimeout(this.#m);let{model:e}=this;this.#o===null||this.readOnly||e.steps.length===0||(this.#m=setTimeout(()=>{let i=G({...e,id:e.id.trim()||"neu"});this.#o?.validateDefinition(i).then(({errors:n})=>{this.model===e&&(this.#a=n,this.#d=e,this.changed())},()=>{})},Tr))}#s(e){return this.message={ok:!1,text:e},this.changed(),null}async save(e=!1){let i=this.#o;if(i===null||this.readOnly||this.saving)return null;let{model:n,target:r,view:o,jsonText:s}=this,a=o==="json"?Xt(s):G(n);if(a===null)return this.#s(this.t("editor.message.jsonInvalid"));let d=h=>typeof a[h]=="string"?a[h].trim():"",u=d("id"),c=d("name")||u;if(u==="")return this.#s(this.t("editor.message.idMissing"));let l=this.#f(n,this.catalogs,this.#d===n?this.#a:[]);if(o==="visual"&&r==="active"&&l.some(h=>h.severity==="error"))return this.#s(this.t("editor.issues.activeBlocked"));this.saving=!0,this.message=null,this.changed();try{let h=await i.saveDefinition(u,{definition:a,name:c,status:r,...u!==this.savedId?{create:!0}:e||this.#t===void 0?{}:{revision:this.#t}}),p=o==="json"?ot({...a,id:u,name:c}):{...n,id:u,name:c};return this.#i=Qt(G(p),h.status),o==="json"&&this.view==="json"&&this.jsonText===s?(this.model=p,this.jsonText=JSON.stringify(G(p),null,2)):o==="visual"&&(this.model={...this.model,id:u,name:this.model.name===n.name?c:this.model.name}),(this.status===r||this.draftsOnly)&&(this.status=h.status),this.savedId=h.id,this.version=h.version,this.savedName=c,this.savedStatus=h.status,this.activeVersion=Wt(h),this.#t=h.revision,this.#n=h.discardable??!1,this.#r=h.deletable??!1,this.totalInstances=h.totalInstances??0,(this.model.steps===n.steps||o==="json")&&(this.#a=h.validation,this.#d=this.model),this.message={ok:!0,text:this.t("editor.message.saved",{id:u,version:h.version,status:this.t(`status.definition.${h.status}`).toLocaleLowerCase("de")})},h}catch(h){let p=M.from(h);if(p.code==="exists")return this.#s(this.t("editor.message.idTaken",{id:u}));if(p.code==="stale")return this.#s(this.t("editor.message.stale")),"stale";let f=["id","name"].flatMap(b=>(p.fields[b]??[]).map(v=>`${this.t(`editor.${b}`)}: ${v}`));return f.length>0?this.#s(f.join(" ")):p.errors.length===0?this.#s(this.errorText(p)):(this.model===n&&(this.#a=p.errors,this.#d=n),this.#s(p.errors.map(b=>b.message).join("; ")))}finally{this.saving=!1,this.changed()}}async delete(){let e=this.#o,i=this.savedId;if(!this.deletable||this.saving||e?.deleteDefinition===void 0||i===null)return!1;this.saving=!0,this.message=null,this.changed();try{return await e.deleteDefinition(i,this.#t??""),!0}catch(n){let r=M.from(n);return r.status===404?!0:(this.#s(Oi(this.t,r)??this.errorText(r)),!1)}finally{this.saving=!1,this.changed()}}async discard(){let e=this.#o,i=this.savedId;if(!this.discardable||this.saving||e?.discardDraft===void 0||i===null)return null;this.saving=!0,this.message=null,this.changed();try{return{below:await e.discardDraft(i,this.#t??""),gone:!1}}catch(n){let r=M.from(n);if(r.code!=="stale")return this.#s(this.errorText(r));let o=await e.definition(i,new AbortController().signal).catch(()=>null);return o!==null&&o.version<(this.version??0)?{below:o,gone:!0}:this.#s(this.t("editor.discard.stale"))}finally{this.saving=!1,this.changed()}}};function Xt(t){try{let e=JSON.parse(t);return e!==null&&typeof e=="object"&&!Array.isArray(e)?e:null}catch{return null}}var gn=m`<svg class="arrow" viewBox="0 0 22 10" aria-hidden="true">
  <path d="M1 5h18M15 1.5 19 5l-4 3.5" />
</svg>`;function bn(t,e,i){let{store:n,t:r}=t,o=new Map(n.model.steps.map(l=>[l.name,we(l)])),s=new Set(n.errors.map(l=>l.step)),a=l=>{let h=o.get(l)??"automatic";return m`<button
      type="button"
      class="tile ${s.has(l)?"invalid":""}"
      part="tile"
      data-kind=${h}
      aria-pressed=${String(n.selected===l)}
      @click=${()=>n.select(l)}
    >
      ${fe(h)}${l}
      ${s.has(l)?m`<span class="sr-only">(${r("editor.step.issues")})</span>`:g}
    </button>`},d=(l,h=!1)=>l.map((p,f)=>m`${h||f>0?gn:g}${a(p)}`),u=(l,h)=>m`<svg class="bundle" height=${l} viewBox="0 0 56 ${l}" aria-hidden="true">
      ${h.map(p=>D`<path d=${p} />`)}
    </svg>`,c=l=>{let{height:h}=nt(l.lanes.length);return m`<div class="fork" data-fork>
      ${l.prev===null?g:m`${a(l.prev)}${gn}`} ${a(l.from)}
      ${u(h,qi(l.lanes.length))}
      <div>
        ${l.lanes.map(({label:p,steps:f})=>m`<div class="lane" data-lane>
              <span class="condition ${p.kind}"
                >${p.kind==="condition"?p.text:p.kind==="button"?r("editor.flow.button",{label:p.text}):r("editor.flow.else")}</span
              >
              ${d(f,!0)}
              ${l.merge===null?g:m`<span class="fill" aria-hidden="true"></span>`}
            </div>`)}
      </div>
      ${l.merge===null?g:m`<span class="sr-only">${r("editor.flow.merge")}</span>
              ${u(h,Ui(l.lanes.length))} ${a(l.merge)} ${d(l.tail,!0)}
              ${l.continues?m`<span aria-hidden="true">…</span>`:g}`}
    </div>`};return m`<section class="block" part="flow" aria-labelledby="flow-title">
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
    ${e?g:n.sections.length===0?t.hint(r("editor.flow.empty")):m`<div class="frame" part="flow-frame">
              ${n.sections.map((l,h)=>l.kind==="chain"?m`<div class="chain">${d(l.steps,h>0)}</div>`:l.kind==="fork"?c(l):m`<div class="chain unreachable">
                        <span class="hint" part="hint">${r("editor.flow.unreachable")}</span>
                        ${l.steps.map(a)}
                      </div>`)}
            </div>`}
  </section>`}var bt=class{constructor(e,i){this.t=e;this.focus=i}t;focus;get readOnly(){return!1}text(e){return this.#e(e,m`<input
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
        aria-describedby=${gt(e)}
        .value=${ue(e.value)}
        @input=${i=>e.set(i.target.value)}
      />`)}area(e){return this.#e(e,m`<textarea
        id=${e.id}
        part="input"
        class=${e.mono?"mono":g}
        maxlength=${e.maxLength??g}
        rows=${e.rows??g}
        spellcheck=${e.mono?"false":g}
        ?readonly=${this.readOnly}
        aria-invalid=${e.error?"true":g}
        aria-describedby=${gt(e)}
        .value=${ue(e.value)}
        @input=${i=>e.set(i.target.value)}
      ></textarea>`)}select(e){let i=e.value===""||e.options.some(n=>n.value===e.value);return this.#e(e,m`<select
          id=${e.id}
          part="input"
          data-value=${e.value}
          ?disabled=${this.readOnly||e.disabled}
          aria-invalid=${e.error?"true":g}
          aria-describedby=${gt(e)}
          @change=${n=>e.set(n.target.value)}
        >
          ${e.none===void 0?g:m`<option value="">${e.none}</option>`}
          ${e.options.map(n=>m`<option value=${n.value}>${n.label}</option>`)}
          ${i?g:m`<option value=${e.value}>${e.value}</option>`}
        </select>
        ${e.after??g}`)}check(e){return m`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="check">
        <input
          id=${e.id}
          type="checkbox"
          role=${e.role??g}
          part="checkbox"
          ?disabled=${this.readOnly||e.disabled}
          aria-describedby=${gt(e)}
          .checked=${ue(e.checked)}
          @change=${i=>e.set(i.target.checked)}
        />
        ${e.label}
      </label>
      ${this.#t(e)}
    </div>`}hint(e){return m`<p class="hint wide" part="hint">${e}</p>`}add(e,i,n,r){return this.readOnly?g:m`<button
          type="button"
          class="add"
          part="button"
          id=${e}
          @click=${()=>{n(),this.focus(Le(r),Le(e))}}
        >
          ${i}
        </button>`}order(e,i,n,r,o){let s=(a,d)=>{let u=this.t(`editor.order.${a}`,{name:r}),c=a==="up"?"down":"up";return m`<button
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
      </button>`};return this.readOnly||n<2?g:m`${s("up",i-1)} ${s("down",i+1)}`}remove(e,i,n,r=null){return this.readOnly?g:m`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${e}
          title=${r??e}
          ?data-locked=${r!==null}
          aria-disabled=${r===null?g:"true"}
          @click=${()=>{r===null&&(i(),this.focus(Le(n)))}}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${D`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`}#e(e,i){return m`<div class="field ${e.wide?"wide":""}" part="field">
      <label class="field-label" part="field-label" for=${e.id}>${e.label}</label>
      ${i} ${this.#t(e)}
    </div>`}#t(e){return m`${e.error?m`<span id="${e.id}-error" class="error" part="error">${e.error}</span>`:g}
    ${e.hint?m`<span id="${e.id}-hint" class="hint" part="hint">${e.hint}</span>`:g}`}},Le=t=>`[id="${CSS.escape(t)}"]`;function J(t,e,i){let n=[...t];return n.splice(i,0,...n.splice(e,1)),n}function gt(t){return[t.error?`${t.id}-error`:"",t.hint?`${t.id}-hint`:""].filter(e=>e).join(" ")||g}function ei(t){for(let e of t.querySelectorAll("select[data-value]")){let i=e.dataset.value;e.value!==i&&(e.value=i)}}var yt=class extends bt{constructor(i,n,r){super(n,r);this.store=i}store;get readOnly(){return this.store.readOnly}};function E(t){return typeof t=="string"||typeof t=="number"||typeof t=="boolean"?String(t):""}function oe(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)?t:{}}var ti=t=>Array.isArray(t)?t.filter(e=>typeof e=="string"):[],Z=t=>`{{${t}}}`,Fe=t=>t.map(e=>({value:e.name,label:`${e.label} (${e.name})`})),Y=t=>t.map(e=>({value:e.id,label:`${e.name} (${e.id})`}));var yn={"step.kind.automatic":"Automatisch","step.kind.interactive":"Interaktiv","step.kind.timer":"Timer","step.kind.workflow":"Workflow","step.kind.data-check":"Datencheck","step.kind.data-write":"Daten schreiben","step.kind.api-call":"API-Aufruf","step.kind.automatic.description":"L\xE4uft im Hintergrund und f\xFChrt eine Aktion aus.","step.kind.interactive.description":"H\xE4lt an und zeigt dem Benutzer eine Seite.","step.kind.timer.description":"Wartet eine festgelegte Zeit.","step.kind.workflow.description":"St\xF6sst einen anderen Workflow an.","step.kind.data-check.description":"Liest einen Wert aus einer Tabelle.","step.kind.data-write.description":"\xC4ndert Werte in einer Tabelle.","step.kind.api-call.description":"Ruft einen Endpunkt einer REST-Verbindung auf.","step.kind.otp-request":"Code anfordern","step.kind.otp-verify":"Code pr\xFCfen","step.kind.otp-request.description":"Best\xE4tigung per E-Mail-Code: legt \xABCode anfordern\xBB und \xABCode pr\xFCfen\xBB an.","step.kind.otp-verify.description":"Pr\xFCft den Code, der per E-Mail kam.","editor.id":"Workflow-ID","editor.id.placeholder":"workflow-id","editor.name":"Anzeigename","editor.version.title":"Gespeicherte Fassung","editor.version.new":"neu","editor.status.label":"Status beim n\xE4chsten Speichern","editor.status.active.hint":"Aktiv: Speichern erzeugt eine neue Version, neue Durchl\xE4ufe nutzen sie.","editor.status.draft.hint":"Entwurf: wird nicht gestartet. Eine aktive Version bleibt daneben in Betrieb.","editor.status.inactive.hint":"Inaktiv: schaltet den Workflow aus, auch seine fr\xFCheren aktiven Versionen.","editor.status.inactive.hint.draft":"Inaktiv: schaltet den Workflow aus, auch die aktive v{version}. Gespeichert wird der Inhalt dieses Entwurfs, nicht jener von v{version}.","editor.draftsOnly":"Speichern legt einen Entwurf ab. Ver\xF6ffentlicht wird er in der Anwendung, nicht hier.","editor.state.active":"Neue Durchl\xE4ufe nutzen diese Version.","editor.state.activeIs":"Aktiv ist v{version}: Damit starten neue Durchl\xE4ufe.","editor.state.off":"Keine Version ist aktiv, der Workflow l\xE4sst sich nicht starten.","editor.view.label":"Ansicht","editor.view.visual":"Visuell","editor.view.json":"JSON","editor.readOnly":"\xC4ltere Version \u2013 schreibgesch\xFCtzt.","editor.readOnly.host":"Schreibgesch\xFCtzt.","editor.state.readOnlyActive":"Aktive Version \u2013 schreibgesch\xFCtzt. Bearbeitet wird der neuere Entwurf.","editor.loading":"Wird geladen \u2026","editor.message.saved":"Gespeichert: {id} v{version} ({status}).","editor.message.idMissing":"Bitte eine ID f\xFCr den Workflow angeben.","editor.message.jsonInvalid":"Ung\xFCltiges JSON.","editor.message.jsonInvalidSwitch":"Ung\xFCltiges JSON \u2013 bitte korrigieren.","editor.issues.title":"{n} Schritt(e) brauchen Aufmerksamkeit","editor.issues.titleOne":"1 Schritt braucht Aufmerksamkeit","editor.issues.general":"Ablauf","editor.issues.activeBlocked":"Mit Status \xABAktiv\xBB kann erst gespeichert werden, wenn alle Hinweise behoben sind. Als Entwurf l\xE4sst sich der Stand sichern.","editor.flow.title":"Ablauf","editor.flow.label":"Ablauf-Vorschau","editor.flow.collapse":"Einklappen","editor.flow.expand":"Ausklappen","editor.flow.empty":"noch keine Schritte","editor.flow.else":"Sonst","editor.flow.merge":"Zusammenf\xFChrung","editor.flow.button":"Knopf \xAB{label}\xBB","editor.flow.unreachable":"Nicht erreichbar","editor.side.label":"Ablauf-Einstellungen","editor.steps.title":"Schritte","editor.steps.add":"+ Schritt","editor.steps.delete":"{name} l\xF6schen","editor.steps.start":"Start","editor.steps.unreachable":"vom Start aus nicht erreichbar","editor.step.deleted":"Schritt \xAB{name}\xBB gel\xF6scht.","editor.startStep":"Start-Schritt","editor.inputs.title":"Startkontext","editor.inputs.add":"+ Angabe","editor.inputs.name":"Name","editor.inputs.required":"Pflicht","editor.inputs.label":"Label","editor.inputs.example":"Beispiel","editor.inputs.remove":"Angabe {name} entfernen","editor.inputs.empty":"Keine Angaben: Beim Start wird nichts gepr\xFCft.","editor.vars.title":"Kontext-Variablen","editor.vars.empty":"Noch keine. Sie entstehen aus dem Startkontext, aus Eingabefeldern und aus Datencheck-Schritten.","editor.vars.origin.input":"Startkontext","editor.vars.origin.data-check":"Datencheck \xAB{step}\xBB","editor.vars.origin.data-write":"Schreib-Schritt \xAB{step}\xBB","editor.vars.origin.otp":"Best\xE4tigungscode \xAB{step}\xBB","editor.vars.origin.workflow":"Workflow-Schritt \xAB{step}\xBB","editor.vars.origin.api-call":"API-Aufruf \xAB{step}\xBB","editor.vars.origin.field":"Eingabe in \xAB{step}\xBB","editor.detail.empty.title":"Kein Schritt ausgew\xE4hlt","editor.detail.empty.text":"W\xE4hle links einen Schritt oder f\xFCge unten einen hinzu.","editor.step.name":"Schrittname","editor.step.nameHint":"Name im Ablauf: {name} \xB7 Umbenennen zieht \xDCberg\xE4nge und Start-Schritt mit.","editor.step.nameHintStart":"Name im Ablauf: {name} \xB7 Start-Schritt \xB7 Umbenennen zieht \xDCberg\xE4nge mit.","editor.step.nameError.empty":"Bitte einen Namen angeben.","editor.step.nameError.invalid":"Nur Buchstaben, Ziffern, _ und -, ohne Leerzeichen.","editor.step.nameError.duplicate":"Diesen Namen hat schon ein anderer Schritt.","editor.step.kind":"Schritt-Art","editor.step.public":"Auf der \xF6ffentlichen Seite","editor.step.public.default":"Standard \u2014 nur Eingabe-Schritte","editor.step.public.show":"Anzeigen","editor.step.public.hide":"Ausblenden","editor.step.template":"Seitenvorlage (optional)","editor.step.template.none":"\u2014 keine \u2014","editor.step.template.hint":"Mit Vorlage erscheint ihr Inhalt oberhalb der Felder.","editor.step.title":"\xDCberschrift","editor.step.titlePublic":"\xDCberschrift (auf der \xF6ffentlichen Seite)","editor.step.description":"Beschreibung","editor.step.sensitive":"Heikle Felder freigeben (optional)","editor.step.sensitive.hint":"Kontext-Schl\xFCssel, mit Komma getrennt \u2014 etwa \xABp_iban, p_ahv_nummer\xBB. Ohne Freigabe bleiben heikle Werte auf der \xF6ffentlichen Seite leer, auch wenn die Seitenvorlage einen Platzhalter darauf hat. Gilt nur f\xFCr diesen Schritt.","editor.step.back":"Ein Schritt zur\xFCck erlaubt","editor.step.back.hint":"F\xFChrt zum zuletzt besuchten interaktiven Schritt. Bereits Geschehenes, etwa eine versendete Mail, wird nicht r\xFCckg\xE4ngig gemacht.","editor.step.issues":"Hinweise zu diesem Schritt","editor.fields.title":"Eingabefelder","editor.fields.add":"+ Feld","editor.fields.name":"Name","editor.fields.label":"Label","editor.fields.type":"Typ","editor.fields.remove":"Feld {name} entfernen","editor.fields.type.text":"Text","editor.fields.type.number":"Zahl","editor.fields.type.date":"Datum","editor.fields.type.select":"Auswahl","editor.fields.type.boolean":"Ja/Nein","editor.fields.type.file":"Datei","editor.fields.type.display":"Nur anzeigen","editor.fields.display.hint":"Zeigt den Kontextwert {{{name}}} und nimmt keine Eingabe an.","editor.fields.handler":"Pr\xFCfung","editor.fields.handler.none":"\u2014 Pr\xFCfung w\xE4hlen \u2014","editor.fields.handler.missing":"Ohne Pr\xFCfung wird jede hochgeladene Datei abgelehnt.","editor.fields.handler.empty":"Die Host-App bietet keine Datei-Pr\xFCfungen an.","editor.fields.new.label":"Feld","editor.fields.required":"Pflichtfeld","editor.fields.required.hint.boolean":"Ohne Haken geht es nicht weiter.","editor.fields.required.hint":"Leer geht es nicht weiter.","editor.action":"Aktion","editor.action.none":"\u2014 Aktion w\xE4hlen \u2014","editor.action.choice.none":"\u2014 Bitte w\xE4hlen \u2014","editor.action.choice.unknown":"Diesen Wert gibt es nicht mehr. Bitte neu w\xE4hlen.","editor.action.empty":"Keine Aktionen verf\xFCgbar.","editor.action.templateInline":"\u2014 eigenes (inline) \u2014","editor.action.templateOverrides":"Die Vorlage \xFCberschreibt Betreff und Inhalt beim Versand.","editor.action.yes":"Ja","editor.timer.wait":"Wartezeit","editor.timer.unit":"Einheit","editor.timer.minutes":"Minuten","editor.timer.hours":"Stunden","editor.timer.days":"Tage","editor.workflow.target":"Workflow","editor.workflow.none":"\u2014 Workflow w\xE4hlen \u2014","editor.workflow.wait":"Auf Abschluss warten","editor.workflow.inputs":"Startkontext","editor.workflow.inputs.none":"Dieser Ablauf verlangt keinen Startkontext. Er erh\xE4lt den ganzen \xF6ffentlichen Kontext.","editor.workflow.inputs.hint":"Der Ablauf erh\xE4lt den ganzen \xF6ffentlichen Kontext; hier zugeordnete Werte gehen vor.","editor.workflow.inputs.required":"Pflicht","editor.workflow.inputs.unset":"\u2014 nicht zugeordnet \u2014","editor.workflow.inputs.custom":"Eigener Wert \u2026","editor.workflow.inputs.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.workflow.inputs.inherited":"Wird aus {{{name}}} \xFCbernommen.","editor.workflow.inputs.missing":"Pflichtfeld: bitte zuordnen.","editor.api.endpoint":"Endpunkt","editor.api.endpoint.none":"Endpunkt w\xE4hlen \u2026","editor.api.endpoint.empty":"Noch keine Endpunkte. Ein Admin legt sie unter \xABDatenquellen\xBB \u2192 \xABEndpunkte\xBB an.","editor.api.endpoint.info":"{method} {path} \xB7 {connection}","editor.api.endpoint.unknown":"Den Endpunkt \xAB{name}\xBB gibt es nicht (mehr).","editor.api.params":"Pfad-Parameter","editor.api.query":"Query-Parameter","editor.api.query.hint":"Leere Werte werden nicht angeh\xE4ngt.","editor.api.query.add":"+ Parameter","editor.api.query.key":"Name","editor.api.query.remove":"Parameter entfernen","editor.api.payload":"Payload","editor.api.payload.none":"Dieser Endpunkt sendet keinen Payload.","editor.api.payload.hint":"Leere optionale Felder, Objekte und Listen werden nicht gesendet. Pflichtfelder sind markiert.","editor.api.required":"Pflicht","editor.api.unset":"\u2014 nicht zugeordnet \u2014","editor.api.custom":"Eigener Wert \u2026","editor.api.customPlaceholder":"Wert oder Text mit {{platzhalter}}","editor.api.missing":"Pflichtfeld: bitte zuordnen.","editor.api.array.fixed":"Feste Eintr\xE4ge","editor.api.array.each":"Aus Liste","editor.api.array.whole":"Ganze Variable","editor.api.array.mode":"Belegung der Liste {name}","editor.api.array.source":"Liste aus dem Kontext","editor.api.array.entry":"Eintrag {n}","editor.api.array.add":"+ Eintrag","editor.api.array.remove":"Eintrag entfernen","editor.api.array.itemHint":"Je Element: {{item}} oder {{item.feld}}.","editor.api.array.element":"Je Element","editor.api.preview":"Vorschau des Payloads","editor.api.preview.hint":"Werte als Platzhalter; was zur Laufzeit leer ist, f\xE4llt weg. Bei \xABAus Liste\xBB steht ein Element.","editor.api.as":"Ergebnis-Variable","editor.api.asHint":"Ergebnis in {vars}.","editor.api.unknownFields":"Zugeordnet, aber nicht im Schema (wird nicht gesendet): {paths}.","editor.workflow.wait.hint":"Ohne H\xE4kchen l\xE4uft dieser Ablauf sofort weiter; mit H\xE4kchen wartet er auf das Ergebnis.","editor.data.table":"Tabelle","editor.data.table.none":"\u2014 Tabelle w\xE4hlen \u2014","editor.data.table.writeHint":"Nur Tabellen, die die Host-App zum Schreiben freigegeben hat.","editor.data.table.empty":"Die Host-App hat keine Tabellen freigegeben.","editor.data.id":"Datensatz-ID (z. B. {{antrag_id}})","editor.data.field":"Feld","editor.data.field.none":"\u2014 Feld w\xE4hlen \u2014","editor.data.fields":"Weitere Felder (nur anzeigen)","editor.data.fields.first":"Erst eine Tabelle w\xE4hlen.","editor.data.fields.hint":"Im Kontext als {vars}.","editor.data.as":"Ergebnis-Variable","editor.data.check.asHint":"Ergibt {{{as}}} und {{{as}}Found}, damit der Ablauf auch auf \xABnicht gefunden\xBB verzweigen kann.","editor.data.write.values":"Zu schreibende Felder","editor.data.write.value":"Wert","editor.data.write.valuePlaceholder":"Wert, {{platzhalter}} oder {{now}}","editor.data.write.conditional":"nur unter einer Bedingung","editor.data.write.when":"Nur wenn","editor.data.write.else":"Sonst","editor.data.write.elsePlaceholder":"leer lassen = Spalte unver\xE4ndert","editor.data.write.elseHint":"Leer lassen heisst: Die Spalte bleibt, wie sie ist. Um sie auf leer zu setzen, einen leeren Wert ausdr\xFCcklich eintragen, etwa ''.","editor.data.write.timeHint":"Zeitwerte: {{now}} Datum, {{now.datetime}} Zeitpunkt, {{now.year}} Jahr. Geschrieben wird immer genau ein Datensatz.","editor.data.write.create":"Datensatz anlegen, wenn es ihn noch nicht gibt","editor.data.write.createHint":"Ohne H\xE4kchen \xE4ndert der Schritt nur einen bestehenden Datensatz. Mit H\xE4kchen legt er ihn an, falls er fehlt.","editor.data.write.asHint":"Ergibt {{{as}}} und {{{as}}Count}. \xABNichts geschrieben\xBB ist ein Ergebnis, kein Fehler.","editor.otp.table.hint":"In dieser Tabelle wird die Eingabe gesucht.","editor.otp.field":"Suchfeld","editor.otp.field.hint":"Wird mit der Eingabe verglichen, z. B. E-Mail oder Mitgliedernummer.","editor.otp.emailField":"E-Mail-Feld","editor.otp.emailField.hint":"An diese Adresse geht der Code.","editor.otp.inputLabel":"Beschriftung des Eingabefelds","editor.otp.template":"E-Mail-Vorlage","editor.otp.template.none":"\u2014 Standardtext \u2014","editor.otp.template.hint":"In der Vorlage steht der Code als {{otpCode}}, die G\xFCltigkeit als {{otpMinutes}}.","editor.otp.minutes":"G\xFCltigkeit (Minuten)","editor.otp.neutral":"Gibt es keinen passenden Datensatz, geht keine Mail hinaus; die Person sieht trotzdem die Code-Eingabe. So l\xE4sst sich nicht ausprobieren, welche Angaben es gibt.","editor.otp.verify.request":"Pr\xFCft den Code aus \xAB{name}\xBB.","editor.otp.verify.noRequest":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","editor.otp.verify.asHint":"Ergibt {{{as}}} (ID des Datensatzes) und {{{as}}Verified}. Die weiteren Felder erscheinen als {vars}.","editor.otp.attempts":"Versuche je Code","otp.default.requestTitle":"Best\xE4tigung","otp.default.requestDescription":"Falls die Angabe stimmt, schicken wir einen Code an die hinterlegte E-Mail-Adresse.","otp.default.identifierLabel":"E-Mail-Adresse","otp.default.sendLabel":"Code senden","otp.default.verifyTitle":"Code eingeben","otp.default.verifyDescription":"Bitte den Code aus der E-Mail eingeben.","otp.default.codeLabel":"Code","otp.default.confirmLabel":"Best\xE4tigen","otp.default.renewLabel":"Neuen Code anfordern","editor.transitions.titleInteractive":"\xDCberg\xE4nge \u2014 was passiert nach dem Absenden?","editor.transitions.title":"\xDCberg\xE4nge \u2014 was passiert danach?","editor.transitions.add":"+ \xDCbergang","editor.transitions.id":"\xFCbergang_{n}","editor.transitions.hint":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft.","editor.transitions.hintInteractive":"Es gilt der erste \xDCbergang, dessen Bedingung zutrifft. Jedes Ereignis erscheint als Knopf.","editor.transitions.empty":"Noch keine \xDCberg\xE4nge \u2013 ohne \xDCbergang endet der Ablauf hier.","editor.transitions.on":"bei","editor.transitions.event":"Ereignis","editor.transitions.button":"Knopf","editor.transitions.skipRequired":"ohne Pflichtpr\xFCfung","editor.transitions.skipRequired.title":"Dieser Knopf geht auch mit leeren Pflichtfeldern weiter, etwa \xABAbbrechen\xBB.","editor.transitions.elseGoto":"Sonst \u2192 gehe zu","editor.transitions.goto":"\u2192 gehe zu","editor.transitions.target":"Ziel","editor.transitions.target.none":"\u2014 Ziel w\xE4hlen \u2014","editor.transitions.unconditional":"bedingungslos","editor.transitions.addCondition":"Bedingung\u2026","editor.transitions.remove":"\xDCbergang entfernen","editor.transitions.mode":"Eingabeart der Bedingung","editor.transitions.mode.assistant":"Assistent","editor.transitions.mode.raw":"Erweitert","editor.transitions.if":"Wenn","editor.transitions.field":"Feld","editor.transitions.op":"Vergleich","editor.transitions.value":"Wert","editor.transitions.expression":"Ausdruck","editor.transitions.valueHint":"Zahlen gelten als Zahl, \xABja\xBB, \xABwahr\xBB, \xABtrue\xBB als wahr, alles andere als Text.","editor.transitions.preview":"So sieht die Person den Schritt:","editor.transitions.op.==":"ist","editor.transitions.op.!=":"ist nicht","editor.transitions.op.>":"gr\xF6\xDFer als","editor.transitions.op.<":"kleiner als","editor.transitions.op.>=":"gr\xF6\xDFer/gleich","editor.transitions.op.<=":"kleiner/gleich","editor.add.title":"Schritt hinzuf\xFCgen","editor.add.otp":"Best\xE4tigungscode","editor.json.label":"Definition","editor.json.hint":"\xC4nderungen im JSON werden erst nach der \xDCbernahme in die visuelle Ansicht wirksam. \xABSpeichern\xBB speichert hier den Text.","editor.json.apply":"Zur visuellen Ansicht \xFCbernehmen","validation.id_missing":"Bitte eine ID f\xFCr den Workflow angeben.","validation.start_step_missing":"Der Start-Schritt fehlt.","validation.target_unknown":"Ein \xDCbergang zeigt auf einen Schritt, den es nicht gibt.","validation.interactive_without_event":"Ein interaktiver Schritt braucht mindestens einen \xDCbergang mit Knopf.","validation.action_missing":"Keine Aktion gew\xE4hlt.","validation.action_unknown":"Diese Aktion ist nicht verf\xFCgbar.","validation.choice_unknown":"Eine Einstellung hat einen Wert, den es nicht mehr gibt.","validation.role_unknown":"Diese Rolle kennt die Anwendung nicht (mehr).","validation.file_without_handler":"Ein Datei-Feld hat keine Pr\xFCfung.","validation.options_missing":"Eine Auswahl hat keine Optionen und bleibt ein Textfeld.","validation.option_empty":"Eine Auswahl hat eine Option ohne Wert.","validation.option_duplicate":"Eine Auswahl hat denselben Wert mehrmals.","validation.otp_table_missing":"Keine Tabelle gew\xE4hlt.","validation.otp_field_missing":"Suchfeld oder E-Mail-Feld fehlt.","validation.otp_request_missing":"Im Ablauf fehlt ein Schritt \xABCode anfordern\xBB.","validation.api_endpoint_missing":"Kein oder ein unbekannter Endpunkt gew\xE4hlt.","validation.api_param_missing":"Ein Pfad-Parameter hat keinen Wert.","validation.api_required_unmapped":"Ein Pflichtfeld des Payloads ist nicht zugeordnet.","validation.api_unknown_field":"Zugeordnete Felder, die das Schema nicht kennt.","validation.workflow_input_missing":"Ein Pflichtfeld des Startkontexts ist weder zugeordnet noch als Variable vorhanden.","editor.newTitle":"Neuer Workflow","editor.message.idTaken":"Die ID \xAB{id}\xBB ist schon vergeben.","editor.message.stale":"Nicht gespeichert: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.stale.title":"Workflow inzwischen ge\xE4ndert","editor.stale.text":"Jemand hat diesen Workflow ge\xE4ndert, seit du ihn ge\xF6ffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.","editor.stale.overwrite":"Trotzdem speichern","editor.discard":"Entwurf verwerfen","editor.discard.title":"Entwurf v{version} verwerfen?","editor.discard.text.active":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Neue Durchl\xE4ufe starten weiterhin mit v{active}.","editor.discard.text.off":"Der Entwurf und alles, was noch nicht gespeichert ist, gehen verloren. Der Workflow bleibt ausgeschaltet.","editor.discard.done":"Entwurf v{version} verworfen. Offen ist jetzt v{current}.","editor.discard.gone":"Entwurf v{version} ist schon verworfen. Offen ist jetzt v{current}.","editor.discard.stale":"Nicht verworfen: Jemand hat den Workflow inzwischen ge\xE4ndert. Seine Fassung zeigt die Seite nach dem Neuladen.","editor.catalogs.failed":"Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.","step.kind.approval":"Freigabe","step.kind.approval.description":"Wartet, bis eine Person mit der Rolle entscheidet.","editor.approval.role":"Rolle","editor.approval.role.hint":"Wer sie hat, entscheidet. Ein Formular muss vorangehen; Ablehnen beendet den Ablauf.","editor.role.none":"\u2014 Rolle w\xE4hlen \u2014","editor.role.empty":"Die Anwendung hat noch keine Rollen.","editor.approval.dueDays":"Frist in Tagen (optional)","editor.approval.dueDays.hint":"Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.","step.kind.tasks":"Aufgaben","step.kind.tasks.description":"Mehrere Aufgaben zugleich; weiter geht es, wenn alle erledigt sind.","editor.tasks.heading":"Aufgaben","editor.tasks.hint":"Alle sind zugleich offen. Sind alle erledigt, geht der Ablauf weiter.","editor.tasks.empty":"Noch keine Aufgaben. Der Schritt braucht mindestens eine.","editor.tasks.add":"+ Aufgabe","editor.tasks.item":"Aufgabe {n}","editor.tasks.remove":"Aufgabe {name} entfernen","editor.tasks.title":"Titel","editor.tasks.role.hint":"Wer sie hat, erledigt die Aufgabe.","editor.tasks.dueDays.hint":"Ab dem Erreichen des Schritts, 0 bis 365. Sie sortiert die Liste.","editor.tasks.key":"Schl\xFCssel","editor.tasks.key.hint":"Steht im Verlauf. Er entsteht aus dem Titel und bleibt danach gleich.","editor.tasks.problem.empty":"Bitte ausf\xFCllen.","editor.tasks.problem.long":"Der Text ist zu lang.","editor.tasks.problem.duplicate":"Diesen Schl\xFCssel hat schon eine andere Aufgabe.","editor.tasks.problem.placeholder":"Platzhalter gehen hier nicht; der Titel ist fester Text.","editor.tasks.problem.range":"Bitte 0 bis 365 Tage angeben.","editor.order.up":"{name} nach oben","editor.order.down":"{name} nach unten","editor.order.field":"Feld {name}","editor.order.transition":"\xDCbergang {n}","editor.fields.sensitive":"Heikles Feld","editor.fields.sensitive.hint":"Die API gibt den Wert nicht aus.","editor.fields.options":"Beschriftungen: {list}","editor.fields.options.hint":"Sie benennen gespeicherte Werte. Eine Liste ergeben sie nur bei der Art \xABAuswahl\xBB. \xC4ndern in der JSON-Ansicht.","editor.fields.options.position":"Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. F\xFCr andere Werte braucht es \xABvalue\xBB und \xABlabel\xBB.","editor.fields.options.title":"Optionen","editor.fields.options.texts":"Diese Optionen sind einfache Texte: Der Text ist zugleich der gespeicherte Wert. Mit der ersten \xC4nderung bekommen sie Wert und Beschriftung.","editor.fields.options.none":"Ohne Optionen bleibt das Feld ein Textfeld.","editor.fields.option.name":"Option {n}","editor.fields.option.value":"Wert","editor.fields.option.value.hint":"Wird gespeichert.","editor.fields.option.label":"Beschriftung","editor.fields.option.label.hint":"Sieht die Person; leer erscheint der Wert.","editor.fields.option.add":"+ Option","editor.fields.option.remove":"Option {name} entfernen","editor.fields.option.empty":"Ohne Wert erscheint diese Option nicht.","editor.fields.option.duplicate":"Diesen Wert gibt es schon; nur die erste Option z\xE4hlt.","editor.timer.until":"Wartet bis \xAB{until}\xBB. Eine Wartezeit ersetzt diesen Ausdruck.","editor.html.failed":"Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext l\xE4sst sich trotzdem bearbeiten."};var vn={"dialog.unsaved.title":"Ungespeicherte \xC4nderungen","dialog.unsaved.text":"Es gibt \xC4nderungen, die noch nicht gespeichert sind. Was soll damit geschehen?","dialog.unsaved.discard":"Verwerfen","dialog.unsaved.stay":"Im Editor bleiben","dialog.unsaved.saveAndLeave":"Speichern und verlassen","dialog.unsaved.saveFailed":"Speichern hat nicht geklappt. Die \xC4nderungen sind noch da.","state.unsaved":"Ungespeicherte \xC4nderungen"};var wn={...vn,"html.toolbar":"Formatierung","html.bold":"Fett","html.italic":"Kursiv","html.underline":"Unterstrichen","html.strike":"Durchgestrichen","html.bulletList":"\u2022 Liste","html.orderedList":"1. Liste","html.quote":"Zitat","html.alignLeft":"Linksb\xFCndig","html.alignCenter":"Zentriert","html.alignRight":"Rechtsb\xFCndig","html.link":"Link","html.undo":"R\xFCckg\xE4ngig","html.redo":"Wiederholen","html.clear":"Formatierung entfernen","html.placeholder":"Platzhalter","html.placeholder.choose":"Platzhalter\u2026","html.placeholder.custom":"eigener Platzhalter","html.placeholder.insert":"einf\xFCgen","html.image":"Bild","html.imageUrl":"Bild-URL","html.button":"Button","html.rule":"Trenner","html.columns":"2 Spalten","html.table":"Tabelle","html.rowAdd":"Zeile +","html.rowDelete":"Zeile \u2212","html.colAdd":"Spalte +","html.colDelete":"Spalte \u2212","html.headerRow":"Kopfzeile","html.tableDelete":"Tabelle entfernen","html.source":"HTML","html.preview":"Vorschau","html.previewTitle":"Vorschau mit Beispielwerten","html.sample":"[Beispielwert {name}]","html.unlink":"Link entfernen","html.url":"Adresse","html.urlInvalid":"Bitte eine Adresse mit https:// (bei Links auch mailto:) oder einen Platzhalter angeben.","html.text":"Text","html.apply":"\xDCbernehmen","templates.label":"Vorlagen","templates.type":"Art der Vorlage","templates.type.email":"E-Mail","templates.type.page":"Seite","templates.new":"+ Vorlage","templates.empty":"Noch keine Vorlagen.","templates.none":"W\xE4hle links eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an.","templates.newTitle":"Neue Vorlage","templates.formLabel":"Vorlage {id}","templates.id":"ID","templates.id.placeholder":"antrag-ok","templates.id.fixed":"Die ID bleibt nach dem ersten Speichern fest.","templates.name":"Name","templates.subject":"Betreff","templates.body":"Inhalt","templates.bodyPage":"Seiteninhalt","templates.hint":"Platzhalter-Vorschl\xE4ge kommen aus den Abl\xE4ufen, die diese Vorlage verwenden. Tabellen tragen Rahmen und Abst\xE4nde direkt im HTML und Spaltenbreiten in Prozent, damit sie auch in E-Mail-Programmen halten.","templates.previewSubject":"Betreff: {subject}","templates.usage":"Verwendet in {n} Schritt(en):","templates.usage.none":"Wird derzeit von keinem Workflow verwendet.","templates.usage.loading":"Verwendung wird geladen \u2026","templates.usage.failed":"Wo die Vorlage verwendet wird, liess sich nicht laden.","templates.saved":"Gespeichert: {id}.","templates.deleted":"Gel\xF6scht: {id}.","templates.idMissing":"Bitte eine ID angeben.","templates.idTaken":"Diese ID gibt es schon.","templates.idInvalid":"Die ID besteht aus Buchstaben, Ziffern, _, . und - (h\xF6chstens 64 Zeichen).","templates.delete.title":"Vorlage {id} l\xF6schen?","templates.delete.text":"Die Vorlage wird endg\xFCltig gel\xF6scht.","templates.delete.textUsed":"Die Vorlage wird noch von {n} Schritt(en) verwendet; das L\xF6schen wird deshalb abgelehnt.","templates.delete.textUnknown":"Wo die Vorlage verwendet wird, ist nicht bekannt. Verwendet sie noch ein Schritt, wird das L\xF6schen abgelehnt; sonst wird sie endg\xFCltig gel\xF6scht.","templates.stale.title":"Vorlage inzwischen ge\xE4ndert","templates.stale.text":"Jemand hat diese Vorlage ge\xE4ndert oder gel\xF6scht, seit du sie ge\xF6ffnet hast. Speicherst du trotzdem, ersetzt deine Fassung die andere. Um die andere zu sehen, brich ab und w\xE4hle die Vorlage in der Liste nochmals.","templates.stale.overwrite":"Trotzdem speichern","templates.switch.text":"Die \xC4nderungen an dieser Vorlage sind noch nicht gespeichert."};var kn={...wn,"templates.none":"W\xE4hle eine Vorlage oder lege mit \xAB+ Vorlage\xBB eine neue an."};var ii={...kn,...yn,"nav.backToWorkflows":"\u2190 Alle Workflows"};var $n=(t,e,i)=>{let n=new Map;for(let r=e;r<=i;r++)n.set(t[r],r);return n},Sn=le(class extends U{constructor(t){if(super(t),t.type!==V.CHILD)throw Error("repeat() can only be used in text expressions")}dt(t,e,i){let n;i===void 0?i=e:e!==void 0&&(n=e);let r=[],o=[],s=0;for(let a of t)r[s]=n?n(a,s):s,o[s]=i(a,s),s++;return{values:o,keys:r}}render(t,e,i){return this.dt(t,e,i).values}update(t,[e,i,n]){let r=Ti(t),{values:o,keys:s}=this.dt(e,i,n);if(!Array.isArray(r))return this.ut=s,o;let a=this.ut??=[],d=[],u,c,l=0,h=r.length-1,p=0,f=o.length-1;for(;l<=h&&p<=f;)if(r[l]===null)l++;else if(r[h]===null)h--;else if(a[l]===s[p])d[p]=z(r[l],o[p]),l++,p++;else if(a[h]===s[f])d[f]=z(r[h],o[f]),h--,f--;else if(a[l]===s[f])d[f]=z(r[l],o[f]),de(t,d[f+1],r[l]),l++,f--;else if(a[h]===s[p])d[p]=z(r[h],o[p]),de(t,r[l],r[h]),h--,p++;else if(u===void 0&&(u=$n(s,p,f),c=$n(a,l,h)),u.has(a[l]))if(u.has(a[h])){let b=c.get(s[p]),v=b!==void 0?r[b]:null;if(v===null){let y=de(t,r[l]);z(y,o[p]),d[p]=y}else d[p]=z(v,o[p]),de(t,r[l],v),r[b]=null;p++}else Ye(r[h]),h--;else Ye(r[l]),l++;for(;p<=f;){let b=de(t,d[f+1]);z(b,o[p]),d[p++]=b}for(;l<=h;){let b=r[l++];b!==null&&Ye(b)}return this.ut=s,ce(t,d),R}});function En(t){let{store:e,t:i}=t,{model:n}=e,r=new Set(e.unreachable),o=a=>{let d=we(n.steps.find(l=>l.name===a)),u=e.errors.filter(l=>l.step===a).map(l=>l.message),c=[i(`step.kind.${d}`)+(a===n.startStep?` \xB7 ${i("editor.steps.start")}`:""),...r.has(a)?[i("editor.steps.unreachable")]:[]];return m`<li part="item" data-step=${a}>
      <div class="step" data-kind=${d}>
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
      ${u.map(l=>m`<span class="error" part="error">${l}</span>`)}
    </li>`},s=(a,d)=>e.update(u=>({...u,inputs:u.inputs.map((c,l)=>l===a?{...c,...d}:c)}));return m`<section class="block" aria-labelledby="steps-title">
      <h3 id="steps-title" part="subtitle" tabindex="-1">${i("editor.steps.title")}</h3>
      ${n.steps.length===0?t.hint(i("editor.flow.empty")):m`<ul part="list">
                ${Sn(e.order,a=>a,o)}
              </ul>
              ${t.select({id:"start-step",label:i("editor.startStep"),value:n.startStep,options:n.steps.map(a=>({value:a.name,label:a.name})),set:a=>e.update(d=>({...d,startStep:a}))})}`}
    </section>
    <section class="block" aria-labelledby="inputs-title">
      <h3 id="inputs-title" part="subtitle">${i("editor.inputs.title")}</h3>
      ${n.inputs.length===0?t.hint(i("editor.inputs.empty")):g}
      ${n.inputs.map((a,d)=>m`<div class="box" part="group" data-input=${d}>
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
      ${e.variables.length===0?t.hint(i("editor.vars.empty")):m`<ul class="vars" part="variables">
              ${e.variables.map(a=>m`<li>
                    <span class="mono">${Z(a.name)}</span>
                    <span class="hint" part="hint"
                      >${i(`editor.vars.origin.${a.origin.kind}`,a.origin.kind==="input"?{}:{step:a.origin.step})}</span
                    >
                  </li>`)}
            </ul>`}
    </section>`}var _r=t=>typeof t=="string"?t:"",Pr=t=>typeof t=="string"||typeof t=="number"||typeof t=="boolean";function xn(t){return Array.isArray(t)?t.flatMap((e,i)=>{if(typeof e=="string")return[{value:String(i),label:e}];let{value:n,label:r}=e??{};return Pr(n)?[{value:String(n),label:_r(r)||String(n)}]:[]}):t&&typeof t=="object"?Object.entries(t).flatMap(([e,i])=>typeof i=="string"?[{value:e,label:i}]:[]):[]}function ri(t,e,i,n,r){return t.select({id:"entity",label:t.t("editor.data.table"),hint:i.length===0?t.t("editor.data.table.empty"):r,value:E(e.config.entity),none:t.t("editor.data.table.none"),options:Fe(i),set:o=>t.store.updateStep(e.name,s=>{let a=Object.fromEntries(Object.entries(s.config).filter(([d])=>d!=="entity"&&!n.includes(d)));return{...s,config:o===""?a:{...a,entity:o}}})})}function Ve(t,e,i,n,r={}){return t.text({id:i,label:t.t(n),value:E(e.config[i]),mono:!0,...r,set:o=>t.store.setConfig(e,i,o)})}function ni(t,e,i,n,r,o){return t.select({id:n,label:t.t(r),hint:o,value:E(e.config[n]),none:t.t("editor.data.field.none"),options:Fe(i?.fields??[]),disabled:i===void 0,set:s=>t.store.setConfig(e,n,s)})}function An(t,e,i){let n=ti(e.config.fields),r=i?.fields.map(s=>s.name)??[],o=[...r,...n.filter(s=>!r.includes(s))];return m`<fieldset class="wide" part="group">
    <legend class="field-label" part="field-label">${t.t("editor.data.fields")}</legend>
    ${o.length===0?t.hint(t.t("editor.data.fields.first")):m`<div class="checks">
            ${o.map(s=>t.check({id:`fields-${s}`,label:i?.fields.find(a=>a.name===s)?.label??s,checked:n.includes(s),set:a=>t.store.setConfig(e,"fields",o.filter(d=>d===s?a:n.includes(d)))}))}
          </div>`}
  </fieldset>`}var Tn=(t,e)=>ti(t.config.fields).map(i=>Z(`${e}_${i}`)).join(", ");function _n(t,e){let{models:i}=t.store.catalogs,n=i.find(s=>s.name===e.config.entity),r=E(e.config.as)||"checkedValue",o=Tn(e,r);return m`${ri(t,e,i,["field","fields"])}
  ${Ve(t,e,"id","editor.data.id")}
  ${ni(t,e,n,"field","editor.data.field")}
  ${Ve(t,e,"as","editor.data.as",{placeholder:"checkedValue",hint:t.t("editor.data.check.asHint",{as:r})})}
  ${An(t,e,n)}
  ${o===""?g:t.hint(t.t("editor.data.fields.hint",{vars:o}))}`}function Pn(t,e){let{store:i,t:n}=t,{writableModels:r}=i.catalogs,o=r.find(c=>c.name===e.config.entity)?.fields.filter(c=>c.writable)??[],s=oe(e.config.values),a=[...o.map(c=>c.name),...Object.keys(s).filter(c=>!o.some(l=>l.name===c))],d=(c,l)=>{let{[c]:h,...p}=s,f=l===void 0?p:{...s,[c]:l};i.setConfig(e,"values",Object.keys(f).length>0?f:void 0)},u=c=>{let l=o.find(k=>k.name===c)?.label??c,h=c in s,p=s[c],f=p!==null&&typeof p=="object"?oe(p):null,b=k=>d(c,{...f,...k}),v=f!==null&&"wenn"in f,y=E(f===null?p:f.wert);return m`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${l}
      data-column=${c}
    >
      ${t.check({id:`write-${c}`,label:l===c?c:`${l} (${c})`,checked:h,wide:!0,set:k=>d(c,k?"":void 0)})}
      ${h?m`${t.text({id:`write-${c}-value`,label:n("editor.data.write.value"),placeholder:n("editor.data.write.valuePlaceholder"),value:y,set:k=>f===null?d(c,k):b({wert:k})})}
            ${t.check({id:`write-${c}-conditional`,label:n("editor.data.write.conditional"),checked:v,set:k=>d(c,k?{wert:y,wenn:""}:y)})}
            ${v?m`${t.text({id:`write-${c}-when`,label:n("editor.data.write.when"),mono:!0,placeholder:"context['x'] == 'y'",value:E(f.wenn),set:k=>b({wenn:k})})}
                  ${t.text({id:`write-${c}-else`,label:n("editor.data.write.else"),hint:n("editor.data.write.elseHint"),placeholder:n("editor.data.write.elsePlaceholder"),value:E(f.sonst),set:k=>{let{sonst:_,...S}=f;d(c,k===""?S:{...S,sonst:k})}})}`:g}`:g}
    </div>`};return m`${ri(t,e,r,["values"],n("editor.data.table.writeHint"))}
    ${Ve(t,e,"id","editor.data.id")}
    <fieldset class="wide" part="group">
      <legend class="field-label" part="field-label">${n("editor.data.write.values")}</legend>
      ${a.length===0?t.hint(n("editor.data.fields.first")):m`${a.map(u)} ${t.hint(n("editor.data.write.timeHint"))}`}
    </fieldset>
    ${t.check({id:"anlegen",label:n("editor.data.write.create"),hint:n("editor.data.write.createHint"),checked:e.config.anlegen===!0,set:c=>i.setConfig(e,"anlegen",c)})}
    ${Ve(t,e,"as","editor.data.as",{placeholder:"written",hint:n("editor.data.write.asHint",{as:E(e.config.as)||"written"})})}`}function Dn(t,e,i,n,r,o){return t.text({id:i,label:t.t(n),type:"number",min:1,...o===void 0?{}:{max:o},value:E(e.config[i]),placeholder:String(r),set:s=>{let a=Math.min(Math.round(Number(s)),o??1/0);t.store.setConfig(e,i,a>0?a:void 0)}})}function Rn(t,e){let{store:i,t:n}=t,{models:r,templates:o}=i.catalogs,s=r.find(d=>d.name===e.config.entity),a=e.fields.find(d=>d.name===O.identifierField);return m`${ri(t,e,r,["field","emailField"],n("editor.otp.table.hint"))}
  ${t.text({id:"otp-label",label:n("editor.otp.inputLabel"),value:a?.label??"",set:d=>i.updateStep(e.name,u=>({...u,fields:[{type:"text",...a,name:O.identifierField,label:d},...u.fields.filter(c=>c.name!==O.identifierField)]}))})}
  ${ni(t,e,s,"field","editor.otp.field",n("editor.otp.field.hint"))}
  ${ni(t,e,s,"emailField","editor.otp.emailField",n("editor.otp.emailField.hint"))}
  ${t.select({id:"templateId",label:n("editor.otp.template"),hint:n("editor.otp.template.hint"),value:E(e.config.templateId),none:n("editor.otp.template.none"),options:Y(o.filter(d=>d.type==="email")),set:d=>i.setConfig(e,"templateId",d)})}
  ${Dn(t,e,"validMinutes","editor.otp.minutes",10,1440)}
  ${t.hint(n("editor.otp.neutral"))}`}function Cn(t,e){let{store:i,t:n}=t,r=i.model.steps.find(a=>a.action==="otp_request"),o=i.catalogs.models.find(a=>a.name===r?.config.entity),s=E(e.config.as)||"bestaetigt";return m`${t.hint(r===void 0?n("editor.otp.verify.noRequest"):n("editor.otp.verify.request",{name:r.name}))}
  ${Ve(t,e,"as","editor.data.as",{placeholder:"bestaetigt",hint:n("editor.otp.verify.asHint",{as:s,vars:Tn(e,s)||"\u2013"})})}
  ${Dn(t,e,"maxAttempts","editor.otp.attempts",5)} ${An(t,e,o)}`}var B="__custom__";function Q(t,e,i){let{store:n,t:r}=t,o=`${e.name}|${i.id}`,s=E(ye(i.value)?i.value.value:i.value),a=dn(s),d=n.choice(o)===B?B:s.trim()===""?"":a!==null&&i.variables.includes(a)?a:B,u=i.custom!==!1;return t.select({id:i.id,label:i.label,hint:i.hint,error:i.error,wide:i.wide??!1,value:d,none:r("editor.api.unset"),options:[...i.variables.map(c=>({value:c,label:Z(c)})),...u||d===B?[{value:B,label:u?r("editor.api.custom"):s}]:[]],set:c=>{n.setChoice(o,c===B?B:void 0),c!==B&&i.set(c===""?"":Z(c))},after:d===B&&u?m`<input
            id="${i.id}-custom"
            part="input"
            class="mono"
            autocomplete="off"
            aria-label="${i.label}: ${r("editor.api.custom")}"
            placeholder=${r("editor.api.customPlaceholder")}
            ?readonly=${t.readOnly}
            .value=${s}
            @input=${c=>i.set(c.target.value)}
          />`:g})}function Mn(t,e){let{store:i,t:n}=t,{definitions:r}=i.catalogs,o=E(e.config.workflowId),s=Te(r.find(l=>l.id===o))??[],a=Yt(e.config),d=i.variablesBefore(e),u=l=>{let h=Te(r.find(f=>f.id===l)),p=Object.entries(a).filter(([f])=>l!==""&&(h===void 0||h.some(b=>b.name===f)));i.updateStep(e.name,f=>{let{workflowId:b,inputs:v,...y}=f.config;return{...f,config:{...y,...l===""?{}:{workflowId:l},...p.length>0?{inputs:Object.fromEntries(p)}:{}}}})},c=(l,h)=>{let{[l]:p,...f}=a,b=h.trim()===""?f:{...a,[l]:h};i.setConfig(e,"inputs",Object.keys(b).length>0?b:void 0)};return m`${t.select({id:"workflowId",label:n("editor.workflow.target"),value:o,none:n("editor.workflow.none"),options:Y(r.filter(l=>l.id!==i.model.id)),set:u})}
  ${t.check({id:"waitForCompletion",label:n("editor.workflow.wait"),hint:n("editor.workflow.wait.hint"),checked:e.config.waitForCompletion===!0,set:l=>i.setConfig(e,"waitForCompletion",l)})}
  ${o===""?g:m`<fieldset class="wide columns" part="group">
          <legend class="field-label" part="field-label">${n("editor.workflow.inputs")}</legend>
          ${t.hint(n(s.length===0?"editor.workflow.inputs.none":"editor.workflow.inputs.hint"))}
          ${s.map(({name:l,label:h,required:p})=>{let f=a[l]===void 0&&d.includes(l);return Q(t,e,{id:`inputs-${l}`,label:p?`${h} \xB7 ${n("editor.workflow.inputs.required")}`:h,hint:f?n("editor.workflow.inputs.inherited",{name:l}):null,error:p&&a[l]===void 0&&!f?n("editor.workflow.inputs.missing"):null,value:a[l],variables:d,set:b=>c(l,b)})})}
        </fieldset>`}`}function On(t,e){let{store:i,t:n}=t,{endpoints:r,complete:o}=i.catalogs,s=E(e.config.endpoint),a=i.endpoint(s),d=i.variablesBefore(e),u=oe(e.config.params),c=Object.entries(oe(e.config.query)),l=oe(e.config.payload),h=ut(a?.requestSchema),p=h===null?null:pt(h),f=new Set(p===null?[]:Me(p,l)),b=p===null?[]:Oe(p,l),v=E(e.config.as).trim()||"api",y=($,P)=>i.setConfig(e,$,Object.keys(P).length>0?P:void 0),k=($,P)=>y("payload",un(l,$,P)),_=$=>y("query",Object.fromEntries($)),S=($,P,C)=>_(c.map((W,se)=>se===$?[P,C]:W)),T=()=>{let $=c.length+1;for(;c.some(([P])=>P===`param${$}`);)$++;return`param${$}`},I=$=>i.updateStep(e.name,P=>{let{params:C,payload:W,endpoint:se,...je}=P.config;return{...P,config:$===""?je:{...je,endpoint:$}}});return m`${t.select({id:"endpoint",label:n("editor.api.endpoint"),hint:a===void 0?r.length===0&&o?n("editor.api.endpoint.empty"):null:n("editor.api.endpoint.info",{method:a.method,path:a.path,connection:a.connectionName}),error:s!==""&&a===void 0&&o?n("editor.api.endpoint.unknown",{name:s}):null,value:s,none:n("editor.api.endpoint.none"),options:r.map($=>({value:$.name,label:`${$.label} (${$.name})`})),set:I})}
  ${t.text({id:"as",label:n("editor.api.as"),hint:n("editor.api.asHint",{vars:[`${v}Status`,`${v}Ok`,...(a?.responseFields??[]).map($=>`${v}_${$.name}`)].map(Z).join(", ")}),placeholder:"api",mono:!0,value:E(e.config.as),set:$=>i.setConfig(e,"as",$)})}
  ${a===void 0?g:m`${(a.pathParams??[]).length===0?g:m`<fieldset class="wide columns" part="group">
                  <legend class="field-label" part="field-label">${n("editor.api.params")}</legend>
                  ${a.pathParams.map($=>Q(t,e,{id:`params-${$}`,label:`${$} \xB7 ${n("editor.api.required")}`,error:E(u[$]).trim()===""?n("editor.api.missing"):null,value:u[$],variables:d,set:P=>{let{[$]:C,...W}=u;y("params",P.trim()===""?W:{...u,[$]:P})}}))}
                </fieldset>`}
          <fieldset class="wide" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.query")}</legend>
            ${t.hint(n("editor.api.query.hint"))}
            ${c.map(([$,P],C)=>m`<div class="box columns" part="group">
                  ${t.text({id:`query-${C}-name`,label:n("editor.api.query.key"),mono:!0,value:$,set:W=>c.some(([se],je)=>je!==C&&se===W)?void 0:S(C,W,P)})}
                  ${Q(t,e,{id:`query-${C}`,label:n("editor.transitions.value"),value:P,variables:d,set:W=>S(C,$,W)})}
                  ${t.remove(n("editor.api.query.remove"),()=>_(c.filter((W,se)=>se!==C)),"query-add")}
                </div>`)}
            ${t.add("query-add",n("editor.api.query.add"),()=>_([...c,[T(),""]]),`query-${c.length}-name`)}
          </fieldset>
          <fieldset class="wide columns" part="group">
            <legend class="field-label" part="field-label">${n("editor.api.payload")}</legend>
            ${p===null?t.hint(n("editor.api.payload.none")):m`${t.hint(n("editor.api.payload.hint"))}
                    ${vt(t,e,{node:p,path:[],prefix:"",mapping:l,variables:d,missing:f,set:k})}
                    ${b.length===0?g:t.hint(n("editor.api.unknownFields",{paths:b.join(", ")}))}
                    <details class="wide">
                      <summary>${n("editor.api.preview")}</summary>
                      ${t.hint(n("editor.api.preview.hint"))}
                      <pre class="mono" tabindex="0">
${JSON.stringify(cn(p,l),null,2)}</pre>
                    </details>`}
          </fieldset>`}`}function vt(t,e,i){let{t:n}=t;return m`${i.node.properties.map(r=>{let o=[...i.path,r.name],s=`payload-${o.join(".")}`,{node:a}=r,d=a.title?`${a.title} (${r.name})`:r.name,u=r.required?`${d} \xB7 ${n("editor.api.required")}`:d,c=i.prefix!==null&&i.missing.has(i.prefix+r.name)?n("editor.api.missing"):null;if(a.type==="object")return m`<fieldset class="wide columns" part="group" data-payload=${o.join(".")}>
        <legend class="field-label" part="field-label">${u}</legend>
        ${a.description?t.hint(a.description):g}
        ${vt(t,e,{...i,node:a,path:o,prefix:i.prefix===null?null:`${i.prefix}${r.name}.`})}
      </fieldset>`;if(a.type==="array")return Dr(t,e,i,{field:r,path:o,id:s,label:u,error:c});let l=[a.type==="any"?null:a.type,a.format,a.enumValues?.map(h=>JSON.stringify(h)).join(" | ")].filter(h=>h);return Q(t,e,{id:s,label:u,error:c,hint:[l.join(" \xB7 "),a.description].filter(h=>h).join(" \u2014 ")||null,value:Ie(i.mapping,o),variables:i.variables,set:h=>i.set(o,h)})})}`}function Dr(t,e,i,{field:n,path:r,id:o,label:s,error:a}){let{store:d,t:u}=t,c=Ie(i.mapping,r),l=n.node.items,h=`${e.name}|${o}-mode`,p=Re(c)?"each":Ce(c)?"fixed":typeof c=="string"&&c!==""?"whole":d.choice(h)??"fixed",f=Ce(c)?c.items:[],b=y=>{d.setChoice(h,y),i.set(r,y==="each"?{each:""}:y==="fixed"?{items:[{}]}:void 0)},v=[...l?.type==="object"?l.properties.map(y=>`item.${y.name}`):["item"],...i.variables];return m`<fieldset class="wide columns" part="group" data-payload=${r.join(".")}>
    <legend class="field-label" part="field-label">${s}</legend>
    ${t.select({id:`${o}-mode`,label:u("editor.api.array.mode",{name:n.name}),error:a,value:p,options:[{value:"fixed",label:u("editor.api.array.fixed")},{value:"each",label:u("editor.api.array.each")},{value:"whole",label:u("editor.api.array.whole")}],set:b})}
    ${p==="each"?m`${Q(t,e,{id:`${o}-each`,label:u("editor.api.array.source"),hint:u("editor.api.array.itemHint"),value:Re(c)?c.each:void 0,variables:i.variables,custom:!1,set:y=>i.set([...r,"each"],y)})}
          ${l===null?g:l.type==="object"?vt(t,e,{...i,node:l,path:[...r,"item"],prefix:null,variables:v}):Q(t,e,{id:`${o}-item`,label:u("editor.api.array.element"),value:Ie(i.mapping,[...r,"item"]),variables:v,set:y=>i.set([...r,"item"],y)})}`:p==="whole"?Q(t,e,{id:o,label:u("editor.api.array.source"),value:c,variables:i.variables,custom:!1,set:y=>i.set(r,y)}):m`${f.map((y,k)=>{let _=[...r,"items",k],S=u("editor.api.array.entry",{n:k+1});return m`<fieldset class="wide columns" part="group">
                <legend class="field-label" part="field-label">${S}</legend>
                ${l?.type==="object"?vt(t,e,{...i,node:l,path:_,prefix:null}):Q(t,e,{id:`${o}-${k}`,label:S,value:Ie(i.mapping,_),variables:i.variables,set:T=>i.set(_,T)})}
                ${t.remove(`${u("editor.api.array.remove")}: ${S}`,()=>{let T=f.filter((I,$)=>$!==k);i.set(r,T.length===0?void 0:{items:T})},`${o}-add`)}
              </fieldset>`})}
            ${t.add(`${o}-add`,u("editor.api.array.add"),()=>i.set([...r,"items"],[...f,l?.type==="object"?{}:""]),`${o}-${f.length}`)}`}
  </fieldset>`}function wt(t,e){let{t:i}=t,{roles:n}=t.store.catalogs,r={...e,label:i("editor.approval.role")};return n===null?t.text({...r,maxLength:64}):t.select({...r,hint:n.length===0?i("editor.role.empty"):e.hint,error:e.value!==""&&!n.some(o=>o.key===e.value)?i("validation.role_unknown"):e.error,none:i("editor.role.none"),options:n.map(o=>({value:o.key,label:o.label}))})}function kt(t,{set:e,value:i,...n}){return t.text({...n,label:t.t("editor.approval.dueDays"),type:"number",min:0,max:365,value:E(i),set:r=>{let o=Math.round(Number(r));e(r.trim()===""||!Number.isFinite(o)?null:o)}})}function In(t,e){let{store:i,t:n}=t,r=We(e),o=c=>i.updateStep(e.name,l=>ft(l,c(We(l)))),s=c=>`task-${c}`,a=c=>`${e.name}|task|${c}`,d=()=>{let c=Jt("",r.map(l=>N(l.key)));i.setChoice(a(c),"new"),o(l=>[...l,{key:c,title:"",role:""}])},u=(c,l)=>{let h=N(c.key),p=N(c.title),f=p.trim()||n("editor.tasks.item",{n:l+1}),b=i.choice(a(h))!==void 0,v=pn(r,l),y=S=>{let T=v[S];return T===void 0||b&&T==="empty"?null:n(`editor.tasks.problem.${T}`)},k=S=>o(T=>T.map((I,$)=>$===l?{...I,...S}:I)),_=()=>{b&&p.trim()!==""&&(i.setChoice(a(h),void 0),k({key:Jt(p,r.filter((S,T)=>T!==l).map(S=>N(S.key)))}))};return m`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${n("editor.tasks.item",{n:l+1})}
      data-task=${l}
      @focusout=${S=>S.target.id===`${s(l)}-title`?_():void 0}
    >
      ${t.text({id:`${s(l)}-title`,label:n("editor.tasks.title"),error:y("title"),value:p,set:S=>k({title:S})})}
      ${wt(t,{id:`${s(l)}-role`,value:N(c.role),hint:l===0?n("editor.tasks.role.hint"):null,error:y("role"),set:S=>k({role:S})})}
      ${kt(t,{id:`${s(l)}-due`,value:c.dueDays,hint:l===0?n("editor.tasks.dueDays.hint"):null,error:y("dueDays"),set:S=>o(T=>T.map((I,$)=>{let{dueDays:P,...C}=I;return $!==l?I:S===null?C:{...C,dueDays:S}}))})}
      ${t.text({id:`${s(l)}-key`,label:n("editor.tasks.key"),hint:l===0?n("editor.tasks.key.hint"):null,error:y("key"),mono:!0,value:h,set:S=>k({key:S})})}
      <div class="tools wide">
        ${t.order(s,l,r.length,f,S=>o(T=>J(T,l,S)))}
        ${t.remove(n("editor.tasks.remove",{name:f}),()=>o(S=>S.filter((T,I)=>I!==l)),"task-add")}
      </div>
    </div>`};return m`<section class="block" aria-labelledby="tasks-title">
    <h4 id="tasks-title" part="subtitle">${n("editor.tasks.heading")}</h4>
    ${t.hint(n(r.length===0?"editor.tasks.empty":"editor.tasks.hint"))} ${r.map(u)}
    ${r.length<50?t.add("task-add",n("editor.tasks.add"),d,`${s(r.length)}-title`):g}
  </section>`}var Cr=["==","!=",">","<",">=","<="];function Wn(t,e){let{store:i,t:n}=t,r=e.type==="interactive",o=e.fields.some(p=>p.required===!0&&p.type!=="display"),s=i.model.steps.map(p=>p.name),a=p=>i.updateStep(e.name,f=>({...f,transitions:p(f.transitions)})),d=(p,f)=>a(b=>b.map((v,y)=>y===p?{...v,...f}:v)),u=()=>a(p=>[...p,{to:s.find(f=>f!==e.name)??"",event:r?"submit":null,mode:"else",condition:{field:"",op:"==",value:""},raw:"true",label:""}]),c=(p,f,b)=>{if(b==="raw"){let v=f.condition.field.trim()!=="";d(p,{mode:b,raw:v?be(f.condition):f.raw})}else d(p,{mode:"assistant",condition:Ft(f.raw)})},l=(p,f)=>{if(p.mode==="else")return t.readOnly?t.hint(n("editor.transitions.unconditional")):m`<div class="actions wide" part="actions">
            <button
              type="button"
              part="button"
              data-condition
              @click=${()=>{d(f,{mode:"assistant"}),t.focus(`#t${f}-field`)}}
            >
              ${n("editor.transitions.addCondition")}
            </button>
          </div>`;let b=t.select({id:`t${f}-mode`,label:n("editor.transitions.mode"),value:p.mode,options:[{value:"assistant",label:n("editor.transitions.mode.assistant")},{value:"raw",label:n("editor.transitions.mode.raw")}],set:y=>c(f,p,y)});if(p.mode==="raw")return m`${b}
      ${t.text({id:`t${f}-raw`,label:n("editor.transitions.expression"),value:p.raw,mono:!0,placeholder:"context['x'] == 'y'",set:y=>d(f,{raw:y})})}`;let v=y=>d(f,{condition:{...p.condition,...y}});return m`${b}
      ${t.text({id:`t${f}-field`,label:n("editor.transitions.field"),value:p.condition.field,mono:!0,list:"variables",set:y=>v({field:y})})}
      ${t.select({id:`t${f}-op`,label:n("editor.transitions.op"),value:p.condition.op,options:Cr.map(y=>({value:y,label:n(`editor.transitions.op.${y}`)})),set:y=>v({op:y})})}
      ${t.text({id:`t${f}-value`,label:n("editor.transitions.value"),hint:n("editor.transitions.valueHint"),value:p.condition.value,set:y=>v({value:y})})}
      <p class="hint wide" part="hint">
        ${n("editor.transitions.expression")}:
        <output class="mono" data-expression>${be(p.condition)}</output>
      </p>`},h=new Map;for(let p of r?e.transitions:[]){let f=(p.event??"").trim();f!==""&&!h.has(f)&&h.set(f,p.label.trim()||f)}return m`<section class="block" aria-labelledby="transitions-title">
    <h4 id="transitions-title" part="subtitle">
      ${n(r?"editor.transitions.titleInteractive":"editor.transitions.title")}
    </h4>
    ${t.hint(n(e.transitions.length===0?"editor.transitions.empty":r?"editor.transitions.hintInteractive":"editor.transitions.hint"))}
    <datalist id="variables">
      ${i.variables.map(p=>m`<option value=${p.name}></option>`)}
    </datalist>
    ${e.transitions.map((p,f)=>m`<div
          class="box columns"
          part="group"
          role="group"
          aria-label=${n("editor.transitions.id",{n:f+1})}
          data-transition=${p.mode}
        >
          ${r?m`${t.text({id:`t${f}-event`,label:n("editor.transitions.event"),value:p.event??"",mono:!0,placeholder:"submit",set:b=>d(f,{event:b===""?null:b})})}
                ${t.text({id:`t${f}-label`,label:n("editor.transitions.button"),value:p.label,set:b=>d(f,{label:b})})}
                ${o?t.check({id:`t${f}-skip`,label:n("editor.transitions.skipRequired"),hint:n("editor.transitions.skipRequired.title"),checked:p.skipRequired===!0,wide:!0,set:b=>d(f,{skipRequired:b||void 0})}):g}`:g}
          ${l(p,f)}
          <div class="head wide">
            ${t.select({id:`t${f}-to`,label:n(p.mode==="else"?"editor.transitions.elseGoto":"editor.transitions.goto"),error:s.includes(p.to)?null:n("validation.target_unknown"),value:p.to,options:s.map(b=>({value:b,label:b})),...p.to===""?{none:n("editor.transitions.target.none")}:{},set:b=>d(f,{to:b})})}
            <div class="tools">
              ${t.order(b=>`t${b}`,f,e.transitions.length,n("editor.order.transition",{n:f+1}),b=>a(v=>J(v,f,b)))}
              ${t.remove(n("editor.transitions.remove"),()=>a(b=>b.filter((v,y)=>y!==f)),"transition-add")}
            </div>
          </div>
        </div>`)}
    ${t.add("transition-add",n("editor.transitions.add"),u,`t${e.transitions.length}-${r?"event":"to"}`)}
    ${h.size===0?g:m`<p class="hint" part="hint" data-buttons>
            ${n("editor.transitions.preview")}
            ${[...h.values()].map(p=>m` <span class="pill">${p}</span>`)}
          </p>`}
  </section>`}var Mr=["text","number","date","select","boolean","file","display"],Or={60:"minutes",3600:"hours",86400:"days"};function Ln(t,e,i){let{store:n,t:r}=t,o=we(e),s=l=>n.updateStep(e.name,h=>({...h,...l})),a=n.issues.filter(l=>l.step===e.name),d=o==="approval"||o==="tasks"||Mt.includes(o),u=d?[o]:Di.filter(l=>l===o||n.offers(l)),c=()=>{let l=i.draft.name??e.name;if(l!==e.name){let h=n.rename(e.name,l);i.setDraft(h===null?{}:{name:l,nameError:h})}};return m`<h3 id="step-title" part="subtitle" class="kind" data-kind=${o}>
      ${fe(o)} ${e.name}
      <span class="pill" part="pill">${r(`step.kind.${o}`)}</span>
    </h3>
    ${a.length===0?g:m`<ul class="issues" part="issues" aria-label=${r("editor.step.issues")}>
            ${a.map(l=>m`<li class=${l.severity==="error"?"error":"hint"}>${l.message}</li>`)}
          </ul>`}
    <div
      class="columns"
      @focusout=${l=>Nn(l)?c():void 0}
      @keydown=${l=>Nn(l)&&l.key==="Enter"?c():void 0}
    >
      ${t.text({id:"step-name",label:r("editor.step.name"),hint:r(e.name===n.model.startStep?"editor.step.nameHintStart":"editor.step.nameHint",{name:e.name}),error:i.draft.nameError??null,mono:!0,value:i.draft.name??e.name,set:l=>i.setDraft({name:l})})}
      ${t.select({id:"step-kind",label:r("editor.step.kind"),value:o,disabled:d,options:u.map(l=>({value:l,label:r(`step.kind.${l}`)})),set:l=>n.setKind(e.name,l)})}
      ${o==="approval"?Ir(t,e,s):g} ${Wr(t,e,s,i)}
      ${Nr(t,e,o,s,i)}
    </div>
    ${e.type==="interactive"&&o==="interactive"?Vr(t,e,s):g}
    ${o==="tasks"?In(t,e):g} ${Wn(t,e)}`}var Nn=t=>t.target.id==="step-name";function Ir(t,e,i){let{t:n}=t;return m`${wt(t,{id:"role",hint:n("editor.approval.role.hint"),value:e.role??"",set:r=>i({role:r})})}
  ${kt(t,{id:"due-days",hint:n("editor.approval.dueDays.hint"),value:e.dueDays,set:r=>t.store.updateStep(e.name,({dueDays:o,...s})=>r===null?s:{...s,dueDays:r})})}`}function Wr(t,e,i,n){let{store:r,t:o}=t,s=["interactive","approval","tasks"].includes(e.type),a=e.publicVisible===null?"default":e.publicVisible?"show":"hide";return m`${t.select({id:"step-public",label:o("editor.step.public"),value:a,options:["default","show","hide"].map(d=>({value:d,label:o(`editor.step.public.${d}`)})),set:d=>i({publicVisible:d==="default"?null:d==="show"})})}
  ${!s&&a!=="show"?g:m`${t.select({id:"step-template",label:o("editor.step.template"),hint:o("editor.step.template.hint"),value:e.pageTemplateId,none:o("editor.step.template.none"),options:Y(r.catalogs.templates.filter(d=>d.type==="page")),set:d=>i({pageTemplateId:d})})}
        ${t.text({id:"step-heading",label:o(s?"editor.step.title":"editor.step.titlePublic"),value:e.title,set:d=>i({title:d})})}
        ${t.text({id:"step-sensitive",label:o("editor.step.sensitive"),hint:o("editor.step.sensitive.hint"),mono:!0,value:n.draft.sensitive??e.sensitiveKeys.join(", "),set:d=>{n.setDraft({sensitive:d}),i({sensitiveKeys:d.split(",").map(u=>u.trim()).filter(u=>u!=="")})}})}
        ${t.area({id:"step-description",label:o("editor.step.description"),wide:!0,value:e.description,set:d=>i({description:d})})}`}
  ${e.type==="interactive"?t.check({id:"step-back",label:o("editor.step.back"),hint:o("editor.step.back.hint"),wide:!0,checked:e.backAllowed,set:d=>i({backAllowed:d})}):g}`}function Nr(t,e,i,n,r){switch(i){case"timer":return Lr(t,e);case"workflow":return Mn(t,e);case"data-check":return _n(t,e);case"data-write":return Pn(t,e);case"api-call":return On(t,e);case"otp-request":return Rn(t,e);case"otp-verify":return Cn(t,e);case"automatic":return Fr(t,e,n,r);default:return g}}function Lr(t,e){let{store:i,t:n}=t,r=e.delaySeconds,o=Number(i.choice(`${e.name}|unit`)),s=c=>r!==null&&r>0&&r%c===0,a=o&&(r??0)%o===0?o:s(86400)?86400:s(3600)||!r?3600:60,d=(c,l)=>{i.setChoice(`${e.name}|unit`,String(l)),i.updateStep(e.name,h=>on(h,Math.max(0,Math.round(Number.isFinite(c)?c:0))*l))},u=r===null?"":String(Math.round(r/a));return m`${e.until!==void 0&&r===null?t.hint(n("editor.timer.until",{until:e.until})):g}
  ${t.text({id:"timer-amount",label:n("editor.timer.wait"),type:"number",min:0,value:u,set:c=>d(Number(c),a)})}
  ${t.select({id:"timer-unit",label:n("editor.timer.unit"),value:String(a),options:Object.entries(Or).map(([c,l])=>({value:c,label:n(`editor.timer.${l}`)})),disabled:r===null,set:c=>d(Number(u),Number(c))})}`}function Fr(t,e,i,n){let{store:r,t:o}=t,{templates:s,definitions:a,actions:d,complete:u}=r.catalogs,c=d.filter(p=>!Xi.includes(p.key)),l=c.find(p=>p.key===e.action),h=E(e.config.templateId)!=="";return m`${t.select({id:"step-action",label:o("editor.action"),hint:c.length===0&&u?o("editor.action.empty"):null,value:e.action??"",none:o("editor.action.none"),options:c.map(p=>({value:p.key,label:p.label})),set:p=>i({action:p===""?null:p,config:{}})})}
  ${(l?.fields??[]).map(({name:p,label:f,type:b,options:v})=>{let y=`config-${p}`,k=E(e.config[p]),_=S=>r.setConfig(e,p,S);switch(b){case"boolean":return t.check({id:y,label:f,checked:e.config[p]===!0,wide:!0,set:_});case"html":return h?g:n.htmlField(p,f,k,_);case"textarea":return t.area({id:y,label:f,value:k,wide:!0,set:_});case"template-ref":return t.select({id:y,label:f,hint:k===""?null:o("editor.action.templateOverrides"),value:k,none:o("editor.action.templateInline"),options:Y(s.filter(S=>S.type==="email")),set:_});case"select":return t.select({id:y,label:f,error:Zt(v,k)?o("editor.action.choice.unknown"):null,value:k,none:o("editor.action.choice.none"),options:v??[],set:_});case"workflow-ref":return t.select({id:y,label:f,value:k,none:o("editor.workflow.none"),options:Y(a),set:_});default:return h&&p==="subject"?g:t.text({id:y,label:f,value:k,set:_})}})}`}function Vr(t,e,i){let{store:n,t:r}=t,{uploadHandlers:o,complete:s}=n.catalogs,a=()=>{let u="feld";for(let c=2;e.fields.some(l=>l.name===u);c++)u=`feld_${c}`;i({fields:[...e.fields,{name:u,label:r("editor.fields.new.label"),type:"text"}]})},d=(u,c)=>{let l=p=>i({fields:e.fields.map((f,b)=>b===c?{...f,...p}:f)}),h=o.find(p=>p.key===u.handler);return m`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${u.label||u.name}
      data-field=${c}
    >
      ${t.text({id:`field-${c}-name`,label:r("editor.fields.name"),mono:!0,value:u.name,set:p=>l({name:p})})}
      ${t.text({id:`field-${c}-label`,label:r("editor.fields.label"),value:u.label,set:p=>l({label:p})})}
      ${t.select({id:`field-${c}-type`,label:r("editor.fields.type"),hint:u.type==="display"?r("editor.fields.display.hint",{name:u.name}):null,value:u.type,options:Mr.map(p=>({value:p,label:r(`editor.fields.type.${p}`)})),set:p=>l({type:p})})}
      ${u.type==="file"?t.select({id:`field-${c}-handler`,label:r("editor.fields.handler"),hint:h?.description??(s?r(o.length===0?"editor.fields.handler.empty":"editor.fields.handler.missing"):null),value:u.handler??"",none:r("editor.fields.handler.none"),options:Fe(o.map(p=>({name:p.key,label:p.label}))),set:p=>l({handler:p||void 0})}):g}
      ${u.type==="display"?g:t.check({id:`field-${c}-required`,label:r("editor.fields.required"),hint:u.required?r(u.type==="boolean"?"editor.fields.required.hint.boolean":"editor.fields.required.hint"):null,checked:u.required===!0,set:p=>l({required:p||void 0})})}
      ${t.check({id:`field-${c}-sensitive`,label:r("editor.fields.sensitive"),hint:r("editor.fields.sensitive.hint"),checked:u.sensitive===!0,set:p=>l({sensitive:p||void 0})})}
      ${u.type==="select"?jr(t,u,c,p=>l({options:p})):Br(t,u)}
      <div class="tools wide">
        ${t.order(p=>`field-${p}`,c,e.fields.length,r("editor.order.field",{name:u.label||u.name}),p=>i({fields:J(e.fields,c,p)}))}
        ${t.remove(r("editor.fields.remove",{name:u.name}),()=>i({fields:e.fields.filter((p,f)=>f!==c)}),"field-add")}
      </div>
    </div>`};return m`<section class="block" aria-labelledby="fields-title">
    <h4 id="fields-title" part="subtitle">${r("editor.fields.title")}</h4>
    ${e.fields.map(d)}
    ${t.add("field-add",r("editor.fields.add"),a,`field-${e.fields.length}-name`)}
  </section>`}function jr(t,e,i,n){let{t:r}=t,o=dt(e.options),s=u=>`field-${i}-option-${u}`,a=(u,c)=>n(o.map((l,h)=>h===u?{...l,...c}:l)),d=Array.isArray(e.options)&&e.options.some(u=>typeof u=="string");return m`<div
    class="wide options"
    role="group"
    aria-labelledby="field-${i}-options"
    data-choices
  >
    <h5 id="field-${i}-options" part="subtitle">${r("editor.fields.options.title")}</h5>
    ${o.length===0?t.hint(r("editor.fields.options.none")):g}
    ${d?t.hint(r("editor.fields.options.texts")):g}
    ${o.map((u,c)=>{let l=De(u.value),h=De(u.label),p=h||l||r("editor.fields.option.name",{n:c+1}),f=ct(o,c);return m`<div
        class="option"
        role="group"
        aria-label=${r("editor.fields.option.name",{n:c+1})}
        data-option=${c}
      >
        ${t.text({id:`${s(c)}-value`,label:r("editor.fields.option.value"),hint:c===0?r("editor.fields.option.value.hint"):null,error:f&&r(f==="option_empty"?"editor.fields.option.empty":"editor.fields.option.duplicate"),mono:!0,value:l,set:b=>a(c,{value:b})})}
        ${t.text({id:`${s(c)}-label`,label:r("editor.fields.option.label"),hint:c===0?r("editor.fields.option.label.hint"):null,value:h,set:b=>a(c,{label:b})})}
        <div class="tools">
          ${t.order(s,c,o.length,p,b=>n(J(o,c,b)))}
          ${t.remove(r("editor.fields.option.remove",{name:p}),()=>n(o.filter((b,v)=>v!==c)),`field-${i}-option-add`)}
        </div>
      </div>`})}
    ${t.add(`field-${i}-option-add`,r("editor.fields.option.add"),()=>n([...o,{value:"",label:""}]),`${s(o.length)}-value`)}
  </div>`}function Br(t,e){if(e.options===void 0)return g;let{t:i}=t,n=xn(e.options).map(o=>`${o.value} \u2192 ${o.label}`).join(", "),r=Array.isArray(e.options)&&e.options.some(o=>typeof o=="string");return m`<div class="wide" data-options>
    ${t.hint(i("editor.fields.options",{list:n||"\u2013"}))}
    ${r?t.hint(i("editor.fields.options.position")):g}
    ${t.hint(i("editor.fields.options.hint"))}
  </div>`}var Fn=H`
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
`;var Hr={...et,...ii},qr=[...Pi,"approval","tasks"],Vn="wf.editor.flowCollapsed",Ur="editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error",$t=class extends tt{static styles=[Bi,Hi,ji,Fn];static properties={definitionId:{attribute:"definition-id",reflect:!0},version:{reflect:!0},overviewUrl:{attribute:"overview-url"},hideDelete:{type:Boolean,attribute:"hide-delete"},readOnly:{type:Boolean,attribute:"readonly"},draftsOnly:{type:Boolean,attribute:"drafts-only"}};#e=new Xe(this);#t=new it(this,{ask:()=>this.#e.ask({title:this.t("dialog.unsaved.title"),text:this.t("dialog.unsaved.text"),confirm:this.t("dialog.unsaved.discard"),cancel:this.t("action.cancel")}),discard:()=>this.#h(null)});#n=null;#r=null;#l=null;#o=null;#a=null;#d=null;#i=null;#m=mt;#p=!1;#g=null;#b=null;#u={step:""};#f=zr();#c="idle";constructor(){super(),this.definitionId=null,this.version=null,this.overviewUrl=null,this.hideDelete=!1,this.readOnly=!1,this.draftsOnly=!1}get catalog(){return Hr}get loaded(){return this.#i!==null}get dirty(){return this.#i?.dirty??!1}save(){return this.#t.save(()=>this.#w())}async#w(){let e=this.#i;if(e===null)return!1;let i=e.savedId,n=await e.save();return n==="stale"&&this.#i===e&&(n=await this.#e.ask({title:this.t("editor.stale.title"),text:this.t("editor.stale.text"),confirm:this.t("editor.stale.overwrite"),cancel:this.t("action.cancel")})&&this.#i===e?await e.save(!0):null),n===null||n==="stale"?!1:(this.#i===e&&(this.#o=n.id,this.#d===null&&this.#S()),this.emit("wf-definition-saved",{definitionId:n.id,version:n.version,status:n.status,created:n.id!==i}),!0)}async#y(e){let{version:i,activeVersion:n}=e,o=await this.#e.ask({title:this.t("editor.discard.title",{version:i??""}),text:n==null?this.t("editor.discard.text.off"):this.t("editor.discard.text.active",{active:n}),confirm:this.t("editor.discard"),cancel:this.t("action.cancel")})&&this.#i===e?await e.discard():null;if(o===null)return;let{below:s,gone:a}=o;if(this.#i===e){let d=this.#k(s);this.#h(d),await this.updateComplete,d.message={ok:!0,text:this.t(a?"editor.discard.gone":"editor.discard.done",{version:i??"",current:s.version})},this.requestUpdate(),this.moveFocus("h2")}this.emit("wf-definition-discarded",{definitionId:s.id,version:s.version,status:s.status})}async#s(e){let i=e.savedId??"",n=e.savedName.trim()||i;!await this.#e.ask(Mi(this.#v,n,e.totalInstances))||this.#i!==e||!await e.delete()||(this.#i===e&&(this.#h(null),this.#b=n,this.requestUpdate(),this.moveFocus("h2")),this.emit("wf-definition-deleted",{definitionId:i,name:n}))}async refresh(){let e=this.#n;if(e===null)return;this.#l?.abort();let i=this.#l=new AbortController,n=await mn(e,i.signal);i.signal.aborted||(this.#m=n,this.#p=!n.complete,this.#i!==null&&(this.#i.catalogs=n),this.requestUpdate())}forget(){this.#e.close(),this.#h(null),this.#m=mt,this.#p=!1}start(){this.stop(),this.#n=this.connect(),this.dirty?this.#i?.connect(this.#n):(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.refresh()}stop(){this.#n=null,this.#r?.abort(),this.#r=null,this.#l?.abort(),this.#l=null,this.#i?.connect(null)}updated(e){super.updated(e),ei(this.renderRoot),(this.definitionId||null)!==this.#o||(this.version||null)!==this.#a?this.#d===null&&this.#x():this.#d==="host"&&this.#t.asking&&this.#e.close()}async#x(){this.#d="host";let e=await this.#t.mayDiscard();this.#d=null,e&&(this.#o=this.definitionId||null,this.#a=this.version||null,this.#$()),this.#S()}#S(){this.definitionId=this.#o,this.version=this.#a,this.requestUpdate()}#h(e){this.#i?.connect(null),this.#i=e,this.#b=null,this.#u={step:""},e!==null&&(this.#E(e),e.catalogs=this.#m,e.connect(this.#n)),this.requestUpdate()}#E(e){e.locked=this.readOnly||this.settings.editorReadOnly===!0,e.onlyDrafts=this.draftsOnly||this.settings.draftsOnly===!0}#v=(e,i)=>this.t(e,i);#k(e){return new ht(e,this.#v,i=>this.errorText(i),()=>this.requestUpdate())}async#$(){this.#r?.abort();let e=this.#r=new AbortController,i=this.#n;if(this.#g=null,this.#h(null),i!==null){if(this.#o===null){this.#h(this.#k(null));return}try{let n=await(this.#a===null?i.definition(this.#o,e.signal):i.definitionVersion(this.#o,Number(this.#a),e.signal));e.signal.aborted||this.#h(this.#k(n))}catch(n){e.signal.aborted||(this.#g=this.errorText(M.from(n)),this.requestUpdate())}}}render(){let e=this.#i;return e!==null&&this.#E(e),m`${this.renderDiscarded()}
      ${this.renderBanner(this.#g,()=>this.#$())}
      ${this.#p?m`<div class="banner" part="banner" role="alert">
              <span>${this.t("editor.catalogs.failed")}</span>
              <button type="button" part="button" @click=${()=>{this.refresh()}}>
                ${this.t("runner.retry")}
              </button>
            </div>`:g}
      <section class="card" part="card" aria-labelledby="title">
        ${this.overviewUrl?m`<a class="open" part="link" href=${this.overviewUrl}
                >${this.t("nav.backToWorkflows")}</a
              >`:g}
        ${e===null?this.#b!==null?m`<h2 id="title" part="title" tabindex="-1">
                  ${this.t("workflow.delete.done",{name:this.#b})}
                </h2>`:m`<h2 id="title" part="title">${this.#o??this.t("editor.newTitle")}</h2>
                  ${this.#g===null?m`<p class="hint" part="hint">${this.t("editor.loading")}</p>`:g}`:Qe(e,this.#A(new yt(e,this.#v,(...i)=>this.moveFocus(...i))))}
      </section>
      ${this.#e.render()}`}#A(e){let{store:i}=e;return m`${this.#T(e)} ${this.#D(e)}
    ${i.view==="json"?this.#R(e):this.#C(e)}`}#T(e){let{store:i,t:n}=e,{model:r}=i,o=s=>m`<button
        type="button"
        part="button"
        data-view=${s}
        aria-pressed=${String(i.view===s)}
        @click=${()=>i.setView(s)}
      >
        ${n(`editor.view.${s}`)}
      </button>`;return m`<header part="head">
      <h2 id="title" part="title" tabindex="-1">
        ${r.name.trim()||r.id.trim()||n("editor.newTitle")}
        <span class="pill" part="pill" title=${n("editor.version.title")}
          >${i.version===null?n("editor.version.new"):`v${i.version}`}</span
        >
      </h2>
      ${i.savedStatus===null?i.readOnly?m`<p class="state" part="text" data-state>${n("editor.readOnly.host")}</p>`:g:m`<p class="state" part="text" data-state>
              <span class="pill ${i.savedStatus}" part="pill"
                >${n(`status.definition.${i.savedStatus}`)}</span
              >
              ${this.#P(i)}
            </p>`}
      <div class="columns">
        ${i.view==="json"||i.readOnly?g:m`${i.isNew?e.text({id:"definition-id",label:n("editor.id"),mono:!0,placeholder:n("editor.id.placeholder"),value:r.id,set:s=>i.update(a=>({...a,id:s}))}):g}
              ${e.text({id:"definition-name",label:n("editor.name"),value:r.name,set:s=>i.update(a=>({...a,name:s}))})}`}
        ${i.readOnly?g:i.draftsOnly?e.hint(n("editor.draftsOnly")):e.select({id:"definition-status",label:n("editor.status.label"),hint:this.#_(i),value:i.status,options:["active","draft","inactive"].map(s=>({value:s,label:n(`status.definition.${s}`)})),set:s=>i.setStatus(s)})}
      </div>
      <div class="actions" part="actions">
        ${i.readOnly?g:m`<button
                type="button"
                class="primary"
                part="button button-primary"
                data-save
                aria-disabled=${i.saving?"true":g}
                @click=${()=>{this.save()}}
              >
                ${n("action.save")}
              </button>`}
        ${i.discardable?m`<button
                type="button"
                part="button"
                data-discard
                aria-disabled=${i.saving?"true":g}
                @click=${()=>{this.#y(i)}}
              >
                ${n("editor.discard")}
              </button>`:g}
        ${i.deletable&&!this.hideDelete&&this.settings.hideDelete!==!0?m`<button
                type="button"
                part="button button-delete"
                data-delete
                aria-disabled=${i.saving?"true":g}
                @click=${()=>{this.#s(i)}}
              >
                ${n("workflow.delete")}
              </button>`:g}
        <div class="views" role="group" aria-label=${n("editor.view.label")}>
          ${o("visual")} ${o("json")}
        </div>
        <span role="status" part="hint" class="hint"
          >${i.dirty?n("state.unsaved"):g}</span
        >
      </div>
    </header>`}#_({status:e,version:i,activeVersion:n}){return e==="inactive"&&n!=null&&n!==i?this.t("editor.status.inactive.hint.draft",{version:n}):this.t(`editor.status.${e}.hint`)}#P({archived:e,locked:i,version:n,activeVersion:r}){if(r===void 0)return this.t("editor.readOnly");let o=i&&!e?`${this.t("editor.readOnly.host")} `:"";if(r!==null&&r===n)return o+this.t(e?"editor.state.readOnlyActive":"editor.state.active");let s=r===null?this.t("editor.state.off"):this.t("editor.state.activeIs",{version:r});return e?`${this.t("editor.readOnly")} ${s}`:o+s}#D({store:e,t:i}){let{message:n}=e;return m`<div class="message">
      <div role="status">${n?.ok?m`<p part="notice">${n.text}</p>`:g}</div>
      ${n?.undo?m`<button
              type="button"
              part="button"
              data-undo
              @click=${()=>{n.undo?.(),this.#u={step:""},this.moveFocus(".step .open[aria-current]","h2")}}
            >
              ${i("action.undo")}
            </button>`:g}
      ${n&&!n.ok?m`<div class="banner" part="banner" role="alert">${n.text}</div>`:g}
    </div>`}#R({store:e,t:i}){return m`<div class="field" part="field">
      <label class="field-label" part="field-label" for="json">${i("editor.json.label")}</label>
      <textarea
        id="json"
        class="mono json"
        part="input source"
        spellcheck="false"
        ?readonly=${e.readOnly}
        aria-describedby="json-hint"
        .value=${ue(e.jsonText)}
        @input=${n=>e.setJson(n.target.value)}
      ></textarea>
      ${e.readOnly?g:m`<span id="json-hint" class="hint" part="hint">${i("editor.json.hint")}</span>`}
    </div>`}#C(e){let{store:i,t:n}=e,r=i.errors.filter(a=>a.step===null),o=new Set(i.errors.flatMap(a=>a.step??[])).size,{step:s}=i;return s!==null&&this.#u.step!==s.name&&(this.#u={step:s.name}),m`${i.errors.length===0||i.readOnly?g:m`<div class="issues" part="issues" data-issues>
              ${o===0?g:m`<p class="error" part="error">
                      ${n(o===1?"editor.issues.titleOne":"editor.issues.title",{n:o})}
                    </p>`}
              ${r.map(a=>m`<p class="error" part="error">${a.message}</p>`)}
              ${i.target==="active"?m`<p class="hint" part="hint">${n("editor.issues.activeBlocked")}</p>`:g}
            </div>`}
      ${bn(e,this.#f,()=>this.#W())}
      <div class="layout" part="layout" @focusout=${()=>this.requestUpdate()}>
        <div>${En(e)}</div>
        <div class="detail" part="detail" role="region" aria-labelledby="step-title">
          ${s===null?m`<h3 id="step-title" part="subtitle">${n("editor.detail.empty.title")}</h3>
                  ${e.hint(n("editor.detail.empty.text"))}`:Qe(i.selection,Ln(e,s,{draft:this.#u,setDraft:a=>{this.#u={...a,step:i.selected??""},this.requestUpdate()},htmlField:(a,d,u,c)=>this.#O(e,a,d,u,c)}))}
        </div>
      </div>
      ${i.readOnly?g:this.#M(e)}`}#M({store:e,t:i}){return m`<section class="block" aria-labelledby="add-title">
      <h3 id="add-title" part="subtitle">${i("editor.add.title")}</h3>
      <div class="cards">
        ${qr.filter(n=>e.offers(n)).map(n=>m`<button
              type="button"
              class="add-step"
              part="button button-step"
              data-kind=${n}
              @click=${()=>{e.add(n),this.moveFocus("#step-name"),this.updateComplete.then(()=>this.renderRoot.querySelector("#step-title")?.scrollIntoView?.({block:"nearest"}))}}
            >
              <span class="kind"
                >${fe(n)}
                ${i(n==="otp-request"?"editor.add.otp":`step.kind.${n}`)}</span
              >
              <span class="hint" part="hint">${i(`step.kind.${n}.description`)}</span>
            </button>`)}
      </div>
    </section>`}#O(e,i,n,r,o){return this.#c==="idle"&&this.#I(),this.#c!=="ready"?e.area({id:"html-source",label:n,hint:this.#c==="failed"?this.t("editor.html.failed"):null,mono:!0,wide:!0,value:r,set:o}):m`<div class="field wide" part="field">
      <span class="field-label" part="field-label">${n}</span>
      ${Qe(`${e.store.selection}|${i}`,m`<wf-html-field
          exportparts=${Ur}
          .value=${r}
          .label=${n}
          .readOnly=${e.readOnly}
          .placeholders=${e.store.variables.map(s=>s.name)}
          .uploadImage=${this.settings.uploadImage??null}
          .t=${this.#v}
          @wf-html-input=${s=>o(s.detail)}
        ></wf-html-field>`)}
    </div>`}async#I(){if(customElements.get("wf-html-field")){this.#c="ready";return}this.#c="loading";try{await import("./wf-templates.js?v=403210f9fb5d"),this.#c="ready"}catch(e){console.error(e),this.#c="failed"}this.requestUpdate()}#W(){this.#f=!this.#f;try{localStorage.setItem(Vn,this.#f?"1":"0")}catch{}this.requestUpdate()}};function zr(){try{return localStorage.getItem(Vn)==="1"}catch{return!1}}customElements.get("wf-editor")||customElements.define("wf-editor",$t);export{ii as MESSAGES_EDITOR,M as WfApiError,$t as WfEditor,rr as configureWorkflowElements};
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
