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
 {id:'dist',cat:'Motion',name:'Distance at uniform speed',dim:2,f:'d = v*t',tex:'d = v\\,t',out:['d','Distance','m'],in:{v:I_('Speed','m/s',5,0.5,30,0.5),t:I_('Time','s',6,1,20,0.5)},draw:drawDist},
 {id:'newton',cat:'Motion',name:"Newton's second law",dim:2,f:'F = m*a',tex:'F = m\\,a',out:['F','Force','N'],in:{m:I_('Mass','kg',4,0.5,20,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1)},draw:drawNewton},
 {id:'proj',cat:'Motion',name:'Projectile range',dim:2,f:'R = v^2*sin(2*th*pi/180)/g',tex:'R = \\dfrac{v^2 \\sin 2\\theta}{g}',out:['R','Range','m'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:drawProj},
 {id:'pend',cat:'Motion',name:'Simple pendulum period (small swings)',dim:2,f:'T = 2*pi*sqrt(L/g)',tex:'T = 2\\pi\\sqrt{L/g}',out:['T','Period','s'],in:{L:I_('Length','m',2,0.2,5,0.1),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:drawPend},
 {id:'rect',cat:'Shapes 2D',name:'Area of rectangle',dim:2,f:'A = l*w',tex:'A = l \\times w',out:['A','Area','m²'],in:{l:I_('Length','m',6,1,12,0.5),w:I_('Width','m',4,1,10,0.5)},draw:drawRect},
 {id:'circle',cat:'Shapes 2D',name:'Area of circle',dim:2,f:'A = pi*r^2',tex:'A = \\pi r^2',out:['A','Area','m²'],in:{r:I_('Radius','m',3,0.5,6,0.1)},draw:drawCircle,cls:10},
 {id:'tri',cat:'Shapes 2D',name:'Area of triangle',dim:2,f:'A = 0.5*b*h',tex:'A = \\tfrac12\\, b\\, h',out:['A','Area','m²'],in:{b:I_('Base','m',6,1,12,0.5),h:I_('Height','m',4,1,10,0.5)},draw:drawTri},
 {id:'pyth',cat:'Shapes 2D',name:'Pythagoras theorem',dim:2,f:'c = sqrt(a^2 + b^2)',tex:'c = \\sqrt{a^2 + b^2}',out:['c','Hypotenuse','m'],in:{a:I_('Side a','m',3,1,8,0.5),b:I_('Side b','m',4,1,8,0.5)},draw:drawPyth},
 {id:'cube',cat:'Shapes 3D',name:'Volume of cube',dim:3,f:'V = a^3',tex:'V = a^3',out:['V','Volume','m³'],in:{a:I_('Side','m',2,0.5,5,0.1)},shape:v=>['box',v.a,v.a,v.a],cls:10},
 {id:'cuboid',cat:'Shapes 3D',name:'Volume of cuboid',dim:3,f:'V = l*w*h',tex:'V = l\\,w\\,h',out:['V','Volume','m³'],in:{l:I_('Length','m',4,0.5,8,0.1),w:I_('Width','m',2,0.5,8,0.1),h:I_('Height','m',3,0.5,8,0.1)},shape:v=>['box',v.l,v.h,v.w],cls:10},
 {id:'cyl',cat:'Shapes 3D',name:'Volume of cylinder',dim:3,f:'V = pi*r^2*h',tex:'V = \\pi r^2 h',out:['V','Volume','m³'],in:{r:I_('Radius','m',1.5,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cyl',v.r,v.h],cls:10},
 {id:'sphere',cat:'Shapes 3D',name:'Volume of sphere',dim:3,f:'V = 4/3*pi*r^3',tex:'V = \\tfrac43 \\pi r^3',out:['V','Volume','m³'],in:{r:I_('Radius','m',2,0.3,4,0.1)},shape:v=>['sph',v.r],cls:[9,10]},
 {id:'cone',cat:'Shapes 3D',name:'Volume of cone',dim:3,f:'V = pi*r^2*h/3',tex:'V = \\tfrac13 \\pi r^2 h',out:['V','Volume','m³'],in:{r:I_('Radius','m',2,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cone',v.r,v.h],cls:[9,10]},
 {id:'wave',cat:'Waves',name:'Wave speed',dim:2,f:'v = f*lam',tex:'v = \\nu\\,\\lambda',out:['v','Wave speed','m/s'],in:{f:I_('Frequency','Hz',1,0.1,3,0.1),lam:I_('Wavelength','m',3,0.5,6,0.1,'λ')},draw:drawWave},
 {id:'ci',cat:'Money',name:'Compound interest',dim:2,f:'A = P*(1 + r/100)^n',tex:'A = P\\left(1+\\tfrac{r}{100}\\right)^{n}',out:['A','Final amount',''],in:{P:I_('Principal','',1000,100,10000,100),r:I_('Rate','%',8,0,20,0.5),n:I_('Years','yr',10,1,30,1)},draw:drawCI},
 /* Trigonometry */
 {id:'sin',cat:'Trigonometry',name:'Sine and cosine',dim:2,f:'s = round(sin(th*pi/180)*1e9)/1e9',tex:'\\sin\\theta = \\dfrac{\\text{perpendicular}}{\\text{hypotenuse}},\\quad \\cos\\theta = \\dfrac{\\text{base}}{\\text{hypotenuse}}',out:['sin θ','Sine of the angle',''],in:{th:I_('Angle','°',40,0,360,1,'θ')},draw:(v,r,t)=>drawTrig(v,r,t,'sin'),cls:10},
 {id:'tan',cat:'Trigonometry',name:'Tangent',dim:2,f:'t = round(tan(th*pi/180)*1e9)/1e9/sign(floor(abs(cos(th*pi/180))*1e9))',tex:'\\tan\\theta = \\dfrac{\\sin\\theta}{\\cos\\theta}',out:['tan θ','Tangent of the angle',''],in:{th:I_('Angle','°',35,0,360,1,'θ')},draw:(v,r,t)=>drawTrig(v,r,t,'tan'),cls:10},
 {id:'hd',cat:'Trigonometry',name:'Height and distance',dim:2,f:'h = d*tan(th*pi/180)',tex:'h = d\\,\\tan\\theta',out:['h','Height','m'],in:{d:I_('Distance','m',30,5,100,1),th:I_('Angle of elevation','°',35,5,80,1,'θ')},draw:drawHD,cls:10},
 {id:'coslaw',cat:'Trigonometry',name:'Law of cosines',dim:2,f:'c = sqrt(a^2 + b^2 - 2*a*b*cos(C*pi/180))',tex:'c^2 = a^2 + b^2 - 2ab\\cos C',out:['c','Third side','m'],in:{a:I_('Side a','m',5,1,10,0.5),b:I_('Side b','m',4,1,10,0.5),C:I_('Angle C','°',60,5,175,1)},draw:drawCosLaw},
 /* More 2D shapes */
 {id:'heron',cat:'Shapes 2D',name:"Heron's formula",dim:2,f:'A = sqrt((a+b+c)/2*((a+b+c)/2-a)*((a+b+c)/2-b)*((a+b+c)/2-c))',tex:'A = \\sqrt{s(s-a)(s-b)(s-c)}',out:['A','Area of triangle','m²'],in:{a:I_('Side a','m',5,1,12,0.5),b:I_('Side b','m',6,1,12,0.5),c:I_('Side c','m',7,1,12,0.5)},draw:drawHeron,cls:9},
 {id:'equi',cat:'Shapes 2D',name:'Equilateral triangle area',dim:2,f:'A = sqrt(3)/4*a^2',tex:'A = \\tfrac{\\sqrt3}{4}a^2',out:['A','Area','m²'],in:{a:I_('Side','m',6,1,12,0.5)},draw:(v,r,t)=>drawHeron({a:v.a,b:v.a,c:v.a},r,t),cls:9},
 {id:'trap',cat:'Shapes 2D',name:'Area of trapezium',dim:2,f:'A = 0.5*(a+b)*h',tex:'A = \\tfrac12 (a+b)\\,h',out:['A','Area','m²'],in:{a:I_('Top side','m',4,1,10,0.5),b:I_('Bottom side','m',8,1,12,0.5),h:I_('Height','m',4,1,8,0.5)},draw:drawTrap},
 {id:'circum',cat:'Shapes 2D',name:'Circumference of circle',dim:2,f:'C = 2*pi*r',tex:'C = 2\\pi r',out:['C','Circumference','m'],in:{r:I_('Radius','m',1.5,0.3,4,0.1)},draw:drawCircum,cls:10},
 /* More 3D */
 {id:'sasph',cat:'Shapes 3D',name:'Surface area of sphere',dim:3,paint:1,f:'S = 4*pi*r^2',tex:'S = 4\\pi r^2',out:['S','Surface area','m²'],in:{r:I_('Radius','m',2,0.3,4,0.1)},shape:v=>['sph',v.r],cls:[9,10]},
 {id:'sacube',cat:'Shapes 3D',name:'Surface area of cube',dim:3,paint:1,f:'S = 6*a^2',tex:'S = 6a^2',out:['S','Surface area','m²'],in:{a:I_('Side','m',2,0.5,5,0.1)},shape:v=>['box',v.a,v.a,v.a],cls:10},
 {id:'sacyl',cat:'Shapes 3D',name:'Surface area of cylinder',dim:3,paint:1,f:'S = 2*pi*r*(r + h)',tex:'S = 2\\pi r(r+h)',out:['S','Total surface area','m²'],in:{r:I_('Radius','m',1.5,0.3,4,0.1),h:I_('Height','m',4,0.5,8,0.1)},shape:v=>['cyl',v.r,v.h],cls:10},
 /* Algebra */
 {id:'quad',cat:'Algebra',name:'Quadratic formula',dim:2,f:'x = (-b + sqrt(b^2 - 4*a*c))/(2*a)',tex:'x = \\dfrac{-b \\pm \\sqrt{b^2-4ac}}{2a}',out:['x₁','Root with the + sign',''],in:{a:I_('a','',1,-3,3,0.1),b:I_('b','',-2,-10,10,0.5),c:I_('c','',-3,-10,10,0.5)},draw:drawQuad,cls:10},
 {id:'dist2',cat:'Algebra',name:'Distance between two points',dim:2,f:'d = sqrt((x2-x1)^2 + (y2-y1)^2)',tex:'d = \\sqrt{(x_2-x_1)^2+(y_2-y_1)^2}',out:['d','Distance',''],in:{x1:I_('x of point 1','',-4,-8,8,0.5,'x₁'),y1:I_('y of point 1','',-2,-8,8,0.5,'y₁'),x2:I_('x of point 2','',5,-8,8,0.5,'x₂'),y2:I_('y of point 2','',4,-8,8,0.5,'y₂')},draw:(v,r,t)=>drawPts(v,r,t,'dist'),cls:10},
 {id:'slope',cat:'Algebra',name:'Slope of a line',dim:2,f:'m = (y2-y1)/(x2-x1)',tex:'m = \\dfrac{y_2-y_1}{x_2-x_1}',out:['m','Slope',''],in:{x1:I_('x of point 1','',-4,-8,8,0.5,'x₁'),y1:I_('y of point 1','',-2,-8,8,0.5,'y₁'),x2:I_('x of point 2','',5,-8,8,0.5,'x₂'),y2:I_('y of point 2','',4,-8,8,0.5,'y₂')},draw:(v,r,t)=>drawPts(v,r,t,'slope'),cls:11},
 /* Chemistry */
 {id:'gas',cat:'Chemistry',name:'Ideal gas law',dim:2,f:'P = n*8.314*T/V',tex:'PV = nRT',out:['P','Pressure','kPa'],in:{n:I_('Amount of gas','mol',1,0.5,5,0.1),T:I_('Temperature','K',300,100,600,5),V:I_('Volume','L',10,1,50,0.5)},draw:(v,r,t)=>gas({N:Math.round(v.n*14),spd:Math.sqrt(v.T/300),wf:v.V/50,P:r,t,label:nf(v.n,1)+' mol at '+nf(v.T,0)+' K'})},
 {id:'boyle',cat:'Chemistry',name:"Boyle's law",dim:2,f:'P2 = P1*V1/V2',tex:'P_1V_1 = P_2V_2',out:['P₂','New pressure','kPa'],in:{P1:I_('Start pressure','kPa',100,50,300,5,'P₁'),V1:I_('Start volume','L',10,2,20,0.5,'V₁'),V2:I_('New volume','L',5,2,20,0.5,'V₂')},draw:drawBoyle},
 {id:'charles',cat:'Chemistry',name:"Charles's law",dim:2,f:'V2 = V1*T2/T1',tex:'\\dfrac{V_1}{T_1} = \\dfrac{V_2}{T_2}',out:['V₂','New volume','L'],in:{V1:I_('Start volume','L',8,2,20,0.5,'V₁'),T1:I_('Start temperature','K',300,150,600,5,'T₁'),T2:I_('New temperature','K',450,150,600,5,'T₂')},draw:drawCharles},
 {id:'molar',cat:'Chemistry',name:'Molarity',dim:2,f:'M = n/V',tex:'M = \\dfrac{n}{V}',out:['M','Molarity','mol/L'],in:{n:I_('Solute','mol',1,0.1,4,0.1),V:I_('Solution volume','L',0.5,0.1,2,0.05)},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(v.n*40)),level:v.V/2.2,alpha:Math.min(1,r/5),t,note:'Each dot is 0.025 mol. Less water, stronger colour.',side:nf(v.V,2)+' L'})},
 {id:'moles',cat:'Chemistry',name:'Moles from mass',dim:2,f:'n = m/M',tex:'n = \\dfrac{m}{M}',out:['n','Amount','mol'],in:{m:I_('Mass','g',36,1,200,1),M:I_('Molar mass','g/mol',18,1,200,1)},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(r*10)),level:.62,alpha:.35,t,note:'Each dot is 0.1 mol. Water has a molar mass of 18 g/mol.',side:nf(v.m,0)+' g'})},
 {id:'ph',cat:'Chemistry',name:'pH from pOH',dim:2,f:'pH = 14 - pOH',tex:'\\mathrm{pH} + \\mathrm{pOH} = 14\\ \\ (\\text{at }298\\ \\text{K})',out:['pH','pH value (at 25 °C)',''],in:{pOH:I_('pOH','',4,0,14,0.1)},draw:drawPH,cls:11},
 {id:'dens',cat:'Chemistry',name:'Density',dim:2,f:'rho = m/V*1000',tex:'\\rho = \\dfrac{m}{V}',out:['ρ','Density','kg/m³'],in:{m:I_('Mass','kg',30,0.5,100,0.5),V:I_('Volume','L',50,1,100,1)},draw:drawDensity},
 /* Forces and energy */
 {id:'pe',cat:'Forces & energy',name:'Potential energy',dim:2,f:'U = m*g*h',tex:'E_p = m g h',out:['Eₚ','Potential energy','J'],in:{m:I_('Mass','kg',2,0.5,50,0.5),g:I_('Gravity','m/s²',9.8,1,25,0.1),h:I_('Height','m',10,1,50,0.5)},draw:drawDrop},
 {id:'ke',cat:'Forces & energy',name:'Kinetic energy',dim:2,f:'K = 0.5*m*v^2',tex:'E_k = \\tfrac12 m v^2',out:['Eₖ','Kinetic energy','J'],in:{m:I_('Mass','kg',10,1,100,1),v:I_('Speed','m/s',5,0,30,0.5)},sweep:'v',draw:drawCustom},
 {id:'hooke',cat:'Forces & energy',name:"Hooke's law",dim:2,f:'F = k*x',tex:'F = -k\\,x\\quad (\\text{size } kx)',out:['F','Restoring force (size)','N'],in:{k:I_('Spring stiffness','N/m',60,10,200,5),x:I_('Stretch','m',0.2,0.02,0.5,0.01)},draw:drawSpring},
 {id:'grav',cat:'Forces & energy',name:'Law of gravitation',dim:2,f:'F = 6.674*10^-11*m1*m2/r^2',tex:'F = G\\,\\dfrac{m_1 m_2}{r^2}',out:['F','Gravitational force','N'],in:{m1:I_('Mass 1','kg',500000,1000,1000000,1000,'m₁'),m2:I_('Mass 2','kg',300000,1000,1000000,1000,'m₂'),r:I_('Distance between centres','m',10,7,100,0.5)},draw:drawGrav},
 {id:'mom',cat:'Forces & energy',name:'Momentum',dim:2,f:'p = m*v',tex:'p = m\\,v',out:['p','Momentum','kg·m/s'],in:{m:I_('Mass','kg',10,1,100,1),v:I_('Speed','m/s',4,0,30,0.5)},sweep:'v',draw:drawCustom},
 {id:'work',cat:'Forces & energy',name:'Work done',dim:2,f:'W = F*s*cos(th*pi/180)',tex:'W = F\\,s\\cos\\theta',out:['W','Work','J'],in:{F:I_('Force','N',20,1,100,1),s:I_('Displacement','m',5,0,50,0.5),th:I_('Angle between F and s','°',0,0,180,1,'θ')},sweep:'s',draw:drawCustom},
 {id:'mpow',cat:'Forces & energy',name:'Mechanical power',dim:2,f:'P = W/t',tex:'P = \\dfrac{W}{t}',out:['P','Power','W'],in:{W:I_('Work','J',1000,10,5000,10),t:I_('Time','s',10,1,60,1)},sweep:'t',draw:drawCustom},
 {id:'emc',cat:'Forces & energy',name:'Mass and energy',dim:2,f:'E = m*(3*10^8)^2',tex:'E = mc^2',out:['E','Energy','J'],in:{m:I_('Mass','kg',0.01,0.001,1,0.001)},sweep:'m',draw:drawCustom},
 /* Light */
 {id:'snell',cat:'Light & waves',name:"Snell's law",dim:2,f:'t2 = asin(n1*sin(th*pi/180)/n2)*180/pi',tex:'n_1\\sin\\theta_1 = n_2\\sin\\theta_2',out:['r','Angle of refraction','°'],in:{n1:I_('Index of medium 1','',1,1,2.5,0.01,'n₁'),n2:I_('Index of medium 2','',1.5,1,2.5,0.01,'n₂'),th:I_('Angle of incidence i','°',40,0,89,1,'i')},draw:drawSnell},
 /* Money */
 {id:'si',cat:'Money',name:'Simple interest',dim:2,f:'SI = P*r*t/100',tex:'SI = \\dfrac{P\\,r\\,t}{100}',out:['SI','Interest earned',''],in:{P:I_('Principal','',1000,100,10000,100),r:I_('Rate','%',8,0,20,0.5),t:I_('Years','yr',5,1,30,1)},sweep:'t',draw:drawCustom},
 {id:'profit',cat:'Money',name:'Profit percentage',dim:2,f:'Pp = (S - Cp)/Cp*100',tex:'\\text{Profit\\%} = \\dfrac{S - C}{C}\\times 100',out:['Profit','Profit','%'],in:{Cp:I_('Cost price','',500,100,10000,50,'C'),S:I_('Selling price','',650,100,10000,50)},sweep:'S',draw:drawCustom}
];
SIMS.find(s=>s.id==='wave').cat='Light & waves';SIMS.find(s=>s.id==='newton').cat='Forces & energy';
/* ===== Class 10 and Class 12 board formulas ===== */
const G_=(id,cat,cls,name,f,tex,out,inp,sweep)=>({id,cat,cls,name,dim:2,f,tex,out,in:inp,sweep,draw:drawCustom});
SIMS.push(
 /* Class 10 physics */
 {id:'mirror',cat:'Light & waves',cls:10,name:'Mirror formula',dim:2,f:'v = 1/(1/f - 1/u) + 0/f',tex:'\\dfrac1v + \\dfrac1u = \\dfrac1f',out:['v','Image distance','cm'],in:{u:I_('Object distance','cm',-30,-100,-2,1),f:I_('Focal length (− concave, + convex)','cm',-15,-50,50,1)},draw:(v,r,t)=>drawOptics('mirror',v.u,v.f,t)},
 {id:'magm',cat:'Light & waves',cls:10,name:'Magnification by a mirror',dim:2,f:'m = -(1/(1/f - 1/u))/u + 0/f',tex:'m = -\\dfrac{v}{u} = \\dfrac{h\'}{h}',out:['m','Magnification',''],in:{u:I_('Object distance','cm',-20,-100,-2,1),f:I_('Focal length (− concave, + convex)','cm',-15,-50,50,1)},draw:(v,r,t)=>drawOptics('mirror',v.u,v.f,t)},
 {id:'lens',cat:'Light & waves',cls:10,name:'Lens formula',dim:2,f:'v = 1/(1/f + 1/u) + 0/f',tex:'\\dfrac1v - \\dfrac1u = \\dfrac1f',out:['v','Image distance','cm'],in:{u:I_('Object distance','cm',-30,-100,-2,1),f:I_('Focal length (+ convex, − concave)','cm',15,-50,50,1)},draw:(v,r,t)=>drawOptics('lens',v.u,v.f,t)},
 {id:'magl',cat:'Light & waves',cls:10,name:'Magnification by a lens',dim:2,f:'m = (1/(1/f + 1/u))/u + 0/f',tex:'m = \\dfrac{v}{u} = \\dfrac{h\'}{h}',out:['m','Magnification',''],in:{u:I_('Object distance','cm',-10,-100,-2,1),f:I_('Focal length (+ convex, − concave)','cm',15,-50,50,1)},draw:(v,r,t)=>drawOptics('lens',v.u,v.f,t)},
 {id:'lpow',cat:'Light & waves',cls:10,name:'Power of a lens',dim:2,f:'P = 100/f',tex:'P = \\dfrac{1}{f\\,(\\text{m})} = \\dfrac{100}{f\\,(\\text{cm})}',out:['P','Power','D'],in:{f:I_('Focal length (+ convex, − concave)','cm',25,-100,100,1)},sweep:'f',draw:drawCustom},
 G_('refidx','Light & waves',10,'Refractive index','n = 3/v','n = \\dfrac{c}{v}',['n','Refractive index',''],{v:I_('Speed of light in medium (× 10⁸)','m/s',2,1.2,3,0.05)},'v'),
 {id:'resist',cat:'Electricity',cls:10,name:'Resistance of a wire',dim:2,f:'R = rho*L/A/100',tex:'R = \\rho\\dfrac{L}{A}',out:['R','Resistance','Ω'],in:{rho:I_('Resistivity (× 10⁻⁸)','Ω·m',1.7,1,100,0.1,'ρ'),L:I_('Length','m',20,1,100,1),A:I_('Cross-section area','mm²',0.5,0.1,5,0.1)},draw:drawWire},
 {id:'series',cat:'Electricity',cls:10,name:'Resistors in series',dim:2,f:'R = R1 + R2 + R3',tex:'R_s = R_1 + R_2 + R_3',out:['Rs','Total resistance','Ω'],in:{R1:I_('Resistor 1','Ω',4,1,30,1,'R₁'),R2:I_('Resistor 2','Ω',6,1,30,1,'R₂'),R3:I_('Resistor 3','Ω',2,1,30,1,'R₃')},draw:(v,r,t)=>drawResistors('series',v,r,t)},
 {id:'parallel',cat:'Electricity',cls:10,name:'Resistors in parallel',dim:2,f:'R = 1/(1/R1 + 1/R2 + 1/R3)',tex:'\\dfrac1{R_p} = \\dfrac1{R_1}+\\dfrac1{R_2}+\\dfrac1{R_3}',out:['Rp','Total resistance','Ω'],in:{R1:I_('Resistor 1','Ω',4,1,30,1,'R₁'),R2:I_('Resistor 2','Ω',6,1,30,1,'R₂'),R3:I_('Resistor 3','Ω',12,1,30,1,'R₃')},draw:(v,r,t)=>drawResistors('parallel',v,r,t)},
 {id:'pvi',cat:'Electricity',cls:10,name:'Electric power (P = VI)',dim:2,f:'P = V*I',tex:'P = V\\,I',out:['P','Power','W'],in:{V:I_('Voltage','V',12,1,24,0.5),I:I_('Current','A',2,0.1,5,0.1)},draw:(v,r,t)=>circuit(v.I,v.V,'bulb',r,t)},
 {id:'joule',cat:'Electricity',cls:10,name:'Heating effect of current',dim:2,f:'H = I^2*R*t',tex:'H = I^2 R\\,t',out:['H','Heat produced','J'],in:{I:I_('Current','A',2,0.1,10,0.1),R:I_('Resistance','Ω',10,1,50,1),t:I_('Time','s',60,1,600,1)},draw:(v,r,tt)=>{circuit(v.I,v.I*v.R,'res',v.R,tt);say('Heat in '+nf(v.t,0)+' s: '+nf(r,0)+' J',W/2,26,{c:C.yel,m:1,z:13})}},
 {id:'kwh',cat:'Electricity',cls:10,name:'Electrical energy (kWh)',dim:2,f:'E = P*t/1000',tex:'E\\,(\\text{kWh}) = \\dfrac{P\\,(\\text{W}) \\times t\\,(\\text{h})}{1000}',out:['E','Energy used','kWh'],in:{P:I_('Power','W',1000,10,3000,10),t:I_('Time','h',2,0.5,24,0.5)},sweep:'t',draw:drawCustom},
 G_('charge','Electricity',10,'Electric charge','Q = I*t','Q = I\\,t',['Q','Charge','C'],{I:I_('Current','A',2,0.1,10,0.1),t:I_('Time','s',30,1,300,1)},'t'),
 /* Class 12 physics */
 {id:'coulomb',cat:'Electricity',cls:12,name:"Coulomb's law",dim:2,f:'F = 9*10^9*q1*q2*10^-12/r^2',tex:'F = \\dfrac{1}{4\\pi\\varepsilon_0}\\dfrac{q_1 q_2}{r^2}',out:['F','Force (− means attract)','N'],in:{q1:I_('Charge 1','μC',3,-10,10,0.5,'q₁'),q2:I_('Charge 2','μC',-2,-10,10,0.5,'q₂'),r:I_('Distance','m',0.5,0.1,2,0.05)},draw:drawCharges},
 {id:'efield',cat:'Electricity',cls:12,name:'Electric field of a point charge',dim:2,f:'E = 9*10^9*q*10^-6/r^2',tex:'E = \\dfrac{1}{4\\pi\\varepsilon_0}\\dfrac{q}{r^2}',out:['E','Electric field (− means it points toward the charge)','N/C'],in:{q:I_('Charge','μC',2,-10,10,0.5),r:I_('Distance','m',0.5,0.1,2,0.05)},draw:drawField},
 {id:'cap',cat:'Electricity',cls:12,name:'Parallel plate capacitor',dim:2,f:'C = 8854*A/d',tex:'C = \\dfrac{\\varepsilon_0 A}{d}',out:['C','Capacitance','pF'],in:{A:I_('Plate area','m²',0.2,0.01,1,0.01),d:I_('Plate gap','mm',1,0.1,10,0.1)},draw:drawCap},
 G_('capu','Electricity',12,'Energy in a capacitor','U = 0.5*C*V^2','U = \\tfrac12 CV^2',['U','Stored energy','μJ'],{C:I_('Capacitance','μF',10,1,100,1),V:I_('Voltage','V',12,1,50,1)},'V'),
 {id:'rms',cat:'Electricity',cls:12,name:'RMS value of AC',dim:2,f:'Irms = I0/sqrt(2)',tex:'I_{rms} = \\dfrac{I_0}{\\sqrt2}',out:['Irms','RMS current','A'],in:{I0:I_('Peak current','A',10,1,20,0.5,'I₀'),f:I_('Animation frequency (display only)','Hz',0.5,0.1,2,0.1)},draw:drawAC},
 G_('xl','Electricity',12,'Inductive reactance','XL = 2*pi*f*L','X_L = 2\\pi f L',['XL','Inductive reactance','Ω'],{f:I_('Frequency','Hz',50,10,1000,10),L:I_('Inductance','H',0.1,0.01,1,0.01)},'f'),
 G_('xc','Electricity',12,'Capacitive reactance','XC = 1/(2*pi*f*C*10^-6)','X_C = \\dfrac{1}{2\\pi f C}',['XC','Capacitive reactance','Ω'],{f:I_('Frequency','Hz',50,10,1000,10),C:I_('Capacitance','μF',10,1,100,1)},'f'),
 G_('lc','Electricity',12,'LC resonant frequency','f0 = 1/(2*pi*sqrt(L*C*10^-6))','f_0 = \\dfrac{1}{2\\pi\\sqrt{LC}}',['f₀','Resonant frequency','Hz'],{L:I_('Inductance','H',0.1,0.01,1,0.01),C:I_('Capacitance','μF',10,1,100,1)},'C'),
 {id:'wireb',cat:'Magnetism',cls:12,name:'Field of a straight wire',dim:2,f:'B = 0.2*I/r',tex:'B = \\dfrac{\\mu_0 I}{2\\pi r}',out:['B','Magnetic field','μT'],in:{I:I_('Current','A',10,1,50,1),r:I_('Distance from wire','m',0.05,0.01,0.5,0.01)},draw:drawWireB},
 {id:'cyclo',cat:'Magnetism',cls:12,name:'Proton circling in a magnetic field (v ⊥ B)',dim:2,f:'r = 1.67*10^-27*v*10^6/(1.6*10^-19*B)*100',tex:'r = \\dfrac{mv}{qB}',out:['r','Radius of path (proton)','cm'],in:{v:I_('Speed (× 10⁶)','m/s',1,0.1,10,0.1),B:I_('Magnetic field','T',0.5,0.05,2,0.05)},draw:drawCyclo},
 {id:'emf',cat:'Magnetism',cls:12,name:'Motional EMF',dim:2,f:'e = B*l*v',tex:'\\varepsilon = B\\,l\\,v',out:['ε','Induced EMF','V'],in:{B:I_('Magnetic field','T',0.5,0.1,2,0.05),l:I_('Rod length','m',1,0.1,2,0.05),v:I_('Rod speed','m/s',4,0.5,20,0.5)},draw:drawRails},
 {id:'photo',cat:'Modern physics',cls:12,name:'Photoelectric effect',dim:2,f:'K = max(0.41357*f - W0, 0)',tex:'K_{max} = h\\nu - \\phi_0\\quad (\\text{only if } h\\nu > \\phi_0)',out:['Kmax','Max kinetic energy','eV'],in:{f:I_('Light frequency (× 10¹⁴)','Hz',8,1,15,0.1,'ν'),W0:I_('Work function','eV',2.3,1,6,0.1,'φ')},draw:drawPhoto},
 G_('debroglie','Modern physics',12,'de Broglie wavelength','lam = 6.626*10^-34/(9.11*10^-31*v*10^6)*10^9','\\lambda = \\dfrac{h}{mv}',['λ','Wavelength of an electron','nm'],{v:I_('Speed (× 10⁶)','m/s',1,0.1,10,0.1)},'v'),
 {id:'bohr',cat:'Modern physics',cls:12,name:'Bohr energy levels (hydrogen atom)',dim:2,f:'E = -13.6/n^2',tex:'E_n = -\\dfrac{13.6}{n^2}\\ \\text{eV}',out:['E','Energy of the level','eV'],in:{n:I_('Level','',2,1,6,1)},draw:drawBohr},
 {id:'decay',cat:'Modern physics',cls:12,name:'Radioactive decay (first order)',dim:2,f:'N = N0*exp(-lam*t)',tex:'N = N_0\\,e^{-\\lambda t},\\quad t_{1/2} = \\dfrac{0.693}{\\lambda}',out:['N','Nuclei left (on average)',''],in:{N0:I_('Starting nuclei','',400,100,1000,10,'N₀'),lam:I_('Decay constant','1/s',0.139,0.01,1,0.001,'λ'),t:I_('Time','s',10,0,60,0.5)},draw:(v,r,t)=>drawDecay({fr:x=>Math.exp(-v.lam*x),end:v.t,n0:v.N0,unit:'nuclei',t,dec:0,half:0.693/v.lam,k:v.lam,kn:'λ',note:'Every nucleus has the same chance λ to decay each second, so dN/dt = −λN (first order)'})},
 {id:'halflife',cat:'Modern physics',cls:12,name:'Half-life and decay constant',dim:2,f:'T = 0.693/lam',tex:'t_{1/2} = \\dfrac{\\ln 2}{\\lambda} = \\dfrac{0.693}{\\lambda},\\quad \\tau = \\dfrac{1}{\\lambda}',out:['t½','Half-life','s'],in:{lam:I_('Decay constant','1/s',0.139,0.01,1,0.001,'λ'),N0:I_('Starting nuclei','',400,100,1000,10,'N₀')},draw:(v,r,t)=>drawDecay({fr:x=>Math.exp(-v.lam*x),end:4*r,n0:v.N0,unit:'nuclei',t,dec:0,half:r,k:v.lam,kn:'λ',note:'Half-life is set by λ, a property of the nucleus. It does not depend on how many nuclei there are'})},
 {id:'ydse',cat:'Light & waves',cls:12,name:"Young's double slit",dim:2,f:'b = lam*D/d/1000',tex:'\\beta = \\dfrac{\\lambda D}{d}',out:['β','Fringe width','mm'],in:{lam:I_('Wavelength','nm',550,400,700,5,'λ'),D:I_('Slit to screen','m',1,0.5,3,0.1),d:I_('Slit gap','mm',0.5,0.1,2,0.05)},draw:drawFringes},
 {id:'lensmaker',cat:'Light & waves',cls:12,name:"Lens maker's formula",dim:2,f:'f = 1/((n-1)*(1/R1 - 1/R2)) + 0/R1 + 0/R2',tex:'\\dfrac1f = (n-1)\\left(\\dfrac1{R_1}-\\dfrac1{R_2}\\right)',out:['f','Focal length (− = diverging)','cm'],in:{n:I_('Refractive index of the lens (in air)','',1.5,1.2,2,0.01),R1:I_('Radius 1 (sign convention)','cm',20,-100,100,1,'R₁'),R2:I_('Radius 2 (sign convention)','cm',-20,-100,100,1,'R₂')},sweep:'n',draw:drawCustom},
 G_('prism','Light & waves',12,'Prism refractive index','n = sin((A + D)*pi/360)/sin(A*pi/360)','n = \\dfrac{\\sin\\frac{A+\\delta_m}{2}}{\\sin\\frac{A}{2}}',['n','Refractive index',''],{A:I_('Prism angle','°',60,30,90,1),D:I_('Minimum deviation','°',38,10,60,1,'δm')},'D'),
 /* Class 12 chemistry */
 {id:'order1',cat:'Chemistry',cls:12,name:'First-order reaction',dim:2,f:'A = A0*exp(-k*t)',tex:'[R] = [R]_0\\,e^{-kt} \\;\\Leftrightarrow\\; k = \\dfrac{2.303}{t}\\log\\dfrac{[R]_0}{[R]}',out:['[R]','Concentration left','mol/L'],in:{A0:I_('Starting concentration','mol/L',1,0.1,2,0.1,'[R]₀'),k:I_('Rate constant (set by the reaction and temperature)','1/s',0.1,0.01,1,0.01),t:I_('Time','s',10,0,60,0.5)},draw:(v,r,t)=>drawDecay({fr:x=>Math.exp(-v.k*x),end:v.t,n0:v.A0,unit:'mol/L',t,dec:3,half:0.693/v.k,k:v.k,kn:'k',note:'Rate = k[R]: as [R] falls the reaction slows, so the curve flattens'})},
 {id:'half1',cat:'Chemistry',cls:12,name:'Half-life (first order)',dim:2,f:'t = 0.693/k',tex:'t_{1/2} = \\dfrac{0.693}{k}',out:['t½','Half-life','s'],in:{k:I_('Rate constant k of the reaction','1/s',0.1,0.01,1,0.01),A0:I_('Starting concentration','mol/L',1,0.1,2,0.1,'[R]₀')},draw:(v,r,t)=>drawDecay({fr:x=>Math.exp(-v.k*x),end:4*r,n0:v.A0,unit:'mol/L',t,dec:3,half:r,k:v.k,kn:'k',note:'t½ depends only on k, not on [R]₀. k is measured for each reaction at a given temperature'})},
 {id:'arrh2',cat:'Chemistry',cls:12,name:'Arrhenius equation (two temperatures)',dim:2,f:'k2 = k1*10^(Ea*1000/(2.303*8.314)*(1/T1 - 1/T2))',tex:'\\log\\dfrac{k_2}{k_1} = \\dfrac{E_a}{2.303R}\\left(\\dfrac{1}{T_1}-\\dfrac{1}{T_2}\\right)',out:['k₂','Rate constant at T₂','1/s'],in:{k1:I_('Rate constant at T₁','1/s',0.01,0.0001,10,0.0001,'k₁'),Ea:I_('Activation energy','kJ/mol',50,10,200,1,'Eₐ'),T1:I_('Temperature 1','K',300,250,600,5,'T₁'),T2:I_('Temperature 2','K',310,250,600,5,'T₂')},sweep:'T2',draw:drawCustom},
 {id:'arrh',cat:'Chemistry',cls:12,name:'Arrhenius equation',dim:2,f:'k = A*10^13*exp(-Ea*1000/(8.314*T))',tex:'k = A\\,e^{-E_a/RT}',out:['k','Rate constant','1/s'],in:{Ea:I_('Activation energy','kJ/mol',75,20,200,1,'Ea'),T:I_('Temperature','K',300,250,600,5),A:I_('Pre-exponential factor A (× 10¹³), set by the reaction','1/s',1,0.001,100,0.001)},sweep:'T',draw:drawCustom},
 {id:'nernst',cat:'Chemistry',cls:12,name:'Nernst equation',dim:2,f:'E = E0 - 0.0591/n*log10(Q)',tex:'E_{cell} = E^\\circ_{cell} - \\dfrac{0.0591}{n}\\log Q\\ \\ (298\\ \\text{K})',out:['E','Cell potential at 298 K','V'],in:{E0:I_('Standard potential','V',1.1,-1,3,0.01,'E°'),n:I_('Electrons moved','',2,1,4,1),Q:I_('Reaction quotient','',1,0.01,100,0.01)},sweep:'Q',draw:drawCustom},
 {id:'gibbs',cat:'Chemistry',cls:12,name:'Gibbs energy of a cell',dim:2,f:'G = -n*96485*E/1000',tex:'\\Delta G^\\circ = -nFE^\\circ',out:['ΔG°','Standard Gibbs energy (per mole of reaction)','kJ/mol'],in:{n:I_('Electrons moved','',2,1,4,1),E:I_('Standard cell potential E°','V',1.1,-1,3,0.01,'E°')},sweep:'E',draw:drawCustom},
 G_('faraday','Chemistry',12,"Faraday's law of electrolysis",'m = M*I*t/(n*96485)','m = \\dfrac{M\\,I\\,t}{nF}',['m','Mass deposited','g'],{M:I_('Molar mass','g/mol',63.5,1,200,0.5),I:I_('Current','A',2,0.1,10,0.1),t:I_('Time','s',3600,60,7200,60),n:I_('Charge on ion','',2,1,4,1)},'t'),
 G_('molcond','Chemistry',12,'Molar conductivity','L = k*1000/M','\\Lambda_m = \\dfrac{\\kappa \\times 1000}{M}',['Λm','Molar conductivity','S cm²/mol'],{k:I_('Conductivity','S/cm',0.0129,0.0001,0.1,0.0001,'κ'),M:I_('Molarity','mol/L',0.1,0.01,1,0.01)},'M'),
 {id:'raoult',cat:'Chemistry',cls:12,name:"Raoult's law",dim:2,f:'p = x*P0',tex:'p_1 = x_1\\,p_1^\\circ',out:['p','Vapour pressure','kPa'],in:{x:I_('Mole fraction of the component (solvent)','',0.8,0,1,0.01,'x₁'),P0:I_('Vapour pressure of the pure component','kPa',3.17,0.5,100,0.01,'p₁°')},sweep:'x',draw:drawCustom},
 G_('molal','Chemistry',12,'Molality','m = n/kg','m = \\dfrac{n_{solute}}{\\text{kg of solvent}}',['m','Molality','mol/kg'],{n:I_('Solute','mol',1,0.1,5,0.1),kg:I_('Solvent','kg',0.5,0.1,5,0.1)},'n'),
 {id:'dtb',cat:'Chemistry',cls:12,name:'Elevation of boiling point',dim:2,f:'dT = i*Kb*m',tex:'\\Delta T_b = i\\,K_b\\,m',out:['ΔTb','Boiling point rise','K'],in:{Kb:I_('Ebullioscopic constant','K kg/mol',0.52,0.1,5,0.01,'Kb'),m:I_('Molality','mol/kg',1,0,5,0.1),i:I_("van 't Hoff factor i (NaCl ≈ 2)",'',1,0.5,4,0.1,'i')},sweep:'m',draw:drawCustom},
 {id:'dtf',cat:'Chemistry',cls:12,name:'Depression of freezing point',dim:2,f:'dT = i*Kf*m',tex:'\\Delta T_f = i\\,K_f\\,m',out:['ΔTf','Freezing point drop','K'],in:{Kf:I_('Cryoscopic constant','K kg/mol',1.86,0.1,40,0.01,'Kf'),m:I_('Molality','mol/kg',1,0,5,0.1),i:I_("van 't Hoff factor i (NaCl ≈ 2)",'',1,0.5,4,0.1,'i')},sweep:'m',draw:drawCustom},
 {id:'osmo',cat:'Chemistry',cls:12,name:'Osmotic pressure',dim:2,f:'p = i*C*0.0821*T',tex:'\\pi = i\\,C\\,R\\,T\\quad (R = 0.0821\\ \\text{L atm mol}^{-1}\\text{K}^{-1})',out:['π','Osmotic pressure','atm'],in:{C:I_('Concentration','mol/L',0.1,0.01,2,0.01),T:I_('Temperature','K',300,250,400,1),i:I_("van 't Hoff factor i (NaCl ≈ 2)",'',1,0.5,4,0.1,'i')},sweep:'C',draw:drawCustom},
 {id:'cell',cat:'Chemistry',cls:12,name:'Density of a unit cell',dim:2,f:'rho = Z*M/((a*10^-10)^3*6.022*10^23)',tex:'\\rho = \\dfrac{Z\\,M}{a^3 N_A}',out:['ρ','Density','g/cm³'],in:{Z:I_('Atoms per unit cell (sc 1, bcc 2, fcc 4)','',4,1,4,1),M:I_('Molar mass','g/mol',63.5,1,200,0.5),a:I_('Edge length','pm',361,100,600,1)},sweep:'a',draw:drawCustom}
);
for(const id of['ohm','power','snell','ph'])SIMS.find(s=>s.id===id).cls=10;
for(const id of['molar','emc'])SIMS.find(s=>s.id===id).cls=12;
/* ===== Class 11 board formulas ===== */
SIMS.push(
 /* Class 11 physics: motion */
 {id:'kin1',cat:'Motion',cls:11,name:'First equation of motion',dim:2,f:'v = u + a*t',tex:'v = u + a\\,t',out:['v','Final velocity','m/s'],in:{u:I_('Initial velocity','m/s',5,0,30,0.5),a:I_('Acceleration (− = retardation)','m/s²',2,-5,10,0.1),t:I_('Time','s',5,0.5,20,0.5)},draw:(v,r,tt)=>drawKin(v.u,v.a,v.t,tt)},
 {id:'kin2',cat:'Motion',cls:11,name:'Second equation of motion',dim:2,f:'s = u*t + 0.5*a*t^2',tex:'s = u\\,t + \\tfrac12 a t^2',out:['s','Displacement','m'],in:{u:I_('Initial velocity','m/s',5,0,30,0.5),a:I_('Acceleration (− = retardation)','m/s²',2,-5,10,0.1),t:I_('Time','s',5,0.5,20,0.5)},draw:(v,r,tt)=>drawKin(v.u,v.a,v.t,tt)},
 {id:'kin3',cat:'Motion',cls:11,name:'Third equation of motion',dim:2,f:'v = sqrt(u^2 + 2*a*s)',tex:'v^2 = u^2 + 2as',out:['v','Final velocity','m/s'],in:{u:I_('Initial velocity','m/s',5,0,30,0.5),a:I_('Acceleration','m/s²',2,0.1,10,0.1),s:I_('Displacement','m',50,1,200,1)},draw:(v,r,tt)=>drawKin(v.u,v.a,(r-v.u)/v.a,tt)},
 {id:'projh',cat:'Motion',cls:11,name:'Projectile maximum height',dim:2,f:'H = v^2*(sin(th*pi/180))^2/(2*g)',tex:'H = \\dfrac{v^2 \\sin^2\\theta}{2g}',out:['H','Maximum height','m'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:(v,r,t)=>drawProj(v,v.v**2*Math.sin(2*v.th*Math.PI/180)/v.g,t)},
 {id:'projt',cat:'Motion',cls:11,name:'Projectile time of flight',dim:2,f:'T = 2*v*sin(th*pi/180)/g',tex:'T = \\dfrac{2v\\sin\\theta}{g}',out:['T','Time in the air','s'],in:{v:I_('Launch speed','m/s',20,2,40,0.5),th:I_('Angle','°',45,5,85,1,'θ'),g:I_('Gravity','m/s²',9.8,1,25,0.1)},draw:(v,r,t)=>drawProj(v,v.v**2*Math.sin(2*v.th*Math.PI/180)/v.g,t)},
 {id:'centrip',cat:'Motion',cls:11,name:'Centripetal acceleration',dim:2,f:'a = v^2/r',tex:'a_c = \\dfrac{v^2}{r}',out:['a','Acceleration toward the centre','m/s²'],in:{v:I_('Speed','m/s',10,1,40,0.5),r:I_('Radius','m',20,1,50,1)},draw:drawCircular},
 {id:'shm',cat:'Motion',cls:11,name:'Period of a spring (SHM)',dim:2,f:'T = 2*pi*sqrt(m/k)',tex:'T = 2\\pi\\sqrt{m/k}',out:['T','Period','s'],in:{m:I_('Mass','kg',1,0.1,10,0.1),k:I_('Spring stiffness','N/m',40,5,200,5)},draw:drawSHM},
 /* Class 11 physics: forces, rotation, gravitation */
 {id:'friction',cat:'Forces & energy',cls:11,name:'Kinetic (sliding) friction on a level floor',dim:2,f:'f = mu*m*9.8',tex:'f_k = \\mu_k N = \\mu_k\\, m g',out:['fₖ','Sliding friction force','N'],in:{mu:I_('Coefficient of kinetic friction','',0.4,0.05,1,0.01,'μₖ'),m:I_('Mass','kg',10,1,50,1)},draw:drawFriction},
 G_('torque','Forces & energy',11,'Torque','tau = r*F*sin(th*pi/180)','\\tau = r F \\sin\\theta',['τ','Torque','N·m'],{r:I_('Lever arm','m',0.5,0.1,2,0.05),F:I_('Force','N',20,1,100,1),th:I_('Angle','°',90,0,180,1,'θ')},'th'),
 G_('angmom','Forces & energy',11,'Angular momentum','L = I*w','L = I\\,\\omega',['L','Angular momentum','kg·m²/s'],{I:I_('Moment of inertia','kg·m²',2,0.1,10,0.1),w:I_('Angular speed','rad/s',5,0.5,20,0.5,'ω')},'w'),
 G_('rotke','Forces & energy',11,'Rotational kinetic energy','K = 0.5*I*w^2','K = \\tfrac12 I \\omega^2',['K','Rotational energy','J'],{I:I_('Moment of inertia','kg·m²',2,0.1,10,0.1),w:I_('Angular speed','rad/s',5,0.5,20,0.5,'ω')},'w'),
 {id:'escape',cat:'Forces & energy',cls:11,name:'Escape velocity',dim:2,f:'v = sqrt(2*6.674*10^-11*M*10^24/(R*10^6))/1000',tex:'v_e = \\sqrt{\\dfrac{2GM}{R}}',out:['vₑ','Escape speed','km/s'],in:{M:I_('Planet mass (× 10²⁴)','kg',5.97,0.1,2000,0.01),R:I_('Planet radius (× 1000)','km',6.371,1,80,0.01)},draw:(v,r,t)=>drawOrbit(v,r,t,1)},
 {id:'orbital',cat:'Forces & energy',cls:11,name:'Orbital velocity',dim:2,f:'v = sqrt(6.674*10^-11*M*10^24/((R*1000 + h)*1000))/1000',tex:'v_o = \\sqrt{\\dfrac{GM}{R+h}}',out:['vₒ','Orbit speed','km/s'],in:{M:I_('Planet mass (× 10²⁴)','kg',5.97,0.1,2000,0.01),R:I_('Planet radius (× 1000 km)','km',6.371,2,80,0.01),h:I_('Height above the surface','km',400,100,40000,10)},draw:(v,r,t)=>drawOrbit({r:(v.R*1000+v.h)/1000},r,t,0)},
 G_('gh','Forces & energy',11,'Gravity at a height','gh = 9.8*(6371/(6371 + h))^2','g_h = g\\left(\\dfrac{R}{R+h}\\right)^2',['gₕ','Gravity there','m/s²'],{h:I_('Height above Earth','km',400,0,10000,10)},'h'),
 /* Class 11 physics: matter and heat */
 {id:'young',cat:'Heat & matter',cls:11,name:"Young's modulus",dim:2,f:'Y = F*L/(A*dL)',tex:'Y = \\dfrac{F\\,L}{A\\,\\Delta L}',out:['Y','Young\'s modulus','GPa'],in:{F:I_('Force','N',100,10,5000,10),L:I_('Length','m',2,0.1,5,0.1),A:I_('Area','mm²',1,0.1,10,0.1),dL:I_('Stretch','mm',1,0.1,20,0.1,'ΔL')},sweep:'dL',draw:drawCustom},
 {id:'depth',cat:'Heat & matter',cls:11,name:'Pressure at a depth',dim:2,f:'P = 101.3 + rho*9.8*h/1000',tex:'P = P_0 + \\rho g h',out:['P','Pressure at depth h','kPa'],in:{rho:I_('Liquid density (water 1000, sea 1025, mercury 13600)','kg/m³',1025,500,13600,5,'ρ'),h:I_('Depth','m',10,0,100,0.5)},draw:drawDepth},
 {id:'stokes',cat:'Heat & matter',cls:11,name:'Terminal velocity (Stokes)',dim:2,f:'v = 2*(r/1000)^2*(rho - sig)*9.8/(9*eta)*100',tex:'v_t = \\dfrac{2r^2(\\rho-\\sigma)g}{9\\eta}',out:['vₜ','Terminal speed','cm/s'],in:{r:I_('Ball radius','mm',1,0.1,5,0.1),rho:I_('Ball density','kg/m³',7800,2100,12000,100,'ρ'),sig:I_('Liquid density','kg/m³',1260,500,2000,10,'σ'),eta:I_('Viscosity','Pa·s',1.5,0.1,10,0.1,'η')},draw:drawStokes},
 G_('heat','Heat & matter',11,'Heat needed (Q = mcΔT)','Q = m*c*dT','Q = m\\,c\\,\\Delta T',['Q','Heat','J'],{m:I_('Mass','kg',2,0.1,10,0.1),c:I_('Specific heat','J/kg·K',4186,100,5000,10),dT:I_('Temperature rise','K',10,1,100,1,'ΔT')},'dT'),
 G_('expand','Heat & matter',11,'Thermal expansion','dL = L*alpha*dT/1000','\\Delta L = L\\,\\alpha\\,\\Delta T',['ΔL','Increase in length','mm'],{L:I_('Length','m',10,1,100,1),alpha:I_('Expansion coefficient (× 10⁻⁶)','1/K',12,1,30,0.5,'α'),dT:I_('Temperature rise','K',50,1,200,1,'ΔT')},'dT'),
 {id:'carnot',cat:'Heat & matter',cls:11,name:'Carnot engine efficiency',dim:2,f:'eta = (1 - T2/T1)*100',tex:'\\eta = \\left(1 - \\dfrac{T_2}{T_1}\\right)\\times 100\\%',out:['η','Efficiency','%'],in:{T1:I_('Source (hot) temperature','K',500,400,1500,10,'T₁'),T2:I_('Sink (cold) temperature','K',300,100,390,10,'T₂')},sweep:'T1',draw:drawCustom},
 {id:'krms',cat:'Heat & matter',cls:11,name:'RMS speed of gas molecules',dim:2,f:'v = sqrt(3*8.314*T/(M/1000))',tex:'v_{rms} = \\sqrt{\\dfrac{3RT}{M}}',out:['vᵣₘₛ','RMS speed','m/s'],in:{T:I_('Temperature','K',300,100,1000,5),M:I_('Molar mass','g/mol',28,2,200,1)},draw:(v,r,t)=>gas({N:40,spd:Math.min(4,r/517),wf:.7,P:101.3,heat:(v.T-100)/900,t,label:'Molecules move at about '+nf(r,0)+' m/s'})},
 /* Class 11 physics: waves */
 G_('sound','Light & waves',11,'Speed of sound (Laplace)','v = sqrt(gam*P*1000/rho)','v = \\sqrt{\\dfrac{\\gamma P}{\\rho}}',['v','Speed of sound','m/s'],{gam:I_('Gamma (Cp/Cv)','',1.4,1,1.67,0.01,'γ'),P:I_('Pressure','kPa',101.3,50,200,0.1),rho:I_('Density','kg/m³',1.2,0.1,3,0.05,'ρ')},'rho'),
 {id:'doppler',cat:'Light & waves',cls:11,name:'Doppler effect',dim:2,f:'fo = f*vw/(vw - vs)',tex:"f' = f\\,\\dfrac{v}{v - v_s}",out:["f'",'Frequency heard in front','Hz'],in:{f:I_('Source frequency','Hz',500,100,1000,10),vs:I_('Source speed (towards the listener)','m/s',50,0,250,5),vw:I_('Speed of sound','m/s',343,300,360,1,'v')},draw:drawDoppler},
 G_('beats','Light & waves',11,'Beat frequency','fb = abs(f1 - f2)','f_b = |f_1 - f_2|',['Δf','Beats per second','Hz'],{f1:I_('Frequency 1','Hz',256,200,300,1,'f₁'),f2:I_('Frequency 2','Hz',260,200,300,1,'f₂')},'f2'),
 {id:'string',cat:'Light & waves',cls:11,name:'Vibrating string',dim:2,f:'f = 1/(2*L)*sqrt(T/(mu/1000))',tex:'\\nu = \\dfrac{1}{2L}\\sqrt{\\dfrac{T}{\\mu}}',out:['f','Fundamental frequency','Hz'],in:{L:I_('String length','m',0.5,0.1,2,0.01),T:I_('Tension','N',100,1,500,1),mu:I_('Mass per length','g/m',1,0.1,10,0.1,'μ')},sweep:'L',draw:drawCustom},
 /* Class 11 chemistry */
 G_('avog','Chemistry',11,'Number of particles','N = n*6.022*10^23','N = n\\,N_A',['N','Number of particles',''],{n:I_('Amount','mol',2,0.1,10,0.1)},'n'),
 {id:'masspct',cat:'Chemistry',cls:11,name:'Mass percent',dim:2,f:'w = ms/(ms + mw)*100',tex:'w = \\dfrac{m_{solute}}{m_{solute} + m_{solvent}}\\times 100',out:['w','Mass percent','%'],in:{ms:I_('Mass of solute','g',20,1,200,1),mw:I_('Mass of solvent','g',80,1,500,1)},sweep:'ms',draw:drawCustom},
 G_('molfrac','Chemistry',11,'Mole fraction','x = nA/(nA + nB)','x_A = \\dfrac{n_A}{n_A + n_B}',['xA','Mole fraction of A',''],{nA:I_('Moles of A','mol',1,0.1,10,0.1,'nA'),nB:I_('Moles of B','mol',3,0.1,10,0.1,'nB')},'nA'),
 {id:'dilution',cat:'Chemistry',cls:11,name:'Dilution (M₁V₁ = M₂V₂)',dim:2,f:'M2 = M1*V1/V2',tex:'M_1V_1 = M_2V_2',out:['M₂','New molarity','mol/L'],in:{M1:I_('Start molarity','mol/L',2,0.1,5,0.1,'M₁'),V1:I_('Start volume','L',0.5,0.1,2,0.05,'V₁'),V2:I_('Final volume','L',1,0.1,2,0.05,'V₂')},draw:(v,r,t)=>beaker({dots:Math.min(160,Math.round(v.M1*v.V1*40)),level:v.V2/2.2,alpha:Math.min(1,r/5),t,note:'Adding water spreads the same solute out.',side:nf(v.V2,2)+' L'})},
 G_('photonE','Chemistry',11,'Energy of a photon','E = 1240/lam','E = h\\nu = \\dfrac{hc}{\\lambda}',['E','Photon energy','eV'],{lam:I_('Wavelength','nm',500,100,1000,5,'λ')},'lam'),
 {id:'rydberg',cat:'Chemistry',cls:11,name:'Hydrogen spectrum (Rydberg)',dim:2,f:'lam = 1/(1.097*10^7*(1/n1^2 - 1/(n1 + d)^2))*10^9',tex:'\\dfrac1\\lambda = R_H\\left(\\dfrac{1}{n_1^2} - \\dfrac{1}{n_2^2}\\right)',out:['λ','Wavelength of the line','nm'],in:{n1:I_('Lower level','',2,1,5,1,'n₁'),d:I_('Levels above n₁ (n₂ − n₁)','',1,1,5,1,'n₂−n₁')},draw:(v,r,t)=>drawSpectrum({n1:v.n1,n2:v.n1+v.d},r,t)},
 {id:'bohrr',cat:'Chemistry',cls:11,name:'Radius of a Bohr orbit',dim:2,f:'r = 52.9*n^2/Z',tex:'r_n = 52.9\\,\\dfrac{n^2}{Z}\\ \\text{pm}',out:['r','Orbit radius','pm'],in:{n:I_('Level','',1,1,6,1),Z:I_('Atomic number (one-electron ion: H, He⁺, Li²⁺…)','',1,1,5,1)},sweep:'n',draw:drawCustom},
 G_('heisen','Chemistry',11,'Heisenberg uncertainty','dv = 6.626*10^-34/(4*pi*9.11*10^-31*dx*10^-9)','\\Delta x\\,\\Delta p \\ge \\dfrac{h}{4\\pi}',['Δv','Least speed uncertainty (electron)','m/s'],{dx:I_('Position uncertainty','nm',1,0.01,10,0.01,'Δx')},'dx'),
 {id:'gaylussac',cat:'Chemistry',cls:11,name:"Gay-Lussac's law",dim:2,f:'P2 = P1*T2/T1',tex:'\\dfrac{P_1}{T_1} = \\dfrac{P_2}{T_2}',out:['P₂','New pressure','kPa'],in:{P1:I_('Start pressure','kPa',100,50,300,5,'P₁'),T1:I_('Start temperature','K',300,150,600,5,'T₁'),T2:I_('New temperature','K',450,150,600,5,'T₂')},draw:drawGay},
 G_('dalton','Chemistry',11,"Dalton's law of partial pressure",'pA = nA/(nA + nB)*P','p_A = x_A\\,P_{total}',['pA','Partial pressure of A','kPa'],{nA:I_('Moles of gas A','mol',1,0.1,10,0.1,'nA'),nB:I_('Moles of gas B','mol',3,0.1,10,0.1,'nB'),P:I_('Total pressure','kPa',100,10,500,5)},'nA'),
 G_('graham','Chemistry',11,"Graham's law of diffusion",'ratio = sqrt(M2/M1)','\\dfrac{r_1}{r_2} = \\sqrt{\\dfrac{M_2}{M_1}}',['r₁/r₂','Gas 1 is this many times faster',''],{M1:I_('Molar mass of gas 1','g/mol',2,1,200,1,'M₁'),M2:I_('Molar mass of gas 2','g/mol',32,1,200,1,'M₂')},'M2'),
 G_('firstlaw','Chemistry',11,'First law of thermodynamics','dU = q + w','\\Delta U = q + w',['ΔU','Change in internal energy','J'],{q:I_('Heat added','J',500,-1000,1000,10),w:I_('Work done on the system','J',-200,-1000,1000,10)},'q'),
 G_('enthalpy','Chemistry',11,'Enthalpy and internal energy','dH = dU + dn*8.314*T/1000','\\Delta H = \\Delta U + \\Delta n_g RT',['ΔH','Enthalpy change','kJ/mol'],{dU:I_('Internal energy change','kJ/mol',-100,-500,500,1,'ΔU'),dn:I_('Change in gas moles','mol',1,-3,3,1,'Δn'),T:I_('Temperature','K',298,200,1000,1)},'T'),
 G_('gibbs2','Chemistry',11,'Gibbs free energy','dG = dH - T*dS/1000','\\Delta G = \\Delta H - T\\Delta S',['ΔG','Free energy change (− means it happens)','kJ/mol'],{dH:I_('Enthalpy change','kJ/mol',-50,-300,300,1,'ΔH'),T:I_('Temperature','K',298,100,1500,1),dS:I_('Entropy change','J/mol·K',-100,-300,300,1,'ΔS')},'T'),
 {id:'kpkc',cat:'Chemistry',cls:11,name:'Kp and Kc',dim:2,f:'Kp = Kc*(0.0831*T)^dn',tex:'K_p = K_c\\,(RT)^{\\Delta n_g}\\quad (R = 0.0831\\ \\text{L bar mol}^{-1}\\text{K}^{-1})',out:['Kp','Kp',''],in:{Kc:I_('Kc','',2,0.1,10,0.1,'Kc'),T:I_('Temperature','K',500,200,1000,5),dn:I_('Δn_g (gas moles of products − reactants)','',1,-2,2,1,'Δn_g')},sweep:'T',draw:drawCustom},
 {id:'phH',cat:'Chemistry',cls:11,name:'pH from [H⁺]',dim:2,f:'pH = n - log10(c)',tex:'\\mathrm{pH} = -\\log[\\mathrm{H^+}]',out:['pH','pH value',''],in:{c:I_('[H⁺] number part','',1,1,9.9,0.1),n:I_('[H⁺] power (× 10⁻ⁿ)','',3,0,14,1)},draw:drawPH},
 {id:'ostwald',cat:'Chemistry',cls:11,name:'Ostwald dilution law',dim:2,f:'alpha = sqrt(Ka*10^-5/C)',tex:'\\alpha = \\sqrt{\\dfrac{K_a}{C}}',out:['α','Degree of ionisation (valid when α ≪ 1)',''],in:{Ka:I_('Ka (× 10⁻⁵)','',1.8,0.1,10,0.1),C:I_('Concentration','mol/L',0.1,0.01,1,0.001)},sweep:'C',draw:drawCustom},
 {id:'bondorder',cat:'Chemistry',cls:11,name:'Bond order',dim:2,f:'BO = max(Nb - Na, 0)/2',tex:'\\text{Bond order} = \\dfrac{N_b - N_a}{2}',out:['BO','Bond order (0 means no stable molecule)',''],in:{Nb:I_('Bonding electrons','',10,0,10,1,'N_b'),Na:I_('Antibonding electrons','',4,0,10,1,'N_a')},sweep:'Nb',draw:drawCustom}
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
 {id:'collide',cat:'Forces & energy',cls:9,name:'Conservation of momentum',dim:2,f:'V = (m1*u1 + m2*u2)/(m1 + m2)',tex:'m_1u_1 + m_2u_2 = (m_1+m_2)V',out:['V','Common velocity after sticking (+ = right)','m/s'],in:{m1:I_('Mass 1','kg',4,0.5,20,0.5,'m₁'),u1:I_('Velocity of mass 1 (+ right, − left)','m/s',6,-10,10,0.5,'u₁'),m2:I_('Mass 2','kg',2,0.5,20,0.5,'m₂'),u2:I_('Velocity of mass 2 (+ right, − left)','m/s',0,-10,10,0.5,'u₂')},draw:drawCollide},
 {id:'recoil',cat:'Forces & energy',cls:9,name:'Recoil of a gun',dim:2,f:'V = m/1000*u/M',tex:'m u + M V = 0 \\;\\Rightarrow\\; |V| = \\dfrac{m u}{M}',out:['V','Gun recoil speed (opposite to the bullet)','m/s'],in:{m:I_('Bullet mass','g',20,1,100,1),u:I_('Bullet speed','m/s',300,50,1000,10),M:I_('Gun mass','kg',3,0.5,10,0.1)},sweep:'u',draw:drawCustom},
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
 {id:'neutrons',cat:'Chemistry',cls:9,name:'Number of neutrons',dim:2,f:'N = (A - Z)/sign(sign(A - Z) + 1)',tex:'N = A - Z',out:['N','Neutrons (A must be at least Z)',''],in:{A:I_('Mass number','',12,1,60,1),Z:I_('Atomic number','',6,1,30,1)},draw:drawNucleus},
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
 {id:'quake',cat:'Geophone',name:'Distance from P and S waves',dim:2,f:'d = dt*Vp*Vs/(Vp - Vs)',tex:'d = \\Delta t\\,\\dfrac{V_p V_s}{V_p - V_s}',out:['d','Distance to the source','km'],in:{dt:I_('S minus P arrival time','s',10,0.5,60,0.5,'Δt'),Vp:I_('P-wave speed','km/s',6,5,9,0.1,'Vp'),Vs:I_('S-wave speed','km/s',3.5,1,4.5,0.1,'Vs')},draw:drawQuake},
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
 {id:'bore',cat:'Inclinometer',name:'Borehole inclinometer displacement',dim:2,f:'D = n*L*sin(th*pi/180)*1000',tex:'D = \\sum_{i=1}^{n} L\\,\\Delta(\\sin\\theta_i) \\approx n\\,L\\sin\\Delta\\theta',out:['D','Sideways movement at the top','mm'],in:{L:I_('Probe gauge length','m',0.5,0.25,2,0.05),th:I_('Tilt change per interval since the first survey','°',2,0,10,0.1,'Δθ'),n:I_('Readings above the slip surface','',10,1,30,1)},draw:drawBore}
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
 {id:'sgdr',cat:'Strain gauge',name:'Gauge factor (ΔR = R·GF·ε)',dim:2,f:'dR = R*GF*eps*10^-6',tex:'\\Delta R = R\\cdot GF\\cdot\\varepsilon',out:['ΔR','Change in resistance','Ω'],in:{R:I_('Gauge resistance','Ω',350,100,1000,1),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawStrain({eps:v.eps,nu:.3,t,title:nf(v.eps,0)+' µε changes '+nf(v.R,0)+' Ω by '+nf(r,3)+' Ω',lines:[['Foil grid gets '+(v.eps>=0?'longer and thinner':'shorter and fatter'),C.mute],['so its resistance goes '+(v.eps>=0?'up':'down'),C.mute],['R now: '+nf(v.R+r,3)+' Ω',C.yel]]})},
 {id:'sgstress',cat:'Strain gauge',name:'Strain from load (ε = F/AE)',dim:2,f:'eps = F*10^6/(A*E)',tex:'\\varepsilon = \\dfrac{\\sigma}{E} = \\dfrac{F}{A\\,E}',out:['ε','Strain','µε'],in:{F:I_('Force','kN',10,0.1,100,0.1),A:I_('Cross-section area','mm²',100,1,1000,1),E:I_("Young's modulus (steel 200)",'GPa',200,1,400,1)},draw:(v,r,t)=>drawStrain({eps:r,nu:.3,t,title:'Stress '+nf(v.F*1000/v.A,1)+' MPa makes '+nf(r,1)+' µε',lines:[['σ = F/A = '+nf(v.F*1000/v.A,1)+' MPa',C.ink],['ε = σ/E',C.mute]]})},
 {id:'poisson',cat:'Strain gauge',name:"Poisson's ratio (sideways strain)",dim:2,f:'et = -nu*eps',tex:'\\varepsilon_t = -\\nu\\,\\varepsilon_a',out:['εₜ','Sideways strain','µε'],in:{nu:I_("Poisson's ratio",'',0.3,0,0.5,0.01,'ν'),eps:I_('Lengthwise strain','µε',1000,-3000,3000,10,'εₐ')},draw:(v,r,t)=>drawStrain({eps:v.eps,nu:v.nu,poisson:true,t,title:'Stretch '+nf(v.eps,0)+' µε lengthwise, '+nf(r,0)+' µε sideways',lines:[['Pull it longer, it gets thinner',C.mute],['Dashed: original shape',C.mute]]})},
 {id:'qbridge',cat:'Strain gauge',name:'Quarter-bridge output',dim:2,f:'Vo = Vex*GF*eps*10^-6/4/(1 + GF*eps*10^-6/2)*1000',tex:'V_o = \\dfrac{V_{ex}}{4}\\cdot\\dfrac{GF\\,\\varepsilon}{1 + GF\\,\\varepsilon/2}',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{3:1},Vex:v.Vex,Vo:r,t,title:'One active gauge: '+nf(r,3)+' mV'})},
 {id:'hbridge',cat:'Strain gauge',name:'Half-bridge output (two active gauges, +ε and −ε)',dim:2,f:'Vo = Vex*GF*eps*10^-6/2*1000',tex:'V_o = \\dfrac{V_{ex}\\,GF\\,\\varepsilon}{2}',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Two active gauges (+ε and −ε): '+nf(r,3)+' mV'})},
 {id:'fbridge',cat:'Strain gauge',name:'Full-bridge output (four active gauges, ±ε)',dim:2,f:'Vo = Vex*GF*eps*10^-6*1000',tex:'V_o = V_{ex}\\,GF\\,\\varepsilon',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),GF:I_('Gauge factor','',2,1,4,0.01),eps:I_('Strain','µε',1000,-3000,3000,10,'ε')},draw:(v,r,t)=>drawBridge({act:{1:1,2:-1,3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Four active gauges: '+nf(r,3)+' mV (4× a quarter bridge)'})},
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
 {id:'gangle',cat:'Gyroscope',name:'Angle from rate (integration)',dim:2,f:'th = mod(th0 + W*t, 360)',tex:'\\theta = \\left(\\theta_0 + \\int \\Omega\\,dt\\right) \\bmod 360^\\circ',out:['θ','Heading','°'],in:{th0:I_('Start heading','°',0,0,360,1,'θ₀'),W:I_('Rotation rate','°/s',30,-180,180,1,'Ω'),t:I_('Time','s',3,0.1,20,0.1)},draw:(v,r,t)=>drawDial({from:v.th0,to:r,est:null,t,title:'Adding up '+nf(v.W,0)+' °/s for '+nf(v.t,1)+' s turns '+nf(v.W*v.t,1)+'°'})},
 {id:'gdrift',cat:'Gyroscope',name:'Heading drift from gyro bias',dim:2,f:'err = b*t',tex:'\\theta_{err} = b\\,t',out:['θerr','Heading error','°'],in:{b:I_('Bias (rate error when still)','°/s',0.05,0.001,1,0.001),t:I_('Time','s',60,1,3600,1)},draw:(v,r,t)=>drawDial({from:0,to:0,est:r,t,title:'Sitting still, the gyro thinks it turned '+nf(r,2)+'°'})},
 G_('garw','Gyroscope',null,'Angle random walk','sig = ARW*sqrt(t/60)','\\sigma_\\theta = ARW\\sqrt{t}',['σθ','Angle uncertainty','°'],{ARW:I_('Angle random walk','°/√h',0.3,0.01,5,0.01),t:I_('Time','min',60,1,600,1)},'t'),
 G_('gdigital','Gyroscope',null,'Digital gyro reading to rate','W = (N - N0)/S','\\Omega = \\dfrac{N - N_0}{S}',['Ω','Rotation rate','°/s'],{N:I_('Raw reading','counts',13100,-32768,32767,1),N0:I_('Zero-rate offset','counts',0,-2000,2000,1,'N₀'),S:I_('Sensitivity','counts per °/s',131,10,1000,0.1)},'N'),
 {id:'precess',cat:'Gyroscope',name:'Gyroscope precession',dim:2,f:'Wp = 9.81*r/(0.5*R^2*rpm*2*pi/60)*180/pi',tex:'\\Omega_p = \\dfrac{m g r}{I\\,\\omega} = \\dfrac{2 g r}{R^2\\omega}\\quad (\\text{disc: } I = \\tfrac12 mR^2)',out:['Ωp','Precession rate','°/s'],in:{r:I_('Pivot to disc distance','m',0.05,0.01,0.2,0.005),R:I_('Disc radius','m',0.05,0.01,0.2,0.005),rpm:I_('Spin speed','rpm',3000,300,20000,10)},draw:drawPrecess},
 {id:'sagnac',cat:'Gyroscope',cls:null,name:'Sagnac phase (fibre-optic gyro)',dim:2,f:'dphi = 2*pi*L*D*W*pi/180/(lam*10^-9*3*10^8)*1000',tex:'\\Delta\\phi = \\dfrac{8\\pi N A\\,\\Omega}{\\lambda c} = \\dfrac{2\\pi L D\\,\\Omega}{\\lambda c}',out:['Δφ','Phase shift','mrad'],in:{L:I_('Fibre length','m',1000,10,5000,10),D:I_('Coil diameter','m',0.1,0.02,0.3,0.005),lam:I_('Wavelength','nm',1550,600,1700,10,'λ'),W:I_('Rotation rate','°/s',1,-100,100,0.1,'Ω')},sweep:'W',draw:drawCustom},
 /* Pressure sensor: a thin diaphragm bends; resistors or a capacitor read the bend */
 {id:'diaw',cat:'Pressure sensor',name:'Diaphragm centre deflection (small deflection, w₀ < h/4)',dim:2,f:'w = 3*(1 - nu^2)*P*1000*(a*10^-6)^4/(16*E*10^9*(h*10^-6)^3)*10^6',tex:'w_0 = \\dfrac{3(1-\\nu^2)\\,P\\,a^4}{16\\,E\\,h^3}',out:['w₀','Centre deflection','µm'],in:{P:I_('Pressure','kPa',100,0,1000,1),a:I_('Diaphragm radius','µm',500,100,1000,10),h:I_('Diaphragm thickness','µm',20,10,100,0.5),E:I_("Young's modulus (silicon 169)",'GPa',169,50,400,1),nu:I_("Poisson's ratio",'',0.28,0.1,0.5,0.01,'ν')},draw:(v,r,t)=>drawDiaphragm({w:Math.min(1,.25+r/v.h*4),t,res:true,title:nf(v.P,0)+' kPa bends the centre down '+nf(r,3)+' µm'})},
 {id:'diastress',cat:'Pressure sensor',name:'Diaphragm edge stress',dim:2,f:'sig = 3*P*1000*(a/h)^2/4/10^6',tex:'\\sigma_{edge} = \\dfrac{3\\,P\\,a^2}{4\\,h^2}',out:['σ','Stress at the edge','MPa'],in:{P:I_('Pressure','kPa',100,0,1000,1),a:I_('Diaphragm radius','µm',500,100,1000,10),h:I_('Diaphragm thickness','µm',20,10,100,0.5)},draw:(v,r,t)=>drawDiaphragm({w:Math.min(1,r/150),t,res:true,title:'Stress is highest at the clamped edge: '+nf(r,1)+' MPa'})},
 {id:'piezob',cat:'Pressure sensor',name:'Piezoresistive bridge output',dim:2,f:'Vo = Vex*0.5*p44*10^-11*sig*(1 - nu)*10^6*1000',tex:'V_o \\approx V_{ex}\\cdot\\tfrac12\\,\\pi_{44}(\\sigma_r-\\sigma_t) = V_{ex}\\cdot\\tfrac12\\,\\pi_{44}(1-\\nu)\\,\\sigma_{edge}',out:['Vₒ','Bridge output','mV'],in:{Vex:I_('Excitation','V',5,1,12,0.1,'Vex'),p44:I_('Piezoresistive coefficient (× 10⁻¹¹)','1/Pa',138.1,10,150,0.1,'π₄₄'),sig:I_('Radial stress at the edge resistors','MPa',46.875,0,200,0.1,'σ'),nu:I_("Poisson's ratio",'',0.28,0.1,0.5,0.01,'ν')},draw:(v,r,t)=>drawBridge({act:{1:1,2:-1,3:1,4:-1},Vex:v.Vex,Vo:r,t,title:'Four resistors on the diaphragm: '+nf(r,1)+' mV'})},
 {id:'capp',cat:'Pressure sensor',name:'Capacitive pressure sensor',dim:2,f:'C = 8.854*A/(d - w)',tex:'C \\approx \\dfrac{\\varepsilon_0 A}{d - \\bar w}',out:['C','Capacitance','pF'],in:{A:I_('Electrode area','mm²',1,0.1,10,0.1),d:I_('Rest gap','µm',5,5,20,0.1),w:I_('Average diaphragm deflection','µm',1,0,4.5,0.01,'w̄')},draw:(v,r,t)=>drawDiaphragm({w:Math.min(.95,v.w/v.d),t,cap:true,title:'Gap '+nf(v.d-v.w,2)+' µm gives '+nf(r,3)+' pF'})},
 {id:'pabs',cat:'Pressure sensor',cls:null,name:'Absolute from gauge pressure',dim:2,f:'Pa = Pg + Patm',tex:'P_{abs} = P_{gauge} + P_{atm}',out:['Pabs','Absolute pressure','kPa'],in:{Pg:I_('Gauge pressure','kPa',200,-80,1000,1,'Pg'),Patm:I_('Air pressure','kPa',101.325,80,110,0.01,'Patm')},sweep:'Pg',draw:drawCustom},
 G_('alti','Pressure sensor',null,'Altitude from air pressure','h = 44330*(1 - (P/P0)^(1/5.255))','h = 44330\\left(1 - \\left(\\dfrac{P}{P_0}\\right)^{1/5.255}\\right)',['h','Altitude','m'],{P:I_('Measured pressure','hPa',900,300,1100,0.5),P0:I_('Sea-level pressure','hPa',1013.25,950,1050,0.25,'P₀')},'P'),
 G_('loop420','Pressure sensor',null,'4–20 mA transmitter to pressure','P = Pmin + (I - 4)/16*span','P = P_{min} + \\dfrac{I - 4}{16}\\times\\text{span}',['P','Pressure','kPa'],{I:I_('Loop current','mA',12,4,20,0.01),span:I_('Span','kPa',1000,10,10000,10),Pmin:I_('Pressure at 4 mA','kPa',0,-100,1000,1,'Pmin')},'I'),
 /* Piezometer: measures pore water pressure in soil (landslides, dams, foundations) */
 {id:'pzhead',cat:'Piezometer',name:'Pore pressure to water head',dim:2,f:'h = u/9.81',tex:'h = \\dfrac{u}{\\rho_w g}',out:['h','Water head above the tip','m'],in:{u:I_('Pore water pressure','kPa',50,0,500,0.5)},draw:(v,r,t)=>{const z=Math.max(4,r+3);drawPiezometer({z,d:z-r,u:v.u,t,title:nf(v.u,1)+' kPa holds water '+nf(r,2)+' m up the pipe'})}},
 {id:'pzpore',cat:'Piezometer',name:'Pore pressure at the tip',dim:2,f:'u = 9.81*max(z - d, 0)',tex:'u = \\rho_w g\\,(z - d_w)',out:['u','Pore water pressure','kPa'],in:{z:I_('Tip depth','m',10,1,50,0.1),d:I_('Water table depth','m',3,0,50,0.1,'d_w')},draw:(v,r,t)=>drawPiezometer({z:v.z,d:v.d,u:r,t,title:'Water '+nf(Math.max(0,v.z-v.d),1)+' m above the tip pushes with '+nf(r,1)+' kPa'})},
 {id:'vwp',cat:'Piezometer',name:'Vibrating-wire piezometer reading',dim:2,f:'P = G*((f0^2 - f1^2)/1000) + K*(T1 - T0)',tex:'P = G\\,(R_0 - R_1) + K\\,(T_1 - T_0),\\ \\ R = \\dfrac{f^2}{1000}',out:['P','Water pressure','kPa'],in:{f0:I_('Zero reading frequency','Hz',2800,1500,3500,1,'f₀'),f1:I_('Current frequency','Hz',2600,1500,3500,1,'f₁'),G:I_('Gauge factor','kPa/digit',0.15,0.01,1,0.001),K:I_('Temperature factor','kPa/°C',0.1,-1,1,0.001),T1:I_('Temperature now','°C',20,-10,50,0.1,'T₁'),T0:I_('Temperature at zero','°C',20,-10,50,0.1,'T₀')},draw:drawVW},
 G_('vwtension','Piezometer',null,'Vibrating wire tension','T = 4*(L/1000)^2*f^2*mu/1000','T = 4L^2 f^2 \\mu',['T','Wire tension','N'],{L:I_('Wire length','mm',50,10,200,1),f:I_('Wire frequency','Hz',2800,500,5000,1),mu:I_('Wire mass per length','g/m',0.385,0.05,2,0.005,'μ')},'f'),
 {id:'effstress',cat:'Piezometer',name:'Effective stress (Terzaghi)',dim:2,f:'sig = max(g*z - u, 0)',tex:"\\sigma' = \\sigma - u = \\gamma z - u",out:["σ′",'Effective stress','kPa'],in:{g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth','m',10,1,50,0.1),u:I_('Pore water pressure','kPa',68.67,0,300,0.1)},draw:(v,r,t)=>drawPiezometer({z:v.z,d:v.z-v.u/9.81,u:v.u,eff:{tot:v.g*v.z,eff:r},t,title:'Soil grains carry '+nf(r,1)+' kPa. Water carries '+nf(v.u,1)+' kPa'})},
 {id:'darcy',cat:'Piezometer',cls:null,name:"Seepage flow (Darcy's law)",dim:2,f:'Q = k*10^-5*dh/L*A*1000*86400',tex:'Q = k\\,i\\,A = k\\,\\dfrac{\\Delta h}{L}\\,A',out:['Q','Water flow','L/day'],in:{k:I_('Hydraulic conductivity (× 10⁻⁵)','m/s',1,0.01,100,0.01),dh:I_('Head difference','m',2,0,20,0.1,'Δh'),L:I_('Flow path length','m',10,0.5,100,0.5),A:I_('Flow area','m²',5,0.1,100,0.1)},sweep:'dh',draw:drawCustom},
 {id:'slopefs',cat:'Piezometer',name:'Slope safety factor with pore pressure',dim:2,f:'FS = (c + max(g*z*(cos(b*pi/180))^2 - u, 0)*tan(f*pi/180))/(g*z*sin(b*pi/180)*cos(b*pi/180))',tex:"FS = \\dfrac{c' + (\\gamma z\\cos^2\\beta - u)\\tan\\phi'}{\\gamma z\\sin\\beta\\cos\\beta}",out:['FS','Factor of safety',''],in:{c:I_('Soil cohesion','kPa',5,0,50,0.5,"c′"),g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth of slip surface','m',3,0.5,20,0.1),b:I_('Slope angle','°',30,5,60,0.5,'β'),u:I_('Pore water pressure','kPa',10,0,200,0.5),f:I_('Friction angle','°',32,10,45,0.5,"φ′")},draw:drawSlopeFS},
 G_('ru','Piezometer',null,'Pore pressure ratio','ru = u/(g*z)','r_u = \\dfrac{u}{\\gamma z}',['rᵤ','Pore pressure ratio',''],{u:I_('Pore water pressure','kPa',10,0,200,0.5),g:I_('Soil unit weight','kN/m³',19,14,23,0.1,'γ'),z:I_('Depth','m',3,0.5,20,0.1)},'u')
);
const CATS=['All','Earth story','Class 9','Class 10','Class 11','Class 12','Algebra','Trigonometry','Shapes 2D','Shapes 3D','Electricity','Magnetism','Motion','Forces & energy','Heat & matter','Light & waves','Modern physics','Chemistry','Geophone','Inclinometer','Accelerometer','Strain gauge','Gyroscope','Pressure sensor','Piezometer','Money','My formulas'];
let custom=[];try{custom=JSON.parse(localStorage.getItem('lazymc-custom'))||[]}catch(e){custom=[]}
custom.forEach(s=>s.draw=drawCustom);
const saveCustom=()=>{try{localStorage.setItem('lazymc-custom',JSON.stringify(custom.map(({draw,fn,...s})=>s)))}catch(e){}};
// The 3D stories are films you can stop and turn, not formulas. js/earth.js and js/hills.js draw them; simT is their clock (20 seconds a stage).
const EARTH=window.LazymcEarth,HILLS=window.LazymcHills,STAGE_S=20,storyEnd=()=>cur.story.end*STAGE_S;
if(EARTH)SIMS.push({id:'earth',cat:'Earth story',name:'How the Earth formed',dim:3,story:EARTH,fn:()=>0,f:'dust molten Moon crust oceans rivers life planet NASA',tex:'\\text{4.55 billion years}',out:['','',''],in:{}});
if(HILLS)SIMS.push({id:'hills',cat:'Earth story',name:'Mountains, rivers and valleys',dim:3,story:HILLS,fn:()=>0,f:'plates collide fold fault rain stream river V-shaped U-shaped valley glacier ice meander oxbow delta erosion Himalayas geography',tex:'\\text{plates, rain and ice}',out:['','',''],in:{}});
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
  say('Same acceleration with more mass needs more force',W/2,Math.min(H-14,gy+44),{c:C.mute,z:13});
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
  say('Swings '+Math.floor(t/res),20,H-20,{a:'left',c:C.mute,m:1});say('One full oscillation (to and fro) takes '+nf(res,2)+' s',W-20,H-20,{a:'right',c:C.acc,m:1});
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
  say(kind==='tan'?'tan '+v.th+'° = '+nf(res,3):'sin '+v.th+'° = '+nf(res,3)+'    cos '+v.th+'° = '+nf(Math.round(Math.cos(a)*1e9)/1e9,3),W/2,28,{c:C.ink,m:1,z:13});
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
/* Gas laws: one piston and one graph. The gas moves from state 1 to state 2 and back, so both states
   (and P₂ or V₂) are always on screen, and the graph shows where each state sits on the law's curve. */
const easeC=x=>(1-Math.cos(Math.PI*Math.max(0,Math.min(1,x))))/2;
function gasPhase(t){const u=t%10;return u<1.8?{f:0,ph:1}:u<4.8?{f:easeC((u-1.8)/3),ph:1.5}:u<7.8?{f:1,ph:2}:{f:1-easeC((u-7.8)/2.2),ph:2.5}}
function gasLaw(o){
  const nar=W<600,z=nar?11:13,{f,ph}=gasPhase(o.t),s=o.at(f),hot=Math.max(0,Math.min(1,(s.T-150)/450));
  const top=58,base=H-50,cx0=nar?40:66,cw=nar?Math.min(96,W*.25):Math.min(150,W*.2),cx1=cx0+cw,room=base-top-34;
  // the cylinder: its gas column is as tall as the volume
  const hV=Math.max(14,s.V/o.vmax*room),py=base-hV;
  ctx.fillStyle=`rgba(${Math.round(120+135*hot)},${Math.round(170-60*hot)},${Math.round(255-170*hot)},.12)`;ctx.fillRect(cx0,py,cw,hV);
  ln(cx0,base-room-16,cx0,base,C.ink,3);ln(cx1,base-room-16,cx1,base,C.ink,3);ln(cx0,base,cx1,base,C.ink,3);
  let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,sp=Math.sqrt(s.T/300);
  const pc=`rgb(${Math.round(169+86*hot)},${Math.round(212-62*hot)},${Math.round(255-165*hot)})`;
  for(let i=0;i<34;i++){const px=rnd(),pq=rnd(),vx=.3+rnd(),vy=.3+rnd();dot(cx0+6+tri(px*2+vx*o.t*sp*.45)*(cw-12),py+10+tri(pq*2+vy*o.t*sp*.45)*(hV-16),nar?2.6:3.2,pc)}
  // the piston, and the push on it (arrow length follows the pressure)
  ctx.fillStyle='#cfd0d6';ctx.fillRect(cx0+2,py-9,cw-4,9);ln((cx0+cx1)/2,py-9,(cx0+cx1)/2,py-24,'#8f9098',5);
  if(o.lock){for(const x of[cx0-7,cx1+7]){ctx.fillStyle=C.yel;ctx.fillRect(x-4,py-14,8,8)}say('piston locked',(cx0+cx1)/2,top-24,{c:C.yel,z:z-1})}
  else{const L=10+28*s.P/o.pmax;arrow((cx0+cx1)/2,py-30-L,(cx0+cx1)/2,py-28,C.acc,3)}
  // heat: a burner glows when the gas is hotter than at the start
  if(o.heat){const fl=Math.max(0,(s.T-Math.min(o.s1.T,o.s2.T))/Math.max(1,Math.abs(o.s2.T-o.s1.T)));
    for(let i=0;i<5;i++){const x=cx0+cw*(i+.5)/5,hh=(6+16*fl)*(1+.18*Math.sin(o.t*9+i*2));ctx.fillStyle=`rgba(255,${Math.round(150+60*Math.sin(i))},80,${.25+.6*fl})`;ctx.beginPath();ctx.moveTo(x-6,base+16);ctx.quadraticCurveTo(x,base+16-hh*1.4,x+6,base+16);ctx.fill()}}
  // what each quantity is right now; the ones that change are bright, the fixed one is grey
  const rx=cx1+(nar?10:18),row=(k,lab,val,u,ch)=>say(lab+' = '+val+' '+u+(ch?'':'  (fixed)'),rx,k,{a:'left',m:1,z,c:ch?C.yel:C.mute});
  const ry=top+(nar?10:18),gap=nar?17:22;
  row(ry,'P',nf(s.P,1),'kPa',o.ch.includes('P'));row(ry+gap,'V',nf(s.V,2),'L',o.ch.includes('V'));row(ry+2*gap,'T',nf(s.T,0),'K',o.ch.includes('T'));
  // the graph of the law with state 1 and state 2 marked
  const gx0=nar?Math.max(rx+8,W*.5)+18:Math.max(rx+150,W*.52)+20,gx1=W-(nar?12:28),gy0=top+(nar?gap*3+14:10),gy1=base-8;
  if(gx1-gx0>80){
    const X=x=>gx0+x/o.xmax*(gx1-gx0),Y=y=>gy1-y/o.ymax*(gy1-gy0);
    ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);
    say(o.xl+' →',gx1,gy1+30,{a:'right',c:C.mute,z:z-1,m:1});say(o.yl,gx0+4,gy0-8,{a:'left',c:C.mute,z:z-1,m:1});
    ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.beginPath();let pen=false;
    for(let i=0;i<=120;i++){const x=o.xmax*i/120,y=o.curve(x);if(o.zeroNote&&x<o.xmin*.9){pen=false;continue}if(!(y>=0&&y<=o.ymax*1.02)){pen=false;continue}pen?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y));pen=true}ctx.stroke();
    if(o.zeroNote){ln(X(0),Y(0),X(o.xmin*.9),Y(o.curve(o.xmin*.9)),C.sky,1.5,[3,5]);say(o.zeroNote,X(0)+4,gy1-6,{a:'left',c:C.mute,z:z-2})}
    const pt=(st,lab)=>{const x=X(o.gx(st)),y=Y(o.gy(st));ln(x,y,x,gy1,'#4a4a52',1,[3,4]);ln(gx0,y,x,y,'#4a4a52',1,[3,4]);dot(x,y,5,C.ink);say(lab,x+8,y-8,{a:'left',c:C.ink,z,w:600});
      say(nf(o.gx(st),1),x,gy1+15,{c:C.mute,z:z-1,m:1});say(nf(o.gy(st),1),gx0-5,y+4,{a:'right',c:C.mute,z:z-1,m:1})};
    pt(o.s1,'1');pt(o.s2,'2');dot(X(o.gx(s)),Y(o.gy(s)),7,C.yel);
  }
  // what is happening, in words, and the quantity that stays constant
  const cap=ph===1?'State 1: '+o.name1:ph===2?'State 2: '+o.name2:o.doing;
  say(cap,W/2,22,{c:ph===1||ph===2?C.ink:C.yel,z:z+1,w:600});
  say(o.keep(s),W/2,H-12,{c:C.mute,z,m:1});
}
function drawBoyle(v,res,t){const k=v.P1*v.V1,P2=k/v.V2,vmax=Math.max(v.V1,v.V2)*1.25,pmax=Math.max(v.P1,P2)*1.25;
  gasLaw({t,ch:'PV',vmax,pmax,s1:{P:v.P1,V:v.V1,T:300},s2:{P:P2,V:v.V2,T:300},at:f=>{const V=v.V1+(v.V2-v.V1)*f;return{V,P:k/V,T:300}},
    xmax:vmax,ymax:pmax,xl:'V (L)',yl:'P (kPa)',curve:V=>k/V,gx:s=>s.V,gy:s=>s.P,
    name1:'P₁ = '+nf(v.P1,1)+' kPa, V₁ = '+nf(v.V1,2)+' L',name2:'P₂ = '+nf(P2,1)+' kPa, V₂ = '+nf(v.V2,2)+' L',
    doing:v.V2<v.V1?'Squeezing the gas: less room, so molecules hit the walls more often':'Letting the gas expand: more room, fewer hits on the walls',
    keep:s=>'P × V = '+nf(s.P,1)+' × '+nf(s.V,2)+' = '+nf(s.P*s.V,0)+' (stays the same, T fixed)'})}
function drawCharles(v,res,t){const V2=v.V1*v.T2/v.T1,vmax=Math.max(v.V1,V2)*1.25,tmax=Math.max(v.T1,v.T2)*1.2;
  gasLaw({t,ch:'VT',heat:1,vmax,pmax:150,s1:{P:101.3,V:v.V1,T:v.T1},s2:{P:101.3,V:V2,T:v.T2},at:f=>{const T=v.T1+(v.T2-v.T1)*f;return{T,V:v.V1*T/v.T1,P:101.3}},
    xmax:tmax,ymax:vmax,xmin:Math.min(v.T1,v.T2),xl:'T (K)',yl:'V (L)',curve:T=>v.V1*T/v.T1,gx:s=>s.T,gy:s=>s.V,zeroNote:'0 K',
    name1:'V₁ = '+nf(v.V1,2)+' L at T₁ = '+nf(v.T1,0)+' K',name2:'V₂ = '+nf(V2,2)+' L at T₂ = '+nf(v.T2,0)+' K',
    doing:v.T2>v.T1?'Heating at the same pressure: faster molecules push the piston up':'Cooling at the same pressure: slower molecules, the piston sinks',
    keep:s=>'V ÷ T = '+nf(s.V,2)+' ÷ '+nf(s.T,0)+' = '+nf(s.V/s.T,4)+' L/K (stays the same, P fixed)'})}
function drawGay(v,res,t){const P2=v.P1*v.T2/v.T1,pmax=Math.max(v.P1,P2)*1.25,tmax=Math.max(v.T1,v.T2)*1.2;
  gasLaw({t,ch:'PT',heat:1,lock:1,vmax:12,pmax,s1:{P:v.P1,V:8,T:v.T1},s2:{P:P2,V:8,T:v.T2},at:f=>{const T=v.T1+(v.T2-v.T1)*f;return{T,P:v.P1*T/v.T1,V:8}},
    xmax:tmax,ymax:pmax,xmin:Math.min(v.T1,v.T2),xl:'T (K)',yl:'P (kPa)',curve:T=>v.P1*T/v.T1,gx:s=>s.T,gy:s=>s.P,zeroNote:'0 K',
    name1:'P₁ = '+nf(v.P1,1)+' kPa at T₁ = '+nf(v.T1,0)+' K',name2:'P₂ = '+nf(P2,1)+' kPa at T₂ = '+nf(v.T2,0)+' K',
    doing:v.T2>v.T1?'Heating a closed box: faster molecules hit the walls harder':'Cooling a closed box: slower molecules, softer hits',
    keep:s=>'P ÷ T = '+nf(s.P,1)+' ÷ '+nf(s.T,0)+' = '+nf(s.P/s.T,4)+' kPa/K (stays the same, V fixed)'})}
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
  // first-order decay: each atom (or molecule) has the same chance per second, set by λ or k, so the
  // amount halves every t½ = 0.693/λ whatever amount is left
  const nar=W<600,z=nar?11:13,cols=20,gw=nar?W*.4:W*.42,sz=Math.min(gw/cols,(H-110)/cols),gx=nar?10:30,gy=(H-cols*sz)/2+4;
  const half=o.half,te=Math.max(o.end*1.15,half*3.3),per=7.5,p=Math.min(1,(o.t%per)/5.5),tau=p*o.end,f=o.fr(tau);
  let sd=3;for(let i=0;i<400;i++){sd=sd*16807%2147483647;const u=sd/2147483647,x=gx+(i%cols+.5)*sz,y=gy+(Math.floor(i/cols)+.5)*sz;dot(x,y,sz*.32,u<f?'#e8e8ec':'#26262c')}
  const x0=gx+cols*sz+(nar?34:60),x1=W-(nar?10:30),y0=56,y1=H-58,X=x=>x0+x/te*(x1-x0),Y=q=>y1-q*(y1-y0);
  ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);
  // half-life steps: the same time for every halving
  for(let k=1;k<=4;k++){const th=k*half;if(th>te)break;const q=Math.pow(.5,k);
    ln(X(th),Y(q),X(th),y1,'#4a4a52',1,[3,4]);ln(x0,Y(q),X(th),Y(q),'#4a4a52',1,[3,4]);
    say(k===1?'t½':k+'t½',X(th),y1+15,{c:C.mute,z:z-1,m:1});say(k===1?'½':'1/'+(1<<k),x0-5,Y(q)+4,{a:'right',c:C.mute,z:z-1,m:1});
    if(k<4&&(k+1)*half<=te)say('t½',X(th+half/2),Y(q)-6,{c:C.sky,z:z-2,m:1})}
  say('1',x0-5,Y(1)+4,{a:'right',c:C.mute,z:z-1,m:1});
  ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.beginPath();for(let i=0;i<=100;i++){const x=te*i/100;i?ctx.lineTo(X(x),Y(o.fr(x))):ctx.moveTo(X(x),Y(o.fr(x)))}ctx.stroke();
  dot(X(tau),Y(f),6,C.yel);say('time (s) →',x1,y1+32,{a:'right',c:C.mute,z:z-1});
  say('t = '+nf(tau,1)+' s: '+nf(o.n0*f,o.dec)+' '+o.unit+' left ('+Math.round(f*100)+'%)',W/2,22,{c:C.ink,m:1,z:z+1});
  say('t½ = 0.693 / '+o.kn+' = 0.693 / '+nf(o.k,4)+' = '+nf(half,2)+' s'+(nar?'':'  — the same for every halving'),W/2,H-12,{c:C.yel,m:1,z});
  if(o.note&&!nar)say(o.note,W/2,42,{c:C.mute,z:z-1});
}
/* Pressure at a depth: the sea (or any liquid) under the air. The pressure at the sensor is the air
   pressing on the surface plus the weight of the liquid column above it. */
function drawDepth(v,res,t){
  const nar=W<600,z=nar?11:13,P0=101.3,g=9.8,rho=v.rho,h=v.h,D=Math.max(10,h*1.3),ys=nar?78:86,yb=H-42,sx1=nar?W*.52:W*.56;
  const Yd=d=>ys+d/D*(yb-ys),merc=rho>5000,col=merc?[150,150,160]:rho>1100?[90,120,150]:[50,110,190];
  // air: arrows pressing down on the surface
  say('Air pushes on the surface: P₀ = 101.3 kPa',sx1/2,22,{c:C.mute,z});
  for(let i=0;i<6;i++){const x=sx1*(i+.5)/6,o=4*Math.sin(t*2+i);arrow(x,34+o,x,ys-10+o,'#8f9098',2)}
  // the liquid, darker deeper down
  const gr=ctx.createLinearGradient(0,ys,0,yb);gr.addColorStop(0,`rgba(${col},.35)`);gr.addColorStop(1,`rgba(${col.map(c=>c*.35|0)},.75)`);
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,yb);for(let x=0;x<=sx1;x+=8)ctx.lineTo(x,ys+3*Math.sin(x/22+t*2));ctx.lineTo(sx1,yb);ctx.fill();
  ctx.strokeStyle=C.sky;ctx.lineWidth=2;ctx.beginPath();for(let x=0;x<=sx1;x+=8)x?ctx.lineTo(x,ys+3*Math.sin(x/22+t*2)):ctx.moveTo(x,ys+3*Math.sin(t*2));ctx.stroke();
  // depth ruler
  const rx=nar?14:24;ln(rx,ys,rx,yb,C.wire,2);const st=D>40?20:D>20?10:D>8?5:2;
  for(let d=st;d<=D;d+=st){ln(rx,Yd(d),rx+8,Yd(d),C.mute,1.5);say(nf(d,0)+' m',rx+12,Yd(d)+4,{a:'left',c:C.mute,z:z-2,m:1})}
  // bubbles rising
  let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let i=0;i<10;i++){const bx=sx1*(.25+.7*rnd()),sp=.12+.1*rnd(),y=yb-((t*sp+rnd())%1)*(yb-ys);ctx.strokeStyle='rgba(220,235,255,.45)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(bx+3*Math.sin(t*3+i),y,2.5,0,7);ctx.stroke()}
  // the sensor at depth h, pressed from every side
  const cx=sx1*.55,cy=Yd(h)+2*Math.sin(t*1.5),L=8+30*Math.min(1,res/(P0+rho*g*D/1000));
  ln(cx,ys,cx,cy-14,C.yel,1.5,[4,4]);say('h = '+nf(h,1)+' m',cx+8,(ys+cy)/2,{a:'left',c:C.yel,z,m:1});
  for(let k=0;k<8;k++){const a=k*Math.PI/4,r1=14+L,r2=16;arrow(cx+r1*Math.cos(a),cy+r1*Math.sin(a),cx+r2*Math.cos(a),cy+r2*Math.sin(a),C.acc,2)}
  ctx.fillStyle='#cfd0d6';ctx.beginPath();ctx.arc(cx,cy,11,0,7);ctx.fill();{const a=Math.PI*(.75+1.5*Math.min(1,res/(P0+rho*g*D/1000)));ln(cx,cy,cx+8*Math.cos(a),cy+8*Math.sin(a),'#0b0b0d',2)}
  if(!nar)say('pressure acts in all directions',cx,Math.min(yb-6,cy+L+34),{c:C.mute,z:z-1});
  // graph: depth down the side, pressure across. It starts at P₀, not at zero.
  const gx0=sx1+(nar?30:60),gx1=W-(nar?10:30),Pm=P0+rho*g*D/1000,X=p=>gx0+p/Pm*(gx1-gx0);
  if(gx1-gx0>70){
    ln(gx0,ys,gx1,ys,C.wire,2);ln(gx0,ys,gx0,yb,C.wire,2);say('P (kPa) →',gx1,ys-8,{a:'right',c:C.mute,z:z-1});say('depth ↓',gx0-6,ys+26,{a:'right',c:C.mute,z:z-1});
    ctx.fillStyle='rgba(143,144,152,.18)';ctx.fillRect(gx0,ys,X(P0)-gx0,yb-ys);
    ctx.fillStyle=`rgba(${col},.25)`;ctx.beginPath();ctx.moveTo(X(P0),ys);ctx.lineTo(X(Pm),yb);ctx.lineTo(X(P0),yb);ctx.fill();
    ln(X(P0),ys,X(Pm),yb,C.sky,2.5);dot(X(P0),ys,4,C.ink);say(nf(P0,1),X(P0),ys+(nar?14:16),{c:C.mute,z:z-1,m:1});
    if(!nar){say('air',(gx0+X(P0))/2,yb-8,{c:C.mute,z:z-1});say('liquid ρgh',(X(P0)+X(Pm))/2+10,yb-8,{c:C.sky,z:z-1})}
    ln(X(res),cy,gx0,cy,C.yel,1,[3,4]);dot(X(res),cy,6,C.yel);say(nf(res,1)+' kPa',X(res)+(X(res)>gx1-60?-8:8),cy-8,{a:X(res)>gx1-60?'right':'left',c:C.yel,z,m:1});
  }
  say('P = P₀ + ρgh = 101.3 + '+nf(rho,0)+'×9.8×'+nf(h,1)+'/1000 = '+nf(res,1)+' kPa',W/2,H-10,{c:C.ink,z,m:1});
}
/* Terminal velocity: a ball sinking in a thick liquid. Drag grows with speed until drag + upthrust equals
   the weight; then there is no net force and the speed stays at vₜ. Time is slowed down to show the start. */
function drawStokes(v,res,t){
  const nar=W<600,z=nar?11:13,g=9.8,r=v.r/1000,eta=v.eta,dr=v.rho-v.sig;
  const vt=2*r*r*dr*g/(9*eta),tau=2*r*r*v.rho/(9*eta),N=6,per=8,u=Math.min(1,(t%per)/6.5),s=u*N; // s = time in units of τ
  const xs=q=>q-(1-Math.exp(-q)),xmax=xs(N),vq=q=>1-Math.exp(-q);
  const tx0=nar?W*.12:W*.16,tw=nar?60:76,ty0=58,ty1=H-44,R=Math.max(5,Math.min(16,4+v.r*3));
  // the tube of liquid
  ctx.fillStyle='rgba(255,214,120,.12)';ctx.fillRect(tx0,ty0,tw,ty1-ty0);ln(tx0,ty0-10,tx0,ty1,C.ink,3);ln(tx0+tw,ty0-10,tx0+tw,ty1,C.ink,3);ln(tx0,ty1,tx0+tw,ty1,C.ink,3);
  if(dr<=0){say(dr===0?'Ball as dense as the liquid: it just floats in place':'Ball lighter than the liquid: it rises, it does not sink',W/2,H/2,{c:C.yel,z:z+1});return}
  const Ys=q=>ty0+R+4+xs(q)/xmax*(ty1-ty0-2*R-8),bx=tx0+tw/2;
  // a strobe picture every 0.5 τ: the gaps grow, then become equal at terminal speed
  for(let q=0;q<s;q+=.5){ctx.globalAlpha=.28;dot(bx,Ys(q),R,'#cfd0d6');ctx.globalAlpha=1}
  const by=Ys(s);dot(bx,by,R,'#e8e8ec');
  // forces on the ball: weight down; upthrust and drag up
  const Fw=nar?40:56,Fb=Fw*v.sig/v.rho,Fd=(Fw-Fb)*vq(s),ax=tx0+tw+(nar?14:22);
  arrow(ax,by,ax,by+Fw,C.acc,3);say('weight',ax+6,by+Fw,{a:'left',c:C.ink,z:z-1});
  arrow(ax+(nar?42:56),by,ax+(nar?42:56),by-Fb,C.sky,3);arrow(ax+(nar?42:56),by-Fb,ax+(nar?42:56),by-Fb-Fd,C.yel,3);
  if(!nar){say('upthrust',ax+64,by-Fb/2,{a:'left',c:C.sky,z:z-1});say('drag 6πηrv',ax+64,by-Fb-Fd/2+4,{a:'left',c:C.yel,z:z-1})}else say('↑ blue: upthrust   ↑ yellow: drag 6πηrv',W/2,42,{c:C.mute,z:z-1})
  // the v–t graph flattening at vₜ
  const gx0=nar?W*.56:W*.5,gx1=W-(nar?10:30),gy0=70,gy1=H-56,X=q=>gx0+q/N*(gx1-gx0),Y=q=>gy1-q/1.2*(gy1-gy0);
  ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);ln(gx0,Y(1),gx1,Y(1),C.yel,1.2,[5,5]);
  say('vₜ = '+nf(res,3)+' cm/s',gx1,Y(1)-8,{a:'right',c:C.yel,z,m:1});say('v',gx0+6,gy0-6,{a:'left',c:C.mute,z:z-1});
  say('time (ms) →',gx1,gy1+30,{a:'right',c:C.mute,z:z-1});
  for(let q=0;q<=N;q+=2)say(nf(q*tau*1000,q?2:0),X(q),gy1+15,{c:C.mute,z:z-2,m:1});
  ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.beginPath();for(let i=0;i<=80;i++){const q=N*i/80;i?ctx.lineTo(X(q),Y(vq(q))):ctx.moveTo(X(q),Y(vq(q)))}ctx.stroke();
  dot(X(s),Y(vq(s)),6,C.yel);
  say(vq(s)<.97?'Speeding up: drag grows with speed (v = '+nf(res*vq(s),3)+' cm/s)':'Weight = upthrust + drag → no net force → constant speed vₜ',W/2,22,{c:vq(s)<.97?C.ink:C.yel,z:z+1,w:600});
  say('vₜ = 2r²(ρ − σ)g / 9η = 2×('+nf(v.r,1)+'mm)²×'+nf(dr,0)+'×9.8 / (9×'+nf(eta,2)+') = '+nf(res,3)+' cm/s',W/2,H-10,{c:C.ink,z:z-1,m:1});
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
  say('Swings '+Math.floor(t/res),20,H-18,{a:'left',c:C.mute,m:1,z:13});say('One full oscillation (to and fro) takes '+nf(res,2)+' s',W-20,H-18,{a:'right',c:C.acc,m:1,z:13});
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
  // the formula with your numbers put in, worked out to the answer
  say(subst(cur,vals,res),W/2,H-8,{c:C.ink,z:W<600?11:13,m:1});
}
/* "P = n × 8.314 × T / V" with each letter replaced by its value: "P = 1 × 8.314 × 300 / 10 = 249.42 kPa" */
function subst(s,v,res){if(!s.f||!s.out)return'';
  const rhs=norm(s.f).split('=').slice(1).join('=').trim(),keys=Object.keys(s.in);
  const body=rhs.replace(/[A-Za-z_][A-Za-z0-9_]*/g,w=>keys.includes(w)?(v[w]<0?'('+nf(v[w],3)+')':nf(v[w],3)):w)
    .replace(/\*/g,' × ').replace(/\//g,' / ').replace(/\bpi\b/g,'π').replace(/\s+/g,' ').replace(/\( /g,'(').replace(/ \)/g,')');
  return s.out[0]+' = '+body+' = '+nf(res,4)+(s.out[2]?' '+s.out[2]:'');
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
  if(s.story)openStory(s.story);else if(s.dim===3)build3();
  showLayers();renderDesk(true);updateResult();setSimBtn();
}
function updateResult(){
  if(!cur||cur.story)return;const r=simRes();
  $('#rname').textContent=cur.out[1];
  $('#rval').innerHTML=`${esc(cur.out[0])} = ${esc(nf(r,3))}${cur.out[2]?`<small>${esc(cur.out[2])}</small>`:''}`;
}
function showLayers(){
  const story=mode==='sim'&&!!(cur&&cur.story),c3=R3&&R3.r.domElement,is3=mode==='sim'&&cur&&cur.dim===3&&!story;
  $('#app').toggleAttribute('data-story',story);for(const s of[EARTH,HILLS])if(s)s.show(story&&s===cur.story);storyKey='';
  if(c3)c3.style.display=is3?'block':'none';cv.style.display=is3||(story&&cur.story.state==='ready')?'none':'block';
  $('#readout').textContent='';info='';
}
/* ---------- the 3D stories ---------- */
let storyKey='';
function openStory(s){s.guide();$('#storyScrub').max=s.end;s.open($('#mon')).then(showLayers,e=>{console.error(e)})}
function storySeek(T){simT=T*STAGE_S;simPlay=false;setSimBtn()}
function storyDesk(){
  $('#deskTitle').textContent=cur.story.desk;$('#rtex').textContent='';
  chans.innerHTML=cur.story.stages.map((s,i)=>`<button class="stagebtn" data-stage="${i}" aria-pressed="false"><b>${i+1}</b>${esc(s)}</button>`).join('');storyKey='';
}
function drawStory(now){
  const S=cur.story;if(simT>=storyEnd()){simT=storyEnd();if(simPlay){simPlay=false;setSimBtn()}}
  const T=simT/STAGE_S,ok=S.draw(T,now);
  if(!ok){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);say(S.state==='loading'?S.wait:S.state,W/2,H/2,{c:C.mute,z:14});if(S.state==='loading')simT=0}
  const s=$('#storyScrub');if(document.activeElement!==s||simPlay)s.value=T;
  const k=S.caption(T),st=Math.min(S.end-1,Math.floor(T+.0005)),key=k+'/'+st;if(key===storyKey)return;storyKey=key;
  const c=S.story[k];$('#rname').textContent=c.date;$('#rval').textContent=c.title;$('#rtex').textContent=c.body;$('#deskHint').textContent='Source: '+c.source+'. '+S.note;
  chans.querySelectorAll('.stagebtn').forEach((b,i)=>b.setAttribute('aria-pressed',i===st));s.setAttribute('aria-valuetext','Stage '+(st+1)+': '+c.title);
}
chans.addEventListener('click',e=>{const b=e.target.closest('[data-stage]');if(b){simT=+b.dataset.stage*STAGE_S;cur.story.guide()}});
$('#storyScrub').addEventListener('input',e=>storySeek(+e.target.value));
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
    if(cur&&cur.story){storyDesk();return}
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
function setStatus(){const live=mode==='sim'?simPlay:playing;status.classList.toggle('live',live);status.querySelector('span').textContent=mode==='sim'?(cur?cur.story?'3D story':cur.dim+'D simulation':'Simulation'):(live?'Playing':'Paused')}
function setSimBtn(){simBtn.innerHTML=(simPlay?ICON_PAUSE+'Pause':ICON_PLAY+(cur&&cur.story?'Play':'Simulate'));setStatus()}
function setPlay(on){playing=on;playB.innerHTML=on?ICON_PAUSE:ICON_PLAY;playB.setAttribute('aria-label',on?'Pause':'Play');setStatus()}
simBtn.addEventListener('click',()=>{simPlay=!simPlay;if(simPlay&&cur&&cur.story){cur.story.guide();if(simT>=storyEnd())simT=0}setSimBtn()});
$('#restart').addEventListener('click',()=>{simT=0;if(cur&&cur.story)cur.story.guide();simPlay=true;setSimBtn()});
playB.addEventListener('click',()=>{if(!playing&&t>=T-.01)t=0;setPlay(!playing)});
scrub.addEventListener('input',()=>{t=+scrub.value});
$('#speed').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;speed=+b.dataset.s;$('#speed').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
$('#loop').addEventListener('click',e=>{loop=!loop;e.currentTarget.setAttribute('aria-pressed',loop)});
$('#trace').addEventListener('click',e=>{trace=!trace;e.currentTarget.setAttribute('aria-pressed',trace)});
function setMode(m){
  mode=m;$('#app').dataset.mode=m;document.querySelectorAll('.modes button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('#newBtn').textContent=m==='sim'?'+ New formula':'+ New graph';openLib(false);openBuild(false);
  if(m!=='draw')lazymcDraw.close();
  if(m==='draw'){lazymcDraw.open();return} // js/draw.js
  if(m==='notes'){lazymcNotes.open();return} // js/notes.js; the simulation waits until you come back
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
  const dt=Math.min(mode==='sim'&&cur&&cur.story?.5:.05,(now-last)/1000);last=now;
  if(W&&H){
    if(mode==='graph'){
      if(playing){t+=dt*speed;if(t>T){if(loop)t-=T;else{t=T;setPlay(false)}}}
      for(const k of usedParams()){const p=P[k];if(p.sw){p.v=Math.min(p.max,Math.max(p.min,p.base+(p.max-p.min)*.15*Math.sin(t*1.5)));syncCh(k)}}
      scrub.value=t;tval.textContent='t = '+fmt(t);
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);drawGraph();
    }else if(mode==='sim'&&cur){
      if(simPlay)simT+=dt*speed;const r=simRes();
      if(cur.story)drawStory(now);
      else if(cur.dim===3)draw3(r);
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
/* ================= Teaching animations: Mechanics and electricity ================= */
/* ===== Physics teaching animations (every name starts with anP) ===== */
// shared helpers
const anPPh=(t,d)=>{const T=d.reduce((a,b)=>a+b,0);let u=((t%T)+T)%T;const n=Math.floor(t/T);for(let i=0;i<d.length;i++){if(u<d[i])return{i,u,f:u/d[i],n,T};u-=d[i]}return{i:d.length-1,u:d[d.length-1],f:1,n,T}};
const anPCl=x=>Math.abs(x)<1e-9?0:x;
// a number with about 3 significant figures, also when it is well below 1
const anPSig=x=>{const a=Math.abs(x);return nf(x,a>0&&a<1?Math.min(8,2-Math.floor(Math.log10(a))):2)};
function anPCap(s,c){say(s,W/2,24,{c:c||C.ink,z:W<600?12:14,w:600})}
function anPEq(s){say(s,W/2,H-12,{c:C.yel,m:1,z:W<600?11:13})}
function anPGround(y,x0,x1){x0=x0||0;x1=x1==null?W:x1;ln(x0,y,x1,y,C.wire,3);for(let k=x0+12;k<x1;k+=22)ln(k,y,k-12,y+12,'#26262c',2)}
function anPBox(x,y,w,h,fill,lab,z){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,5);ctx.fill();if(lab){ctx.font=`600 ${z||12}px "IBM Plex Sans",sans-serif`;ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle='#0b0b0d';ctx.fillText(lab,x+w/2,y+h/2+4)}}
function anPCart(x,gy,w,h,col,lab,roll,z){anPBox(x,gy-h-12,w,h,col,lab,z);
  for(const wx of[x+w*.22,x+w*.78]){dot(wx,gy-7,7,'#1a1a1f');ctx.strokeStyle=C.mute;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(wx,gy-7,7,0,7);ctx.stroke();const a=(roll||0)/7;ln(wx,gy-7,wx+6*Math.cos(a),gy-7+6*Math.sin(a),C.mute,1.5)}}
function anPHBar(x,y,w,h,fr,col){ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(x,y,w,h);const k=Math.max(0,Math.min(1,fr))*(w-4);ctx.fillStyle=col;ctx.fillRect(x+2,y+2,k,h-4)}
function anPArc(cx,cy,r,a0,a1,c,w){ctx.strokeStyle=c;ctx.lineWidth=w||2;ctx.beginPath();ctx.arc(cx,cy,r,a0,a1,a1<a0);ctx.stroke()}
// curved arrow round (cx,cy) from canvas angle a0 to a1 with a head at a1
function anPCurl(cx,cy,r,a0,a1,c,w){anPArc(cx,cy,r,a0,a1,c,w);const s=Math.sign(a1-a0)||1,hx=cx+r*Math.cos(a1),hy=cy+r*Math.sin(a1),tx=-Math.sin(a1)*s,ty=Math.cos(a1)*s,k=10;
  ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(hx+tx*4,hy+ty*4);ctx.lineTo(hx-tx*k+ty*k*.5,hy-ty*k-tx*k*.5);ctx.lineTo(hx-tx*k-ty*k*.5,hy-ty*k+tx*k*.5);ctx.fill()}

/* ---- Kinetic energy: a cart speeds up, cruises and brakes; the KE bar follows v² ---- */
function anPKe(v,res,t){
  const nar=W<600,z=nar?11:13,m=v.m,V=Math.max(0,v.v),K=.5*m*V*V;
  const gy=Math.round(H*.66),bw=nar?26:40,bx=W-(nar?12:50)-bw,top=nar?70:62,bh=gy-top,tEnd=bx-(nar?62:150);
  const cw=(nar?38:46)+Math.cbrt(m)*(nar?6:9),chh=Math.round(cw*.42);
  let f=0,dist=0,P={i:3,f:0};
  if(V>0){P=anPPh(t,[3,3,2,1]);f=P.i===0?P.f:P.i===1?1:P.i===2?1-P.f:0;
    dist=P.i===0?1.5*V*P.f*P.f:P.i===1?1.5*V+3*V*P.f:P.i===2?4.5*V+2*V*(P.f-P.f*P.f/2):5.5*V}
  const vc=V*f,Kc=.5*m*vc*vc,span=tEnd+cw,x=((20+dist*10)%span+span)%span-cw;
  anPGround(gy,0,tEnd+4);
  ctx.save();ctx.beginPath();ctx.rect(0,0,tEnd+4,H);ctx.clip();
  anPCart(x,gy,cw,chh,C.lil,nf(m,1)+' kg',dist*10,z);
  if(vc>.05){const L=8+vc*(nar?3:4),ay=gy-chh-34,cx=x+cw/2;arrow(cx-L/2,ay,cx+L/2,ay,C.acc,3);say('v = '+nf(vc,1)+' m/s',cx,ay-12,{c:C.acc,m:1,z})}
  ctx.restore();
  // energy bar: full height = KE at the full speed v, so half the speed fills only a quarter
  ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(bx,top,bw,bh);
  const fr=f*f;ctx.fillStyle=C.yel;ctx.fillRect(bx+2,gy-bh*fr,bw-4,bh*fr);
  if(V>0){ln(bx-6,gy-bh/4,bx+bw+4,gy-bh/4,C.sky,1.5,[4,4]);say(nar?'½v → ¼':'at ½v: only ¼ of the KE',bx-10,gy-bh/4+4,{a:'right',c:C.sky,z:z-1});
    ln(bx-6,top,bx+bw+4,top,C.mute,1.5,[4,4]);say(nar?'v → all':'at v: '+nf(K,1)+' J',bx-10,top+4,{a:'right',c:C.mute,z:z-1})}
  say('KE',bx+bw/2,gy+18,{c:C.mute,z});say(nf(Kc,1)+' J',bx+bw/2,top-12,{c:C.yel,m:1,z});
  anPCap(!(V>0)?'v = 0: the cart is at rest, so it has no kinetic energy':P.i===0?'Speeding up: KE grows with v², not with v':P.i===1?'Cruising at '+nf(V,1)+' m/s: KE = '+nf(K,1)+' J':P.i===2?'Braking: the KE turns into heat in the brakes':'Stopped: v = 0, so KE = 0');
  anPEq('KE = ½ m v² = ½ × '+nf(m,1)+' × '+nf(V,1)+'² = '+nf(K,1)+' J');
}

/* ---- Momentum: the user's object and a 4× heavier/lighter one with the same p ---- */
function anPMom(v,res,t){
  const nar=W<600,z=nar?11:13,m=v.m,V=Math.max(0,v.v),light=m<=25,k=4,p=m*V;
  const o=[{m,v:V,ball:light,c:C.lil,n:'Your object'},{m:light?m*k:m/k,v:light?V/k:V*k,ball:!light,c:C.mint,n:light?'4× heavier':'4× lighter'}];
  const P=anPPh(t,[2.6,2.6,3.4]),hi=V>0?P.i:2,g=[Math.round(H*(nar?.36:.4)),Math.round(H*(nar?.72:.76))];
  const vm=Math.max(o[0].v,o[1].v),sc=vm>0?Math.min(12,(nar?110:200)/vm):0;
  o.forEach((b,j)=>{const gy=g[j];ctx.globalAlpha=hi===2||hi===j?1:.32;anPGround(gy);
    const sz=b.ball?9+Math.cbrt(b.m)*2.6:(nar?36:44)+Math.cbrt(b.m)*(nar?4:6),wd=b.ball?2*sz:sz,span=W+wd+40,x=((60+sc*b.v*t)%span+span)%span-wd-20,cx=x+wd/2;
    let ty;if(b.ball){dot(cx,gy-sz,sz,b.c);ty=gy-2*sz}else{anPCart(x,gy,sz,Math.round(sz*.5),b.c,'',sc*b.v*t);ty=gy-12-sz*.5}
    if(b.v>0){const L=6+sc*b.v*.55;arrow(cx-L/2,ty-14,cx+L/2,ty-14,C.acc,3);say('v',cx,ty-24,{c:C.acc,z:z-1})}
    const info=b.n+': m = '+nf(b.m,2)+' kg, v = '+nf(b.v,2)+' m/s',pl='p = '+nf(b.m*b.v,2)+' kg·m/s',Lp=V>0?(nar?70:120):0;
    if(nar){say(info,12,gy+24,{a:'left',c:C.ink,z,m:1});if(Lp)arrow(14,gy+38,14+Lp,gy+38,C.yel,4);say(pl,22+Lp,gy+43,{a:'left',c:C.yel,z,m:1})}
    else{say(info,16,gy+28,{a:'left',c:C.ink,z,m:1});const ax=W*.56;if(Lp)arrow(ax,gy+23,ax+Lp,gy+23,C.yel,4);say(pl,ax+Lp+12,gy+28,{a:'left',c:C.yel,z,m:1})}
    ctx.globalAlpha=1});
  const b=o[1];
  anPCap(!(V>0)?'v = 0: nothing moves, so the momentum is 0':hi===0?(light?'A light object: ':'A heavy object: ')+nf(m,1)+' kg at '+nf(V,1)+' m/s':hi===1?(light?'A trolley 4× heavier at only ¼ of the speed':'A ball 4× lighter at 4× the speed'):'Same momentum: '+nf(m,2)+' × '+nf(V,2)+' = '+nf(b.m,2)+' × '+nf(b.v,2));
  anPEq('p = m v = '+nf(m,1)+' × '+nf(V,1)+' = '+nf(p,1)+' kg·m/s');
}

/* ---- Work: a force at angle θ drags a box through s; only F cos θ does work ---- */
function anPWork(v,res,t){
  const nar=W<600,z=nar?11:13,F=v.F,s=Math.max(0,v.s),thd=v.th,th=thd*Math.PI/180,c=anPCl(Math.cos(th)),sn=anPCl(Math.sin(th)),Fc=F*c,Fs=F*sn,Wt=Fc*s;
  const P=anPPh(t,[1.6,3.2,2.6]),f=s>0?(P.i===0?0:P.i===1?easeC(P.f):1):0,d=s*f,Wn=Fc*d;
  const gy=Math.round(H*(nar?.74:.72)),bw=nar?44:58,bh=nar?36:46,x0=nar?20:60,x1=W-(nar?20:150),sc=s>0?(x1-x0-bw)/s:0;
  const bx=x0+d*sc,cy=gy-bh/2,back=thd>90,ox=back?bx:bx+bw,Lf=(nar?34:44)+(nar?44:56)*F/100;
  anPGround(gy,0,W);
  // displacement ruler
  if(s>0){arrow(x0+bw/2,gy+22,x0+bw/2+s*sc,gy+22,C.sky,2.5);say('s = '+nf(s,1)+' m',x0+bw/2+s*sc/2,gy+40,{c:C.sky,m:1,z});ln(x0+bw/2,gy+14,x0+bw/2,gy+30,C.sky,2)}
  anPBox(bx,gy-bh,bw,bh,C.lil,'box',z);
  // force and its two parts
  const tx=ox+Lf*c,ty=cy-Lf*sn,show=P.i>0||s===0;
  const fr=c>=.2;arrow(ox,cy,tx,ty,C.acc,3);say('F = '+nf(F,0)+' N',tx+(fr?8:-8),ty-8,{a:fr?'left':'right',c:C.acc,m:1,z});
  if(show&&Math.abs(Lf*sn)>3){ln(ox,cy,ox,ty,C.mute,2,[5,4]);ln(tx,ty,ox,ty,'#4a4a52',1,[3,4]);if(Math.abs(Lf*sn)>26){if(back)say('F sin θ',ox,ty-8,{c:C.mute,z:z-1});else say('F sin θ',ox-8,ty+14,{a:'right',c:C.mute,z:z-1})}}
  if(show&&Math.abs(Lf*c)>3){ln(tx,ty,tx,cy,'#4a4a52',1,[3,4]);arrow(ox,cy,ox+Lf*c,cy,C.yel,4);if(Math.abs(sn)<.05)say('F cos θ',ox+Lf*c/2,cy-10,{c:C.yel,z:z-1});else say('F cos θ',ox+Lf*c+(c>0?8:-8),cy+4,{a:c>0?'left':'right',c:C.yel,z:z-1})}
  if(th>.01){anPArc(ox,cy,20,0,-th,C.mute,1.5);if(thd>=12)say('θ',ox+30*Math.cos(th/2),cy-30*Math.sin(th/2)+4,{c:C.mute,z:z-1})}
  // read-outs
  const wd=c>0?'does work':c<0?'negative work':'no work';
  if(nar){say('F = '+nf(F,0)+' N at θ = '+nf(thd,0)+'°  ·  moved '+nf(d,1)+' m',12,46,{a:'left',c:C.ink,z,m:1});say('F cos θ = '+nf(Fc,1)+' N, F sin θ = '+nf(Fs,1)+' N',12,63,{a:'left',c:C.mute,z,m:1});say('W so far = '+nf(Wn,1)+' J',12,80,{a:'left',c:C.yel,z,m:1});anPHBar(12,88,W-24,9,Wt?Wn/Wt:0,Wt<0?C.lil:C.yel)}
  else{say('F = '+nf(F,0)+' N at θ = '+nf(thd,0)+'°',16,52,{a:'left',m:1,z:12,c:C.ink});say('F cos θ = '+nf(Fc,1)+' N ('+wd+')',W/2,52,{m:1,z:12,c:C.yel});say('F sin θ = '+nf(Fs,1)+' N (no work)',W-16,52,{a:'right',m:1,z:12,c:C.mute});
    say('moved d = '+nf(d,2)+' m',16,74,{a:'left',m:1,z:12,c:C.ink});say('W so far = F cos θ × d = '+nf(Wn,1)+' J',W/2,74,{m:1,z:12,c:C.yel});anPHBar(W-196,64,180,11,Wt?Wn/Wt:0,Wt<0?C.lil:C.yel)}
  anPCap(s===0?'No displacement: W = 0, however hard you pull':Math.abs(c)<1e-9?'Force at 90° to the motion: it does no work':P.i===0?(back?'The box slides right; F pulls back at θ = '+nf(thd,0)+'°':'A force F pulls at θ = '+nf(thd,0)+'° to the displacement'):P.i===1?(back?'F cos θ points against the motion: negative work':'Only the part along the motion, F cos θ, does work'):'Work done W = F s cos θ = '+nf(Wt,1)+' J');
  anPEq('W = F s cos θ = '+nf(F,0)+' × '+nf(s,1)+' × cos '+nf(thd,0)+'° = '+nf(Wt,1)+' J');
}

/* ---- Mechanical power: two motors do the same work, one in half the time ---- */
function anPMpow(v,res,t){
  const nar=W<600,z=nar?11:13,Wk=v.W,T=v.t,Pw=Wk/T;
  const P=anPPh(t,[1,5,2.4]),u=P.i===0?0:P.i===1?P.f*5:5;
  const top=nar?58:50,gy=H-(nar?80:74),lw=nar?40:50,lh=nar?30:36,ymin=top+58,bh=gy-top-46;
  const cols=[{x:W*(nar?.22:.24),T,P:Pw,fr:Math.min(1,u/2.5),n:'A',c:C.yel},{x:W*(nar?.68:.6),T:2*T,P:Pw/2,fr:Math.min(1,u/5),n:'B',c:C.mint}];
  for(const o of cols){const x=o.x,ly=gy-lh-(gy-lh-ymin)*easeC(o.fr),run=P.i===1&&o.fr<1;
    anPGround(gy,x-lw,x+lw);ln(x-lw,top,x+lw,top,C.wire,4);
    ctx.fillStyle='#2a2a30';ctx.fillRect(x-24,top+2,48,28);ctx.strokeStyle=C.mute;ctx.lineWidth=1.5;ctx.strokeRect(x-24,top+2,48,28);
    const a=o.fr*14;dot(x,top+16,9,'#1a1a1f');ln(x,top+16,x+8*Math.cos(a),top+16+8*Math.sin(a),C.ink,2);say(o.n,x-15,top+21,{c:C.ink,z:z-1,w:600});
    ln(x+9,top+16,x+9,ly,C.mute,2);anPBox(x-lw/2,ly,lw,lh,'#cfd0d6','load',z-1);
    const bx=x+lw/2+(nar?10:22);ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(bx,gy-bh,12,bh);
    const pf=o.P/Pw;ctx.globalAlpha=run?1:.3;ctx.fillStyle=o.c;ctx.fillRect(bx+2,gy-bh*pf,8,bh*pf);ctx.globalAlpha=1;
    say(nf(o.P,1)+' W',bx+6,gy-bh-8,{c:o.c,m:1,z:z-1});if(o.fr>=1)say('done',x,ly-8,{c:o.c,z:z-1});
    say('Motor '+o.n+': '+nf(o.T,1)+' s',x,gy+20,{c:C.ink,z,m:1});say('work '+nf(Wk*easeC(o.fr),0)+' J, P = '+nf(o.P,1)+' W',x,gy+38,{c:o.c,z:z-1,m:1})}
  say('Clock: '+nf(u/2.5*T,1)+' s',nar?W-10:W*.88,nar?46:60,{a:nar?'right':'center',c:C.mute,m:1,z});
  anPCap(P.i===0?'Two motors lift the same load: each does W = '+nf(Wk,0)+' J':P.i===1?(u<2.5?'Lifting… A takes '+nf(T,1)+' s, B takes '+nf(2*T,1)+' s':'A is done; B is still lifting the same load'):'Same work in half the time: A has twice the power');
  anPEq('P = W ÷ t = '+nf(Wk,0)+' ÷ '+nf(T,1)+' = '+nf(Pw,1)+' W');
}

/* ---- Electrical energy in kWh: a heater, a meter and a clock ---- */
function anPKwh(v,res,t){
  const nar=W<600,z=nar?11:13,Pw=v.P,T=v.t,kW=Pw/1000,E=kW*T;
  const P=anPPh(t,[1.2,4.5,2.6]),fr=P.i===0?0:P.i===1?P.f:1,on=P.i>0,th=T*fr,e=kW*th,glow=on?.3+.7*Math.min(1,Pw/3000):0;
  const hx=W*(nar?.24:.18),hy=nar?H*.33:H*.5,hw=nar?76:96,hh=nar?96:116,mx=W*(nar?.72:.5),my=hy,mw=nar?128:150,mh=nar?96:112;
  const kx=nar?W*.5:W*.82,ky=nar?H*.7:H*.47,kr=nar?38:52;
  // heater with glowing elements and heat rising
  ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(hx-hw/2,hy-hh/2,hw,hh,8);ctx.stroke();
  for(let i=0;i<3;i++){const x=hx-hw/2+hw*(i+1)/4;ctx.strokeStyle=on?`rgba(255,${Math.round(150-60*glow)},70,${.35+.65*glow})`:'#4a4a52';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x,hy-hh/2+10);ctx.lineTo(x,hy+hh/2-10);ctx.stroke()}
  if(on)for(let i=0;i<3;i++){const x=hx-hw/2+hw*(i+1)/4;ctx.strokeStyle=`rgba(255,190,120,${.15+.4*glow})`;ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<=12;k++){const y=hy-hh/2-6-k*2.6,ph=t*4+k*.6+i;k?ctx.lineTo(x+5*Math.sin(ph),y):ctx.moveTo(x+5*Math.sin(ph),y)}ctx.stroke()}
  say('Heater',hx,hy+hh/2+18,{c:C.mute,z});say('P = '+nf(Pw,0)+' W = '+nf(kW,2)+' kW',hx,hy+hh/2+36,{c:C.ink,m:1,z});
  // cable and meter
  ln(hx+hw/2,hy-8,mx-mw/2,my-8,C.wire,2.5);ln(hx+hw/2,hy+8,mx-mw/2,my+8,C.wire,2.5);
  if(on){const n=nar?4:6;for(let i=0;i<n;i++){const q=((i/n+t*.25*(.4+Pw/1500))%1);dot(hx+hw/2+(mx-mw/2-hx-hw/2)*q,hy-8,2.5,C.sky)}}
  ctx.fillStyle='#16161a';ctx.beginPath();ctx.roundRect(mx-mw/2,my-mh/2,mw,mh,8);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();
  say('energy meter',mx,my-mh/2+16,{c:C.mute,z:z-1});
  ctx.fillStyle='#000';ctx.fillRect(mx-mw/2+12,my-mh/2+24,mw-24,30);say((e>0&&e<.1?anPSig(e):nf(e,e<10?2:1))+' kWh',mx,my-mh/2+45,{c:C.yel,m:1,z:nar?14:17,w:600});
  const da=on?t*2*Math.PI*Math.min(1.5,.25+.45*kW):0,dy=my+mh/2-20;ctx.strokeStyle=C.mute;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(mx,dy,mw*.32,7,0,0,7);ctx.stroke();dot(mx+mw*.32*Math.cos(da),dy+7*Math.sin(da),3,Math.sin(da)>0?C.ink:'#55555c');
  say('E = '+anPSig(e)+' kWh',mx,my+mh/2+18,{c:C.yel,m:1,z});
  // clock (hour hand on a 12 h face)
  ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.beginPath();ctx.arc(kx,ky,kr,0,7);ctx.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6;ln(kx+(kr-6)*Math.cos(a),ky+(kr-6)*Math.sin(a),kx+kr*Math.cos(a),ky+kr*Math.sin(a),C.mute,i%3?1:2)}
  const ha=th/12*2*Math.PI-Math.PI/2;ln(kx,ky,kx+(kr-16)*Math.cos(ha),ky+(kr-16)*Math.sin(ha),C.yel,4);
  if(T<=3){const ma=th*2*Math.PI-Math.PI/2;ln(kx,ky,kx+(kr-6)*Math.cos(ma),ky+(kr-6)*Math.sin(ma),C.ink,2)}dot(kx,ky,4,C.ink);
  if(nar){say('Time on',kx-kr-12,ky-4,{a:'right',c:C.mute,z});say(nf(th,2)+' h',kx-kr-12,ky+14,{a:'right',c:C.ink,m:1,z});say('1 kWh = 1 unit',kx+kr+12,ky+4,{a:'left',c:C.mute,z:z-1})}
  else{say('Time on: '+nf(th,2)+' h',kx,ky+kr+20,{c:C.ink,m:1,z});say('1 kWh = 1 unit = 3.6 MJ',kx,ky+kr+38,{c:C.mute,z:z-1})}
  anPCap(P.i===0?'A '+nf(Pw,0)+' W ('+nf(kW,2)+' kW) heater is switched on':P.i===1?'The meter counts kilowatts × hours':'After '+nf(T,1)+' h: '+anPSig(kW)+' kW × '+nf(T,1)+' h = '+anPSig(E)+' kWh');
  anPEq('E = P t = '+anPSig(kW)+' kW × '+nf(T,1)+' h = '+anPSig(E)+' kWh');
}

/* ---- Charge: electrons drift through a wire; count the coulombs crossing one section ---- */
function anPCharge(v,res,t){
  const nar=W<600,z=nar?11:13,I=v.I,T=v.t,Qt=I*T;
  const P=anPPh(t,[1.4,4.5,2.6]),fr=P.i===0?0:P.i===1?P.f:1,cnt=P.i===1,tr=T*fr,Q=I*tr;
  const x0=14,x1=W-14,ty0=Math.round(H*(nar?.24:.25)),th=nar?66:78,ty1=ty0+th,xc=W/2,Lw=x1-x0;
  ctx.fillStyle='rgba(200,170,120,.10)';ctx.fillRect(x0,ty0,Lw,th);ln(x0,ty0,x1,ty0,'#8f9098',2);ln(x0,ty1,x1,ty1,'#8f9098',2);
  let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
  for(let gx=x0+12;gx<x1;gx+=24)for(let gy=ty0+12;gy<ty1-4;gy+=18)dot(gx+((gy-ty0)/18%2)*12,gy,1.6,'#4a4a52');
  ctx.save();ctx.beginPath();ctx.rect(x0,ty0,Lw,th);ctx.clip();
  const n=nar?40:70,vd=10+I*9;
  for(let i=0;i<n;i++){const bx=rnd()*Lw,by=ty0+6+rnd()*(th-12),ph=rnd()*6;const x=x0+(((bx-vd*t)%Lw)+Lw)%Lw,y=by+2*Math.sin(t*5+ph);
    dot(x,y,3,cnt&&Math.abs(x-xc)<6?C.yel:C.sky)}
  ctx.restore();
  ctx.fillStyle=cnt?'rgba(255,241,184,.16)':'rgba(255,241,184,.06)';ctx.beginPath();ctx.ellipse(xc,ty0+th/2,9,th/2,0,0,7);ctx.fill();
  ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.setLineDash(cnt?[]:[4,4]);ctx.stroke();ctx.setLineDash([]);
  const al=nar?60:90;arrow(xc-al-40,ty0-14,xc-40,ty0-14,C.acc,3);say('Current I = '+nf(I,1)+' A',xc-30,ty0-9,{a:'left',c:C.acc,m:1,z});
  arrow(xc+40+al,ty1+16,xc+40,ty1+16,C.sky,2.5);say('electrons drift this way',xc+30,ty1+21,{a:'right',c:C.sky,z:z-1});
  const ry=ty1+(nar?52:50),g=nar?20:21;
  say('Time: '+nf(tr,1)+' s of '+nf(T,0)+' s',xc,ry,{c:C.mute,m:1,z});
  say('Charge through the section: Q = '+nf(Q,1)+' C',xc,ry+g,{c:C.yel,m:1,z});
  say('= '+nf(Q/1.602e-19,2)+' electrons',xc,ry+2*g,{c:C.sky,m:1,z:z-1});
  anPHBar(xc-(nar?W*.4:180),ry+2*g+10,nar?W*.8:360,10,Qt?Q/Qt:0,C.yel);
  anPCap(P.i===0?'Current '+nf(I,1)+' A: '+nf(I,1)+' coulombs pass any cross-section each second':P.i===1?'Counting the charge through the yellow cross-section…':'After '+nf(T,0)+' s: Q = '+nf(Qt,1)+' C has passed');
  anPEq('Q = I t = '+nf(I,1)+' × '+nf(T,0)+' = '+nf(Qt,1)+' C');
}

/* ---- Energy in a capacitor: charging, and the area under the Q–V line ---- */
function anPCapu(v,res,t){
  const nar=W<600,z=nar?11:13,Cc=v.C,V=v.V,Qf=Cc*V,U=.5*Cc*V*V;
  const P=anPPh(t,[1,4,3.6]),g=P.i===0?0:P.i===1?(1-Math.exp(-P.f*5))/(1-Math.exp(-5)):1,vc=V*g,q=Cc*vc,Uc=.5*Cc*vc*vc;
  // circuit
  const cx0=nar?66:46,cx1=nar?W*.66:Math.min(310,W*.38),cy0=nar?52:60,cy1=nar?Math.round(H*.4):H-96,my=(cy0+cy1)/2;
  ctx.strokeStyle=C.wire;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx1,my-8);ctx.lineTo(cx1,cy0);ctx.lineTo(cx0,cy0);ctx.lineTo(cx0,cy1);ctx.lineTo(cx1,cy1);ctx.lineTo(cx1,my+8);ctx.stroke();
  // moving charge: dots shift along the wire by an amount that follows the charge moved
  const pts=[[cx0,cy1],[cx0,cy0],[cx1,cy0],[cx1,my-8]],segL=[cy1-cy0,cx1-cx0,my-8-cy0],tot=segL[0]+segL[1]+segL[2],off=g*40;
  for(let s=(off%22);s<tot-4;s+=22){let r=s,k=0;while(k<2&&r>segL[k]){r-=segL[k];k++}const[a,b]=[pts[k],pts[k+1]],L=segL[k],x=a[0]+(b[0]-a[0])*r/L,y=a[1]+(b[1]-a[1])*r/L;
    if(Math.abs(y-my)<16&&Math.abs(x-cx0)<3)continue;dot(x,y,2.6,P.i===1?C.sky:'#5c6c80')}
  ctx.fillStyle=C.bg;ctx.fillRect(cx0-18,my-12,36,24);ln(cx0-16,my-6,cx0+16,my-6,C.ink,3);ln(cx0-9,my+6,cx0+9,my+6,C.ink,6);
  say('+',cx0+22,my-6,{c:C.ink,z:z-1});say(nf(V,0)+' V',cx0-26,my+4,{a:'right',c:C.ink,m:1,z});
  const pw=nar?40:56;ln(cx1-pw/2,my-8,cx1+pw/2,my-8,C.ink,4);ln(cx1-pw/2,my+8,cx1+pw/2,my+8,C.ink,4);
  const ns=Math.round(6*g);for(let i=0;i<ns;i++){const x=cx1-pw/2+pw*(i+.5)/6;say('+',x,my-13,{c:C.yel,z:z-1,w:700});say('−',x,my+25,{c:C.sky,z:z-1,w:700})}
  say(nf(Cc,0)+' μF',cx1+pw/2+8,my+4,{a:'left',c:C.ink,m:1,z});
  const rx=nar?cx0-28:cx0-20,ry=cy1+(nar?20:24);
  say('V = '+nf(vc,1)+' V   Q = C V = '+nf(q,1)+' μC',Math.max(8,rx),ry,{a:'left',c:C.ink,m:1,z});
  say('U so far = ½ Q V = '+nf(Uc,1)+' μJ',Math.max(8,rx),ry+18,{a:'left',c:C.yel,m:1,z});
  // Q–V graph
  const gx0=nar?40:Math.max(cx1+130,W*.52),gx1=W-(nar?16:30),gy0=nar?ry+44:56,gy1=nar?H-44:H-44,X=x=>gx0+x/(V*1.15)*(gx1-gx0),Y=y=>gy1-y/(Qf*1.2)*(gy1-gy0);
  ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);say('Q (μC)',gx0+6,gy0-8,{a:'left',c:C.mute,z:z-1,m:1});
  ln(X(0),Y(0),X(V),Y(Qf),'#4a4a52',1.5,[4,5]);
  if(g>0){ctx.fillStyle='rgba(255,241,184,.28)';ctx.beginPath();ctx.moveTo(X(0),Y(0));ctx.lineTo(X(vc),Y(q));ctx.lineTo(X(vc),Y(0));ctx.fill();ln(X(0),Y(0),X(vc),Y(q),C.sky,3);
    ln(X(vc),Y(q),gx0,Y(q),'#4a4a52',1,[3,4]);dot(X(vc),Y(q),5,C.yel)}
  say('V = '+nf(V,0)+' V',X(V),gy1+16,{c:C.mute,m:1,z:z-1});say(nf(Qf,0),gx0-5,Y(Qf)+4,{a:'right',c:C.mute,m:1,z:z-1});ln(X(V),gy1,X(V),gy1+5,C.mute,1.5);ln(gx0-5,Y(Qf),gx0,Y(Qf),C.mute,1.5);
  if(g>.55)say('area = ½QV',X(vc*.62),Y(q*.22)+4,{c:C.yel,z:z-1,w:600});
  say('slope = C',X(V*.42)-8,Y(Qf*.42)-8,{a:'right',c:C.sky,z:z-1});
  anPCap(P.i===0?'An empty '+nf(Cc,0)+' μF capacitor and a '+nf(V,0)+' V battery':P.i===1?(nar?'Charging: each charge is pushed against a rising V':'Charging: each new charge is pushed on against the voltage already there'):'Stored energy = area under the Q–V line = ½ Q V = '+nf(U,1)+' μJ');
  anPEq('U = ½ C V² = ½ × '+nf(Cc,0)+' μF × '+nf(V,0)+'² = '+nf(U,1)+' μJ');
}

/* ---- Reactance (coil or capacitor on AC): the current sloshes; double f and compare ---- */
function anPReact(v,res,t,ind){
  const nar=W<600,z=nar?11:13,f=v.f,X=res,Vs=10,d=[3,2.5,3,2.5];
  const P=anPPh(t,d),e=easeC(P.f),k=P.i===0?1:P.i===1?1+e:P.i===2?2:2-e;
  const I0=Vs/X,fp=f*k,Xp=ind?X*k:X/k,Ip=Vs/Xp;
  const ie=x=>x/2-Math.sin(Math.PI*x)/(2*Math.PI),cum=P.i===0?P.u:P.i===1?3+P.u+2.5*ie(P.f):P.i===2?6.75+2*P.u:12.75+2*P.u-2.5*ie(P.f),ph=2*Math.PI*.6*(P.n*16.5+cum);
  // circuit
  const cx0=nar?84:96,cx1=nar?W-70:Math.min(330,W*.4),cy0=nar?54:62,cy1=nar?Math.round(H*.36):H-104,my=(cy0+cy1)/2,ch=cy1-cy0;
  ln(cx0,cy0,cx1,cy0,C.wire,3);ln(cx0,cy1,cx1,cy1,C.wire,3);ln(cx0,cy0,cx0,cy1,C.wire,3);
  const gap=ind?Math.min(70,ch*.6):16;ln(cx1,cy0,cx1,my-gap/2,C.wire,3);ln(cx1,my+gap/2,cx1,cy1,C.wire,3);
  const per=2*(cx1-cx0)+2*ch,A=26*(Ip/I0)/k*(ind?1:1),n=16,disp=A*Math.sin(ph);
  for(let i=0;i<n;i++){let s=((i/n*per+disp)%per+per)%per;let x,y;
    if(s<cx1-cx0){x=cx0+s;y=cy0}else if((s-=cx1-cx0)<ch){x=cx1;y=cy0+s}else if((s-=ch)<cx1-cx0){x=cx1-s;y=cy1}else{s-=cx1-cx0;x=cx0;y=cy1-s}
    if(Math.abs(x-cx1)<3&&Math.abs(y-my)<gap/2+4)continue;if(Math.abs(x-cx0)<3&&Math.abs(y-my)<22)continue;dot(x,y,3,C.sky)}
  // AC source
  ctx.fillStyle=C.bg;ctx.beginPath();ctx.arc(cx0,my,18,0,7);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();for(let i=0;i<=20;i++){const x=cx0-10+i;const y=my-6*Math.sin(i/20*2*Math.PI);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  say(nf(Vs,0)+' V AC',cx0-24,my+4,{a:'right',c:C.ink,m:1,z:z-1});
  if(ind){ctx.strokeStyle=C.acc;ctx.lineWidth=2.5;const nl=5,hh=gap/nl;for(let i=0;i<nl;i++){ctx.beginPath();ctx.arc(cx1,my-gap/2+hh*(i+.5),hh/2,-Math.PI/2,Math.PI/2);ctx.stroke()}
    say(nf(v.L,2)+' H',cx1+16,my+4,{a:'left',c:C.ink,m:1,z})}
  else{const pw=nar?34:44,qq=Math.sin(ph);ln(cx1-pw/2,my-8,cx1+pw/2,my-8,C.ink,4);ln(cx1-pw/2,my+8,cx1+pw/2,my+8,C.ink,4);
    const ns=Math.round(4*Math.abs(qq));for(let i=0;i<ns;i++){const x=cx1-pw/2+pw*(i+.5)/4;say(qq>0?'+':'−',x,my-13,{c:qq>0?C.yel:C.sky,z:z-1,w:700});say(qq>0?'−':'+',x,my+25,{c:qq>0?C.sky:C.yel,z:z-1,w:700})}
    say(nf(v.C,0)+' μF',cx1+pw/2+8,my+4,{a:'left',c:C.ink,m:1,z})}
  // ammeter on the top wire
  const ax=(cx0+cx1)/2;ctx.fillStyle=C.bg;ctx.beginPath();ctx.arc(ax,cy0,13,0,7);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();say('A',ax,cy0+5,{c:C.ink,z:12,w:600});
  const nm=ind?'XL':'XC',ry=cy1+(nar?20:24);
  say('f = '+nf(fp,0)+' Hz   '+nm+' = '+nf(Xp,1)+' Ω',nar?10:cx0-40,ry,{a:'left',c:C.ink,m:1,z});
  say('current I = '+nf(Vs,0)+' V ÷ '+nm+' = '+nf(Ip,3)+' A',nar?10:cx0-40,ry+18,{a:'left',c:C.sky,m:1,z});
  // X against f
  const gx0=nar?48:Math.max(cx1+90,W*.56),gx1=W-(nar?16:30),gy0=nar?ry+50:54,gy1=H-44,fm=f*2.5,xm=ind?X*2.7:X*3.2,Xf=x=>gx0+x/fm*(gx1-gx0),Yf=y=>gy1-y/xm*(gy1-gy0);
  ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);say(nm+' (Ω)',gx0+6,gy0-8,{a:'left',c:C.mute,z:z-1,m:1});
  ctx.strokeStyle=C.acc;ctx.lineWidth=2.5;ctx.beginPath();let pen=false;for(let i=1;i<=150;i++){const ff=fm*i/150,xx=ind?X*ff/f:X*f/ff;if(xx>xm){pen=false;continue}pen?ctx.lineTo(Xf(ff),Yf(xx)):ctx.moveTo(Xf(ff),Yf(xx));pen=true}ctx.stroke();
  for(const[ff,xx,lab]of[[f,X,nf(f,0)+' Hz'],[2*f,ind?2*X:X/2,nf(2*f,0)+' Hz']]){ln(Xf(ff),Yf(xx),Xf(ff),gy1,'#4a4a52',1,[3,4]);ln(gx0,Yf(xx),Xf(ff),Yf(xx),'#4a4a52',1,[3,4]);dot(Xf(ff),Yf(xx),4,C.ink);say(lab,Xf(ff),gy1+16,{c:C.mute,m:1,z:z-1});say(nf(xx,1),gx0-5,Yf(xx)+4,{a:'right',c:C.mute,m:1,z:z-1})}
  dot(Xf(fp),Yf(Xp),7,C.yel);
  const cap0=(ind?'AC at '+nf(f,0)+' Hz through a '+nf(v.L,2)+' H coil':'AC at '+nf(f,0)+' Hz through a '+nf(v.C,0)+' μF capacitor')+': '+nm+' = '+nf(X,1)+' Ω';
  anPCap(P.i===0?cap0:P.i===1?'Raising the frequency…':P.i===2?(ind?'Double f: XL doubles, the current halves':'Double f: XC halves, the current doubles'):'Back to '+nf(f,0)+' Hz');
  anPEq(ind?'XL = 2π f L = 2π × '+nf(f,0)+' × '+nf(v.L,2)+' = '+nf(X,1)+' Ω':'XC = 1 ÷ (2π f C) = 1 ÷ (2π × '+nf(f,0)+' × '+nf(v.C,0)+' μF) = '+nf(X,1)+' Ω');
}
function anPXl(v,res,t){anPReact(v,res,t,1)}
function anPXc(v,res,t){anPReact(v,res,t,0)}

/* ---- LC oscillation: energy sloshes between the capacitor and the coil ---- */
function anPLc(v,res,t){
  const nar=W<600,z=nar?11:13,L=v.L,Cu=v.C,f0=res,Tv=4,ph=2*Math.PI*t/Tv,q=Math.cos(ph),ii=Math.sin(ph);
  const cx0=nar?84:120,cx1=nar?W*.66:Math.min(300,W*.4),cy0=nar?58:64,cy1=nar?Math.round(H*.44):H-92,my=(cy0+cy1)/2,ch=cy1-cy0,gap=Math.min(70,ch*.6);
  ln(cx0,cy0,cx1,cy0,C.wire,3);ln(cx0,cy1,cx1,cy1,C.wire,3);ln(cx0,cy0,cx0,my-8,C.wire,3);ln(cx0,my+8,cx0,cy1,C.wire,3);ln(cx1,cy0,cx1,my-gap/2,C.wire,3);ln(cx1,my+gap/2,cx1,cy1,C.wire,3);
  // capacitor (left) with charge and field
  const pw=nar?40:50;ln(cx0-pw/2,my-8,cx0+pw/2,my-8,C.ink,4);ln(cx0-pw/2,my+8,cx0+pw/2,my+8,C.ink,4);
  const ns=Math.round(5*Math.abs(q));for(let i=0;i<ns;i++){const x=cx0-pw/2+pw*(i+.5)/5;say(q>0?'+':'−',x,my-13,{c:q>0?C.yel:C.sky,z:z-1,w:700});say(q>0?'−':'+',x,my+25,{c:q>0?C.sky:C.yel,z:z-1,w:700})}
  ctx.globalAlpha=q*q;for(let i=0;i<4;i++){const x=cx0-pw/2+pw*(i+.5)/4;ln(x,my-5,x,my+5,C.yel,1.5)}ctx.globalAlpha=1;
  // coil (right) with magnetic field loops
  ctx.strokeStyle=C.acc;ctx.lineWidth=2.5;const nl=5,hh=gap/nl;for(let i=0;i<nl;i++){ctx.beginPath();ctx.arc(cx1,my-gap/2+hh*(i+.5),hh/2,-Math.PI/2,Math.PI/2);ctx.stroke()}
  ctx.globalAlpha=ii*ii;ctx.strokeStyle=C.mint;ctx.lineWidth=1.5;for(const r of[1,1.6]){ctx.beginPath();ctx.ellipse(cx1+4,my,14*r,gap*.55*r,0,0,7);ctx.stroke()}ctx.globalAlpha=1;
  // charge flow: dots displaced in step with q, fastest when q = 0
  const per=2*(cx1-cx0)+2*ch,n=18,disp=-26*q;
  for(let i=0;i<n;i++){let s=((i/n*per+disp)%per+per)%per,x,y;
    if(s<cx1-cx0){x=cx0+s;y=cy0}else if((s-=cx1-cx0)<ch){x=cx1;y=cy0+s}else if((s-=ch)<cx1-cx0){x=cx1-s;y=cy1}else{s-=cx1-cx0;x=cx0;y=cy1-s}
    if(Math.abs(x-cx1)<3&&Math.abs(y-my)<gap/2+3)continue;if(Math.abs(x-cx0)<3&&Math.abs(y-my)<12)continue;dot(x,y,3,C.sky)}
  if(Math.abs(ii)>.08){const al=40*Math.abs(ii),ax=(cx0+cx1)/2,dir=Math.sign(ii);arrow(ax-dir*al/2,cy0-14,ax+dir*al/2,cy0-14,C.mint,3);say('current',ax,cy0-26,{c:C.mint,z:z-1})}
  say('C = '+nf(Cu,0)+' μF',cx0-pw/2-6,my+4,{a:'right',c:C.ink,m:1,z:z-1});say('L = '+nf(L,2)+' H',cx1+34,my+4,{a:'left',c:C.ink,m:1,z:z-1});
  // energy bars
  const bx0=nar?24:cx1+100,by=nar?H-90:H-70,bh=nar?Math.max(60,by-(cy1+56)):by-70,bw=nar?30:34,gp=nar?(W-48-3*bw)/2:32;
  const bars=[['electric',q*q,C.yel],['magnetic',ii*ii,C.mint],['total',1,C.ink]];
  bars.forEach(([lab,fr,col],j)=>{const x=bx0+j*(bw+gp);ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(x,by-bh,bw,bh);ctx.fillStyle=col;ctx.fillRect(x+2,by-bh*fr,bw-4,bh*fr);say(lab,x+bw/2,by+16,{c:col,z:z-1});say(Math.round(fr*100)+'%',x+bw/2,by-bh-8,{c:col,m:1,z:z-1})});
  if(!nar){const tx=bx0+3*bw+2*gp+40,tx1=W-24;if(tx1-tx>120){const ty=by-bh/2,ta=bh*.42;ln(tx,ty,tx1,ty,C.wire,1.5);ln(tx,by-bh,tx,by,C.wire,1.5);
    for(const[fn,col]of[[x=>Math.cos(x),C.yel],[x=>Math.sin(x),C.mint]]){ctx.strokeStyle=col;ctx.lineWidth=2;ctx.beginPath();for(let i=0;i<=80;i++){const a=i/80*3*Math.PI;i?ctx.lineTo(tx+(tx1-tx)*i/80,ty-ta*fn(a)):ctx.moveTo(tx,ty-ta)}ctx.stroke()}
    const cxp=tx+(tx1-tx)*((ph%(3*Math.PI))/(3*Math.PI));ln(cxp,by-bh,cxp,by,C.acc,1,[3,3]);say('charge q',tx+4,by-bh-8,{a:'left',c:C.yel,z:z-1});say('current i',tx1,by-bh-8,{a:'right',c:C.mint,z:z-1})}}
  const Tr=1/f0;say('Real f₀ = '+nf(f0,1)+' Hz (T = '+(Tr<1?nf(Tr*1000,2)+' ms':nf(Tr,2)+' s')+'), shown '+nf(Tv*f0,0)+'× slower',nar?W/2:(cx0+cx1)/2,nar?cy1+24:cy1+30,{c:C.mute,z:z-1});
  const seg=Math.floor(((ph/(2*Math.PI))%1)*8+.5)%8;
  const caps=['Capacitor fully charged: all the energy is in its electric field','Discharging: current builds up in the coil','Capacitor empty, current maximum: energy in the magnetic field','The coil keeps the current going and charges C the other way','Fully charged the other way round','Discharging back through the coil','Current maximum the other way: energy in the coil again','Recharging to where it started'];
  anPCap(caps[seg]);
  anPEq('f₀ = 1 ÷ (2π √(L C)) = 1 ÷ (2π √('+nf(L,2)+' × '+nf(Cu*1e-6,6)+')) = '+nf(f0,1)+' Hz');
}

/* ---- Torque: a spanner pushed at angle θ; only F sin θ turns it ---- */
function anPTorque(v,res,t){
  const nar=W<600,z=nar?11:13,r=v.r,F=v.F,thd=v.th,th=thd*Math.PI/180,sn=anPCl(Math.sin(th)),cs=anPCl(Math.cos(th)),tau=r*F*sn;
  const P=anPPh(t,[1.8,2.6,2.6,1.6]),rotMax=tau>1e-9?Math.min(.15,.05+tau/150):0,rot=P.i===1?rotMax*easeC(P.f):P.i===2?rotMax:P.i===3?rotMax*(1-easeC(P.f)):0;
  const px=W*(nar?.24:.16),py=Math.round(H*(nar?.66:.72)),Lmax=nar?W*.56:Math.min(W*.36,270),Lr=r*Math.min(nar?120:200,Lmax/r),ex=px+Lr*Math.cos(rot),ey=py-Lr*Math.sin(rot);
  const Lf=(nar?36:46)+(nar?50:66)*F/100,fa=rot+th,fx=ex+Lf*Math.cos(fa),fy=ey-Lf*Math.sin(fa);
  // line of action and perpendicular distance (phase 2)
  if(P.i===2||P.i===3){const dx=Math.cos(fa),dy=-Math.sin(fa),pr=(px-ex)*dx+(py-ey)*dy,ftx=ex+pr*dx,fty=ey+pr*dy;
    ctx.save();ctx.beginPath();ctx.rect(0,40,W,H-70);ctx.clip();ln(ex-dx*400,ey-dy*400,ex+dx*400,ey+dy*400,'#4a4a52',1.5,[6,5]);ctx.restore();if(Math.abs(sn)>.02){ln(px,py,ftx,fty,C.sky,3);dot(ftx,fty,3.5,C.sky);
    const hz=Math.abs(fty-py)<30;say('r sin θ = '+nf(r*sn,2)+' m',(px+ftx)/2+(hz?0:10),(py+fty)/2+(hz?44:0),{a:hz?'center':'left',c:C.sky,m:1,z:z-1})}}
  // spanner
  ctx.strokeStyle='#8f9098';ctx.lineWidth=12;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(ex,ey);ctx.stroke();ctx.lineCap='butt';
  ctx.fillStyle='#8f9098';ctx.beginPath();ctx.arc(px,py,20,0,7);ctx.fill();
  ctx.fillStyle='#2a2a30';ctx.beginPath();for(let i=0;i<6;i++){const a=rot+i*Math.PI/3;ctx.lineTo(px+10*Math.cos(a),py-10*Math.sin(a))}ctx.fill();dot(px,py,3,C.ink);
  say('pivot',px-44,py+5,{a:'right',c:C.mute,z:z-1});
  const mx=(px+ex)/2,my=(py+ey)/2;say('r = '+nf(r,2)+' m',mx+Math.sin(rot)*22,my+Math.cos(rot)*22+6,{c:C.ink,m:1,z:z-1});
  // force and its components
  const frt=Math.cos(fa)>=.2,along=Math.abs(sn)<.02;arrow(ex,ey,fx,fy,C.acc,3);
  if(along)say('F = '+nf(F,0)+' N',(ex+fx)/2,Math.min(ey,fy)-14,{c:C.acc,m:1,z});else say('F = '+nf(F,0)+' N',fx+(frt?8:-8),fy-8,{a:frt?'left':'right',c:C.acc,m:1,z});
  if(P.i>=1&&P.i<3){const pa=rot+Math.PI/2,Lp=Lf*sn,La=Lf*cs;
    if(Math.abs(La)>3&&!along){ln(ex,ey,ex+La*Math.cos(rot),ey-La*Math.sin(rot),C.mute,2,[5,4]);say('F cos θ',ex+La*Math.cos(rot)+(La>0?6:0),ey-La*Math.sin(rot)+(La>0?16:24),{a:La>0?'left':'center',c:C.mute,z:z-1})}
    if(Lp>3){arrow(ex,ey,ex+Lp*Math.cos(pa),ey-Lp*Math.sin(pa),C.yel,4);const lr=frt;if(Math.abs(cs)>.05)say('F sin θ',ex+Lp*Math.cos(pa)+(lr?-8:8),ey-Lp*Math.sin(pa)-6,{a:lr?'right':'left',c:C.yel,z:z-1,w:600})}}
  if(th>.02&&th<Math.PI-.02){anPArc(ex,ey,18,-rot,-(rot+th),C.mute,1.5);say('θ',ex+30*Math.cos(rot+th/2),ey-30*Math.sin(rot+th/2)+4,{c:C.mute,z:z-1})}
  if(tau>1e-9)anPCurl(px,py,34,Math.PI*1.45,Math.PI*.62,C.yel,2+Math.min(4,tau/25));
  // read-outs
  const rows=[['r = '+nf(r,2)+' m,  F = '+nf(F,0)+' N,  θ = '+nf(thd,0)+'°',C.ink],['F sin θ = '+nf(F*sn,2)+' N (turns it)',C.yel],['F cos θ = '+nf(F*cs,2)+' N (pulls on pivot)',C.mute],['τ = '+nf(tau,2)+' N·m'+(tau>1e-9?' (anticlockwise)':' (no turning)'),C.yel]];
  const rx=nar?12:W*.64;rows.forEach(([s,c],i)=>say(s,rx,(nar?46:62)+i*(nar?17:22),{a:'left',c,m:1,z:nar?z:12}));
  anPCap(tau<1e-9?'Force along the spanner (θ = '+nf(thd,0)+'°): it cannot turn it, τ = 0':P.i===0?'Push on the spanner at θ = '+nf(thd,0)+'° to it':P.i===1?'Only the part F sin θ, at right angles, turns it':P.i===2?'Same answer: F × perpendicular distance r sin θ':'Torque τ = r F sin θ = '+nf(tau,2)+' N·m');
  anPEq('τ = r F sin θ = '+nf(r,2)+' × '+nf(F,0)+' × sin '+nf(thd,0)+'° = '+nf(tau,2)+' N·m');
}

/* ---- Angular momentum: a skater pulls her arms in; I falls, ω rises, L stays the same ---- */
function anPAngmom(v,res,t){
  const nar=W<600,z=nar?11:13,I0=v.I,w0=v.w,L=I0*w0,d=[2.2,1.6,2.6,1.6],P=anPPh(t,d),Iin=I0/3;
  const Iat=(i,f)=>i===0?I0:i===1?I0-(I0-Iin)*easeC(f):i===2?Iin:Iin+(I0-Iin)*easeC(f);
  const I=Iat(P.i,P.f),w=L/I,sc=Math.min(1,(.7+.08*w0)/w0);
  // rotation angle: integrate ω over the loop (shown slowed down if sc < 1)
  let ang=0,tot=0;const st=.02;let acc=0;
  for(let i=0;i<d.length;i++){for(let u=0;u<d[i];u+=st){const dw=L/Iat(i,(u+st/2)/d[i])*sc*st;tot+=dw;if(i<P.i||(i===P.i&&u+st<=P.u))acc+=dw}}
  ang=(P.n*tot+acc)%(2*Math.PI);
  const cx=nar?W/2:W*.28,cy=nar?Math.round(H*.36):Math.round(H*.5+4),Ra=nar?Math.min(W*.3,H*.2):Math.min(H*.3,W*.2),ra=Ra*Math.sqrt(I/I0);
  ctx.strokeStyle='#3a3a42';ctx.lineWidth=1.5;ctx.setLineDash([4,6]);ctx.beginPath();ctx.arc(cx,cy,ra,0,7);ctx.stroke();ctx.setLineDash([]);
  const ux=Math.cos(-ang),uy=Math.sin(-ang);
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-ang);ctx.fillStyle=C.lil;ctx.beginPath();ctx.ellipse(0,0,22,13,0,0,7);ctx.fill();ctx.restore();
  for(const s of[1,-1]){ln(cx+s*ux*18,cy+s*uy*18,cx+s*ux*ra,cy+s*uy*ra,C.lil,6);dot(cx+s*ux*ra,cy+s*uy*ra,8,C.mint)}
  dot(cx,cy,10,C.ink);
  anPCurl(cx,cy,Ra+12,Math.PI*.22,-Math.PI*.22,C.acc,2.5);say('ω',cx+Ra+24,cy+5,{a:'left',c:C.acc,z});
  say('top view'+(sc<.999?', slowed down':''),nar?10:cx-Ra-10,nar?46:52,{a:'left',c:C.mute,z:z-1});
  // I, ω and L bars
  const rows=[['I',I/I0,nf(I,2)+' kg·m²',C.sky],['ω',w/(3*w0),nf(w,2)+' rad/s',C.mint],[nar?'L':'L = I ω',1,nf(L,2)+' kg·m²/s',C.yel]];
  const bx=nar?30:W*.58,bw=nar?W-30-112:Math.min(220,W*.42-150),by=nar?Math.round(H*.66):Math.round(H*.3),gp=nar?26:44;
  rows.forEach(([lab,fr,val,col],j)=>{const y=by+j*gp;say(lab,bx-8,y+9,{a:'right',c:col,z,m:1});anPHBar(bx,y,bw,12,fr,col);say(val,bx+bw+8,y+10,{a:'left',c:col,m:1,z})});
  if(!nar)say('no outside torque, so L cannot change',bx,by+3*gp+4,{a:'left',c:C.mute,z:z-1});
  anPCap(P.i===0?'Arms out: I = '+nf(I0,2)+' kg·m², ω = '+nf(w0,2)+' rad/s':P.i===1?'Pulling the arms in: I falls, so ω must rise':P.i===2?'Arms in: I is a third, ω is 3×, L is unchanged':'Arms out again: she slows down');
  anPEq('L = I ω = '+nf(I,2)+' × '+nf(w,2)+' = '+nf(L,2)+' kg·m²/s');
}

/* ---- Impulse: a force for time t changes the speed from u to v; F–t area = Δp ---- */
function anPImpulse(v,res,t){
  const nar=W<600,z=nar?11:13,m=v.m,u=v.u,vf=v.v,T=v.t,F=res,dp=m*(vf-u);
  const P=anPPh(t,[1.2,2,2,2.4]),pu=P.i===0?0:P.i===1?P.f:1,vc=u+(vf-u)*pu;
  const disp=P.i===0?u*P.u:P.i===1?1.2*u+(u*P.u+(vf-u)*P.u*P.u/4):P.i===2?1.2*u+(u+vf)+vf*P.u:1.2*u+(u+vf)+2*vf+vf*P.u,tot=1.2*u+(u+vf)+4.4*vf;
  const gy=nar?Math.round(H*.3):Math.round(H*.4),br=nar?11:14,x0=nar?76:96,x1=W-(nar?30:50),sc=tot>0?Math.min(40,(x1-x0)/tot):0,bx=x0+disp*sc;
  anPGround(gy);dot(bx,gy-br,br,C.lil);say(nf(m,1)+' kg',bx,gy+26,{c:C.lil,m:1,z:z-1});
  if(Math.abs(vc)>.05){const sv=Math.min(5,90/Math.max(u,vf)),L=8+vc*sv;arrow(bx-L/2,gy-2*br-14,bx+L/2,gy-2*br-14,C.acc,3)}
  say('speed '+nf(vc,1)+' m/s',bx,gy-2*br-26,{c:C.acc,m:1,z:z-1});
  if(P.i===1&&Math.abs(F)>1e-9){const s=Math.sign(F),L=nar?40:56;if(s>0)arrow(bx-br-L-4,gy-br,bx-br-4,gy-br,C.yel,5);else arrow(bx+br+L+4,gy-br,bx+br+4,gy-br,C.yel,5);
    say('F',s>0?bx-br-L/2-4:bx+br+L/2+4,gy-br-12,{c:C.yel,z,w:600})}
  // F–t graph: rectangle area = impulse; ghost of the same Δp over 3t
  const gx0=nar?40:60,gx1=nar?W-16:W*.54,gy0=nar?gy+50:gy+44,gy1=nar?H-128:H-50,tm=3.4*T,Fm=Math.abs(F)*1.25||1,Xg=x=>gx0+x/tm*(gx1-gx0),Yg=y=>gy1-y/Fm*(gy1-gy0);
  ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);say('|F| (N)',gx0+6,gy0+4,{a:'left',c:C.mute,z:z-1,m:1});
  if(Math.abs(F)>1e-9){ctx.fillStyle='rgba(255,241,184,.35)';ctx.fillRect(Xg(0),Yg(Math.abs(F)),Xg(T*pu)-Xg(0),gy1-Yg(Math.abs(F)));ctx.strokeStyle=C.yel;ctx.lineWidth=2;ctx.strokeRect(Xg(0),Yg(Math.abs(F)),Xg(T)-Xg(0),gy1-Yg(Math.abs(F)));
    say(nf(T,2)+' s',Xg(T),gy1+16,{c:C.mute,m:1,z:z-1});say(nf(Math.abs(F),1),gx0-5,Yg(Math.abs(F))+4,{a:'right',c:C.yel,m:1,z:z-1});
    if(P.i===3){ctx.fillStyle='rgba(185,242,220,.18)';ctx.fillRect(Xg(0),Yg(Math.abs(F)/3),Xg(3*T)-Xg(0),gy1-Yg(Math.abs(F)/3));ctx.strokeStyle=C.mint;ctx.setLineDash([5,4]);ctx.strokeRect(Xg(0),Yg(Math.abs(F)/3),Xg(3*T)-Xg(0),gy1-Yg(Math.abs(F)/3));ctx.setLineDash([]);
      say(nf(3*T,2)+' s',Xg(3*T),gy1+16,{c:C.mint,m:1,z:z-1});say('F/3',Xg(3*T)+6,Yg(Math.abs(F)/3)+4,{a:'left',c:C.mint,z:z-1})}
    if(pu>.5)say('area = '+nf(Math.abs(dp),1)+' N·s',Xg(T)+8,Yg(Math.abs(F)*.6),{a:'left',c:C.yel,z:z-1})}
  // read-outs
  const rows=[['m = '+nf(m,1)+' kg, u = '+nf(u,1)+' → v = '+nf(vf,1)+' m/s',C.ink],['Δp = m(v − u) = '+nf(dp,2)+' kg·m/s',C.ink],['acting for t = '+nf(T,2)+' s',C.mute],['F = Δp ÷ t = '+nf(F,2)+' N',C.yel]];
  if(nar)rows.forEach(([s,c],i)=>say(s,12,H-94+i*15,{a:'left',c,m:1,z:10}));else rows.forEach(([s,c],i)=>say(s,W*.6,gy+60+i*22,{a:'left',c,m:1,z:12}));
  const none=Math.abs(F)<1e-9;
  anPCap(none?'v = u: no change in momentum, so no force is needed':P.i===0?'Before: moving at u = '+nf(u,1)+' m/s':P.i===1?(F>0?'A force acts for '+nf(T,2)+' s and speeds it up':'A force against the motion acts for '+nf(T,2)+' s'):P.i===2?'After: v = '+nf(vf,1)+' m/s. Impulse F t = change in momentum':(nar?'Same Δp over 3t needs only F/3':'Same Δp over 3× the time needs only ⅓ of the force (a soft catch)'));
  anPEq('F = m(v − u) ÷ t = '+nf(m,1)+' × ('+nf(vf,1)+' − '+nf(u,1)+') ÷ '+nf(T,2)+' = '+nf(F,2)+' N');
}

/* ---- Recoil: gun and bullet start at rest; equal and opposite momentum ---- */
function anPRecoil(v,res,t){
  const nar=W<600,z=nar?11:13,mb=v.m/1000,u=v.u,M=v.M,V=res,p=mb*u;
  const P=anPPh(t,[1.6,.3,2.8,1.6]),tau=P.i<1?0:P.i===1?P.u:.3+(P.i===2?P.u:2.8+P.u);
  const cy=Math.round(H*(nar?.36:.42)),gl=nar?110:150,mx0=W*(nar?.56:.5),shift=Math.min(nar?60:120,Math.min(60,14*V)*tau),gx=mx0-shift;
  // gun (muzzle at gx)
  ctx.fillStyle='#8f9098';ctx.fillRect(gx-gl*.55,cy-6,gl*.55,8);ctx.fillStyle='#b8b9c0';ctx.beginPath();ctx.roundRect(gx-gl*.85,cy-10,gl*.36,18,3);ctx.fill();
  ctx.fillStyle='#6b6b75';ctx.beginPath();ctx.moveTo(gx-gl*.85,cy-8);ctx.lineTo(gx-gl,cy-2);ctx.lineTo(gx-gl,cy+22);ctx.lineTo(gx-gl*.82,cy+8);ctx.fill();
  ctx.strokeStyle='#6b6b75';ctx.lineWidth=2;ctx.beginPath();ctx.arc(gx-gl*.6,cy+12,6,0,Math.PI);ctx.stroke();
  say('gun '+nf(M,1)+' kg',gx-gl*.5,cy-20,{c:C.ink,m:1,z:z-1});
  // bullet
  const bxp=mx0+(tau>0?(nar?260:520)*tau:0)+4;
  if(bxp<W+20){ctx.fillStyle=C.yel;ctx.beginPath();ctx.roundRect(bxp,cy-5,14,6,3);ctx.fill();if(tau===0)say('bullet '+nf(v.m,0)+' g',bxp+8,cy+24,{c:C.yel,m:1,z:z-1})}
  if(P.i===1){ctx.fillStyle='rgba(255,200,120,.8)';ctx.beginPath();ctx.arc(mx0+6,cy-2,10+30*P.f,0,7);ctx.fill()}
  if(tau>0&&V>0){const L=Math.min(80,10+V*6);arrow(gx-gl*.5+L/2,cy+40,gx-gl*.5-L/2,cy+40,C.acc,3);say('V = '+nf(V,2)+' m/s',gx-gl*.5,cy+60,{c:C.acc,m:1,z:z-1})}
  if(tau>0&&bxp<W-40)say('u = '+nf(u,0)+' m/s →',Math.min(W-60,bxp+20),cy-12,{a:'left',c:C.acc,m:1,z:z-1});
  // momentum arrows: equal length, opposite ways
  const py=nar?H-96:H-60,Lp=nar?100:150,ox=W/2;
  ln(ox,py-14,ox,py+14,C.mute,1.5);
  if(P.i>=2){arrow(ox,py,ox+Lp,py,C.yel,4);arrow(ox,py,ox-Lp,py,C.yel,4);
    say('bullet: +'+nf(p,2),ox+Lp/2,py-10,{c:C.yel,m:1,z:z-1});say('gun: −'+nf(M*V,2),ox-Lp/2,py-10,{c:C.yel,m:1,z:z-1});say('total = 0 kg·m/s',ox,py+24,{c:C.ink,m:1,z:z-1})}
  else say('total momentum = 0',ox,py+4,{c:C.mute,m:1,z:z-1});
  if(tau>0)say('speeds not to scale',nar?W-8:W-16,nar?46:52,{a:'right',c:C.mute,z:z-1});
  anPCap(P.i===0?'Before: gun and bullet at rest, total momentum 0':P.i===1?'Fire!':P.i===2?'Bullet p = '+nf(mb,3)+' × '+nf(u,0)+' = '+nf(p,2)+'; gun p = '+nf(M,1)+' × '+nf(V,2)+' backwards':'Total momentum is still 0, so M V = m u');
  anPEq('V = m u ÷ M = '+nf(mb,3)+' × '+nf(u,0)+' ÷ '+nf(M,1)+' = '+nf(V,2)+' m/s');
}

/* ---- Weight: the same person on two worlds' scales ---- */
function anPWeight(v,res,t){
  const nar=W<600,z=nar?11:13,m=v.m,g=v.g,Wt=m*g;
  const near=(a,b)=>Math.abs(a-b)<.05,here=near(g,9.8)?'On Earth':near(g,1.6)?'On the Moon':'This planet',cg=near(g,1.6)?9.8:g>=5?1.6:9.8,cn=cg===1.6?'On the Moon':'On Earth';
  const P=anPPh(t,[1.4,1.6,3.6]),st=P.i===0?0:P.i===1?easeC(P.f):1,Wm=Math.max(Wt,m*cg);
  const pans=[{x:W*.27,g,lab:here,col:C.yel},{x:W*.73,g:cg,lab:cn,col:C.ink}];
  const gy=nar?Math.round(H*.7):H-78,ph=nar?100:110;
  for(const o of pans){const x=o.x,w=m*o.g,dn=Math.min(6,w/Wm*6)*st,lift=(1-st)*26,sy=gy-18+dn;
    anPGround(gy,x-W*.2,x+W*.2);
    ctx.fillStyle='#2a2a30';ctx.fillRect(x-40,gy-18,80,18);ctx.fillStyle='#cfd0d6';ctx.fillRect(x-42,sy-4,84,5);
    ctx.fillStyle='#000';ctx.fillRect(x-28,gy-15,56,12);say(nf(w*st,0)+' N',x,gy-5,{c:o.col,m:1,z:10,w:600});
    const fy=sy-4-lift,hy=fy-ph;ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,hy+11,11,0,7);ctx.stroke();
    ln(x,hy+22,x,fy-ph*.45,C.ink,3);ln(x,fy-ph*.45,x-12,fy,C.ink,3);ln(x,fy-ph*.45,x+12,fy,C.ink,3);ln(x,hy+34,x-16,hy+58,C.ink,3);ln(x,hy+34,x+16,hy+58,C.ink,3);
    say(nf(m,0)+' kg',x+20,hy+14,{a:'left',c:C.lil,m:1,z:z-1});
    if(st>0){const L=(nar?12:14)+(nar?42:50)*w/Wm;arrow(x-34,hy+40,x-34,hy+40+L,o.col,3);say('W',x-42,hy+40+L/2,{a:'right',c:o.col,z:z-1})}
    say(o.lab+' (g = '+nf(o.g,1)+')',x,nar?52:54,{c:o.col===C.yel?C.yel:C.mute,z,w:600});
    say('W = '+nf(m,0)+' × '+nf(o.g,1)+' = '+nf(w,0)+' N',x,gy+26,{c:o.col,m:1,z})}
  anPCap(P.i===0?'Same person, same mass: m = '+nf(m,0)+' kg everywhere':P.i===1?'Stepping on the scales…':(nar?'W = m g: '+nf(Wt,0)+' N here, '+nf(m*cg,0)+' N '+(cg===1.6?'on the Moon':'on Earth'):'Weight = m g: '+nf(Wt,0)+' N here but '+nf(m*cg,0)+' N '+(cg===1.6?'on the Moon':'on Earth')));
  anPEq('W = m g = '+nf(m,0)+' × '+nf(g,1)+' = '+nf(Wt,0)+' N');
}

/* ---- g at height h: a satellite rises and the pull of gravity shrinks ---- */
function anPGh(v,res,t){
  const nar=W<600,z=nar?11:13,h=Math.max(0,v.h),R=6371,P=anPPh(t,[1.2,3,3.4]),hc=h*(P.i===0?0:P.i===1?easeC(P.f):1),gc=9.8*(R/(R+hc))**2;
  const hv=Math.max(h,1500),Rp=nar?Math.min(56,(W-40)/(2+hv/R+.3)):Math.min((H-130)/2,(W*.46)/(1+(1+hv/R)+.2)),ex=(nar?16:24)+Rp,ey=nar?Math.round(42+Rp+14):Math.round(H/2+6);
  const gr=ctx.createRadialGradient(ex-Rp*.3,ey-Rp*.3,Rp*.1,ex,ey,Rp);gr.addColorStop(0,'#5f8fc4');gr.addColorStop(1,'#1d3554');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(ex,ey,Rp,0,7);ctx.fill();
  dot(ex,ey,2.5,C.ink);say('Earth',ex,ey-Rp*.45,{c:C.ink,z:z-1});
  const sx=ex+Rp*(1+hc/R),sy=ey;ln(ex-Rp,ey,ex,ey,C.ink,1.5,[4,3]);say('R = 6371 km',ex-Rp/2,ey-6,{c:C.ink,m:1,z:z-2});
  if(hc>0){const hy=ey-26;ln(ex+Rp,hy,sx,hy,C.sky,1.5);ln(ex+Rp,hy-5,ex+Rp,hy+5,C.sky,1.5);ln(sx,hy-5,sx,hy+5,C.sky,1.5);say('h = '+nf(hc,0)+' km',Math.max(ex+Rp+40,(ex+Rp+sx)/2),hy-10,{c:C.sky,m:1,z:z-1})}
  ctx.fillStyle=C.acc;ctx.fillRect(sx-5,sy-5,10,10);ctx.fillStyle=C.sky;ctx.fillRect(sx-5,sy-14,10,6);ctx.fillRect(sx-5,sy+8,10,6);
  const La=Math.max(14,(nar?50:70)*gc/9.8);arrow(sx+La+12,sy+22,sx+12,sy+22,C.yel,3);say('g = '+nf(gc,2),sx+La+20,sy+26,{a:'left',c:C.yel,m:1,z:z-1});
  const ry=ey+Math.min(52,Rp*.8),rx=ex+Math.sqrt(Rp*Rp-(ry-ey)**2)+4,Lr=nar?50:70;ctx.globalAlpha=.4;arrow(rx+Lr,ry,rx,ry,C.yel,2);ctx.globalAlpha=1;say('9.8 at the surface',rx+Lr+8,ry+4,{a:'left',c:C.mute,z:z-2});
  // graph of g against h
  const hm=Math.max(h*1.3,2000),gx0=nar?44:Math.max(W*.6,ex+Rp*(1+hv/R)+120),gx1=W-(nar?16:28),gy0=nar?ey+Rp+60:56,gy1=H-44,X=x=>gx0+x/hm*(gx1-gx0),Y=y=>gy1-y/10.5*(gy1-gy0);
  ln(gx0,gy1,gx1,gy1,C.wire,2);ln(gx0,gy0,gx0,gy1,C.wire,2);say('g (m/s²)',gx0+6,gy0-8,{a:'left',c:C.mute,z:z-1,m:1});
  ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.beginPath();for(let i=0;i<=120;i++){const hh=hm*i/120,y=9.8*(R/(R+hh))**2;i?ctx.lineTo(X(hh),Y(y)):ctx.moveTo(X(hh),Y(y))}ctx.stroke();
  say('9.8',gx0-5,Y(9.8)+4,{a:'right',c:C.mute,m:1,z:z-1});ln(X(hc),Y(gc),X(hc),gy1,'#4a4a52',1,[3,4]);dot(X(hc),Y(gc),6,C.yel);say(nf(h,0)+' km',X(h),gy1+16,{c:C.mute,m:1,z:z-1});
  anPCap(h===0?'h = 0: on the surface, so g = 9.8 m/s²':P.i===0?'On the surface: g = 9.8 m/s²':P.i===1?'Rising: g falls as 1/(R + h)²':'At h = '+nf(h,0)+' km: g = '+nf(res,2)+' m/s² ('+nf(res/9.8*100,1)+'% of the surface value)');
  anPEq('gₕ = 9.8 × ('+R+' ÷ ('+R+' + '+nf(h,0)+'))² = '+nf(res,2)+' m/s²');
}

/* ---- g on a planet: the same 2 m drop on Earth and on a planet of mass M, radius R ---- */
function anPGplanet(v,res,t){
  const nar=W<600,z=nar?11:13,M=v.M,R=v.R,g=res,gE=6.674e-11*5.97e24/(6.371e6)**2,h=2;
  const ps=[{n:'Earth',M:5.97,R:6.371,g:gE,c:C.sky},{n:'Your planet',M,R,g,c:C.lil}];
  const tf=ps.map(p=>Math.sqrt(2*h/p.g)),k=1.4/Math.min(...tf),P=anPPh(t,[1,4.6,1.6]),tv=P.i===0?0:P.i===1?P.u:4.6+P.u;
  const Rb=Math.max(R,6.371),rmax=nar?44:Math.min(60,H*.2);
  ps.forEach((p,j)=>{let x0,y0,tx,ty0,ty1;
    if(nar){const rh=(H-84)/2;y0=Math.round(50+j*rh);x0=16;tx=W*.66;ty0=y0+8;ty1=Math.round(y0+rh-24)}else{x0=j?W*.5+10:16;y0=64;tx=x0+rmax*2+70;ty0=74;ty1=H-62}
    const pr=Math.max(4,rmax*p.R/Rb),pcx=x0+rmax+6,pcy=nar?y0+rmax:y0+rmax+10;
    ctx.fillStyle=p.c;ctx.globalAlpha=.85;ctx.beginPath();ctx.arc(pcx,pcy,pr,0,7);ctx.fill();ctx.globalAlpha=1;
    say(p.n,pcx,pcy+rmax+20,{c:p.c,z,w:600});say('M = '+nf(p.M*1e24,3)+' kg',pcx-rmax,pcy+rmax+38,{a:'left',c:C.mute,m:1,z:z-1});say('R = '+nf(p.R*1000,0)+' km',pcx-rmax,pcy+rmax+54,{a:'left',c:C.mute,m:1,z:z-1});
    // the drop
    ln(tx-30,ty1,tx+30,ty1,C.wire,3);ln(tx-38,ty0,tx-38,ty1,'#4a4a52',1.5);ln(tx-44,ty0,tx-32,ty0,C.mute,1.5);say('2 m',tx-46,(ty0+ty1)/2+4,{a:'right',c:C.mute,m:1,z:z-1});
    const tr=tv/k,y=Math.min(h,.5*p.g*tr*tr),by=ty0+6+(ty1-ty0-12)*y/h;dot(tx,by,6,p.c);
    const done=y>=h;say('g = '+anPSig(p.g)+' m/s²',tx+14,ty0+8,{a:'left',c:j?C.yel:C.ink,m:1,z});
    say(done?'landed after '+nf(tf[j],2)+' s':P.i===0?'ready':'falling… '+nf(tr,2)+' s',tx+14,ty0+26,{a:'left',c:C.mute,m:1,z:z-1});
    const La=Math.min(60,6+40*p.g/Math.max(gE,g));arrow(tx+24,(ty0+ty1)/2+10,tx+24,(ty0+ty1)/2+10+La,p.c,3)});
  say(k>1.05?'shown '+nf(k,1)+'× slower':k<.95?'shown '+nf(1/k,1)+'× faster':'real time',nar?W-8:W/2,nar?46:52,{a:nar?'right':'center',c:C.mute,z:z-1});
  const rat=g/gE;
  anPCap(P.i===0?'Drop a ball from 2 m on Earth and on your planet':P.i===1?'Falling… more mass pulls harder, a bigger radius pulls weaker':'Your planet: g = '+anPSig(g)+' m/s², '+anPSig(rat)+'× Earth\'s');
  anPEq(nar?'g = G M ÷ R² = '+anPSig(g)+' m/s²':'g = G M ÷ R² = 6.674 × 10⁻¹¹ × '+nf(M*1e24,3)+' ÷ ('+nf(R*1e6,3)+')² = '+anPSig(g)+' m/s²');
}

SIMS.find(s=>s.id==='ke').draw=anPKe;
SIMS.find(s=>s.id==='mom').draw=anPMom;
SIMS.find(s=>s.id==='work').draw=anPWork;
SIMS.find(s=>s.id==='mpow').draw=anPMpow;
SIMS.find(s=>s.id==='kwh').draw=anPKwh;
SIMS.find(s=>s.id==='charge').draw=anPCharge;
SIMS.find(s=>s.id==='capu').draw=anPCapu;
SIMS.find(s=>s.id==='xl').draw=anPXl;
SIMS.find(s=>s.id==='xc').draw=anPXc;
SIMS.find(s=>s.id==='lc').draw=anPLc;
SIMS.find(s=>s.id==='torque').draw=anPTorque;
SIMS.find(s=>s.id==='angmom').draw=anPAngmom;
SIMS.find(s=>s.id==='impulse').draw=anPImpulse;
SIMS.find(s=>s.id==='recoil').draw=anPRecoil;
SIMS.find(s=>s.id==='weight').draw=anPWeight;
SIMS.find(s=>s.id==='gh').draw=anPGh;
SIMS.find(s=>s.id==='gplanet').draw=anPGplanet;

/* ================= Teaching animations: Heat, light, waves and money ================= */
/* ===== anL: optics, heat, waves and money animations ===== */
function anLcap(s,c){say(s,W/2,22,{c:c||C.ink,z:W<600?12:14,w:600})}
// bottom line: the formula with numbers (ink) and the answer (yellow)
function anLeq(a,b,y){y=y||H-12;let z=W<600?11:13;const f=()=>ctx.font=`500 ${z}px "JetBrains Mono",monospace`;f();let w=ctx.measureText(a+b).width;
  if(w>W-14){z=Math.max(8,Math.floor(z*(W-14)/w));f();w=ctx.measureText(a+b).width}
  const x=Math.max(7,W/2-w/2),wa=ctx.measureText(a).width;say(a,x,y,{a:'left',m:1,z,c:C.ink});say(b,x+wa,y,{a:'left',m:1,z,c:C.yel})}
function anLseg(x1,y1,x2,y2,p,c,w,d){if(p<=0)return null;p=Math.min(1,p);const x=x1+(x2-x1)*p,y=y1+(y2-y1)*p;ln(x1,y1,x,y,c,w,d);return[x,y]}
function anLarc(x,y,r,a0,a1,c,w){ctx.strokeStyle=c;ctx.lineWidth=w||2;ctx.setLineDash([]);ctx.beginPath();ctx.arc(x,y,r,a0,a1);ctx.stroke()}
function anLhatch(x0,y,x1,up){ln(x0,y,x1,y,C.ink,3);for(let x=x0+4;x<x1;x+=12)ln(x,y,x+8,y+(up?-8:8),'#4a4a53',1.5)}
function anLflame(x,y,h,a){ctx.fillStyle=`rgba(255,170,80,${a})`;ctx.beginPath();ctx.moveTo(x-6,y);ctx.quadraticCurveTo(x-3,y-h*.6,x,y-h);ctx.quadraticCurveTo(x+3,y-h*.6,x+6,y);ctx.fill();
  ctx.fillStyle=`rgba(255,235,170,${a})`;ctx.beginPath();ctx.moveTo(x-3,y);ctx.quadraticCurveTo(x,y-h*.5,x+3,y);ctx.fill()}
const anLpr=(x,d)=>x<0?'('+nf(x,d)+')':nf(x,d);
const anLsg=x=>(x>0?'+':'')+nf(x,2);

/* ---------- Prism at minimum deviation ---------- */
function anLPrism(v,res,t){
  const nar=W<600,z=nar?11:13,d2r=Math.PI/180,a=v.A*d2r/2,hd=v.D*d2r/2;
  if(!(isFinite(res)&&v.A>0)){anLcap('These angles do not give a real prism',C.mute);return}
  const top=nar?86:56,cx=W/2,hgt=Math.min(H-top-46,(nar?W*.3:W*.2)/Math.tan(a)),by=top+hgt,hb=hgt*Math.tan(a);
  const yr=top+hgt*.62,ex=cx-(yr-top)*Math.tan(a),xx=2*cx-ex;
  const Lr=Math.min((ex-10)/Math.cos(hd),(H-30-yr)/Math.max(.01,Math.sin(hd)),W*(nar?.45:.3));
  const s0=[ex-Lr*Math.cos(hd),yr+Lr*Math.sin(hd)],s3=[xx+Lr*Math.cos(hd),yr+Lr*Math.sin(hd)];
  poly([[cx,top],[cx-hb,by],[cx+hb,by]],'rgba(169,212,255,.13)',C.ink,2.5);
  anLarc(cx,top,20,Math.PI/2-a,Math.PI/2+a,C.mute,1.5);say('A',cx,top+36,{c:C.mute,z});
  // normals at both faces
  const nl=nar?26:34;ln(ex-nl*Math.cos(a),yr-nl*Math.sin(a),ex+nl*Math.cos(a),yr+nl*Math.sin(a),C.mute,1.2,[4,4]);
  ln(xx+nl*Math.cos(a),yr-nl*Math.sin(a),xx-nl*Math.cos(a),yr+nl*Math.sin(a),C.mute,1.2,[4,4]);
  const u=t%11,p1=easeC(u/2.2),p2=easeC((u-2.4)/1.6),p3=easeC((u-4.2)/2);
  const g1=anLseg(s0[0],s0[1],ex,yr,p1,C.yel,3),g2=anLseg(ex,yr,xx,yr,p2,C.yel,3),g3=anLseg(xx,yr,s3[0],s3[1],p3,C.yel,3);
  const fr=p1<1?g1:p2<1&&p2>0?g2:p3<1&&p3>0?g3:null;if(fr)dot(fr[0],fr[1],5,C.yel);
  if(p1>=1){const r0=nar?18:24;anLarc(ex,yr,r0,Math.PI-hd,Math.PI+a,C.sky,1.8);say('i',ex+(r0+9)*Math.cos(Math.PI+(a-hd)/2),yr+(r0+9)*Math.sin(Math.PI+(a-hd)/2)+4,{c:C.sky,z:z-1})}
  if(p2>0){const r0=nar?18:24;anLarc(ex,yr,r0,0,a,C.sky,1.8);say('r',ex+(r0+9)*Math.cos(a/2),yr+(r0+9)*Math.sin(a/2)+4,{c:C.sky,z:z-1})}
  if(u>6.4){const al=Math.min(1,(u-6.4)/.8);ctx.globalAlpha=al;
    const yq=yr-(cx-ex)*Math.tan(hd),Le=Math.min((s3[0]-ex)/Math.cos(hd),(yr-40)/Math.max(.01,Math.sin(hd)));
    ln(ex,yr,ex+Le*Math.cos(hd),yr-Le*Math.sin(hd),C.mute,1.5,[5,5]);
    const R=Math.max(30,Math.min((xx-cx)/Math.cos(hd)+(nar?20:36),(yq-34)/Math.max(.05,Math.sin(hd)),W-cx-(nar?70:100)));anLarc(cx,yq,R,-hd,hd,C.yel,2.5);
    say('δm = '+nf(v.D,0)+'°',cx+R+6,yq+5,{a:'left',c:C.yel,z,m:1});ctx.globalAlpha=1}
  const iA=(v.A+v.D)/2;
  if(nar){say('A = '+nf(v.A,0)+'°   δm = '+nf(v.D,0)+'°',10,44,{a:'left',c:C.ink,z,m:1});say('n = '+nf(res,3),W-10,44,{a:'right',c:C.yel,z:z+1,m:1,w:600});
    say('i = (A+δm)/2 = '+nf(iA,1)+'°   r = A/2 = '+nf(v.A/2,1)+'°',10,62,{a:'left',c:C.mute,z:z-1,m:1})}
  else{const lx=16;[['A = '+nf(v.A,0)+'°',C.ink],['δm = '+nf(v.D,0)+'°',C.ink],['i = (A + δm)/2 = '+nf(iA,1)+'°',C.sky],['r = A/2 = '+nf(v.A/2,1)+'°',C.sky]].forEach(([s,c],k)=>say(s,lx,62+k*22,{a:'left',c,z,m:1}));
    say('n = '+nf(res,3),lx,62+4*22+6,{a:'left',c:C.yel,z:z+4,m:1,w:600})}
  anLcap(u<2.4?'A ray of light strikes the first face':u<4.2?'It bends towards the normal and crosses parallel to the base':u<6.4?'It bends away from the normal as it leaves':'Turned through δm in total: the least possible (minimum deviation)');
  anLeq((nar?'n = ':'n = sin((A+δm)/2) ÷ sin(A/2) = ')+'sin '+nf(iA,1)+'° ÷ sin '+nf(v.A/2,1)+'° = ',nf(res,3));
}

/* ---------- Lenses: shape from the curvature of each face, and parallel rays ---------- */
// s1, s2 = signed bulge of each face at the rim (+ = rim lies to the right of the middle of that face)
function anLLensShape(xl,cy,hA,s1,s2,alpha){
  const Rf=s=>s?Math.sign(s)*(s*s+hA*hA)/(2*Math.abs(s)):Infinity,R1=Rf(s1),R2=Rf(s2),th=Math.max(6,6+s1-s2),x1=xl-th/2,x2=xl+th/2;
  const sx=(xv,R,y)=>isFinite(R)?xv+R-Math.sign(R)*Math.sqrt(Math.max(0,R*R-y*y)):xv;
  ctx.beginPath();for(let k=0;k<=40;k++){const y=-hA+2*hA*k/40,x=sx(x1,R1,y);k?ctx.lineTo(x,cy+y):ctx.moveTo(x,cy+y)}
  for(let k=40;k>=0;k--){const y=-hA+2*hA*k/40;ctx.lineTo(sx(x2,R2,y),cy+y)}ctx.closePath();
  ctx.fillStyle=`rgba(169,212,255,${alpha||.16})`;ctx.fill();ctx.strokeStyle=C.sky;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.stroke();
  return{x1,x2,th};
}
// five parallel rays; fpx = signed focal length in px (Infinity = no bending); p = 0..1 progress
function anLRays(xl,cy,hA,fpx,p,back){
  const xs=12,xe=W-12,ymin=36,ymax=H-28,pin=Math.min(1,p/.45),pout=Math.max(0,(p-.45)/.55);
  for(const k of[-.75,-.4,0,.4,.75]){const h=k*hA,y0=cy+h,sl=isFinite(fpx)&&fpx?-h/fpx:0;
    let x1=xe,y1=y0+sl*(xe-xl);if(y1<ymin){x1=xl+(ymin-y0)/sl;y1=ymin}else if(y1>ymax){x1=xl+(ymax-y0)/sl;y1=ymax}
    const a=anLseg(xs,y0,xl,y0,pin,C.yel,2.2);if(a&&pin<1)dot(a[0],a[1],3.5,C.yel);
    const b=anLseg(xl,y0,x1,y1,pout,C.yel,2.2);if(b&&pout<1)dot(b[0],b[1],3.5,C.yel);
    if(back&&isFinite(fpx)&&fpx<0&&k&&pout>=1)ln(xl,y0,xl+fpx,cy,C.yel,1.2,[4,5]);
  }
}
function anLLensmaker(v,res,t){
  const nar=W<600,z=nar?11:13;
  if(!v.R1||!v.R2){anLcap('A radius of 0 is not a real surface',C.yel);say('Choose R₁ and R₂ that are not 0',W/2,H/2,{c:C.mute,z});anLeq('f = ','not defined');return}
  const f=res,flat=!isFinite(f)||Math.abs(f)>1e6,cy=H/2+(nar?14:6),hA=Math.min(H*.25,nar?70:84),xl=W/2,D=W/2-46;
  const sg=R=>Math.sign(R)*Math.min(hA*.4,300/Math.abs(R));
  ln(8,cy,W-8,cy,'#3a3a42',1.5);
  const L=anLLensShape(xl,cy,hA,sg(v.R1),sg(v.R2),.07+(v.n-1)*.22),m0=L.th/2+14,fpx=flat?Infinity:Math.sign(f)*(m0+(D-m0)*Math.abs(f)/(Math.abs(f)+40));
  const u=t%9,p=easeC(Math.min(1,u/4.6));anLRays(xl,cy,hA,fpx,p,true);
  say('R₁ = '+anLsg(v.R1).replace('.00','')+' cm',L.x1-8,cy-hA-10,{a:'right',c:C.sky,z,m:1});
  say('R₂ = '+anLsg(v.R2).replace('.00','')+' cm',L.x2+8,cy-hA-10,{a:'left',c:C.sky,z,m:1});
  const shape=v.R1>0&&v.R2<0?'biconvex':v.R1<0&&v.R2>0?'biconcave':'meniscus';
  say('n = '+nf(v.n,2)+'  ('+shape+')',xl,cy-hA-(nar?28:30),{c:C.mute,z});
  if(!flat&&u>=4.6){const xf=xl+fpx;dot(xf,cy,5,C.ink);say('F',xf,cy-10,{c:C.ink,z,w:600});
    const yb=cy+hA+14;ln(xl,yb,xf,yb,C.yel,1.5);ln(xl,yb-5,xl,yb+5,C.yel,1.5);ln(xf,yb-5,xf,yb+5,C.yel,1.5);
    say('f = '+nf(f,1)+' cm',xf+(f>0?8:-8),yb+5,{a:f>0?'left':'right',c:C.yel,z,m:1})}
  anLcap(u<2.1?'Parallel rays arrive at the lens':u<4.6?'Each curved face bends them; the glass (n) sets how much':flat?'The faces cancel: the rays are not bent (f = ∞)':f>0?'They meet at the focus F: a converging lens':'They spread out as if from F: a diverging lens');
  const R2s=anLpr(v.R2,0);
  anLeq((nar?'':'1/f = (n − 1)(1/R₁ − 1/R₂) = ')+'('+nf(v.n,2)+' − 1)(1/'+anLpr(v.R1,0)+' − 1/'+R2s+')  →  ',flat?'f = ∞':'f = '+nf(f,1)+' cm');
}
function anLLpow(v,res,t){
  const nar=W<600,z=nar?11:13,f=v.f;
  if(!f||!isFinite(res)){anLcap('f = 0 is not a lens',C.yel);say('Zero focal length would need infinite power. Pick f above or below 0.',W/2,H/2,{c:C.mute,z});anLeq('P = 100 ÷ 0  →  ','not defined');return}
  const cy=H/2+8,hA=Math.min(H*.28,nar?72:92),xl=W/2,s=(W/2-40)/100,fpx=f*s,sag=4+10*(1-Math.min(1,Math.abs(f)/100));
  ln(8,cy,W-8,cy,'#3a3a42',1.5);
  anLLensShape(xl,cy,hA,f>0?sag:-sag,f>0?-sag:sag,.16);
  const u=t%9,p=easeC(Math.min(1,u/4.6));anLRays(xl,cy,hA,fpx,p,true);
  for(const[d,lab]of[[fpx,'F'],[-fpx,'F']]){const x=xl+d;dot(x,cy,3.5,C.mute);if(d===fpx&&u>=4.6)dot(x,cy,5,C.ink)}
  const xf=xl+fpx;say('F',xf,cy-10,{c:C.ink,z,w:600});
  const yb=cy+hA+16;ln(xl,yb,xf,yb,C.sky,1.5);ln(xl,yb-5,xl,yb+5,C.sky,1.5);ln(xf,yb-5,xf,yb+5,C.sky,1.5);
  say('f = '+nf(f,0)+' cm',(xl+xf)/2+(Math.abs(fpx)<40?(f>0?40:-40):0),yb+16,{c:C.sky,z,m:1});
  say('P = '+(res>0?'+':'')+nf(res,2)+' D',xl,cy-hA-14,{c:C.yel,z:z+3,m:1,w:600});
  say(f>0?'convex: converging (+)':'concave: diverging (−)',nar?W/2:xl+(f>0?-1:1)*W*.26,nar?42:cy-hA-14,{c:C.mute,z});
  anLcap(u<2.2?'Parallel rays from a distant object':u<4.6?(f>0?'A convex lens bends them to meet at the focus F':'A concave lens spreads them, as if they came from F'):'Shorter f bends light more: more power');
  anLeq('P = 1 ÷ f = 1 ÷ '+anLpr(f/100,2)+' m = ',(res>0?'+':'')+nf(res,2)+' D');
}

/* ---------- Refractive index: waves slow down and bunch up ---------- */
function anLRefidx(v,res,t){
  const nar=W<600,z=nar?11:13,n=res,y0=58,y1=Math.round(H*(nar?.5:.53)),sx0=W*.34,sx1=W*.68,cp=70,vp=cp*v.v/3,Tp=.7;
  ctx.fillStyle=`rgba(169,212,255,${.05+Math.max(0,n-1)*.14})`;ctx.fillRect(sx0,y0,sx1-sx0,y1-y0);ln(sx0,y0,sx0,y1,C.sky,1.5);ln(sx1,y0,sx1,y1,C.sky,1.5);
  const tin=sx0/cp,tsl=(sx1-sx0)/vp,tmax=tin+tsl+(W-sx1)/cp,xAt=e=>e<tin?e*cp:e<tin+tsl?sx0+(e-tin)*vp:sx1+(e-tin-tsl)*cp;
  for(let k=Math.floor((t-tmax)/Tp);k<=Math.floor(t/Tp);k++){const e=t-k*Tp;if(e<0)continue;const x=xAt(e);if(x>=2&&x<=W-2)ln(x,y0+3,x,y1-3,C.sky,2)}
  say('c = 3 × 10⁸ m/s',sx0/2,y0-6,{c:C.ink,z,m:1});say('v = '+nf(v.v,2)+' × 10⁸ m/s',(sx0+sx1)/2,y0-6,{c:C.sky,z,m:1});if(!nar)say('c again',(sx1+W)/2,y0-6,{c:C.mute,z});
  say('n = '+nf(n,3),(sx0+sx1)/2,(y0+y1)/2+6,{c:C.yel,z:z+5,m:1,w:700});
  // wavelength bars
  const l0=cp*Tp,l1=vp*Tp,yb=y1+14,bar=(cx,L,lab,c)=>{ln(cx-L/2,yb,cx+L/2,yb,c,2);ln(cx-L/2,yb-5,cx-L/2,yb+5,c,2);ln(cx+L/2,yb-5,cx+L/2,yb+5,c,2);say(lab,cx+L/2+6,yb+4,{a:'left',c,z:z-1,m:1})};
  bar(sx0/2-14,l0,'λ₀',C.ink);bar((sx0+sx1)/2-16,l1,'λ₀/n',C.sky);
  // race: the same distance in vacuum and in the medium
  const xs=nar?64:120,xe=W-24,ya=yb+(nar?40:36),yc=ya+(nar?30:30),tv=2.4,Lp=tv*n+1.6,w=t%Lp;
  ln(xs,ya,xe,ya,'#3a3a42',2);ctx.fillStyle=`rgba(169,212,255,${.05+Math.max(0,n-1)*.14})`;ctx.fillRect(xs,yc-9,xe-xs,18);ln(xe,ya-10,xe,yc+10,C.mute,1.5,[3,3]);
  say(nar?'vacuum':'in vacuum',xs-8,ya+4,{a:'right',c:C.ink,z:z-1});say(nar?'medium':'in medium',xs-8,yc+4,{a:'right',c:C.sky,z:z-1});
  const fa=Math.min(1,w/tv),fb=Math.min(1,w/(tv*n));dot(xs+(xe-xs)*fa,ya,6,C.ink);dot(xs+(xe-xs)*fb,yc,6,C.sky);
  if(fa>=1)say('time 1',xe-10,ya-8,{a:'right',c:C.ink,z:z-1,m:1});if(fb>=1)say('time '+nf(n,2),xe-10,yc-12,{a:'right',c:C.yel,z:z-1,m:1});
  anLcap(n<=1.0001?'v = c: this medium does not slow light (n = 1)':w<tv?'Two flashes start together: one in vacuum, one in the medium':w<tv*n?'Light is slower in the medium, and its waves bunch up':'Same distance, '+nf(n,2)+' times as long: n = c ÷ v');
  anLeq('n = c ÷ v = 3 × 10⁸ ÷ '+nf(v.v,2)+' × 10⁸ = ',nf(n,3));
}

/* ---------- de Broglie: a moving electron carries a wave ---------- */
function anLDebroglie(v,res,t){
  const nar=W<600,z=nar?11:13,lam=res,lpx=Math.max(7,110*lam/(lam+1)),cy=Math.round(H*(nar?.34:.36)),A=Math.min(30,H*.08),sig=Math.max(2.2*lpx,nar?40:60);
  const spd=50*(1+Math.log10(v.v/.1)),x0=W*.12,Lp=W*.76,fr=((t*spd)%Lp)/Lp,xe=x0+fr*Lp,al=Math.min(1,fr/.08,(1-fr)/.08);
  ln(8,cy,W-8,cy,'#26262c',1);ctx.globalAlpha=Math.max(0,al);
  ctx.strokeStyle=C.sky;ctx.lineWidth=2.2;ctx.beginPath();let pen=false;
  for(let x=Math.max(8,xe-3*sig);x<=Math.min(W-8,xe+3*sig);x+=1.5){const y=cy-A*Math.exp(-(((x-xe)/sig)**2))*Math.cos(2*Math.PI*(x-xe)/lpx);pen?ctx.lineTo(x,y):ctx.moveTo(x,y);pen=true}ctx.stroke();
  dot(xe,cy,7,C.ink);say('e⁻',xe,cy-A-10,{c:C.ink,z,w:600});arrow(xe+10,cy+A+12,xe+10+18+6*Math.log10(v.v/.1)*3,cy+A+12,C.acc,2.5);
  // bracket one wavelength next to the electron
  if(lpx>=10){const xa=xe,xb=xe+lpx,yb=cy+A+28;ln(xa,yb,xb,yb,C.yel,1.5);ln(xa,yb-4,xa,yb+4,C.yel,1.5);ln(xb,yb-4,xb,yb+4,C.yel,1.5);say('λ',(xa+xb)/2,yb+15,{c:C.yel,z})}
  ctx.globalAlpha=1;
  // momentum and wavelength bars: one grows as the other shrinks
  const bx=nar?14:W*.18,bw=W-bx-(nar?14:W*.18),y1=cy+A+(nar?66:62),y2=y1+(nar?44:42),p=9.11e-31*v.v*1e6;
  const bar=(y,f,c,lab)=>{ctx.fillStyle='#1c1c21';ctx.fillRect(bx,y,bw,10);ctx.fillStyle=c;ctx.fillRect(bx,y,Math.max(2,bw*f),10);say(lab,bx,y-6,{a:'left',c,z,m:1})};
  bar(y1,v.v/10,C.sky,'momentum p = m v = '+nf(p,2)+' kg·m/s');
  bar(y2,lam/7.3,C.yel,'wavelength λ = h ÷ p = '+nf(lam,3)+' nm'+(nar?'':lam>=.1?'  (≈ '+nf(lam/.1,0)+' atoms wide)':'  (smaller than an atom)'));
  const u=t%9;anLcap(u<3?'An electron moving at '+nf(v.v,1)+' × 10⁶ m/s':u<6?'Every moving particle has a wave: λ = h ÷ (m v)':'Faster → more momentum → shorter wavelength');
  anLeq(nar?'λ = h ÷ (m v) = ':'λ = 6.626×10⁻³⁴ ÷ (9.11×10⁻³¹ × '+nf(v.v,1)+'×10⁶) = ',nf(lam,3)+' nm');
}

/* ---------- Young's modulus: a wire stretched by a load ---------- */
function anLYoung(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%10,ld=u<2.2?0:u<5?easeC((u-2.2)/2):u<9?1:1-easeC((u-9)/1);
  const wx=nar?W*.3:W*.2,top=46,sb=20+30*Math.cbrt(v.F/5000),Lmax=H-top-46-sb-38,L0=Lmax*Math.max(.14,v.L/5),dpx=(5+30*v.dL/20)*ld,yb=top+L0+dpx;
  anLhatch(wx-50,top,wx+50,true);
  ln(wx,top,wx,yb,'#cfd0d6',1.5+4.5*Math.sqrt(v.A/10));
  // L bracket and the stretch
  const lx=wx-(nar?26:34);ln(lx,top,lx,top+L0,C.mute,1.2);ln(lx-4,top+L0,lx+4,top+L0,C.mute,1.2);say('L = '+nf(v.L,1)+' m',lx-6,top+L0/2+4,{a:'right',c:C.ink,z,m:1});
  ln(wx-16,top+L0,wx+30,top+L0,C.mute,1,[3,4]);
  if(ld>0){const bx=wx+(nar?-14:26);ln(nar?wx-18:wx+8,yb,nar?wx-4:wx+30,yb,C.yel,1.2);ln(bx,top+L0,bx,yb,C.yel,2);say('ΔL = '+nf(v.dL,1)+' mm',nar?bx-5:wx+34,top+L0+dpx/2+4,{a:nar?'right':'left',c:C.yel,z,m:1});if(!nar)say('(drawn bigger)',wx+34,top+L0+dpx/2+18,{a:'left',c:C.mute,z:z-2})}
  if(nar)say('wire cross-section A = '+nf(v.A,1)+' mm²',W/2,H-66,{c:C.mute,z,m:1});else say('A = '+nf(v.A,1)+' mm²',wx+10,top+22,{a:'left',c:C.mute,z,m:1});
  // load
  const by=ld>0?yb:yb+14;ctx.globalAlpha=ld>0?1:.35;ctx.fillStyle=C.lil;ctx.fillRect(wx-sb/2,by,sb,sb);ctx.globalAlpha=1;
  if(ld>0){const al=14+26*Math.cbrt(v.F/5000);arrow(wx,by+sb+2,wx,Math.min(H-26,by+sb+2+al),C.acc,3);say('F = '+nf(v.F,0)+' N',wx-sb/2-8,by+sb/2+5,{a:'right',c:C.ink,z,m:1})}
  // stress, strain, Y
  const sci=x=>{if(x<1e5)return nf(x,2);const e=Math.floor(Math.log10(x));return nf(x/10**e,2)+' × 10'+String(e).split('').map(c=>SUP[c]).join('')},st=v.F/(v.A*1e-6),sn=v.dL/(v.L*1000),px=nar?W*.44:wx+200,g=nar?20:26,lng=W-px>390,y0=nar?64:72;
  const mats=[[.05,'rubber'],[3,'nylon'],[11,'wood'],[70,'aluminium or glass'],[120,'copper'],[200,'steel'],[400,'tungsten'],[1050,'diamond']],m=mats.find(([y])=>res/y<1.25&&y/res<1.25);
  const rows=!lng?[['Stress = F ÷ A',sci(st)+' Pa',u>=5],['Strain = ΔL ÷ L',nf(sn,5),u>=5.8],['Y = stress ÷ strain','',u>=6.6]]:
    [['Stress = F ÷ A = '+nf(v.F,0)+' N ÷ '+nf(v.A,1)+' mm² = ',sci(st)+' Pa',u>=5],['Strain = ΔL ÷ L = '+nf(v.dL,1)+' mm ÷ '+nf(v.L*1000,0)+' mm = ',nf(sn,5),u>=5.8],['Y = stress ÷ strain','',u>=6.6]];
  rows.forEach(([a,b,on],k)=>{const s=a+(!lng&&b?' = '+b:b);say(s,px,y0+k*g,{a:'left',c:on?C.ink:C.mute,z,m:1})});
  say("Y = "+nf(res,2)+' GPa',px,y0+3*g+8,{a:'left',c:C.yel,z:z+4,m:1,w:600});
  if(m)say('close to '+m[1]+' (≈ '+nf(m[0],2)+' GPa)',nar?W/2:px,nar?H-34:y0+3*g+30,{a:nar?'center':'left',c:C.mute,z});if(nar)say('(stretch drawn bigger)',W/2,H-50,{c:C.mute,z:z-1});
  anLcap(u<2.2?'A wire of length L and cross-section A hangs from a support':u<5?'Hang a load F: the wire stretches by ΔL':'Stiffness Y = stress ÷ strain: big Y, hard to stretch');
  anLeq(nar?'Y = F L ÷ (A ΔL) = ':'Y = F L ÷ (A ΔL) = '+nf(v.F,0)+' × '+nf(v.L,1)+' ÷ ('+nf(v.A,1)+'×10⁻⁶ × '+nf(v.dL/1000,4)+') = ',nf(res,2)+' GPa');
}

/* ---------- Buoyancy: displaced liquid weighs the same as the upthrust ---------- */
function anLBuoy(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%11,sub=u<2?0:u<6?easeC((u-2)/4):u<10?1:1-easeC((u-10)/1);
  const s=Math.min(nar?W*.26:110,(H-104)/2.3,24+(nar?18:24)*Math.cbrt(v.V)),ly=48+s+4,ty1=H-32;
  const x0=nar?12:W*.18,tw=Math.max(s+40,nar?W*.44:Math.min(250,W*.32)),x1=x0+tw,ty0=ly-14;
  const merc=v.rho>=10000,lc=merc?'rgba(205,205,215,.42)':`rgba(110,170,255,${.26+Math.min(.2,v.rho/13600*.4)})`;
  const names=[[790,'alcohol'],[900,'oil'],[1000,'water'],[1030,'sea water'],[1260,'glycerine'],[13600,'mercury']],nm=(names.find(([r])=>Math.abs(r-v.rho)/r<.03)||[0,'liquid'])[1];
  ctx.fillStyle=lc;ctx.fillRect(x0,ly,tw,ty1-ly);
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x0,ty0);ctx.lineTo(x0,ty1);ctx.lineTo(x1,ty1);ctx.lineTo(x1,ty0);ctx.stroke();
  const spx=x1+30;ln(x1,ly-4,spx,ly+4,C.ink,3);ln(x1,ly+5,spx,ly+12,C.ink,2);
  // the block on its string
  const bcx=x0+tw/2,bt=ly-s+(s+12)*sub,bb=bt+s;ln(bcx,36,bcx,bt,C.mute,1.5);ln(bcx-3,bt,bcx+3,bt,C.mute,2);anLhatch(bcx-30,36,bcx+30,true);
  ctx.fillStyle='#5d5684';ctx.fillRect(bcx-s/2,bt,s,s);ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.strokeRect(bcx-s/2,bt,s,s);
  const fsub=Math.max(0,Math.min(1,(bb-ly)/s));
  // the cup catches what spills out: same amount of liquid as the part of the block under the surface
  const ch=Math.min(110,ty1-ly-34),cw=Math.max(nar?44:66,s*s/(ch*.92)),cx0=spx-8,cx1=cx0+cw,hf=s*s*fsub/cw;
  ctx.fillStyle=lc;ctx.fillRect(cx0,ty1-hf,cw,hf);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(cx0,ty1-ch);ctx.lineTo(cx0,ty1);ctx.lineTo(cx1,ty1);ctx.lineTo(cx1,ty1-ch);ctx.stroke();
  if(u>2&&u<6){ctx.strokeStyle=merc?'#d0d0d8':C.sky;ctx.lineWidth=3;ctx.setLineDash([6,6]);ctx.lineDashOffset=-t*40;ctx.beginPath();ctx.moveTo(spx,ly+8);ctx.quadraticCurveTo(spx+6,ly+20,spx+6,ty1-hf);ctx.stroke();ctx.setLineDash([]);ctx.lineDashOffset=0}
  say(nf(v.V*fsub,1)+' L',cx1+8,ty1-Math.max(hf,14)+4,{a:'left',c:C.ink,z:z-1,m:1});say('spilled',cx1+8,ty1-Math.max(hf,14)+18,{a:'left',c:C.mute,z:z-1});
  // forces
  const La=(nar?16:20)+(nar?18:24)*Math.log10(1+res);
  if(fsub>0){arrow(bcx,bb-2,bcx,bb-2-La*fsub,C.yel,4);say('Fb = '+nf(res*fsub,2)+' N',bcx,bb+34,{c:C.yel,z,m:1})}
  if(u>=6&&u<10){const ax=(cx0+cx1)/2+(nar?8:14);arrow(ax,ty1-ch-22-La,ax,ty1-ch-22,C.yel,3);say((nar?'':'weight ')+nf(res,2)+' N',ax+8,ty1-ch-22-La/2,{a:'left',c:C.yel,z,m:1})}
  say(nm+', ρ = '+nf(v.rho,0)+' kg/m³',x0+8,ty1-10,{a:'left',c:C.ink,z:z-1,m:1});
  say('V = '+nf(v.V,1)+' L',bcx,bb+17,{c:C.ink,z,m:1});
  if(u>=6&&u<10&&!nar)say('A block weighing less than '+nf(res,2)+' N would float; heavier sinks',W/2,42,{c:C.mute,z:z-1});
  anLcap(u<2?'A block hangs over a can of '+nm+' filled to the spout':u<6?'Lowering it in: the block pushes liquid aside, which spills out':'Upthrust = weight of the liquid pushed aside');
  anLeq('Fb = ρ V g = '+nf(v.rho,0)+' × '+nf(v.V/1000,4)+' m³ × 9.8 = ',nf(res,2)+' N');
}

/* ---------- Carnot engine: hot source, engine, cold sink, and its P–V cycle ---------- */
function anLCarnot(v,res,t){
  const nar=W<600,z=nar?11:13,T1=v.T1,T2=v.T2;
  if(!(T2<T1)||T2<=0){anLcap('The sink must be colder than the source',C.yel);say('With T₂ ≥ T₁ no work can be taken out',W/2,H/2,{c:C.mute,z});anLeq('η = ','0%');return}
  const eta=1-T2/T1,u=t%8,leg=Math.floor(u/2),fl=easeC((u%2)/2),stack=nar&&H>=400;
  const E=stack?{x0:8,x1:W-8,y0:40,y1:Math.round(H*.5)}:{x0:8,x1:nar?W*.5:W*.44,y0:40,y1:H-36};
  const G=stack?{x0:40,x1:W-16,y0:E.y1+30,y1:H-42}:{x0:nar?W*.5+30:W*.5,x1:W-18,y0:50,y1:H-44};
  // engine diagram
  const ex=E.x0+(E.x1-E.x0)*(stack?.38:.42),bw=Math.min(190,(E.x1-E.x0)*.8),bh=26,r=Math.min(26,(E.y1-E.y0)*.12),ey=(E.y0+E.y1)/2;
  const box=(y,c,lab)=>{ctx.fillStyle=c;ctx.fillRect(ex-bw/2,y,bw,bh);ctx.strokeStyle=C.ink;ctx.lineWidth=1.5;ctx.strokeRect(ex-bw/2,y,bw,bh);say(lab,ex,y+bh/2+5,{c:C.ink,z:z-1,w:600})};
  box(E.y0,'rgba(255,150,110,.35)','Source  T₁ = '+nf(T1,0)+' K');box(E.y1-bh,'rgba(169,212,255,.3)','Sink  T₂ = '+nf(T2,0)+' K');
  const w1=3+9,w2=3+9*(1-eta),ww=3+9*eta;
  ln(ex,E.y0+bh,ex,ey-r-12,leg===0?'#ffb08a':'#8a5a48',w1);arrow(ex,ey-r-14,ex,ey-r-2,leg===0?'#ffb08a':'#8a5a48',4);
  ln(ex,ey+r,ex,E.y1-bh-12,leg===2?C.sky:'#4a6a88',w2);arrow(ex,E.y1-bh-14,ex,E.y1-bh-2,leg===2?C.sky:'#4a6a88',4);
  const wx1=Math.min(E.x1-6,ex+r+(stack?70:Math.max(50,(E.x1-ex)*.62)));ln(ex+r,ey,wx1-10,ey,C.yel,ww);arrow(wx1-12,ey,wx1,ey,C.yel,4);
  ctx.fillStyle='#1c1c21';ctx.beginPath();ctx.arc(ex,ey,r,0,7);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();
  const ang=t*2.2;ln(ex,ey,ex+r*.7*Math.cos(ang),ey+r*.7*Math.sin(ang),C.mute,2);dot(ex,ey,3,C.ink);
  for(let k=0;k<3;k++){const q=(t*.7+k/3)%1;dot(ex,E.y0+bh+(ey-r-E.y0-bh)*q,3,'#ffd0b8');dot(ex,ey+r+(E.y1-bh-ey-r)*q,3,'#cfe6ff');dot(ex+r+(wx1-ex-r)*q,ey,3,'#fff8de')}
  const lx=ex-Math.max(14,w1/2+8);say('Q₁ = 100%',lx,(E.y0+bh+ey-r)/2+4,{a:'right',c:'#ffb08a',z,m:1});say('Q₂ = '+nf(100*(1-eta),1)+'%',lx,(ey+r+E.y1-bh)/2+4,{a:'right',c:C.sky,z,m:1});
  say('W = '+nf(100*eta,1)+'%',(ex+r+wx1)/2,ey-ww/2-8,{c:C.yel,z,m:1,w:600});
  // P–V cycle (sketch, P on a log scale so both isotherms fit)
  const g=1+Math.log(T1/T2)/Math.log(2),V=[1,2.5,5,2],Pm=T1/1,Pn=T2/5,lP=Math.log(Pm),lp=Math.log(Pn),pad=(lP-lp)*.12+.05;
  const X=x=>G.x0+(x-.6)/(5.6-.6)*(G.x1-G.x0),Y=p=>G.y1-(Math.log(p)-lp+pad)/(lP-lp+2*pad)*(G.y1-G.y0);
  const st=(k,f)=>{if(k===0){const x=V[0]+(V[1]-V[0])*f;return[x,T1/x,T1]}if(k===1){const x=V[1]+(V[2]-V[1])*f,P2=T1/V[1];return[x,P2*(V[1]/x)**g,T1*(V[1]/x)**(g-1)]}
    if(k===2){const x=V[2]+(V[3]-V[2])*f;return[x,T2/x,T2]}const x=V[3]+(V[0]-V[3])*f,P4=T2/V[3];return[x,P4*(V[3]/x)**g,T2*(V[3]/x)**(g-1)]};
  ln(G.x0,G.y1,G.x1,G.y1,C.wire,2);ln(G.x0,G.y0,G.x0,G.y1,C.wire,2);say('V →',G.x1,G.y1+16,{a:'right',c:C.mute,z:z-1,m:1});say('P',G.x0-10,G.y0+8,{a:'right',c:C.mute,z:z-1,m:1});
  ctx.beginPath();for(let k=0;k<4;k++)for(let i=0;i<=30;i++){const[x,p]=st(k,i/30);k||i?ctx.lineTo(X(x),Y(p)):ctx.moveTo(X(x),Y(p))}ctx.closePath();ctx.fillStyle='rgba(255,241,184,.12)';ctx.fill();
  const cols=['#ffb08a',C.mute,C.sky,C.mute];
  for(let k=0;k<4;k++){ctx.strokeStyle=cols[k];ctx.lineWidth=k===leg?3.5:2;ctx.beginPath();for(let i=0;i<=30;i++){const[x,p]=st(k,i/30);i?ctx.lineTo(X(x),Y(p)):ctx.moveTo(X(x),Y(p))}ctx.stroke()}
  const cn=[[0,-1,'1'],[1,-1,'2'],[2,1,'3'],[3,1,'4']];for(const[k,dy,lab]of cn){const[x,p]=st(k,0);dot(X(x),Y(p),3.5,C.ink);say(lab,X(x)+(k===0?-8:8),Y(p)+(dy<0?-6:14),{c:C.ink,z:z-1,w:600})}
  {const[x,p]=st(0,.5);say('T₁',X(x)+6,Y(p)-8,{a:'left',c:'#ffb08a',z:z-1,m:1});const[x2,p2]=st(2,.5);say('T₂',X(x2),Y(p2)+16,{c:C.sky,z:z-1,m:1})}
  if(eta<.1)say('thin loop: very little work',(G.x0+G.x1)/2,G.y1-10,{c:C.mute,z:z-1});else{const a1=st(1,.5),a3=st(3,.5);say('W',(X(a1[0])+X(a3[0]))/2,(Y(a1[1])+Y(a3[1]))/2+5,{c:C.yel,z:z+1,w:600})}
  const[cx,cp,cT]=st(leg,fl),hot=(cT-T2)/(T1-T2);dot(X(cx),Y(cp),6.5,`rgb(${Math.round(169+86*hot)},${Math.round(212-50*hot)},${Math.round(255-140*hot)})`);
  if(!nar||stack)say('gas now '+nf(cT,0)+' K',G.x1,G.y0+4,{a:'right',c:C.mute,z:z-1,m:1});
  const caps=nar?['1→2: expands at T₁, takes in Q₁','2→3: expands, cools to T₂','3→4: squeezed at T₂, gives out Q₂','4→1: squeezed, heats back to T₁']:
    ['1 → 2: expands at T₁ = '+nf(T1,0)+' K, taking in heat Q₁ from the source','2 → 3: expands with no heat flow and cools to T₂ = '+nf(T2,0)+' K','3 → 4: squeezed at T₂, giving heat Q₂ to the sink','4 → 1: squeezed with no heat flow, back up to T₁'];
  anLcap(caps[leg]);
  anLeq((nar?'η = (1 − ':'η = (1 − T₂/T₁) × 100% = (1 − ')+nf(T2,0)+'/'+nf(T1,0)+') × 100% = ',nf(res,1)+'%');
}

/* ---------- Thermal expansion: a heated rod grows ---------- */
function anLExpand(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%10,ht=u<2?0:u<6?easeC((u-2)/4):u<8.8?1:1-easeC((u-8.8)/1.2);
  const wx=nar?18:56,ry=Math.round(H*.44),rh=nar?18:22,L0=nar?W*.5:W*.58,gr=(8+(nar?40:62)*res/(res+5))*ht,xe=wx+L0+gr;
  ln(wx,ry-46,wx,ry+46,C.ink,4);for(let y=ry-42;y<ry+46;y+=12)ln(wx,y,wx-9,y+9,'#4a4a53',1.5);
  ctx.fillStyle=`rgb(${Math.round(150+105*ht)},${Math.round(152-20*ht)},${Math.round(160-90*ht)})`;ctx.fillRect(wx,ry-rh/2,xe-wx,rh);
  // atoms jiggle more as it heats, and their spacing grows
  const na=nar?14:20;for(let i=0;i<na;i++){const x=wx+(i+.5)*(xe-wx)/na+(1+3*ht)*Math.sin(t*(11+i%5)+i*2.1),y=ry+(1+2.5*ht)*Math.cos(t*(9+i%4)+i);dot(x,y,3,'#2a2a30')}
  for(let i=0;i<(nar?5:8);i++){const x=wx+L0*(i+.5)/(nar?5:8);anLflame(x,ry+rh/2+34,(6+18*ht)*(1+.15*Math.sin(t*9+i*2)),.15+.75*ht)}
  ln(wx+4,ry+rh/2+36,wx+L0,ry+rh/2+36,'#3a3a42',3);
  // L above, ΔL at the end
  const yl=ry-rh/2-14;ln(wx,yl,wx+L0,yl,C.mute,1.2);ln(wx+L0,yl-4,wx+L0,yl+4,C.mute,1.2);say('L = '+nf(v.L,0)+' m',wx+L0/2,yl-6,{c:C.ink,z,m:1});
  ln(wx+L0,ry-rh/2-6,wx+L0,ry+rh/2+20,C.mute,1.2,[3,3]);
  if(ht>.02){const yd=ry+rh/2+14;ln(wx+L0,yd,xe,yd,C.yel,2);ln(xe,ry-rh/2-6,xe,yd+4,C.yel,1.2);say('ΔL = '+nf(res*ht,3)+' mm',Math.min(W-10,xe+6),ry+5,{a:'left',c:C.yel,z,m:1})}
  say('α = '+nf(v.alpha,1)+' × 10⁻⁶ /K',wx+8,ry+rh/2+62,{a:'left',c:C.mute,z,m:1});if(!nar)say('(growth drawn bigger)',wx+L0,ry+rh/2+62,{a:'right',c:C.mute,z:z-2});
  // thermometer
  const tx=W-(nar?22:46),t0=48,t1=H-60,tl=t1-t0,fill=Math.min(1,v.dT/200)*ht;ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.strokeRect(tx-5,t0,10,tl);
  ctx.fillStyle='#ff8a6a';ctx.fillRect(tx-3,t1-4-(tl-8)*fill,6,4+(tl-8)*fill);dot(tx,t1+8,9,'#ff8a6a');
  say('+'+nf(v.dT*ht,0)+' K',tx-12,t1-4-(tl-8)*fill+4,{a:'right',c:C.ink,z,m:1});
  anLcap(u<2?'A rod of length L at room temperature':u<6?'Heating it: the atoms vibrate harder and push apart':u<8.8?'It is now longer by ΔL = L α ΔT':'Cooling back: it shrinks again');
  anLeq((nar?'ΔL = ':'ΔL = L α ΔT = ')+nf(v.L,0)+' m × '+nf(v.alpha,1)+'×10⁻⁶ /K × '+nf(v.dT,0)+' K = ',nf(res,3)+' mm');
}

/* ---------- Q = m c ΔT: a beaker on a burner ---------- */
function anLHeat(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%10,ht=u<1.8?0:u<7?easeC((u-1.8)/5.2):1;
  const bcx=nar?W*.26:W*.24,bw=nar?92:130,bh=Math.min(H*.44,nar?150:140),bb=H-78,bt=bb-bh,lv=bh*(.15+.75*v.m/10),ly=bb-lv;
  ctx.fillStyle=`rgba(${Math.round(120+135*ht)},${Math.round(170-20*ht)},${Math.round(255-155*ht)},${.3+.22*ht})`;ctx.fillRect(bcx-bw/2+2,ly,bw-4,lv-2);
  let sd=9;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,sp=1+2.5*ht;
  for(let i=0;i<22;i++){const px=rnd(),py=rnd(),vx=.3+rnd(),vy=.3+rnd();dot(bcx-bw/2+8+tri(px*2+vx*t*sp*.3)*(bw-16),ly+6+tri(py*2+vy*t*sp*.3)*Math.max(1,lv-14),2.6,C.ink)}
  ctx.strokeStyle=C.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(bcx-bw/2-8,bt-4);ctx.lineTo(bcx-bw/2,bt);ctx.lineTo(bcx-bw/2,bb);ctx.lineTo(bcx+bw/2,bb);ctx.lineTo(bcx+bw/2,bt);ctx.stroke();
  // stand and burner
  ln(bcx-bw/2-10,bb+4,bcx+bw/2+10,bb+4,C.mute,3);ln(bcx-bw/2,bb+4,bcx-bw/2,H-34,C.mute,2);ln(bcx+bw/2,bb+4,bcx+bw/2,H-34,C.mute,2);
  ctx.fillStyle='#3a3a42';ctx.fillRect(bcx-16,H-46,32,14);
  const on=u>=1.8&&u<7;for(let i=0;i<3;i++)anLflame(bcx-10+i*10,H-46,on?(16+6*Math.sin(t*10+i*2)):4,on?.9:.3);
  // thermometer dipped in
  const tx=bcx+bw/2-16,t0=bt-36,t1=bb-10,tl=t1-t0-6,fr=Math.min(1,v.dT/100)*ht;
  ctx.fillStyle='#0b0b0d';ctx.fillRect(tx-4,t0,8,t1-t0);ctx.strokeStyle=C.ink;ctx.lineWidth=1.5;ctx.strokeRect(tx-4,t0,8,t1-t0);
  ctx.fillStyle='#ff8a6a';ctx.fillRect(tx-2,t1-6-tl*fr,4,6+tl*fr);dot(tx,t1,6,'#ff8a6a');
  say('ΔT = +'+nf(v.dT*ht,0)+' K',bcx+bw/2+8,Math.max(46,t1-6-tl*fr+4),{a:'left',c:C.ink,z,m:1});
  if(!nar)say('m = '+nf(v.m,1)+' kg',bcx-bw/2-8,ly+14,{a:'right',c:C.ink,z,m:1});
  // what each factor means, and the heat so far
  const px=nar?W*.5:W*.5,y0=nar?50:66,g=nar?19:24;
  if(nar){say('m = '+nf(v.m,1)+' kg   ΔT = '+nf(v.dT,0)+' K',px,y0,{a:'left',c:C.ink,z,m:1});say('c = '+nf(v.c,0)+' J/kg·K',px,y0+g,{a:'left',c:C.ink,z,m:1});say('(J to warm 1 kg by 1 K)',px,y0+2*g,{a:'left',c:C.mute,z:z-1})}
  else{say('m = '+nf(v.m,1)+' kg',px,y0,{a:'left',c:C.ink,z,m:1});say('c = '+nf(v.c,0)+' J/kg·K   (energy to warm 1 kg by 1 K)',px,y0+g,{a:'left',c:C.ink,z,m:1});
    say('ΔT = '+nf(v.dT,0)+' K',px,y0+2*g,{a:'left',c:C.ink,z,m:1})}
  const yq=y0+3*g+14;say((ht<1?'Q so far = ':'Q = ')+nf(res*ht,0)+' J',px,yq,{a:'left',c:C.yel,z:z+3,m:1,w:600});
  const qb=Math.min(W-px-14,nar?W-px-10:280);ctx.fillStyle='#1c1c21';ctx.fillRect(px,yq+10,qb,10);ctx.fillStyle=C.yel;ctx.fillRect(px,yq+10,qb*ht,10);
  say((nar?'2 kW burner: ':'On a 2 kW burner this takes ')+nf(res/2000,1)+' s',px,yq+40,{a:'left',c:C.mute,z,m:1});
  anLcap(u<1.8?'Liquid of mass m in a beaker, about to be heated':u<7?'The flame pours in heat; the temperature climbs':'Heat needed Q = m c ΔT');
  anLeq('Q = m c ΔT = '+nf(v.m,1)+' × '+nf(v.c,0)+' × '+nf(v.dT,0)+' = ',nf(res,0)+' J');
}

/* ---------- Beats: two close notes add to a loud–soft pattern ---------- */
function anLBeats(v,res,t){
  const nar=W<600,z=nar?11:13,fb=Math.abs(v.f1-v.f2),fc=(v.f1+v.f2)/2,u=t%9;
  const xL=nar?14:118,xR=W-(nar?14:96),A=Math.min(40,(H-110)/11),oy=Math.max(0,(H-40-((nar?58:50)+8.5*A+(nar?48:32)+50))/2),r1=(nar?58:50)+A+oy,r2=r1+2*A+(nar?22:14),r3=r2+3*A+(nar?26:18);
  const Tw=fb>0?2/fb:20/fc,fcd=fb>0?Math.min(fc,10*fb):fc,d1=fcd+(v.f1-fc),d2=fcd+(v.f2-fc),t0=t*Tw/7,X=tau=>xL+tau/Tw*(xR-xL);
  const wave=(y,amp,fn,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();for(let x=xL;x<=xR;x+=1.5){const tau=(x-xL)/(xR-xL)*Tw,yy=y-amp*fn(t0+tau);x>xL?ctx.lineTo(x,yy):ctx.moveTo(x,yy)}ctx.stroke()};
  for(const r of[r1,r2,r3])ln(xL,r,xR,r,'#26262c',1);
  wave(r1,A,s=>Math.sin(2*Math.PI*d1*s),C.sky,2);wave(r2,A,s=>Math.sin(2*Math.PI*d2*s),C.lil,2);
  wave(r3,A,s=>Math.sin(2*Math.PI*d1*s)+Math.sin(2*Math.PI*d2*s),C.ink,2);
  if(fb>0){const env=s=>2*Math.abs(Math.cos(Math.PI*fb*s));wave(r3,A,env,C.yel,1.4);wave(r3,-A,env,C.yel,1.4);
    const k0=Math.ceil(t0*fb-.5),ta=(k0+.5)/fb-t0,xa=X(ta),xb=X(ta+1/fb),yb=r3+2*A+8;
    if(xb<=xR+1){ln(xa,yb,xb,yb,C.yel,1.5);ln(xa,yb-4,xa,yb+4,C.yel,1.5);ln(xb,yb-4,xb,yb+4,C.yel,1.5);say('1 beat = '+nf(1/fb,3)+' s',(xa+xb)/2,yb+15,{c:C.yel,z:z-1,m:1})}}
  const lab=(y,s,c)=>nar?say(s,xL,y-A-6,{a:'left',c,z,m:1}):say(s,xL-10,y+5,{a:'right',c,z,m:1});
  lab(r1,'f₁ = '+nf(v.f1,0)+' Hz',C.sky);lab(r2,'f₂ = '+nf(v.f2,0)+' Hz',C.lil);if(nar){if(fb===0)lab(r3,'sum',C.ink)}else lab(r3,'sum',C.ink);
  if(fcd<fc&&r3+2*A+38<H-26)say('(waves drawn slower than real so the shape shows)',W/2,r3+2*A+38,{c:C.mute,z:z-2});
  // loudness you hear: a speaker that pulses fb times a second (slowed if very fast)
  if(!nar){const sx=W-50,fv=Math.min(fb,5),ld=fb>0?Math.abs(Math.cos(Math.PI*fv*t)):1;ctx.fillStyle=C.ink;ctx.fillRect(sx-22,r3-8,10,16);
    poly([[sx-12,r3-8],[sx-2,r3-16],[sx-2,r3+16],[sx-12,r3+8]],C.ink);
    for(let k=1;k<=3;k++){ctx.strokeStyle=`rgba(255,241,184,${ld*(1-k*.22)})`;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(sx-2,r3,8+k*9,-.7,.7);ctx.stroke()}
    say('loudness',sx-6,r3+34,{c:C.mute,z:z-1})}
  anLcap(fb===0?'Same frequency: the notes stay in step, no beats':u<3?'Two notes: f₁ = '+nf(v.f1,0)+' Hz and f₂ = '+nf(v.f2,0)+' Hz':u<6?'Added together they drift in and out of step':fb>15?'Loud–soft '+nf(fb,0)+' times a second: too fast to count, it sounds rough':'In step: loud. Out of step: soft. '+nf(fb,0)+' times a second');
  anLeq('f_b = |f₁ − f₂| = |'+nf(v.f1,0)+' − '+nf(v.f2,0)+'| = ',nf(res,0)+' Hz');
}

/* ---------- Vibrating string: standing wave between two fixed ends ---------- */
function anLString(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%10,xa=nar?20:50,room=W-xa-(nar?70:90),Lp=Math.max(50,room*Math.sqrt(v.L/2)),xb=xa+Lp,sy=Math.round(H*(nar?.4:.46));
  const A=Math.min(34,Lp*.2,H*.1),fv=.5+.55*Math.log10(Math.max(1,res)),w=2*Math.PI*fv*t,lw=1.2+2.2*Math.sqrt(v.mu/10),vel=Math.sqrt(v.T/(v.mu/1000));
  ln(xa,sy-40,xa,sy+40,C.ink,4);for(let y=sy-36;y<sy+40;y+=12)ln(xa,y,xa-9,y+9,'#4a4a53',1.5);
  // pulley and hanging load (sets the tension)
  const pr=11;ctx.strokeStyle=C.mute;ctx.lineWidth=2;ctx.beginPath();ctx.arc(xb,sy+pr,pr,0,7);ctx.stroke();dot(xb,sy+pr,2.5,C.mute);ln(xb,sy+pr,xb-14,sy+pr+26,C.mute,2);
  const ms=16+22*Math.cbrt(v.T/500),my=Math.min(H-34-ms,sy+pr+44);ln(xb+pr,sy+pr,xb+pr,my,'#cfd0d6',lw);ctx.fillStyle=C.lil;ctx.fillRect(xb+pr-ms/2,my,ms,ms);
  {const rt=xb+pr+ms/2+(nar?70:84)<W;say('T = '+nf(v.T,0)+' N',rt?xb+pr+ms/2+6:xb+pr-ms/2-6,my+ms/2+4,{a:rt?'left':'right',c:C.ink,z,m:1})}
  const shp=(f)=>{ctx.beginPath();for(let i=0;i<=80;i++){const q=i/80,x=xa+q*Lp,y=sy-f(q);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke()};
  const comp=u<6.6?1-easeC((u-5.2)/1.4):0;
  if(comp>0){ctx.globalAlpha=comp;ctx.lineWidth=1.6;ctx.strokeStyle=C.sky;shp(q=>A/2*Math.sin(Math.PI*q-w));ctx.strokeStyle=C.mint;shp(q=>A/2*Math.sin(Math.PI*q+w));ctx.globalAlpha=1}
  ctx.setLineDash([4,5]);ctx.lineWidth=1.2;ctx.strokeStyle='#5c5c65';shp(q=>A*Math.sin(Math.PI*q));shp(q=>-A*Math.sin(Math.PI*q));ctx.setLineDash([]);
  ctx.strokeStyle='#e8e8ee';ctx.lineWidth=lw+1;shp(q=>A*Math.sin(Math.PI*q)*Math.cos(w));
  dot(xa,sy,4,C.yel);dot(xb,sy,4,C.yel);say('N',xa+10,sy+16,{c:C.yel,z:z-1,w:600});say('N',xb-10,sy+16,{c:C.yel,z:z-1,w:600});say('A',(xa+xb)/2,sy-A-8,{c:C.yel,z:z-1,w:600});
  const yl=sy+A+20;ln(xa,yl,xb,yl,C.mute,1.2);ln(xa,yl-4,xa,yl+4,C.mute,1.2);ln(xb,yl-4,xb,yl+4,C.mute,1.2);say('L = '+nf(v.L,2)+' m',(xa+xb)/2,yl+16,{c:C.ink,z,m:1});
  say('μ = '+nf(v.mu,1)+' g/m',xa,yl+34,{a:'left',c:C.mute,z,m:1});
  const iy=nar?42:44;say('v = √(T/μ) = '+nf(vel,0)+' m/s     λ = 2L = '+nf(2*v.L,2)+' m',W/2,iy,{c:C.mute,z,m:1});
  say('f = '+nf(res,1)+' Hz',W-(nar?10:20),nar?yl+60:68,{a:'right',c:C.yel,z:z+3,m:1,w:600});if(!nar)say('(motion slowed down)',W-20,86,{a:'right',c:C.mute,z:z-2});
  anLcap(u<3.3?'Pluck it: waves run both ways along the string at v':u<6.6?'They reflect at the fixed ends and add up to a standing wave':'Half a wavelength fits: λ = 2L, so f = v ÷ 2L');
  anLeq((nar?'f = (1/2L) √(T/μ) = ':'f = (1/2L) √(T/μ) = (1/'+nf(2*v.L,2)+') × √('+nf(v.T,0)+' ÷ '+nf(v.mu/1000,4)+') = '),nf(res,1)+' Hz');
}

/* ---------- Speed of sound: compressions and rarefactions in air ---------- */
function anLSound(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%9,y0=nar?62:58,y1=Math.round(H*(nar?.5:.55)),xs=nar?34:56,xe=W-10,cs=.16*res,fv=.6,lam=cs/fv,k=2*Math.PI/lam,w=2*Math.PI*fv,Am=Math.min(lam*.16,9);
  const disp=x=>Am*Math.sin(k*(x-xs)-w*t);
  // speaker
  const sp=xs+disp(xs);ctx.fillStyle=C.ink;ctx.fillRect(xs-26,(y0+y1)/2-12,10,24);poly([[xs-16,(y0+y1)/2-12],[sp-2,y0+4],[sp-2,y1-4],[xs-16,(y0+y1)/2+12]],'#3a3a42',C.ink,1.5);ln(sp,y0+2,sp,y1-2,C.ink,3);
  ln(xs,y0-4,xe,y0-4,'#3a3a42',1.5);ln(xs,y1+4,xe,y1+4,'#3a3a42',1.5);
  const rows=Math.max(5,Math.floor((y1-y0)/12)),dx=nar?8:9,mid=Math.floor((xe-xs)/dx/2);
  for(let j=0;j<rows;j++)for(let i=1;(xs+i*dx)<xe-4;i++){const x0=xs+i*dx,x=x0+disp(x0),y=y0+(j+.5)*(y1-y0)/rows;if(x>xs+2&&x<xe-2)dot(x,y,(j===Math.floor(rows/2)&&i===mid)?4:2,(j===Math.floor(rows/2)&&i===mid)?C.yel:C.sky)}
  {const x0=xs+mid*dx,y=y0+(Math.floor(rows/2)+.5)*(y1-y0)/rows;ln(x0-Am,y+10,x0+Am,y+10,C.yel,1.2);}
  // C and R labels at the densest and thinnest places: density ∝ −d(disp)/dx, max where k(x−xs)−wt = π (mod 2π)
  for(let m=-2;m<40;m++){const xc=xs+(Math.PI+2*Math.PI*m+w*t%(2*Math.PI))/k,xr=xc-lam/2;
    if(xc>xs+8&&xc<xe-8)say('C',xc,y0-10,{c:C.ink,z:z-1,w:600});if(xr>xs+8&&xr<xe-8)say('R',xr,y0-10,{c:C.mute,z:z-1})}
  // pressure graph below
  const gy=Math.round((y1+H-30)/2)+2,ga=Math.min(24,(H-30-y1)/2-14);ln(xs,gy,xe,gy,'#3a3a42',1.2);
  ctx.strokeStyle=C.sky;ctx.lineWidth=2;ctx.beginPath();for(let x=xs;x<=xe;x+=2){const y=gy+ga*Math.cos(k*(x-xs)-w*t);x>xs?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  say('pressure',xs-4,gy-ga-4,{a:'left',c:C.mute,z:z-1});
  // a crest marker that travels at v
  const xm=xs+(Math.PI+w*t%(2*Math.PI))/k-lam*Math.floor(((Math.PI+w*t%(2*Math.PI))/k)/lam),xx=xm+lam*Math.max(0,Math.floor((xs+(xe-xs)*.25-xm)/lam)+1);
  if(xx<xe-40){arrow(xx,gy-ga-2,xx+Math.min(46,lam*.6),gy-ga-2,C.yel,2.5);say('v = '+nf(res,0)+' m/s',xx+Math.min(46,lam*.6)+6,gy-ga+2,{a:'left',c:C.yel,z,m:1})}
  say('γ = '+nf(v.gam,2)+'   P = '+nf(v.P,1)+' kPa   ρ = '+nf(v.rho,2)+' kg/m³',W/2,H-34+ (nar?0:0),{c:C.mute,z:z-1,m:1});
  anLcap(u<3?'The speaker squeezes (C) and stretches (R) the air':u<6?'Each layer only jiggles; the pattern travels at v':'Springier gas (γP) → faster; denser gas (ρ) → slower');
  anLeq((nar?'v = √(γP/ρ) = ':'v = √(γP/ρ) = √('+nf(v.gam,2)+' × '+nf(v.P*1000,0)+' ÷ '+nf(v.rho,2)+') = '),nf(res,0)+' m/s');
}

/* ---------- Simple interest: the same block added every year ---------- */
function anLSI(v,res,t){
  const nar=W<600,z=nar?11:13,N=Math.max(1,Math.round(v.t)),I=v.P*v.r/100,dy=Math.min(.7,5/N),Lp=N*dy+4,u=t%Lp,shown=Math.min(N,Math.floor(u/dy));
  const x0=nar?46:76,x1=W-(nar?12:24),y0=nar?62:56,y1=H-58,top=v.P+I*N,ci=v.P*(1+v.r/100)**N,mx=Math.max(top,Math.min(ci,top*1.25))*1.06,Y=a=>y1-a/mx*(y1-y0),bw=(x1-x0)/(N+1);
  ln(x0,y1,x1,y1,C.wire,2);ln(x0,y0,x0,y1,C.wire,2);
  say('0',x0-6,y1+4,{a:'right',c:C.mute,z:z-1,m:1});say(nf(v.P,0),x0-6,Y(v.P)+4,{a:'right',c:C.mute,z:z-1,m:1});if(I>0&&Y(v.P)-Y(top)>14)say(nf(top,0),x0-6,Y(top)+4,{a:'right',c:C.yel,z:z-1,m:1});
  ln(x0,Y(v.P),x1,Y(v.P),'#3a3a42',1,[3,4]);
  for(let k=0;k<=shown;k++){const bx=x0+k*bw+bw*.15,ww=bw*.7;ctx.fillStyle='#4a4a53';ctx.fillRect(bx,Y(v.P),ww,y1-Y(v.P));
    for(let j=0;j<k;j++){const ya=Y(v.P+I*(j+1)),yb=Y(v.P+I*j);ctx.fillStyle=j===k-1&&k===shown&&u<N*dy+dy?C.yel:C.sky;ctx.fillRect(bx,ya,ww,yb-ya);if(yb-ya>3){ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.strokeRect(bx,ya,ww,yb-ya)}}}
  const stp=Math.max(1,niceStep(N/(nar?5:10)));for(let k=0;k<=N;k+=stp)say(String(k),x0+k*bw+bw/2,y1+15,{c:C.mute,z:z-1,m:1});say('years →',x1,y1+30,{a:'right',c:C.mute,z:z-1});
  // compound interest for comparison (clipped at the top of the chart)
  ctx.save();ctx.beginPath();ctx.rect(x0,y0-4,x1-x0,y1-y0+4);ctx.clip();ctx.strokeStyle=C.lil;ctx.lineWidth=1.6;ctx.setLineDash([5,5]);ctx.beginPath();
  for(let i=0;i<=N*6;i++){const k=i/6,px=x0+k*bw+bw/2,py=Y(v.P*(1+v.r/100)**k);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke();ctx.setLineDash([]);ctx.restore();
  if(shown>=N){ln(x0+bw/2,Y(v.P),x0+N*bw+bw/2,Y(top),C.yel,2)}
  const lx=nar?x0+8:x0+12;say('▬ principal',lx,y0+2,{a:'left',c:C.mute,z:z-1});say('▬ interest',lx+(nar?80:96),y0+2,{a:'left',c:C.sky,z:z-1});say('- - compound (to compare)',lx+(nar?160:186),y0+2,{a:'left',c:C.lil,z:z-1});
  if(shown>0){const xb=x0+shown*bw+bw/2;say('+'+nf(I,2),xb,Math.max(y0+18,Y(v.P+I*shown)-6),{c:C.yel,z:z-1,m:1})}
  anLcap(shown===0&&v.r>0?'Start: you lend the principal P = '+nf(v.P,0):v.r===0?'Rate 0%: no interest, the money stays '+nf(v.P,0):shown<N?'Year '+shown+': + '+nf(I,2)+' ('+nf(v.r,1)+'% of '+nf(v.P,0)+'), the same every year':'After '+N+' years: SI = '+nf(res,2)+', amount = '+nf(v.P+res,2));
  anLeq('SI = P r t ÷ 100 = '+nf(v.P,0)+' × '+nf(v.r,1)+' × '+nf(v.t,0)+' ÷ 100 = ',nf(res,2));
}

/* ---------- Profit / loss percentage: cost and selling price bars ---------- */
function anLProfit(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%9,C0=v.Cp,S=v.S,gb=easeC(u/1.6),gs=easeC((u-2)/1.6),gap=u>=4;
  const base=H-50,mh=base-(nar?84:70),sc=mh/Math.max(C0,S),bw=nar?54:70,xc=W*(nar?.27:.4),xs=xc+bw+(nar?40:70);
  // ruler of the cost price: 0% at the floor, 100% at the top of C
  const rx=xc-(nar?16:22),pc=sc*C0,step=Math.max(10,niceStep(600/pc));
  ln(rx,base,rx,base-Math.max(C0,S)*sc,'#4a4a53',1.5);
  for(let q=0;q*pc/100<=Math.max(C0,S)*sc+.5;q+=step){const y=base-q*pc/100,big=q%100===0;ln(rx-(big?8:4),y,rx,y,big?C.mute:'#4a4a53',1.5)}
  say('0%',rx-10,base+4,{a:'right',c:C.mute,z:z-1,m:1});if(pc>=14)say('100%',rx-10,base-pc+4,{a:'right',c:C.mute,z:z-1,m:1});
  ctx.fillStyle='#4a4a53';ctx.fillRect(xc,base-C0*sc*gb,bw,C0*sc*gb);
  ctx.fillStyle='rgba(169,212,255,.7)';ctx.fillRect(xs,base-S*sc*gs,bw,S*sc*gs);
  say('C = '+nf(C0,0),xc+bw/2,base+16,{c:C.ink,z,m:1});say('S = '+nf(S,0),xs+bw/2,base+16,{c:C.sky,z,m:1});
  if(gb>0&&C0*sc*gb>24)say('cost',xc+bw/2,base-10,{c:C.ink,z:z-1});if(gs>0&&S*sc*gs>24)say('sold',xs+bw/2,base-10,{c:C.ink,z:z-1});
  if(gap){const al=Math.min(1,(u-4)/.6),yc=base-C0*sc,ys=base-S*sc,lo=Math.min(yc,ys),hi=Math.max(yc,ys);ctx.globalAlpha=al;
    ln(rx,yc,xs+bw+10,yc,C.mute,1.2,[4,4]);if(Math.abs(ys-yc)>14)say(nf(S/C0*100,1)+'%',rx-10,ys+4,{a:'right',c:C.sky,z:z-1,m:1});
    if(S!==C0){ctx.fillStyle=S>C0?'rgba(255,241,184,.85)':'rgba(255,160,150,.75)';ctx.fillRect(S>C0?xs:xc,lo,bw,hi-lo);
      const bx=xs+bw+14;ln(bx,lo,bx,hi,C.yel,2);ln(bx-4,lo,bx+4,lo,C.yel,2);ln(bx-4,hi,bx+4,hi,C.yel,2);
      say((S>C0?'profit ':'loss ')+nf(Math.abs(S-C0),0),bx+8,(lo+hi)/2-4,{a:'left',c:C.yel,z,m:1});
      say((res>0?'+':'')+nf(res,2)+'%',bx+8,(lo+hi)/2+16,{a:'left',c:C.yel,z:z+3,m:1,w:600})}
    ctx.globalAlpha=1}
  anLcap(u<2?'Bought for the cost price C = '+nf(C0,0):u<4?'Sold for the selling price S = '+nf(S,0):S===C0?'No profit, no loss (0%)':(S>C0?'Profit = ':'Loss = ')+nf(Math.abs(S-C0),0)+', which is '+nf(Math.abs(res),2)+'% of the cost price');
  anLeq((nar?'(S − C) ÷ C × 100 = ':'Profit % = (S − C) ÷ C × 100 = ')+'('+nf(S,0)+' − '+nf(C0,0)+') ÷ '+nf(C0,0)+' × 100 = ',(res>0?'+':'')+nf(res,2)+'%');
}

/* planned input changes */
SIMS.find(s=>s.id==='prism').draw=anLPrism;
SIMS.find(s=>s.id==='lensmaker').draw=anLLensmaker;
SIMS.find(s=>s.id==='lpow').draw=anLLpow;
SIMS.find(s=>s.id==='refidx').draw=anLRefidx;
SIMS.find(s=>s.id==='debroglie').draw=anLDebroglie;
SIMS.find(s=>s.id==='young').draw=anLYoung;
SIMS.find(s=>s.id==='buoy').draw=anLBuoy;
SIMS.find(s=>s.id==='carnot').draw=anLCarnot;
SIMS.find(s=>s.id==='expand').draw=anLExpand;
SIMS.find(s=>s.id==='heat').draw=anLHeat;
SIMS.find(s=>s.id==='beats').draw=anLBeats;
SIMS.find(s=>s.id==='string').draw=anLString;
SIMS.find(s=>s.id==='sound').draw=anLSound;
SIMS.find(s=>s.id==='si').draw=anLSI;
SIMS.find(s=>s.id==='profit').draw=anLProfit;

/* ================= Teaching animations: Chemistry ================= */
/* ================= Chemistry teaching animations (anK*) ================= */
function anKCap(s,c){say(s,W/2,22,{c:c||C.ink,z:W<600?12:14,w:600})}
function anKEq(s){say(s,W/2,H-12,{c:C.yel,m:1,z:W<600?11:13,w:600})}
function anKPh(t,P,cuts){const u=((t%P)+P)%P;let i=0;while(i<cuts.length&&u>=cuts[i])i++;const a=i?cuts[i-1]:0,b=i<cuts.length?cuts[i]:P;return{i,u,p:Math.max(0,Math.min(1,(u-a)/(b-a)))}}
function anKRnd(s){let sd=s;return()=>(sd=sd*16807%2147483647)/2147483647}
const anKG=x=>{const a=Math.abs(x);return!a||a>=100?nf(x,1):a>=1?nf(x,3):nf(x,Math.min(9,2-Math.floor(Math.log10(a))))};
const anKSup=s=>String(s).split('').map(c=>SUP[c]||c).join('');
const anKCl=(x,a,b)=>Math.max(a,Math.min(b,x)),anKB='#ff9f80',anKFix=(x,d)=>x.toFixed(d).replace('-','−');
function anKBeaker(x,y,w,h,lvl,fill){const ly=y+h*(1-anKCl(lvl,0,1));if(fill){ctx.fillStyle=fill;ctx.fillRect(x+2,ly,w-4,y+h-ly-2)}
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-7,y-5);ctx.lineTo(x,y);ctx.lineTo(x,y+h);ctx.lineTo(x+w,y+h);ctx.lineTo(x+w,y);ctx.lineTo(x+w+7,y-5);ctx.stroke();return ly}
function anKGauge(x,y,r,fr,col){ctx.fillStyle='#101014';ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();ctx.strokeStyle=C.ink;ctx.lineWidth=2;ctx.stroke();
  for(let k=0;k<=10;k++){const a=(.75+1.5*k/10)*Math.PI;ln(x+(r-5)*Math.cos(a),y+(r-5)*Math.sin(a),x+(r-1)*Math.cos(a),y+(r-1)*Math.sin(a),C.mute,1.2)}
  const a=(.75+1.5*anKCl(fr,0,1))*Math.PI;ln(x,y,x+(r-7)*Math.cos(a),y+(r-7)*Math.sin(a),col||C.yel,2.5);dot(x,y,3,C.ink)}
/* waterfall bars: items {l,a,b,c,txt,link} ; rev = how much of each bar is shown (0..1) */
function anKFall(o){const n=o.items.length;let lo=0,hi=0;o.items.forEach(it=>{lo=Math.min(lo,it.a,it.b);hi=Math.max(hi,it.a,it.b)});if(hi-lo<1e-9)hi=lo+1;
  const z=W<600?10:12,yb0=o.y0+16,yb1=o.y1-40,Y=v=>yb1-(v-lo)/(hi-lo)*(yb1-yb0),cw=(o.x1-o.x0)/n,bw=Math.min(56,cw*.46);
  ln(o.x0,Y(0),o.x1,Y(0),C.mute,1,[4,4]);say('0',o.x0-4,Y(0)+4,{a:'right',c:C.mute,z:z-1,m:1});
  o.items.forEach((it,k)=>{const f=anKCl(o.rev[k],0,1),cx=o.x0+cw*(k+.5),ya=Y(it.a),yb=Y(it.a+(it.b-it.a)*f);
    say(it.l,cx,o.y1-6,{c:f>0?it.c:C.wire,z,m:1,w:600});if(f<=0)return;
    ctx.globalAlpha=.85;ctx.fillStyle=it.c;ctx.fillRect(cx-bw/2,Math.min(ya,yb),bw,Math.max(1.5,Math.abs(yb-ya)));ctx.globalAlpha=1;
    if(f>=1){if(it.link&&k<n-1)ln(cx+bw/2,yb,cx+cw-bw/2,yb,C.mute,1,[3,3]);say(it.txt,cx,it.b>=it.a?yb-6:yb+14,{c:it.tc||it.c,z,m:1})}})}

/* ---------- Molarity and molality ---------- */
function anKConc(v,res,t,mo){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3,6.5]),amt=mo?v.kg:v.V,un=mo?'kg':'L',cap=Math.max(amt,1)*1.3;
  const N=Math.max(1,Math.round(v.n*10)),per=Math.min(500,Math.round(res*10));
  const top=nar?100:94,bot=H-(nar?92:52)-(mo?22:0),bh=bot-top,bw=nar?W*.36:Math.min(180,W*.22),x1=nar?W*.08:W*.13,x2=nar?W*.56:W*.6;
  const col='rgba(169,212,255,'+(.07+Math.min(.45,res/25))+')';
  const ly1=anKBeaker(x1,top,bw,bh,amt/cap,mo?'rgba(169,212,255,.12)':col);
  // graduations (every nice step) on the first beaker
  const st=niceStep(cap/4);for(let g=st;g<cap;g+=st){const y=bot-bh*g/cap;ln(x1,y,x1+8,y,C.wire,1.5);if(!nar)say(nf(g,2)+' '+un,x1-6,y+4,{a:'right',c:C.mute,z:10,m:1})}
  const r1=anKRnd(7),cx=x1+bw/2;
  // dish with the solute
  if(ph.i<2){ctx.strokeStyle=C.mute;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(cx-38,top-14);ctx.quadraticCurveTo(cx,top-4,cx+38,top-14);ctx.stroke()}
  for(let k=0;k<N;k++){const tx=x1+6+r1()*(bw-12),ty=ly1+5+r1()*Math.max(1,bot-ly1-10),px=cx+((k%10)-4.5)*6.5,py=top-17-Math.floor(k/10)*6;
    const d=k/N*.45,f=ph.i===0?0:ph.i===2?1:easeC((ph.p-d)/.55),j=f>=1?2*Math.sin(t*1.7+k):0;
    dot(px+(tx-px)*f+j,py+(ty-py)*f+(f>=1?2*Math.cos(t*1.3+k*2):0),nar?2.4:3,f>=1?C.lil:C.ink)}
  if(ph.i<2)say('n = '+nf(v.n,1)+' mol',cx+44,top-12,{a:'left',c:C.ink,z,m:1});
  // balance under the beaker (molality)
  const bal=(x)=>{ctx.fillStyle='#26262c';ctx.fillRect(x-10,bot+2,bw+20,20);ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(x-10,bot+2,bw+20,20)};
  if(mo){bal(x1);say(nf(v.kg,2)+' kg solvent',cx,bot+16,{c:C.sky,z:10,m:1})}
  const lab=mo?'':(nf(v.V,2)+' L of solution');if(!mo)say(lab,cx,bot+18,{c:C.sky,z,m:1});
  // the reference: 1 L (or 1 kg of solvent) of the same solution
  if(ph.i===2){const a=easeC(ph.p/.25);ctx.globalAlpha=a;
    const ly2=anKBeaker(x2,top,bw,bh,1/cap,col);const r2=anKRnd(19);
    for(let k=0;k<per;k++)dot(x2+5+r2()*(bw-10)+1.5*Math.sin(t*1.5+k),ly2+4+r2()*Math.max(1,bot-ly2-8),per>150?1.6:nar?2.4:3,C.lil);
    if(mo){bal(x2);say('1 kg solvent',x2+bw/2,bot+16,{c:C.sky,z:10,m:1})}else say('1 L of solution',x2+bw/2,bot+18,{c:C.sky,z,m:1});
    say('holds '+nf(res,3)+' mol'+(res*10>500?' (500 dots shown)':per<1?' (under 1 dot)':''),x2+bw/2,Math.min(ly2,top)-10,{c:C.yel,z,m:1,w:600});
    if(!nar){arrow(x1+bw+16,top+bh*.55,x2-18,top+bh*.55,C.mute,2);say(mo?'per 1 kg':'per 1 L',(x1+bw+x2)/2,top+bh*.55-10,{c:C.mute,z:11})}
    ctx.globalAlpha=1}
  else say(mo?'n = '+nf(v.n,1)+' mol in '+nf(v.kg,2)+' kg of solvent':'n = '+nf(v.n,1)+' mol in '+nf(v.V,2)+' L',x2+bw/2,top+bh*.45,{c:ph.i?C.ink:C.mute,z,m:1});
  const cap0=mo?'Weigh '+nf(v.kg,2)+' kg of solvent and n = '+nf(v.n,1)+' mol of solute (dot = 0.1 mol)':'Measure n = '+nf(v.n,1)+' mol of solute (each dot = 0.1 mol)';
  const cap1=mo?'Dissolve: we count the solvent mass ('+nf(v.kg,2)+' kg), not the solution':'Dissolve it and make the solution up to V = '+nf(v.V,2)+' L';
  const cap2=mo?'Molality = mol of solute per 1 kg of solvent: '+nf(res,2)+' mol/kg':'Molarity = mol of solute in each 1 L of solution: '+nf(res,2)+' mol/L';
  anKCap([cap0,cap1,cap2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq(mo?'m = n ÷ kg = '+nf(v.n,2)+' ÷ '+nf(v.kg,2)+' = '+nf(res,3)+' mol/kg':'M = n ÷ V = '+nf(v.n,2)+' ÷ '+nf(v.V,2)+' = '+nf(res,3)+' mol/L');
}
function anKMolar(v,res,t){anKConc(v,res,t,0)}
function anKMolal(v,res,t){anKConc(v,res,t,1)}

/* ---------- Boiling point elevation / freezing point depression ---------- */
function anKIEx(i){const r=Math.round(i);
  if(Math.abs(i-.5)<.05)return['2 molecules pair into 1','(ethanoic acid in benzene)'];
  if(Math.abs(i-r)>.05)return[i<1?'partly paired up:':'partly split:',nf(i,1)+' particles per unit on average'];
  return r===1?['does not split','(glucose, urea)']:r===2?['NaCl → Na⁺ + Cl⁻']:r===3?['CaCl₂ → Ca²⁺ + 2Cl⁻']:['AlCl₃ → Al³⁺ + 3Cl⁻']}
function anKColl(v,res,t,boil){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,13,[3.5,7.5]),i=v.i,m=v.m,K=boil?v.Kb:v.Kf,sg=boil?1:-1;
  const water=boil?Math.abs(K-.52)<.006:Math.abs(K-1.86)<.006,T0=boil?100:0,sym=boil?'Tb':'Tf',dsym=boil?'ΔTb':'ΔTf';
  const top=nar?162:62,bot=H-(nar?62:52),bx=nar?W*.05:W*.05,bw=nar?W*.5:Math.min(W*.3,240),bh=bot-top,ly=top+bh*.22;
  // the beaker
  anKBeaker(bx,top,bw,bh,.78,'rgba(169,212,255,.13)');
  const Np=m>0?Math.max(1,Math.min(120,Math.round(i*m*10))):0,rr=anKRnd(5);
  for(let k=0;k<Np;k++){const tx=bx+7+rr()*(bw-14),ty=ly+7+rr()*(bot-ly-14);if(ph.i===0)continue;
    const d=k/Math.max(1,Np)*.5,f=ph.i===2?1:easeC((ph.p-d)/.4);if(f<=0)continue;const sy=top-30;
    dot(tx+1.5*Math.sin(t*1.6+k),sy+(ty-sy)*f+1.5*Math.cos(t*1.2+k),nar?2.6:3,C.lil)}
  // reading of the thermometer (relative to the pure solvent)
  const read=ph.i<2?0:sg*res*easeC(ph.p/.6),done=ph.i===0||(ph.i===2&&ph.p>.62);
  if(boil&&done){for(let k=0;k<9;k++){const hh=bot-ly-8,y=bot-6-((t*42+k*53)%hh),x=bx+14+((k*37)%(bw-28));ctx.strokeStyle='rgba(245,245,247,.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x+2*Math.sin(t*5+k),y,2.5+3*(bot-y)/hh,0,7);ctx.stroke()}
    for(let k=0;k<5;k++){const u=(t*.7+k*.21)%1;dot(bx+20+((k*53)%(bw-40)),ly-4-u*40,2,`rgba(169,212,255,${1-u})`)}}
  if(!boil){const fr=ph.i===0?easeC(ph.p/.7):ph.i===1?1-easeC(ph.p/.3):ph.p>.62?easeC((ph.p-.62)/.38):0,cs=nar?9:11,cols=Math.floor((bw-12)/cs),tot=Math.round(cols*3*fr);
    for(let k=0;k<tot;k++){const cxk=bx+6+(k%cols)*cs,cyk=bot-4-cs-Math.floor(k/cols)*cs;ctx.strokeStyle='rgba(230,240,255,.75)';ctx.lineWidth=1.2;ctx.strokeRect(cxk+1,cyk+1,cs-2,cs-2)}
    if(fr>.3)say('ice (pure solvent)',bx+bw/2,bot-cs*3-10,{c:C.ink,z:z-1})}
  say(ph.i===0||m===0?'pure solvent':'solution: '+nf(i*m,2)+' mol/kg of particles',bx+bw/2,bot+16,{c:ph.i===0?C.sky:C.lil,z,m:1});
  // what one formula unit gives
  const dx=nar?W*.06:bx+bw+W*.05,dy=nar?62:top+28,ex=anKIEx(i),sp=ph.i===0?0:ph.i===1?easeC(ph.p/.5):1;
  say('1 unit → i = '+nf(i,1)+' particle'+(i===1?'':'s'),dx,dy,{a:'left',c:C.ink,z,w:600});
  const uy=dy+22,us=9;
  if(i<.75){for(const o of[0,1]){const x=dx+8+o*16*(1-sp)+8*sp;ctx.fillStyle=C.lil;ctx.fillRect(x-us/2,uy-us/2,us,us)}
    arrow(dx+44,uy,dx+66,uy,C.mute,2);ctx.globalAlpha=sp;dot(dx+86,uy,7,C.lil);ctx.globalAlpha=1}
  else{const kk=Math.max(1,Math.round(i));ctx.fillStyle=C.lil;ctx.fillRect(dx+8-us/2,uy-us/2,us,us);arrow(dx+24,uy,dx+46,uy,C.mute,2);
    for(let q=0;q<kk;q++)dot(dx+62+q*18*sp,uy,5,C.lil)}
  ex.forEach((l,q)=>say(l,dx,uy+26+q*16,{a:'left',c:C.mute,z:z-1}));
  if(i*m>2)say('(the formula is only accurate for dilute solutions)',dx,uy+26+ex.length*16+(nar?0:8),{a:'left',c:'#ff8a80',z:z-1});
  // thermometer
  const tx=nar?W*.8:W*.84,yT=top+4,yB=bot-14,D=Math.max(res,.05),lo=boil?-.3*D:-1.3*D,hi=boil?1.3*D:.3*D,Y=r=>yB-(r-lo)/(hi-lo)*(yB-yT);
  ctx.fillStyle='#141418';ctx.fillRect(tx-6,yT-4,12,yB-yT+8);ctx.strokeStyle=C.ink;ctx.lineWidth=1.5;ctx.strokeRect(tx-6,yT-4,12,yB-yT+8);
  dot(tx,yB+12,10,'#ff8a80');ctx.fillStyle='#ff8a80';ctx.fillRect(tx-3,Y(read),6,yB+4-Y(read));
  const stp=niceStep((hi-lo)/4),dec=stp<.1?2:stp<1?1:0;
  for(let g=Math.ceil(lo/stp)*stp;g<=hi+1e-9;g+=stp){const y=Y(g);ln(tx-12,y,tx-6,y,C.mute,1.5);
    say(water?nf(T0+g,dec+(T0?0:0))+' °C':Math.abs(g)<1e-9?sym+'°':(g>0?'+':'−')+nf(Math.abs(g),dec),tx-16,y+4,{a:'right',c:C.mute,z:10,m:1})}
  ln(tx+8,Y(0),tx+30,Y(0),C.sky,1.5,[3,3]);say('pure',tx+33,Y(0)+(boil?12:-4),{a:'left',c:C.sky,z:10});
  if(ph.i===2&&res>0){const y1=Y(sg*res);ln(tx+8,y1,tx+30,y1,C.yel,1.5,[3,3]);if(Math.abs(Y(read)-Y(0))>10)arrow(tx+22,Y(0),tx+22,Y(read),C.yel,2);
    if(ph.p>.62)say(dsym,tx+33,(Y(0)+y1)/2+4,{a:'left',c:C.yel,z:11,m:1})}
  const rd=water?nf(T0+read,2)+' °C':(read?(sg>0?sym+'° + ':sym+'° − ')+nf(Math.abs(read),2)+' K':sym+'°');
  say(rd,tx,yT-12,{c:ph.i===2?C.yel:C.ink,z,m:1});
  const c0=boil?(water?'Pure water boils at 100 °C':'Pure solvent boils at Tb°'):(water?'Pure water freezes at 0 °C':'Pure solvent freezes at Tf°');
  const c1=m>0?'Add solute: m = '+nf(m,1)+' mol/kg, each unit gives i = '+nf(i,1)+' particle'+(i===1?'':'s'):'m = 0: nothing dissolved';
  const c2=m>0?(boil?'Solute particles hold solvent back: it boils '+nf(res,2)+' K higher':'Solute particles get in the way of the ice: it freezes '+nf(res,2)+' K lower'):(boil?'No solute, so the boiling point does not change':'No solute, so the freezing point does not change');
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq(dsym+' = i × '+(boil?'Kb':'Kf')+' × m = '+nf(i,1)+' × '+nf(K,2)+' × '+nf(m,2)+' = '+nf(res,3)+' K'+(water?(boil?' → boils at ':' → freezes at ')+nf(T0+sg*res,2)+' °C':''));
}
function anKDtb(v,res,t){anKColl(v,res,t,1)}
function anKDtf(v,res,t){anKColl(v,res,t,0)}

/* ---------- Osmotic pressure ---------- */
function anKOsmo(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,13,[3,7.5]);
  const ux0=nar?W*.1:W*.07,ux1=nar?W*.9:W*.55,aw=(ux1-ux0)*.28,top=nar?62:56,cb=nar?300:H-56,ch=24,xm=(ux0+ux1)/2;
  const L0=top+(cb-ch-top)*.45,dh=(cb-ch-top)*.3*Math.min(1,.25+.75*Math.log10(1+res)/Math.log10(264));
  const e=ph.i===0?0:ph.i===1?easeC(ph.p/.8):1-easeC(ph.p/.5),lL=L0+dh*e,lR=L0-dh*e;
  ctx.fillStyle='rgba(169,212,255,.18)';ctx.fillRect(ux0,lL,aw,cb-lL);ctx.fillRect(ux0+aw,cb-ch,xm-ux0-aw,ch);
  ctx.fillStyle='rgba(207,198,255,.22)';ctx.fillRect(ux1-aw,lR,aw,cb-lR);ctx.fillRect(xm,cb-ch,ux1-aw-xm,ch);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(ux0,top);ctx.lineTo(ux0,cb);ctx.lineTo(ux1,cb);ctx.lineTo(ux1,top);ctx.moveTo(ux0+aw,top);ctx.lineTo(ux0+aw,cb-ch);ctx.lineTo(ux1-aw,cb-ch);ctx.lineTo(ux1-aw,top);ctx.stroke();
  ln(xm,cb-ch-6,xm,cb+6,C.yel,2.5,[3,3]);say('membrane',xm,cb+18,{c:C.yel,z:z-1});
  const Ns=Math.max(1,Math.min(120,Math.round(v.i*v.C*60))),rr=anKRnd(9);
  for(let k=0;k<Ns;k++){const fx=rr(),fy=rr();dot(ux1-aw+6+fx*(aw-12)+1.5*Math.sin(t*1.4+k),lR+6+fy*(cb-lR-12)+1.5*Math.cos(t+k),nar?2.6:3.2,C.lil)}
  // solvent molecules crossing the membrane
  const span=ux1-aw-(ux0+aw);for(let k=0;k<7;k++){const s=((t*.35+k/7)%1),back=ph.i===2&&ph.p>.5&&k%2;const x=ux0+aw+(back?1-s:s)*span;dot(x,cb-ch/2+((k%3)-1)*6,2.4,C.sky)}
  if(ph.i===1)arrow(xm-30,cb-ch-14,xm+30,cb-ch-14,C.sky,2.5);
  if(ph.i===2){const px=ux1-aw+3,pw=aw-6,a=1-ph.p*0;ctx.fillStyle='#cfd0d6';ctx.fillRect(px,lR-9,pw,9);ln(px+pw/2,lR-9,px+pw/2,lR-30,'#8f9098',4);
    arrow(px+pw/2,lR-64,px+pw/2,lR-34,C.yel,3);say('π',px+pw/2+10,lR-48,{a:'left',c:C.yel,z:z+1,w:700})}
  ln(ux0+aw+4,lL,ux1-aw-4,lL,C.wire,1,[2,4]);
  if(Math.abs(lR-lL)>8){ln(ux1-aw-14,lR,ux1-aw-14,lL,C.ink,1.5);say('h',ux1-aw-20,(lR+lL)/2+4,{a:'right',c:C.ink,z:z-1,m:1})}
  say('pure solvent',ux0+aw/2,top-8,{c:C.sky,z});say('solution',ux1-aw/2,top-8,{c:C.lil,z});
  const lines=['C = '+nf(v.C,2)+' mol/L,  i = '+nf(v.i,1),'T = '+nf(v.T,0)+' K,  R = 0.0821 L·atm/(mol·K)','π = '+nf(res,3)+' atm','≈ '+nf(res*10.33,1)+' m of water column!'];
  if(nar){say(lines[0]+',  T = '+nf(v.T,0)+' K',W/2,cb+40,{c:C.ink,z,m:1});say(lines[2]+'  '+lines[3],W/2,cb+62,{c:C.yel,z,m:1});say('heights not to scale',W/2,cb+82,{c:C.mute,z:z-1})}
  else{const lx=W*.6;lines.forEach((s,k)=>say(s,lx,top+40+k*26,{a:'left',c:k===2?C.yel:k===3?C.mute:C.ink,z,m:1,w:k===2?700:500}));say('(heights in the picture are not to scale)',lx,top+40+4*26,{a:'left',c:C.mute,z:z-1})}
  anKCap(['Pure solvent | membrane | solution: only solvent can pass','Osmosis: solvent flows into the solution and its level rises','Press on the solution with π = '+nf(res,2)+' atm to stop the flow'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('π = i C R T = '+nf(v.i,1)+' × '+nf(v.C,2)+' × 0.0821 × '+nf(v.T,0)+' = '+nf(res,3)+' atm');
}

/* ---------- Raoult's law ---------- */
function anKRaoult(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7]),x=v.x;
  const fw=nar?W*.38:Math.min(W*.21,175),f1=nar?W*.07:W*.04,f2=nar?W*.55:f1+fw+W*.07,ftop=nar?104:96,fbot=nar?262:H-68,ly=fbot-(fbot-ftop)*.4;
  const flask=(fx,pure,alpha)=>{ctx.globalAlpha=alpha;ctx.fillStyle='rgba(169,212,255,.12)';ctx.fillRect(fx+2,ly,fw-4,fbot-ly-2);
    ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();ctx.roundRect(fx,ftop,fw,fbot-ftop,8);ctx.stroke();ln(fx+fw/2,ftop,fx+fw/2,ftop-16,C.ink,2.5);
    const Ns=10,k0=pure?0:Math.round((1-x)*Ns),show=pure||ph.i>0,rows=3,sp=(fw-12)/Ns;
    for(let r=0;r<rows;r++)for(let j=0;j<Ns;j++){const isS=!pure&&((j*7+r*3)%Ns)<k0;const xx=fx+6+sp*(j+.5),yy=ly+6+r*12;
      if(isS&&!show)continue;dot(xx+1.2*Math.sin(t*2+j+r),yy+1.2*Math.cos(t*2.3+j),nar?3.2:4,isS?anKB:C.sky)}
    // vapour above the liquid
    const target=pure?18:Math.round(18*x),nv=pure||ph.i<2?18:Math.round(18+(target-18)*easeC(ph.p/.6)),rr=anKRnd(pure?3:4);
    for(let k=0;k<nv;k++){const a=rr(),b=rr(),sa=.4+rr()*.5,sb=.4+rr()*.5;dot(fx+6+tri(a*2+sa*t*.5)*(fw-12),ftop+6+tri(b*2+sb*t*.5)*(ly-ftop-14),2.6,C.sky)}
    ctx.globalAlpha=1};
  const pR=ph.i<2?v.P0:v.P0+(res-v.P0)*easeC(ph.p/.6);
  flask(f1,1,1);flask(f2,0,ph.i===0?.35:1);
  const gr=nar?16:19,gy=ftop-16-gr;
  anKGauge(f1+fw/2,gy,gr,v.P0/(v.P0*1.15),C.sky);anKGauge(f2+fw/2,gy,gr,ph.i===0?0:pR/(v.P0*1.15),C.yel);
  say(nf(v.P0,2)+' kPa',f1+fw/2+gr+5,gy+4,{a:'left',c:C.sky,z:z-1,m:1});if(ph.i>0)say(nf(pR,2)+' kPa',f2+fw/2+gr+5,gy+4,{a:'left',c:C.yel,z:z-1,m:1});
  say('pure solvent',f1+fw/2,fbot+16,{c:C.sky,z});say('solution, x = '+nf(x,2),f2+fw/2,fbot+16,{c:anKB,z});
  if(!nar){say('blue: solvent',f1,fbot+34,{a:'left',c:C.sky,z:z-1});say('orange: solute (does not evaporate)',f2,fbot+34,{a:'left',c:anKB,z:z-1})}
  // straight line graph p = x p°
  const g0=nar?W*.16:W*.66,g1=nar?W*.92:W-24,gy0=nar?300:76,gy1=nar?H-54:H-62;
  if(g1-g0>60){ln(g0,gy1,g1,gy1,C.wire,2);ln(g0,gy0,g0,gy1,C.wire,2);const X=q=>g0+q*(g1-g0),Y=p=>gy1-p/(v.P0*1.1)*(gy1-gy0);
    ln(X(0),Y(0),X(1),Y(v.P0),C.sky,2.5);say('x (solvent) →',g1,gy1-6,{a:'right',c:C.mute,z:z-1});say('0',g0,gy1+14,{c:C.mute,z:z-1,m:1});say('1',g1,gy1+14,{c:C.mute,z:z-1,m:1});
    say('p',g0-6,gy0+8,{a:'right',c:C.mute,z:z-1,m:1});say('p°',g0-6,Y(v.P0)+4,{a:'right',c:C.sky,z:z-1,m:1});ln(g0,Y(v.P0),X(1),Y(v.P0),C.wire,1,[3,3]);
    if(ph.i===2){ln(X(x),Y(res),X(x),gy1,C.wire,1,[3,3]);dot(X(x),Y(res),5,C.yel)}}
  anKCap(['Pure solvent, closed flask: escaping molecules give p° = '+nf(v.P0,2)+' kPa',x<1?'In the solution, solute takes '+nf((1-x)*100,0)+'% of the surface':'x = 1: there is no solute, the liquid is pure',x>0?'Fewer solvent molecules escape: p = x × p° = '+nf(res,2)+' kPa':'No solvent at all: nothing can evaporate, p = 0'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('p = x p° = '+nf(x,2)+' × '+nf(v.P0,2)+' = '+nf(res,3)+' kPa');
}

/* ---------- Faraday's law ---------- */
function anKFaraday(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%13,f=Math.min(1,u/8),ion='M'+(v.n>1?anKSup(v.n):'')+'⁺';
  const x0=nar?W*.06:W*.04,x1=nar?W*.94:W*.5,yb0=nar?118:112,yb1=nar?262:H-60,ax=x0+(x1-x0)*.22,kx=x0+(x1-x0)*.78,ey0=yb0-26,ey1=yb1-18,ty=nar?64:60;
  anKBeaker(x0,yb0,x1-x0,yb1-yb0,.86,'rgba(169,212,255,.12)');
  // wires and battery
  const bxm=(x0+x1)/2;ln(ax,ey0,ax,ty,C.wire,2.5);ln(ax,ty,bxm-10,ty,C.wire,2.5);ln(bxm+10,ty,kx,ty,C.wire,2.5);ln(kx,ty,kx,ey0,C.wire,2.5);
  ln(bxm-8,ty-14,bxm-8,ty+14,C.ink,3);ln(bxm+8,ty-8,bxm+8,ty+8,C.ink,6);say('+',bxm-18,ty-10,{c:C.ink,z:z-1});say('−',bxm+18,ty-10,{c:C.ink,z:z-1});
  say('I = '+nf(v.I,1)+' A',bxm,ty+30,{c:C.sky,z,m:1});
  // electrons flow anode → battery → cathode
  if(f<1){const L1=ty-ey0,path=s=>{const a=ey0-ty,b=bxm-10-ax,c=kx-bxm-10,d=ey0-ty,T=a+b+c+d;let q=s*T;if(q<a)return[ax,ey0-q];q-=a;if(q<b)return[ax+q,ty];q-=b;if(q<c)return[bxm+10+q,ty];q-=c;return[kx,ty+q]};
    for(let k=0;k<12;k++){const[px,py]=path((k/12+t*.12*Math.sqrt(v.I))%1);dot(px,py,2.5,C.yel)}}
  // electrodes and the growing metal layer on the cathode
  ctx.fillStyle='#8f9098';ctx.fillRect(ax-5,ey0,10,ey1-ey0);ctx.fillRect(kx-5,ey0,10,ey1-ey0);
  const th=1+9*f,dy=yb0+(yb1-yb0)*.14;ctx.fillStyle=C.yel;ctx.fillRect(kx-5-th,dy,th,ey1-dy);ctx.fillRect(kx+5,dy,th,ey1-dy);ctx.fillRect(kx-5-th,ey1,10+2*th,th*.6);
  say('anode +',ax,ey0-8+(nar?0:0),{c:C.mute,z:z-1});say('cathode −',kx,ey0-8,{c:C.mute,z:z-1});
  // ions drifting
  const rr=anKRnd(13),w=kx-ax-24,top=dy+6,hgt=ey1-dy-12;for(let k=0;k<16;k++){const a=rr(),b=rr(),cat=k%2===0,s=f<1?(a+t*.08*Math.sqrt(v.I))%1:a;
    const xx=cat?ax+12+s*w:kx-12-s*w,yy=top+b*hgt+3*Math.sin(t*2+k);dot(xx,yy,cat?4:3.4,cat?C.sky:C.lil)}
  say('● '+ion+' → cathode',x0+4,yb1+16,{a:'left',c:C.sky,z:z-1});say('● anion → anode',x1-4,yb1+16,{a:'right',c:C.lil,z:z-1});if(f>.15)say('metal',kx+16,ey1-6,{a:'left',c:C.yel,z:z-1})
  // counters
  const tc=v.t*f,Q=v.I*tc,ne=Q/96485,nm=ne/v.n,mm=nm*v.M,lines=[['time','t = '+nf(tc,0)+' s of '+nf(v.t,0)+' s',C.ink],['charge','Q = I t = '+nf(Q,0)+' C',C.ink],['electrons','Q ÷ F = '+nf(ne,4)+' mol e⁻',C.sky],['metal atoms','÷ n = '+nf(nm,4)+' mol',C.sky],['mass','× M = '+nf(mm,3)+' g',C.yel]];
  if(nar){lines.forEach((l,k)=>say(l[1],W/2,yb1+40+k*19,{c:l[2],z,m:1}))}
  else{const lx=W*.56;lines.forEach((l,k)=>{say(l[0],lx,72+k*40,{a:'left',c:C.mute,z:z-1});say(l[1],lx,72+k*40+17,{a:'left',c:l[2],z,m:1,w:k===4?700:500})})}
  anKCap(u<2.7?'Switch on: I = '+nf(v.I,1)+' A pushes electrons into the cathode':u<8?'Each '+ion+' ion takes '+v.n+' electron'+(v.n>1?'s':'')+' and plates out as metal':'After t = '+nf(v.t,0)+' s: m = '+nf(res,3)+' g of metal on the cathode',u>=8?C.yel:C.ink);
  anKEq('m = M I t ÷ (n F) = '+nf(v.M,1)+' × '+nf(v.I,1)+' × '+nf(v.t,0)+' ÷ ('+v.n+' × 96485) = '+nf(res,3)+' g');
}

/* ---------- Arrhenius equation ---------- */
function anKArrh(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),RT=8.314*v.T/1000,ratio=v.Ea/RT,fr=Math.exp(-ratio),A=v.A*1e13;
  // energy profile
  const p0=nar?W*.05:W*.03,p1=nar?W*.95:W*.47,py0=nar?52:52,py1=nar?212:H-44,yR=py1-30,hp=Math.max(14,(yR-py0-70)*(v.Ea/200)**.6);
  const E=s=>hp*Math.exp(-(((s-.5)/.13)**2))-22/(1+Math.exp(-(s-.55)/.05)),X=s=>p0+s*(p1-p0),Yc=s=>yR-E(s);
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<=100;k++){const s=k/100;k?ctx.lineTo(X(s),Yc(s)):ctx.moveTo(X(s),Yc(s))}ctx.stroke();
  ln(X(.5),yR,X(.5),yR-hp,C.yel,1.5,[3,3]);ln(X(.3),yR,X(.62),yR,C.wire,1,[3,3]);arrow(X(.5),yR,X(.5),yR-hp+4,C.yel,2);
  say('Ea = '+nf(v.Ea,0)+' kJ/mol',X(.5),yR-hp-20,{c:C.yel,z,m:1});say('reactants',X(.1),yR+16,{c:C.mute,z:z-1});say('products',X(.88),yR+38,{c:C.mute,z:z-1});
  const band=Math.max(2,hp*RT/v.Ea);ctx.fillStyle='rgba(169,212,255,.18)';ctx.fillRect(X(.02),yR-band,X(.3)-X(.02),band);
  say('shaded band: RT = '+nf(RT,2)+' kJ/mol',X(.02),yR+32,{a:'left',c:C.sky,z:z-1,m:1});
  if(ph.i>0){const cc=ph.i===2?C.yel:C.ink;say('only 1 collision in',p0,py0+(nar?8:12),{a:'left',c:cc,z:z-1,m:1});say(nf(1/fr,1/fr>=10?0:2)+' has energy ≥ Ea',p0,py0+(nar?24:28),{a:'left',c:cc,z:z-1,m:1})}
  for(let k=0;k<6;k++){const s=.04+k*.04,j=Math.abs(Math.sin(t*(3+k)+k*2))*band;dot(X(s),Yc(s)-6-j,5,C.sky)}
  // the lucky molecule
  let ls=.27,lift=0;if(ph.i===1){ls=.27+.6*easeC(ph.p)}else if(ph.i===2)ls=.87;const ly=Yc(ls)-6;dot(X(ls),ly,6,C.yel);if(ph.i===0)lift=0;
  // log plot: fraction of molecules with energy ≥ E
  const g0=nar?W*.17:W*.58,g1=nar?W*.95:W-24,gy0=nar?248:56,gy1=nar?H-52:H-56,Ym=Math.max(4,Math.ceil(ratio/Math.LN10*1.15)),Em=v.Ea*1.3;
  const GX=e=>g0+e/Em*(g1-g0),GY=l=>gy0+(-l)/Ym*(gy1-gy0);
  ln(g0,gy1,g1,gy1,C.wire,2);ln(g0,gy0,g0,gy1,C.wire,2);
  const stp=Math.max(1,Math.round(niceStep(Ym/4)));for(let l=0;l<=Ym;l+=stp){ln(g0-4,GY(-l),g0,GY(-l),C.mute,1.5);say('10'+anKSup(-l===0?0:-l),g0-6,GY(-l)+4,{a:'right',c:C.mute,z:10,m:1})}
  const line=(T,col,d)=>{ctx.strokeStyle=col;ctx.lineWidth=2;ctx.setLineDash(d||[]);ctx.beginPath();let st=0;for(let k=0;k<=60;k++){const e=Em*k/60,l=-e*1000/(8.314*T)/Math.LN10;if(l<-Ym)break;st++?ctx.lineTo(GX(e),GY(l)):ctx.moveTo(GX(e),GY(l))}ctx.stroke();ctx.setLineDash([])};
  line(v.T,C.sky);line(v.T+10,C.mute,[4,4]);
  const lf=-ratio/Math.LN10;ln(GX(v.Ea),gy0,GX(v.Ea),gy1,C.yel,1,[3,3]);say('Ea',GX(v.Ea),gy1+14,{c:C.yel,z:z-1,m:1});say('energy →',g1,gy1+14,{a:'right',c:C.mute,z:z-1});
  say('fraction with energy ≥ E',g0+6,gy0+4,{a:'left',c:C.mute,z:z-1});
  if(ph.i===2){dot(GX(v.Ea),GY(lf),6,C.yel);say('e^(−Ea/RT) = '+nf(fr,3),GX(v.Ea)-8,GY(lf)-10,{a:'right',c:C.yel,z,m:1})}
  const up=Math.exp(v.Ea*1000/8.314*(1/v.T-1/(v.T+10)));say('dashed: T + 10 K → k × '+nf(up,1),g1,gy0+(nar?20:22),{a:'right',c:C.mute,z:z-1});
  anKCap(['Molecules jiggle with energy about RT = '+nf(RT,2)+' kJ/mol','Only a collision with energy ≥ Ea = '+nf(v.Ea,0)+' kJ/mol gets over the hill','Fraction that make it: e^(−Ea/RT) = '+nf(fr,3)+', so k = A × that'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('k = A e^(−Ea/RT) = '+nf(A,3)+' × e^(−'+nf(ratio,2)+') = '+nf(res,3)+' s⁻¹');
}

/* ---------- Dalton's law ---------- */
function anKDalton(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7]),xA=v.nA/(v.nA+v.nB),pB=v.P-res,Nt=40,NA=Math.max(1,Math.min(Nt-1,Math.round(Nt*xA))),NB=Nt-NA;
  const bx0=nar?W*.06:W*.05,bx1=nar?W*.94:W*.42,by0=nar?52:50,by1=nar?236:H-48;
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.strokeRect(bx0,by0,bx1-bx0,by1-by0);
  const aA=ph.i===1?1-easeC(ph.p/.25):ph.i===0?1:easeC(ph.p/.25),aB=ph.i===0?0:ph.i===1?easeC(ph.p/.25):1;
  const rr=anKRnd(21);for(let k=0;k<Nt;k++){const a=rr(),b=rr(),sa=.5+rr(),sb=.5+rr(),isA=k<NA;ctx.globalAlpha=isA?(ph.i===1?aA:1):aB;
    dot(bx0+7+tri(a*2+sa*t*.35)*(bx1-bx0-14),by0+7+tri(b*2+sb*t*.35)*(by1-by0-14),nar?3.5:4,isA?C.sky:anKB)}ctx.globalAlpha=1;
  say('A: '+nf(v.nA,1)+' mol',bx0+6,by1+16,{a:'left',c:C.sky,z,m:1});say('B: '+nf(v.nB,1)+' mol',bx1-6,by1+16,{a:'right',c:anKB,z,m:1});
  const p=ph.i===0?res:ph.i===1?pB:v.P,pc=ph.i===0?C.sky:ph.i===1?anKB:C.yel;
  const gx=nar?W*.24:W*.53,gy=nar?322:H*.45,gr=nar?34:44;anKGauge(gx,gy,gr,p/(v.P*1.1),pc);
  say(['p of A','p of B','total P'][ph.i],gx,gy-gr-8,{c:C.mute,z:z-1});say(nf(p,1)+' kPa',gx,gy+gr+16,{c:pc,z,m:1,w:600});
  // stacked bar of pressures
  const sx=nar?W*.52:W*.7,sw=nar?36:46,sy0=nar?282:60,sy1=nar?H-40:H-48,Y=q=>sy1-q/v.P*(sy1-sy0);
  ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(sx,sy0,sw,sy1-sy0);
  ctx.globalAlpha=ph.i===1?.35:1;ctx.fillStyle=C.sky;ctx.fillRect(sx,Y(res),sw,sy1-Y(res));ctx.globalAlpha=ph.i===0?.25:1;ctx.fillStyle=anKB;ctx.fillRect(sx,Y(v.P),sw,Y(res)-Y(v.P));ctx.globalAlpha=1;
  const yA=Math.min(sy1-2,Math.max((Y(res)+sy1)/2+4,sy0+34)),yBl=Math.max(sy0+14,Math.min((Y(v.P)+Y(res))/2+4,yA-18));
  say('pA = '+nf(res,1),sx+sw+8,yA,{a:'left',c:C.sky,z,m:1});say('pB = '+nf(pB,1),sx+sw+8,yBl,{a:'left',c:anKB,z,m:1});
  say('P = '+nf(v.P,0)+' kPa',sx+sw/2,sy0-8,{c:ph.i===2?C.yel:C.ink,z,m:1});
  anKCap(['Gas A alone in the box: pA = '+nf(res,1)+' kPa','Gas B alone in the same box: pB = '+nf(pB,1)+' kPa','Mixed: each gas pushes as if alone, P = pA + pB = '+nf(v.P,0)+' kPa'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('pA = nA ÷ (nA + nB) × P = '+nf(v.nA,1)+' ÷ '+nf(v.nA+v.nB,1)+' × '+nf(v.P,0)+' = '+nf(res,2)+' kPa');
}

/* ---------- Graham's law ---------- */
function anKGraham(v,res,t){
  const nar=W<600,z=nar?11:13,u=t%12,s=Math.min(1,u/7),r1=1/Math.sqrt(v.M1),r2=1/Math.sqrt(v.M2);
  const x0=nar?W*.07:W*.06,x1=nar?W*.93:W*.94,L=x1-x0,yc=nar?H*.44:H*.48,th=nar?40:46,d1=L*r1/(r1+r2),f1=d1*s,f2=(L-d1)*s;
  const nh=Math.round(v.M1)===17&&Math.round(v.M2)===37||Math.round(v.M1)===17&&Math.round(v.M2)===36,hn=Math.round(v.M2)===17&&(Math.round(v.M1)===36||Math.round(v.M1)===37);
  ctx.fillStyle='#101014';ctx.fillRect(x0,yc-th/2,L,th);ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ln(x0,yc-th/2,x1,yc-th/2,C.ink,2.5);ln(x0,yc+th/2,x1,yc+th/2,C.ink,2.5);
  ctx.fillStyle='#3a3a42';ctx.fillRect(x0-8,yc-th/2-4,10,th+8);ctx.fillRect(x1-2,yc-th/2-4,10,th+8);
  const rr=anKRnd(17);for(let k=0;k<60;k++){const a=Math.sqrt(rr()),b=rr(),g1=k%2===0,fx=g1?f1:f2;if(fx<2)continue;const xx=g1?x0+fx*(1-a):x1-fx*(1-a);
    dot(xx+2*Math.sin(t*3+k),yc-th/2+5+b*(th-10),nar?2.6:3,g1?C.sky:anKB)}
  if(s>=1){const mx=x0+d1,a=Math.min(1,(u-7)/.6);ctx.fillStyle=`rgba(245,245,247,${.85*a})`;ctx.fillRect(mx-4,yc-th/2+1,8,th-2);say(nh||hn?'white ring of NH₄Cl':'they meet here',mx,yc-th/2-10,{c:C.ink,z,w:600})}
  // speed arrows
  const Lm=nar?46:70,l1=Lm*r1/Math.max(r1,r2),l2=Lm*r2/Math.max(r1,r2),ay=yc-th/2-(nar?54:48);
  if(s<1||!(nar)){arrow(x0+4,ay,x0+4+l1,ay,C.sky,3);arrow(x1-4,ay,x1-4-l2,ay,anKB,3)}
  say('gas 1'+(nh?' (NH₃)':hn?' (HCl)':'')+': M₁ = '+nf(v.M1,0),x0,ay-12,{a:'left',c:C.sky,z,m:1});say('gas 2'+(nh?' (HCl)':hn?' (NH₃)':'')+': M₂ = '+nf(v.M2,0),x1,ay-12,{a:'right',c:anKB,z,m:1});
  // distances
  const dy=yc+th/2+22;if(s>=1){const mx=x0+d1;ln(x0,dy,mx-2,dy,C.sky,2);ln(mx+2,dy,x1,dy,anKB,2);for(const xx of[x0,mx,x1])ln(xx,dy-6,xx,dy+6,C.mute,1.5);
    say('d₁',(x0+mx)/2,dy+18,{c:C.sky,z,m:1});say('d₂',(mx+x1)/2,dy+18,{c:anKB,z,m:1});say('d₁ : d₂ = '+rs,W/2,dy+(nar?44:42),{c:C.yel,z,m:1,w:600})}
  else say('same T, released at the same moment',W/2,dy+8,{c:C.mute,z:z-1});
  say('arrows: average speed ∝ 1/√M',W/2,ay-(nar?30:34)<34?ay+18:ay-30,{c:C.mute,z:z-1});
  const rs=res>=1?nf(res,2)+' : 1':'1 : '+nf(1/res,2),fast=Math.abs(res-1)<.005?'Same molar mass: both move at the same speed':res>1?'Gas 1 is lighter: its molecules move '+nf(res,2)+' × faster':'Gas 2 is lighter: its molecules move '+nf(1/res,2)+' × faster';
  anKCap(u<2.5?'Gas 1 and gas 2 enter the tube from opposite ends':u<7?fast:'They meet where d₁ : d₂ = r₁ : r₂ = '+rs,u>=7?C.yel:C.ink);
  anKEq('r₁/r₂ = √(M₂/M₁) = √('+nf(v.M2,0)+'/'+nf(v.M1,0)+') = '+nf(res,3));
}

/* ---------- First law of thermodynamics ---------- */
function anKFirst(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),q=v.q,w=v.w;
  const cx0=nar?W*.12:W*.08,cw=nar?W*.34:Math.min(W*.2,160),cx1=cx0+cw,cb=nar?236:H-90,ctop=nar?58:52,g0=cb-(cb-ctop)*.55;
  const fq=ph.i===0?easeC(ph.p/.8):1,fw=ph.i===0?0:ph.i===1?easeC(ph.p/.8):1,Uc=q*fq+w*fw;
  const py=g0+anKCl(w/1000,-1,1)*30*fw;
  ctx.fillStyle=`rgba(255,${Math.round(190-60*anKCl(Uc/2000,-1,1))},${Math.round(160-80*anKCl(Uc/2000,-1,1))},.13)`;ctx.fillRect(cx0,py,cw,cb-py);
  ln(cx0,ctop,cx0,cb,C.ink,3);ln(cx1,ctop,cx1,cb,C.ink,3);ln(cx0,cb,cx1,cb,C.ink,3);
  ctx.fillStyle='#cfd0d6';ctx.fillRect(cx0+2,py-9,cw-4,9);ln((cx0+cx1)/2,py-9,(cx0+cx1)/2,py-22,'#8f9098',5);
  const sp=Math.sqrt(anKCl(1+Uc/1500,.15,3)),rr=anKRnd(11);for(let k=0;k<22;k++){const a=rr(),b=rr(),sa=.4+rr(),sb=.4+rr();dot(cx0+6+tri(a*2+sa*t*sp*.45)*(cw-12),py+7+tri(b*2+sb*t*sp*.45)*(cb-py-14),nar?2.6:3,C.ink)}
  // heat arrow under the cylinder
  const hx=(cx0+cx1)/2,hc='#ffb27a';if(q!==0){const a=ph.i===0?1:.45;ctx.globalAlpha=a;
    if(q>0){for(let k=0;k<4;k++){const x=cx0+cw*(k+.5)/4,hh=10+4*Math.sin(t*9+k);ctx.fillStyle='rgba(255,150,80,.75)';ctx.beginPath();ctx.moveTo(x-6,cb+28);ctx.quadraticCurveTo(x,cb+28-hh*1.6,x+6,cb+28);ctx.fill()}
      arrow(cx1+14,cb+24,cx1+14,cb-14,hc,3)}else{ctx.fillStyle='rgba(169,212,255,.5)';ctx.fillRect(cx0,cb+6,cw,14);arrow(cx1+14,cb-14,cx1+14,cb+24,hc,3)}
    say('q = '+(q>0?'+':'')+nf(q,0)+' J',cx1+22,cb+8,{a:'left',c:hc,z,m:1});ctx.globalAlpha=1}
  else say('q = 0',cx1+22,cb+8,{a:'left',c:C.mute,z,m:1});
  // work arrow on the piston
  if(w!==0){ctx.globalAlpha=ph.i===1?1:ph.i===0?.35:.6;if(w>0)arrow(hx,py-58,hx,py-26,C.sky,3);else arrow(hx,py-26,hx,py-58,C.sky,3);
    say('w = '+(w>0?'+':'')+nf(w,0)+' J',hx+12,py-40,{a:'left',c:C.sky,z,m:1});ctx.globalAlpha=1}
  else say('w = 0',hx+12,py-40,{a:'left',c:C.mute,z,m:1});
  say('w > 0: work done ON the gas',nar?W*.05:cx0-4,nar?cb+46:H-34,{a:'left',c:C.mute,z:z-1});
  // energy bars
  const b0=nar?W*.12:W*.46,b1=nar?W*.95:W-20,by0=nar?cb+52:46,by1=nar?H-26:H-26;
  anKFall({x0:b0,x1:b1,y0:by0,y1:by1,rev:[fq,fw,ph.i===2?easeC(ph.p/.4):0],items:[{l:'q',a:0,b:q,c:hc,txt:(q>0?'+':'')+nf(q,0),link:1},{l:'w',a:q,b:q+w,c:C.sky,txt:(w>0?'+':'')+nf(w,0)},{l:'ΔU',a:0,b:res,c:C.yel,txt:(res>0?'+':'')+nf(res,0)+' J'}]});
  const c0=q>0?'Heat q = +'+nf(q,0)+' J flows into the gas':q<0?'Heat flows out of the gas: q = '+nf(q,0)+' J':'No heat flows: q = 0';
  const c1=w>0?'The piston is pushed in: '+nf(w,0)+' J of work done ON the gas (w > 0)':w<0?'The gas pushes the piston out: it does '+nf(-w,0)+' J of work (w < 0)':'The piston does not move: w = 0';
  const c2='ΔU = q + w = '+nf(res,0)+' J: internal energy '+(res>0?'rises, molecules speed up':res<0?'falls, molecules slow down':'does not change');
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('ΔU = q + w = '+nf(q,0)+' + '+(w<0?'('+nf(w,0)+')':nf(w,0))+' = '+nf(res,0)+' J');
}

/* ---------- Gibbs free energy ---------- */
function anKGibbs(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),TS=-v.T*v.dS/1000,Ts=v.dS!==0?v.dH*1000/v.dS:NaN;
  const b0=nar?W*.12:W*.06,b1=nar?W*.95:W*.42,by0=nar?40:40,by1=nar?232:H-24;
  anKFall({x0:b0,x1:b1,y0:by0,y1:by1,rev:[ph.i===0?easeC(ph.p/.6):1,ph.i===0?0:ph.i===1?easeC(ph.p/.6):1,ph.i===2?easeC(ph.p/.4):0],
    items:[{l:'ΔH',a:0,b:v.dH,c:C.lil,txt:nf(v.dH,1),link:1},{l:'−TΔS',a:v.dH,b:v.dH+TS,c:C.sky,txt:(TS>0?'+':'')+nf(TS,1)},{l:'ΔG',a:0,b:res,c:res<0?C.mint:'#ff8a80',txt:nf(res,1),tc:C.yel}]});
  // ΔG against T
  const g0=nar?W*.17:W*.55,g1=nar?W*.95:W-22,gy0=nar?266:58,gy1=nar?H-46:H-48,Tm=1500,G=T=>v.dH-T*v.dS/1000;
  let lo=Math.min(0,G(0),G(Tm)),hi=Math.max(0,G(0),G(Tm));if(hi-lo<1)hi=lo+1;const pad=(hi-lo)*.08;lo-=pad;hi+=pad;
  const X=T=>g0+T/Tm*(g1-g0),Y=g=>gy1-(g-lo)/(hi-lo)*(gy1-gy0);
  ctx.fillStyle='rgba(185,242,220,.07)';ctx.fillRect(g0,Y(0),g1-g0,gy1-Y(0));say('ΔG < 0: spontaneous',g0+6,gy1-6,{a:'left',c:C.mint,z:z-1});
  ln(g0,gy1,g1,gy1,C.wire,2);ln(g0,gy0,g0,gy1,C.wire,2);ln(g0,Y(0),g1,Y(0),C.mute,1,[4,4]);say('0',g0-4,Y(0)+4,{a:'right',c:C.mute,z:10,m:1});
  ln(X(0),Y(G(0)),X(Tm),Y(G(Tm)),C.ink,2.5);say('T (K) →',g1,gy1-6,{a:'right',c:C.mute,z:z-1});say('ΔG',g0+4,gy0-4,{a:'left',c:C.mute,z:z-1,m:1});
  for(const T of[500,1000,1500])say(String(T),X(T),gy1+14,{c:C.mute,z:10,m:1});
  if(Ts>0&&Ts<Tm){ln(X(Ts),gy0,X(Ts),gy1,C.mute,1,[3,3]);say('T* = '+nf(Ts,0)+' K',X(Ts)+4,gy0+10,{a:'left',c:C.ink,z:z-1,m:1})}
  if(ph.i===2){ln(X(v.T),Y(res),X(v.T),gy1,C.yel,1,[3,3]);dot(X(v.T),Y(res),6,C.yel)}
  const when=v.dH<=0&&v.dS>=0?(v.dH===0&&v.dS===0?'ΔG = 0 at every T':'spontaneous at every T'):v.dH>=0&&v.dS<=0?'never spontaneous':v.dH<0?'spontaneous below T* = '+nf(Ts,0)+' K':'spontaneous above T* = '+nf(Ts,0)+' K';
  say(when,(g0+g1)/2,nar?gy0-8:gy0-12,{c:C.ink,z:z-1,w:600});
  const c0=v.dH<0?'ΔH = '+nf(v.dH,0)+' kJ/mol: heat is given out (helps)':v.dH>0?'ΔH = +'+nf(v.dH,0)+' kJ/mol: heat is taken in (works against)':'ΔH = 0: no heat change';
  const c1=v.dS<0?'−TΔS = +'+nf(TS,1)+': the system gets more ordered (works against)':v.dS>0?'−TΔS = '+nf(TS,1)+': the system gets more disordered (helps)':'ΔS = 0: the TΔS term is zero';
  const c2='ΔG = '+nf(res,1)+' kJ/mol at '+nf(v.T,0)+' K: '+(res<0?'spontaneous':res>0?'not spontaneous':'at equilibrium');
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('ΔG = ΔH − TΔS = '+nf(v.dH,1)+' − '+nf(v.T,0)+' × ('+nf(v.dS,0)+'/1000) = '+nf(res,2)+' kJ/mol');
}

/* ---------- ΔH = ΔU + Δn RT ---------- */
function anKEnth(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7.5]),dn=Math.round(v.dn),RT=8.314*v.T/1000,w=dn*RT;
  const ex={'-2':['N₂ + 3H₂ → 2NH₃',4,2],'-1':['2SO₂ + O₂ → 2SO₃',3,2],'0':['H₂ + Cl₂ → 2HCl',2,2],'1':['PCl₅ → PCl₃ + Cl₂',1,2],'2':['2NH₃ → N₂ + 3H₂',2,4]}[dn]||['',2+Math.max(0,-dn),2+Math.max(0,-dn)+dn];
  const nr=ex[1],np=ex[2],nmax=Math.max(nr,np,1);
  const cx0=nar?W*.1:W*.07,cw=nar?W*.36:Math.min(W*.22,170),cx1=cx0+cw,cb=nar?232:H-66,ctop=nar?66:54,room=cb-ctop-26;
  const f=ph.i===0?0:ph.i===1?easeC(ph.p/.8):1,hr=room*nr/nmax*.92,hp=room*np/nmax*.92,hg=hr+(hp-hr)*f,py=cb-hg;
  ctx.fillStyle='rgba(169,212,255,.1)';ctx.fillRect(cx0,py,cw,hg);ln(cx0,ctop,cx0,cb,C.ink,3);ln(cx1,ctop,cx1,cb,C.ink,3);ln(cx0,cb,cx1,cb,C.ink,3);
  ctx.fillStyle='#cfd0d6';ctx.fillRect(cx0+2,py-9,cw-4,9);ctx.fillStyle='#5c5c65';ctx.fillRect(cx0+cw*.3,py-25,cw*.4,16);say('atm',cx0+cw/2,py-13,{c:C.ink,z:10});
  const rr=anKRnd(29),drawM=(n,col,a)=>{ctx.globalAlpha=a;for(let k=0;k<n*3;k++){const p=rr(),q=rr(),sa=.4+rr(),sb=.4+rr();const x=cx0+12+tri(p*2+sa*t*.4)*(cw-24),y=py+10+tri(q*2+sb*t*.4)*Math.max(1,hg-20);dot(x-4,y,4.5,col);dot(x+4,y,4.5,col)}ctx.globalAlpha=1};
  drawM(nr,C.sky,1-f);drawM(np,C.lil,f);
  if(dn!==0&&ph.i>=1){const yA=cb-hr,yB=cb-hp;ln(cx1+6,yA,cx1+20,yA,C.mute,1.5);ln(cx1+6,yB,cx1+20,yB,C.mute,1.5);arrow(cx1+13,yA,cx1+13,yB+(dn>0?4:-4),C.yel,2);say('ΔV',cx1+20,(yA+yB)/2+4,{a:'left',c:C.yel,z:z-1,m:1})}
  say((ph.i===0?'reactants: '+nr:'products: '+np)+' mol of gas',cx0+cw/2,cb+16,{c:ph.i===0?C.sky:C.lil,z,m:1});
  if(ex[0])say(ex[0],cx0+cw/2,cb+32,{c:C.mute,z:z-1});
  const b0=nar?W*.14:W*.46,b1=nar?W*.95:W-20,by0=nar?cb+30:40,by1=nar?H-24:H-24;
  anKFall({x0:b0,x1:b1,y0:by0,y1:by1,rev:[ph.i===2?1:ph.i===1?easeC(ph.p/.5):0,ph.i===2?easeC(ph.p/.3):0,ph.i===2?easeC((ph.p-.3)/.3):0],
    items:[{l:'ΔU',a:0,b:v.dU,c:C.lil,txt:nf(v.dU,1),link:1},{l:'ΔnRT',a:v.dU,b:v.dU+w,c:C.sky,txt:(w>0?'+':'')+nf(w,2)},{l:'ΔH',a:0,b:res,c:C.yel,txt:nf(res,2)}]});
  const c0='Constant pressure: '+nr+' mol of gas under a free piston';
  const c1=dn>0?'Gas moles rise by '+dn+': the gas pushes the air back, doing pΔV = ΔnRT':dn<0?'Gas moles fall by '+(-dn)+': the air pushes the piston in, pΔV = ΔnRT < 0':'Δn = 0: the volume does not change, no pΔV work';
  const c2='ΔH = ΔU + ΔnRT = '+nf(res,2)+' kJ/mol'+(dn===0?' (= ΔU)':'');
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('ΔH = '+nf(v.dU,0)+' + ('+dn+') × 8.314 × '+nf(v.T,0)+'/1000 = '+nf(res,2)+' kJ/mol');
}

/* ---------- Bohr radius ---------- */
function anKBohr(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),n=Math.round(v.n),Z=Math.round(v.Z),ion=['H','He⁺','Li²⁺','Be³⁺','B⁴⁺'][Z-1]||('Z = '+Z);
  const cx=nar?W/2:W*.27,cy=nar?168:H*.53,Rm=nar?Math.min(W*.42,112):Math.min(W*.24,(H-96)/2),Ns=Math.max(n,3),s=Rm/(52.9*Ns*Ns);
  const Zd=ph.i===0?1:ph.i===1?1+(Z-1)*easeC(ph.p/.8):Z;
  for(let k=1;k<=Ns;k++){const r=52.9*k*k/Zd*s;ctx.strokeStyle=k===n?C.sky:'#3a3a42';ctx.lineWidth=k===n?2:1.2;ctx.beginPath();ctx.arc(cx,cy,r,0,7);ctx.stroke();
    if(r>24&&k!==n)say(String(k),cx+r*Math.cos(-2.2),cy+r*Math.sin(-2.2)+4,{c:C.mute,z:10,m:1})}
  if(Z>1&&ph.i>=1)for(let k=1;k<=Ns;k++){ctx.strokeStyle='rgba(169,212,255,.18)';ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.beginPath();ctx.arc(cx,cy,52.9*k*k*s,0,7);ctx.stroke();ctx.setLineDash([])}
  const Zn=ph.i===0?1:Z;dot(cx,cy,4+Zn*1.2,'#ff8a80');say(Zn+'+',cx,cy-8-Zn*1.2,{c:'#ff8a80',z:10,m:1});
  if(Z>1&&ph.i>=1)say('dotted: the same orbits in H',cx,nar?44:H-30,{c:C.mute,z:10});
  const rn=52.9*n*n/Zd*s,a=t*1.6/n;dot(cx+rn*Math.cos(a),cy+rn*Math.sin(a),5,C.sky);
  if(ph.i===2){ln(cx,cy,cx+rn,cy,C.yel,2);ln(cx+rn,cy-5,cx+rn,cy+5,C.yel,2);say('r = '+nf(res,1)+' pm',cx+rn/2,cy+16+(rn<40?6:0),{c:C.yel,z,m:1,w:600})}
  say(ph.i===0?'H (Z = 1)':ion+' (Z = '+Z+')',cx,cy+Rm+(nar?20:18)>H-28?cy-Rm-6:cy+Rm+18,{c:C.ink,z,w:600});
  // bar list: r for n = 1..6 at this Z
  const lx=nar?W*.06:W*.56,lw=nar?W*.58:W*.3,ly0=nar?306:62,rh=nar?17:Math.min(34,(H-110)/6);
  if(!nar)say('orbit radius at Z = '+Z+'  (bars to scale)',lx,ly0-14,{a:'left',c:C.mute,z:z-1});
  for(let k=1;k<=6;k++){const r=52.9*k*k/Z,y=ly0+(k-1)*rh,hl=k===n;ctx.fillStyle=hl?C.yel:'#3a3a42';ctx.fillRect(lx+34,y,Math.max(1.5,lw*r/(52.9*36)),rh*.55);
    say('n='+k,lx,y+rh*.275+4,{a:'left',c:hl?C.yel:C.mute,z:10,m:1});say(nf(r,1)+' pm',lx+38+Math.max(1.5,lw*r/(52.9*36)),y+rh*.275+4,{a:'left',c:hl?C.yel:C.mute,z:10,m:1})}
  anKCap([Ns>1?'Hydrogen (Z = 1): orbit radius grows as n²: 1, 4, 9, 16 …':'',Z>1?ion+': charge '+Z+'+ pulls harder, every orbit shrinks to 1/'+Z:'Z = 1: hydrogen itself, so no shrinking','Electron in orbit n = '+n+': r = '+nf(res,1)+' pm'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('r = 52.9 × n²/Z = 52.9 × '+n+'²/'+Z+' = '+nf(res,2)+' pm');
}

/* ---------- Energy of a photon ---------- */
function anKPhoton(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),lam=v.lam,vis=lam>=380&&lam<=750;
  const rgb=vis?wlColor(anKCl(lam,400,700)):lam<380?[185,168,255]:[255,138,122],col=`rgb(${rgb})`;
  const name=lam<380?'ultraviolet, invisible':lam<450?'violet':lam<495?'blue':lam<570?'green':lam<590?'yellow':lam<620?'orange':lam<=750?'red':'infrared, invisible';
  // the wave and a photon packet travelling along it
  const yw=nar?96:84,amp=nar?20:24,k=(nar?W*.5:Math.min(W*.32,260))/1000,lp=lam*k,x0=14,x1=W-14,sp=lp*1.4;
  ctx.strokeStyle=`rgba(${rgb},.25)`;ctx.lineWidth=1.5;ctx.beginPath();for(let x=x0;x<=x1;x+=2){const y=yw-amp*Math.sin(2*Math.PI*(x-t*sp)/lp);x>x0?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  const pc=x0+((t*(nar?70:110))%((x1-x0)+200))-100,wd=Math.max(40,lp*1.3);ctx.strokeStyle=col;ctx.lineWidth=3;ctx.beginPath();let st=0;
  for(let x=Math.max(x0,pc-wd*1.75);x<=Math.min(x1,pc+wd*1.75);x+=1.5){const env=Math.exp(-(((x-pc)/wd)**2)),y=yw-amp*env*Math.sin(2*Math.PI*(x-t*sp)/lp);st++?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.stroke();
  // λ bracket between two crests near the middle
  const xc=W/2,ph0=((xc-t*sp)/lp)%1,c1=xc+((.25-ph0+2)%1)*lp-lp,bx=c1<x0+10?c1+lp:c1;
  ln(bx,yw-amp-10,bx+lp,yw-amp-10,C.ink,1.5);ln(bx,yw-amp-15,bx,yw-amp-5,C.ink,1.5);ln(bx+lp,yw-amp-15,bx+lp,yw-amp-5,C.ink,1.5);
  say('λ = '+nf(lam,0)+' nm',bx+lp/2,yw-amp-20,{c:C.ink,z,m:1});
  // spectrum strip
  const s0=nar?W*.06:W*.06,s1=nar?W*.94:W*.94,sy=nar?170:146,sh=16,X=l=>s0+(l-100)/900*(s1-s0);
  ctx.fillStyle='rgba(185,168,255,.18)';ctx.fillRect(X(100),sy,X(380)-X(100),sh);ctx.fillStyle='rgba(255,138,122,.15)';ctx.fillRect(X(750),sy,X(1000)-X(750),sh);
  for(let l=380;l<750;l+=4){const c=wlColor(anKCl(l,400,700));ctx.fillStyle=`rgba(${c},.75)`;ctx.fillRect(X(l),sy,X(l+4)-X(l)+.5,sh)}
  ctx.strokeStyle=C.wire;ctx.lineWidth=1;ctx.strokeRect(s0,sy,s1-s0,sh);
  say('UV',X(265),sy+sh+14,{c:C.mute,z:z-1});say('visible',X(565),sy+sh+14,{c:C.mute,z:z-1});say('IR',X(860),sy+sh+14,{c:C.mute,z:z-1});
  say('100 nm',s0,sy+sh+14,{a:'left',c:C.mute,z:10,m:1});say('1000 nm',s1,sy+sh+14,{a:'right',c:C.mute,z:10,m:1});
  poly([[X(lam),sy-1],[X(lam)-6,sy-11],[X(lam)+6,sy-11]],C.ink);ln(X(lam),sy,X(lam),sy+sh,C.ink,2);
  // energy bar
  const e0=s0,e1=s1,ey=nar?250:214,EX=e=>e0+e/13*(e1-e0);
  ctx.fillStyle='#1a1a1f';ctx.fillRect(e0,ey,e1-e0,14);const fe=ph.i===0?0:ph.i===1?easeC(ph.p/.7):1;ctx.fillStyle=C.yel;ctx.fillRect(e0,ey,(EX(res)-e0)*fe,14);
  for(let e=0;e<=12;e+=2){ln(EX(e),ey+14,EX(e),ey+19,C.mute,1);say(String(e),EX(e),ey+31,{c:C.mute,z:10,m:1})}
  for(const[l,c,n2] of[[700,'#ff8a70','red'],[400,'#b49cff','violet']]){const e=1240/l;ln(EX(e),ey-4,EX(e),ey+14,c,2);if(!nar||l===700)say(n2,EX(e)+(l===700?-3:3),ey-7,{a:l===700?'right':'left',c,z:10})}
  say('photon energy (eV)',e1,ey-8,{a:'right',c:C.mute,z:z-1});
  if(ph.i>=1)say('E = '+nf(res,3)+' eV = '+nf(res*1.602e-19,3)+' J  ·  ν = '+nf(2.998e17/lam,3)+' Hz',W/2,ey+(nar?52:50),{c:C.yel,z,m:1});
  anKCap(['Light of λ = '+nf(lam,0)+' nm ('+name+') travels as photons','Shorter λ → more energy in each photon (E ∝ 1/λ)','Each photon carries E = 1240/λ = '+nf(res,3)+' eV'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('E = hc/λ = 1240 eV·nm ÷ '+nf(lam,0)+' nm = '+nf(res,3)+' eV');
}

/* ---------- Mass percent ---------- */
function anKMassPct(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7]),tot=v.ms+v.mw;
  const dx=nar?W*.06:W*.04,dw=nar?W*.3:W*.15,bxx=nar?W*.48:W*.24,bw=nar?W*.42:W*.2,base=nar?200:H-80,bh=nar?110:Math.min(150,H-150);
  // two balances
  const bal=(x,w,val,c)=>{ctx.fillStyle='#26262c';ctx.fillRect(x-6,base,w+12,20);ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.strokeRect(x-6,base,w+12,20);say(nf(val,0)+' g',x+w/2,base+15,{c,z:z-1,m:1})};
  const f=ph.i===0?0:ph.i===1?easeC(ph.p/.8):1,ng=Math.max(2,Math.min(60,Math.round(v.ms/3))),lv=.15+.7*v.mw/500;
  ctx.strokeStyle=C.mute;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(dx,base-14);ctx.quadraticCurveTo(dx+dw/2,base,dx+dw,base-14);ctx.stroke();
  const ly=anKBeaker(bxx,base-bh-2,bw,bh,lv,'rgba(169,212,255,.18)');const rr=anKRnd(31);
  for(let k=0;k<ng;k++){const px=dx+dw/2+((k%10)-4.5)*(dw/11),py=base-14-Math.floor(k/10)*5,tx=bxx+6+rr()*(bw-12),ty=ly+5+rr()*(base-2-ly-10),d=k/ng*.4,g=ph.i===0?0:ph.i===2?1:easeC((ph.p-d)/.5);
    const arc=Math.sin(Math.PI*g)*40;dot(px+(tx-px)*g,py+(ty-py)*g-arc,nar?2.2:2.6,C.lil)}
  bal(dx,dw,v.ms*(1-f),C.lil);bal(bxx,bw,v.mw+v.ms*f,ph.i===0?C.sky:C.ink);
  say('solute',dx+dw/2,base+36,{c:C.lil,z});say(ph.i===0?'solvent':'solution',bxx+bw/2,base+36,{c:ph.i===0?C.sky:C.ink,z});
  // 10 × 10 grid: each square = 1 % of the solution's mass
  const cs=nar?Math.min(14,(W*.6)/10):Math.min(22,(H-110)/10),gx=nar?W*.06:W*.55,gy=nar?276:62,gf=ph.i===2?easeC(ph.p/.6):0,filled=res*gf;
  for(let k=0;k<100;k++){const x=gx+(k%10)*cs,y=gy+Math.floor(k/10)*cs,part=anKCl(filled-k,0,1);
    ctx.fillStyle=ph.i===2?'rgba(169,212,255,.3)':'#1a1a1f';ctx.fillRect(x+1,y+1,cs-2,cs-2);if(part>0){ctx.fillStyle=C.lil;ctx.fillRect(x+1,y+1,(cs-2)*part,cs-2)}}
  const tx=gx+10*cs+(nar?10:14),tz=nar?10:12;
  say('each square = 1% of the solution mass',gx,gy-8,{a:'left',c:C.mute,z:tz});say('solute '+nf(v.ms,0)+' g',tx,gy+34,{a:'left',c:C.lil,z:tz,m:1});say('solvent '+nf(v.mw,0)+' g',tx,gy+54,{a:'left',c:C.sky,z:tz,m:1});
  say('solution '+nf(tot,0)+' g',tx,gy+74,{a:'left',c:C.ink,z:tz,m:1});if(ph.i===2)say('w = '+nf(res,2)+' %',tx,gy+102,{a:'left',c:C.yel,z:tz+2,m:1,w:700});
  anKCap(['Weigh '+nf(v.ms,0)+' g of solute and '+nf(v.mw,0)+' g of solvent','Mix: the solution weighs '+nf(v.ms,0)+' + '+nf(v.mw,0)+' = '+nf(tot,0)+' g','Out of every 100 g of solution, '+nf(res,2)+' g is solute'][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('w = '+nf(v.ms,0)+' ÷ ('+nf(v.ms,0)+' + '+nf(v.mw,0)+') × 100 = '+nf(res,2)+' %');
}

/* ---------- Mole fraction ---------- */
function anKMolFrac(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7]),NA=Math.round(v.nA*10),NB=Math.round(v.nB*10),N=NA+NB;
  const bx0=nar?W*.05:W*.04,bx1=nar?W*.95:W*.6,by0=nar?48:46,by1=nar?262:H-36,iw=bx1-bx0-16,ih=by1-by0-16,cols=Math.min(20,Math.max(5,Math.ceil(Math.sqrt(N*iw/ih)))),rows=Math.ceil(N/cols),cs=Math.min(iw/cols,ih/rows,26),r=Math.max(1.8,Math.min(6,cs*.34)),gx0=(bx0+bx1)/2-cols*cs/2,gy0=(by0+by1)/2-rows*cs/2;
  ctx.strokeStyle=C.wire;ctx.lineWidth=2;ctx.strokeRect(bx0,by0,bx1-bx0,by1-by0);
  const f=ph.i===0?0:ph.i===1?1:1,rr=anKRnd(41);
  for(let k=0;k<N;k++){const a=rr(),b=rr(),sa=.4+rr(),sb=.4+rr(),isA=k<NA;const mx=bx0+6+tri(a*2+sa*t*.3)*(bx1-bx0-12),my=by0+6+tri(b*2+sb*t*.3)*(by1-by0-12);
    const gx=gx0+(k%cols+.5)*cs,gy=gy0+(Math.floor(k/cols)+.5)*cs,d=k/N*.4,g=ph.i===0?0:ph.i===2?1:easeC((ph.p-d)/.5);
    dot(mx+(gx-mx)*g,my+(gy-my)*g,r,isA?C.sky:anKB)}
  // fraction bar
  const fx0=nar?W*.06:W*.66,fx1=nar?W*.94:W-20,fy=nar?300:H*.42,fb=ph.i===2?easeC(ph.p/.5):0,tz=nar?11:12;
  ctx.fillStyle='#1a1a1f';ctx.fillRect(fx0,fy,fx1-fx0,18);ctx.fillStyle=C.sky;ctx.fillRect(fx0,fy,(fx1-fx0)*res*fb,18);ctx.fillStyle=anKB;ctx.fillRect(fx0+(fx1-fx0)*res,fy,(fx1-fx0)*(1-res)*fb,18);
  say('A: '+NA+(NA===1?' dot = ':' dots = ')+nf(v.nA,1)+' mol',fx0,fy-(nar?30:50),{a:'left',c:C.sky,z:tz,m:1});say('B: '+NB+(NB===1?' dot = ':' dots = ')+nf(v.nB,1)+' mol',fx0,fy-(nar?12:30),{a:'left',c:anKB,z:tz,m:1});
  if(!nar)say('all: '+N+' dots = '+nf(v.nA+v.nB,1)+' mol',fx0,fy-10,{a:'left',c:C.ink,z:tz,m:1});
  if(ph.i===2){say('xA = '+nf(res,3),fx0,fy+36,{a:'left',c:C.yel,z:tz+1,m:1,w:700});say('xB = '+nf(1-res,3),fx1,fy+36,{a:'right',c:anKB,z:tz,m:1});say('xA + xB = 1',(fx0+fx1)/2,fy+(nar?56:60),{c:C.mute,z:tz})}
  anKCap(['A mixture of A and B (each dot = 0.1 mol)','Line them up and count: '+NA+' of A, '+NB+' of B, '+N+' in all','Mole fraction of A = '+NA+' ÷ '+N+' = '+nf(res,3)][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('xA = nA ÷ (nA + nB) = '+nf(v.nA,1)+' ÷ ('+nf(v.nA,1)+' + '+nf(v.nB,1)+') = '+nf(res,3));
}

/* ---------- Density of a unit cell ---------- */
function anKCell(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,13,[4,8]),Z=Math.round(v.Z),bad=Z===3,typ=Z===1?'simple cubic':Z===2?'body-centred (bcc)':Z===4?'face-centred (fcc)':'';
  const cx=nar?W/2:W*.25,cy=nar?160:H*.5+4,sMax=nar?Math.min(W*.42/1.42,150):Math.min(W*.4/1.42,(H-118)/1.55),s=sMax*Math.pow(v.a/600,.6);
  const th=.62+.3*Math.sin(t*.6),phi=.42,P=(x,y,zz)=>{const x1=x*Math.cos(th)+zz*Math.sin(th),z1=-x*Math.sin(th)+zz*Math.cos(th),y2=y*Math.cos(phi)-z1*Math.sin(phi),z2=y*Math.sin(phi)+z1*Math.cos(phi);return[cx+x1*s,cy-y2*s,z2]};
  const C8=[];for(const x of[-.5,.5])for(const y of[-.5,.5])for(const zz of[-.5,.5])C8.push([x,y,zz]);
  for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){const d=C8[a].reduce((q,c,i)=>q+(c!==C8[b][i]),0);if(d===1){const p=P(...C8[a]),q=P(...C8[b]);ln(p[0],p[1],q[0],q[1],bad?'#3a3a42':C.wire,1.5)}}
  const at=[];C8.forEach(p=>at.push([...p,'c']));const ex=ph.i===0||bad?0:ph.i===1?easeC(ph.p/.6):1;
  if(Z===2)at.push([0,0,0,'b']);if(Z===4)for(const[a,b,c]of[[.5,0,0],[-.5,0,0],[0,.5,0],[0,-.5,0],[0,0,.5],[0,0,-.5]])at.push([a,b,c,'f']);
  const pts=at.map(a=>{const p=P(a[0],a[1],a[2]);return{p,k:a[3]}}).sort((a,b)=>a.p[2]-b.p[2]);
  for(const o of pts){const r=s*(o.k==='b'?.15:.12),cc=o.k==='c'?C.sky:o.k==='b'?C.mint:C.lil;ctx.globalAlpha=o.k==='c'?(bad?.35:1):ex;dot(o.p[0],o.p[1],r,cc);ctx.strokeStyle='#000';ctx.lineWidth=1;ctx.beginPath();ctx.arc(o.p[0],o.p[1],r,0,7);ctx.stroke()}ctx.globalAlpha=1;
  if(ph.i===2&&!bad){const p=P(-.5,-.5,.5),q=P(.5,-.5,.5);const dx=0,dy=16;ln(p[0],p[1]+dy,q[0],q[1]+dy,C.yel,1.5);ln(p[0],p[1]+dy-4,p[0],p[1]+dy+4,C.yel,1.5);ln(q[0],q[1]+dy-4,q[0],q[1]+dy+4,C.yel,1.5);
    say('a = '+nf(v.a,0)+' pm',(p[0]+q[0])/2,Math.max(p[1],q[1])+dy+18,{c:C.yel,z,m:1})}
  // the working
  const mass=Z*v.M/6.022e23,ac=v.a*1e-10,vol=ac**3,tz=nar?10:12,lx=nar?W*.05:W*.53,ly=nar?296:56,gap=nar?17:22;
  const L=[['Z = '+Z+(bad?' (no cubic cell has 3)':(Z===1?' atom':' atoms')+' per cell, '+typ),bad?'#ff8a80':C.ink],['mass = Z × M ÷ NA = '+Z+' × '+nf(v.M,1)+' ÷ 6.022 × 10²³',C.mute],['     = '+nf(mass,3)+' g',C.ink],['volume = a³ = ('+nf(ac,3)+' cm)³',C.mute],['     = '+nf(vol,3)+' cm³',C.ink],['ρ = mass ÷ volume = '+nf(res,3)+' g/cm³',C.yel]];
  L.forEach((l,k)=>{if(ph.i<2&&k>0)return;say(l[0],lx,ly+k*gap,{a:'left',c:l[1],z:tz,m:1,w:k===5?700:500})});
  if(ph.i<2&&!bad){const sh=[['corners: 8 × ⅛ = 1',C.sky],Z===2?['body centre: 1 × 1 = 1',C.mint]:Z===4?['faces: 6 × ½ = 3',C.lil]:['no other atoms',C.mute]];
    sh.forEach((l,k)=>{if(k===1&&ph.i===0)return;say(l[0],lx,ly+(k+1.4)*gap,{a:'left',c:l[1],z:tz+1,m:1})});
    if(ph.i===1)say('Z = 1'+(Z===2?' + 1 = 2':Z===4?' + 3 = 4':''),lx,ly+3.6*gap,{a:'left',c:C.ink,z:tz+1,m:1,w:600})}
  const c0=bad?'No cubic cell has Z = 3 (sc 1, bcc 2, fcc 4): pick 1, 2 or 4':'Each corner atom is shared by 8 cells: only ⅛ belongs to this one';
  const c1=bad?c0:Z===1?'Simple cubic: atoms only at the corners, Z = 1':Z===2?'bcc: one more atom right in the centre, Z = 2':'fcc: an atom on each face, half inside, Z = 4';
  const c2=bad?c0:'Density = mass of Z atoms ÷ volume of the cube a³';
  anKCap([c0,c1,c2][ph.i],bad?'#ff8a80':ph.i===2?C.yel:C.ink);
  anKEq((nar?'ρ = ':'ρ = Z M ÷ (a³ NA) = ')+Z+' × '+nf(v.M,1)+' ÷ (('+nf(ac,3)+')³ × 6.022×10²³) = '+nf(res,3)+' g/cm³');
}

/* ---------- Kp and Kc ---------- */
function anKKpKc(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[4,8]),dn=Math.round(v.dn),RT=.0831*v.T;
  const D={'-2':['N₂ + 3H₂ ⇌ 2NH₃',[['N₂',1],['H₂',3]],[['NH₃',2]]],'-1':['2SO₂ + O₂ ⇌ 2SO₃',[['SO₂',2],['O₂',1]],[['SO₃',2]]],'0':['H₂ + I₂ ⇌ 2HI',[['H₂',1],['I₂',1]],[['HI',2]]],'1':['PCl₅ ⇌ PCl₃ + Cl₂',[['PCl₅',1]],[['PCl₃',1],['Cl₂',1]]],'2':['2NH₃ ⇌ N₂ + 3H₂',[['NH₃',2]],[['N₂',1],['H₂',3]]]}[dn];
  const sp=(c)=>c>1?anKSup(c):'',expr=(arr,b,par)=>{const e=arr.map(([s,c])=>b?'['+s+']'+sp(c):'p'+s+sp(c)).join(b?'':'·');return par&&arr.length>1?'('+e+')':e};
  const a=D[1].reduce((q,x)=>q+x[1],0),b=D[2].reduce((q,x)=>q+x[1],0);
  // the reaction box
  const bx0=nar?W*.05:W*.03,bx1=nar?W*.95:W*.32,by0=nar?60:66,by1=nar?182:H-60,cols=[C.sky,anKB,C.mint,C.lil];
  ctx.strokeStyle=C.ink;ctx.lineWidth=2.5;ctx.strokeRect(bx0,by0,bx1-bx0,by1-by0);const spc=D[1].concat(D[2]);const rr=anKRnd(51);
  spc.forEach(([s,c],j)=>{for(let k=0;k<c*3;k++){const p=rr(),q=rr(),sa=.4+rr(),sb=.4+rr();dot(bx0+8+tri(p*2+sa*t*.35)*(bx1-bx0-16),by0+8+tri(q*2+sb*t*.35)*(by1-by0-16),nar?4:4.5,cols[j])}});
  let lx=bx0;spc.forEach(([s],j)=>{say(s,lx,by1+16,{a:'left',c:cols[j],z:z-1,m:1});lx+=(nar?W*.9:bx1-bx0)/spc.length});
  say(D[0]+'  at '+nf(v.T,0)+' K',(bx0+bx1)/2,by0-10,{c:C.ink,z,w:600});
  // the working
  const tx=nar?W*.05:W*.37,ty=nar?222:64,gap=nar?20:26,tz=nar?11:12;
  const num=D[2],den=D[1];
  say('Kc = '+expr(num,1)+' / '+expr(den,1,1)+' = '+nf(v.Kc,2),tx,ty,{a:'left',c:ph.i===0?C.ink:C.mute,z:tz,m:1});
  if(ph.i>=1){say('each p = c × RT,  RT = 0.0831 × '+nf(v.T,0)+' = '+nf(RT,2),tx,ty+gap,{a:'left',c:C.ink,z:tz,m:1});
    say('Kp = '+expr(num,0)+' / '+expr(den,0,1)+' = Kc × (RT)'+anKSup(b)+' / (RT)'+anKSup(a),tx,ty+2*gap,{a:'left',c:ph.i===1?C.ink:C.mute,z:tz,m:1})}
  if(ph.i===2)say('Kp = Kc × (RT)'+anKSup(dn)+' = '+anKG(res),tx,ty+3*gap,{a:'left',c:C.yel,z:tz+1,m:1,w:700});
  // log axis comparing Kc and Kp
  const ax0=tx+6,ax1=nar?W*.95:W-24,ay=nar?H-58:H-58,LX=l=>ax0+(l+6)/12*(ax1-ax0);
  ln(ax0,ay,ax1,ay,C.wire,2);for(let l=-6;l<=6;l+=nar?3:2){ln(LX(l),ay-4,LX(l),ay+4,C.mute,1.5);say('10'+anKSup(l),LX(l),ay+18,{c:C.mute,z:10,m:1})}
  const kx=LX(Math.log10(v.Kc)),px=LX(anKCl(Math.log10(res),-6,6));dot(kx,ay,6,C.sky);say('Kc',kx,ay-12,{c:C.sky,z:z-1,m:1});
  if(ph.i===2){const f=easeC(ph.p/.5),xx=kx+(px-kx)*f;if(Math.abs(px-kx)>16)arrow(kx,ay-24,xx,ay-24,C.mute,2);dot(xx,ay,6,C.yel);say('Kp',xx,ay-(Math.abs(px-kx)>16?32:12)-(Math.abs(px-kx)<=16?14:0),{c:C.yel,z:z-1,m:1})}
  const c0='Kc uses concentrations c in mol/L';
  const c1='Each partial pressure p = c × RT: RT appears '+b+' time'+(b>1?'s':'')+' on top, '+a+' below';
  const c2=dn===0?'Δn = 0: the RT factors cancel, Kp = Kc':'Net (RT)'+anKSup(dn)+' because Δn = '+b+' − '+a+' = '+dn+': Kp = '+anKG(res);
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('Kp = Kc (RT)^Δn = '+nf(v.Kc,2)+' × ('+nf(RT,2)+')'+anKSup(dn)+' = '+anKG(res));
}

/* ---------- Nernst equation ---------- */
function anKNernst(v,res,t){
  const nar=W<600,z=nar?11:13,ph=anKPh(t,12,[3.5,7.5]),n=Math.round(v.n),sl=.0591/n,lq=Math.log10(v.Q);
  const lqd=ph.i===0?0:ph.i===1?lq*easeC(ph.p/.8):lq,Qd=10**lqd,Ed=v.E0-sl*lqd;
  // the cell
  const x0=nar?W*.05:W*.03,x1=nar?W*.95:W*.47,bw=(x1-x0)*.36,by0=nar?120:118,by1=nar?250:H-70,lx0=x0,rx0=x1-bw;
  anKBeaker(lx0,by0,bw,by1-by0,.8,'rgba(207,198,255,.12)');anKBeaker(rx0,by0,bw,by1-by0,.8,'rgba(169,212,255,.12)');
  const ex1=lx0+bw/2,ex2=rx0+bw/2,ey=by0-20;ctx.fillStyle='#8f9098';ctx.fillRect(ex1-5,ey,10,by1-ey-14);ctx.fillStyle='#d9a066';ctx.fillRect(ex2-5,ey,10,by1-ey-14);
  // salt bridge
  ctx.strokeStyle='#5c5c65';ctx.lineWidth=10;ctx.beginPath();ctx.moveTo(lx0+bw-14,by0+40);ctx.lineTo(lx0+bw-14,by0-6);ctx.lineTo(rx0+14,by0-6);ctx.lineTo(rx0+14,by0+40);ctx.stroke();
  say('salt bridge',(x0+x1)/2,by0+10,{c:C.mute,z:10});
  // voltmeter
  const vy=nar?62:62,vx=(x0+x1)/2;ln(ex1,ey,ex1,vy,C.wire,2);ln(ex1,vy,vx-40,vy,C.wire,2);ln(vx+40,vy,ex2,vy,C.wire,2);ln(ex2,vy,ex2,ey,C.wire,2);
  ctx.fillStyle='#101014';ctx.fillRect(vx-40,vy-14,80,28);ctx.strokeStyle=C.ink;ctx.lineWidth=1.5;ctx.strokeRect(vx-40,vy-14,80,28);say(anKFix(Ed,3)+' V',vx,vy+5,{c:ph.i===2?C.yel:C.ink,z,m:1,w:700});
  if(Ed!==0)for(let k=0;k<6;k++){const s=((k/6+t*.25*Math.sign(Ed))%1+1)%1,L=(vy-ey)+(ex2-ex1)+(vy-ey);let q=s*L,px,py;if(q<vy-ey){px=ex1;py=ey-q}else if((q-=vy-ey)<ex2-ex1){px=ex1+q;py=vy}else{q-=ex2-ex1;px=ex2;py=vy+q}if(Math.abs(px-vx)>42||Math.abs(py-vy)>15)dot(px,py,2.5,C.yel)}
  // ions: products at the anode side, reactants at the cathode side
  const na=Math.round(anKCl(6*Math.sqrt(Qd),1,60)),nc=Math.round(anKCl(6/Math.sqrt(Qd),1,60)),rr=anKRnd(61),lyq=by0+(by1-by0)*.2;
  for(let k=0;k<60;k++){const a=rr(),b=rr(),c=rr(),d=rr();if(k<na)dot(lx0+6+a*(bw-12)+1.5*Math.sin(t*2+k),lyq+6+b*(by1-lyq-12),2.8,C.lil);if(k<nc)dot(rx0+6+c*(bw-12)+1.5*Math.cos(t*2+k),lyq+6+d*(by1-lyq-12),2.8,C.sky)}
  const dan=Math.abs(v.E0-1.1)<.005&&n===2;
  const lr=Ed>=0?['anode (−)','cathode (+)']:['cathode (+)','anode (−)'];say((dan?'Zn | Zn²⁺  ':'')+lr[0],ex1,by1+16,{c:C.lil,z:z-1});say((dan?'Cu²⁺ | Cu  ':'')+lr[1],ex2,by1+16,{c:C.sky,z:z-1});
  if(!nar)say('violet: product ions · blue: reactant ions · Q = [products]/[reactants]',(x0+x1)/2,by1+34,{c:C.mute,z:10});
  // E against log Q
  const g0=nar?W*.16:W*.57,g1=nar?W*.95:W-22,gy0=nar?298:60,gy1=nar?H-48:H-48;let lo=Math.min(v.E0-sl*2,v.E0+sl*2),hi=Math.max(v.E0-sl*2,v.E0+sl*2);
  if(lo>0&&lo<.4)lo=0;if(hi<0&&hi>-.4)hi=0;const pd=(hi-lo)*.15+.02;lo-=pd;hi+=pd;const X=l=>g0+(l+2)/4*(g1-g0),Y=e=>gy1-(e-lo)/(hi-lo)*(gy1-gy0);
  ln(g0,gy1,g1,gy1,C.wire,2);ln(g0,gy0,g0,gy1,C.wire,2);for(let l=-2;l<=2;l++){ln(X(l),gy1,X(l),gy1+4,C.mute,1.5);say(nf(10**l,2),X(l),gy1+16,{c:C.mute,z:10,m:1})}
  say('Q (log scale) →',g1,gy1-6,{a:'right',c:C.mute,z:z-1});say('E (V)',g0+4,gy0-4,{a:'left',c:C.mute,z:z-1});
  if(lo<0&&hi>0){ln(g0,Y(0),g1,Y(0),C.mute,1,[4,4]);say('0 V',g0-4,Y(0)+4,{a:'right',c:C.mute,z:10,m:1})}
  ln(g0,Y(v.E0),X(0),Y(v.E0),C.wire,1,[3,3]);say('E° '+nf(v.E0,2),g0-4,Y(v.E0)+4,{a:'right',c:C.ink,z:10,m:1});
  ln(X(-2),Y(v.E0+2*sl),X(2),Y(v.E0-2*sl),C.sky,2.5);dot(X(lqd),Y(Ed),6,ph.i===2?C.yel:C.ink);
  say('slope −'+nf(sl,4)+' V per ×10',g1,gy0+8,{a:'right',c:C.sky,z:z-1,m:1});
  const c0='Standard state, Q = 1: the cell gives E° = '+nf(v.E0,2)+' V';
  const c1=Math.abs(lq)<1e-9?'Q = 1, so log Q = 0 and E stays E°':lq>0?'More products (Q = '+nf(v.Q,2)+'): E falls '+nf(sl,4)+' V per ×10 in Q':'Fewer products (Q = '+nf(v.Q,2)+'): E rises above E°';
  const c2='E = '+nf(res,3)+' V'+(res<0?': negative, the reaction runs the other way':res===0?': at equilibrium, no current':': the cell still pushes electrons');
  anKCap([c0,c1,c2][ph.i],ph.i===2?C.yel:C.ink);
  anKEq('E = E° − (0.0591/'+n+') log Q = '+nf(v.E0,2)+' − '+nf(sl,4)+' × log('+nf(v.Q,2)+') = '+nf(res,3)+' V');
}

/* ---------- input changes and hooking the drawings up ---------- */
for(const[id,fn]of[['molar',anKMolar],['molal',anKMolal],['dtb',anKDtb],['dtf',anKDtf],['osmo',anKOsmo],['raoult',anKRaoult],['faraday',anKFaraday],['arrh',anKArrh],['dalton',anKDalton],['graham',anKGraham],['firstlaw',anKFirst],['gibbs2',anKGibbs],['enthalpy',anKEnth],['bohrr',anKBohr],['photonE',anKPhoton],['masspct',anKMassPct],['molfrac',anKMolFrac],['cell',anKCell],['kpkc',anKKpKc],['nernst',anKNernst]])SIMS.find(s=>s.id===id).draw=fn;

window.claude?.hot?.snapshot?.(()=>({F:F.map(f=>({text:f.text,color:f.color,on:f.on})),P,t,view,mode,sim:cur&&cur.id,vals}));
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
