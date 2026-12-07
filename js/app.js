// Lazymc Studio: the app. Formula library (SIMS), 2D/3D simulations, Graph mode and the formula builder.
{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(v,d=2)=>isFinite(v)?(Math.round(v*10**d)/10**d).toFixed(d).replace('-','−'):'—';
const SUP={'-':'⁻','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
const nf=(v,d=2)=>{if(!isFinite(v))return'—';const a=Math.abs(v);if(a&&(a<1e-3||a>=1e9)){const[m,e]=v.toExponential(2).split('e');return m.replace('-','−')+' × 10'+String(+e).split('').map(c=>SUP[c]).join('')}return Number(v).toLocaleString('en-US',{maximumFractionDigits:d}).replace('-','−')};
const tex=(el,s,fallback)=>{if(window.katex&&s){try{katex.render(s,el,{throwOnError:false});return}catch(e){}}el.textContent=fallback||s};
const COLORS=['#ffffff','#a9d4ff','#cfc6ff','#b9f2dc','#ffc9de','#fff1b8'];
const C={ink:'#f5f5f7',mute:'#9a9aa4',wire:'#5c5c65',acc:'#ffffff',mint:'#b9f2dc',lil:'#cfc6ff',sky:'#a9d4ff',yel:'#fff1b8',bg:'#000000'};
const T=4*Math.PI;
const PRESETS=[
  {name:'Travelling wave',text:'y = A*sin(B*x - t)',p:{A:2,B:1}},
  {name:'Damped spring',text:'y = 3*exp(-k*abs(x))*cos(w*x + 2t)',p:{k:0.25,w:2}},
  {name:'Breathing rose',text:'r = R*cos(n*theta + t)',p:{R:4,n:3}},
  {name:'Moving bell curve',text:'y = H*exp(-(x - 4*sin(t))^2 / s)',p:{H:3,s:2}},
  {name:'Beats',text:'y = sin(5x - t) + sin(5.4x - t)',p:{}},
  {name:'Growing spiral',text:'r = 0.4*theta + sin(t)',p:{}}
];
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,atan2:Math.atan2,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,exp:Math.exp,ln:Math.log,log10:Math.log10,log2:Math.log2,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign,min:Math.min,max:Math.max,pow:Math.pow,
  mod:(a,b)=>((a%b)+b)%b,sec:a=>1/Math.cos(a),csc:a=>1/Math.sin(a),cot:a=>1/Math.tan(a),log:(a,b)=>b===undefined?Math.log(a):Math.log(a)/Math.log(b)};
const CONST={pi:Math.PI,e:Math.E,tau:2*Math.PI,phi:(1+Math.sqrt(5))/2};
const OPS={add:(a,b)=>s=>a(s)+b(s),subtract:(a,b)=>s=>a(s)-b(s),multiply:(a,b)=>s=>a(s)*b(s),divide:(a,b)=>s=>a(s)/b(s),pow:(a,b)=>s=>Math.pow(a(s),b(s)),mod:(a,b)=>s=>FN.mod(a(s),b(s)),unaryMinus:a=>s=>-a(s),unaryPlus:a=>a};
const norm=s=>s.replace(/π/g,'pi').replace(/θ/g,'theta').replace(/λ/g,'lam').replace(/[·×]/g,'*').replace(/−/g,'-').replace(/²/g,'^2').replace(/³/g,'^3').trim();

/* Turns a parsed formula into a plain function. Only maths runs, never page code. */
function comp(n,vars){
  if(n.type==='ConstantNode'){const v=Number(n.value);if(isNaN(v))throw new Error('Only numbers are allowed here');return()=>v}
  if(n.type==='ParenthesisNode')return comp(n.content,vars);
  if(n.type==='SymbolNode'){const k=n.name;if(vars.includes(k))return s=>s[k];if(k in CONST){const v=CONST[k];return()=>v}return s=>s.p&&s.p[k]}
  if(n.type==='OperatorNode'){const op=OPS[n.fn];if(!op)throw new Error('The "'+n.op+'" sign is not supported yet');return op(...n.args.map(c=>comp(c,vars)))}
  if(n.type==='FunctionNode'){
    const name=n.fn&&n.fn.name||n.name,f=FN[name];
    if(!f)throw new Error('Unknown function "'+name+'"');
    const a=n.args.map(c=>comp(c,vars));
    if(a.length===1){const g=a[0];return s=>f(g(s))}
    return s=>f(...a.map(g=>g(s)));
  }
  throw new Error('This part is not supported yet: '+n.toString());
}
const symbols=(node,skip)=>{const out=[];node.traverse((n,path,parent)=>{if(n.type==='SymbolNode'&&!(parent&&parent.type==='FunctionNode'&&path==='fn')&&!skip.includes(n.name)&&!(n.name in CONST)&&!out.includes(n.name))out.push(n.name)});return out};
function parse(text){
  const src=norm(text);let kind='y',rhs=src;
  const m=src.match(/^([a-zA-Z]+)\s*(?:\(\s*[a-zA-Z]+\s*\))?\s*=(.*)$/);
  if(m){if(m[1]==='r')kind='r';else if(m[1]!=='y'&&m[1]!=='f')throw new Error('Start with "y =" for a graph or "r =" for a polar curve');rhs=m[2]}
  if(!rhs.trim())throw new Error('Write the formula after the "=" sign');
  const node=math.parse(rhs),vars=kind==='r'?['theta','t']:['x','t'];
  let tx='';try{tx=kind+' = '+node.toTex({parenthesis:'keep',implicit:'hide'})}catch(e){}
  return{kind,fn:comp(node,vars),params:symbols(node,vars),tex:tx};
}

/* ================= SIMULATE: formula catalogue ================= */
const I_=(n,u,v,min,max,st,s)=>({n,u,v,min,max,st,s});
const SIMS=[
 {id:'ohm',cat:'Electricity',name:"Ohm's law",dim:2,f:'V = I*R',tex:'V = I\\,R',out:['V','Voltage','V'],in:{I:I_('Current','A',2,0,10,0.1),R:I_('Resistance','Ω',6,1,50,1)},draw:(v,r,t)=>circuit(v.I,r,'res',v.R,t)},
 {id:'power',cat:'Electricity',name:'Electric power',dim:2,f:'P = I^2*R',tex:'P = I^2 R',out:['P','Power','W'],in:{I:I_('Current','A',2,0,10,0.1),R:I_('Resistance','Ω',10,1,50,1)},draw:(v,r,t)=>circuit(v.I,v.I*v.R,'bulb',r,t)},
 {id:'dist',cat:'Motion',name:'Distance travelled',dim:2,f:'d = v*t',tex:'d = v\\,t',out:['d','Distance','m'],in:{v:I_('Speed','m/s',5,0.5,30,0.5),t:I_('Time','s',6,1,20,0.5)},draw:drawDist},
 {id:'newton',cat:'Motion',name:"Newton's second law",dim:2,f:'F = m*a',tex:'F = m\\,a',out:['F','Force','N'],in:{m:I_('Mass','kg',4,0.5,20,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1)},draw:drawNewton},
 {id:'proj',cat:'Motion',name:'Projectile range',dim:2,f:'R = v^2*sin(2*th*pi/180)/g',tex:'R = \\dfrac{v^2 \\sin 2\\theta}{g}',out:['R','Range','m'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:drawProj},
 {id:'pend',cat:'Motion',name:'Pendulum period',dim:2,f:'T = 2*pi*sqrt(L/g)',tex:'T = 2\\pi\\sqrt{L/g}',out:['T','Period','s'],in:{L:I_('Length','m',2,0.2,5,0.1),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:drawPend},
 {id:'rect',cat:'Shapes 2D',name:'Area of rectangle',dim:2,f:'A = l*w',tex:'A = l \\times w',out:['A','Area','m²'],in:{l:I_('Length','m',6,1,12,0.5),w:I_('Width','m',4,1,10,0.5)},draw:drawRect},
 {id:'circle',cat:'Shapes 2D',name:'Area of circle',dim:2,f:'A = pi*r^2',tex:'A = \\pi r^2',out:['A','Area','m²'],in:{r:I_('Radius','m',3,0.5,6,0.1)},draw:drawCircle},
 {id:'tri',cat:'Shapes 2D',name:'Area of triangle',dim:2,f:'A = 0.5*b*h',tex:'A = \\tfrac12\\, b\\, h',out:['A','Area','m²'],in:{b:I_('Base','m',6,1,12,0.5),h:I_('Height','m',4,1,10,0.5)},draw:drawTri},
 {id:'pyth',cat:'Shapes 2D',name:'Pythagoras theorem',dim:2,f:'c = sqrt(a^2 + b^2)',tex:'c = \\sqrt{a^2 + b^2}',out:['c','Hypotenuse','m'],in:{a:I_('Side a','m',3,1,8,0.5),b:I_('Side b','m',4,1,8,0.5)},draw:drawPyth},
 {id:'cube',cat:'Shapes 3D',name:'Volume of cube',dim:3,f:'V = a^3',tex:'V = a^3',out:['V','Volume','m³'],in:{a:I_('Side','m',2,0.5,5,0.1)},shape:v=>['box',v.a,v.a,v.a]},
 {id:'cuboid',cat:'Shapes 3D',name:'Volume of cuboid',dim:3,f:'V = l*w*h',tex:'V = l\\,w\\,h',out:['V','Volume','m³'],in:{l:I_('Length','m',4,0.5,8,0.1),w:I_('Width','m',2,0.5,8,0.1),h:I_('Height','m',3,0.5,8,0.1)},shape:v=>['box',v.l,v.h,v.w]},
 {id:'cyl',cat:'Shapes 3D',name:'Volume of cylinder',dim:3,f:'V = pi*r^2*h',tex:'V = \\pi r^2 h',out:['V','Volume','m³'],in:{r:I_('Radius','m',1.5,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cyl',v.r,v.h]},
 {id:'sphere',cat:'Shapes 3D',name:'Volume of sphere',dim:3,f:'V = 4/3*pi*r^3',tex:'V = \\tfrac43 \\pi r^3',out:['V','Volume','m³'],in:{r:I_('Radius','m',2,0.3,4,0.1)},shape:v=>['sph',v.r]},
 {id:'cone',cat:'Shapes 3D',name:'Volume of cone',dim:3,f:'V = pi*r^2*h/3',tex:'V = \\tfrac13 \\pi r^2 h',out:['V','Volume','m³'],in:{r:I_('Radius','m',2,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cone',v.r,v.h]},
 {id:'wave',cat:'Waves',name:'Wave speed',dim:2,f:'v = f*lam',tex:'v = f\\,\\lambda',out:['v','Wave speed','m/s'],in:{f:I_('Frequency','Hz',1,0.1,3,0.1),lam:I_('Wavelength','m',3,0.5,6,0.1,'λ')},draw:drawWave},
 {id:'ci',cat:'Money',name:'Compound interest',dim:2,f:'A = P*(1 + r/100)^n',tex:'A = P\\left(1+\\tfrac{r}{100}\\right)^{n}',out:['A','Final amount',''],in:{P:I_('Principal','',1000,100,10000,100),r:I_('Rate','%',8,0,20,0.5),n:I_('Years','yr',10,1,30,1)},draw:drawCI},
 /* Trigonometry */
 {id:'sin',cat:'Trigonometry',name:'Sine and cosine',dim:2,f:'s = sin(th*pi/180)',tex:'\\sin\\theta \\text{ and } \\cos\\theta',out:['sin θ','Sine of the angle',''],in:{th:I_('Angle','°',40,0,360,1,'θ')},draw:(v,r,t)=>drawTrig(v,r,t,'sin')},
 {id:'tan',cat:'Trigonometry',name:'Tangent',dim:2,f:'t = tan(th*pi/180)',tex:'\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}',out:['tan θ','Tangent of the angle',''],in:{th:I_('Angle','°',35,0,360,1,'θ')},draw:(v,r,t)=>drawTrig(v,r,t,'tan')},
 {id:'hd',cat:'Trigonometry',name:'Height and distance',dim:2,f:'h = d*tan(th*pi/180)',tex:'h = d\\,\\tan\\theta',out:['h','Height','m'],in:{d:I_('Distance','m',30,5,100,1),th:I_('Angle of elevation','°',35,5,80,1,'θ')},draw:drawHD},
 {id:'coslaw',cat:'Trigonometry',name:'Law of cosines',dim:2,f:'c = sqrt(a^2 + b^2 - 2*a*b*cos(C*pi/180))',tex:'c^2 = a^2 + b^2 - 2ab\\cos C',out:['c','Third side','m'],in:{a:I_('Side a','m',5,1,10,0.5),b:I_('Side b','m',4,1,10,0.5),C:I_('Angle C','°',60,5,175,1)},draw:drawCosLaw},
 /* More 2D shapes */
 {id:'heron',cat:'Shapes 2D',name:"Heron's formula",dim:2,f:'A = sqrt((a+b+c)/2*((a+b+c)/2-a)*((a+b+c)/2-b)*((a+b+c)/2-c))',tex:'A = \\sqrt{s(s-a)(s-b)(s-c)}',out:['A','Area of triangle','m²'],in:{a:I_('Side a','m',5,1,12,0.5),b:I_('Side b','m',6,1,12,0.5),c:I_('Side c','m',7,1,12,0.5)},draw:drawHeron},
 {id:'equi',cat:'Shapes 2D',name:'Equilateral triangle area',dim:2,f:'A = sqrt(3)/4*a^2',tex:'A = \\tfrac{\\sqrt3}{4}a^2',out:['A','Area','m²'],in:{a:I_('Side','m',6,1,12,0.5)},draw:(v,r,t)=>drawHeron({a:v.a,b:v.a,c:v.a},r,t)},
 {id:'trap',cat:'Shapes 2D',name:'Area of trapezium',dim:2,f:'A = 0.5*(a+b)*h',tex:'A = \\tfrac12 (a+b)\\,h',out:['A','Area','m²'],in:{a:I_('Top side','m',4,1,10,0.5),b:I_('Bottom side','m',8,1,12,0.5),h:I_('Height','m',4,1,8,0.5)},draw:drawTrap},
 {id:'circum',cat:'Shapes 2D',name:'Circumference of circle',dim:2,f:'C = 2*pi*r',tex:'C = 2\\pi r',out:['C','Circumference','m'],in:{r:I_('Radius','m',1.5,0.3,4,0.1)},draw:drawCircum},
 /* More 3D */
 {id:'sasph',cat:'Shapes 3D',name:'Surface area of sphere',dim:3,paint:1,f:'S = 4*pi*r^2',tex:'S = 4\\pi r^2',out:['S','Surface area','m²'],in:{r:I_('Radius','m',2,0.3,4,0.1)},shape:v=>['sph',v.r]},
 {id:'sacube',cat:'Shapes 3D',name:'Surface area of cube',dim:3,paint:1,f:'S = 6*a^2',tex:'S = 6a^2',out:['S','Surface area','m²'],in:{a:I_('Side','m',2,0.5,5,0.1)},shape:v=>['box',v.a,v.a,v.a]},
 {id:'sacyl',cat:'Shapes 3D',name:'Surface area of cylinder',dim:3,paint:1,f:'S = 2*pi*r*(r + h)',tex:'S = 2\\pi r(r+h)',out:['S','Surface area','m²'],in:{r:I_('Radius','m',1.5,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cyl',v.r,v.h]},
 /* Algebra */
 {id:'quad',cat:'Algebra',name:'Quadratic formula',dim:2,f:'x = (-b + sqrt(b^2 - 4*a*c))/(2*a)',tex:'x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}',out:['x','One root',''],in:{a:I_('a','',1,-3,3,0.1),b:I_('b','',-2,-10,10,0.5),c:I_('c','',-3,-10,10,0.5)},draw:drawQuad},
 {id:'dist2',cat:'Algebra',name:'Distance between two points',dim:2,f:'d = sqrt((x2-x1)^2 + (y2-y1)^2)',tex:'d = \\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}',out:['d','Distance',''],in:{x1:I_('x of point 1','',-4,-8,8,0.5,'x₁'),y1:I_('y of point 1','',-2,-8,8,0.5,'y₁'),x2:I_('x of point 2','',5,-8,8,0.5,'x₂'),y2:I_('y of point 2','',4,-8,8,0.5,'y₂')},draw:(v,r,t)=>drawPts(v,r,t,'dist')},
 {id:'slope',cat:'Algebra',name:'Slope of a line',dim:2,f:'m = (y2-y1)/(x2-x1)',tex:'m = \\dfrac{y_2-y_1}{x_2-x_1}',out:['m','Slope',''],in:{x1:I_('x of point 1','',-4,-8,8,0.5,'x₁'),y1:I_('y of point 1','',-2,-8,8,0.5,'y₁'),x2:I_('x of point 2','',5,-8,8,0.5,'x₂'),y2:I_('y of point 2','',4,-8,8,0.5,'y₂')},draw:(v,r,t)=>drawPts(v,r,t,'slope')},
 /* Chemistry */
 {id:'gas',cat:'Chemistry',name:'Ideal gas law',dim:2,f:'P = n*8.314*T/V',tex:'PV = nRT',out:['P','Pressure','kPa'],in:{n:I_('Amount of gas','mol',1,0.5,5,0.1),T:I_('Temperature','K',300,100,600,5),V:I_('Volume','L',10,1,50,0.5)},draw:(v,r,t)=>gas({N:Math.round(v.n*14),spd:Math.sqrt(v.T/300),wf:v.V/50,P:r,t,label:nf(v.n,1)+' mol at '+nf(v.T,0)+' K'})},
 {id:'boyle',cat:'Chemistry',name:"Boyle's law",dim:2,f:'P2 = P1*V1/V2',tex:'P_1V_1 = P_2V_2',out:['P₂','New pressure','kPa'],in:{P1:I_('Start pressure','kPa',100,50,300,5,'P₁'),V1:I_('Start volume','L',10,2,20,0.5,'V₁'),V2:I_('New volume','L',5,2,20,0.5,'V₂')},draw:drawBoyle},
 {id:'charles',cat:'Chemistry',name:"Charles's law",dim:2,f:'V2 = V1*T2/T1',tex:'\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}',out:['V₂','New volume','L'],in:{V1:I_('Start volume','L',8,2,20,0.5,'V₁'),T1:I_('Start temperature','K',300,150,600,5,'T₁'),T2:I_('New temperature','K',450,150,600,5,'T₂')},draw:drawCharles},
 {id:'molar',cat:'Chemistry',name:'Molarity',dim:2,f:'M = n/V',tex:'M = \\dfrac{n}{V}',out:['M','Molarity','mol/L'],in:{n:I_('Solute','mol',1,0.1,4,0.1),V:I_('Solution volume','L',0.5,0.1,2,0.05)},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(v.n*40)),level:v.V/2.2,alpha:Math.min(1,r/5),t,note:'Each dot is 0.025 mol. Less water, stronger colour.',side:nf(v.V,2)+' L'})},
 {id:'moles',cat:'Chemistry',name:'Moles from mass',dim:2,f:'n = m/M',tex:'n = \\dfrac{m}{M}',out:['n','Amount','mol'],in:{m:I_('Mass','g',36,1,200,1),M:I_('Molar mass','g/mol',18,1,200,1)},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(r*10)),level:.62,alpha:.35,t,note:'Each dot is 0.1 mol. Water has a molar mass of 18 g/mol.',side:nf(v.m,0)+' g'})},
 {id:'ph',cat:'Chemistry',name:'pH from pOH',dim:2,f:'pH = 14 - pOH',tex:'\\mathrm{pH} = 14 - \\mathrm{pOH}',out:['pH','pH value',''],in:{pOH:I_('pOH','',4,0,14,0.1)},draw:drawPH},
 {id:'dens',cat:'Chemistry',name:'Density',dim:2,f:'rho = m/V*1000',tex:'\\rho = \\dfrac{m}{V}',out:['ρ','Density','kg/m³'],in:{m:I_('Mass','kg',30,0.5,100,0.5),V:I_('Volume','L',50,1,100,1)},draw:drawDensity},
 /* Forces and energy */
 {id:'pe',cat:'Forces & energy',name:'Potential energy',dim:2,f:'U = m*g*h',tex:'PE = mgh',out:['PE','Potential energy','J'],in:{m:I_('Mass','kg',2,0.5,50,0.5),g:I_('Gravity','m/s²',9.8,1,25,0.1),h:I_('Height','m',10,1,50,0.5)},draw:drawDrop},
 {id:'ke',cat:'Forces & energy',name:'Kinetic energy',dim:2,f:'K = 0.5*m*v^2',tex:'KE = \\tfrac12 m v^2',out:['KE','Kinetic energy','J'],in:{m:I_('Mass','kg',10,1,100,1),v:I_('Speed','m/s',5,0,30,0.5)},sweep:'v',draw:drawCustom},
 {id:'hooke',cat:'Forces & energy',name:"Hooke's law",dim:2,f:'F = k*x',tex:'F = k\\,x',out:['F','Spring force','N'],in:{k:I_('Spring stiffness','N/m',60,10,200,5),x:I_('Stretch','m',0.2,0.02,0.5,0.01)},draw:drawSpring},
 {id:'grav',cat:'Forces & energy',name:'Law of gravitation',dim:2,f:'F = 6.674*10^-11*m1*m2/r^2',tex:'F = G\\,\\dfrac{m_1 m_2}{r^2}',out:['F','Gravitational force','N'],in:{m1:I_('Mass 1','kg',500000,1000,1000000,1000,'m₁'),m2:I_('Mass 2','kg',300000,1000,1000000,1000,'m₂'),r:I_('Distance','m',10,1,100,0.5)},draw:drawGrav},
 {id:'mom',cat:'Forces & energy',name:'Momentum',dim:2,f:'p = m*v',tex:'p = m\\,v',out:['p','Momentum','kg·m/s'],in:{m:I_('Mass','kg',10,1,100,1),v:I_('Speed','m/s',4,0,30,0.5)},sweep:'v',draw:drawCustom},
 {id:'work',cat:'Forces & energy',name:'Work done',dim:2,f:'W = F*d',tex:'W = F\\,d',out:['W','Work','J'],in:{F:I_('Force','N',20,1,100,1),d:I_('Distance','m',5,0,50,0.5)},sweep:'d',draw:drawCustom},
 {id:'mpow',cat:'Forces & energy',name:'Mechanical power',dim:2,f:'P = W/t',tex:'P = \\dfrac{W}{t}',out:['P','Power','W'],in:{W:I_('Work','J',1000,10,5000,10),t:I_('Time','s',10,1,60,1)},sweep:'t',draw:drawCustom},
 {id:'emc',cat:'Forces & energy',name:'Mass and energy',dim:2,f:'E = m*(3*10^8)^2',tex:'E = mc^2',out:['E','Energy','J'],in:{m:I_('Mass','kg',0.01,0.001,1,0.001)},sweep:'m',draw:drawCustom},
 /* Light */
 {id:'snell',cat:'Light & waves',name:"Snell's law",dim:2,f:'t2 = asin(n1*sin(th*pi/180)/n2)*180/pi',tex:'n_1\\sin\\theta_1 = n_2\\sin\\theta_2',out:['θ₂','Refracted angle','°'],in:{n1:I_('Index of medium 1','',1,1,2.5,0.01,'n₁'),n2:I_('Index of medium 2','',1.5,1,2.5,0.01,'n₂'),th:I_('Incoming angle','°',40,0,89,1,'θ₁')},draw:drawSnell},
 /* Money */
 {id:'si',cat:'Money',name:'Simple interest',dim:2,f:'SI = P*r*t/100',tex:'SI = \\dfrac{P\\,r\\,t}{100}',out:['SI','Interest earned',''],in:{P:I_('Principal','',1000,100,10000,100),r:I_('Rate','%',8,0,20,0.5),t:I_('Years','yr',5,1,30,1)},sweep:'t',draw:drawCustom},
 {id:'profit',cat:'Money',name:'Profit percentage',dim:2,f:'Pp = (S - Cp)/Cp*100',tex:'\\text{Profit\\%} = \\dfrac{S - C}{C}\\times 100',out:['Profit','Profit','%'],in:{Cp:I_('Cost price','',500,100,10000,50,'C'),S:I_('Selling price','',650,100,10000,50)},sweep:'S',draw:drawCustom}
];
SIMS.find(s=>s.id==='wave').cat='Light & waves';SIMS.find(s=>s.id==='newton').cat='Forces & energy';
/* ===== Class 10 and Class 12 board formulas ===== */
const G_=(id,cat,cls,name,f,tex,out,inp,sweep)=>({id,cat,cls,name,dim:2,f,tex,out,in:inp,sweep,draw:drawCustom});
SIMS.push(
 /* Class 10 physics */
 {id:'mirror',cat:'Light & waves',cls:10,name:'Mirror formula',dim:2,f:'v = 1/(1/f - 1/u)',tex:'\\dfrac1v + \\dfrac1u = \\dfrac1f',out:['v','Image distance','cm'],in:{u:I_('Object distance','cm',-30,-100,-2,1),f:I_('Focal length (− concave, + convex)','cm',-15,-50,50,1)},draw:(v,r,t)=>drawOptics('mirror',v.u,v.f,t)},
 {id:'magm',cat:'Light & waves',cls:10,name:'Magnification by a mirror',dim:2,f:'m = -(1/(1/f - 1/u))/u',tex:'m = -\\dfrac{v}{u} = \\dfrac{h\'}{h}',out:['m','Magnification',''],in:{u:I_('Object distance','cm',-20,-100,-2,1),f:I_('Focal length (− concave, + convex)','cm',-15,-50,50,1)},draw:(v,r,t)=>drawOptics('mirror',v.u,v.f,t)},
 {id:'lens',cat:'Light & waves',cls:10,name:'Lens formula',dim:2,f:'v = 1/(1/f + 1/u)',tex:'\\dfrac1v - \\dfrac1u = \\dfrac1f',out:['v','Image distance','cm'],in:{u:I_('Object distance','cm',-30,-100,-2,1),f:I_('Focal length (+ convex, − concave)','cm',15,-50,50,1)},draw:(v,r,t)=>drawOptics('lens',v.u,v.f,t)},
 {id:'magl',cat:'Light & waves',cls:10,name:'Magnification by a lens',dim:2,f:'m = (1/(1/f + 1/u))/u',tex:'m = \\dfrac{v}{u} = \\dfrac{h\'}{h}',out:['m','Magnification',''],in:{u:I_('Object distance','cm',-10,-100,-2,1),f:I_('Focal length (+ convex, − concave)','cm',15,-50,50,1)},draw:(v,r,t)=>drawOptics('lens',v.u,v.f,t)},
 G_('lpow','Light & waves',10,'Power of a lens','P = 100/f','P = \\dfrac{1}{f}',['P','Power','D'],{f:I_('Focal length','cm',25,5,100,1)},'f'),
 G_('refidx','Light & waves',10,'Refractive index','n = 3/v','n = \\dfrac{c}{v}',['n','Refractive index',''],{v:I_('Speed of light in medium (× 10⁸)','m/s',2,1.2,3,0.05)},'v'),
 {id:'resist',cat:'Electricity',cls:10,name:'Resistance of a wire',dim:2,f:'R = rho*L/A/100',tex:'R = \\rho\\dfrac{L}{A}',out:['R','Resistance','Ω'],in:{rho:I_('Resistivity (× 10⁻⁸)','Ω·m',1.7,1,100,0.1,'ρ'),L:I_('Length','m',20,1,100,1),A:I_('Cross-section area','mm²',0.5,0.1,5,0.1)},draw:drawWire},
 {id:'series',cat:'Electricity',cls:10,name:'Resistors in series',dim:2,f:'R = R1 + R2 + R3',tex:'R_s = R_1 + R_2 + R_3',out:['Rs','Total resistance','Ω'],in:{R1:I_('Resistor 1','Ω',4,1,30,1,'R₁'),R2:I_('Resistor 2','Ω',6,1,30,1,'R₂'),R3:I_('Resistor 3','Ω',2,1,30,1,'R₃')},draw:(v,r,t)=>drawResistors('series',v,r,t)},
 {id:'parallel',cat:'Electricity',cls:10,name:'Resistors in parallel',dim:2,f:'R = 1/(1/R1 + 1/R2 + 1/R3)',tex:'\\dfrac1{R_p} = \\dfrac1{R_1}+\\dfrac1{R_2}+\\dfrac1{R_3}',out:['Rp','Total resistance','Ω'],in:{R1:I_('Resistor 1','Ω',4,1,30,1,'R₁'),R2:I_('Resistor 2','Ω',6,1,30,1,'R₂'),R3:I_('Resistor 3','Ω',12,1,30,1,'R₃')},draw:(v,r,t)=>drawResistors('parallel',v,r,t)},
 {id:'pvi',cat:'Electricity',cls:10,name:'Electric power (P = VI)',dim:2,f:'P = V*I',tex:'P = V\\,I',out:['P','Power','W'],in:{V:I_('Voltage','V',12,1,24,0.5),I:I_('Current','A',2,0.1,5,0.1)},draw:(v,r,t)=>circuit(v.I,v.V,'bulb',r,t)},
 {id:'joule',cat:'Electricity',cls:10,name:'Heating effect of current',dim:2,f:'H = I^2*R*t',tex:'H = I^2 R\\,t',out:['H','Heat produced','J'],in:{I:I_('Current','A',2,0.1,10,0.1),R:I_('Resistance','Ω',10,1,50,1),t:I_('Time','s',60,1,600,1)},draw:(v,r,tt)=>{circuit(v.I,v.I*v.R,'res',v.R,tt);say('Heat in '+nf(v.t,0)+' s: '+nf(r,0)+' J',W/2,26,{c:C.yel,m:1,z:13})}},
 G_('kwh','Electricity',10,'Electrical energy (kWh)','E = P*t/1000','E = P\\,t',['E','Energy used','kWh'],{P:I_('Power','W',1000,10,3000,10),t:I_('Time','h',2,0.5,24,0.5)},'t'),
 G_('charge','Electricity',10,'Electric charge','Q = I*t','Q = I\\,t',['Q','Charge','C'],{I:I_('Current','A',2,0.1,10,0.1),t:I_('Time','s',30,1,300,1)},'t'),
 /* Class 12 physics */
 {id:'coulomb',cat:'Electricity',cls:12,name:"Coulomb's law",dim:2,f:'F = 9*10^9*q1*q2*10^-12/r^2',tex:'F = \\dfrac{1}{4\\pi\\varepsilon_0}\\dfrac{q_1 q_2}{r^2}',out:['F','Force (− means attract)','N'],in:{q1:I_('Charge 1','μC',3,-10,10,0.5,'q₁'),q2:I_('Charge 2','μC',-2,-10,10,0.5,'q₂'),r:I_('Distance','m',0.5,0.1,2,0.05)},draw:drawCharges},
 {id:'efield',cat:'Electricity',cls:12,name:'Electric field of a point charge',dim:2,f:'E = 9*10^9*q*10^-6/r^2',tex:'E = \\dfrac{1}{4\\pi\\varepsilon_0}\\dfrac{q}{r^2}',out:['E','Electric field','N/C'],in:{q:I_('Charge','μC',2,-10,10,0.5),r:I_('Distance','m',0.5,0.1,2,0.05)},draw:drawField},
 {id:'cap',cat:'Electricity',cls:12,name:'Parallel plate capacitor',dim:2,f:'C = 8854*A/d',tex:'C = \\dfrac{\\varepsilon_0 A}{d}',out:['C','Capacitance','pF'],in:{A:I_('Plate area','m²',0.2,0.01,1,0.01),d:I_('Plate gap','mm',1,0.1,10,0.1)},draw:drawCap},
 G_('capu','Electricity',12,'Energy in a capacitor','U = 0.5*C*V^2','U = \\tfrac12 CV^2',['U','Stored energy','μJ'],{C:I_('Capacitance','μF',10,1,100,1),V:I_('Voltage','V',12,1,50,1)},'V'),
 {id:'rms',cat:'Electricity',cls:12,name:'RMS value of AC',dim:2,f:'Irms = I0/sqrt(2)',tex:'I_{rms} = \\dfrac{I_0}{\\sqrt2}',out:['Irms','RMS current','A'],in:{I0:I_('Peak current','A',10,1,20,0.5,'I₀'),f:I_('Wave speed on screen','Hz',0.5,0.1,2,0.1)},draw:drawAC},
 G_('xl','Electricity',12,'Inductive reactance','XL = 2*pi*f*L','X_L = 2\\pi f L',['XL','Inductive reactance','Ω'],{f:I_('Frequency','Hz',50,10,1000,10),L:I_('Inductance','H',0.1,0.01,1,0.01)},'f'),
 G_('xc','Electricity',12,'Capacitive reactance','XC = 1/(2*pi*f*C*10^-6)','X_C = \\dfrac{1}{2\\pi f C}',['XC','Capacitive reactance','Ω'],{f:I_('Frequency','Hz',50,10,1000,10),C:I_('Capacitance','μF',10,1,100,1)},'f'),
 G_('lc','Electricity',12,'LC resonant frequency','f0 = 1/(2*pi*sqrt(L*C*10^-6))','f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}',['f₀','Resonant frequency','Hz'],{L:I_('Inductance','H',0.1,0.01,1,0.01),C:I_('Capacitance','μF',10,1,100,1)},'C'),
 {id:'wireb',cat:'Magnetism',cls:12,name:'Field of a straight wire',dim:2,f:'B = 0.2*I/r',tex:'B = \\dfrac{\\mu_0 I}{2\\pi r}',out:['B','Magnetic field','μT'],in:{I:I_('Current','A',10,1,50,1),r:I_('Distance from wire','m',0.05,0.01,0.5,0.01)},draw:drawWireB},
 {id:'cyclo',cat:'Magnetism',cls:12,name:'Charge moving in a magnetic field',dim:2,f:'r = 1.67*10^-27*v*10^6/(1.6*10^-19*B)*100',tex:'r = \\dfrac{mv}{qB}',out:['r','Radius of path (proton)','cm'],in:{v:I_('Speed (× 10⁶)','m/s',1,0.1,10,0.1),B:I_('Magnetic field','T',0.5,0.05,2,0.05)},draw:drawCyclo},
 {id:'emf',cat:'Magnetism',cls:12,name:'Motional EMF',dim:2,f:'e = B*l*v',tex:'\\varepsilon = B\\,l\\,v',out:['ε','Induced EMF','V'],in:{B:I_('Magnetic field','T',0.5,0.1,2,0.05),l:I_('Rod length','m',1,0.1,2,0.05),v:I_('Rod speed','m/s',4,0.5,20,0.5)},draw:drawRails},
 {id:'photo',cat:'Modern physics',cls:12,name:'Photoelectric effect',dim:2,f:'K = 0.41357*f - W0',tex:'K_{max} = h\\nu - \\phi_0',out:['Kmax','Max kinetic energy','eV'],in:{f:I_('Light frequency (× 10¹⁴)','Hz',8,1,15,0.1,'ν'),W0:I_('Work function','eV',2.3,1,6,0.1,'φ')},draw:drawPhoto},
 G_('debroglie','Modern physics',12,'de Broglie wavelength','lam = 6.626*10^-34/(9.11*10^-31*v*10^6)*10^9','\\lambda = \\dfrac{h}{mv}',['λ','Wavelength of an electron','nm'],{v:I_('Speed (× 10⁶)','m/s',1,0.1,10,0.1)},'v'),
 {id:'bohr',cat:'Modern physics',cls:12,name:'Bohr energy levels',dim:2,f:'E = -13.6/n^2',tex:'E_n = -\\dfrac{13.6}{n^2}\\ \\text{eV}',out:['E','Energy of the level','eV'],in:{n:I_('Level','',2,1,6,1)},draw:drawBohr},
 {id:'decay',cat:'Modern physics',cls:12,name:'Radioactive decay',dim:2,f:'N = N0*(1/2)^(t/T)',tex:'N = N_0\\left(\\tfrac12\\right)^{t/T_{1/2}}',out:['N','Nuclei left',''],in:{N0:I_('Starting nuclei','',400,100,1000,10,'N₀'),T:I_('Half-life','s',5,1,20,0.5,'T½'),t:I_('Time','s',10,0,60,0.5)},draw:(v,r,t)=>drawDecay({fr:x=>Math.pow(.5,x/v.T),end:v.t,n0:v.N0,unit:'nuclei',t,dec:0})},
 {id:'ydse',cat:'Light & waves',cls:12,name:"Young's double slit",dim:2,f:'b = lam*D/d/1000',tex:'\\beta = \\dfrac{\\lambda D}{d}',out:['β','Fringe width','mm'],in:{lam:I_('Wavelength','nm',550,400,700,5,'λ'),D:I_('Slit to screen','m',1,0.5,3,0.1),d:I_('Slit gap','mm',0.5,0.1,2,0.05)},draw:drawFringes},
 G_('lensmaker','Light & waves',12,"Lens maker's formula",'f = 1/((n-1)*(1/R1 - 1/R2))','\\dfrac1f = (n-1)\\left(\\dfrac1{R_1}-\\dfrac1{R_2}\\right)',['f','Focal length','cm'],{n:I_('Refractive index','',1.5,1.2,2,0.01),R1:I_('Radius 1','cm',20,5,100,1,'R₁'),R2:I_('Radius 2','cm',-20,-100,-5,1,'R₂')},'n'),
 G_('prism','Light & waves',12,'Prism refractive index','n = sin((A + D)*pi/360)/sin(A*pi/360)','n = \\dfrac{\\sin\\frac{A+\\delta_m}{2}}{\\sin\\frac{A}{2}}',['n','Refractive index',''],{A:I_('Prism angle','°',60,30,90,1),D:I_('Minimum deviation','°',38,10,60,1,'δm')},'D'),
 /* Class 12 chemistry */
 {id:'order1',cat:'Chemistry',cls:12,name:'First-order reaction',dim:2,f:'A = A0*exp(-k*t)',tex:'[A] = [A]_0\\,e^{-kt}',out:['[A]','Concentration left','mol/L'],in:{A0:I_('Starting concentration','mol/L',1,0.1,2,0.1,'[A]₀'),k:I_('Rate constant','1/s',0.1,0.01,1,0.01),t:I_('Time','s',10,0,60,0.5)},draw:(v,r,t)=>drawDecay({fr:x=>Math.exp(-v.k*x),end:v.t,n0:v.A0,unit:'mol/L',t,dec:3})},
 G_('half1','Chemistry',12,'Half-life (first order)','t = 0.693/k','t_{1/2} = \\dfrac{0.693}{k}',['t½','Half-life','s'],{k:I_('Rate constant','1/s',0.1,0.01,1,0.01)},'k'),
 G_('arrh','Chemistry',12,'Arrhenius equation','k = 10^13*exp(-Ea*1000/(8.314*T))','k = A\\,e^{-E_a/RT}',['k','Rate constant (A = 10¹³)','1/s'],{Ea:I_('Activation energy','kJ/mol',75,20,200,1,'Ea'),T:I_('Temperature','K',300,250,600,5)},'T'),
 G_('nernst','Chemistry',12,'Nernst equation','E = E0 - 0.0591/n*log10(Q)','E = E^\\circ - \\dfrac{0.0591}{n}\\log Q',['E','Cell potential','V'],{E0:I_('Standard potential','V',1.1,-1,3,0.01,'E°'),n:I_('Electrons moved','',2,1,4,1),Q:I_('Reaction quotient','',1,0.01,100,0.01)},'Q'),
 G_('gibbs','Chemistry',12,'Gibbs energy of a cell','G = -n*96485*E/1000','\\Delta G^\\circ = -nFE^\\circ',['ΔG°','Gibbs energy','kJ/mol'],{n:I_('Electrons moved','',2,1,4,1),E:I_('Cell potential','V',1.1,-1,3,0.01,'E°')},'E'),
 G_('faraday','Chemistry',12,"Faraday's law of electrolysis",'m = M*I*t/(n*96485)','m = \\dfrac{M\\,I\\,t}{nF}',['m','Mass deposited','g'],{M:I_('Molar mass','g/mol',63.5,1,200,0.5),I:I_('Current','A',2,0.1,10,0.1),t:I_('Time','s',3600,60,7200,60),n:I_('Charge on ion','',2,1,4,1)},'t'),
 G_('molcond','Chemistry',12,'Molar conductivity','L = k*1000/M','\\Lambda_m = \\dfrac{\\kappa \\times 1000}{M}',['Λm','Molar conductivity','S cm²/mol'],{k:I_('Conductivity','S/cm',0.0129,0.0001,0.1,0.0001,'κ'),M:I_('Molarity','mol/L',0.1,0.01,1,0.01)},'M'),
 G_('raoult','Chemistry',12,"Raoult's law",'p = x*P0','p = x\\,p^\\circ',['p','Vapour pressure','kPa'],{x:I_('Mole fraction','',0.8,0,1,0.01),P0:I_('Pure vapour pressure','kPa',3.17,0.5,100,0.01,'p°')},'x'),
 G_('molal','Chemistry',12,'Molality','m = n/kg','m = \\dfrac{n_{solute}}{\\text{kg of solvent}}',['m','Molality','mol/kg'],{n:I_('Solute','mol',1,0.1,5,0.1),kg:I_('Solvent','kg',0.5,0.1,5,0.1)},'n'),
 G_('dtb','Chemistry',12,'Elevation of boiling point','dT = Kb*m','\\Delta T_b = K_b\\,m',['ΔTb','Boiling point rise','K'],{Kb:I_('Ebullioscopic constant','K kg/mol',0.52,0.1,5,0.01,'Kb'),m:I_('Molality','mol/kg',1,0,5,0.1)},'m'),
 G_('dtf','Chemistry',12,'Depression of freezing point','dT = Kf*m','\\Delta T_f = K_f\\,m',['ΔTf','Freezing point drop','K'],{Kf:I_('Cryoscopic constant','K kg/mol',1.86,0.1,40,0.01,'Kf'),m:I_('Molality','mol/kg',1,0,5,0.1)},'m'),
 G_('osmo','Chemistry',12,'Osmotic pressure','p = C*0.0821*T','\\pi = C\\,R\\,T',['π','Osmotic pressure','atm'],{C:I_('Concentration','mol/L',0.1,0.01,2,0.01),T:I_('Temperature','K',300,250,400,1)},'C'),
 G_('cell','Chemistry',12,'Density of a unit cell','rho = Z*M/((a*10^-10)^3*6.022*10^23)','\\rho = \\dfrac{Z\\,M}{a^3 N_A}',['ρ','Density','g/cm³'],{Z:I_('Atoms per cell','',4,1,4,1),M:I_('Molar mass','g/mol',63.5,1,200,0.5),a:I_('Edge length','pm',361,100,600,1)},'a')
);
for(const id of['ohm','power','snell','ph'])SIMS.find(s=>s.id===id).cls=10;
for(const id of['molar','emc'])SIMS.find(s=>s.id===id).cls=12;
/* ===== Class 11 board formulas ===== */
SIMS.push(
 /* Class 11 physics: motion */
 {id:'kin1',cat:'Motion',cls:11,name:'First equation of motion',dim:2,f:'v = u + a*t',tex:'v = u + a\\,t',out:['v','Final speed','m/s'],in:{u:I_('Starting speed','m/s',5,0,30,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1),t:I_('Time','s',5,0.5,20,0.5)},draw:(v,r,tt)=>drawKin(v.u,v.a,v.t,tt)},
 {id:'kin2',cat:'Motion',cls:11,name:'Second equation of motion',dim:2,f:'s = u*t + 0.5*a*t^2',tex:'s = u\\,t + \\tfrac12 a t^2',out:['s','Distance covered','m'],in:{u:I_('Starting speed','m/s',5,0,30,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1),t:I_('Time','s',5,0.5,20,0.5)},draw:(v,r,tt)=>drawKin(v.u,v.a,v.t,tt)},
 {id:'kin3',cat:'Motion',cls:11,name:'Third equation of motion',dim:2,f:'v = sqrt(u^2 + 2*a*s)',tex:'v^2 = u^2 + 2as',out:['v','Final speed','m/s'],in:{u:I_('Starting speed','m/s',5,0,30,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1),s:I_('Distance','m',50,1,200,1)},draw:(v,r,tt)=>drawKin(v.u,v.a,(r-v.u)/v.a,tt)},
 {id:'projh',cat:'Motion',cls:11,name:'Projectile maximum height',dim:2,f:'H = v^2*(sin(th*pi/180))^2/(2*g)',tex:'H = \\dfrac{v^2 \\sin^2\\theta}{2g}',out:['H','Maximum height','m'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:(v,r,t)=>drawProj(v,v.v**2*Math.sin(2*v.th*Math.PI/180)/v.g,t)},
 {id:'projt',cat:'Motion',cls:11,name:'Projectile time of flight',dim:2,f:'T = 2*v*sin(th*pi/180)/g',tex:'T = \\dfrac{2v\\sin\\theta}{g}',out:['T','Time in the air','s'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:(v,r,t)=>drawProj(v,v.v**2*Math.sin(2*v.th*Math.PI/180)/v.g,t)},
 {id:'centrip',cat:'Motion',cls:11,name:'Centripetal acceleration',dim:2,f:'a = v^2/r',tex:'a_c = \\dfrac{v^2}{r}',out:['a','Acceleration toward the centre','m/s²'],in:{v:I_('Speed','m/s',10,1,40,0.5),r:I_('Radius','m',20,1,50,1)},draw:drawCircular},
 {id:'shm',cat:'Motion',cls:11,name:'Period of a spring (SHM)',dim:2,f:'T = 2*pi*sqrt(m/k)',tex:'T = 2\\pi\\sqrt{m/k}',out:['T','Period','s'],in:{m:I_('Mass','kg',1,0.1,10,0.1),k:I_('Spring stiffness','N/m',40,5,200,5)},draw:drawSHM},
 /* Class 11 physics: forces, rotation, gravitation */
 {id:'friction',cat:'Forces & energy',cls:11,name:'Force of friction',dim:2,f:'f = mu*m*9.8',tex:'f = \\mu N = \\mu m g',out:['f','Friction force','N'],in:{mu:I_('Friction coefficient','',0.4,0.05,1,0.01,'μ'),m:I_('Mass','kg',10,1,50,1)},draw:drawFriction},
 G_('torque','Forces & energy',11,'Torque','tau = r*F*sin(th*pi/180)','\\tau = r F \\sin\\theta',['τ','Torque','N·m'],{r:I_('Lever arm','m',0.5,0.1,2,0.05),F:I_('Force','N',20,1,100,1),th:I_('Angle','°',90,0,180,1,'θ')},'th'),
 G_('angmom','Forces & energy',11,'Angular momentum','L = I*w','L = I\\,\\omega',['L','Angular momentum','kg·m²/s'],{I:I_('Moment of inertia','kg·m²',2,0.1,10,0.1),w:I_('Angular speed','rad/s',5,0.5,20,0.5,'ω')},'w'),
 G_('rotke','Forces & energy',11,'Rotational kinetic energy','K = 0.5*I*w^2','K = \\tfrac12 I \\omega^2',['K','Rotational energy','J'],{I:I_('Moment of inertia','kg·m²',2,0.1,10,0.1),w:I_('Angular speed','rad/s',5,0.5,20,0.5,'ω')},'w'),
 {id:'escape',cat:'Forces & energy',cls:11,name:'Escape velocity',dim:2,f:'v = sqrt(2*6.674*10^-11*M*10^24/(R*10^6))/1000',tex:'v_e = \\sqrt{\\dfrac{2GM}{R}}',out:['vₑ','Escape speed','km/s'],in:{M:I_('Planet mass (× 10²⁴)','kg',5.97,0.1,2000,0.01),R:I_('Planet radius (× 1000)','km',6.371,1,80,0.01)},draw:(v,r,t)=>drawOrbit(v,r,t,1)},
 {id:'orbital',cat:'Forces & energy',cls:11,name:'Orbital velocity',dim:2,f:'v = sqrt(6.674*10^-11*M*10^24/(r*10^6))/1000',tex:'v_o = \\sqrt{\\dfrac{GM}{r}}',out:['v₀','Orbit speed','km/s'],in:{M:I_('Planet mass (× 10²⁴)','kg',5.97,0.1,2000,0.01),r:I_('Orbit radius from the centre (× 1000)','km',6.771,1,100,0.01)},draw:(v,r,t)=>drawOrbit(v,r,t,0)},
 G_('gh','Forces & energy',11,'Gravity at a height','gh = 9.8*(6371/(6371 + h))^2','g_h = g\\left(\\dfrac{R}{R+h}\\right)^2',['gₕ','Gravity there','m/s²'],{h:I_('Height above Earth','km',400,0,10000,10)},'h'),
 /* Class 11 physics: matter and heat */
 G_('young','Heat & matter',11,"Young's modulus",'Y = F*L/(A*dL)','Y = \\dfrac{F\\,L}{A\\,\\Delta L}',['Y','Young\'s modulus','GPa'],{F:I_('Force','N',1000,10,5000,10),L:I_('Length','m',2,0.1,5,0.1),A:I_('Area','mm²',1,0.1,10,0.1),dL:I_('Stretch','mm',10,0.1,20,0.1,'ΔL')},'dL'),
 G_('depth','Heat & matter',11,'Pressure at a depth','P = 101.3 + rho*9.8*h/1000','P = P_0 + \\rho g h',['P','Pressure','kPa'],{rho:I_('Fluid density','kg/m³',1000,500,13600,100,'ρ'),h:I_('Depth','m',10,0,100,0.5)},'h'),
 G_('stokes','Heat & matter',11,'Terminal velocity (Stokes)','v = 2*(r/1000)^2*(rho - sig)*9.8/(9*eta)*100','v_t = \\dfrac{2r^2(\\rho-\\sigma)g}{9\\eta}',['vₜ','Terminal speed','cm/s'],{r:I_('Ball radius','mm',1,0.1,5,0.1),rho:I_('Ball density','kg/m³',7800,1000,12000,100,'ρ'),sig:I_('Liquid density','kg/m³',1260,500,2000,10,'σ'),eta:I_('Viscosity','Pa·s',1.5,0.1,10,0.1,'η')},'r'),
 G_('heat','Heat & matter',11,'Heat needed (Q = mcΔT)','Q = m*c*dT','Q = m\\,c\\,\\Delta T',['Q','Heat','J'],{m:I_('Mass','kg',2,0.1,10,0.1),c:I_('Specific heat','J/kg·K',4186,100,5000,10),dT:I_('Temperature rise','K',10,1,100,1,'ΔT')},'dT'),
 G_('expand','Heat & matter',11,'Thermal expansion','dL = L*alpha*dT/1000','\\Delta L = L\\,\\alpha\\,\\Delta T',['ΔL','Increase in length','mm'],{L:I_('Length','m',10,1,100,1),alpha:I_('Expansion coefficient (× 10⁻⁶)','1/K',12,1,30,0.5,'α'),dT:I_('Temperature rise','K',50,1,200,1,'ΔT')},'dT'),
 G_('carnot','Heat & matter',11,'Carnot engine efficiency','eta = (1 - T2/T1)*100','\\eta = 1 - \\dfrac{T_2}{T_1}',['η','Efficiency','%'],{T1:I_('Hot temperature','K',500,300,1500,10,'T₁'),T2:I_('Cold temperature','K',300,100,500,10,'T₂')},'T1'),
 {id:'krms',cat:'Heat & matter',cls:11,name:'RMS speed of gas molecules',dim:2,f:'v = sqrt(3*8.314*T/(M/1000))',tex:'v_{rms} = \\sqrt{\\dfrac{3RT}{M}}',out:['vᵣₘₛ','RMS speed','m/s'],in:{T:I_('Temperature','K',300,100,1000,5),M:I_('Molar mass','g/mol',28,2,200,1)},draw:(v,r,t)=>gas({N:40,spd:Math.min(4,r/517),wf:.7,P:101.3,heat:(v.T-100)/900,t,label:'Molecules move at about '+nf(r,0)+' m/s'})},
 /* Class 11 physics: waves */
 G_('sound','Light & waves',11,'Speed of sound (Laplace)','v = sqrt(gam*P*1000/rho)','v = \\sqrt{\\dfrac{\\gamma P}{\\rho}}',['v','Speed of sound','m/s'],{gam:I_('Gamma (Cp/Cv)','',1.4,1,1.67,0.01,'γ'),P:I_('Pressure','kPa',101.3,50,200,0.1),rho:I_('Density','kg/m³',1.2,0.1,3,0.05,'ρ')},'rho'),
 {id:'doppler',cat:'Light & waves',cls:11,name:'Doppler effect',dim:2,f:'fo = f*vw/(vw - vs)',tex:"f' = f\\,\\dfrac{v}{v - v_s}",out:["f'",'Frequency heard in front','Hz'],in:{f:I_('Source frequency','Hz',500,100,1000,10),vs:I_('Source speed','m/s',50,0,300,5,'vₛ'),vw:I_('Speed of sound','m/s',343,300,360,1,'v')},draw:drawDoppler},
 G_('beats','Light & waves',11,'Beat frequency','fb = abs(f1 - f2)','f_b = |f_1 - f_2|',['Δf','Beats per second','Hz'],{f1:I_('Frequency 1','Hz',256,200,300,1,'f₁'),f2:I_('Frequency 2','Hz',260,200,300,1,'f₂')},'f2'),
 G_('string','Light & waves',11,'Vibrating string','f = 1/(2*L)*sqrt(T/(mu/1000))','f = \\dfrac{1}{2L}\\sqrt{\\dfrac{T}{\\mu}}',['f','Fundamental frequency','Hz'],{L:I_('String length','m',0.5,0.1,2,0.01),T:I_('Tension','N',100,1,500,1),mu:I_('Mass per length','g/m',1,0.1,10,0.1,'μ')},'L'),
 /* Class 11 chemistry */
 G_('avog','Chemistry',11,'Number of particles','N = n*6.022*10^23','N = n\\,N_A',['N','Number of particles',''],{n:I_('Amount','mol',2,0.1,10,0.1)},'n'),
 G_('masspct','Chemistry',11,'Mass percent','w = ms/(ms + mw)*100','w = \\dfrac{m_{solute}}{m_{solution}}\\times100',['w','Mass percent','%'],{ms:I_('Mass of solute','g',20,1,200,1),mw:I_('Mass of solvent','g',80,1,500,1)},'ms'),
 G_('molfrac','Chemistry',11,'Mole fraction','x = nA/(nA + nB)','x_A = \\dfrac{n_A}{n_A + n_B}',['xA','Mole fraction of A',''],{nA:I_('Moles of A','mol',1,0.1,10,0.1,'nA'),nB:I_('Moles of B','mol',3,0.1,10,0.1,'nB')},'nA'),
 {id:'dilution',cat:'Chemistry',cls:11,name:'Dilution (M₁V₁ = M₂V₂)',dim:2,f:'M2 = M1*V1/V2',tex:'M_1V_1 = M_2V_2',out:['M₂','New molarity','mol/L'],in:{M1:I_('Start molarity','mol/L',2,0.1,5,0.1,'M₁'),V1:I_('Start volume','L',0.5,0.1,2,0.05,'V₁'),V2:I_('Final volume','L',1,0.1,2,0.05,'V₂')},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(v.M1*v.V1*40)),level:v.V2/2.2,alpha:Math.min(1,r/5),t,note:'Adding water spreads the same solute out.',side:nf(v.V2,2)+' L'})},
 G_('photonE','Chemistry',11,'Energy of a photon','E = 1240/lam','E = h\\nu = \\dfrac{hc}{\\lambda}',['E','Photon energy','eV'],{lam:I_('Wavelength','nm',500,100,1000,5,'λ')},'lam'),
 {id:'rydberg',cat:'Chemistry',cls:11,name:'Hydrogen spectrum (Rydberg)',dim:2,f:'lam = 1/(1.097*10^7*(1/n1^2 - 1/n2^2))*10^9',tex:'\\dfrac1\\lambda = R_H\\left(\\dfrac{1}{n_1^2} - \\dfrac{1}{n_2^2}\\right)',out:['λ','Wavelength of the line','nm'],in:{n1:I_('Lower level','',2,1,5,1,'n₁'),n2:I_('Upper level','',3,2,7,1,'n₂')},draw:drawSpectrum},
 G_('bohrr','Chemistry',11,'Radius of a Bohr orbit','r = 52.9*n^2/Z','r_n = 52.9\\,\\dfrac{n^2}{Z}\\ \\text{pm}',['r','Orbit radius','pm'],{n:I_('Level','',1,1,6,1),Z:I_('Atomic number','',1,1,5,1)},'n'),
 G_('heisen','Chemistry',11,'Heisenberg uncertainty','dv = 6.626*10^-34/(4*pi*9.11*10^-31*dx*10^-9)','\\Delta x\\,\\Delta p \\ge \\dfrac{h}{4\\pi}',['Δv','Least speed uncertainty (electron)','m/s'],{dx:I_('Position uncertainty','nm',1,0.01,10,0.01,'Δx')},'dx'),
 {id:'gaylussac',cat:'Chemistry',cls:11,name:"Gay-Lussac's law",dim:2,f:'P2 = P1*T2/T1',tex:'\\dfrac{P_1}{T_1} = \\dfrac{P_2}{T_2}',out:['P₂','New pressure','kPa'],in:{P1:I_('Start pressure','kPa',100,50,300,5,'P₁'),T1:I_('Start temperature','K',300,150,600,5,'T₁'),T2:I_('New temperature','K',450,150,600,5,'T₂')},draw:drawGay},
 G_('dalton','Chemistry',11,"Dalton's law of partial pressure",'pA = nA/(nA + nB)*P','p_A = x_A\\,P_{total}',['pA','Partial pressure of A','kPa'],{nA:I_('Moles of gas A','mol',1,0.1,10,0.1,'nA'),nB:I_('Moles of gas B','mol',3,0.1,10,0.1,'nB'),P:I_('Total pressure','kPa',100,10,500,5)},'nA'),
 G_('graham','Chemistry',11,"Graham's law of diffusion",'ratio = sqrt(M2/M1)','\\dfrac{r_1}{r_2} = \\sqrt{\\dfrac{M_2}{M_1}}',['r₁/r₂','Gas 1 is this many times faster',''],{M1:I_('Molar mass of gas 1','g/mol',2,1,200,1,'M₁'),M2:I_('Molar mass of gas 2','g/mol',32,1,200,1,'M₂')},'M2'),
 G_('firstlaw','Chemistry',11,'First law of thermodynamics','dU = q + w','\\Delta U = q + w',['ΔU','Change in internal energy','J'],{q:I_('Heat added','J',500,-1000,1000,10),w:I_('Work done on the system','J',-200,-1000,1000,10)},'q'),
 G_('enthalpy','Chemistry',11,'Enthalpy and internal energy','dH = dU + dn*8.314*T/1000','\\Delta H = \\Delta U + \\Delta n_g RT',['ΔH','Enthalpy change','kJ/mol'],{dU:I_('Internal energy change','kJ/mol',-100,-500,500,1,'ΔU'),dn:I_('Change in gas moles','mol',1,-3,3,1,'Δn'),T:I_('Temperature','K',298,200,1000,1)},'T'),
 G_('gibbs2','Chemistry',11,'Gibbs free energy','dG = dH - T*dS/1000','\\Delta G = \\Delta H - T\\Delta S',['ΔG','Free energy change (− means it happens)','kJ/mol'],{dH:I_('Enthalpy change','kJ/mol',-50,-300,300,1,'ΔH'),T:I_('Temperature','K',298,100,1500,1),dS:I_('Entropy change','J/mol·K',-100,-300,300,1,'ΔS')},'T'),
 G_('kpkc','Chemistry',11,'Kp and Kc','Kp = Kc*(0.0831*T)^dn','K_p = K_c\\,(RT)^{\\Delta n}',['Kp','Kp',''],{Kc:I_('Kc','',2,0.1,10,0.1,'Kc'),T:I_('Temperature','K',500,200,1000,5),dn:I_('Change in gas moles','',1,-2,2,1,'Δn')},'T'),
 {id:'phH',cat:'Chemistry',cls:11,name:'pH from [H⁺]',dim:2,f:'pH = n - log10(c)',tex:'\\mathrm{pH} = -\\log[\\mathrm{H^+}]',out:['pH','pH value',''],in:{c:I_('[H⁺] number part','',1,1,9.9,0.1),n:I_('[H⁺] power (× 10⁻ⁿ)','',3,0,14,1)},draw:drawPH},
 G_('ostwald','Chemistry',11,'Ostwald dilution law','alpha = sqrt(Ka*10^-5/C)','\\alpha = \\sqrt{\\dfrac{K_a}{C}}',['α','Degree of ionisation',''],{Ka:I_('Ka (× 10⁻⁵)','',1.8,0.1,10,0.1),C:I_('Concentration','mol/L',0.1,0.001,1,0.001)},'C'),
 G_('bondorder','Chemistry',11,'Bond order','BO = (Nb - Na)/2','\\text{Bond order} = \\dfrac{N_b - N_a}{2}',['BO','Bond order',''],{Nb:I_('Bonding electrons','',10,0,16,1,'Nb'),Na:I_('Antibonding electrons','',4,0,16,1,'Na')},'Nb')
);
for(const id of['newton','proj','pend','pe','ke','work','mpow','mom','hooke','grav','wave','gas','boyle','charles','moles','molar','ph']){const s=SIMS.find(s=>s.id===id);s.cls=s.cls?[].concat(s.cls,11).sort((a,b)=>a-b):11}
/* ===== Class 9 board formulas ===== */
SIMS.push(
 /* Class 9 physics: motion and force */
 {id:'avgspeed',cat:'Motion',cls:9,name:'Average speed',dim:2,f:'v = d/t',tex:'v = \\dfrac{d}{t}',out:['v','Average speed','m/s'],in:{d:I_('Distance','m',100,1,500,1),t:I_('Time','s',20,1,60,1)},draw:(v,r,tt)=>drawDist({v:r,t:v.t},v.d,tt)},
 {id:'accel',cat:'Motion',cls:9,name:'Acceleration',dim:2,f:'a = (v - u)/t',tex:'a = \\dfrac{v - u}{t}',out:['a','Acceleration','m/s²'],in:{u:I_('Starting speed','m/s',5,0,30,0.5),v:I_('Final speed','m/s',25,0,40,0.5),t:I_('Time','s',10,0.5,20,0.5)},draw:(v,r,tt)=>drawKin(v.u,r,v.t,tt)},
 {id:'fallh',cat:'Motion',cls:9,name:'Free fall distance',dim:2,f:'h = 0.5*g*t^2',tex:'h = \\tfrac12 g t^2',out:['h','Distance fallen','m'],in:{g:I_('Gravity','m/s²',9.8,1,25,0.1),t:I_('Fall time','s',2,0.2,5,0.1)},draw:(v,r,tt)=>drawFall(r,v.g,tt)},
 {id:'fallv',cat:'Motion',cls:9,name:'Free fall speed',dim:2,f:'v = sqrt(2*g*h)',tex:'v = \\sqrt{2gh}',out:['v','Speed at the ground','m/s'],in:{g:I_('Gravity','m/s²',9.8,1,25,0.1),h:I_('Drop height','m',20,1,100,1)},draw:(v,r,tt)=>drawFall(v.h,v.g,tt)},
 G_('impulse','Forces & energy',9,'Force from change in momentum','F = m*(v - u)/t','F = \\dfrac{m(v - u)}{t}',['F','Force','N'],{m:I_('Mass','kg',2,0.1,20,0.1),u:I_('Starting speed','m/s',0,0,30,0.5),v:I_('Final speed','m/s',10,0,30,0.5),t:I_('Time taken','s',0.5,0.05,5,0.05)},'t'),
 {id:'collide',cat:'Forces & energy',cls:9,name:'Conservation of momentum',dim:2,f:'V = (m1*u1 + m2*u2)/(m1 + m2)',tex:'m_1u_1 + m_2u_2 = (m_1+m_2)V',out:['V','Speed after they stick','m/s'],in:{m1:I_('Mass 1','kg',4,0.5,20,0.5,'m₁'),u1:I_('Speed 1','m/s',6,-10,10,0.5,'u₁'),m2:I_('Mass 2','kg',2,0.5,20,0.5,'m₂'),u2:I_('Speed 2','m/s',0,-10,10,0.5,'u₂')},draw:drawCollide},
 G_('recoil','Forces & energy',9,'Recoil of a gun','V = m/1000*u/M','M V = m\\,u',['V','Gun recoil speed','m/s'],{m:I_('Bullet mass','g',20,1,100,1),u:I_('Bullet speed','m/s',300,50,1000,10),M:I_('Gun mass','kg',3,0.5,10,0.1)},'u'),
 G_('wenergy','Forces & energy',9,'Work-energy theorem','W = 0.5*m*(v^2 - u^2)','W = \\tfrac12 m v^2 - \\tfrac12 m u^2',['W','Work done','J'],{m:I_('Mass','kg',2,0.5,50,0.5),u:I_('Starting speed','m/s',2,0,30,0.5),v:I_('Final speed','m/s',6,0,30,0.5)},'v'),
 /* Class 9 physics: gravitation and floating */
 G_('weight','Forces & energy',9,'Weight (W = mg)','W = m*g','W = m\\,g',['W','Weight','N'],{m:I_('Mass','kg',60,1,150,1),g:I_('Gravity (Earth 9.8, Moon 1.6)','m/s²',9.8,1,25,0.1)},'g'),
 G_('gplanet','Forces & energy',9,'Gravity on a planet','g = 6.674*10^-11*M*10^24/(R*10^6)^2','g = \\dfrac{GM}{R^2}',['g','Gravity at the surface','m/s²'],{M:I_('Planet mass (× 10²⁴)','kg',5.97,0.1,2000,0.01),R:I_('Planet radius (× 1000)','km',6.371,1,80,0.01)},'R'),
 {id:'press',cat:'Heat & matter',cls:9,name:'Pressure (P = F/A)',dim:2,f:'P = F/A',tex:'P = \\dfrac{F}{A}',out:['P','Pressure','Pa'],in:{F:I_('Force','N',500,10,1000,10),A:I_('Area','m²',0.05,0.01,1,0.01)},draw:drawPress},
 G_('buoy','Heat & matter',9,'Buoyant force (Archimedes)','Fb = rho*V*9.8/1000','F_b = \\rho\\,V g',['Fb','Upward push','N'],{rho:I_('Liquid density','kg/m³',1000,500,13600,100,'ρ'),V:I_('Volume under liquid','L',2,0.1,20,0.1)},'V'),
 G_('reldens','Heat & matter',9,'Relative density','RD = rho/1000','RD = \\dfrac{\\rho}{\\rho_{water}}',['RD','Relative density',''],{rho:I_('Density of substance','kg/m³',7800,100,20000,100,'ρ')},'rho'),
 /* Class 9 physics: sound */
 {id:'echo',cat:'Light & waves',cls:9,name:'Distance from an echo',dim:2,f:'d = v*t/2',tex:'d = \\dfrac{v\\,t}{2}',out:['d','Distance to the wall','m'],in:{v:I_('Speed of sound','m/s',343,300,1500,1),t:I_('Time to hear the echo','s',2,0.1,6,0.1)},draw:drawEcho},
 G_('period','Light & waves',9,'Time period of a wave','T = 1/f','T = \\dfrac{1}{f}',['T','Time period','s'],{f:I_('Frequency','Hz',50,1,500,1)},'f'),
 /* Class 9 chemistry */
 {id:'tempk',cat:'Chemistry',cls:9,name:'Celsius to Kelvin',dim:2,f:'K = C + 273',tex:'T(K) = T(^\\circ C) + 273',out:['T','Temperature','K'],in:{C:I_('Temperature','°C',25,-273,500,1)},draw:drawThermo},
 {id:'massvol',cat:'Chemistry',cls:9,name:'Mass by volume percent',dim:2,f:'w = m/V*100',tex:'\\% = \\dfrac{m_{solute}}{V_{solution}}\\times100',out:['%','Mass by volume','% (g per 100 mL)'],in:{m:I_('Mass of solute','g',10,1,100,1),V:I_('Volume of solution','mL',200,10,1000,10)},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(v.m*2)),level:v.V/1100,alpha:Math.min(1,r/20),t,note:'Each dot is 0.5 g of solute.',side:nf(v.V,0)+' mL'})},
 G_('molmass','Chemistry',9,'Molecular mass','M = a*Ma + b*Mb','M = a\\,M_A + b\\,M_B',['M','Molecular mass','u'],{a:I_('Atoms of element 1','',2,1,12,1),Ma:I_('Atomic mass of element 1','u',1,1,200,1),b:I_('Atoms of element 2','',1,1,12,1),Mb:I_('Atomic mass of element 2','u',16,1,200,1)},'a'),
 G_('molesN','Chemistry',9,'Moles from number of particles','n = N/6.022','n = \\dfrac{N}{N_A}',['n','Amount','mol'],{N:I_('Number of particles (× 10²³)','',12.044,0.1,60,0.001)},'N'),
 {id:'shell',cat:'Chemistry',cls:9,name:'Electrons in a shell (2n²)',dim:2,f:'e = 2*n^2',tex:'e_{max} = 2n^2',out:['eₘₐₓ','Most electrons in the shell',''],in:{n:I_('Shell number','',2,1,4,1)},draw:drawShells},
 {id:'neutrons',cat:'Chemistry',cls:9,name:'Number of neutrons',dim:2,f:'N = A - Z',tex:'N = A - Z',out:['N','Neutrons',''],in:{A:I_('Mass number','',12,1,60,1),Z:I_('Atomic number','',6,1,30,1)},draw:drawNucleus},
 G_('avgmass','Chemistry',9,'Average atomic mass','M = (m1*p + m2*(100 - p))/100','\\bar M = \\dfrac{m_1 p_1 + m_2 p_2}{100}',['M','Average atomic mass','u'],{m1:I_('Isotope 1 mass','u',35,1,250,1,'m₁'),p:I_('Isotope 1 share','%',75,0,100,1),m2:I_('Isotope 2 mass','u',37,1,250,1,'m₂')},'p')
);
for(const id of['dist','kin1','kin2','kin3','newton','mom','grav','pe','ke','work','mpow','dens','wave','moles','avog','masspct','kwh']){const s=SIMS.find(s=>s.id===id);s.cls=s.cls?[].concat(s.cls,9).sort((a,b)=>a-b):9}
/* ===== Sensor formulas: geophone and inclinometer ===== */
SIMS.push(
 /* Geophone: moving-coil velocity sensor (magnet in the case, coil on springs) */
 {id:'geofn',cat:'Geophone',name:'Geophone natural frequency',dim:2,f:'f0 = 1/(2*pi)*sqrt(k/(m/1000))',tex:'f_0 = \\dfrac{1}{2\\pi}\\sqrt{\\dfrac{k}{m}}',out:['f₀','Natural frequency','Hz'],in:{k:I_('Spring stiffness','N/m',43,5,500,1),m:I_('Coil (moving) mass','g',11,2,50,0.5)},draw:(v,r,t)=>drawGeo({f0:r,f:r,z:.3,amp:1,t,curve:true,title:'The coil rings most at f₀ = '+nf(r,2)+' Hz'})},
 {id:'geovolt',cat:'Geophone',name:'Geophone output voltage',dim:2,f:'V = G*v',tex:'V = G\\,v',out:['V','Coil voltage','mV'],in:{G:I_('Sensitivity','V/(m/s)',28.8,5,100,0.1),v:I_('Ground velocity','mm/s',5,0.1,50,0.1)},draw:(v,r,t)=>drawGeo({f0:10,f:30,z:.7,amp:Math.min(1.6,.3+v.v/20),t,curve:false,title:nf(v.v,1)+' mm/s of ground motion gives '+nf(r,1)+' mV'})},
 {id:'georesp',cat:'Geophone',name:'Geophone frequency response',dim:2,f:'V = G*v*(f/f0)^2/sqrt((1 - (f/f0)^2)^2 + (2*z*(f/f0))^2)',tex:'V = G v\\,\\dfrac{(f/f_0)^2}{\\sqrt{\\left(1-(f/f_0)^2\\right)^2 + \\left(2\\zeta f/f_0\\right)^2}}',out:['V','Coil voltage','mV'],in:{G:I_('Sensitivity','V/(m/s)',28.8,5,100,0.1),v:I_('Ground velocity','mm/s',1,0.1,50,0.1),f:I_('Ground frequency','Hz',30,1,300,1),f0:I_('Natural frequency','Hz',10,2,100,0.5,'f₀'),z:I_('Damping ratio','',0.7,0.05,2,0.01,'ζ')},draw:(v,r,t)=>drawGeo({f0:v.f0,f:v.f,z:v.z,amp:1,t,curve:true,title:nf(r,2)+' mV at '+nf(v.f,0)+' Hz'})},
 {id:'geodamp',cat:'Geophone',name:'Geophone damping with a shunt',dim:2,f:'z = z0 + G^2/(4*pi*f0*(m/1000)*(Rc + Rs))',tex:'\\zeta = \\zeta_0 + \\dfrac{G^2}{4\\pi f_0 m (R_c + R_s)}',out:['ζ','Total damping ratio',''],in:{z0:I_('Open-circuit damping','',0.25,0,1,0.01,'ζ₀'),G:I_('Sensitivity','V/(m/s)',28.8,5,100,0.1),f0:I_('Natural frequency','Hz',10,2,100,0.5,'f₀'),m:I_('Coil mass','g',11,2,50,0.5),Rc:I_('Coil resistance','Ω',375,10,5000,5,'Rc'),Rs:I_('Shunt resistor','Ω',1339,50,20000,10,'Rs')},draw:(v,r,t)=>drawGeo({f0:v.f0,f:v.f0,z:r,amp:1,t,curve:true,title:'Damping ζ = '+nf(r,3)+(r<.6?' (peaky)':r>.8?' (over-damped)':' (flat, good)')})},
 G_('geoshunt','Geophone',null,'Sensitivity with a shunt resistor','Gs = G*Rs/(Rs + Rc)','G_s = G\\,\\dfrac{R_s}{R_s + R_c}',['Gₛ','Effective sensitivity','V/(m/s)'],{G:I_('Open-circuit sensitivity','V/(m/s)',28.8,5,100,0.1),Rc:I_('Coil resistance','Ω',375,10,5000,5,'Rc'),Rs:I_('Shunt resistor','Ω',1339,50,20000,10,'Rs')},'Rs'),
 G_('geodisp','Geophone',null,'Ground displacement from velocity','d = v*1000/(2*pi*f)','d = \\dfrac{v}{2\\pi f}',['d','Ground displacement','µm'],{v:I_('Ground velocity','mm/s',1,0.01,50,0.01),f:I_('Frequency','Hz',30,1,200,1)},'f'),
 G_('geoacc','Geophone',null,'Ground acceleration from velocity','a = 2*pi*f*v/1000','a = 2\\pi f\\,v',['a','Ground acceleration','m/s²'],{v:I_('Ground velocity','mm/s',1,0.01,50,0.01),f:I_('Frequency','Hz',30,1,200,1)},'f'),
 {id:'quake',cat:'Geophone',name:'Distance from P and S waves',dim:2,f:'d = dt*Vp*Vs/(Vp - Vs)',tex:'d = \\Delta t\\,\\dfrac{V_p V_s}{V_p - V_s}',out:['d','Distance to the source','km'],in:{dt:I_('S minus P arrival time','s',10,0.5,60,0.5,'Δt'),Vp:I_('P-wave speed','km/s',6,3,9,0.1,'Vp'),Vs:I_('S-wave speed','km/s',3.5,1,5,0.1,'Vs')},draw:drawQuake},
 /* Inclinometer: MEMS accelerometer reads gravity to find tilt */
 {id:'tilt1',cat:'Inclinometer',name:'Single-axis tilt',dim:2,f:'th = asin(ax)*180/pi',tex:'\\theta = \\sin^{-1}\\!\\left(\\dfrac{a_x}{g}\\right)',out:['θ','Tilt angle','°'],in:{ax:I_('x-axis reading','g',0.5,-1,1,0.01,'aₓ')},draw:(v,r,t)=>drawTilt({ang:r,t,title:'The x-axis feels '+nf(v.ax,2)+' g of gravity, so the tilt is '+nf(r,1)+'°'})},
 {id:'pitch',cat:'Inclinometer',name:'Pitch from a 3-axis accelerometer',dim:2,f:'p = atan2(ax, sqrt(ay^2 + az^2))*180/pi',tex:'\\text{pitch} = \\tan^{-1}\\dfrac{a_x}{\\sqrt{a_y^2 + a_z^2}}',out:['pitch','Pitch angle','°'],in:{ax:I_('x reading','g',0.5,-1,1,0.01,'aₓ'),ay:I_('y reading','g',0,-1,1,0.01,'aᵧ'),az:I_('z reading','g',0.866,-1,1,0.01,'a_z')},draw:(v,r,t)=>drawTilt({ang:r,t,title:'Pitch '+nf(r,2)+'° (tipping nose up or down)'})},
 {id:'roll',cat:'Inclinometer',name:'Roll from a 3-axis accelerometer',dim:2,f:'rl = atan2(ay, az)*180/pi',tex:'\\text{roll} = \\tan^{-1}\\dfrac{a_y}{a_z}',out:['roll','Roll angle','°'],in:{ay:I_('y reading','g',0.259,-1,1,0.01,'aᵧ'),az:I_('z reading','g',0.966,-1,1,0.01,'a_z')},draw:(v,r,t)=>drawTilt({ang:r,t,title:'Roll '+nf(r,2)+'° (leaning left or right)'})},
 {id:'tilttot',cat:'Inclinometer',name:'Total tilt from vertical',dim:2,f:'th = acos(az/sqrt(ax^2 + ay^2 + az^2))*180/pi',tex:'\\theta = \\cos^{-1}\\dfrac{a_z}{\\sqrt{a_x^2 + a_y^2 + a_z^2}}',out:['θ','Tilt from vertical','°'],in:{ax:I_('x reading','g',0.3,-1,1,0.01,'aₓ'),ay:I_('y reading','g',0.4,-1,1,0.01,'aᵧ'),az:I_('z reading','g',0.866,-1,1,0.01,'a_z')},draw:(v,r,t)=>drawTilt({ang:r,t,title:'Leaning '+nf(r,2)+'° away from straight up'})},
 {id:'tiltv',cat:'Inclinometer',name:'Analog sensor voltage to angle',dim:2,f:'th = asin((Vo - V0)/S)*180/pi',tex:'\\theta = \\sin^{-1}\\dfrac{V_{out} - V_0}{S}',out:['θ','Tilt angle','°'],in:{Vo:I_('Output voltage','V',3,0,5,0.01,'Vout'),V0:I_('Zero-tilt voltage','V',2.5,0,5,0.01,'V₀'),S:I_('Sensitivity','V/g',1,0.5,5,0.01)},draw:(v,r,t)=>drawTilt({ang:r,t,title:nf(v.Vo,2)+' V means a tilt of '+nf(r,1)+'°'})},
 G_('adcg','Inclinometer',null,'ADC counts to acceleration','a = (N - N0)/S','a = \\dfrac{N - N_0}{S}',['a','Acceleration','g'],{N:I_('Raw reading','counts',8192,-32768,32767,1),N0:I_('Zero-g offset','counts',0,-2000,2000,1,'N₀'),S:I_('Sensitivity','counts/g',16384,1000,20000,1)},'N'),
 {id:'grade',cat:'Inclinometer',name:'Slope angle to percent grade',dim:2,f:'G = tan(th*pi/180)*100',tex:'\\text{grade} = \\tan\\theta \\times 100',out:['grade','Slope','%'],in:{th:I_('Slope angle','°',30,0,80,0.5,'θ')},draw:(v,r,t)=>drawTilt({ang:v.th,t,title:nf(v.th,1)+'° is a '+nf(r,1)+'% slope'})},
 G_('tiltbase','Inclinometer',null,'Tilt from a height difference','th = atan(dh/(1000*L))*180/pi','\\theta = \\tan^{-1}\\dfrac{\\Delta h}{L}',['θ','Tilt','°'],{dh:I_('Height difference','mm',5,-100,100,0.1,'Δh'),L:I_('Base length','m',1,0.1,5,0.1)},'dh'),
 G_('compf','Inclinometer',null,'Complementary filter (gyro + accelerometer)','th = a*(th0 + w*dt) + (1 - a)*thacc','\\theta = \\alpha(\\theta_0 + \\omega\\Delta t) + (1-\\alpha)\\theta_{acc}',['θ','Filtered angle','°'],{a:I_('Gyro weight','',0.98,0,1,0.01,'α'),th0:I_('Last angle','°',10,-90,90,0.1,'θ₀'),w:I_('Gyro rate','°/s',5,-100,100,0.5,'ω'),dt:I_('Time step','s',0.01,0.001,0.1,0.001,'Δt'),thacc:I_('Accelerometer angle','°',12,-90,90,0.1,'θacc')},'a'),
 {id:'bore',cat:'Inclinometer',name:'Borehole inclinometer displacement',dim:2,f:'D = n*L*sin(th*pi/180)*1000',tex:'D = \\sum_{i=1}^{n} L\\sin\\theta_i',out:['D','Sideways movement at the top','mm'],in:{L:I_('Probe gauge length','m',0.5,0.25,2,0.05),th:I_('Tilt per reading','°',2,0,10,0.1,'θ'),n:I_('Readings above the slip surface','',10,1,30,1)},draw:drawBore}
);
/* ===== Sensor formulas: accelerometer and strain gauge ===== */
SIMS.push(
 /* Accelerometer: a proof mass on springs, read by capacitance or piezo charge */
 {id:'accdisp',cat:'Accelerometer',name:'Proof mass deflection',dim:2,f:'x = a*9.81/(2*pi*f0)^2*10^6',tex:'x = \\dfrac{m a}{k} = \\dfrac{a}{\\omega_0^2}',out:['x','Proof mass movement','µm'],in:{a:I_('Acceleration','g',1,0.1,50,0.1),f0:I_('Resonant frequency','Hz',1000,100,30000,10,'f₀')},draw:(v,r,t)=>drawAccel({off:Math.min(1,.25+r),a:v.a,t,title:nf(v.a,1)+' g moves the proof mass '+nf(r,3)+' µm',lines:[['Stiffer spring (higher f₀): less movement',C.mute],['but a wider frequency range',C.mute]]})},
 {id:'acccap',cat:'Accelerometer',name:'Capacitive MEMS output',dim:2,f:'dC = 2*C0*(x/1000)/d0',tex:'\\Delta C \\approx 2C_0\\dfrac{x}{d_0}',out:['ΔC','Capacitance difference','fF'],in:{C0:I_('Rest capacitance','fF',100,10,1000,1,'C₀'),x:I_('Proof mass movement','nm',50,0,500,1),d0:I_('Rest gap','µm',2,0.5,5,0.1,'d₀')},draw:(v,r,t)=>drawAccel({off:Math.min(1,v.x/1000/v.d0*4),a:null,t,title:'One gap shrinks, the other grows: ΔC = '+nf(r,2)+' fF',lines:[['C₁ = C₀·d₀/(d₀ − x)',C.ink],['C₂ = C₀·d₀/(d₀ + x)',C.ink],['The chip measures C₁ − C₂',C.mute]]})},
 {id:'piezoq',cat:'Accelerometer',name:'Piezoelectric charge',dim:2,f:'q = d33*m/1000*a*9.81',tex:'q = d_{33}\\,F = d_{33}\\,m\\,a',out:['q','Charge','pC'],in:{d33:I_('Piezo coefficient','pC/N',300,10,600,1,'d₃₃'),m:I_('Seismic mass','g',10,1,100,1),a:I_('Acceleration','g',5,0.1,50,0.1)},draw:(v,r,t)=>drawPiezo({q:r,t,title:'The mass squeezes the crystal: '+nf(r,1)+' pC of charge',unit:'pC'})},
 {id:'piezov',cat:'Accelerometer',name:'Piezoelectric output voltage',dim:2,f:'V = d33*m/1000*a*9.81/C',tex:'V = \\dfrac{q}{C} = \\dfrac{d_{33}\\,m\\,a}{C}',out:['V','Output voltage','mV'],in:{d33:I_('Piezo coefficient','pC/N',300,10,600,1,'d₃₃'),m:I_('Seismic mass','g',10,1,100,1),a:I_('Acceleration','g',5,0.1,50,0.1),C:I_('Sensor + cable capacitance','nF',1,0.1,10,0.1)},draw:(v,r,t)=>drawPiezo({q:r,t,title:'Charge on '+nf(v.C,1)+' nF gives '+nf(r,1)+' mV',unit:'mV'})},
 {id:'accresp',cat:'Accelerometer',name:'Accelerometer frequency response',dim:2,f:'A = 1/sqrt((1 - (f/f0)^2)^2 + (2*z*(f/f0))^2)',tex:'\\dfrac{A}{A_0} = \\dfrac{1}{\\sqrt{\\left(1-(f/f_0)^2\\right)^2 + \\left(2\\zeta f/f_0\\right)^2}}',out:['A/A₀','Reading ÷ true value',''],in:{f:I_('Vibration frequency','Hz',200,1,20000,1),f0:I_('Resonant frequency','Hz',1000,100,20000,10,'f₀'),z:I_('Damping ratio','',0.7,0.01,2,0.01,'ζ')},draw:(v,r,t)=>drawCurveLog({fn:q=>1/Math.sqrt((1-q*q)**2+(2*v.z*q)**2),f:v.f,f0:v.f0,t,title:'Reads '+nf(r,3)+' × the true value at '+nf(v.f,0)+' Hz',note:'Use it in the flat part, well below f₀'})},
 G_('accnoise','Accelerometer',null,'RMS noise from noise density','an = ND*sqrt(1.6*BW)','a_n = ND\\sqrt{1.6\\,BW}',['aₙ','RMS noise','µg'],{ND:I_('Noise density','µg/√Hz',25,1,500,1),BW:I_('Bandwidth','Hz',100,1,5000,1)},'BW'),
 G_('accout','Accelerometer',null,'Analog accelerometer output','V = V0 + S*a','V = V_0 + S\\,a',['V','Output voltage','V'],{V0:I_('Zero-g voltage','V',1.65,0,5,0.01,'V₀'),S:I_('Sensitivity','V/g',0.3,0.01,2,0.01),a:I_('Acceleration','g',1,-16,16,0.1)},'a'),
 G_('vibacc','Accelerometer',null,'Vibration acceleration from displacement','a = (2*pi*f)^2*d/1000/9.81','a = (2\\pi f)^2\\,d',['a','Peak acceleration','g'],{f:I_('Frequency','Hz',50,1,1000,1),d:I_('Peak displacement','mm',0.1,0.001,10,0.001)},'f'),
 G_('accmag','Accelerometer',null,'Total acceleration (3 axes)','A = sqrt(ax^2 + ay^2 + az^2)','|a| = \\sqrt{a_x^2 + a_y^2 + a_z^2}',['|a|','Total acceleration','g'],{ax:I_('x reading','g',0.3,-16,16,0.01,'aₓ'),ay:I_('y reading','g',0.4,-16,16,0.01,'aᵧ'),az:I_('z reading','g',0.866,-16,16,0.01,'a_z')},'az'),
 G_('brown','Accelerometer',null,'Thermal (Brownian) noise floor','an = sqrt(4*1.381*10^-23*T*2*pi*f0*1000/(m*10^-9*Q))/9.81*10^6','a_n = \\sqrt{\\dfrac{4 k_B T\\,\\omega_0}{m\\,Q}}',['aₙ','Noise floor','µg/√Hz'],{T:I_('Temperature','K',300,200,400,1),f0:I_('Resonant frequency','kHz',5,0.5,30,0.1,'f₀'),m:I_('Proof mass','µg',1,0.1,100,0.1),Q:I_('Quality factor','',10,0.5,1000,0.5)},'m'),
 /* Strain gauge: a foil grid whose resistance changes when it stretches */
 {id:'sgdr',cat:'Strain gauge',name:'Gauge factor (ΔR = R·GF·ε)',dim:2,f:'dR = R*GF*eps*10^-6',tex:'\\dfrac{\\Delta R}{R} = GF\\cdot\\varepsilon',out:['ΔR','Change in resistance','Ω'],in:{R:I_('Gauge resistance','Ω',350,100,1000,1),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawStrain({eps:v.eps,nu:.3,t,title:nf(v.eps,0)+' µε changes '+nf(v.R,0)+' Ω by '+nf(r,3)+' Ω',lines:[['Foil grid gets '+(v.eps>=0?'longer and thinner':'shorter and fatter'),C.mute],['so its resistance goes '+(v.eps>=0?'up':'down'),C.mute],['R now: '+nf(v.R+r,3)+' Ω',C.yel]]})},
 {id:'sgstress',cat:'Strain gauge',name:'Strain from load (ε = F/AE)',dim:2,f:'eps = F*10^6/(A*E)',tex:'\\varepsilon = \\dfrac{\\sigma}{E} = \\dfrac{F}{A\\,E}',out:['ε','Strain','µε'],in:{F:I_('Force','kN',10,0.1,100,0.1),A:I_('Cross-section area','mm²',100,1,1000,1),E:I_("Young's modulus (steel 200)",'GPa',200,1,400,1)},draw:(v,r,t)=>drawStrain({eps:r,nu:.3,t,title:'Stress '+nf(v.F*1000/v.A,1)+' MPa makes '+nf(r,1)+' µε',lines:[['σ = F/A = '+nf(v.F*1000/v.A,1)+' MPa',C.ink],['ε = σ/E',C.mute]]})},
 {id:'poisson',cat:'Strain gauge',name:"Poisson's ratio (sideways strain)",dim:2,f:'et = -nu*eps',tex:'\\varepsilon_t = -\\nu\\,\\varepsilon_a',out:['εₜ','Sideways strain','µε'],in:{nu:I_("Poisson's ratio",'',0.3,0,0.5,0.01,'ν'),eps:I_('Lengthwise strain','µε',1000,-3000,3000,10,'εₐ')},draw:(v,r,t)=>drawStrain({eps:v.eps,nu:v.nu,poisson:true,t,title:'Stretch '+nf(v.eps,0)+' µε lengthwise, '+nf(r,0)+' µε sideways',lines:[['Pull it longer, it gets thinner',C.mute],['Dashed: original shape',C.mute]]})},
 {id:'qbridge',cat:'Strain gauge',name:'Quarter-bridge output',dim:2,f:'Vo = Vex*GF*eps*10^-6/4/(1 + GF*eps*10^-6/2)*1000',tex:'V_o = \\dfrac{V_{ex}}{4}\\cdot\\dfrac{GF\\,\\varepsilon}{1 + GF\\,\\varepsilon/2}',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{3:1},Vex:v.Vex,Vo:r,t,title:'One active gauge: '+nf(r,3)+' mV'})},
 {id:'hbridge',cat:'Strain gauge',name:'Half-bridge output',dim:2,f:'Vo = Vex*GF*eps*10^-6/2*1000',tex:'V_o = \\dfrac{V_{ex}\\,GF\\,\\varepsilon}{2}',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Two active gauges (+ε and −ε): '+nf(r,3)+' mV'})},
 {id:'fbridge',cat:'Strain gauge',name:'Full-bridge output',dim:2,f:'Vo = Vex*GF*eps*10^-6*1000',tex:'V_o = V_{ex}\\,GF\\,\\varepsilon',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{1:1,2:-1,3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Four active gauges: '+nf(r,3)+' mV (4× a quarter bridge)'})},
 {id:'wheat',cat:'Strain gauge',name:'Wheatstone bridge (any resistors)',dim:2,f:'Vo = Vex*(R3/(R3 + R4) - R2/(R1 + R2))*1000',tex:'V_o = V_{ex}\\left(\\dfrac{R_3}{R_3+R_4} - \\dfrac{R_2}{R_1+R_2}\\right)',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),R1:I_('R1','Ω',350,100,1000,0.1,'R₁'),R2:I_('R2','Ω',350,100,1000,0.1,'R₂'),R3:I_('R3','Ω',350.7,100,1000,0.1,'R₃'),R4:I_('R4','Ω',350,100,1000,0.1,'R₄')},draw:(v,r,t)=>drawBridge({R:[v.R1,v.R2,v.R3,v.R4],act:{},Vex:v.Vex,Vo:r,t,title:Math.abs(r)<.0005?'Balanced: no output':'Out of balance by '+nf(r,3)+' mV'})},
 G_('appstrain','Strain gauge',null,'Thermal (apparent) strain','ea = (b/GF + (aS - aG))*dT','\\varepsilon_{app} = \\left(\\dfrac{\\beta_G}{GF} + (\\alpha_S - \\alpha_G)\\right)\\Delta T',['εₐₚₚ','False strain from heat','µε'],{b:I_('Grid resistance tempco','ppm/°C',20,-50,50,0.5,'β'),GF:I_('Gauge factor','',2,1,4,0.01),aS:I_('Part expansion','ppm/°C',11.7,0,25,0.1,'αS'),aG:I_('Grid expansion','ppm/°C',16,0,25,0.1,'αG'),dT:I_('Temperature change','°C',10,-50,100,1,'ΔT')},'dT'),
 {id:'cantilever',cat:'Strain gauge',name:'Strain in a bending beam',dim:2,f:'eps = 6*F*(L/1000)/(E*10^9*(b/1000)*(h/1000)^2)*10^6',tex:'\\varepsilon = \\dfrac{6FL}{E\\,b\\,h^2}',out:['ε','Strain at the gauge','µε'],in:{F:I_('Load','N',10,0.1,100,0.1),L:I_('Distance from load to gauge','mm',100,10,500,1),E:I_("Young's modulus (aluminium 70)",'GPa',70,1,400,1),b:I_('Beam width','mm',20,1,100,1),h:I_('Beam thickness','mm',5,0.5,30,0.1)},draw:(v,r,t)=>drawCantilever({eps:r,t,load:nf(v.F,1)+' N',title:'The top surface stretches '+nf(r,1)+' µε at the gauge'})},
 {id:'loadcell',cat:'Strain gauge',name:'Load cell reading to weight',dim:2,f:'W = Vo/(Vex*S)*Cap',tex:'W = \\dfrac{V_o}{V_{ex}\\cdot S}\\times\\text{capacity}',out:['W','Load','kg'],in:{Vo:I_('Bridge output','mV',5,0,20,0.01,'Vₒ'),Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),S:I_('Rated output','mV/V',2,0.5,4,0.01),Cap:I_('Capacity','kg',100,1,1000,1)},draw:(v,r,t)=>drawCantilever({eps:Math.min(3000,r/v.Cap*1000),t,load:nf(r,1)+' kg',cell:true,title:nf(v.Vo,2)+' mV means '+nf(r,1)+' kg on the cell'})}
);
/* ===== Sensor formulas: gyroscope, pressure sensor, piezometer ===== */
SIMS.push(
 /* Gyroscope: a vibrating mass feels the Coriolis force when the chip turns */
 {id:'coriolis',cat:'Gyroscope',name:'Coriolis force (MEMS gyro)',dim:2,f:'F = 2*m*v*W*pi/180',tex:'F_c = 2\\,m\\,v\\,\\Omega',out:['F','Coriolis force','nN'],in:{m:I_('Proof mass','µg',1,0.1,20,0.1),v:I_('Drive velocity','m/s',1.26,0.1,5,0.01),W:I_('Rotation rate','°/s',100,-2000,2000,1,'Ω')},draw:(v,r,t)=>drawGyro({s:Math.max(-1,Math.min(1,v.W/300)),Om:v.W,t,title:'Turning at '+nf(v.W,0)+' °/s pushes the mass sideways with '+nf(r,2)+' nN',lines:[['Blue: drive motion (always on)',C.sky],['White: Coriolis push (only when turning)',C.acc],['Its size tells you the turn rate',C.mute]]})},
 {id:'gsense',cat:'Gyroscope',name:'Sense-mode movement (mode split)',dim:2,f:'y = 2*xd*10^-6*2*pi*fd*1000*W*pi/180/abs((2*pi*fs*1000)^2 - (2*pi*fd*1000)^2)*10^9',tex:'y = \\dfrac{2\\,x_d\\,\\omega_d\\,\\Omega}{\\left|\\omega_s^2 - \\omega_d^2\\right|}',out:['y','Sense movement','nm'],in:{xd:I_('Drive amplitude','µm',10,1,50,0.5,'x_d'),fd:I_('Drive frequency','kHz',20,1,50,0.1,'f_d'),fs:I_('Sense frequency','kHz',21,1,50,0.1,'f_s'),W:I_('Rotation rate','°/s',100,-2000,2000,1,'Ω')},draw:(v,r,t)=>drawGyro({s:Math.max(-1,Math.min(1,Math.sign(v.W)*Math.log10(1+Math.abs(r))/2)),Om:v.W,t,title:'The mass moves '+nf(r,3)+' nm sideways',lines:[['Closer sense and drive frequencies',C.mute],['give a bigger, easier signal',C.mute],['Split now: '+nf(Math.abs(v.fs-v.fd),2)+' kHz',C.yel]]})},
 {id:'gangle',cat:'Gyroscope',name:'Angle from rate (integration)',dim:2,f:'th = th0 + W*t',tex:'\\theta = \\theta_0 + \\int \\Omega\\,dt = \\theta_0 + \\Omega t',out:['θ','Heading','°'],in:{th0:I_('Start heading','°',0,0,360,1,'θ₀'),W:I_('Rotation rate','°/s',30,-180,180,1,'Ω'),t:I_('Time','s',3,0.1,20,0.1)},draw:(v,r,t)=>drawDial({from:v.th0,to:r,est:null,t,title:'Adding up '+nf(v.W,0)+' °/s for '+nf(v.t,1)+' s turns '+nf(v.W*v.t,1)+'°'})},
 {id:'gdrift',cat:'Gyroscope',name:'Heading drift from gyro bias',dim:2,f:'err = b*t',tex:'\\theta_{err} = b\\,t',out:['θerr','Heading error','°'],in:{b:I_('Bias (rate error when still)','°/s',0.05,0.001,1,0.001),t:I_('Time','s',60,1,3600,1)},draw:(v,r,t)=>drawDial({from:0,to:0,est:r,t,title:'Sitting still, the gyro thinks it turned '+nf(r,2)+'°'})},
 G_('garw','Gyroscope',null,'Angle random walk','sig = ARW*sqrt(t/60)','\\sigma_\\theta = ARW\\sqrt{t}',['σθ','Angle uncertainty','°'],{ARW:I_('Angle random walk','°/√h',0.3,0.01,5,0.01),t:I_('Time','min',60,1,600,1)},'t'),
 G_('gdigital','Gyroscope',null,'Digital gyro reading to rate','W = (N - N0)/S','\\Omega = \\dfrac{N - N_0}{S}',['Ω','Rotation rate','°/s'],{N:I_('Raw reading','counts',13100,-32768,32767,1),N0:I_('Zero-rate offset','counts',0,-2000,2000,1,'N₀'),S:I_('Sensitivity','counts per °/s',131,10,1000,0.1)},'N'),
 {id:'precess',cat:'Gyroscope',name:'Gyroscope precession',dim:2,f:'Wp = 9.81*r/(0.5*R^2*rpm*2*pi/60)*180/pi',tex:'\\Omega_p = \\dfrac{\\tau}{L} = \\dfrac{m g r}{I\\,\\omega}',out:['Ωp','Precession rate','°/s'],in:{r:I_('Pivot to disc distance','m',0.05,0.01,0.2,0.005),R:I_('Disc radius','m',0.05,0.01,0.2,0.005),rpm:I_('Spin speed','rpm',3000,300,20000,10)},draw:drawPrecess},
 G_('sagnac','Gyroscope',null,'Sagnac phase (fibre-optic gyro)','dphi = 2*pi*L*D*W*pi/180/(lam*10^-9*3*10^8)*1000','\\Delta\\phi = \\dfrac{2\\pi L D\\,\\Omega}{\\lambda c}',['Δφ','Phase shift','mrad'],{L:I_('Fibre length','m',1000,10,5000,10),D:I_('Coil diameter','m',0.1,0.02,0.3,0.005),lam:I_('Wavelength','nm',1550,600,1700,10,'λ'),W:I_('Rotation rate','°/s',1,-100,100,0.1,'Ω')},'W'),
 /* Pressure sensor: a thin diaphragm bends; resistors or a capacitor read the bend */
 {id:'diaw',cat:'Pressure sensor',name:'Diaphragm centre deflection',dim:2,f:'w = 3*(1 - nu^2)*P*1000*(a*10^-6)^4/(16*E*10^9*(h*10^-6)^3)*10^6',tex:'w_0 = \\dfrac{3(1-\\nu^2)\\,P\\,a^4}{16\\,E\\,h^3}',out:['w₀','Centre deflection','µm'],in:{P:I_('Pressure','kPa',100,0,1000,1),a:I_('Diaphragm radius','µm',500,100,2000,10),h:I_('Diaphragm thickness','µm',20,2,100,0.5),E:I_("Young's modulus (silicon 169)",'GPa',169,50,400,1),nu:I_("Poisson's ratio",'',0.28,0.1,0.5,0.01,'ν')},draw:(v,r,t)=>drawDiaphragm({w:Math.min(1,.25+r/v.h*4),t,res:true,title:nf(v.P,0)+' kPa bends the centre down '+nf(r,3)+' µm'})},
 {id:'diastress',cat:'Pressure sensor',name:'Diaphragm edge stress',dim:2,f:'sig = 3*P*1000*(a/h)^2/4/10^6',tex:'\\sigma_{edge} = \\dfrac{3\\,P\\,a^2}{4\\,h^2}',out:['σ','Stress at the edge','MPa'],in:{P:I_('Pressure','kPa',100,0,1000,1),a:I_('Diaphragm radius','µm',500,100,2000,10),h:I_('Diaphragm thickness','µm',20,2,100,0.5)},draw:(v,r,t)=>drawDiaphragm({w:Math.min(1,r/150),t,res:true,title:'Stress is highest at the clamped edge: '+nf(r,1)+' MPa'})},
 {id:'piezob',cat:'Pressure sensor',name:'Piezoresistive bridge output',dim:2,f:'Vo = Vex*0.5*p44*10^-11*sig*10^6*1000',tex:'V_o \\approx V_{ex}\\cdot\\tfrac12\\,\\pi_{44}\\,\\sigma',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),p44:I_('Piezoresistive coefficient (× 10⁻¹¹)','1/Pa',138.1,10,150,0.1,'π₄₄'),sig:I_('Stress at the resistors','MPa',46.875,0,200,0.1,'σ')},draw:(v,r,t)=>drawBridge({act:{1:1,2:-1,3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Four resistors on the diaphragm: '+nf(r,1)+' mV'})},
 {id:'capp',cat:'Pressure sensor',name:'Capacitive pressure sensor',dim:2,f:'C = 8.854*A/(d - w)',tex:'C = \\dfrac{\\varepsilon_0 A}{d - w}',out:['C','Capacitance','pF'],in:{A:I_('Electrode area','mm²',1,0.1,10,0.1),d:I_('Rest gap','µm',5,1,20,0.1),w:I_('Diaphragm deflection','µm',1,0,4.5,0.01)},draw:(v,r,t)=>drawDiaphragm({w:Math.min(.95,v.w/v.d),t,cap:true,title:'Gap '+nf(v.d-v.w,2)+' µm gives '+nf(r,3)+' pF'})},
 G_('pabs','Pressure sensor',null,'Absolute from gauge pressure','Pa = Pg + Patm','P_{abs} = P_{gauge} + P_{atm}',['Pabs','Absolute pressure','kPa'],{Pg:I_('Gauge pressure','kPa',200,-100,1000,1,'Pg'),Patm:I_('Air pressure','kPa',101.325,80,110,0.01,'Patm')},'Pg'),
 G_('alti','Pressure sensor',null,'Altitude from air pressure','h = 44330*(1 - (P/P0)^(1/5.255))','h = 44330\\left(1 - \\left(\\dfrac{P}{P_0}\\right)^{1/5.255}\\right)',['h','Altitude','m'],{P:I_('Measured pressure','hPa',900,300,1100,0.5),P0:I_('Sea-level pressure','hPa',1013.25,950,1050,0.25,'P₀')},'P'),
 G_('loop420','Pressure sensor',null,'4–20 mA transmitter to pressure','P = Pmin + (I - 4)/16*span','P = P_{min} + \\dfrac{I - 4}{16}\\times\\text{span}',['P','Pressure','kPa'],{I:I_('Loop current','mA',12,4,20,0.01),span:I_('Span','kPa',1000,10,10000,10),Pmin:I_('Pressure at 4 mA','kPa',0,-100,1000,1,'Pmin')},'I'),
 /* Piezometer: measures pore water pressure in soil (landslides, dams, foundations) */
 {id:'pzhead',cat:'Piezometer',name:'Pore pressure to water head',dim:2,f:'h = u/9.81',tex:'h = \\dfrac{u}{\\rho_w g}',out:['h','Water head above the tip','m'],in:{u:I_('Pore water pressure','kPa',50,0,500,0.5)},draw:(v,r,t)=>{const z=Math.max(4,r+3);drawPiezometer({z,d:z-r,u:v.u,t,title:nf(v.u,1)+' kPa holds water '+nf(r,2)+' m up the pipe'})}},
 {id:'pzpore',cat:'Piezometer',name:'Pore pressure at the tip',dim:2,f:'u = 9.81*(z - d)',tex:'u = \\rho_w g\\,(z - d_w)',out:['u','Pore water pressure','kPa'],in:{z:I_('Tip depth','m',10,1,50,0.1),d:I_('Water table depth','m',3,0,50,0.1,'d_w')},draw:(v,r,t)=>drawPiezometer({z:v.z,d:v.d,u:r,t,title:'Water '+nf(Math.max(0,v.z-v.d),1)+' m above the tip pushes with '+nf(r,1)+' kPa'})},
 {id:'vwp',cat:'Piezometer',name:'Vibrating-wire piezometer reading',dim:2,f:'P = G*((f0^2 - f1^2)/1000) + K*(T1 - T0)',tex:'P = G\\,(R_0 - R_1) + K\\,(T_1 - T_0),\\ \\ R = \\dfrac{f^2}{1000}',out:['P','Water pressure','kPa'],in:{f0:I_('Zero reading frequency','Hz',2800,1500,3500,1,'f₀'),f1:I_('Current frequency','Hz',2600,1500,3500,1,'f₁'),G:I_('Gauge factor','kPa/digit',0.15,0.01,1,0.001),K:I_('Temperature factor','kPa/°C',0.1,-1,1,0.001),T1:I_('Temperature now','°C',20,-10,50,0.1,'T₁'),T0:I_('Temperature at zero','°C',20,-10,50,0.1,'T₀')},draw:drawVW},
 G_('vwtension','Piezometer',null,'Vibrating wire tension','T = 4*(L/1000)^2*f^2*mu/1000','T = 4L^2 f^2 \\mu',['T','Wire tension','N'],{L:I_('Wire length','mm',50,10,200,1),f:I_('Wire frequency','Hz',2800,500,5000,1),mu:I_('Wire mass per length','g/m',0.385,0.05,2,0.005,'μ')},'f'),
 {id:'effstress',cat:'Piezometer',name:'Effective stress (Terzaghi)',dim:2,f:'sig = g*z - u',tex:"\\sigma' = \\sigma - u = \\gamma z - u",out:["σ′",'Effective stress','kPa'],in:{g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth','m',10,1,50,0.1),u:I_('Pore water pressure','kPa',68.67,0,500,0.1)},draw:(v,r,t)=>drawPiezometer({z:v.z,d:v.z-v.u/9.81,u:v.u,eff:{tot:v.g*v.z,eff:r},t,title:'Soil grains carry '+nf(r,1)+' kPa. Water carries '+nf(v.u,1)+' kPa'})},
 G_('darcy','Piezometer',null,"Seepage flow (Darcy's law)",'Q = k*10^-5*dh/L*A*1000*86400','Q = k\\,i\\,A = k\\,\\dfrac{\\Delta h}{L}\\,A',['Q','Water flow','L/day'],{k:I_('Permeability (× 10⁻⁵)','m/s',1,0.01,100,0.01),dh:I_('Head difference','m',2,0,20,0.1,'Δh'),L:I_('Flow path length','m',10,0.5,100,0.5),A:I_('Flow area','m²',5,0.1,100,0.1)},'dh'),
 {id:'slopefs',cat:'Piezometer',name:'Slope safety factor with pore pressure',dim:2,f:'FS = (c + (g*z*(cos(b*pi/180))^2 - u)*tan(f*pi/180))/(g*z*sin(b*pi/180)*cos(b*pi/180))',tex:"FS = \\dfrac{c' + (\\gamma z\\cos^2\\beta - u)\\tan\\phi'}{\\gamma z\\sin\\beta\\cos\\beta}",out:['FS','Factor of safety',''],in:{c:I_('Soil cohesion','kPa',5,0,50,0.5,"c′"),g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth of slip surface','m',3,0.5,20,0.1),b:I_('Slope angle','°',30,5,60,0.5,'β'),u:I_('Pore water pressure','kPa',10,0,200,0.5),f:I_('Friction angle','°',32,10,45,0.5,"φ′")},draw:drawSlopeFS},
 G_('ru','Piezometer',null,'Pore pressure ratio','ru = u/(g*z)','r_u = \\dfrac{u}{\\gamma z}',['rᵤ','Pore pressure ratio',''],{u:I_('Pore water pressure','kPa',10,0,200,0.5),g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth','m',3,0.5,20,0.1)},'u')
);
const CATS=['All','Class 9','Class 10','Class 11','Class 12','Algebra','Trigonometry','Shapes 2D','Shapes 3D','Electricity','Magnetism','Motion','Forces & energy','Heat & matter','Light & waves','Modern physics','Chemistry','Geophone','Inclinometer','Accelerometer','Strain gauge','Gyroscope','Pressure sensor','Piezometer','Money','My formulas'];
let custom=[];try{custom=JSON.parse(localStorage.getItem('lazymc-custom'))||[]}catch(e){custom=[]}
custom.forEach(s=>s.draw=drawCustom);
const saveCustom=()=>{try{localStorage.setItem('lazymc-custom',JSON.stringify(custom.map(({draw,fn,...s})=>s)))}catch(e){}};
const allSims=()=>SIMS.concat(custom);
function prep(s){if(!s.fn){const r=norm(s.f).split('=').slice(1).join('=');s.fn=comp(math.parse(r),Object.keys(s.in))}return s}

let mode='sim',cur=null,vals={},simT=0,simPlay=true,cat='All',query='';
const simRes=()=>{try{return cur.fn(vals)}catch(e){return NaN}};

/* ---------- 2D drawing helpers ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');
let W=0,H=0,dpr=1;
function say(s,x,y,o={}){const font=z=>ctx.font=`${o.w||500} ${z}px ${o.m?'"JetBrains Mono",monospace':'"IBM Plex Sans",sans-serif'}`;font(o.z||14);const a=o.a||'center';
  // on narrow screens (phones) keep every label inside the picture: shrink a line that is wider than
  // the picture, and nudge one that sticks out at an edge back in
  const T=ctx.getTransform();if(!T.b&&!T.c&&!T.e&&!T.f){const m=6;let tw=ctx.measureText(s).width;
    if(tw>W-2*m){font(Math.max(9,Math.floor((o.z||14)*(W-2*m)/tw)));tw=ctx.measureText(s).width}
    const l=a==='left'?x:a==='right'?x-tw:x-tw/2;x+=Math.max(m,Math.min(l,W-m-tw))-l}
  ctx.textAlign=a;ctx.textBaseline='alphabetic';ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle=C.bg;ctx.strokeText(s,x,y);ctx.fillStyle=o.c||C.ink;ctx.fillText(s,x,y)}
function ln(x1,y1,x2,y2,c,w=2,d){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.setLineDash(d||[]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])}
function arrow(x1,y1,x2,y2,c,w=4){ln(x1,y1,x2,y2,c,w);const a=Math.atan2(y2-y1,x2-x1),k=12;ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x2+Math.cos(a)*4,y2+Math.sin(a)*4);ctx.lineTo(x2-k*Math.cos(a-.45),y2-k*Math.sin(a-.45));ctx.lineTo(x2-k*Math.cos(a+.45),y2-k*Math.sin(a+.45));ctx.fill()}
function niceStep(raw){const p=10**Math.floor(Math.log10(raw)),n=raw/p;return p*(n<=1?1:n<=2?2:n<=5?5:10)}
const perim=(u,x,y,w,h)=>{let d=u*2*(w+h);if(d<w)return[x+d,y];d-=w;if(d<h)return[x+w,y+d];d-=h;if(d<w)return[x+w-d,y+h];d-=w;return[x,y+h-d]};

function circuit(I,V,kind,R,t){
  const w=Math.min(W*.6,470),h=Math.min(H*.5,240),x=(W-w)/2,y=(H-h)/2+12;
  ctx.strokeStyle=C.wire;ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
  const n=20,sp=I*.05;ctx.fillStyle=C.sky;
  for(let i=0;i<n;i++){const[px,py]=perim(((i/n)+t*sp)%1,x,y,w,h);ctx.beginPath();ctx.arc(px,py,4,0,7);ctx.fill()}
  const by=y+h/2;ctx.fillStyle=C.bg;ctx.fillRect(x-16,by-14,32,28);
  ln(x-18,by-7,x+18,by-7,C.ink,3);ln(x-10,by+7,x+10,by+7,C.ink,6);
  say('Battery',x-28,by-4,{a:'right',c:C.mute,z:13});say(nf(V,1)+' V',x-28,by+14,{a:'right',c:C.yel,m:1,w:500});
  if(kind==='res'){
    const rx=x+w,ry=y+h/2,heat=Math.min(1,V*I/250);
    ctx.fillStyle=C.bg;ctx.fillRect(rx-14,ry-44,28,88);
    const zz=()=>{ctx.beginPath();ctx.moveTo(rx,ry-44);for(let k=0;k<8;k++)ctx.lineTo(rx+(k%2?-11:11),ry-38+k*11);ctx.lineTo(rx,ry+44)};
    if(heat>.02){ctx.globalAlpha=heat*.5;ctx.strokeStyle=C.acc;ctx.lineWidth=14;zz();ctx.stroke();ctx.globalAlpha=1}
    ctx.strokeStyle=C.acc;ctx.lineWidth=3;ctx.lineJoin='round';zz();ctx.stroke();
    say('Resistor',rx+24,ry-4,{a:'left',c:C.mute,z:13});say(nf(R,1)+' Ω',rx+24,ry+14,{a:'left',c:C.acc,m:1});
    say('Current '+nf(I,1)+' A',x+w/2,y-16,{c:C.sky});
    say('More current, faster electrons. Hotter resistor.',W/2,Math.min(H-14,y+h+38),{c:C.mute,z:13});
  }else{
    const bx=x+w/2,b=Math.min(1,R/400),g=ctx.createRadialGradient(bx,y,8,bx,y,40+110*b);
    g.addColorStop(0,`rgba(255,241,184,${.25+.65*b})`);g.addColorStop(1,'rgba(255,241,184,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(bx,y,40+110*b,0,7);ctx.fill();
    ctx.fillStyle=C.bg;ctx.fillRect(bx-26,y-6,52,12);
    ctx.fillStyle=`rgba(255,241,184,${.15+.75*b})`;ctx.strokeStyle=C.yel;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(bx,y-8,22,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle='#5c5c65';ctx.fillRect(bx-10,y+12,20,12);
    ln(bx-8,y-4,bx+8,y-4,C.acc,2);
    say('Bulb',bx,y-40,{c:C.mute,z:13});
    say('Current '+nf(I,1)+' A',x+w/2,y+h+28,{c:C.sky});
    say('Bulb resistance '+nf(V/I||0,1)+' Ω. Brighter bulb, more power.',W/2,Math.min(H-12,y+h+52),{c:C.mute,z:13});
  }
}
function drawDist(v,res,t){
  const D=Math.max(res,1),x0=70,x1=W-60,gy=H*.62,sc=(x1-x0)/D,cyc=v.t+1.5,tt=Math.min(t%cyc,v.t),pos=v.v*tt,cx=x0+pos*sc;
  ctx.fillStyle='#141418';ctx.fillRect(0,gy,W,30);ln(0,gy+15,W,gy+15,'#3a3a42',2,[14,12]);
  const st=niceStep(D/(W<520?3:6));for(let m=0;m<=D+1e-9;m+=st){ln(x0+m*sc,gy+30,x0+m*sc,gy+38,C.mute,1.5);say(nf(m,1)+' m',x0+m*sc,gy+56,{c:C.mute,z:13,m:1})}
  ln(x1,gy,x1,gy-70,C.ink,2);ctx.fillStyle=C.mint;ctx.beginPath();ctx.moveTo(x1,gy-70);ctx.lineTo(x1+30,gy-61);ctx.lineTo(x1,gy-52);ctx.fill();
  ctx.fillStyle=C.acc;ctx.beginPath();ctx.roundRect(cx-44,gy-30,78,22,6);ctx.fill();ctx.beginPath();ctx.roundRect(cx-30,gy-46,44,18,7);ctx.fill();
  ctx.fillStyle='#ffffff';ctx.fillRect(cx-24,gy-42,14,10);ctx.fillRect(cx-6,gy-42,14,10);
  for(const wx of[cx-26,cx+18]){ctx.fillStyle='#1a1a1f';ctx.beginPath();ctx.arc(wx,gy-6,9,0,7);ctx.fill();const a=pos*sc/9;ln(wx,gy-6,wx+7*Math.cos(a),gy-6+7*Math.sin(a),C.mute,2)}
  say('Time '+tt.toFixed(1)+' s',W/2-90,44,{c:C.mute,m:1});say('Distance '+nf(pos,1)+' m',W/2+90,44,{c:C.mint,m:1});
}
function drawNewton(v,res,t){
  const gy=H*.7,sc=30,avail=Math.max(2,(W-220)/sc),dur=Math.min(4,Math.sqrt(2*avail/v.a)),tt=Math.min(t%(dur+.7),dur),s=34+Math.cbrt(v.m)*20,bx=150+.5*v.a*tt*tt*sc;
  ln(0,gy,W,gy,C.wire,3);for(let k=0;k<W;k+=22)ln(k,gy,k-12,gy+12,'#26262c',2);
  const len=Math.min(150,24+res*1.2);arrow(bx-len-10,gy-s/2,bx-8,gy-s/2,C.acc,6);say('F = '+nf(res,1)+' N',bx-len/2-10,gy-s/2-16,{c:C.acc,m:1});
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(bx,gy-s,s,s,6);ctx.fill();say(nf(v.m,1)+' kg',bx+s/2,gy-s/2+5,{c:'#0b0b0d',z:13,w:600});
  say('Speed '+nf(v.a*tt,1)+' m/s',W/2,44,{c:C.mute,m:1});
  say('Same force on more mass gives less acceleration',W/2,Math.min(H-14,gy+44),{c:C.mute,z:13});
}
function drawProj(v,res,t){
  const th=v.th*Math.PI/180,g=v.g,V=v.v,Tf=2*V*Math.sin(th)/g,Hm=(V*Math.sin(th))**2/(2*g),gy=H-52,x0=60;
  const s=Math.min((W-120)/Math.max(res,1),(H-130)/Math.max(Hm,.5)),X=a=>x0+V*Math.cos(th)*a*s,Y=a=>gy-(V*Math.sin(th)*a-.5*g*a*a)*s;
  ln(0,gy,W,gy,C.wire,3);const st=niceStep(res/(W<520?3:5));for(let m=st;m<=res;m+=st){ln(x0+m*s,gy,x0+m*s,gy+7,C.mute,1.5);say(nf(m,1),x0+m*s,gy+24,{c:C.mute,z:13,m:1})}
  ctx.setLineDash([5,7]);ctx.strokeStyle='#4a4a53';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<=60;k++){const a=Tf*k/60;k?ctx.lineTo(X(a),Y(a)):ctx.moveTo(X(a),Y(a))}ctx.stroke();ctx.setLineDash([]);
  const tt=Math.min(t%(Tf+1),Tf);ctx.strokeStyle=C.acc;ctx.lineWidth=3;ctx.beginPath();for(let k=0;k<=40;k++){const a=tt*k/40;k?ctx.lineTo(X(a),Y(a)):ctx.moveTo(X(a),Y(a))}ctx.stroke();
  ctx.fillStyle=C.acc;ctx.beginPath();ctx.arc(X(tt),Y(tt),8,0,7);ctx.fill();
  ln(x0,gy,x0+40*Math.cos(th),gy-40*Math.sin(th),C.ink,5);ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x0,gy,26,-th,0);ctx.stroke();say('θ '+v.th+'°',x0+34,gy-8,{a:'left',c:C.yel,z:13});
  const px=X(Tf/2);ln(px,gy,px,Y(Tf/2),'#4a4a53',1.5,[3,5]);say('Top '+nf(Hm,1)+' m',px,Y(Tf/2)-14,{c:C.mute,z:13});
  ctx.fillStyle=C.mint;ctx.beginPath();ctx.arc(x0+res*s,gy,6,0,7);ctx.fill();say('Lands at '+nf(res,1)+' m',Math.min(W-70,x0+res*s),gy-14,{c:C.mint,z:13});
}
function drawPend(v,res,t){
  const px=W/2,py=46,L=36+v.L/5*(H-140),a0=.45,a=a0*Math.cos(2*Math.PI*t/res),bx=px+L*Math.sin(a),by=py+L*Math.cos(a);
  ln(px-70,py,px+70,py,C.wire,6);
  ctx.setLineDash([4,7]);ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(px,py,L,Math.PI/2-a0,Math.PI/2+a0);ctx.stroke();ctx.setLineDash([]);
  ln(px,py,bx,by,C.ink,2.5);ctx.fillStyle=C.acc;ctx.beginPath();ctx.arc(bx,by,16,0,7);ctx.fill();
  say('Swings '+Math.floor(t/res),20,H-20,{a:'left',c:C.mute,m:1});say('One swing takes '+nf(res,2)+' s',W-20,H-20,{a:'right',c:C.acc,m:1});
}
function drawRect(v,res,t){
  const u=Math.min((W-150)/12,(H-110)/10),x=(W-v.l*u)/2,y=(H-v.w*u)/2+8,cols=Math.ceil(v.l),rows=Math.ceil(v.w),tot=cols*rows,k=Math.min(tot,Math.floor(t*8)%(tot+18));
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const cw=Math.min(1,v.l-i)*u,ch=Math.min(1,v.w-j)*u,idx=j*cols+i;
    if(idx<k){ctx.fillStyle='rgba(185,242,220,.5)';ctx.fillRect(x+i*u+1,y+j*u+1,cw-2,ch-2)}
    ctx.strokeStyle='#26262c';ctx.lineWidth=1;ctx.strokeRect(x+i*u,y+j*u,cw,ch)}
  ctx.strokeStyle=C.lil;ctx.lineWidth=3;ctx.strokeRect(x,y,v.l*u,v.w*u);
  say('l = '+nf(v.l,1)+' m',W/2,y+v.w*u+26,{c:C.lil,m:1});say('w = '+nf(v.w,1)+' m',x-12,y+v.w*u/2+5,{a:'right',c:C.lil,m:1});
  say(k+' squares of 1 m² counted',W/2,y-16,{c:C.mint});
}
function drawCircle(v,res,t){
  const u=Math.min(W,H)*.4/6,R=v.r*u,cx=W/2,cy=H/2+10,p=Math.min(1,(t*.35)%1.3),a=-Math.PI/2+p*2*Math.PI;
  ctx.fillStyle='rgba(169,212,255,.38)';ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R,-Math.PI/2,a);ctx.closePath();ctx.fill();
  ctx.strokeStyle=C.lil;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
  ln(cx,cy,cx+R*Math.cos(a),cy+R*Math.sin(a),C.ink,2.5);ctx.fillStyle=C.ink;ctx.beginPath();ctx.arc(cx,cy,4,0,7);ctx.fill();
  say('r = '+nf(v.r,1)+' m',cx+R*Math.cos(a)/2,cy+R*Math.sin(a)/2-10,{c:C.ink,m:1,z:13});
  say('Filled '+nf(res*p,1)+' of '+nf(res,1)+' m²',W/2,Math.max(30,cy-R-18),{c:C.sky});
}
function drawTri(v,res,t){
  const u=Math.min((W-160)/14,(H-110)/10),b=v.b*u,h=v.h*u,x=(W-b)/2,gy=(H+h)/2+6,ax=x+b/2+Math.sin(t*.8)*b*.6,ay=gy-h;
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.setLineDash([5,6]);ctx.strokeRect(x,ay,b,h);ctx.setLineDash([]);
  ctx.fillStyle='rgba(185,242,220,.42)';ctx.strokeStyle=C.mint;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,gy);ctx.lineTo(x+b,gy);ctx.lineTo(ax,ay);ctx.closePath();ctx.fill();ctx.stroke();
  ln(ax,ay,ax,gy,C.yel,2,[4,5]);if(ax<x||ax>x+b)ln(ax,gy,ax<x?x:x+b,gy,C.yel,1.5,[4,5]);
  say('h = '+nf(v.h,1)+' m',ax+10,ay+h/2,{a:'left',c:C.yel,m:1,z:13});say('b = '+nf(v.b,1)+' m',x+b/2,gy+26,{c:C.mint,m:1});
  say('The top slides, the area stays half the dashed box',W/2,Math.max(26,ay-18),{c:C.mute,z:13});
}
function drawPyth(v,res,t){
  const a=v.a,b=v.b,u=Math.min((W-80)/(2*a+b),(H-70)/(a+2*b)),ox=(W-(2*a+b)*u)/2+a*u,oy=(H-(a+2*b)*u)/2+(a+b)*u;
  const P=(x,y)=>[ox+x*u,oy-y*u],ph=Math.floor(t/1.6)%4;
  const sq=(pts,col,on,lab,cx,cy)=>{ctx.fillStyle=col;ctx.globalAlpha=on?.6:.18;ctx.beginPath();pts.forEach((p,i)=>{const[sx,sy]=P(...p);i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy)});ctx.closePath();ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();const[lx,ly]=P(cx,cy);say(lab,lx,ly+5,{c:C.ink,m:1,z:13})};
  sq([[0,0],[b,0],[b,-b],[0,-b]],C.sky,ph===1||ph===3,'b² = '+nf(b*b),b/2,-b/2);
  sq([[0,0],[0,a],[-a,a],[-a,0]],C.mint,ph===0||ph===3,'a² = '+nf(a*a),-a/2,a/2);
  sq([[0,a],[b,0],[b+a,b],[a,a+b]],C.acc,ph>=2,'c² = '+nf(res*res),(a+b)/2,(a+b)/2);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();[[0,0],[b,0],[0,a]].forEach((p,i)=>{const[sx,sy]=P(...p);i?ctx.lineTo(sx,sy):ctx.moveTo(sx,sy)});ctx.closePath();ctx.stroke();
  say(ph===3?nf(a*a)+' + '+nf(b*b)+' = '+nf(res*res):'a² + b² = c²',W/2,24,{c:C.yel,m:1});
}
function drawWave(v,res,t){
  const sc=(W-80)/12,amp=Math.min(60,H*.18),y0=H/2+10,ph=m=>2*Math.PI*(m/v.lam-v.f*t);
  ln(40,y0,W-40,y0,'#26262c',1.5);
  ctx.strokeStyle=C.sky;ctx.lineWidth=3;ctx.beginPath();for(let px=40;px<=W-40;px+=2){const y=y0-amp*Math.sin(ph((px-40)/sc));px>40?ctx.lineTo(px,y):ctx.moveTo(px,y)}ctx.stroke();
  const xc=v.lam*((.25+v.f*t)%1),a1=40+xc*sc,a2=a1+v.lam*sc;
  if(a2<W-40){const by=y0-amp-22;ln(a1,by,a2,by,C.yel,2);ln(a1,by-6,a1,by+6,C.yel,2);ln(a2,by-6,a2,by+6,C.yel,2);say('λ = '+nf(v.lam,1)+' m',(a1+a2)/2,by-10,{c:C.yel,m:1,z:13})}
  const bxm=Math.min(2.5,11),bx=40+bxm*sc;ctx.fillStyle=C.acc;ctx.beginPath();ctx.arc(bx,y0-amp*Math.sin(ph(bxm)),9,0,7);ctx.fill();
  say('This float bobs '+nf(v.f,1)+' times a second',bx,y0+amp+40,{c:C.acc,z:13});
  say('Each crest moves '+nf(res,2)+' m every second',W/2,H-18,{c:C.mute,z:13});
}
function drawCI(v,res,t){
  const N=Math.round(v.n),x0=74,x1=W-24,y0=70,y1=H-50,amt=k=>v.P*(1+v.r/100)**k,mx=amt(N)*1.05,Y=a=>y1-(a/mx)*(y1-y0),bw=(x1-x0)/(N+1);
  const rev=Math.min(N,Math.floor(t*3)%(N+8));
  ln(x0,y1,x1,y1,C.wire,2);say('0',x0-8,y1+4,{a:'right',c:C.mute,z:13,m:1});say(nf(mx,0),x0-8,y0+4,{a:'right',c:C.mute,z:13,m:1});ln(x0,y0,x1,y0,'#1c1c21',1);
  for(let k=0;k<=rev;k++){ctx.fillStyle=k===rev?C.mint:'rgba(185,242,220,.55)';ctx.fillRect(x0+k*bw+bw*.15,Y(amt(k)),bw*.7,y1-Y(amt(k)))}
  ctx.setLineDash([5,5]);ctx.strokeStyle=C.lil;ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<=N;k++){const px=x0+k*bw+bw/2,py=Y(v.P*(1+v.r/100*k));k?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke();ctx.setLineDash([]);
  const st=Math.max(1,niceStep(N/(W<520?4:8)));for(let k=0;k<=N;k+=st)say(String(k),x0+k*bw+bw/2,y1+20,{c:C.mute,z:13,m:1});
  say('Year '+rev+': '+nf(amt(rev),0),Math.min(x1-60,Math.max(x0+60,x0+rev*bw+bw/2)),Math.max(20,Y(amt(rev))-12),{c:C.mint,m:1,z:13});
  say('Bars: compound   Dashed line: simple interest',W/2,H-10,{c:C.mute,z:13});
}
const dot=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()};
const poly=(pts,fill,stroke,w=2.5)=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=w;ctx.lineJoin='round';ctx.stroke()}};
const tri=u=>{u=((u%2)+2)%2;return u<1?u:2-u};
const ease=p=>p<.5?2*p*p:1-(-2*p+2)**2/2;
function drawTrig(v,res,t,kind){
  const R=Math.min(H*.3,W*.19),cx=R+56,cy=H/2+10,a=v.th*Math.PI/180,g=(t*.7)%(2*Math.PI),cl=y=>Math.max(-1.6,Math.min(1.6,y)),fv=x=>kind==='tan'?Math.tan(x):Math.sin(x);
  ln(cx-R-24,cy,cx+R+24,cy,'#3a3a42',1.5);ln(cx,cy-R-24,cx,cy+R+24,'#3a3a42',1.5);
  ctx.strokeStyle=C.lil;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
  const px=cx+R*Math.cos(a),py=cy-R*Math.sin(a);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,R*.24,0,-a,true);ctx.stroke();
  ln(px,cy,px,py,C.mint,3);ln(cx,cy,px,cy,C.sky,3);ln(cx,cy,px,py,C.ink,2.5);
  if(kind==='tan'){const ty=cy-R*cl(Math.tan(a));ln(cx+R,cy-R*1.6,cx+R,cy+R*1.6,'#26262c',1.5);ln(cx,cy,cx+R,ty,'#4a4a53',1.5,[4,5]);ln(cx+R,cy,cx+R,ty,C.acc,3.5);say('tan',cx+R+8,(cy+ty)/2+4,{a:'left',c:C.acc,z:13})}
  dot(px,py,6,C.ink);
  say('sin',px+(Math.cos(a)>=0?8:-8),(cy+py)/2+4,{a:Math.cos(a)>=0?'left':'right',c:C.mint,z:13});
  say('cos',(cx+px)/2,cy+(Math.sin(a)>=0?18:-8),{c:C.sky,z:13});
  say('θ '+v.th+'°',cx+R*.3,cy-8,{a:'left',c:C.yel,z:13});
  const gx=cx+R*Math.cos(g),gy=cy-R*Math.sin(g);dot(gx,gy,4,'#8f8f99');
  const gx0=cx+R+(kind==='tan'?64:48),gx1=W-24;
  if(gx1-gx0>120){
    const X=d=>gx0+d/360*(gx1-gx0);ln(gx0,cy,gx1,cy,'#3a3a42',1.5);
    ctx.strokeStyle=kind==='tan'?C.acc:C.mint;ctx.lineWidth=2.5;ctx.beginPath();let pen=false,prev=0;
    for(let d=0;d<=360;d+=2){const yy=cy-R*cl(fv(d*Math.PI/180));if(pen&&Math.abs(yy-prev)>R)pen=false;pen?ctx.lineTo(X(d),yy):ctx.moveTo(X(d),yy);pen=true;prev=yy}ctx.stroke();
    if(kind==='sin'){ctx.strokeStyle=C.sky;ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.beginPath();for(let d=0;d<=360;d+=3){const yy=cy-R*Math.cos(d*Math.PI/180);d?ctx.lineTo(X(d),yy):ctx.moveTo(X(d),yy)}ctx.stroke();ctx.setLineDash([])}
    for(const d of[90,180,270,360])say(d+'°',X(d),cy+18,{c:C.mute,z:13,m:1});
    const gd=g*180/Math.PI,gv=cy-R*cl(fv(g));ln(gx,gy,X(gd),gv,'rgba(255,255,255,.16)',1,[3,5]);dot(X(gd),gv,4,'#8f8f99');
    const uv=fv(a);if(Math.abs(uv)<=1.6)dot(X(v.th),cy-R*uv,6,C.ink);
  }
  say(kind==='tan'?'tan '+v.th+'° = '+nf(res,3):'sin '+v.th+'° = '+nf(res,3)+'    cos '+v.th+'° = '+nf(Math.cos(a),3),W/2,28,{c:C.ink,m:1,z:13});
}
function drawHD(v,res,t){
  const gy=H-52,x0=70,s=Math.min((W-180)/v.d,(H-110)/Math.max(res,.5)),bx=x0+v.d*s,bh=res*s,th=v.th*Math.PI/180;
  ln(0,gy,W,gy,C.wire,3);
  ln(x0,gy,x0-10,gy+0,C.ink,2);poly([[x0,gy-4],[x0-9,gy],[x0+9,gy]],C.ink);
  ctx.fillStyle='#141418';ctx.fillRect(bx,gy-bh,48,bh);ctx.strokeStyle=C.lil;ctx.lineWidth=2;ctx.strokeRect(bx,gy-bh,48,bh);
  for(let y=gy-bh+12;y<gy-10;y+=16)ln(bx+10,y,bx+38,y,'#2c2c33',5);
  const a=Math.min(th,(t*.45)%(th+.9)),L=Math.hypot(v.d*s,bh)*1.04;
  ln(x0,gy-4,x0+Math.cos(a)*L,gy-4-Math.sin(a)*L,C.yel,2,[6,5]);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x0,gy-4,36,-a,0);ctx.stroke();
  say('θ '+v.th+'°',x0+44,gy-12,{a:'left',c:C.yel,z:13});
  ln(x0,gy+14,bx,gy+14,C.sky,1.5);say('d = '+nf(v.d,1)+' m',(x0+bx)/2,gy+34,{c:C.sky,m:1,z:13});
  say('h = '+nf(res,1)+' m',Math.min(W-6,bx+56),Math.max(20,gy-bh/2),{a:bx+56+80>W?'right':'left',c:C.lil,m:1});
}
function drawCosLaw(v,res,t){
  const Cr=v.C*Math.PI/180,A=[v.b*Math.cos(Cr),v.b*Math.sin(Cr)],B=[v.a,0],xs=[0,v.a,A[0]],mnx=Math.min(...xs),mxx=Math.max(...xs);
  const s=Math.min((W-140)/(mxx-mnx),(H-120)/Math.max(A[1],.5)),ox=(W-(mxx-mnx)*s)/2-mnx*s,oy=(H+A[1]*s)/2+4,P=([x,y])=>[ox+x*s,oy-y*s];
  const c0=P([0,0]),a0=P(A),b0=P(B);
  poly([c0,b0,a0],'rgba(207,198,255,.12)',null);
  ln(...c0,...b0,C.sky,3);ln(...c0,...a0,C.mint,3);ln(...a0,...b0,C.ink,3+1.5*Math.sin(t*3));
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(...c0,30,-Cr,0);ctx.stroke();
  say('C '+v.C+'°',c0[0]+36,c0[1]-8,{a:'left',c:C.yel,z:13});
  say('a = '+nf(v.a,1),(c0[0]+b0[0])/2,c0[1]+22,{c:C.sky,m:1,z:13});
  say('b = '+nf(v.b,1),(c0[0]+a0[0])/2-12,(c0[1]+a0[1])/2,{a:'right',c:C.mint,m:1,z:13});
  say('c = '+nf(res,2),(a0[0]+b0[0])/2+12,(a0[1]+b0[1])/2,{a:'left',c:C.ink,m:1,z:13});
  say('When C is 90°, this becomes Pythagoras',W/2,24,{c:C.mute,z:13});
}
function drawHeron(v,res,t){
  const{a,b,c}=v,s2=(a+b+c)/2;
  if(!(res>0)){
    const u=Math.min(26,(W-80)/Math.max(a,b,c));[a,b,c].forEach((L,i)=>{const y=H/2-30+i*30;ln(W/2-L*u/2,y,W/2+L*u/2,y,[C.sky,C.mint,C.ink][i],4);say(['a','b','c'][i],W/2-L*u/2-10,y+5,{a:'right',c:C.mute,z:13})});
    say("These sides can't make a triangle",W/2,46,{c:C.ink});say('Each side must be shorter than the other two added together',W/2,H-30,{c:C.mute,z:13});return}
  const cx=(b*b-a*a+c*c)/(2*c),cy=Math.sqrt(Math.max(0,b*b-cx*cx)),mnx=Math.min(0,cx),mxx=Math.max(c,cx);
  const s=Math.min((W-120)/(mxx-mnx),(H-130)/cy),ox=(W-(mxx-mnx)*s)/2-mnx*s,oy=(H+cy*s)/2+10,P=(x,y)=>[ox+x*s,oy-y*s];
  const A=P(0,0),B=P(c,0),Cv=P(cx,cy),ph=t%6,p=Math.min(1,ph/2.6),fa=ph>2.6?Math.min(.45,(ph-2.6)*.35):0;
  poly([A,B,Cv],`rgba(185,242,220,${fa})`,C.ink);
  const seg=[[A,B,c],[B,Cv,a],[Cv,A,b]];let d=p*(a+b+c);ctx.strokeStyle=C.yel;ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(...A);let end=A;
  for(const[p0,p1,L]of seg){if(d<=0)break;const f=Math.min(1,d/L);end=[p0[0]+(p1[0]-p0[0])*f,p0[1]+(p1[1]-p0[1])*f];ctx.lineTo(...end);d-=L}ctx.stroke();dot(...end,6,C.yel);
  say('c = '+nf(c,1),(A[0]+B[0])/2,A[1]+24,{c:C.ink,m:1,z:13});
  say('a = '+nf(a,1),(B[0]+Cv[0])/2+12,(B[1]+Cv[1])/2,{a:'left',c:C.ink,m:1,z:13});
  say('b = '+nf(b,1),(A[0]+Cv[0])/2-12,(A[1]+Cv[1])/2,{a:'right',c:C.ink,m:1,z:13});
  say(ph<2.6?'Walking the perimeter: a + b + c = '+nf(2*s2,2):'s = half the perimeter = '+nf(s2,2),W/2,28,{c:C.yel,m:1,z:13});
  if(fa>0)say('Area '+nf(res,2)+' m²',(A[0]+B[0]+Cv[0])/3,(A[1]+B[1]+Cv[1])/3+5,{c:C.mint,m:1,z:13});
}
function drawTrap(v,res,t){
  const{a,b,h}=v,span=a+b+Math.abs(b-a)/2,u=Math.min((W-120)/span,(H-130)/h),x0=(W-span*u)/2+Math.max(0,(a-b)/2)*u,gy=(H+h*u)/2+4,o=(b-a)/2;
  const T1=[[x0,gy],[x0+b*u,gy],[x0+(o+a)*u,gy-h*u],[x0+o*u,gy-h*u]];
  const T2=[[x0+b*u,gy],[x0+(a+b)*u,gy],[x0+(o+a+b)*u,gy-h*u],[x0+(o+a)*u,gy-h*u]];
  const al=Math.max(0,Math.sin(t*1.2));
  ctx.globalAlpha=al;poly(T2,'rgba(207,198,255,.18)',C.lil,2);ctx.globalAlpha=1;
  poly(T1,'rgba(185,242,220,.35)',C.mint,3);
  ln(x0+o*u+a*u/2,gy-h*u,x0+o*u+a*u/2,gy,C.yel,2,[4,5]);
  say('a = '+nf(a,1),x0+(o+a/2)*u,gy-h*u-12,{c:C.mint,m:1,z:13});say('b = '+nf(b,1),x0+b*u/2,gy+24,{c:C.mint,m:1,z:13});say('h = '+nf(h,1),x0+(o+a/2)*u+8,gy-h*u/2,{a:'left',c:C.yel,m:1,z:13});
  say('Two copies make a parallelogram (a + b) × h, so one is half of it',W/2,24,{c:C.mute,z:13});
}
function drawCircum(v,res,t){
  const r=v.r,u=Math.min((W-110)/(2*Math.PI*r+2*r),(H-150)/(2*r),60),R=r*u,gy=H*.7,x0=50+R,p=Math.min(1,(t%6)/4),rot=p*2*Math.PI,cx=x0+rot*R,cy=gy-R;
  ln(0,gy,W,gy,C.wire,2);ln(x0,gy,cx,gy,C.mint,5);
  ln(x0,gy-8,x0,gy+8,C.ink,2);const xe=x0+2*Math.PI*R;ln(xe,gy-8,xe,gy+8,C.ink,2);
  ctx.strokeStyle=C.lil;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
  const ma=Math.PI/2+rot,mx=cx+R*Math.cos(ma),my=cy+R*Math.sin(ma);ln(cx,cy,mx,my,C.ink,2);dot(mx,my,6,C.mint);dot(cx,cy,3,C.ink);
  say('r = '+nf(r,1)+' m',cx,cy-R-12,{c:C.ink,m:1,z:13});
  say('Rolled out '+nf(res*p,2)+' m',(x0+cx)/2,gy+28,{c:C.mint,m:1,z:13});
  say('One full turn lays down 2πr = '+nf(res,2)+' m',W/2,28,{c:C.mute,z:13});
}
function drawQuad(v,res,t){
  const{a,b,c}=v;if(!a){say('a cannot be 0 in a quadratic',W/2,H/2,{c:C.mute});return}
  const D=b*b-4*a*c,xv=-b/(2*a),yv=c-b*b/(4*a),rts=D>=0?[(-b-Math.sqrt(D))/(2*a),(-b+Math.sqrt(D))/(2*a)]:[];
  const span=Math.max(8,rts.length?Math.abs(rts[1]-rts[0])*1.8+4:8),x0=xv-span/2,x1=xv+span/2,f=x=>a*x*x+b*x+c;
  let lo=Math.min(0,yv),hi=Math.max(0,f(x0),f(x1));hi=Math.min(hi,lo+Math.abs(yv)*3+span*2);if(hi-lo<2)hi=lo+2;lo-=(hi-lo)*.08;hi+=(hi-lo)*.08;
  const X=x=>40+(x-x0)/(x1-x0)*(W-80),Y=y=>H-40-(y-lo)/(hi-lo)*(H-90);
  const st=niceStep(span/8);for(let x=Math.ceil(x0/st)*st;x<=x1;x+=st){ln(X(x),40,X(x),H-40,'#1a1a1f',1);say(nf(x,1),X(x),Math.min(H-20,Math.max(54,Y(0)+18)),{c:C.mute,z:13,m:1})}
  ln(40,Y(0),W-40,Y(0),'#4a4a53',1.5);if(X(0)>40&&X(0)<W-40)ln(X(0),40,X(0),H-40,'#4a4a53',1.5);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=200;i++){const x=x0+(x1-x0)*i/200,y=Math.max(lo-5,Math.min(hi+5,f(x)));i?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y))}ctx.stroke();
  dot(X(xv),Y(yv),5,C.lil);say('vertex',X(xv),Y(yv)+(a>0?22:-12),{c:C.lil,z:13});
  rts.forEach(r=>{dot(X(r),Y(0),7,C.mint);say('x = '+nf(r,2),X(r),Y(0)-14,{c:C.mint,m:1,z:13})});
  const tx=x0+(x1-x0)*((t*.12)%1),ty=f(tx);if(ty>=lo&&ty<=hi)dot(X(tx),Y(ty),5,C.yel);
  say(D<0?'No real roots: the curve never touches the x-axis':D===0?'One repeated root':'b² − 4ac = '+nf(D,2)+', so two roots',W/2,26,{c:C.mute,z:13});
}
function drawPts(v,res,t,kind){
  const u=Math.min((W-60)/20,(H-50)/20),ox=W/2,oy=H/2+6,P=(x,y)=>[ox+x*u,oy-y*u];
  for(let k=-10;k<=10;k++){ln(...P(k,-10),...P(k,10),k?'#16161a':'#4a4a53',k?1:1.5);ln(...P(-10,k),...P(10,k),k?'#16161a':'#4a4a53',k?1:1.5)}
  const p1=P(v.x1,v.y1),p2=P(v.x2,v.y2),q=P(v.x2,v.y1);
  ln(...p1,...q,C.sky,2.5,[6,5]);ln(...q,...p2,C.mint,2.5,[6,5]);ln(...p1,...p2,C.ink,3);
  const f=tri(t*.4);dot(p1[0]+(p2[0]-p1[0])*f,p1[1]+(p2[1]-p1[1])*f,5,C.yel);
  dot(...p1,7,C.ink);dot(...p2,7,C.ink);
  say('('+nf(v.x1,1)+', '+nf(v.y1,1)+')',p1[0],p1[1]+22,{c:C.ink,m:1,z:13});say('('+nf(v.x2,1)+', '+nf(v.y2,1)+')',p2[0],p2[1]-14,{c:C.ink,m:1,z:13});
  say('run '+nf(v.x2-v.x1,1),(p1[0]+q[0])/2,q[1]+(v.y2>=v.y1?20:-10),{c:C.sky,m:1,z:13});say('rise '+nf(v.y2-v.y1,1),q[0]+10,(q[1]+p2[1])/2,{a:'left',c:C.mint,m:1,z:13});
  say(kind==='dist'?'d = √(run² + rise²) = '+nf(res,2):'m = rise ÷ run = '+nf(res,3),W/2,24,{c:C.ink,m:1,z:13});
}
function gas(o){
  const x0=56,y0=56,y1=H-64,full=Math.max(160,W-250),w=Math.max(50,Math.min(1,o.wf)*full),ih=y1-y0;
  if(o.heat){ctx.fillStyle=`rgba(255,200,160,${.1+.5*o.heat})`;ctx.fillRect(x0,y1+8,w,6)}
  ln(x0,y0,x0+full+20,y0,C.ink,3);ln(x0,y1,x0+full+20,y1,C.ink,3);ln(x0,y0,x0,y1,C.ink,3);
  let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let i=0;i<o.N;i++){const px=rnd(),py=rnd(),vx=.3+rnd(),vy=.3+rnd();const x=x0+8+tri(px*2+vx*o.t*o.spd*.5)*(w-16),y=y0+8+tri(py*2+vy*o.t*o.spd*.5)*(ih-16);dot(x,y,3.5,C.sky)}
  ctx.fillStyle='#cfd0d6';ctx.fillRect(x0+w,y0+3,12,ih-6);ln(x0+w+12,(y0+y1)/2,x0+full+20,(y0+y1)/2,'#8f9098',6);
  const gx=W-82,gy=118,r=46,fr=Math.max(0,Math.min(1,Math.log10(Math.max(o.P,1))/4.4));
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=6;ctx.beginPath();ctx.arc(gx,gy,r,.75*Math.PI,2.25*Math.PI);ctx.stroke();
  ctx.strokeStyle=C.ink;ctx.beginPath();ctx.arc(gx,gy,r,.75*Math.PI,(.75+1.5*fr)*Math.PI);ctx.stroke();
  const na=(.75+1.5*fr)*Math.PI;ln(gx,gy,gx+(r-10)*Math.cos(na),gy+(r-10)*Math.sin(na),C.acc,3);dot(gx,gy,4,C.ink);
  say('Pressure',gx,gy-r-12,{c:C.mute,z:13});say(nf(o.P,1)+' kPa',gx,gy+r+18,{c:C.ink,m:1,z:13});
  if(o.label)say(o.label,x0,y1+38,{a:'left',c:C.mute,z:13});
}
function drawBoyle(v,res,t){const f=(1-Math.cos(2*Math.PI*t/6))/2,Vc=v.V1+(v.V2-v.V1)*f;gas({N:40,spd:1,wf:Vc/20,P:v.P1*v.V1/Vc,t,label:'Same gas, same temperature. Volume '+nf(Vc,1)+' L'})}
function drawCharles(v,res,t){const f=(1-Math.cos(2*Math.PI*t/6))/2,Tc=v.T1+(v.T2-v.T1)*f,Vc=v.V1*Tc/v.T1;gas({N:40,spd:Math.sqrt(Tc/300),wf:Vc/40,P:101.3,heat:(Tc-150)/450,t,label:nf(Tc,0)+' K makes '+nf(Vc,1)+' L at the same pressure'})}
function beaker(o){
  const bw=Math.min(W*.36,250),bh=Math.min(H*.64,270),bx=(W-bw)/2,by=(H-bh)/2+12,ly=by+bh*(1-Math.min(1,o.level));
  ctx.fillStyle=`rgba(169,212,255,${.1+.45*o.alpha})`;ctx.fillRect(bx+3,ly,bw-6,by+bh-ly-3);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bx-10,by-6);ctx.lineTo(bx,by);ctx.lineTo(bx,by+bh);ctx.lineTo(bx+bw,by+bh);ctx.lineTo(bx+bw,by);ctx.stroke();
  for(let k=1;k<10;k++)ln(bx,by+bh*k/10,bx+(k%5?8:16),by+bh*k/10,'#5c5c65',1.5);
  let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let i=0;i<o.dots;i++){const x=bx+10+rnd()*(bw-20)+3*Math.sin(o.t*1.3+i),y=ly+8+rnd()*Math.max(1,by+bh-ly-16)+3*Math.cos(o.t+i*1.7);dot(x,y,3.2,C.ink)}
  say(o.side,bx+bw+14,ly+5,{a:'left',c:C.sky,m:1,z:13});say(o.note,W/2,H-16,{c:C.mute,z:13});
}
function drawPH(v,res,t){
  const cols=['#d9534f','#e2774f','#ea9c4f','#e9c35a','#d8dc5f','#a8d26a','#79c47f','#5cb79b','#52a8b3','#4f8fc0','#5579c6','#5e66c6','#6a58c0','#7650b6','#7e4aa8'];
  const x0=50,x1=W-50,y=H*.64,X=p=>x0+p/14*(x1-x0),gr=ctx.createLinearGradient(x0,0,x1,0);cols.forEach((c,i)=>gr.addColorStop(i/14,c));
  ctx.fillStyle=gr;ctx.fillRect(x0,y,x1-x0,26);
  for(let p=0;p<=14;p++){ln(X(p),y+26,X(p),y+32,C.mute,1.5);if(!(p%(W<520?7:2))||p===7)say(String(p),X(p),y+48,{c:C.mute,z:13,m:1})}
  say('Acid',x0,y-12,{a:'left',c:C.mute,z:13});say('Neutral',X(7),y-12,{c:C.mute,z:13});say('Base',x1,y-12,{a:'right',c:C.mute,z:13});
  const ph=Math.max(0,Math.min(14,res)),mx=X(ph),bob=Math.sin(t*3)*3,col=cols[Math.round(ph)];
  poly([[mx,y-2],[mx-9,y-18+bob],[mx+9,y-18+bob]],C.ink);
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(mx,y-120+bob);ctx.bezierCurveTo(mx+30,y-80+bob,mx+26,y-40+bob,mx,y-40+bob);ctx.bezierCurveTo(mx-26,y-40+bob,mx-30,y-80+bob,mx,y-120+bob);ctx.fill();
  say('pH '+nf(res,1)+(res<6.95?', acidic':res>7.05?', basic':', neutral'),W/2,30,{c:C.ink,m:1});
}
function drawDensity(v,res,t){
  const tx0=W*.22,tx1=W*.78,ty0=60,ty1=H-36,wl=ty0+(ty1-ty0)*.3,s=Math.min(120,(ty1-wl)*.6,28+Math.cbrt(v.V)*18),fr=res/1000,bx=(tx0+tx1)/2-s/2;
  ctx.fillStyle='rgba(169,212,255,.16)';ctx.fillRect(tx0,wl,tx1-tx0,ty1-wl);ln(tx0,wl,tx1,wl,C.sky,2);
  let y;if(fr<1)y=wl-s*(1-fr)+Math.sin(t*2)*3;else{const p=Math.min(1,(t%5)/3);y=wl-s*.2+(ty1-s-(wl-s*.2))*ease(p)}
  ctx.fillStyle='rgba(207,198,255,.85)';ctx.fillRect(bx,y,s,s);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.strokeRect(bx,y,s,s);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(tx0,ty0);ctx.lineTo(tx0,ty1);ctx.lineTo(tx1,ty1);ctx.lineTo(tx1,ty0);ctx.stroke();
  say(fr<1?'Floats: '+Math.round(fr*100)+'% of the block is under water':'Sinks: denser than water (1000 kg/m³)',W/2,30,{c:C.ink});
  say('Water',tx1-10,wl+22,{a:'right',c:C.sky,z:13});
}
function drawDrop(v,res,t){
  const gy=H-40,top=50,s=(gy-top-14)/v.h,Tf=Math.sqrt(2*v.h/v.g),tt=Math.min(t%(Tf+1.2),Tf),y=v.h-.5*v.g*tt*tt,bx=W*.32;
  ln(0,gy,W*.5,gy,C.wire,3);ln(bx-56,gy,bx-56,gy-v.h*s,'#4a4a53',2);
  const st=niceStep(v.h/5);for(let m=0;m<=v.h+1e-9;m+=st){ln(bx-62,gy-m*s,bx-50,gy-m*s,C.mute,1.5);say(nf(m,1)+' m',bx-68,gy-m*s+4,{a:'right',c:C.mute,z:13,m:1})}
  dot(bx,gy-y*s-12,12,C.ink);
  const fr=Math.max(0,y/v.h),bw=48,bxp=W*.6,mh=H-130,base=gy;
  ctx.fillStyle=C.lil;ctx.fillRect(bxp,base-mh*fr,bw,mh*fr);ctx.fillStyle=C.mint;ctx.fillRect(bxp+bw+24,base-mh*(1-fr),bw,mh*(1-fr));
  ln(bxp-8,base,bxp+2*bw+32,base,C.wire,2);
  say('Stored',bxp+bw/2,base+20,{c:C.lil,z:13});say('Moving',bxp+bw*1.5+24,base+20,{c:C.mint,z:13});
  say(nf(res*fr,0)+' J',bxp+bw/2,base-mh*fr-8,{c:C.lil,m:1,z:13});say(nf(res*(1-fr),0)+' J',bxp+bw*1.5+24,base-mh*(1-fr)-8,{c:C.mint,m:1,z:13});
  say('Total energy stays '+nf(res,0)+' J',bxp+bw+12,30,{c:C.ink,z:13});
}
function drawSpring(v,res,t){
  const cx=W*.38,top=40,L0=70,e=v.x*(H-220)/.5*(1+.05*Math.sin(t*5)),by=top+L0+e;
  ln(cx-70,top,cx+70,top,C.wire,6);for(let k=-64;k<70;k+=14)ln(cx+k,top,cx+k+10,top-10,'#3a3a42',2);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx,top);const n=16;for(let i=1;i<n;i++)ctx.lineTo(cx+(i%2?-16:16),top+10+(by-top-20)*i/n);ctx.lineTo(cx,by-6);ctx.lineTo(cx,by);ctx.stroke();
  ctx.fillStyle=C.lil;ctx.fillRect(cx-28,by,56,44);
  ln(cx-90,top+L0,cx+90,top+L0,'#4a4a53',1.5,[5,5]);say('rest',cx-96,top+L0+4,{a:'right',c:C.mute,z:13});
  ln(cx+80,top+L0,cx+80,by,C.yel,2);say('x = '+nf(v.x,2)+' m',cx+88,(top+L0+by)/2,{a:'left',c:C.yel,m:1,z:13});
  const len=Math.min(110,20+res*.5);arrow(cx,by+52+len,cx,by+48,C.acc,4);
  say('F = '+nf(res,1)+' N',cx+14,by+56+len/2,{a:'left',c:C.acc,m:1,z:13});
  say('Twice the stretch, twice the force',W-20,H-18,{a:'right',c:C.mute,z:13});
}
function drawGrav(v,res,t){
  const d=90+(v.r/100)*(W-320),cy=H/2+10,ax=W/2-d/2,bx=W/2+d/2,r1=10+Math.cbrt(v.m1/1e6)*34,r2=10+Math.cbrt(v.m2/1e6)*34;
  ln(ax,cy+Math.max(r1,r2)+28,bx,cy+Math.max(r1,r2)+28,C.mute,1.5);say('r = '+nf(v.r,1)+' m',W/2,cy+Math.max(r1,r2)+48,{c:C.mute,m:1,z:13});
  dot(ax,cy,r1,'#cfd0d6');dot(bx,cy,r2,C.sky);
  const L=Math.max(10,Math.min(d/2-Math.max(r1,r2)-6,14+(Math.log10(res)+6)*14))*(1+.08*Math.sin(t*4));
  arrow(ax+r1+4,cy,ax+r1+4+L,cy,C.acc,4);arrow(bx-r2-4,cy,bx-r2-4-L,cy,C.acc,4);
  say('m₁ '+nf(v.m1,0)+' kg',ax,cy-r1-14,{c:C.ink,z:13});say('m₂ '+nf(v.m2,0)+' kg',bx,cy-r2-14,{c:C.ink,z:13});
  say('F = '+nf(res,3)+' N on each mass',W/2,30,{c:C.ink,m:1,z:13});say('Double the distance, a quarter of the force',W/2,H-18,{c:C.mute,z:13});
}
function drawSnell(v,res,t){
  const cx=W/2,cy=H/2+6,L=Math.min(W*.42,H*.44),t1=v.th*Math.PI/180;
  ctx.fillStyle=`rgba(169,212,255,${.05+(v.n2-1)*.12})`;ctx.fillRect(0,cy,W,H-cy);ctx.fillStyle=`rgba(169,212,255,${.02+(v.n1-1)*.12})`;ctx.fillRect(0,0,W,cy);
  ln(0,cy,W,cy,C.wire,2);ln(cx,cy-L,cx,cy+L,'#4a4a53',1.5,[5,6]);
  const s0=[cx-L*Math.sin(t1),cy-L*Math.cos(t1)],ok=isFinite(res),t2=ok?res*Math.PI/180:0,e=ok?[cx+L*Math.sin(t2),cy+L*Math.cos(t2)]:[cx+L*Math.sin(t1),cy-L*Math.cos(t1)];
  ln(...s0,cx,cy,C.ink,3);ln(cx,cy,...e,ok?C.sky:C.acc,3);
  const p=(t*.5)%2,ph=p<1?[s0[0]+(cx-s0[0])*p,s0[1]+(cy-s0[1])*p]:[cx+(e[0]-cx)*(p-1),cy+(e[1]-cy)*(p-1)];dot(...ph,6,C.yel);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,40,-Math.PI/2-t1,-Math.PI/2);ctx.stroke();
  if(ok){ctx.beginPath();ctx.arc(cx,cy,40,Math.PI/2-t2,Math.PI/2);ctx.stroke()}
  say('θ₁ '+v.th+'°',cx-48,cy-46,{a:'right',c:C.yel,z:13});
  say(ok?'θ₂ '+nf(res,1)+'°':'Total internal reflection',ok?cx+48:cx+48,ok?cy+56:cy-46,{a:'left',c:ok?C.sky:C.acc,z:13});
  say('n₁ = '+nf(v.n1,2),20,cy-14,{a:'left',c:C.mute,m:1,z:13});say('n₂ = '+nf(v.n2,2),20,cy+24,{a:'left',c:C.mute,m:1,z:13});
}
/* ---------- Class 10 and 12 simulations ---------- */
const zzh=(cx,cy,len,c)=>{ctx.fillStyle=C.bg;ctx.fillRect(cx-len/2,cy-12,len,24);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx-len/2,cy);for(let k=0;k<7;k++)ctx.lineTo(cx-len/2+len*(k+.5)/7,cy+(k%2?-9:9));ctx.lineTo(cx+len/2,cy);ctx.stroke()};
const zzv=(cx,cy,len,c)=>{ctx.fillStyle=C.bg;ctx.fillRect(cx-12,cy-len/2,24,len);ctx.strokeStyle=c;ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(cx,cy-len/2);for(let k=0;k<7;k++)ctx.lineTo(cx+(k%2?-9:9),cy-len/2+len*(k+.5)/7);ctx.lineTo(cx,cy+len/2);ctx.stroke()};
const battery=(x,y)=>{ctx.fillStyle=C.bg;ctx.fillRect(x-16,y-14,32,28);ln(x-18,y-7,x+18,y-7,C.ink,3);ln(x-10,y+7,x+10,y+7,C.ink,6);say('12 V',x-26,y+5,{a:'right',c:C.yel,m:1,z:13})};
const crosses=(x0,y0,x1,y1,gap)=>{for(let x=x0;x<=x1;x+=gap)for(let y=y0;y<=y1;y+=gap){ln(x-4,y-4,x+4,y+4,'#3a3a42',1.5);ln(x-4,y+4,x+4,y-4,'#3a3a42',1.5)}};
function drawOptics(kind,u,f,t){
  if(!f){say('Focal length cannot be 0',W/2,H/2,{c:C.mute});return}
  const v=kind==='mirror'?1/(1/f-1/u):1/(1/f+1/u),m=kind==='mirror'?-v/u:v/u,far=!isFinite(v)||Math.abs(v)>6*Math.abs(u)+200;
  const ex=W/2,cy=H/2+18,span=Math.max(Math.abs(u),2*Math.abs(f),far?0:Math.abs(v))*1.12,s=(W/2-36)/span,ho=Math.min(46,H*.15),eh=Math.min(H*.4,130),lim=H/2-24;
  ln(16,cy,W-16,cy,'#3a3a42',1.5);
  if(kind==='lens'){ctx.beginPath();if(f>0)ctx.ellipse(ex,cy,9,eh,0,0,7);else{ctx.moveTo(ex-11,cy-eh);ctx.quadraticCurveTo(ex-2,cy,ex-11,cy+eh);ctx.lineTo(ex+11,cy+eh);ctx.quadraticCurveTo(ex+2,cy,ex+11,cy-eh);ctx.closePath()}
    ctx.fillStyle='rgba(169,212,255,.16)';ctx.fill();ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.stroke()}
  else{const b=f<0?12:-12;for(let k=-eh+8;k<=eh;k+=12){const xs=ex-b*(k/eh)**2;ln(xs+3,cy+k,xs+13,cy+k-8,'#4a4a53',1.5)}
    ctx.strokeStyle=C.sky;ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(ex-b,cy-eh);ctx.quadraticCurveTo(ex+b,cy,ex-b,cy+eh);ctx.stroke()}
  const pts=kind==='lens'?[['F',f],['F',-f],['2F',2*f],['2F',-2*f]]:[['F',f],['C',2*f]];
  for(const[lb,d]of pts){const x=ex+d*s;if(x>16&&x<W-16){dot(x,cy,3.5,C.mute);say(lb,x,cy+20,{c:C.mute,z:13})}}
  const O=[ex+u*s,cy-ho],P1=[ex,cy-ho],P2=[ex,cy];
  arrow(O[0],cy,O[0],cy-ho,C.ink,3);say('Object',O[0],cy+38,{c:C.ink,z:13});
  ln(...O,...P1,C.yel,2);ln(...O,...P2,C.yel,2);
  const p=(t*.5)%1;dot(O[0]+(P1[0]-O[0])*p,O[1],4,C.yel);dot(O[0]+(P2[0]-O[0])*p,O[1]+(P2[1]-O[1])*p,4,C.yel);
  if(far){say('The image forms very far away (object near the focus)',W/2,28,{c:C.mute,z:13});return}
  const real=kind==='mirror'?v<0:v>0,I=[ex+v*s,Math.max(cy-lim,Math.min(cy+lim,cy-m*ho))];
  for(const P of[P1,P2]){
    if(real)ln(...P,P[0]+(I[0]-P[0])*1.3,P[1]+(I[1]-P[1])*1.3,C.yel,2);
    else{const dx=P[0]-I[0],dy=P[1]-I[1],L=Math.hypot(dx,dy)||1,k=W*.3/L;ln(...P,P[0]+dx*k,P[1]+dy*k,C.yel,2);ln(...P,...I,C.yel,1.2,[4,5])}
  }
  if(real)arrow(I[0],cy,I[0],I[1],C.sky,3);else{ln(I[0],cy,I[0],I[1],C.sky,2.5,[5,4]);dot(I[0],I[1],4,C.sky)}
  say('Image',I[0],I[1]<cy?cy+38:cy-12-(cy-I[1]<0?0:0),{c:C.sky,z:13});
  const size=Math.abs(m)>1.02?'magnified':Math.abs(m)<.98?'smaller':'same size';
  say((real?'Real':'Virtual')+', '+(m<0?'inverted':'upright')+', '+size+'    v = '+nf(v,1)+' cm    m = '+nf(m,2),W/2,26,{c:C.ink,m:1,z:13});
}
function drawResistors(kind,v,res,t){
  const w=Math.min(W*.66,520),h=Math.min(H*.52,230),x=(W-w)/2+20,y=(H-h)/2+6,Rs=[v.R1,v.R2,v.R3],I=12/res,nm=['R₁','R₂','R₃'];
  if(kind==='series'){
    ctx.strokeStyle=C.wire;ctx.lineWidth=3;ctx.strokeRect(x,y,w,h);
    for(let i=0;i<20;i++){const[px,py]=perim(((i/20)+t*I*.03)%1,x,y,w,h);dot(px,py,4,C.sky)}
    Rs.forEach((R,i)=>{const cx=x+w*(.25+.25*i);zzh(cx,y,56,C.acc);say(nm[i]+' '+nf(R,0)+' Ω',cx,y-20,{c:C.ink,m:1,z:13})});
    battery(x,y+h/2);say('Same current flows through every resistor',W/2,y+h+30,{c:C.mute,z:13});
  }else{
    const bxs=[.42,.66,.9].map(k=>x+w*k);
    ln(x,y,bxs[2],y,C.wire,3);ln(x,y+h,bxs[2],y+h,C.wire,3);ln(x,y,x,y+h,C.wire,3);
    bxs.forEach((bx,i)=>{ln(bx,y,bx,y+h,C.wire,3);const Ii=12/Rs[i];for(let k=0;k<6;k++)dot(bx,y+((k/6+t*Ii*.04)%1)*h,4,C.sky);zzv(bx,y+h/2,60,C.acc);say(nm[i]+' '+nf(Rs[i],0)+' Ω',bx+16,y+h/2+5,{a:'left',c:C.ink,m:1,z:13})});
    battery(x,y+h/2);say('Each branch gets the full 12 V. Smaller resistor, more current.',W/2,y+h+30,{c:C.mute,z:13});
  }
  say('With a 12 V battery the total current is '+nf(I,2)+' A',W/2,26,{c:C.ink,z:13});
}
function drawWire(v,res,t){
  const Lp=Math.max(70,(v.L/100)*(W-150)),th=6+Math.sqrt(v.A/5)*40,x0=(W-Lp)/2,cy=H/2,g=ctx.createLinearGradient(0,cy-th/2,0,cy+th/2);
  g.addColorStop(0,'#f4f4f6');g.addColorStop(.45,'#9a9ba3');g.addColorStop(1,'#dcdde2');
  ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x0,cy-th/2,Lp,th,th/2);ctx.fill();
  const sp=60/(1+res);for(let i=0;i<28;i++){const x=x0+((i*53)%Lp+t*sp)%Lp,y=cy+(((i*17)%10)/10-.5)*th*.7;dot(x,y,2.4,'#1c1c21')}
  ln(x0,cy+th/2+20,x0+Lp,cy+th/2+20,C.sky,1.5);say('L = '+nf(v.L,0)+' m',W/2,cy+th/2+40,{c:C.sky,m:1,z:13});
  say('A = '+nf(v.A,1)+' mm²',x0-10,cy+5,{a:'right',c:C.lil,m:1,z:13});
  say('ρ = '+nf(v.rho,1)+' × 10⁻⁸ Ω·m',W/2,cy-th/2-20,{c:C.mute,z:13});
  say('Longer wire, more resistance. Thicker wire, less.',W/2,H-18,{c:C.mute,z:13});
}
function drawCharges(v,res,t){
  const cy=H/2+10,d=90+(v.r/2)*(W-320),ax=W/2-d/2,bx=W/2+d/2,R1=16+Math.abs(v.q1)*1.6,R2=16+Math.abs(v.q2)*1.6;
  const ch=(x,q,R)=>{dot(x,cy,R,q>=0?'#e8e8ec':C.sky);say(q>0?'+':q<0?'−':'0',x,cy+8,{c:'#0b0b0d',z:22,w:700})};
  ln(ax,cy+40+Math.max(R1,R2),bx,cy+40+Math.max(R1,R2),C.mute,1.5,[4,5]);say('r = '+nf(v.r,2)+' m',W/2,cy+60+Math.max(R1,R2),{c:C.mute,m:1,z:13});
  ch(ax,v.q1,R1);ch(bx,v.q2,R2);
  say('q₁ '+nf(v.q1,1)+' μC',ax,cy-R1-14,{c:C.ink,z:13});say('q₂ '+nf(v.q2,1)+' μC',bx,cy-R2-14,{c:C.ink,z:13});
  if(!res){say('No force when a charge is zero',W/2,28,{c:C.mute});return}
  const L=Math.max(12,Math.min(d/2-Math.max(R1,R2)-10,16+(Math.log10(Math.abs(res))+3)*12))*(1+.08*Math.sin(t*4));
  if(res<0){arrow(ax+R1+6,cy,ax+R1+6+L,cy,C.acc,4);arrow(bx-R2-6,cy,bx-R2-6-L,cy,C.acc,4)}
  else{arrow(ax-R1-6,cy,ax-R1-6-L,cy,C.acc,4);arrow(bx+R2+6,cy,bx+R2+6+L,cy,C.acc,4)}
  say((res<0?'Opposite charges attract':'Like charges repel')+' with '+nf(Math.abs(res),3)+' N',W/2,28,{c:C.ink,z:13});
}
function drawField(v,res,t){
  const cx=W*.34,cy=H/2+10,R=Math.min(W*.3,H*.42),q=v.q;
  if(q){ctx.setLineDash([7,9]);ctx.lineDashOffset=-t*24*Math.sign(q);ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=1.5;
    for(let k=0;k<16;k++){const a=k*Math.PI/8;ctx.beginPath();ctx.moveTo(cx+28*Math.cos(a),cy+28*Math.sin(a));ctx.lineTo(cx+R*Math.cos(a),cy+R*Math.sin(a));ctx.stroke()}
    ctx.setLineDash([]);ctx.lineDashOffset=0}
  dot(cx,cy,20,q>=0?'#e8e8ec':C.sky);say(q>0?'+':q<0?'−':'0',cx,cy+8,{c:'#0b0b0d',z:22,w:700});
  const rp=30+v.r/2*(R-30),px=cx+rp;dot(px,cy,5,C.yel);ln(cx+22,cy+26,px,cy+26,C.mute,1.5);say('r = '+nf(v.r,2)+' m',(cx+px)/2,cy+44,{c:C.mute,m:1,z:13});
  if(q){const L=Math.min(110,14+(Math.log10(Math.abs(res))-2)*16);q>0?arrow(px+8,cy,px+8+L,cy,C.acc,4):arrow(px+8+L,cy,px+8,cy,C.acc,4);
    say('E = '+nf(Math.abs(res),0)+' N/C',Math.min(W-10,px+L+20),cy-14,{a:px+L+120>W?'right':'left',c:C.acc,m:1,z:13})}
  say(q>0?'Field points away from a positive charge':q<0?'Field points toward a negative charge':'No charge, no field',W/2,28,{c:C.mute,z:13});
}
function drawCap(v,res,t){
  const ph=Math.min(H-120,50+Math.sqrt(v.A)*(H-150)),g=24+v.d/10*(W*.36),cx=W/2,cy=H/2,top=cy-ph/2,p=Math.min(1,(t%6)/3.5);
  ctx.fillStyle='#e8e8ec';ctx.fillRect(cx-g/2-10,top,10,ph);ctx.fillStyle=C.sky;ctx.fillRect(cx+g/2,top,10,ph);
  const n=Math.round(Math.min(14,4+Math.log10(Math.max(res,1))*3)*p);
  for(let i=0;i<n;i++){const y=top+ph*(i+.5)/14;say('+',cx-g/2-22,y+5,{c:C.ink,z:15,w:700});say('−',cx+g/2+22,y+5,{c:C.sky,z:15,w:700})}
  ctx.globalAlpha=p;for(let i=1;i<6;i++){const y=top+ph*i/6;arrow(cx-g/2+4,y,cx+g/2-6,y,'rgba(255,241,184,.6)',1.5)}ctx.globalAlpha=1;
  ln(cx-g/2-5,top+ph,cx-g/2-5,H-30,C.wire,2);ln(cx+g/2+5,top+ph,cx+g/2+5,H-30,C.wire,2);ln(cx-g/2-5,H-30,cx-20,H-30,C.wire,2);ln(cx+20,H-30,cx+g/2+5,H-30,C.wire,2);
  ln(cx-8,H-40,cx-8,H-20,C.ink,3);ln(cx+8,H-36,cx+8,H-24,C.ink,5);
  ln(cx-g/2,top-16,cx+g/2,top-16,C.mute,1.5);say('d = '+nf(v.d,1)+' mm',cx,top-24,{c:C.mute,m:1,z:13});
  say('Area '+nf(v.A,2)+' m²',cx-g/2-40,cy,{a:'right',c:C.lil,m:1,z:13});
  say(p<1?'Charging…':'Bigger plates or a smaller gap store more charge',W/2,24,{c:C.mute,z:13});
}
function drawWireB(v,res,t){
  const cx=W*.38,cy=H/2+8,Rm=Math.min(H*.44,W*.32),rr=22+v.r/.5*(Rm-22);
  ctx.setLineDash([10,10]);ctx.lineDashOffset=t*v.I*2;ctx.lineWidth=1.5;
  for(let k=1;k<=6;k++){ctx.strokeStyle=`rgba(255,255,255,${.32-k*.04})`;ctx.beginPath();ctx.arc(cx,cy,Rm*k/6,0,7);ctx.stroke()}
  ctx.setLineDash([]);ctx.lineDashOffset=0;
  ctx.strokeStyle=C.mint;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx,cy,rr,0,7);ctx.stroke();
  dot(cx,cy,12,'#e8e8ec');dot(cx,cy,4,'#0b0b0d');
  const nx=cx+rr;poly([[nx,cy-16],[nx-6,cy],[nx+6,cy]],C.acc);poly([[nx,cy+16],[nx-6,cy],[nx+6,cy]],'#cfd0d6');
  say('B = '+nf(res,2)+' μT',Math.min(W-10,nx+16),cy+5,{a:nx+130>W?'right':'left',c:C.mint,m:1,z:13});
  say('Current '+nf(v.I,0)+' A flows out of the screen. The compass follows the circles.',W/2,26,{c:C.mute,z:13});
}
function drawCyclo(v,res,t){
  crosses(30,40,W-30,H-30,40);
  const cx=W/2,cy=H/2+8,rr=14+Math.min(1,Math.log10(Math.max(res,.01)*10+1)/3)*(Math.min(W,H)*.4-14),a=-t*2;
  ctx.setLineDash([4,6]);ctx.strokeStyle='#4a4a53';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,rr,0,7);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle=C.sky;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,rr,a,a+1.2);ctx.stroke();
  const px=cx+rr*Math.cos(a),py=cy+rr*Math.sin(a);
  arrow(px,py,px+28*Math.sin(a),py-28*Math.cos(a),C.ink,2.5);arrow(px,py,px-26*Math.cos(a),py-26*Math.sin(a),C.acc,2.5);dot(px,py,7,'#e8e8ec');
  say('Field into the screen. Velocity (white) and force (bright) stay at right angles.',W/2,24,{c:C.mute,z:13});
  say('r = '+nf(res,2)+' cm',cx,cy+5,{c:C.sky,m:1,z:13});
}
function drawRails(v,res,t){
  const x0=70,x1=W-40,y1=H*.3,lp=40+v.l/2*(H*.42),y2=y1+lp,span=x1-x0-60,rx=x0+40+((t*v.v*14)%span);
  ctx.fillStyle='rgba(169,212,255,.08)';ctx.fillRect(x0,y1,rx-x0,lp);crosses(x0+20,y1+16,x1-10,y2-12,34);
  ln(x0,y1,x1,y1,C.wire,4);ln(x0,y2,x1,y2,C.wire,4);
  const b=Math.min(1,res/10),gr=ctx.createRadialGradient(x0,(y1+y2)/2,4,x0,(y1+y2)/2,20+60*b);gr.addColorStop(0,`rgba(255,241,184,${.2+.7*b})`);gr.addColorStop(1,'rgba(255,241,184,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(x0,(y1+y2)/2,20+60*b,0,7);ctx.fill();ln(x0,y1,x0,y2,C.wire,3);dot(x0,(y1+y2)/2,12,`rgba(255,241,184,${.3+.7*b})`);
  ln(rx,y1-8,rx,y2+8,'#e8e8ec',7);arrow(rx+12,(y1+y2)/2,rx+46,(y1+y2)/2,C.acc,3);say('v',rx+52,(y1+y2)/2+5,{a:'left',c:C.acc,z:13});
  say('l = '+nf(v.l,2)+' m',rx-12,(y1+y2)/2-14,{a:'right',c:C.ink,m:1,z:13});
  say('The moving rod cuts field lines and lights the bulb: ε = '+nf(res,2)+' V',W/2,26,{c:C.ink,z:13});
}
function drawAC(v,res,t){
  const x0=60,x1=W-30,cy=H/2+10,A=Math.min(H*.36,130)*(.35+.65*v.I0/20),ph=t*2*Math.PI*v.f;
  ln(x0,cy,x1,cy,'#3a3a42',1.5);ln(x0,cy-A,x1,cy-A,C.lil,1.5,[6,6]);ln(x0,cy+A,x1,cy+A,C.lil,1.5,[6,6]);ln(x0,cy-A/Math.SQRT2,x1,cy-A/Math.SQRT2,C.mint,2,[3,4]);ln(x0,cy+A/Math.SQRT2,x1,cy+A/Math.SQRT2,C.mint,2,[3,4]);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();for(let x=x0;x<=x1;x+=2){const y=cy-A*Math.sin(3*2*Math.PI*(x-x0)/(x1-x0)-ph);x>x0?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  dot(x0,cy-A*Math.sin(-ph),7,C.acc);
  say('I₀ = '+nf(v.I0,1)+' A',x1,cy-A-8,{a:'right',c:C.lil,m:1,z:13});say('I rms = '+nf(res,2)+' A',x1,cy-A/Math.SQRT2-8,{a:'right',c:C.mint,m:1,z:13});
  say('The RMS value gives the same heating as a steady current of that size',W/2,H-16,{c:C.mute,z:13});
}
function drawPhoto(v,res,t){
  const hf=.41357*v.f,hue=Math.max(0,Math.min(270,(v.f-4)/3.5*270)),col=`hsl(${hue},85%,78%)`,py=H-70,x0=60,x1=W*.56;
  const g=ctx.createLinearGradient(0,py,0,py+22);g.addColorStop(0,'#f4f4f6');g.addColorStop(1,'#8f9098');ctx.fillStyle=g;ctx.fillRect(x0,py,x1-x0,22);say('Metal plate',x0,py+42,{a:'left',c:C.mute,z:13});
  for(let i=0;i<5;i++){const tx=x0+(x1-x0)*(i+.5)/5,sx=tx+W*.4,sy=40,q=(t*.7+i/5)%1,px=sx+(tx-sx)*q,pyy=sy+(py-sy)*q;
    ln(sx,sy,tx,py,'rgba(255,255,255,.06)',1);const ang=Math.atan2(py-sy,tx-sx);ctx.strokeStyle=col;ctx.lineWidth=2.5;ctx.beginPath();
    for(let k=-14;k<=14;k++){const ox=px+Math.cos(ang)*k-Math.sin(ang)*5*Math.sin(k*.9),oy=pyy+Math.sin(ang)*k+Math.cos(ang)*5*Math.sin(k*.9);k>-14?ctx.lineTo(ox,oy):ctx.moveTo(ox,oy)}ctx.stroke();
    if(res>0){const e=(t*(.4+Math.sqrt(res)*.25)+i/5)%1;dot(tx-e*60,py-e*(H*.55),5,C.sky)}}
  say('Photon energy hν = '+nf(hf,2)+' eV',W-20,30,{a:'right',c:col,m:1,z:13});
  say('Work function φ = '+nf(v.W0,1)+' eV',W-20,50,{a:'right',c:C.mute,m:1,z:13});
  say(res>0?'Electrons fly out with up to '+nf(res,2)+' eV':'No electrons: each photon has less energy than φ',20,30,{a:'left',c:res>0?C.sky:C.acc,z:13});
}
function drawBohr(v,res,t){
  const n=Math.round(v.n),cx=W*.3,cy=H/2+10,st=Math.min(H*.42,W*.26)/6;
  for(let k=1;k<=6;k++){ctx.strokeStyle=k===n?C.ink:'#2c2c33';ctx.lineWidth=k===n?2:1.5;ctx.setLineDash(k===n?[]:[4,6]);ctx.beginPath();ctx.arc(cx,cy,k*st,0,7);ctx.stroke()}ctx.setLineDash([]);
  dot(cx,cy,9,C.acc);say('+',cx,cy+5,{c:'#0b0b0d',z:15,w:700});const a=t*3/n;dot(cx+n*st*Math.cos(a),cy+n*st*Math.sin(a),7,C.sky);
  const x0=W*.6,x1=W-30,Y=E=>46+(-E/13.6)*(H-96);
  for(let k=1;k<=6;k++){const E=-13.6/k/k,y=Y(E);ln(x0,y,x1,y,k===n?C.ink:'#3a3a42',k===n?3:1.5);if(k<=3||k===n)say('n = '+k+'   '+nf(E,2)+' eV',x1,y-6,{a:'right',c:k===n?C.ink:C.mute,m:1,z:13})}
  dot(x0+20,Y(res),6,C.sky);say('0 eV (free)',x1,40,{a:'right',c:C.mute,z:13});
  say('Orbits not to scale',cx,H-14,{c:C.mute,z:13});
}
function drawDecay(o){
  const cols=20,sz=Math.min((W*.5)/cols,(H-90)/cols),gx=36,gy=(H-cols*sz)/2+12,p=Math.min(1,(o.t%7)/4.5),tau=p*o.end,f=o.fr(tau);
  let sd=3;for(let i=0;i<400;i++){sd=sd*16807%2147483647;const u=sd/2147483647,x=gx+(i%cols+.5)*sz,y=gy+(Math.floor(i/cols)+.5)*sz;dot(x,y,sz*.32,u<f?'#e8e8ec':'#26262c')}
  const x0=W*.6,x1=W-30,y0=60,y1=H-50,te=Math.max(o.end,1)*1.2,X=x=>x0+x/te*(x1-x0),Y=q=>y1-q*(y1-y0);
  ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);
  ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.beginPath();for(let i=0;i<=80;i++){const x=te*i/80;i?ctx.lineTo(X(x),Y(o.fr(x))):ctx.moveTo(X(x),Y(o.fr(x)))}ctx.stroke();
  dot(X(tau),Y(f),6,C.acc);say('time →',x1,y1+20,{a:'right',c:C.mute,z:13});
  say('t = '+nf(tau,1)+' s: '+nf(o.n0*f,o.dec)+' '+o.unit+' left ('+Math.round(f*100)+'%)',W/2,30,{c:C.ink,m:1,z:13});
}
function wlColor(l){const s=[[400,[160,120,255]],[450,[90,140,255]],[490,[80,210,255]],[530,[110,255,140]],[580,[255,240,90]],[620,[255,160,70]],[700,[255,80,70]]];
  for(let i=1;i<s.length;i++)if(l<=s[i][0]){const[a,ca]=s[i-1],[b,cb]=s[i],k=(l-a)/(b-a);return ca.map((c,j)=>Math.round(c+(cb[j]-c)*k))}return s[6][1]}
function drawFringes(v,res,t){
  const[r,g,b]=wlColor(v.lam),cy=H/2+8,bx=W*.3,sx=W-96,dp=14+v.d/2*70,lp=10+(v.lam-400)/300*14,s1=cy-dp/2,s2=cy+dp/2;
  for(let x=40+((t*40)%lp);x<bx;x+=lp)ln(x,cy-50,x,cy+50,`rgba(${r},${g},${b},.35)`,1.5);dot(36,cy,6,`rgb(${r},${g},${b})`);
  ln(bx,30,bx,s1-5,C.ink,4);ln(bx,s1+5,bx,s2-5,C.ink,4);ln(bx,s2+5,bx,H-24,C.ink,4);
  for(const sy of[s1,s2])for(let k=0;k<30;k++){const rr=((t*40)%lp)+k*lp;if(rr>sx-bx)break;ctx.strokeStyle=`rgba(${r},${g},${b},${.32*(1-rr/(sx-bx))})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(bx,sy,rr,-Math.PI/2.4,Math.PI/2.4);ctx.stroke()}
  const bp=Math.max(6,Math.min(140,res*30));
  for(let y=24;y<H-20;y+=2){const I=Math.cos(Math.PI*(y-cy)/bp)**2;ctx.fillStyle=`rgba(${r},${g},${b},${I})`;ctx.fillRect(sx,y,28,2)}
  ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(sx,24,28,H-44);
  ln(sx+36,cy,sx+36,cy+bp,C.ink,2);ln(sx+32,cy,sx+40,cy,C.ink,2);ln(sx+32,cy+bp,sx+40,cy+bp,C.ink,2);say('β',sx+46,cy+bp/2+5,{a:'left',c:C.ink,z:13});
  say('d',bx-10,cy+5,{a:'right',c:C.mute,z:13});ln(bx,H-14,sx,H-14,C.mute,1.5);say('D = '+nf(v.D,1)+' m',(bx+sx)/2,H-20,{c:C.mute,m:1,z:13});
  say('Bright and dark bands: β = '+nf(res,3)+' mm',(bx+sx)/2,26,{c:`rgb(${r},${g},${b})`,m:1,z:13});
}
function car(cx,gy,roll){
  ctx.fillStyle=C.acc;ctx.beginPath();ctx.roundRect(cx-44,gy-30,78,22,6);ctx.fill();ctx.beginPath();ctx.roundRect(cx-30,gy-46,44,18,7);ctx.fill();
  ctx.fillStyle='#1a1a1f';ctx.fillRect(cx-24,gy-42,14,10);ctx.fillRect(cx-6,gy-42,14,10);
  for(const wx of[cx-26,cx+18]){ctx.fillStyle='#1a1a1f';ctx.beginPath();ctx.arc(wx,gy-6,9,0,7);ctx.fill();const a=roll/9;ln(wx,gy-6,wx+7*Math.cos(a),gy-6+7*Math.sin(a),C.mute,2)}
}
function drawKin(u,a,T,t){
  T=Math.max(.1,T);const S=Math.max(u*T+.5*a*T*T,1),x0=70,x1=W-70,gy=H*.62,sc=(x1-x0)/S,tt=Math.min(t%(T+1.2),T),pos=u*tt+.5*a*tt*tt,spd=u+a*tt,cx=x0+pos*sc,vmax=Math.max(u,u+a*T,.1);
  ctx.fillStyle='#141418';ctx.fillRect(0,gy,W,30);ln(0,gy+15,W,gy+15,'#3a3a42',2,[14,12]);
  const st=niceStep(S/(W<520?3:6));for(let m=0;m<=S+1e-9;m+=st){ln(x0+m*sc,gy+30,x0+m*sc,gy+38,C.mute,1.5);say(nf(m,1)+' m',x0+m*sc,gy+56,{c:C.mute,z:13,m:1})}
  car(cx,gy,pos*sc);
  const L=12+spd/vmax*100,ax=Math.min(cx-8,W-20-L);arrow(ax,gy-62,ax+L,gy-62,C.sky,4);say(nf(spd,1)+' m/s',ax+L/2,gy-74,{c:C.sky,m:1,z:13});
  const g=Math.min(150,W*.28);say('Time '+tt.toFixed(1)+' s',W/2-g,30,{c:C.mute,m:1,z:13});say('Speed '+nf(spd,1)+' m/s',W/2,30,{c:C.sky,m:1,z:13});say('Distance '+nf(pos,1)+' m',W/2+g,30,{c:C.mint,m:1,z:13});
  say((a<0?'Speed drops by ':'Speed grows by ')+nf(Math.abs(a),1)+' m/s every second',W/2,Math.min(H-12,gy+80),{c:C.mute,z:13});
}
function drawCircular(v,res,t){
  const cx=W*.6,cy=H/2+12,Rm=Math.min(W*.4,H*.4),R=30+(Rm-30)*v.r/50,w=Math.min(3,.3+v.v/v.r*1.5),a=t*w,bx=cx+R*Math.cos(a),by=cy+R*Math.sin(a);
  ctx.setLineDash([4,7]);ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();ctx.setLineDash([]);
  dot(cx,cy,4,C.mute);ln(cx,cy,bx,by,'#4a4a53',1.5);
  const Lv=20+Math.min(80,v.v*2.5),La=Math.max(12,Math.min(R-14,14+res*3));
  arrow(bx,by,bx-Lv*Math.sin(a),by+Lv*Math.cos(a),C.sky,4);arrow(bx,by,bx-La*Math.cos(a),by-La*Math.sin(a),C.acc,4);
  dot(bx,by,11,C.lil);
  say('r = '+nf(v.r,1)+' m',cx,Math.max(40,cy-R-12),{c:C.mute,m:1,z:13});
  say('Velocity '+nf(v.v,1)+' m/s',20,H-42,{a:'left',c:C.sky,m:1,z:13});say('a = '+nf(res,2)+' m/s² to centre',20,H-20,{a:'left',c:C.acc,m:1,z:13});
}
function planet(cx,cy,pr){const g=ctx.createRadialGradient(cx-pr*.3,cy-pr*.3,pr*.1,cx,cy,pr);g.addColorStop(0,'#cfd0d6');g.addColorStop(1,'#2c2c33');ctx.fillStyle=g;ctx.beginPath();ctx.arc(cx,cy,pr,0,7);ctx.fill()}
function drawOrbit(v,res,t,esc){
  if(!esc){
    const cx=W/2,cy=H/2+10,pr=Math.min(W,H)*.11,maxo=Math.min(W*.45,H*.42),orr=pr+14+(maxo-pr-14)*Math.min(1,v.r/100),a=-t*.7,sx=cx+orr*Math.cos(a),sy=cy+orr*Math.sin(a);
    planet(cx,cy,pr);ctx.setLineDash([4,7]);ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(cx,cy,orr,0,7);ctx.stroke();ctx.setLineDash([]);
    const L=20+Math.min(70,res*6);arrow(sx,sy,sx+L*Math.sin(a),sy-L*Math.cos(a),C.sky,3);dot(sx,sy,7,C.acc);
    say('Orbit speed '+nf(res,2)+' km/s',W/2,26,{c:C.ink,m:1,z:13});say('Farther orbit, slower speed',W/2,H-14,{c:C.mute,z:13});
  }else{
    const pr=Math.min(W,H)*.2,cx=24+pr*.6,cy=H/2+10,tau=t%5,a1=-.22,a2=.42,reach=W-cx-pr-40;
    planet(cx,cy,pr);
    const p=(an,d)=>[cx+(pr+d)*Math.cos(an),cy+(pr+d)*Math.sin(an)];
    const d1=reach*(1-Math.exp(-tau*.8)),[x1,y1]=p(a1,d1),[s1x,s1y]=p(a1,0);ln(s1x,s1y,x1,y1,C.acc,2,[5,6]);
    ctx.save();ctx.translate(x1,y1);ctx.rotate(a1);poly([[12,0],[-8,-7],[-8,7]],C.acc);ctx.restore();
    const pk=reach*.32,d2=tau<3.6?pk*Math.sin(Math.PI*tau/3.6):0,[x2,y2]=p(a2,d2),[s2x,s2y]=p(a2,0);ln(s2x,s2y,p(a2,pk)[0],p(a2,pk)[1],'#4a4a53',1.5,[3,6]);dot(x2,y2,6,C.lil);
    const[lx,ly]=p(a1,reach*.45);say('At '+nf(res,1)+' km/s it never comes back',lx,ly-18,{c:C.acc,z:13});
    const[mx,my]=p(a2,pk);say('Slower: falls back',mx+12,my+18,{a:'left',c:C.lil,z:13});
    say('Escape speed '+nf(res,2)+' km/s',W/2,26,{c:C.ink,m:1,z:13});say('Earth needs about 11.2 km/s',W-20,H-14,{a:'right',c:C.mute,z:13});
  }
}
function drawSHM(v,res,t){
  const gy=H*.6,wx=50,bw=56,rest=W*.45,A=Math.min(90,W*.15),x=rest+A*Math.cos(2*Math.PI*t/res);
  ln(wx,gy,W-30,gy,C.wire,3);ln(wx,gy-84,wx,gy,C.ink,5);for(let k=gy-80;k<gy;k+=14)ln(wx,k,wx-10,k+10,'#3a3a42',2);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(wx,gy-26);const n=14,sl=x-bw/2-wx-16;for(let i=1;i<n;i++)ctx.lineTo(wx+8+sl*i/n,gy-26+(i%2?-11:11));ctx.lineTo(x-bw/2,gy-26);ctx.stroke();
  ctx.fillStyle=C.lil;ctx.fillRect(x-bw/2,gy-50,bw,50);say(nf(v.m,1)+' kg',x,gy-20,{c:'#0b0b0d',z:13,w:600});
  ln(rest,gy-74,rest,gy+12,'#4a4a53',1.5,[4,5]);say('rest',rest,gy+28,{c:C.mute,z:13});
  say('Heavier mass swings slower. Stiffer spring swings faster.',W/2,30,{c:C.mute,z:13});
  say('Swings '+Math.floor(t/res),20,H-18,{a:'left',c:C.mute,m:1,z:13});say('One swing takes '+nf(res,2)+' s',W-20,H-18,{a:'right',c:C.acc,m:1,z:13});
}
function drawFriction(v,res,t){
  const gy=H*.64,s=34+Math.cbrt(v.m)*10,D=(W-240)*Math.min(1,.12/v.mu),Ts=2.4,tau=t%(Ts+1),p=Math.min(1,tau/Ts),bx=70+D*(1-(1-p)**2);
  ln(0,gy,W,gy,C.wire,3);for(let k=0;k<W;k+=10)ln(k,gy,k-5,gy+6+3*((k*7)%3),'#3a3a42',1.5);
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(bx,gy-s,s,s,5);ctx.fill();say(nf(v.m,0)+' kg',bx+s/2,gy-s/2+5,{c:'#0b0b0d',z:13,w:600});
  if(p<1){const Lm=10+(1-p)*60;arrow(bx+s+6,gy-s/2,bx+s+6+Lm,gy-s/2,C.sky,3);const Lf=20+Math.min(70,res/4);arrow(bx+s*.5,gy+14,bx+s*.5-Lf,gy+14,C.acc,4)}
  say('Friction '+nf(res,1)+' N pushes back',W/2,30,{c:C.ink,m:1,z:13});
  say(p<1?'Sliding…':'Stopped',bx+s/2,gy-s-12,{c:C.mute,z:13});
  say('Rougher floor (bigger μ) stops it sooner',W/2,Math.min(H-14,gy+48),{c:C.mute,z:13});
}
function drawDoppler(v,res,t){
  const cy=H/2+6,cv=50,ratio=Math.min(.95,v.vs/v.vw),sv=ratio*cv,tau=t%7,x0=W*.22,xs=te=>x0+sv*te,per=.45;
  for(let k=0;;k++){const te=Math.floor(tau/per)*per-k*per;if(te<0)break;const r=cv*(tau-te);ctx.strokeStyle=`rgba(169,212,255,${Math.max(.08,.7-r/420)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(xs(te),cy,r,0,7);ctx.stroke()}
  if(ratio>0)arrow(xs(tau)+14,cy,xs(tau)+24+ratio*50,cy,C.acc,3);dot(xs(tau),cy,9,C.acc);
  dot(W-36,cy,8,C.mint);say('Listener',W-36,cy+30,{c:C.mint,z:13});dot(30,cy,8,C.lil);
  say('Source '+nf(v.f,0)+' Hz moving right at '+nf(v.vs,0)+' m/s',W/2,26,{c:C.mute,z:13});
  say('Behind: '+nf(v.f*v.vw/(v.vw+v.vs),1)+' Hz',20,H-16,{a:'left',c:C.lil,m:1,z:13});say('In front: '+nf(res,1)+' Hz',W-20,H-16,{a:'right',c:C.mint,m:1,z:13});
}
function drawSpectrum(v,res,t){
  const n1=Math.round(v.n1),n2=Math.round(v.n2);
  if(n2<=n1){say('The upper level n₂ must be above n₁',W/2,H/2,{c:C.mute});return}
  const x0=40,x1=W*.4,Y=n=>H-34-(1-1/n/n)*(H-90);
  for(let k=1;k<=7;k++){const on=k===n1||k===n2;ln(x0,Y(k),x1,Y(k),on?C.ink:'#3a3a42',on?2.5:1.2);if(on||k<=2)say('n = '+k,x0-6,Y(k)+4,{a:'right',c:on?C.ink:C.mute,z:12,m:1})}
  const vis=res>=380&&res<=750,[r,g,b]=vis?wlColor(res):[245,245,247],col=`rgb(${r},${g},${b})`,ax=(x0+x1)/2;
  arrow(ax,Y(n2),ax,Y(n1),col,3);
  const sx0=W*.5,sx1=W-24,sy=H/2-14,sh=40,lo=Math.log(80),hi=Math.log(2000),X=l=>sx0+(Math.log(Math.max(80,Math.min(2000,l)))-lo)/(hi-lo)*(sx1-sx0);
  const my=(Y(n1)+Y(n2))/2,ph=t*6;ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();for(let x=ax+8;x<sx0-8;x+=2){const y=my+(sy+sh/2-my)*(x-ax)/(sx0-ax)+6*Math.sin(x*.18-ph);x>ax+8?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  ctx.fillStyle='#141418';ctx.fillRect(sx0,sy,sx1-sx0,sh);
  for(let l=380;l<750;l+=3){const[cr,cg,cb]=wlColor(l);ctx.fillStyle=`rgba(${cr},${cg},${cb},.3)`;ctx.fillRect(X(l),sy,X(l+3)-X(l)+1,sh)}
  ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(sx0,sy,sx1-sx0,sh);
  say('UV',X(170),sy+sh+20,{c:C.mute,z:13});say('Visible',X(530),sy+sh+20,{c:C.mute,z:13});say('IR',X(1300),sy+sh+20,{c:C.mute,z:13});
  const lx=X(res);ln(lx,sy-8,lx,sy+sh+8,col,3);say(nf(res,1)+' nm'+(res>2000?' →':''),Math.min(sx1-30,Math.max(sx0+30,lx)),sy-16,{c:col,m:1,z:13});
  const ser=['Lyman','Balmer','Paschen','Brackett','Pfund'][n1-1];say(ser+' series: electron falls from n = '+n2+' to n = '+n1,W/2,26,{c:C.ink,z:13});
}
function drawGay(v,res,t){const f=(1-Math.cos(2*Math.PI*t/6))/2,Tc=v.T1+(v.T2-v.T1)*f,P=v.P1*Tc/v.T1;gas({N:40,spd:Math.sqrt(Tc/300),wf:.55,P,heat:(Tc-150)/450,t,label:nf(Tc,0)+' K in a fixed box gives '+nf(P,1)+' kPa'})}
function drawCollide(v,res,t){
  const gy=H*.66,xc=W/2,tc=2,tau=t%5,mx=Math.max(1,Math.abs(v.u1),Math.abs(v.u2),Math.abs(res)),sc=Math.min(18,(W/2-90)/(3*mx)),s1=26+Math.cbrt(v.m1)*12,s2=26+Math.cbrt(v.m2)*12,hit=v.u1>v.u2,p=v.m1*v.u1+v.m2*v.u2;
  ln(0,gy,W,gy,C.wire,3);for(let k=0;k<W;k+=22)ln(k,gy,k-12,gy+12,'#26262c',2);
  let r1,l2,a1=v.u1,a2=v.u2;
  if(!hit||tau<tc){r1=xc+v.u1*(tau-tc)*sc;l2=xc+v.u2*(tau-tc)*sc+(hit?0:40)}else{r1=xc+res*(tau-tc)*sc;l2=r1;a1=a2=res}
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(r1-s1,gy-s1,s1,s1,5);ctx.fill();say(nf(v.m1,1)+' kg',r1-s1/2,gy-s1/2+5,{c:'#0b0b0d',z:13,w:600});
  ctx.fillStyle=C.sky;ctx.beginPath();ctx.roundRect(l2,gy-s2,s2,s2,5);ctx.fill();say(nf(v.m2,1)+' kg',l2+s2/2,gy-s2/2+5,{c:'#0b0b0d',z:13,w:600});
  const va=(x,u,y)=>{if(Math.abs(u)<.05)return;const L=12+Math.abs(u)*6;arrow(x-Math.sign(u)*L/2,y,x+Math.sign(u)*L/2,y,C.acc,3);say(nf(u,1)+' m/s',x,y-12,{c:C.acc,m:1,z:12})};
  if(!hit||tau<tc){va(r1-s1/2,a1,gy-s1-22);va(l2+s2/2,a2,gy-s2-22)}else va(r1,res,gy-Math.max(s1,s2)-22);
  say(!hit?'Block 2 is not slower than block 1, so they never meet':tau<tc?'Before: total momentum '+nf(p,1)+' kg·m/s':'After: they stick and move at '+nf(res,2)+' m/s',W/2,30,{c:C.ink,z:13});
  say('Total momentum stays '+nf(p,1)+' kg·m/s',W/2,Math.min(H-14,gy+44),{c:C.mute,z:13});
}
function drawFall(h,g,t){
  const T=Math.sqrt(2*h/g),gy=H-30,top=40,s=(gy-top-12)/h,bx=W*.38,tau=Math.min(t%(T+1.2),T),y=.5*g*tau*tau;
  ln(0,gy,W*.55,gy,C.wire,3);ln(bx-60,gy,bx-60,top,'#4a4a53',2);
  const st=niceStep(h/5);for(let m=0;m<=h+1e-9;m+=st){const yy=gy-12-(h-m)*s;ln(bx-66,yy,bx-54,yy,C.mute,1.5);say(nf(m,1)+' m',bx-72,yy+4,{a:'right',c:C.mute,z:12,m:1})}
  for(let k=0;k*.2<tau;k++){const yk=.5*g*(k*.2)**2;dot(bx,top+yk*s,10,'rgba(207,198,255,.28)')}
  dot(bx,top+y*s,12,C.acc);
  const tx=W*.6;say('Time '+tau.toFixed(2)+' s',tx,H*.3,{a:'left',c:C.mute,m:1,z:13});say('Fallen '+nf(y,1)+' m',tx,H*.3+24,{a:'left',c:C.mint,m:1,z:13});say('Speed '+nf(g*tau,1)+' m/s',tx,H*.3+48,{a:'left',c:C.sky,m:1,z:13});
  say('Ghost dots every 0.2 s.',tx,H*.3+86,{a:'left',c:C.mute,z:13});say('The gaps grow as it speeds up.',tx,H*.3+106,{a:'left',c:C.mute,z:13});
}
function drawPress(v,res,t){
  const gy=H*.6,fx0=W*.12,fx1=W*.88,bw=Math.min(fx1-fx0-20,40+Math.sqrt(v.A)*260),bh=56,bx=(W-bw)/2,d=Math.max(4,Math.min(36,Math.log10(Math.max(res,1))*7))*ease(Math.min(1,(t%4)/1.5));
  ctx.fillStyle='#26262c';ctx.fillRect(fx0,gy,fx1-fx0,H-gy-30);for(let x=fx0+8;x<fx1;x+=16)for(let y=gy+10;y<H-36;y+=16)dot(x+((y/16)%2)*8,y,1.5,'#3a3a42');
  ctx.fillStyle=C.bg;ctx.fillRect(bx,gy,bw,d);ln(fx0,gy,bx,gy,'#5c5c65',2);ln(bx+bw,gy,fx1,gy,'#5c5c65',2);ln(bx,gy,bx,gy+d,'#5c5c65',2);ln(bx+bw,gy,bx+bw,gy+d,'#5c5c65',2);
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(bx,gy+d-bh,bw,bh,5);ctx.fill();say('A = '+nf(v.A,2)+' m²',bx+bw/2,gy+d-bh/2+5,{c:'#0b0b0d',z:13,w:600});
  const L=20+v.F/1000*60;arrow(W/2,gy+d-bh-8-L,W/2,gy+d-bh-8,C.acc,5);say('F = '+nf(v.F,0)+' N',W/2+14,gy+d-bh-8-L/2,{a:'left',c:C.acc,m:1,z:13});
  say('Pressure '+nf(res,0)+' Pa',W/2,26,{c:C.ink,m:1,z:13});say('Same force on a smaller area presses deeper',W/2,H-12,{c:C.mute,z:13});
}
function drawEcho(v,res,t){
  const gy=H*.66,px=70,wx=W-80,dist=wx-px-20,tau=t%4,p=Math.min(1,tau/3),back=p>.5,x=back?wx-dist*((p-.5)*2):px+20+dist*(p*2);
  ln(0,gy,W,gy,C.wire,3);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.arc(px,gy-92,11,0,7);ctx.stroke();ln(px,gy-81,px,gy-40,C.ink,3);ln(px,gy-40,px-12,gy,C.ink,3);ln(px,gy-40,px+12,gy,C.ink,3);ln(px,gy-70,px+16,gy-56,C.ink,3);
  ctx.fillStyle='#3a3a42';ctx.fillRect(wx,gy-150,22,150);for(let y=gy-150;y<gy;y+=14){ln(wx,y,wx+22,y,'#26262c',1.5);ln(wx+((y/14)%2?6:16),y,wx+((y/14)%2?6:16),y+14,'#26262c',1.5)}
  if(p<1)for(let k=0;k<3;k++){const r=10+k*9;ctx.strokeStyle=`rgba(169,212,255,${.9-k*.25})`;ctx.lineWidth=2.5;ctx.beginPath();back?ctx.arc(x+r,gy-80,r,Math.PI*.75,Math.PI*1.25):ctx.arc(x-r,gy-80,r,-Math.PI*.25,Math.PI*.25);ctx.stroke()}
  ln(px,gy+22,wx,gy+22,C.mute,1.5);ln(px,gy+16,px,gy+28,C.mute,1.5);ln(wx,gy+16,wx,gy+28,C.mute,1.5);say('d = '+nf(res,1)+' m',(px+wx)/2,gy+44,{c:C.mint,m:1,z:13});
  say(p<1?(back?'Coming back… ':'Going out… ')+nf(p*v.t,2)+' s':'Echo heard after '+nf(v.t,2)+' s',W/2,30,{c:C.ink,m:1,z:13});
  say('Sound goes there and back, so d = v × t ÷ 2',W/2,Math.min(H-10,gy+68),{c:C.mute,z:13});
}
function drawThermo(v,res,t){
  const y0=46,y1=H-64,Y=c=>y1-(c+273)/773*(y1-y0),cx1=W*.36,cx2=W*.64,lv=Y(Math.max(-273,Math.min(500,v.C)))+Math.sin(t*2)*1.5;
  for(const cx of[cx1,cx2]){ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(cx-9,y0-10,18,y1-y0+16,9);ctx.stroke();ctx.beginPath();ctx.arc(cx,y1+20,16,0,7);ctx.stroke();
    dot(cx,y1+20,12,C.yel);ctx.fillStyle=C.yel;ctx.fillRect(cx-5,lv,10,y1+10-lv)}
  for(const c of[-273,-100,0,100,200,300,400,500]){const y=Y(c);ln(cx1-14,y,cx1-9,y,C.mute,1.5);ln(cx2+9,y,cx2+14,y,C.mute,1.5);say(c+'°C',cx1-18,y+4,{a:'right',c:C.mute,z:12,m:1});say((c+273)+' K',cx2+18,y+4,{a:'left',c:C.mute,z:12,m:1})}
  ln(cx1+12,lv,cx2-12,lv,C.yel,1.5,[4,5]);say(nf(v.C,0)+' °C = '+nf(res,0)+' K',W/2,lv-8,{c:C.ink,m:1,z:13});
  say('Celsius',cx1,y0-18,{c:C.mute,z:13});say('Kelvin',cx2,y0-18,{c:C.mute,z:13});
  say('Add 273 to go from °C to K. 0 K is absolute zero.',W/2,H-12,{c:C.mute,z:13});
}
function drawShells(v,res,t){
  const n=Math.round(v.n),cx=W*.38,cy=H/2+8,st=Math.min(H*.44,W*.3)/4.3,names=['K','L','M','N'];
  dot(cx,cy,10,C.acc);
  for(let k=1;k<=4;k++){const on=k<=n;ctx.strokeStyle=k===n?C.ink:on?'#5c5c65':'#2c2c33';ctx.lineWidth=k===n?2:1.5;ctx.setLineDash(on?[]:[4,6]);ctx.beginPath();ctx.arc(cx,cy,k*st,0,7);ctx.stroke();ctx.setLineDash([]);
    if(on){const cnt=2*k*k;for(let i=0;i<cnt;i++){const a=2*Math.PI*i/cnt+t*.6/k;dot(cx+k*st*Math.cos(a),cy+k*st*Math.sin(a),k===n?4.5:3.5,k===n?C.sky:'#8f9098')}}}
  const lx=W*.72;for(let k=1;k<=4;k++)say(names[k-1]+' shell (n = '+k+'): '+2*k*k,lx,cy-48+(k-1)*28,{a:'left',c:k===n?C.ink:C.mute,m:1,z:13});
  say('Shell n = '+n+' holds at most '+nf(res,0)+' electrons',W/2,26,{c:C.ink,z:13});
}
function drawNucleus(v,res,t){
  const A=Math.round(v.A),Z=Math.round(v.Z);
  if(Z>A){say('The mass number A must be at least the atomic number Z',W/2,H/2,{c:C.mute});return}
  const cx=W*.38,cy=H/2+8,rb=Math.min(13,Math.min(W,H)*.3/Math.sqrt(A)/1.1),types=Array.from({length:A},(_,i)=>i<Z);
  let sd=7;for(let i=A-1;i>0;i--){sd=sd*16807%2147483647;const j=sd%(i+1);[types[i],types[j]]=[types[j],types[i]]}
  for(let i=A-1;i>=0;i--){const r=rb*1.05*Math.sqrt(i),a=i*2.39996,x=cx+r*Math.cos(a)+1.2*Math.sin(t*3+i),y=cy+r*Math.sin(a)+1.2*Math.cos(t*2.6+i);dot(x,y,rb,types[i]?C.acc:'#6b6b75');ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,rb,0,7);ctx.stroke()}
  const lx=W*.66,ly=cy-40;dot(lx,ly,7,C.acc);say('Protons (Z): '+Z,lx+16,ly+5,{a:'left',c:C.ink,m:1,z:13});dot(lx,ly+30,7,'#6b6b75');say('Neutrons (N): '+nf(res,0),lx+16,ly+35,{a:'left',c:C.ink,m:1,z:13});say('Mass number (A): '+A,lx-7,ly+66,{a:'left',c:C.mute,m:1,z:13});
  say('N = A − Z = '+A+' − '+Z+' = '+nf(res,0),W/2,26,{c:C.ink,m:1,z:13});
}
function geoResp(r,z){return r*r/Math.sqrt((1-r*r)**2+(2*z*r)**2)}
function zigV(x,ya,yb,c){ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,ya);const n=8;for(let i=1;i<n;i++)ctx.lineTo(x+(i%2?-6:6),ya+(yb-ya)*i/n);ctx.lineTo(x,yb);ctx.stroke()}
function drawGeo(o){
  const pw=W*.42,cx=pw*.5,gy=H-46,r=o.f/o.f0,R=geoResp(r,o.z),ph=Math.atan2(2*o.z*r,1-r*r),fv=Math.max(.25,Math.min(3,1.2*r)),w=2*Math.PI*fv,A=6*(o.amp??1),sh=A*Math.sin(w*o.t),rel=Math.min(.22,.06*R*(o.amp??1))*Math.sin(w*o.t-ph);
  ctx.fillStyle='#141418';ctx.fillRect(0,gy+sh,pw,H-gy);ln(0,gy+sh,pw,gy+sh,C.wire,2);
  const ch=Math.min(H-110,210),cw=Math.min(pw*.62,140),cy0=gy+sh-ch;
  poly([[cx-10,gy+sh],[cx+10,gy+sh],[cx,gy+sh+22]],'#8f9098');
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(cx-cw/2,cy0,cw,ch,12);ctx.stroke();
  const mh=ch*.56,my=cy0+ch*.22;ctx.fillStyle='#5c5c65';ctx.fillRect(cx-11,my,22,mh);say('N',cx,my+16,{c:C.ink,z:11,w:700});say('S',cx,my+mh-6,{c:C.ink,z:11,w:700});
  const coh=mh*.5,coy=cy0+ch/2+rel*ch,cw2=cw*.3;
  for(const sx of[-1,1]){const x0=cx+sx*(15+cw2/2);ctx.fillStyle='rgba(255,241,184,.18)';ctx.fillRect(x0-cw2/2,coy-coh/2,cw2,coh);for(let y=coy-coh/2+3;y<coy+coh/2;y+=5)ln(x0-cw2/2,y,x0+cw2/2,y,C.yel,1.2);
    zigV(x0,cy0+4,coy-coh/2,'#a2a2ab');zigV(x0,coy+coh/2,cy0+ch-4,'#a2a2ab')}
  say('magnet',cx,cy0-8,{c:C.mute,z:12});say('coil on springs',cx,Math.min(H-6,gy+sh+38),{c:C.yel,z:12});
  const x0=pw+40,x1=W-24,y0=58,y1=H-52;
  if(o.curve){
    const X=q=>x0+(Math.log10(q)+1)/2*(x1-x0);let mx=0;for(let i=0;i<=120;i++)mx=Math.max(mx,geoResp(10**(-1+i/60),o.z));mx=Math.max(mx,1.05);const Y=q=>y1-q/mx*(y1-y0);
    ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);ln(x0,Y(1),x1,Y(1),'#2c2c33',1.5,[3,6]);
    ctx.strokeStyle=C.sky;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=120;i++){const q=10**(-1+i/60);i?ctx.lineTo(X(q),Y(geoResp(q,o.z))):ctx.moveTo(X(q),Y(geoResp(q,o.z)))}ctx.stroke();
    ln(X(1),y0,X(1),y1,C.yel,1.5,[4,5]);say('f₀ '+nf(o.f0,1)+' Hz',X(1),y1+18,{c:C.yel,z:12,m:1});
    for(const q of[.1,10])say(nf(o.f0*q,1)+' Hz',X(q),y1+18,{c:C.mute,z:12,m:1,a:q<1?'left':'right'});
    if(r>=.1&&r<=10){dot(X(r),Y(R),7,C.acc);say(nf(o.f,0)+' Hz',X(r),Y(R)-14,{c:C.acc,m:1,z:12})}
    say('output',x0-8,y0+4,{a:'right',c:C.mute,z:12});say('flat above f₀ = true velocity',x1,Y(1)+20,{a:'right',c:C.mute,z:12});
  }else{
    const mid=(y0+y1)/2,amp=Math.min((y1-y0)/2-6,40*R*(o.amp??1));ln(x0,mid,x1,mid,'#2c2c33',1.5);
    ctx.strokeStyle=C.yel;ctx.lineWidth=2.5;ctx.beginPath();for(let px=x0;px<=x1;px+=2){const tt=o.t-(x1-px)/(x1-x0)*2.5,y=mid-amp*Math.sin(w*tt-ph);px>x0?ctx.lineTo(px,y):ctx.moveTo(px,y)}ctx.stroke();
    say('coil voltage over time',x0,y1+20,{a:'left',c:C.mute,z:12});
  }
  if(o.title)say(o.title,(pw+W)/2,28,{c:C.ink,z:13});
}
function drawQuake(v,res,t){
  const sx=50,gx=W-60,cy=H*.38,D=gx-sx,ppk=D/Math.max(res,1e-6),Ts=res/v.Vs,Tp=res/v.Vp,tau=t%7,rt=Math.min(tau/4.5,1.25)*Ts;
  ctx.fillStyle='#0e0e11';ctx.fillRect(0,cy-70,W,140);
  const rp=v.Vp*rt*ppk,rs=v.Vs*rt*ppk;
  ctx.save();ctx.beginPath();ctx.rect(0,cy-70,W,140);ctx.clip();
  ctx.strokeStyle='rgba(169,212,255,.85)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,cy,rp,0,7);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(sx,cy,rs,0,7);ctx.stroke();ctx.restore();
  dot(sx,cy,7,C.acc);say('Source',sx,cy+86,{c:C.mute,z:12});
  poly([[gx-10,cy-12],[gx+10,cy-12],[gx,cy+6]],C.yel);say('Geophone',gx,cy+86,{c:C.yel,z:12});
  if(rp<D+30)say('P',sx+rp+8,cy-50,{a:'left',c:C.sky,m:1,z:13});if(rs<D+30)say('S',sx+rs+8,cy-30,{a:'left',c:C.ink,m:1,z:13});
  const x0=50,x1=W-24,y0=H-46,Tax=Ts*1.25,X=s=>x0+s/Tax*(x1-x0);
  ln(x0,y0,x1,y0,'#2c2c33',1.5);ctx.strokeStyle=C.yel;ctx.lineWidth=1.8;ctx.beginPath();
  for(let s=0;s<=rt;s+=Tax/400){const a=s<Tp?0:s<Ts?9*Math.exp(-(s-Tp)/Ts*3):22*Math.exp(-(s-Ts)/Ts*4),y=y0-a*Math.sin(s/Tax*260);s?ctx.lineTo(X(s),y):ctx.moveTo(X(s),y)}ctx.stroke();
  if(rt>=Tp){ln(X(Tp),y0+6,X(Tp),y0+14,C.sky,2);say('P',X(Tp),y0+28,{c:C.sky,m:1,z:12})}
  if(rt>=Ts){ln(X(Ts),y0+6,X(Ts),y0+14,C.ink,2);say('S',X(Ts),y0+28,{c:C.ink,m:1,z:12});ln(X(Tp),y0-34,X(Ts),y0-34,C.mute,1.5);say('Δt '+nf(v.dt,1)+' s',(X(Tp)+X(Ts))/2,y0-40,{c:C.mute,m:1,z:12})}
  say('The fast P wave arrives first. The S-P gap gives '+nf(res,1)+' km',W/2,26,{c:C.ink,z:13});
}
function drawTilt(o){
  if(!isFinite(o.ang)){say('No real angle for these inputs (the reading must be between −1 g and 1 g)',W/2,H/2,{c:C.mute});return}
  const full=Math.max(-89,Math.min(89,o.ang)),th=full*Math.PI/180*ease(Math.min(1,(o.t%6)/2.5)),cx=W*.34,cy=H*.6,L=Math.min(W*.26,190),c=Math.cos(th),s=Math.sin(th);
  ln(cx-L-30,cy+26,cx+L+30,cy+26,C.wire,2);poly([[cx,cy],[cx-14,cy+26],[cx+14,cy+26]],'#5c5c65');
  ln(cx-L*c,cy+L*s,cx+L*c,cy-L*s,C.ink,4);ln(cx,cy,cx+L,cy,'#3a3a42',1.5,[4,5]);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,56,Math.min(-th,0),Math.max(-th,0));ctx.stroke();say('θ',cx+66,cy-(th>0?10:-18),{a:'left',c:C.yel,z:14});
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-th);ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(-34,-42,68,38,6);ctx.fill();say('MEMS',0,-17,{c:'#0b0b0d',z:12,w:700});arrow(40,-23,86,-23,C.sky,3);say('x',92,-19,{a:'left',c:C.sky,z:13});ctx.restore();
  const bx=cx-23*s,by=cy-23*c;arrow(bx,by,bx,by+84,C.acc,3);say('g',bx+8,by+92,{a:'left',c:C.acc,z:13});
  if(Math.abs(s)>.04)arrow(bx,by,bx-80*s*c,by+80*s*s,C.sky,2.5);
  const lx=W*.66,ly=H*.32,deg=th*180/Math.PI;
  say('Angle now: '+nf(deg,1)+'°',lx,ly,{a:'left',c:C.ink,m:1,z:13});say('x-axis reads sin θ = '+nf(Math.sin(th),3)+' g',lx,ly+26,{a:'left',c:C.sky,m:1,z:13});say('z-axis reads cos θ = '+nf(Math.cos(th),3)+' g',lx,ly+52,{a:'left',c:C.mute,m:1,z:13});
  say('Gravity splits between the axes as the sensor tilts',lx,ly+86,{a:'left',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawBore(v,res,t){
  const n=Math.round(v.n),st=5,tot=n+st,y0=54,y1=H-22,sp=(y1-y0)/tot,thF=v.th*Math.PI/180,an=thF*ease(Math.min(1,(t%7)/3)),cx=W*.26,sw=W*.56;
  const ex=thF>0?Math.max(1,Math.min(60,(W*.22)/(n*sp*Math.sin(thF)))):1;
  ctx.fillStyle='#101013';ctx.fillRect(0,y0,sw,y1-y0);ln(0,y0,sw,y0,C.wire,2);say('ground surface',sw-6,y0-8,{a:'right',c:C.mute,z:12});
  const slip=y1-st*sp;ln(0,slip,sw,slip,C.acc,1.5,[6,6]);say('slip surface',sw-6,slip-8,{a:'right',c:C.acc,z:12});
  say('moving soil',sw-6,y0+20,{a:'right',c:C.mute,z:12});say('stable ground',sw-6,y1-8,{a:'right',c:C.mute,z:12});
  ln(cx,y0,cx,y1,'#3a3a42',1.5,[4,6]);
  const pts=[[cx,y1]];let x=cx,y=y1;for(let k=0;k<st;k++){y-=sp;pts.push([x,y])}for(let k=0;k<n;k++){x+=sp*Math.sin(an)*ex;y-=sp;pts.push([x,y])}
  ctx.strokeStyle=C.ink;ctx.lineWidth=7;ctx.lineJoin='round';ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));ctx.stroke();
  pts.forEach(([a,b])=>ln(a-6,b,a+6,b,'#0b0b0d',2));
  const pp=(t%3.5)/3.5*(pts.length-1),i=Math.min(pts.length-2,Math.floor(pp)),f=pp-i,px=pts[i][0]+(pts[i+1][0]-pts[i][0])*f,py=pts[i][1]+(pts[i+1][1]-pts[i][1])*f;
  ctx.fillStyle=C.yel;ctx.beginPath();ctx.roundRect(px-5,py-12,10,24,5);ctx.fill();
  const top=n*v.L*Math.sin(an)*1000;if(x-cx>8){arrow(cx,y0+14,x,y0+14,C.sky,2.5)}
  const lx=W*.6,ly=H*.24;
  say('Probe gauge L = '+nf(v.L,2)+' m',lx,ly,{a:'left',c:C.mute,m:1,z:13});
  say('Each reading: L sin θ = '+nf(v.L*Math.sin(an)*1000,2)+' mm',lx,ly+26,{a:'left',c:C.ink,m:1,z:13});
  say('Sum of '+n+' readings = '+nf(top,1)+' mm',lx,ly+52,{a:'left',c:C.sky,m:1,z:13});
  say('Sideways scale × '+nf(ex,0)+' so you can see it',lx,ly+86,{a:'left',c:C.mute,z:12});
  say('The probe (yellow) is pulled up the casing, reading tilt every L metres',W/2,26,{c:C.ink,z:13});
}
function sideLines(lines,lx,ly){(lines||[]).forEach(([s,c],i)=>say(s,lx,ly+i*24,{a:'left',c,z:13}))}
function drawAccel(o){
  const cx=W*.36,cy=H/2+10,hw=Math.min(W*.28,160),hh=Math.min(H*.3,92),sh=o.a==null?0:4*Math.sin(o.t*4),rel=-o.off*18*(.75+.25*Math.sin(o.t*4)),hx=cx+sh,mx=hx+rel;
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(hx-hw,cy-hh,2*hw,2*hh,10);ctx.stroke();
  ctx.fillStyle='#8f9098';ctx.fillRect(hx-70,cy-hh*.55,8,hh*1.1);ctx.fillRect(hx+62,cy-hh*.55,8,hh*1.1);
  zigV(mx,cy-hh+3,cy-hh*.5,'#a2a2ab');zigV(mx,cy+hh*.5,cy+hh-3,'#a2a2ab');
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(mx-42,cy-hh*.5,84,hh,6);ctx.fill();say('proof mass',mx,cy+5,{c:'#0b0b0d',z:12,w:600});
  const gL=(mx-42)-(hx-62),gR=(hx+62)-(mx+42);
  say('C₁',hx-66+gL/2+4,cy-hh*.55-8,{c:gL<gR?C.yel:C.mute,z:13});say('C₂',hx+66-gR/2-4,cy-hh*.55-8,{c:gR<gL?C.yel:C.mute,z:13});
  say('springs',hx+hw-8,cy-hh+18,{a:'right',c:C.mute,z:12});say('fixed plates',hx+hw-8,cy+hh-10,{a:'right',c:C.mute,z:12});
  if(o.a!=null){arrow(cx-50,cy+hh+26,cx+50,cy+hh+26,C.acc,4);say('chip accelerates '+nf(o.a,1)+' g →',cx,cy+hh+48,{c:C.acc,z:13})}
  say('The mass lags behind, so one gap closes',W*.68,H*.26,{a:'left',c:C.mute,z:12});sideLines(o.lines,W*.68,H*.26+30);
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawPiezo(o){
  const cx=W*.26,gy=H*.74,s=Math.sin(o.t*5),sh=5*s,sq=1-.05*s,lw=110,lh=14*sq,n=4,top=gy+sh-n*lh;
  ctx.fillStyle='#26262c';ctx.fillRect(cx-90,gy+sh,180,16);ln(cx-90,gy+sh,cx+90,gy+sh,C.wire,2);
  for(let i=0;i<n;i++){ctx.fillStyle=i%2?'#b9a37a':'#d8c38f';ctx.fillRect(cx-lw/2,gy+sh-(i+1)*lh,lw,lh)}
  ln(cx-lw/2,top,cx+lw/2,top,C.ink,2.5);ln(cx-lw/2,gy+sh,cx+lw/2,gy+sh,C.ink,2.5);
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(cx-48,top-50,96,50,6);ctx.fill();say('mass',cx,top-21,{c:'#0b0b0d',z:12,w:600});
  const k=Math.min(6,1+Math.round(Math.log10(1+o.q)*2)),al=Math.abs(s);ctx.globalAlpha=.25+.75*al;
  for(let i=0;i<k;i++){const x=cx-lw/2+(i+.5)*lw/k;say(s>0?'+':'−',x,top-4+(s>0?0:0),{c:C.yel,z:13,w:700});say(s>0?'−':'+',x,gy+sh+13,{c:C.sky,z:13,w:700})}ctx.globalAlpha=1;
  say('piezo crystal',cx+lw/2+10,gy+sh-n*lh/2+4,{a:'left',c:C.mute,z:12});say('base shakes',cx,Math.min(H-6,gy+sh+34),{c:C.mute,z:12});
  ln(cx+lw/2,top+2,W*.5,top+2,'#5c5c65',1.5);ln(cx+lw/2,gy+sh-2,W*.5,gy+sh-2,'#5c5c65',1.5);
  const x0=W*.52,x1=W-24,mid=H/2+10,amp=Math.min(H*.3,20+Math.log10(1+o.q)*28);ln(x0,mid,x1,mid,'#2c2c33',1.5);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2.5;ctx.beginPath();for(let px=x0;px<=x1;px+=2){const tt=o.t-(x1-px)/(x1-x0)*2.4,y=mid-amp*Math.sin(tt*5);px>x0?ctx.lineTo(px,y):ctx.moveTo(px,y)}ctx.stroke();
  say('peak '+nf(o.q,1)+' '+o.unit,x1,mid-amp-10,{a:'right',c:C.yel,m:1,z:12});say('output follows the shaking',x0,H-16,{a:'left',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawCurveLog(o){
  const x0=70,x1=W-30,y0=56,y1=H-52,X=q=>x0+(Math.log10(q)+2)/3*(x1-x0);let mx=1.1;for(let i=0;i<=150;i++)mx=Math.max(mx,Math.min(6,o.fn(10**(-2+i/50))));const Y=q=>y1-Math.min(q,mx)/mx*(y1-y0);
  ctx.fillStyle='rgba(185,242,220,.08)';ctx.fillRect(x0,Y(1.05),x1-x0,Y(.95)-Y(1.05));say('±5% band',x0+8,Y(1.05)-6,{a:'left',c:C.mint,z:12});
  ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);
  ctx.strokeStyle=C.sky;ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<=150;i++){const q=10**(-2+i/50);i?ctx.lineTo(X(q),Y(o.fn(q))):ctx.moveTo(X(q),Y(o.fn(q)))}ctx.stroke();
  ln(X(1),y0,X(1),y1,C.yel,1.5,[4,5]);say('f₀ '+nf(o.f0,0)+' Hz',X(1),y1+18,{c:C.yel,z:12,m:1});say(nf(o.f0/100,1)+' Hz',x0,y1+18,{a:'left',c:C.mute,z:12,m:1});say(nf(o.f0*10,0)+' Hz',x1,y1+18,{a:'right',c:C.mute,z:12,m:1});
  const r=o.f/o.f0;if(r>=.01&&r<=10){const val=o.fn(r);dot(X(r),Y(val),7,C.acc);say(nf(o.f,0)+' Hz',X(r),Y(val)-14,{c:C.acc,m:1,z:12})}
  say('reading',x0-8,y0+4,{a:'right',c:C.mute,z:12});if(o.note)say(o.note,x1,H-12,{a:'right',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawStrain(o){
  const cx=W*.36,cy=H/2+8,L0=Math.min(W*.5,330),h0=60,k=ease(Math.min(1,(o.t%5)/2)),s=Math.max(-1,Math.min(1,o.eps/3000))*.16*k,L=L0*(1+s),h=h0*(1-(o.nu??.3)*s*(o.poisson?1.8:1));
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.setLineDash([5,5]);ctx.strokeRect(cx-L0/2,cy-h0/2,L0,h0);ctx.setLineDash([]);
  ctx.fillStyle='#4a4a53';ctx.fillRect(cx-L/2,cy-h/2,L,h);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.strokeRect(cx-L/2,cy-h/2,L,h);
  if(Math.abs(o.eps)>1){const d=o.eps>0?1:-1;arrow(cx-L/2-(d>0?6:46),cy,cx-L/2-(d>0?46:6),cy,C.acc,4);arrow(cx+L/2+(d>0?6:46),cy,cx+L/2+(d>0?46:6),cy,C.acc,4)}
  const gw=110*(1+s),gh=Math.min(h-16,34),n=7,gx=cx-gw/2,gy=cy-gh/2;
  ctx.strokeStyle=C.yel;ctx.lineWidth=1.8;ctx.beginPath();for(let i=0;i<n;i++){const y=gy+gh*i/(n-1);if(i%2===0){ctx.moveTo(gx,y);ctx.lineTo(gx+gw,y);if(i<n-1)ctx.lineTo(gx+gw,y+gh/(n-1))}else{ctx.moveTo(gx+gw,y);ctx.lineTo(gx,y);if(i<n-1)ctx.lineTo(gx,y+gh/(n-1))}}ctx.stroke();
  ctx.fillStyle=C.yel;ctx.fillRect(gx-12,gy-2,8,8);ctx.fillRect(gx-12,gy+gh-6,8,8);ln(gx-8,gy+2,gx-8,cy+h/2+30,'#a2a2ab',1.5);ln(gx-8,gy+gh-2,gx-14,cy+h/2+30,'#a2a2ab',1.5);
  say('foil gauge',cx,cy-h/2-12,{c:C.yel,z:12});if(o.poisson)say('width shrinks',cx+L/2+8,cy-h/2-8,{a:'left',c:C.sky,z:12});
  say('(stretch drawn larger than real)',cx,Math.min(H-8,cy+h0/2+52),{c:C.mute,z:12});
  sideLines(o.lines,W*.7,H*.3);if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function zzSeg(x1,y1,x2,y2,c,w){const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,nx=-uy,ny=ux,a=.3,b=.7;
  ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x1+dx*a,y1+dy*a);const m=8;for(let i=1;i<m;i++){const f=a+(b-a)*i/m,o=(i%2?1:-1)*8;ctx.lineTo(x1+dx*f+nx*o,y1+dy*f+ny*o)}ctx.lineTo(x1+dx*b,y1+dy*b);ctx.lineTo(x2,y2);ctx.stroke()}
function drawBridge(o){
  const cx=W*.4,cy=H/2+12,r=Math.min(H*.34,W*.19),T=[cx,cy-r],Bt=[cx,cy+r],A=[cx-r,cy],B=[cx+r,cy],pulse=.55+.45*Math.sin(o.t*3);
  const arms={1:[T,A],2:[A,Bt],4:[T,B],3:[B,Bt]};
  for(const k of[1,2,3,4]){const[p,q]=arms[k],ac=o.act[k];ctx.globalAlpha=ac?pulse:1;zzSeg(p[0],p[1],q[0],q[1],ac?C.yel:'#a2a2ab',ac?3:2);ctx.globalAlpha=1;
    const mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2,ox=mx<cx?-1:1,oy=my<cy?-1:1,lab=o.R?'R'+'₁₂₃₄'[k-1]+' '+nf(o.R[k-1],1)+' Ω':ac?(ac>0?'+ε gauge':'−ε gauge'):'R'+'₁₂₃₄'[k-1];
    say(lab,mx+ox*22,my+oy*22+4,{a:ox<0?'right':'left',c:ac?C.yel:C.mute,z:12,m:!!o.R})}
  const bx=cx-r-56;ln(T[0],T[1],bx,T[1],C.wire,2);ln(bx,T[1],bx,cy-10,C.wire,2);ln(bx,cy+10,bx,Bt[1],C.wire,2);ln(bx,Bt[1],Bt[0],Bt[1],C.wire,2);
  ln(bx-14,cy-8,bx+14,cy-8,C.ink,3);ln(bx-8,cy+6,bx+8,cy+6,C.ink,5);say('Vex '+nf(o.Vex,1)+' V',bx-20,cy+4,{a:'right',c:C.mute,z:12,m:1});
  ln(A[0],A[1],cx-24,cy,'#5c5c65',1.5);ln(cx+24,cy,B[0],B[1],'#5c5c65',1.5);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.arc(cx,cy,24,0,7);ctx.stroke();const fr=Math.max(-1,Math.min(1,o.Vo/10)),na=-Math.PI/2+fr*1.1;ln(cx,cy+8,cx+18*Math.cos(na),cy+8+18*Math.sin(na),C.acc,2.5);say('V',cx,cy+18,{c:C.mute,z:11});
  for(const p of[T,Bt,A,B])dot(p[0],p[1],4,C.ink);
  say('Vout = '+nf(o.Vo,3)+' mV',cx,cy+r+30,{c:C.acc,m:1,z:13});
  sideLines([['Gauges that stretch (+ε) and',C.mute],['squeeze (−ε) go in arms that',C.mute],['add up, so the output grows.',C.mute]],W*.7,H*.3);
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawCantilever(o){
  const wx=60,cy=H*.38,Lp=Math.min(W*.5,340),th=18,d=Math.min(60,8+Math.abs(o.eps)/40)*ease(Math.min(1,(o.t%5)/2)),Yc=x=>{const u=(x-wx)/Lp;return cy+d*u*u*(3-u)/2};
  ctx.fillStyle='#26262c';ctx.fillRect(wx-40,cy-80,40,160);for(let y=cy-80;y<cy+80;y+=14)ln(wx-40,y+14,wx,y,'#3a3a42',1.5);
  ctx.fillStyle='#8f9098';ctx.beginPath();for(let x=wx;x<=wx+Lp;x+=4)ctx.lineTo(x,Yc(x)-th/2);for(let x=wx+Lp;x>=wx;x-=4)ctx.lineTo(x,Yc(x)+th/2);ctx.closePath();ctx.fill();
  ctx.globalAlpha=.6+.4*Math.sin(o.t*3);ctx.fillStyle=C.yel;ctx.fillRect(wx+18,Yc(wx+18)-th/2-6,52,6);ctx.globalAlpha=1;ctx.fillStyle='#6b6b75';ctx.fillRect(wx+18,Yc(wx+18)+th/2,52,6);
  say('gauge in tension (+ε)',wx+18,cy-th/2-16,{a:'left',c:C.yel,z:12});say('compression (−ε)',wx+18,cy+th/2+24,{a:'left',c:C.mute,z:12});
  const tx=wx+Lp-10,ty=Yc(tx)+th/2;ln(tx,ty,tx,ty+26,C.ink,1.5);ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(tx-26,ty+26,52,34,5);ctx.fill();say(o.load,tx,ty+48,{c:'#0b0b0d',z:12,w:600});
  arrow(tx+40,ty+20,tx+40,ty+60,C.acc,3);
  if(o.cell)say('load cell beam',wx+Lp/2,cy-th/2-40,{c:C.mute,z:12});
  sideLines([['Strain is biggest at the root,',C.mute],['so the gauge goes there.',C.mute],o.cell?['Bridge output ∝ load',C.yel]:['ε at gauge: '+nf(o.eps,1)+' µε',C.yel]],W*.66,H*.62);
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawGyro(o){
  const cx=W*.34,cy=H/2+10,hs=Math.min(H*.34,W*.2),ang=Math.sign(o.Om)*Math.min(.6,Math.abs(o.Om)/300)*o.t,w=3,x=hs*.42*Math.sin(w*o.t),vx=Math.cos(w*o.t),y=-o.s*hs*.32*vx;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(-hs,-hs,2*hs,2*hs,12);ctx.stroke();
  zzSeg(-hs+4,y,x-30,y,'#a2a2ab',2);zzSeg(x+30,y,hs-4,y,'#a2a2ab',2);
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.setLineDash([4,5]);ctx.beginPath();ctx.ellipse(0,0,hs*.42,Math.max(.5,Math.abs(o.s)*hs*.32),0,0,7);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=C.lil;ctx.beginPath();ctx.roundRect(x-30,y-30,60,60,6);ctx.fill();
  if(Math.abs(vx)>.15)arrow(x,y,x+vx*44,y,C.sky,3);if(Math.abs(o.s*vx)>.1)arrow(x,y,x,y-Math.sign(o.s)*vx*44,C.acc,3);
  ctx.restore();
  if(o.Om){const d=Math.sign(o.Om),rr=hs*1.42+14,a0=-.9,a1=-.3;ctx.strokeStyle=C.yel;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(cx,cy,rr,a0,a1);ctx.stroke();const ea=d>0?a1:a0,ex=cx+rr*Math.cos(ea),ey=cy+rr*Math.sin(ea),ta=ea+d*Math.PI/2;poly([[ex+8*Math.cos(ta),ey+8*Math.sin(ta)],[ex-6*Math.cos(ta)+6*Math.cos(ea),ey-6*Math.sin(ta)+6*Math.sin(ea)],[ex-6*Math.cos(ta)-6*Math.cos(ea),ey-6*Math.sin(ta)-6*Math.sin(ea)]],C.yel);say('Ω',cx+rr*Math.cos(-.6)+10,cy+rr*Math.sin(-.6)-6,{a:'left',c:C.yel,z:15})}
  sideLines(o.lines,W*.66,H*.32);if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawDial(o){
  const cx=W*.36,cy=H/2+14,R=Math.min(H*.36,W*.22),k=ease(Math.min(1,(o.t%6)/3)),A=d=>(d-90)*Math.PI/180;
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,R,0,7);ctx.stroke();
  for(let d=0;d<360;d+=10){const a=A(d),l=d%90?6:14;ln(cx+(R-l)*Math.cos(a),cy+(R-l)*Math.sin(a),cx+R*Math.cos(a),cy+R*Math.sin(a),d%90?'#5c5c65':C.ink,d%90?1.5:2.5)}
  for(const[d,s]of[[0,'0°'],[90,'90°'],[180,'180°'],[270,'270°']]){const a=A(d);say(s,cx+(R+20)*Math.cos(a),cy+(R+20)*Math.sin(a)+5,{c:C.mute,z:12,m:1})}
  const tr=o.from+(o.to-o.from)*k;
  if(o.to!==o.from){ctx.fillStyle='rgba(169,212,255,.15)';ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,R*.8,A(Math.min(o.from,tr)),A(Math.max(o.from,tr)));ctx.closePath();ctx.fill()}
  const nd=(d,c,w,L)=>{const a=A(d);ln(cx,cy,cx+L*Math.cos(a),cy+L*Math.sin(a),c,w);dot(cx+L*Math.cos(a),cy+L*Math.sin(a),4,c)};
  nd(tr,C.ink,3,R*.78);if(o.est!=null)nd(o.from+o.est*k,C.yel,3,R*.66);dot(cx,cy,6,C.ink);
  const lx=W*.66,ly=H*.32;say('True heading: '+nf(tr,1)+'°',lx,ly,{a:'left',c:C.ink,m:1,z:13});
  if(o.est!=null){say('Gyro thinks: '+nf(o.from+o.est*k,2)+'°',lx,ly+26,{a:'left',c:C.yel,m:1,z:13});say('A small bias grows every second.',lx,ly+60,{a:'left',c:C.mute,z:12});say('That is why gyros need resetting.',lx,ly+80,{a:'left',c:C.mute,z:12})}
  else say('A gyro measures rate. Add it up over time to get the angle.',lx,ly+30,{a:'left',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawPrecess(v,res,t){
  const cx=W*.36,base=H-30,py=H*.36,Lp=Math.min(W*.22,150),ph=t*Math.min(2.4,Math.max(.15,res/40)),ex=cx+Lp*Math.cos(ph),ey=py+Lp*.32*Math.sin(ph),sp=t*14;
  ln(cx-50,base,cx+50,base,C.wire,4);ln(cx,base,cx,py,'#8f9098',5);dot(cx,py,6,C.ink);
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.setLineDash([4,6]);ctx.beginPath();ctx.ellipse(cx,py,Lp,Lp*.32,0,0,7);ctx.stroke();ctx.setLineDash([]);
  const front=Math.sin(ph)>0,drawDisc=()=>{const rx=6+Math.abs(Math.sin(ph))*30,ry=40;ctx.fillStyle='rgba(207,198,255,.35)';ctx.strokeStyle=C.lil;ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(ex,ey,rx,ry,0,0,7);ctx.fill();ctx.stroke();for(let k=0;k<3;k++){const a=sp+k*2.09;ln(ex,ey,ex+rx*Math.cos(a),ey+ry*Math.sin(a),C.ink,1.5)}};
  if(!front)drawDisc();ln(cx,py,ex,ey,C.ink,4);if(front)drawDisc();
  arrow(ex,ey+44,ex,ey+86,C.acc,3);say('mg',ex+8,ey+82,{a:'left',c:C.acc,z:13});
  const lx=W*.66,ly=H*.3;say('Gravity tries to tip the disc down,',lx,ly,{a:'left',c:C.mute,z:12});say('but the spin turns it sideways instead.',lx,ly+20,{a:'left',c:C.mute,z:12});
  say('Faster spin → slower precession',lx,ly+52,{a:'left',c:C.ink,z:13});say('The disc mass cancels out',lx,ly+78,{a:'left',c:C.mute,z:12});
  say('Precession '+nf(res,1)+' °/s ('+nf(res/6,2)+' rpm)',W/2,26,{c:C.ink,z:13});
}
function drawDiaphragm(o){
  const cx=W*.36,my=H*.42,a=Math.min(W*.24,170),d=48*o.w*ease(Math.min(1,(o.t%5)/2)),Y=x=>{const u=(x-cx)/a;return my+d*(1-u*u)**2};
  ctx.fillStyle='#5c5c65';poly([[cx-a-60,my],[cx-a,my],[cx-a+30,my+90],[cx-a-60,my+90]],'#5c5c65');poly([[cx+a,my],[cx+a+60,my],[cx+a+60,my+90],[cx+a-30,my+90]],'#5c5c65');
  ctx.fillStyle='#0e0e11';ctx.fillRect(cx-a-60,my+90,2*a+120,14);
  ctx.strokeStyle=C.ink;ctx.lineWidth=5;ctx.beginPath();for(let x=cx-a;x<=cx+a;x+=3)x>cx-a?ctx.lineTo(x,Y(x)):ctx.moveTo(x,Y(x));ctx.stroke();
  const n=7,L=16+28*o.w;for(let i=0;i<n;i++){const x=cx-a*.8+i*(a*1.6)/(n-1);arrow(x,Y(x)-L-18,x,Y(x)-10,C.sky,2.5)}say('pressure',cx,my-62-L/2,{c:C.sky,z:12});
  if(o.res){for(const sx of[-1,1]){const x=cx+sx*a*.86;ctx.fillStyle=C.yel;ctx.fillRect(x-9,Y(x)-7,18,4)}ctx.fillStyle=C.yel;ctx.fillRect(cx-9,Y(cx)-7,18,4);
    say('edge: stretched (R ↑)',cx-a-60,my+122,{a:'left',c:C.yel,z:12});say('centre: squeezed (R ↓)',cx,Y(cx)+24,{c:C.yel,z:12});say('reference cavity',cx,my+80,{c:C.mute,z:12})}
  if(o.cap){const by=my+60;ctx.fillStyle='#8f9098';ctx.fillRect(cx-a*.6,by,a*1.2,6);say('fixed electrode',cx,by+24,{c:C.mute,z:12});ln(cx+a*.5,Y(cx+a*.5)+3,cx+a*.5,by,C.yel,1.5,[3,4]);say('gap',cx+a*.5+8,(Y(cx+a*.5)+by)/2+4,{a:'left',c:C.yel,z:12})}
  say('(bend drawn larger than real)',W*.68,H*.32,{a:'left',c:C.mute,z:12});say('Silicon frame holds the edges;',W*.68,H*.32+22,{a:'left',c:C.mute,z:12});say('the thin middle bends.',W*.68,H*.32+42,{a:'left',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawPiezometer(o){
  const y0=56,y1=H-20,maxD=Math.max(o.z*1.15,o.d+1,4),s=(y1-y0)/maxD,Yd=d=>y0+Math.max(0,d)*s,px=W*.3,sw=W*.58,lev=o.z-o.u/9.81;
  ctx.fillStyle='#141418';ctx.fillRect(0,y0,sw,y1-y0);for(let x=8;x<sw;x+=18)for(let y=y0+10;y<y1;y+=18)dot(x+((y/18)%2)*9,y,1.4,'#3a3a42');
  if(o.d<maxD){ctx.fillStyle='rgba(169,212,255,.07)';ctx.fillRect(0,Yd(o.d),sw,y1-Yd(o.d));ln(0,Yd(o.d),sw,Yd(o.d),C.sky,1.5,[6,5]);say('water table',sw-6,Yd(o.d)-6,{a:'right',c:C.sky,z:12})}
  ln(0,y0,sw,y0,C.wire,2);say('ground',sw-6,y0-6,{a:'right',c:C.mute,z:12});
  const ty=Yd(o.z);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ln(px-7,y0-16,px-7,ty-14,C.ink,2);ln(px+7,y0-16,px+7,ty-14,C.ink,2);
  ctx.fillStyle='#8f9098';ctx.fillRect(px-10,ty-14,20,22);for(let k=0;k<4;k++)ln(px-10,ty-10+k*5,px+10,ty-10+k*5,'#5c5c65',1);
  const ly=Math.max(y0-14,Yd(lev));if(lev<o.z){ctx.fillStyle='rgba(169,212,255,.55)';ctx.fillRect(px-6,ly,12,ty-14-ly);ln(px-12,ly+Math.sin(o.t*3),px+12,ly+Math.sin(o.t*3),C.sky,2)}
  say('tip',px+16,ty+4,{a:'left',c:C.ink,z:12});
  const bx=px-30;if(lev<o.z){ln(bx,ly,bx,ty,C.yel,1.5);ln(bx-5,ly,bx+5,ly,C.yel,1.5);ln(bx-5,ty,bx+5,ty,C.yel,1.5);say('h = '+nf(o.z-lev,2)+' m',bx-6,(ly+ty)/2+4,{a:'right',c:C.yel,m:1,z:12})}
  const lx=W*.64,yy=H*.3;say('Tip depth: '+nf(o.z,1)+' m',lx,yy,{a:'left',c:C.ink,m:1,z:13});say('Pore pressure u: '+nf(o.u,1)+' kPa',lx,yy+24,{a:'left',c:C.sky,m:1,z:13});
  if(o.eff){say('Total stress σ: '+nf(o.eff.tot,1)+' kPa',lx,yy+48,{a:'left',c:C.mute,m:1,z:13});say("Effective σ′: "+nf(o.eff.eff,1)+' kPa',lx,yy+72,{a:'left',c:C.mint,m:1,z:13});say('More water → less grip between grains',lx,yy+102,{a:'left',c:C.mute,z:12})}
  else say('Water rises in the pipe to balance the pressure',lx,yy+56,{a:'left',c:C.mute,z:12});
  if(o.title)say(o.title,W/2,26,{c:C.ink,z:13});
}
function drawVW(v,res,t){
  const cx=W*.36,cy=H*.46,L=Math.min(W*.5,340),x0=cx-L/2,x1=cx+L/2,hh=44,bow=Math.max(-1,Math.min(1,res/400))*14;
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(x0,cy-hh,L,2*hh,hh);ctx.stroke();
  ctx.fillStyle='#8f9098';ctx.fillRect(x0+8,cy-hh+10,26,2*hh-20);for(let k=0;k<5;k++)ln(x0+8,cy-hh+16+k*12,x0+34,cy-hh+16+k*12,'#5c5c65',1);say('filter',x0+21,cy+hh+18,{c:C.mute,z:12});
  ctx.fillStyle='rgba(169,212,255,.35)';ctx.fillRect(x0+34,cy-hh+6,40,2*hh-12);say('water',x0+54,cy-hh-8,{c:C.sky,z:12});
  const dx=x0+80;ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(dx,cy-hh+6);ctx.quadraticCurveTo(dx+bow*2,cy,dx,cy+hh-6);ctx.stroke();say('diaphragm',dx,cy+hh+18,{c:C.mute,z:12});
  const ax=x1-30,wx0=dx+bow,fv=(v.f1/v.f0)*6,A=10*Math.exp(-(t%1.5)*2);
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.beginPath();for(let x=wx0;x<=ax;x+=3){const u=(x-wx0)/(ax-wx0),y=cy+A*Math.sin(Math.PI*u)*Math.sin(fv*t*6);x>wx0?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  ctx.fillStyle='#5c5c65';ctx.fillRect(ax,cy-14,10,28);ctx.fillStyle='#3a3a42';ctx.fillRect((wx0+ax)/2-16,cy-hh+8,32,16);say('coil plucks & listens',(wx0+ax)/2,cy-hh-8,{c:C.mute,z:12});say('tensioned wire',(wx0+ax)/2,cy+hh+18,{c:C.yel,z:12});
  const lx=W*.04,ly=H-58,R0=v.f0**2/1000,R1=v.f1**2/1000;
  say('Zero: '+nf(v.f0,0)+' Hz → '+nf(R0,1)+' digits',lx,ly,{a:'left',c:C.mute,m:1,z:12});say('Now: '+nf(v.f1,0)+' Hz → '+nf(R1,1)+' digits',lx,ly+22,{a:'left',c:C.ink,m:1,z:12});
  say('Water pushes the diaphragm,',W*.7,H*.28,{a:'left',c:C.mute,z:12});say('the wire slackens and hums lower.',W*.7,H*.28+20,{a:'left',c:C.mute,z:12});say('Pressure: '+nf(res,1)+' kPa',W*.7,H*.28+52,{a:'left',c:C.sky,m:1,z:13});say('Head: '+nf(res/9.81,2)+' m of water',W*.7,H*.28+76,{a:'left',c:C.ink,m:1,z:13});
  say('Vibrating-wire piezometer tip',W/2,26,{c:C.ink,z:13});
}
function drawSlopeFS(v,res,t){
  const b=v.b*Math.PI/180,ox=40,oy=H-30,Ls=Math.min((W*.6)/Math.cos(b),(H-90)/Math.sin(b)),ux=Math.cos(b),uy=-Math.sin(b),nx=Math.sin(b),ny=Math.cos(b),tx=ox+Ls*ux,ty=oy+Ls*uy;
  ctx.fillStyle='#141418';ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(tx,ty);ctx.lineTo(Math.max(tx,W*.62),ty);ctx.lineTo(Math.max(tx,W*.62),oy);ctx.closePath();ctx.fill();
  ln(ox,oy,tx,ty,C.wire,3);ln(tx,ty,Math.max(tx,W*.62),ty,C.wire,3);
  const zp=Math.min(70,14+v.z*7),hw=Math.max(0,Math.min(1,v.u/(9.81*v.z*Math.cos(b)**2||1)));
  ln(ox+nx*zp,oy+ny*zp,tx+nx*zp,ty+ny*zp,C.acc,1.5,[6,5]);
  if(hw>0){const wd=zp*(1-hw);ln(ox+nx*wd,oy+ny*wd,tx+nx*wd,ty+ny*wd,C.sky,1.5,[3,4])}
  const slide=res<1?Math.min(30,(t%4)*12):0,m=Ls*.45-slide,bw=Ls*.18,p=(s,d)=>[ox+ux*s+nx*d,oy+uy*s+ny*d];
  const blk=[p(m-bw/2,0),p(m+bw/2,0),p(m+bw/2,zp),p(m-bw/2,zp)];ctx.fillStyle=res<1?'rgba(217,83,79,.35)':'rgba(207,198,255,.3)';ctx.beginPath();blk.forEach(([a,c],i)=>i?ctx.lineTo(a,c):ctx.moveTo(a,c));ctx.closePath();ctx.fill();ctx.strokeStyle=res<1?'#d9534f':C.lil;ctx.lineWidth=2;ctx.stroke();
  const[cxm,cym]=p(m,zp*.5);arrow(cxm,cym,cxm,cym+50,C.ink,3);say('W',cxm+8,cym+46,{a:'left',c:C.ink,z:12});
  const[bx,by]=p(m,zp);arrow(bx,by,bx-ux*48,by-uy*48,'#d9534f',3);arrow(bx,by,bx+ux*48,by+uy*48,C.mint,3);
  say('slip surface',ox+nx*zp+ux*Ls*.72+8,oy+ny*zp+uy*Ls*.72+16,{a:'left',c:C.acc,z:12});if(hw>0)say('water level in soil',tx+nx*zp*(1-hw)-6,ty+ny*zp*(1-hw)-6,{a:'right',c:C.sky,z:12});
  const lx=W*.66,ly=H*.24,gx=lx,gy=ly+90,gw=Math.min(200,W*.3),fr=Math.min(1,res/2);
  say('FS = '+nf(res,3),lx,ly,{a:'left',c:res<1?'#ff8a80':res<1.3?C.yel:C.mint,m:1,z:16,w:700});
  say(res<1?'Unstable: the slope can slide':res<1.3?'Just stable: little margin':'Stable',lx,ly+26,{a:'left',c:C.ink,z:13});
  say('Green: grip holding (resisting)',lx,ly+50,{a:'left',c:C.mint,z:12});say('Red: pull down the slope (driving)',lx,ly+68,{a:'left',c:'#ff8a80',z:12});
  ctx.fillStyle='#26262c';ctx.fillRect(gx,gy,gw,10);ctx.fillStyle=res<1?'#d9534f':res<1.3?C.yel:C.mint;ctx.fillRect(gx,gy,gw*fr,10);ln(gx+gw*.5,gy-4,gx+gw*.5,gy+14,C.ink,2);say('1.0',gx+gw*.5,gy+28,{c:C.mute,z:11,m:1});
  say('More pore pressure → less friction on the slip surface',W/2,26,{c:C.ink,z:13});
}
function drawCustom(v,res,t){
  const keys=Object.keys(cur.in);if(!keys.length)return;
  const k=cur.sweep||keys[0],ip=cur.in[k],x0=70,x1=W-30,y0=50,y1=H-56,N=120,xs=[],ys=[],sv={...vals};
  for(let i=0;i<=N;i++){sv[k]=ip.min+(ip.max-ip.min)*i/N;xs.push(sv[k]);let y;try{y=cur.fn(sv)}catch(e){y=NaN}ys.push(y)}
  const fin=ys.filter(isFinite);if(!fin.length){say('The formula gives no number here',W/2,H/2,{c:C.mute});return}
  let lo=Math.min(0,...fin),hi=Math.max(...fin);if(hi===lo)hi=lo+1;
  const X=x=>x0+(x-ip.min)/(ip.max-ip.min)*(x1-x0),Y=y=>y1-(y-lo)/(hi-lo)*(y1-y0);
  ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);
  say(cur.out[0]+' changes as '+(ip.s||k)+' changes',W/2,26,{c:C.mute,z:13});say((ip.s||k)+' →',x1,y1+24,{a:'right',c:C.mute,z:13,m:1});
  say(nf(hi),x0-8,y0+4,{a:'right',c:C.mute,z:13,m:1});say(nf(lo),x0-8,y1+4,{a:'right',c:C.mute,z:13,m:1});
  ctx.strokeStyle=C.sky;ctx.lineWidth=3;ctx.beginPath();let pen=false;xs.forEach((x,i)=>{if(!isFinite(ys[i])){pen=false;return}pen?ctx.lineTo(X(x),Y(ys[i])):ctx.moveTo(X(x),Y(ys[i]));pen=true});ctx.stroke();
  const sx=ip.min+(ip.max-ip.min)*(.5+.5*Math.sin(t*.9)),sv2={...vals,[k]:sx};let sy;try{sy=cur.fn(sv2)}catch(e){sy=NaN}
  if(isFinite(sy)){ctx.fillStyle=C.acc;ctx.beginPath();ctx.arc(X(sx),Y(sy),8,0,7);ctx.fill();say(cur.out[0]+' = '+nf(sy),X(sx),Y(sy)-16,{c:C.acc,m:1,z:13})}
  ln(X(vals[k]),y0,X(vals[k]),y1,C.yel,1.5,[4,5]);say('your '+(ip.s||k),X(vals[k]),y1+24,{c:C.yel,z:13});
}

/* ---------- 3D (three.js) ---------- */
let R3=null,rotY=.6,info='';
function init3(){
  if(R3||!window.THREE)return R3;
  try{
    const r=new THREE.WebGLRenderer({antialias:true});r.localClippingEnabled=true;r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.domElement.className='c3';r.domElement.setAttribute('aria-label','3D simulation');$('#mon').insertBefore(r.domElement,$('#status'));
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x000000);
    const cam=new THREE.PerspectiveCamera(38,1,.1,500);
    scene.add(new THREE.HemisphereLight(0xffffff,0x1a1a20,.85));const dl=new THREE.DirectionalLight(0xffffff,.75);dl.position.set(6,12,8);scene.add(dl);
    scene.add(new THREE.GridHelper(24,24,0x3a3a42,0x18181c));
    const group=new THREE.Group();scene.add(group);
    R3={r,scene,cam,group,plane:new THREE.Plane(new THREE.Vector3(0,-1,0),0),hgt:1};
    let dx=null;r.domElement.addEventListener('pointerdown',e=>{dx=e.clientX;r.domElement.setPointerCapture(e.pointerId)});
    r.domElement.addEventListener('pointermove',e=>{if(dx!==null){rotY+=(e.clientX-dx)*.01;dx=e.clientX}});
    r.domElement.addEventListener('pointerup',()=>dx=null);r.domElement.addEventListener('pointercancel',()=>dx=null);
  }catch(e){R3=null}
  return R3;
}
function build3(){
  if(!init3())return;const g=R3.group;
  while(g.children.length){const o=g.children.pop();o.geometry&&o.geometry.dispose();o.material&&o.material.dispose()}
  const[s,a,b,c]=cur.shape(vals);let geo,h,m;
  if(s==='box'){geo=new THREE.BoxGeometry(a,b,c);h=b;m=Math.max(a,b,c)}
  else if(s==='cyl'){geo=new THREE.CylinderGeometry(a,a,b,72);h=b;m=Math.max(2*a,b)}
  else if(s==='sph'){geo=new THREE.SphereGeometry(a,64,40);h=2*a;m=2*a}
  else{geo=new THREE.ConeGeometry(a,b,72);h=b;m=Math.max(2*a,b)}
  const shell=new THREE.Mesh(geo,new THREE.MeshPhongMaterial({color:0xdedee6,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),new THREE.LineBasicMaterial({color:0xdedee6}));
  const fill=new THREE.Mesh(geo.clone(),new THREE.MeshPhongMaterial({color:0xbfc9da,clippingPlanes:[R3.plane],side:THREE.DoubleSide,shininess:70,emissive:0x0c0e12,specular:0xffffff}));
  [fill,shell,edges].forEach(o=>{o.position.y=h/2;g.add(o)});
  R3.hgt=h;const d=m*1.45+2.5;R3.cam.position.set(d*.8,h*.5+d*.55,d);R3.cam.lookAt(0,h*.4,0);
}
function draw3(res){
  if(!R3){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);say('3D needs WebGL, which this browser has turned off',W/2,H/2,{c:C.mute});return}
  const p=Math.min(1,(simT*.3)%1.35);R3.plane.constant=R3.hgt*p+.0001;R3.group.rotation.y=rotY;
  const cw=R3.r.domElement.clientWidth,ch=R3.r.domElement.clientHeight;
  if(R3.w!==cw||R3.h!==ch){R3.r.setSize(cw,ch,false);R3.cam.aspect=cw/Math.max(1,ch);R3.cam.updateProjectionMatrix();R3.w=cw;R3.h=ch}
  R3.r.render(R3.scene,R3.cam);
  const t=(cur.paint?'Painting ':'Filling ')+Math.round(p*100)+'%: '+nf(res*p,2)+' of '+nf(res,2)+' '+cur.out[2]+'. Drag to turn.';
  if(t!==info){info=t;$('#readout').textContent=t}
}

/* ---------- shelf, desk, builder ---------- */
const cards=$('#cards'),chans=$('#chans');
function renderChips(){
  $('#chips').innerHTML=CATS.map(c=>`<button class="chip" data-c="${esc(c)}" aria-pressed="${c===cat}">${esc(c)}</button>`).join('')+`<input class="search" id="search" type="search" placeholder="Search ${allSims().length} formulas" aria-label="Search formulas" value="${esc(query)}">`;
}
function renderShelf(){
  const q=query.toLowerCase(),clsOf=s=>[].concat(s.cls||[]),inCat=s=>{if(cat==='All')return true;const cm=/^Class (\d+)$/.exec(cat);return cm?clsOf(s).includes(+cm[1]):s.cat===cat},list=allSims().filter(s=>inCat(s)&&(!q||(s.name+' '+s.f+' '+s.cat+clsOf(s).map(c=>' class '+c).join('')).toLowerCase().includes(q)));
  cards.innerHTML=`<button class="scard mk" id="mk"><span>+</span>Make your own formula</button>`+(list.length?list.map(s=>`<button class="scard" data-sid="${esc(s.id)}" aria-pressed="${cur===s}">
    <span class="stop"><span class="dim ${s.dim===3?'d3':''}">${s.dim}D</span>${s.cls?`<span class="cls">Class ${[].concat(s.cls).join(' & ')}</span>`:''}<span class="cat">${esc(s.cat)}</span></span>
    <strong>${esc(s.name)}</strong><span class="ftex"></span></button>`).join(''):'<p class="hint" style="align-self:center;padding:0 12px">No formula matches that search.</p>');
  list.forEach(s=>{const el=cards.querySelector(`[data-sid="${CSS.escape(s.id)}"] .ftex`);el&&tex(el,s.tex,s.f)});
}
function selectSim(s){
  try{prep(s)}catch(e){toast('That formula has a problem: '+e.message);return}
  cur=s;vals={};for(const k in s.in)vals[k]=s.in[k].v;simT=0;simPlay=true;info='';
  cards.querySelectorAll('.scard[data-sid]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.sid===s.id));
  $('#simName').textContent=s.name;
  if(s.dim===3)build3();
  showLayers();renderDesk(true);updateResult();setSimBtn();
}
function updateResult(){
  if(!cur)return;const r=simRes();
  $('#rname').textContent=cur.out[1];
  $('#rval').innerHTML=`${esc(cur.out[0])} = ${esc(nf(r,3))}${cur.out[2]?`<small>${esc(cur.out[2])}</small>`:''}`;
}
function showLayers(){
  const c3=R3&&R3.r.domElement,is3=mode==='sim'&&cur&&cur.dim===3;
  if(c3)c3.style.display=is3?'block':'none';cv.style.display=is3?'none':'block';
  $('#readout').textContent='';info='';
}
cards.addEventListener('click',e=>{
  if(e.target.closest('#mk')){openBuild(true);return}
  const b=e.target.closest('[data-sid]');if(b)selectSim(allSims().find(s=>s.id===b.dataset.sid));
});
$('#chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;cat=b.dataset.c;$('#chips').querySelectorAll('.chip').forEach(x=>x.setAttribute('aria-pressed',x===b));renderShelf()});
$('#chips').addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;renderShelf()}});

/* graph-mode state */
let F=[],P={},uid=0,t=0,playing=false,speed=1,loop=true,trace=true,view={x:0,y:0,s:0},deskKey=null,mine=[];
try{mine=JSON.parse(localStorage.getItem('lazymc-mine'))||[]}catch(e){mine=[]}
const saveMine=()=>{try{localStorage.setItem('lazymc-mine',JSON.stringify(mine))}catch(e){}};
function ensureParam(k,v){if(P[k])return;const val=v===undefined?1:v,m=Math.max(5,Math.ceil(Math.abs(val)*2));P[k]={v:val,min:val>5?0:-m,max:m,sw:false}}
function rebuild(f){try{Object.assign(f,parse(f.text));f.err=''}catch(e){f.err=String(e.message||e).replace(/\(char \d+\)/,'').trim()}(f.params||[]).forEach(k=>ensureParam(k))}
function addFormula(text,p={},o={}){for(const k in p)ensureParam(k,p[k]);const used=F.map(f=>f.color);const f={id:++uid,text,color:o.color||COLORS.find(c=>!used.includes(c))||COLORS[F.length%6],on:o.on!==false,params:[]};rebuild(f);F.push(f);return f}

const wave='<svg width="22" height="14" viewBox="0 0 22 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 7c2.5-7 5-7 7 0s4.5 7 7 0 4-6 6-3"/></svg>';
function usedParams(){const u=[];F.forEach(f=>f.on&&(f.params||[]).forEach(k=>u.includes(k)||u.push(k)));return u}
function renderDesk(force){
  if(mode==='sim'){
    if(!force&&deskKey==='sim:'+(cur&&cur.id))return;deskKey='sim:'+(cur&&cur.id);
    $('#deskTitle').textContent='Result';$('#deskHint').textContent='Move a fader to change an input. The simulation follows.';
    if(!cur){chans.innerHTML='';return}
    tex($('#rtex'),cur.tex,cur.f);
    chans.innerHTML=Object.entries(cur.in).map(([k,p])=>`<div class="ch" data-sk="${esc(k)}" title="${esc(p.n)}">
      <b>${esc(p.s||k)}</b><input class="val" type="number" step="${p.st}" value="${vals[k]}" aria-label="${esc(p.n)}">
      <input class="fad" type="range" min="${p.min}" max="${p.max}" step="${p.st}" value="${vals[k]}" aria-label="${esc(p.n)} fader">
      <span class="unit">${esc(p.u||'num')}</span></div>`).join('');
    return;
  }
  const u=usedParams(),key=u.join(',');if(key===deskKey&&!force)return;deskKey=key;
  $('#deskTitle').textContent='Console';$('#deskHint').textContent='Each letter in your formulas becomes a fader. The wave button sweeps it over time.';
  if(!u.length){chans.innerHTML='<div class="empty">No faders yet. Put a letter such as A or k in a formula.</div>';return}
  chans.innerHTML=u.map(k=>{const p=P[k];return`<div class="ch" data-k="${esc(k)}">
    <b title="${esc(k)}">${esc(k)}</b><input class="val" type="number" step="0.1" value="${+p.v.toFixed(2)}" aria-label="Value of ${esc(k)}">
    <input class="fad" type="range" min="${p.min}" max="${p.max}" step="${(p.max-p.min)/400}" value="${p.v}" aria-label="Fader for ${esc(k)}">
    <span class="lim">${fmt(p.min,0)}…${fmt(p.max,0)}</span>
    <button class="sw" aria-pressed="${p.sw}" aria-label="Sweep ${esc(k)} over time" title="Sweep over time">${wave}</button></div>`}).join('');
}
function syncCh(k,skipVal){const el=chans.querySelector(`[data-k="${CSS.escape(k)}"]`);if(!el)return;const p=P[k];el.querySelector('.fad').value=p.v;const vi=el.querySelector('.val');if(!skipVal&&document.activeElement!==vi)vi.value=+p.v.toFixed(2)}
chans.addEventListener('input',e=>{
  const sc=e.target.closest('[data-sk]');
  if(sc){const k=sc.dataset.sk,p=cur.in[k];let v=+e.target.value;if(e.target.value===''||!isFinite(v))return;
    if(e.target.classList.contains('fad'))sc.querySelector('.val').value=v;
    else{v=Math.min(p.max,Math.max(p.min,v));sc.querySelector('.fad').value=v}
    vals[k]=v;updateResult();if(cur.dim===3)build3();return}
  const ch=e.target.closest('[data-k]');if(!ch)return;const k=ch.dataset.k,p=P[k];
  if(e.target.classList.contains('fad')){p.v=+e.target.value;p.sw=false;ch.querySelector('.sw').setAttribute('aria-pressed','false');syncCh(k)}
  if(e.target.classList.contains('val')&&e.target.value!==''&&isFinite(+e.target.value)){p.v=+e.target.value;
    if(p.v<p.min||p.v>p.max){const m=Math.max(5,Math.ceil(Math.abs(p.v)*2));p.min=Math.min(p.min,-m);p.max=Math.max(p.max,m);renderDesk(true)}else syncCh(k,true)}
});
chans.addEventListener('click',e=>{const b=e.target.closest('.sw');if(!b)return;const p=P[b.closest('[data-k]').dataset.k];p.sw=!p.sw;p.base=p.v;b.setAttribute('aria-pressed',p.sw)});

/* builder */
const build=$('#build');
function checkBuild(){
  const m=norm($('#bF').value).match(/^([A-Za-z][A-Za-z0-9_]*)\s*=(.+)$/);$('#bErr').textContent='';$('#bIn').textContent='';
  try{
    if(!m)throw new Error('Write it like E = m*c^2');
    const node=math.parse(m[2]),ins=symbols(node,[m[1]]);if(!ins.length)throw new Error('Add at least one letter you can change');
    comp(node,ins);const tx=m[1]+' = '+node.toTex({parenthesis:'keep',implicit:'hide'});tex($('#bTex'),tx);
    $('#bIn').textContent='Faders: '+ins.join(', ');return{out:m[1],ins,tx,f:m[1]+' ='+m[2]};
  }catch(e){$('#bTex').textContent='';$('#bErr').textContent=String(e.message||e).replace(/\(char \d+\)/,'');return null}
}
function openBuild(on){build.hidden=!on;if(on){openLib(false);checkBuild();$('#bF').focus()}}
build.addEventListener('click',e=>e.stopPropagation());
$('#bF').addEventListener('input',checkBuild);
$('#bCancel').addEventListener('click',()=>openBuild(false));
$('#bAdd').addEventListener('click',()=>{
  const r=checkBuild();if(!r)return;const name=$('#bName').value.trim()||'My formula';
  const s={id:'c'+Date.now(),cat:'My formulas',name,dim:2,f:r.f,tex:r.tx,out:[r.out,name,''],in:{},draw:drawCustom,custom:true};
  r.ins.forEach(k=>s.in[k]=I_(k,'',1,0,10,0.1));custom.push(s);saveCustom();
  openBuild(false);cat='My formulas';renderChips();renderShelf();selectSim(s);toast('Added to My formulas');
});

/* ---------- graph mode: reel and library ---------- */
const reel=$('#reel');
const card=(f,i)=>`<article class="card" data-id="${f.id}">
  <div class="chead"><button class="dot" style="--c:${f.color}" aria-pressed="${f.on}" aria-label="Show or hide take ${i+1}" title="Show or hide"></button>
    <span class="take">Take ${i+1}</span><span class="kind"></span><span class="sp"></span>
    <button class="ico save" aria-label="Save take ${i+1}" title="Save to My graphs"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg></button>
    <button class="ico del" aria-label="Remove take ${i+1}" title="Remove"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
  <div class="tex"></div><input class="fx" value="${esc(f.text)}" spellcheck="false" autocomplete="off" aria-label="Formula for take ${i+1}"><div class="err"></div></article>`;
function renderReel(){reel.innerHTML=F.map(card).join('')+'<button class="add" id="addCard"><span>+</span>New graph</button>';F.forEach(paintCard)}
function paintCard(f){const el=reel.querySelector(`[data-id="${f.id}"]`);if(!el)return;el.classList.toggle('off',!f.on);el.classList.toggle('bad',!!f.err);
  el.querySelector('.kind').textContent=f.kind==='r'?'Polar':'Graph';el.querySelector('.err').textContent=f.err||'';tex(el.querySelector('.tex'),f.tex,f.text)}
reel.addEventListener('input',e=>{if(!e.target.classList.contains('fx'))return;const f=F.find(x=>x.id==e.target.closest('.card').dataset.id);f.text=e.target.value;rebuild(f);paintCard(f);renderDesk()});
reel.addEventListener('click',e=>{
  if(e.target.closest('#addCard')){newGraph();return}
  const c=e.target.closest('.card'),b=e.target.closest('button');if(!c||!b)return;const f=F.find(x=>x.id==c.dataset.id);
  if(b.classList.contains('dot')){f.on=!f.on;b.setAttribute('aria-pressed',f.on);paintCard(f);renderDesk()}
  if(b.classList.contains('del')){F=F.filter(x=>x!==f);renderReel();renderDesk()}
  if(b.classList.contains('save')){const p={};(f.params||[]).forEach(k=>p[k]=+P[k].v.toFixed(3));mine.push({text:f.text,p});saveMine();renderLib();toast('Saved to My graphs')}
});
function newGraph(){const f=addFormula('y = a*x^2 + b',{a:0.2,b:-2});renderReel();renderDesk();const inp=reel.querySelector(`[data-id="${f.id}"] .fx`);inp.scrollIntoView({block:'nearest',inline:'nearest'});inp.focus();inp.select()}
const lib=$('#lib'),libBtn=$('#libBtn');
function renderLib(){
  $('#libPre').innerHTML=PRESETS.map((p,i)=>`<div class="item"><button data-pre="${i}"><strong>${esc(p.name)}</strong><code>${esc(p.text)}</code></button></div>`).join('');
  $('#libMine').innerHTML=mine.length?mine.map((p,i)=>`<div class="item"><button data-mine="${i}"><strong>My graph ${i+1}</strong><code>${esc(p.text)}</code></button><button class="ico" data-rm="${i}" aria-label="Delete my graph ${i+1}"><svg width="16" height="16" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join(''):'<p class="hint">Nothing saved yet. Use the star on any take to keep it here.</p>';
}
function openLib(on){lib.hidden=!on;libBtn.setAttribute('aria-expanded',on)}
libBtn.addEventListener('click',e=>{e.stopPropagation();openBuild(false);openLib(lib.hidden)});
lib.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return;
  if(b.dataset.rm!==undefined){mine.splice(+b.dataset.rm,1);saveMine();renderLib();return}
  const src=b.dataset.pre!==undefined?PRESETS[+b.dataset.pre]:b.dataset.mine!==undefined?mine[+b.dataset.mine]:null;if(!src)return;
  addFormula(src.text,src.p||{});renderReel();renderDesk();openLib(false);reel.scrollTo({left:reel.scrollWidth,behavior:'smooth'})});
document.addEventListener('click',()=>{openLib(false);openBuild(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){openLib(false);openBuild(false)}});
$('#newBtn').addEventListener('click',e=>{e.stopPropagation();if(mode==='sim')openBuild(build.hidden);else newGraph()});
let tt;function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>el.classList.remove('on'),1800)}

/* ---------- transport and modes ---------- */
const playB=$('#play'),scrub=$('#scrub'),tval=$('#tval'),status=$('#status'),simBtn=$('#simBtn');
const ICON_PLAY='<svg width="18" height="20" viewBox="0 0 20 22"><path d="M3 2l15 9-15 9z" fill="currentColor"/></svg>',ICON_PAUSE='<svg width="16" height="18" viewBox="0 0 18 20"><rect x="2" y="1" width="5" height="18" rx="1.5" fill="currentColor"/><rect x="11" y="1" width="5" height="18" rx="1.5" fill="currentColor"/></svg>';
function setStatus(){const live=mode==='sim'?simPlay:playing;status.classList.toggle('live',live);status.querySelector('span').textContent=mode==='sim'?(cur?cur.dim+'D simulation':'Simulation'):(live?'Playing':'Paused')}
function setSimBtn(){simBtn.innerHTML=(simPlay?ICON_PAUSE+'Pause':ICON_PLAY+'Simulate');setStatus()}
function setPlay(on){playing=on;playB.innerHTML=on?ICON_PAUSE:ICON_PLAY;playB.setAttribute('aria-label',on?'Pause':'Play');setStatus()}
simBtn.addEventListener('click',()=>{simPlay=!simPlay;setSimBtn()});
$('#restart').addEventListener('click',()=>{simT=0;simPlay=true;setSimBtn()});
playB.addEventListener('click',()=>{if(!playing&&t>=T-.01)t=0;setPlay(!playing)});
scrub.addEventListener('input',()=>{t=+scrub.value});
$('#speed').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;speed=+b.dataset.s;$('#speed').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('#loop').addEventListener('click',e=>{loop=!loop;e.currentTarget.setAttribute('aria-pressed',loop)});
$('#trace').addEventListener('click',e=>{trace=!trace;e.currentTarget.setAttribute('aria-pressed',trace)});
function setMode(m){
  mode=m;$('#app').dataset.mode=m;document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('#newBtn').textContent=m==='sim'?'+ New formula':'+ New graph';openLib(false);openBuild(false);
  showLayers();renderDesk(true);setStatus();
}
document.querySelector('.modes').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setMode(b.dataset.m)});

/* ---------- monitor (graph mode drawing and input) ---------- */
const readout=$('#readout');
function size(){const r=cv.getBoundingClientRect();if(!r.width)return;dpr=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);if(!view.s&&W)view.s=W/22}
const monRO=new ResizeObserver(size);monRO.observe($('#mon'));
const fit=()=>{view={x:0,y:0,s:W/22}};
const zoomAt=(fac,mx=W/2,my=H/2)=>{const wx=view.x+(mx-W/2)/view.s,wy=view.y-(my-H/2)/view.s;view.s=Math.min(5000,Math.max(2,view.s*fac));view.x=wx-(mx-W/2)/view.s;view.y=wy+(my-H/2)/view.s};
$('#zin').addEventListener('click',()=>zoomAt(1.4));$('#zout').addEventListener('click',()=>zoomAt(1/1.4));$('#zfit').addEventListener('click',fit);
cv.addEventListener('wheel',e=>{if(mode!=='graph')return;e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)},{passive:false});
let drag=null;
cv.addEventListener('pointerdown',e=>{if(mode!=='graph')return;drag={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(mode!=='graph')return;if(drag){view.x=drag.vx-(e.clientX-drag.x)/view.s;view.y=drag.vy+(e.clientY-drag.y)/view.s}
  const r=cv.getBoundingClientRect();readout.textContent=`x ${fmt(view.x+(e.clientX-r.left-W/2)/view.s)}   y ${fmt(view.y-(e.clientY-r.top-H/2)/view.s)}`});
cv.addEventListener('pointerup',()=>drag=null);cv.addEventListener('pointercancel',()=>drag=null);
cv.addEventListener('pointerleave',()=>{if(!drag&&mode==='graph')readout.textContent=''});
const S={x:0,t:0,theta:0,p:{}};
function drawGraph(){
  const s=view.s,X=v=>W/2+(v-view.x)*s,Y=v=>H/2-(v-view.y)*s,x0=view.x-W/2/s,x1=view.x+W/2/s,y0=view.y-H/2/s,y1=view.y+H/2/s,st=niceStep(84/s),mi=st/5;
  ctx.lineWidth=1;
  for(const[g,c]of[[mi,'rgba(255,255,255,.03)'],[st,'rgba(255,255,255,.08)']]){ctx.strokeStyle=c;ctx.beginPath();
    for(let v=Math.ceil(x0/g)*g;v<=x1;v+=g){const p=Math.round(X(v))+.5;ctx.moveTo(p,0);ctx.lineTo(p,H)}
    for(let v=Math.ceil(y0/g)*g;v<=y1;v+=g){const p=Math.round(Y(v))+.5;ctx.moveTo(0,p);ctx.lineTo(W,p)}ctx.stroke()}
  ln(0,Y(0),W,Y(0),'#4a4a53',1.5);ln(X(0),0,X(0),H,'#4a4a53',1.5);
  const dec=Math.max(0,-Math.floor(Math.log10(st)+1e-9)),step=W<520?2:1,ly=Math.min(H-8,Math.max(20,Y(0)+18)),lx=Math.min(W-44,Math.max(6,X(0)+7));
  for(let i=Math.ceil(x0/st);i*st<=x1;i++){if(i&&!(i%step))say((i*st).toFixed(dec).replace('-','−'),X(i*st),ly,{c:'#8f8f99',z:13,m:1})}
  for(let i=Math.ceil(y0/st);i*st<=y1;i++){if(i&&!(i%step))say((i*st).toFixed(dec).replace('-','−'),lx,Y(i*st)+4,{a:'left',c:'#8f8f99',z:13,m:1})}
  for(const k in P)S.p[k]=P[k].v;S.t=t;const pts=[];
  for(const f of F){
    if(!f.on||!f.fn)continue;const path=new Path2D();let pen=false,prev=0;
    const put=(px,py)=>{if(!isFinite(py)||!isFinite(px)||Math.abs(py)>H*20||Math.abs(px)>W*20){pen=false;return}if(pen&&Math.abs(py-prev)>H*1.5)pen=false;pen?path.lineTo(px,py):path.moveTo(px,py);pen=true;prev=py};
    try{if(f.kind==='r'){for(let i=0;i<=1440;i++){S.theta=T*i/1440;const r=f.fn(S);put(X(r*Math.cos(S.theta)),Y(r*Math.sin(S.theta)))}}
      else{const N=Math.ceil(W/1.5);for(let i=0;i<=N;i++){S.x=x0+(x1-x0)*i/N;put(X(S.x),Y(f.fn(S)))}}}catch(e){continue}
    ctx.strokeStyle=f.color;ctx.lineJoin='round';ctx.lineCap='round';ctx.globalAlpha=.16;ctx.lineWidth=8;ctx.stroke(path);ctx.globalAlpha=1;ctx.lineWidth=2.5;ctx.stroke(path);
    if(trace){let px,py,v;if(f.kind==='r'){S.theta=t%T;const r=f.fn(S);px=X(r*Math.cos(S.theta));py=Y(r*Math.sin(S.theta));v='r '+fmt(r)}else{S.x=x0+(x1-x0)*(t/T);v=f.fn(S);px=X(S.x);py=Y(v);v='y '+fmt(v)}
      if(isFinite(px)&&isFinite(py))pts.push({px,py,v,c:f.color})}
  }
  if(trace){const xr=X(x0+(x1-x0)*(t/T));ln(xr,0,xr,H,'rgba(255,255,255,.22)',1,[4,6]);pts.sort((a,b)=>a.py-b.py);let lastY=-99;
    for(const p of pts){ctx.fillStyle=p.c;ctx.strokeStyle=C.bg;ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.px,p.py,6,0,7);ctx.fill();ctx.stroke();
      const r=p.px>W-90,ty=Math.max(p.py-10,lastY+17);lastY=ty;say(p.v,p.px+(r?-12:12),ty,{a:r?'right':'left',c:p.c,z:13,m:1})}}
}

let last=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(W&&H){
    if(mode==='graph'){
      if(playing){t+=dt*speed;if(t>T){if(loop)t-=T;else{t=T;setPlay(false)}}}
      for(const k of usedParams()){const p=P[k];if(p.sw){p.v=Math.min(p.max,Math.max(p.min,p.base+(p.max-p.min)*.15*Math.sin(t*1.5)));syncCh(k)}}
      scrub.value=t;tval.textContent='t = '+fmt(t);
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);drawGraph();
    }else if(cur){
      if(simPlay)simT+=dt*speed;const r=simRes();
      if(cur.dim===3)draw3(r);
      else{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);ctx.fillStyle='rgba(255,255,255,.045)';
        for(let x=0;x<W;x+=36)ctx.fillRect(x,0,1,H);for(let y=0;y<H;y+=36)ctx.fillRect(0,y,W,1);
        ctx.fillStyle='rgba(255,255,255,.35)';let sd=7;for(let i=0;i<34;i++){sd=sd*16807%2147483647;const sx=sd%1000/1000*W;sd=sd*16807%2147483647;const sy=sd%1000/1000*H;ctx.fillRect(sx,sy,i%5?1.5:2.5,i%5?1.5:2.5)}
        try{cur.draw(vals,r,simT)}catch(e){ctx.setLineDash([]);ctx.globalAlpha=1;say('This simulation could not draw: '+e.message,W/2,H/2,{c:C.mute,z:13});window.lazymcError=cur.id+': '+e.message}}
    }
  }
  requestAnimationFrame(frame);
}

function start(data){
  if(!window.math){$('#boot').textContent='The formula engine could not load. Check your connection and reload.';return}
  $('#boot').remove();data=data||{};
  if(data.F){P=data.P||{};t=data.t||0;if(data.view)view=data.view;data.F.forEach(f=>addFormula(f.text,{},{color:f.color,on:f.on}))}
  else{[0,1,2].forEach(i=>addFormula(PRESETS[i].text,PRESETS[i].p));t=1.2}
  renderReel();renderLib();renderChips();renderShelf();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;setPlay(!reduce);
  selectSim(allSims().find(s=>s.id===data.sim)||SIMS[0]);
  if(data.vals&&cur)for(const k in data.vals)if(k in cur.in)vals[k]=data.vals[k];
  if(reduce)simPlay=false;
  setMode(data.mode||'sim');renderDesk(true);updateResult();setSimBtn();
  size();requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(()=>({F:F.map(f=>({text:f.text,color:f.color,on:f.on})),P,t,view,mode,sim:cur&&cur.id,vals}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
