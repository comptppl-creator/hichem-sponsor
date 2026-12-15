const L=require('./lib.js');const k=L.key;
const groups=[['Zara 2','Zara 30','Zara 2024 promo'],['Boutique Luna 1','Boutique Luna Kids','Boutique Lunar'],['Anes','Anesthesia Shop','Annes','Anese Beauty'],['Venom','Venomous Ink'],['Sarah','Sara','Sarra','Sarah Beauty'],['New Look','Look','Face Look'],['Shop 1','Shop 2','Shop'],['Ali Store','Alli Store','Ali Stores'],['Yasser Carenzo 0','Yasser Carenzo O'],['Hassan','Hasan','Hassane'],['مطعم الأمل 3','مطعم الأمل 4','مطعم الامل'],['Rim Lux','RimLux','Rim Luxe Kids'],['Trafic','Site','Messages','Face'],['Dar 3amo','3amo','Dar3amo'],['Mena Colection','Mena Collection'],['Boss 2','Boss 20']];
for(const g of groups)console.log(g.map(n=>JSON.stringify(n)+'=>'+JSON.stringify(k(n))).join('  |  '));
// lookbehind / Invalid Date
const {parts}=L;try{parts('Africa/Algiers',new Date('invalid'))}catch(e){console.log('parts(InvalidDate) THROW:',e.constructor.name,e.message)}
console.log('Date("2026-12-01T10:00:00+0100") sous V8 =',new Date('2026-12-01T10:00:00+0100').toString().slice(0,24),'(Safari: Invalid Date connu)');
// hours tz invalid
try{parts('UTC+01:00')}catch(e){console.log('tz invalide THROW',e.message)}
// TT 7 jours vs detail
const day='2026-12-15',dm=L.dayMinus;console.log('TT week list:',dm(day,6),'->',day,'(7j incl. aujourd\'hui) | ttDetail last_7d:',dm(day,7),'->',dm(day,1),'| Meta last_7d: 7 jours terminés hier, hors aujourd\'hui');
