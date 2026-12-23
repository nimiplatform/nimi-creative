// Original vector plate, “The last paper plane”. Edit colors and paths here.
// Run from web/ with node art/plane.mjs. The runtime uses only the baked, portable print.
import fs from 'node:fs'
import { chromium } from 'playwright'
let seed=1717
const pick=()=>((seed=seed*48271%2147483647)/2147483647)
const loops=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('')
const tree=(x,y,scale=1)=>`<g transform="translate(${x} ${y}) scale(${scale})">
 <path d="M-6 14l1-134h13l3 134z" fill="#254c49"/><path d="M2 -53l-29-34m29 51l37-44" stroke="#254c49" stroke-width="6"/>
 <path d="M-10-55Q-40-41-53-76Q-76-89-51-115Q-45-142-22-138Q-4-169 18-145Q51-152 51-119Q81-99 51-84Q54-59 33-62Q16-46-10-55" fill="#257662"/>
 <path d="M-58-93Q-66-132-37-130Q-33-150-13-145Q-7-163 18-145Q40-147 46-128Q44-101 17-108Q3-75-24-92Q-48-73-58-93" fill="#63a85c"/>
 <path d="M-54-115Q-50-136-35-133Q-28-150-10-143Q2-164 20-146L5-128L-15-129L-23-113L-34-117L-43-108" fill="#c6d665"/>
 ${loops(53,()=>`<ellipse cx="${Math.round(95*pick()-46)}" cy="${-Math.round(76+pick()*58)}" rx="${(1+pick()*5).toFixed(1)}" ry="2.1" transform="skewY(${Math.floor(pick()*10)-6})" fill="${pick()>.57?'#f5dd78':'#11554c'}" opacity=".52"/>`)}
 </g>`
const windows=(x,y,N,dx=49)=>`<g transform="translate(${x} ${y})">${loops(N,i=>`<g transform="translate(${i*dx} 0)">
 <path fill="#225069" d="M0 0h33v34H0z"/><path fill="${i%3?'#94cbd2':'#f9c261'}" d="M2 5h13v26H2zM17 5h13v26H17z"/>
 <path fill="#316176" d="M0 14h33v2H0z"/><path d="M-2 33h37v4H-2z" fill="#d78f59"/></g>`)}</g>`
const cloud=(x,y,s)=>`<path transform="translate(${x} ${y})scale(${s})" d="M0 0q5-16 31-19q3-31 41-24q30-49 66-19q32-10 41 23q42-11 53 19q35-3 52 20Z" fill="#fff9df"/>`
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600" width="1200" height="600">
<defs>
 <linearGradient id="air" x2="0" y2="1"><stop stop-color="#439fce"/><stop offset=".79" stop-color="#bce0da"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#278eab"/><stop offset="1" stop-color="#94d8cb"/></linearGradient>
 <pattern id="screen" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="1.6" cy="1.6" r=".88" fill="#1b5261" opacity=".42"/></pattern>
 <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".49" numOctaves="3" seed="67" stitchTiles="stitch"/></filter>
</defs>
<path d="M0 0h1200v600H0z" fill="url(#air)"/>
<circle cx="186" cy="140" r="77" fill="#ffda75"/>
${cloud(63,307,1.38)}${cloud(456,308,.85)}${cloud(734,248,1.64)}${cloud(953,93,.49)}
<path d="M0 248h91l58-17 33 3 89-17 62 18 110 11 21 9H0Zm323 12h121l19-10h129l24 10h-77l-98 7Z" fill="#fffadf" opacity=".73"/>
<path d="M0 349q162-87 232-46q22-12 65 13q111-73 166-30q22-12 80 32q92-22 158 7q170-90 240-50l260-5v130H0Z" fill="#6aabb2"/>
<path d="M0 357l57-51 149 45q59-32 108-10l49 11 115-43q67-26 119 25l23-12 66 34q38-28 64-21l136-4v68H0Z" fill="#408a95"/>
<path d="M0 362h1200v122H0z" fill="url(#sea)"/>
${loops(101,()=>`<path d="M${Math.round(pick()*720)} ${Math.round(pick()*90)+363}h${Math.round(pick()*52)}" stroke="#fff7c8" stroke-width="${1+Math.floor(pick()*2)}" opacity="${(.2+pick()*.6).toFixed(2)}"/>`)}
<g stroke="#1e5066" stroke-width="3"><path d="M346 333v62"/><path d="M325 394h45l-8 8h-28z" fill="#c95136"/></g>
<path d="M343 337l-27 51h27z" fill="#fff5db"/><path d="M350 353l20 35h-20z" fill="#ffe395"/>
<path d="M0 430Q140 393 310 438Q423 452 556 411L794 381H1200V600H0Z" fill="#256f5f"/>
<path d="M0 467Q159 421 435 453L1200 422V600H0Z" fill="#99bd5a"/>
<path d="M0 497L1200 452V483L0 538Z" fill="#fff0b0"/>
<g transform="translate(697 218)">
 <path d="M33 71H549V248H30Z" fill="#f5d399"/><path d="M30 71h514v16H30z" fill="#d88d58"/>
 <path d="M0 71L37 35H533V71Z" fill="#c44d35"/><path d="M-3 66h530v10H-3z" fill="#8a4030"/>
 ${loops(3,i=>windows(43,96+i*51,11))}
 <path d="M17 129H514m-497 51H514m-497 51H514" stroke="#fff5cd" stroke-width="10"/>
 <path d="M85 246V4h124v242" fill="#fff0bd"/><path d="M179 2h29v242h-29z" fill="#d68951"/>
 <path d="M72 13L132-63L189 13Z" fill="#e96940"/><path d="M132-63h16l75 76h-34Z" fill="#a53f31"/>
 <path d="M72 12h151" stroke="#903a2e" stroke-width="7"/>
 <path stroke="#4f4a36" stroke-width="4" d="M133-59V-130"/><path d="M135-130q24 1 36 10l-7 5 24 8q-33-6-53 3z" fill="#fd6338"/>
 <circle cx="132" cy="61" r="31" fill="#fffbea" stroke="#28505d" stroke-width="6"/>
 ${loops(12,i=>`<path d="M132 36v4" transform="rotate(${i*30} 132 61)" stroke="#28505d" stroke-width="2.4"/>`)}
 <path d="M132 42v19l15 7" fill="none" stroke="#193846" stroke-width="4" stroke-linecap="round"/>
 <path d="M97 246v-48a35 35 0 0 1 70 0v48z" fill="#265768"/><path d="M133 202v38M99 207h65" stroke="#f2b47c" stroke-width="4"/>
 ${windows(95,112,2,42)}<path d="M77 241h138v8H77zM70 251h156v7H70z" fill="#da935b"/>
</g>
${tree(512,449,.63)}${tree(591,445,.89)}${tree(682,448,1.16)}${tree(756,450,.69)}${tree(967,453,.8)}${tree(1062,451,1.3)}${tree(1180,449,1.92)}
<path d="M0 512L1200 470V600H0Z" fill="#dc754c"/>
<path d="M144 600Q350 483 1200 484V600Z" fill="#e98655"/>
<path d="M579 600Q572 509 1200 509V600Z" fill="#6ca57b"/>
<g fill="none" stroke="#ffe6ac" stroke-width="4">${loops(4,i=>`<path d="M${578-i*89} 620Q${492-i*64} ${509-i*9} 1210 ${509-i*8}"/>`)}</g>
<g transform="translate(466 403)"><path d="M-14 104h99" stroke="#9e503b" stroke-width="5"/><path d="M0 100V-29h21" fill="none" stroke="#225968" stroke-width="7"/><rect x="5" y="-43" width="65" height="48" rx="2" fill="#fff2cb" stroke="#325268" stroke-width="3"/><rect x="28" y="-19" width="22" height="21" fill="none" stroke="#d25237" stroke-width="3"/><path d="M29 4l5 18h13l6-18" fill="none" stroke="#fffed9" stroke-width="3"/><path d="M23 3h33" stroke="#c94325" stroke-width="5"/></g>
<path d="M0 596l494-77 43 7-305 74H0" fill="#854534" opacity=".48"/>
${tree(114,562,2.28)}${tree(3,582,3.4)}${tree(239,512,.88)}
<path d="M0 524Q83 498 155 555Q214 523 252 578L356 600H0Zm903 76q47-41 107-36q55-63 110-26q26-47 80-61v123" fill="#155a51"/>
${loops(135,i=>{let x=Math.floor(pick()*284);return `<ellipse rx="${Math.floor(pick()*12)+2}" ry="4" cx="0" cy="0" transform="translate(${i%2?x:1200-x} ${Math.floor(516+x*.225+pick()*65)}) rotate(${Math.floor(pick()*130-75)})" fill="${['#a4bd58','#5d9f55','#fecb44','#297553','#f7723c'][i%5]}"/>`})}
<path d="M-20-10h307C285 58 243 55 225 45Q222 94 150 81Q124 152 82 126Q69 177-16 184Z" fill="#1f6c5e"/>
<path d="M0 78Q109 95 182-9H0Z" fill="#174e4a"/><path d="M64 28C153 140 283 72 327 106" stroke="#295b43" stroke-width="11" fill="none"/>
${loops(42,i=>`<ellipse cx="0" cy="0" rx="19" ry="9" transform="translate(${110+i*5+Math.floor(pick()*43)} ${Math.floor(pick()*57+54)}) rotate(${pick()*120-65})" fill="${['#408447','#2d735a','#659e47','#acc952'][i%4]}"/>`)}
<path d="M0 0h1200v600H0Z" fill="url(#screen)" opacity=".36"/>
<path d="M127 329C257 174 415 310 408 195C398 107 251 226 492 194" stroke="#fff5d3" stroke-width="4" stroke-dasharray="11 14" fill="none" stroke-linecap="round"/>
<g transform="translate(481 142) rotate(-9)">
<path d="M-14 8L312-22L72 71Z" fill="#fffcec"/><path d="M72 71L312-22L78 126Z" fill="#74a1bd"/>
<path d="M78 126L105 65L312-22Z" fill="#244b70"/><path d="M94 64L312-22L188 134Z" fill="#fff9df"/>
<path d="M94 64L312-22L156 76Z" fill="#d2dfde"/>
<path d="M-14 8L312-22L136 22Z" fill="#fcf4ca"/></g>
<g fill="none" stroke="#255371" stroke-width="3" stroke-linecap="round"><path d="M959 133q11-5 18 4q3-13 16-17M1012 100q12-3 17 4q1-9 12-14M414 59q11-6 16 6q6-14 19-14"/></g>
<path d="M0 0h1200v600H0z" fill="#fff" filter="url(#paper)" opacity=".23" style="mix-blend-mode:multiply"/>
</svg>`
fs.writeFileSync('art/paper-plane.svg',svg)
const browser=await chromium.launch()
try{
 const tab=await browser.newPage({viewport:{width:1440,height:720}})
 await tab.setContent('<style>body{margin:0}svg{display:block;width:100%;height:auto}</style>'+svg)
 await tab.screenshot({path:'public/art/paper-plane.jpg',quality:90})
}finally{await browser.close()}
