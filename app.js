const messenger='https://www.messenger.com/t/1473566172876521';
const facebook='https://www.facebook.com/people/OSP-Chru%C5%9Bcice/100071454263714/';
const photo=n=>`assets/selected/photo-${String(n).padStart(2,'0')}${n<=4||n>=17&&n<=24?'.jpg':'.avif'}`;
const albumRoot='assets/Chruscie zdejcia facebook/';
const assetPath=file=>albumRoot+file.split('/').map(encodeURIComponent).join('/');

const posts=[
  {title:'Mistrzostwo Gminy Pińczów',date:'21 czerwca 2026',cat:'Zawody',folder:'Zawody/Zawody Gminne 2026',image:assetPath('Zawody/Zawody Gminne 2026/726660102_1008458234879309_4015699923310019216_n.jpg'),text:'Druhowie OSP Chruścice zdobyli pierwszy tytuł Mistrza Gminy Pińczów. Nowy rekord sztafety pożarniczej wyniósł 57,6 sekundy.'},
  {title:'Wicemistrzostwo Powiatu',date:'8 czerwca 2026',cat:'Zawody',folder:'Zawody/Zawody Powiatowe 2026',image:assetPath('Zawody/Zawody Powiatowe 2026/746927464_1029710789420720_6315249744600821938_n.jpg'),text:'W powiatowych zawodach sportowo-pożarniczych drużyna zajęła drugie miejsce, a w konkurencji sztafety pożarniczej była najlepsza.'},
  {title:'Ford Ranger w naszej jednostce',date:'16 października 2026',cat:'Jednostka',image:'assets/vehicles/ford-ranger-new.jpg',text:'Ford Ranger 2021 wzmacnia gotowość operacyjną OSP Chruścice.'},
  {title:'Zbiórka elektrośmieci',date:'12 maja 2026',cat:'Akcje',image:photo(25),text:'Rodziny i mieszkańcy mogą przekazywać elektrośmieci na naszą zbiórkę. Możliwy odbiór po wcześniejszym umówieniu.'},
  {title:'II Powiatowe Zawody MDP',date:'15 lutego 2026',cat:'Zawody',image:photo(21),text:'Młodzieżowa Drużyna Pożarna zajęła piąte miejsce wśród trzynastu drużyn podczas halowych zawodów powiatowych.'},
  {title:'Uroczystości strażackie',date:'3 maja 2025',cat:'Jednostka',image:photo(5),text:'Obchody jubileuszu 100-lecia OSP Chruścice były okazją do spotkania druhów, mieszkańców i gości z całego regionu.'}
];

const adminPostsKey='ospAdminPosts';
const albumTitleOverridesKey='ospAlbumTitleOverrides';
const donationAccountNumberKey='ospDonationAccountNumber';
const sampleDonationAccountNumber='00 0000 0000 0000 0000 0000 0000';
const donationsPausedKey='ospDonationsPaused';
let visitTrackingError='';

function readAlbumTitleOverrides(){
 const overrides=JSON.parse(localStorage.getItem(albumTitleOverridesKey)||'{}');
 if(!overrides||typeof overrides!=='object'||Array.isArray(overrides))throw new Error('Zapisane nazwy albumów mają nieprawidłowy format.');
 return overrides;
}

function formatPostDate(value){
 const date=new Date(`${value}T12:00:00`);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||Number.isNaN(date.getTime()))return '';
 return date.toLocaleDateString('pl-PL',{day:'numeric',month:'long',year:'numeric'});
}

function postDateValue(value){
 if(/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value;
 const match=String(value||'').match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
 if(match)return `${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`;
 const polishDate=String(value||'').toLocaleLowerCase('pl-PL').match(/^(\d{1,2})\s+([a-ząćęłńóśźż]+)\s+(\d{4})$/);
 const months={stycznia:'01',lutego:'02',marca:'03',kwietnia:'04',maja:'05',czerwca:'06',lipca:'07',sierpnia:'08',września:'09',października:'10',listopada:'11',grudnia:'12'};
 return polishDate&&months[polishDate[2]]?`${polishDate[3]}-${months[polishDate[2]]}-${polishDate[1].padStart(2,'0')}`:'';
}

function getPosts(){
 const saved=localStorage.getItem(adminPostsKey);
 const adminPosts=saved?JSON.parse(saved):[];
 if(!Array.isArray(adminPosts))throw new Error('Zapisane aktualności mają nieprawidłowy format.');
 const all=localStorage.getItem('ospManagedBuiltinPosts')==='true'?adminPosts:[...adminPosts,...posts];
 return all.map(post=>({...post,image:post.images&&post.images.length?post.images[0].data:post.image||photo(5)}));
}

function ensurePostsManaged(){
 if(localStorage.getItem('ospManagedBuiltinPosts')==='true')return;
 const saved=JSON.parse(localStorage.getItem(adminPostsKey)||'[]');
 if(!Array.isArray(saved))throw new Error('Zapisane aktualności mają nieprawidłowy format.');
 posts.forEach((post,index)=>{
  if(!saved.some(item=>item.builtinId===String(index)))saved.push({...post,builtinId:String(index)});
 });
 localStorage.setItem(adminPostsKey,JSON.stringify(saved));
 localStorage.setItem('ospManagedBuiltinPosts','true');
}

function localDateKey(date){
 return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

function readVisitData(){
 const saved=localStorage.getItem('ospVisitStats');
 const stats=saved?JSON.parse(saved):{total:0,days:{}};
 if(!stats||!Number.isFinite(stats.total)||!stats.days||typeof stats.days!=='object')throw new Error('Zapisane statystyki odwiedzin mają nieprawidłowy format.');
 return stats;
}

function recordVisit(){
 try{
  if(sessionStorage.getItem('ospVisitRecorded')==='true')return;
  const stats=readVisitData();
  const today=new Date();
  const todayKey=localDateKey(today);
  stats.total+=1;
  stats.days[todayKey]=(Number(stats.days[todayKey])||0)+1;
  const cutoff=new Date(today.getFullYear(),today.getMonth(),today.getDate()-31);
  Object.keys(stats.days).forEach(key=>{if(key<localDateKey(cutoff))delete stats.days[key]});
  localStorage.setItem('ospVisitStats',JSON.stringify(stats));
  sessionStorage.setItem('ospVisitRecorded','true');
 }catch(error){
  visitTrackingError='Nie udało się zapisać statystyk odwiedzin w tej przeglądarce.';
  console.error('Nie udało się zapisać statystyk odwiedzin.',error);
 }
}

function getVisitStats(){
 try{
  const stats=readVisitData();
  const now=new Date();
  const todayKey=localDateKey(now);
  const weekTotal=Array.from({length:7},(_,i)=>{
   const day=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);
   return Number(stats.days[localDateKey(day)])||0;
  }).reduce((sum,count)=>sum+count,0);
  const monthPrefix=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const monthTotal=Object.keys(stats.days).filter(key=>key.indexOf(monthPrefix)===0).reduce((sum,key)=>sum+(Number(stats.days[key])||0),0);
  return {today:Number(stats.days[todayKey])||0,week:weekTotal,month:monthTotal,total:stats.total};
 }catch(error){
  visitTrackingError='Nie udało się odczytać statystyk odwiedzin.';
  console.error('Nie udało się odczytać statystyk odwiedzin.',error);
  return {today:0,week:0,month:0,total:0};
 }
}

const orderStatuses=[
 'Oczekuje na potwierdzenie płatności',
 'Gotowe do odbioru w ustalonym terminie',
 'W przygotowaniu do wysyłki',
 'Wysłane'
];

function readOrders(){return JSON.parse(localStorage.getItem('ospOrders')||'[]')}
function readOrderEvents(){return JSON.parse(localStorage.getItem('ospOrderEvents')||'[]')}
function readDonations(){return JSON.parse(localStorage.getItem('ospDonations')||'[]')}
function createCustomerOrderEvent(type,order){
 const deliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
 const inpostCode=order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,'');
 return {
  id:`CE-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,
  type,orderId:order.id,date:new Date().toLocaleString('pl-PL'),
  name:order.name,email:order.email,phone:order.phone||'',
  notes:order.notes||'',
  qty:Number(order.qty)||1,total:Number(order.total)||0,
  delivery:deliveryMethod==='inpost'?`InPost ${inpostCode}`:'Odbiór osobisty',
  ...(type==='deleted'?{order:{...order}}:{})
 };
}
function persistCustomerOrderMutation(orders,event){
 const previousOrders=localStorage.getItem('ospOrders');
 const previousEvents=localStorage.getItem('ospOrderEvents');
 try{
  const events=readOrderEvents();
  events.unshift(event);
  localStorage.setItem('ospOrderEvents',JSON.stringify(events));
  localStorage.setItem('ospOrders',JSON.stringify(orders));
 }catch(error){
  try{
   if(previousEvents===null)localStorage.removeItem('ospOrderEvents');
   else localStorage.setItem('ospOrderEvents',previousEvents);
   if(previousOrders===null)localStorage.removeItem('ospOrders');
   else localStorage.setItem('ospOrders',previousOrders);
  }catch(restoreError){console.error('Nie udało się przywrócić danych zamówień po błędzie zapisu.',restoreError)}
  throw error;
 }
}
function readCalendarSaleSettings(){
 const saved=localStorage.getItem('ospCalendarSale');
 return saved?JSON.parse(saved):{state:'available'};
}
function readDonationAccountNumber(){
 return localStorage.getItem(donationAccountNumberKey)||sampleDonationAccountNumber;
}
function calendarSaleReason(state){
 return ({
  'no-stock':'Brak kalendarzy',
  'coming-soon':'Kalendarze pojawią się wkrótce',
  'sale-ended':'Sprzedaż kalendarzy została zakończona'
 })[state]||'';
}
function notifyOrder(order,text){
 order.notifications=order.notifications||[];
 order.notifications.unshift({text,date:new Date().toLocaleString('pl-PL'),read:false});
}
function unreadNotificationCount(){
 const orderNotifications=readOrders().reduce((sum,order)=>sum+(order.notifications||[]).filter(notification=>!notification.read).length,0);
 const messageNotifications=JSON.parse(localStorage.getItem('ospMessages')||'[]').reduce((sum,message)=>sum+(message.replies||[]).filter(reply=>!reply.read).length,0);
 return orderNotifications+messageNotifications;
}
function updateNotificationBadge(){
 const badge=document.getElementById('notificationBadge');
 if(!badge)return;
 const count=unreadNotificationCount();
 badge.textContent=String(count);
 badge.classList.toggle('hidden',count===0);
}

const board=[
  ['Stanisław Sternak','Prezes','12 grudnia 2003 r.'],
  ['Mateusz Płatek','Wiceprezes Naczelnik','24 maja 2012 r.'],
  ['Łukasz Wojciechowski','Sekretarz','24 maja 2012 r.'],
  ['Michał Piotr Ciapciak','Skarbnik','22 kwietnia 2016 r.'],
  ['Adrian Klonowski','Wiceprezes — Zastępca Naczelnika','11 stycznia 2024 r.'],
  ['Dawid Płatek','Gospodarz','11 stycznia 2024 r.'],
  ['Karolina Konieczna','Kronikarz','18 marca 2025 r.']
];

const supervisoryBoard=[
  ['Marcin Gawłowski','24 maja 2012 r.'],
  ['Iwona Maria Sternak','22 kwietnia 2016 r.'],
  ['Michał Kędzierski','']
];

function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}

function home(){
const latestPosts=getPosts();
return `<section class="hero"><img src="assets/brand/remiza.jpg" alt="Remiza i pojazdy OSP Chruścice"><div class="hero-content"><span class="hero-kicker">OSP KSRG Chruścice</span><h1>W służbie<br>dla innych</h1><blockquote>„Bogu na chwałę, ludziom na ratunek”</blockquote></div></section>
<section class="section"><div class="section-head"><h2 class="section-title">Najświeższe aktualności</h2><a class="text-link" href="#aktualnosci" data-route>Wszystkie aktualności →</a></div><div class="news-grid">${latestPosts.slice(0,3).map((p,i)=>`<a class="news-entry" href="#post-${i}" data-route>${newsCard(p)}</a>`).join('')}</div></section>
<section class="section" style="padding-top:20px"><div class="two-col"><img class="feature-image" src="${photo(5)}" alt="Strażacy podczas uroczystości"><div class="info-panel"><span class="date">NASZA HISTORIA</span><h2>Poznaj historię jednostki</h2><p>Druhny i druhowie z Chruścic od pokoleń chronią życie, zdrowie i mienie mieszkańców. Od pierwszych działań po współczesne akcje ratownicze — nieustannie rozwijamy możliwości naszej jednostki.</p><a class="button" href="#historia" data-route>Przeczytaj historię</a></div></div></section>
<section class="section" style="padding-top:20px"><div class="section-head"><h2 class="section-title">Nasza działalność</h2></div><div class="service-grid"><a class="service-card" href="#bojowy" data-route><h3>Podział bojowy</h3><p>Samochody, sprzęt i wyposażenie jednostki.</p></a><a class="service-card" href="#mdp" data-route><h3>Młodzieżowa Drużyna Pożarnicza</h3><p>Osiągnięcia i zdjęcia młodych druhów.</p></a><a class="service-card" href="#elektrosmieci" data-route><h3>Elektrośmieci</h3><p>Oddaj niepotrzebne urządzenia na rzecz naszej zbiórki.</p></a><a class="service-card" href="#dolacz" data-route><h3>Dołącz do nas</h3><p>Nawiąż kontakt i dowiedz się, jak zostać częścią OSP.</p></a></div></section>`;
}
function newsCard(p){return `<article class="news-card"><img src="${p.image}" alt="${escapeHtml(p.title)}"><div class="news-card-body"><span class="date">${p.date}</span><h3>${escapeHtml(p.title)}</h3><p>${escapeHtml(p.text)}</p></div></article>`}
function albumCardMarkup(album,index){
 return `<a class="album-card" href="#${album.id}" data-route><img src="${album.image}" alt="${escapeHtml(album.title)}" loading="lazy"><div><span>Album ${String(index+1).padStart(2,'0')} · ${album.files.length} zdjęć</span><h2>${escapeHtml(album.title.split('/').join(' / '))}</h2><p>Otwórz album →</p></div></a>`;
}
let folderActivities=[];
let folderLoadError='';
async function loadFolderActivities(){
 if(folderActivities.length)return folderActivities;
 try{
  const response=await fetch('assets-gallery.json');
  if(!response.ok)throw new Error(`Nie udało się odczytać zdjęć (${response.status}).`);
  const files=await response.json();
  const titleOverrides=readAlbumTitleOverrides();
  const groups=new Map();
  files.forEach(file=>{
   const key=file.split('/').slice(0,-1).join('/')||'Pozostałe';
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(file);
  });
  folderActivities=[...groups.entries()].map(([name,files],i)=>{
   const originalTitle=name.split('/').join(' / ');
   const title=titleOverrides[name]||originalTitle;
   return {
    id:`folder-${i}`,path:name,originalTitle,title,
    date:'Galeria jednostki',cat:'Album',image:assetPath(files[0]),
    text:`Zdjęcia z folderu „${title}”.`,files
   };
  });
  folderLoadError='';
 }catch(e){folderLoadError='Nie udało się wczytać albumów zdjęć. Odśwież stronę lub sprawdź połączenie z serwerem.'}
 return folderActivities;
}
function getAdminPhotoAlbums(){
 return getPosts().map((post,i)=>({
  id:`post-${i}`,title:post.title,date:post.date,cat:post.cat,image:post.image,
  text:post.text,files:post.images?post.images.map(image=>image.data):[]
 })).filter(album=>album.files.length);
}
async function aktualnosci(){
 await loadFolderActivities();
 const all=[...getPosts().map((p,i)=>({ ...p, id:`post-${i}` })),...folderActivities];
 return `<section class="section"><div class="section-head"><h1 class="section-title">Aktualności</h1></div><div class="searchbar"><input id="postSearch" type="search" placeholder="Szukaj wpisu lub albumu..."></div>${folderLoadError?`<p class="error-message">${folderLoadError}</p>`:''}<div class="news-grid" id="postsGrid">${all.map((p,i)=>`<a class="news-entry" href="#${p.id}" data-route>${newsCard({...p,title:`${String(i+1).padStart(2,'0')}. ${p.title}`})}</a>`).join('')}</div></section>`;
}
async function historia(){
 try{
  const text=await (await fetch('kronika.txt')).text();
  const entries=[...text.matchAll(/###\s+([^\r\n]+)\r?\n([\s\S]*?)(?=\r?\n###|\r?\n---|\r?\n#|$)/g)].map(match=>{
   const heading=match[1].trim();
   const year=(heading.match(/^\d{4}(?:[–-]\d{4})?/)||[heading])[0];
   const title=heading.replace(/^[^–—-]+[–—-]\s*/, '').trim();
   const body=match[2].replace(/\*\*([^*]+)\*\*/g,'$1').replace(/^[-*]\s+/gm,'').replace(/\r?\n+/g,' ').trim();
   return {year,title:title||heading,body};
  }).filter(entry=>entry.body);
  return `<section class="history-hero"><div class="history-intro"><span class="hero-kicker">1926–2026</span><h1>Poznaj naszą historię</h1><p>Pełna historia Ochotniczej Straży Pożarnej w Chruścicach — od powstania jednostki po współczesną działalność ratowniczą i sportową.</p></div><div class="timeline">${entries.map(entry=>`<article class="timeline-item"><span class="timeline-year">${escapeHtml(entry.year)}</span><div><h2>${escapeHtml(entry.title)}</h2><p>${escapeHtml(entry.body)}</p></div></article>`).join('')}</div></section>`;
 }catch(error){
  return `<section class="section"><h1 class="section-title">Historia jednostki</h1><p>Nie udało się wczytać historii.</p></section>`;
 }
}
function zarzad(){return `<section class="section"><div class="section-head"><h1 class="section-title">Zarząd i komisja rewizyjna</h1></div><h2 class="section-title">Zarząd</h2><div class="board-grid">${board.map((member,i)=>`<article class="board-card"><h3>${i+1}. ${escapeHtml(member[0])}</h3><div class="role">${escapeHtml(member[1])}</div><small>Od: ${escapeHtml(member[2])}</small></article>`).join('')}</div><h2 class="section-title" style="margin-top:48px">Komisja Rewizyjna (Organ Nadzoru)</h2><div class="board-grid">${supervisoryBoard.map((member,i)=>`<article class="board-card"><h3>${i+1}. ${escapeHtml(member[0])}</h3><div class="role">Członek komisji rewizyjnej</div>${member[1]?`<small>Od: ${escapeHtml(member[1])}</small>`:''}</article>`).join('')}</div><div class="info-panel" style="margin-top:24px"><strong>KRS:</strong> 0000182818 &nbsp;&nbsp; <strong>NIP:</strong> 6621751898</div></section>`}
function bojowy(){return `<section class="section"><div class="section-head"><h1 class="section-title">Podział bojowy</h1></div><div class="vehicle-grid"><article class="vehicle-card"><img src="assets/vehicles/mercedes-axor.jpg" alt="Mercedes-Benz Axor 1833"><div><h3>469[T]09 GCBA 5,5/32</h3><p>Mercedes-Benz Axor 1833 [MOTO TRUCK]</p></div></article><article class="vehicle-card"><img class="ford-image" src="assets/vehicles/ford-ranger-2021.jpg" alt="Ford Ranger 2021"><div><h3>Ford Ranger 2021</h3><p>Samochód operacyjny jednostki.</p></div></article><article class="vehicle-card"><img class="zuk-image" src="assets/vehicles/zuk.jpg" alt="Samochód Żuk"><div><h3>Żuk</h3><p>Historyczny samochód pożarniczy jednostki.</p></div></article></div></section>`}
function galeria(){return `<section class="section"><div class="section-head"><h1 class="section-title">Galeria zdjęć</h1></div><div id="albumGallery"><p>Wczytywanie albumów…</p></div></section>`}

async function mdp(){
 await loadFolderActivities();
 const albums=folderActivities.filter(album=>/MDP|Zawod/i.test(album.path));
 const achievements=[
  ['2023','I miejsce MDP chłopców w zawodach miejsko-gminnych — 932 punkty.'],
  ['2024','II miejsce MDP chłopców w zawodach gminnych — 890,70 punktu.'],
  ['2025','III miejsce w I Powiatowych Halowych Zawodach MDP oraz II miejsce w zawodach gminnych.'],
  ['2026','V miejsce w II Powiatowych Halowych Zawodach MDP i II miejsce w zawodach gminnych.']
 ];
 return `<section class="section"><div class="section-head"><h1 class="section-title">Młodzieżowa Drużyna Pożarnicza</h1></div><div class="info-panel"><h2>Nasze osiągnięcia</h2><div class="achievement-grid">${achievements.map(a=>`<article class="achievement-card"><span>${a[0]}</span><p>${a[1]}</p></article>`).join('')}</div></div><div id="mdpGallery" class="album-grid" style="margin-top:28px">${albums.map((a,i)=>albumCardMarkup(a,i)).join('')}</div></section>`;
}

function wsparcie(){
const sale=readCalendarSaleSettings();
const donationAccountNumber=readDonationAccountNumber();
const donationsPaused=localStorage.getItem(donationsPausedKey)==='true';
const donationCard=donationsPaused
 ? '<article class="support-card"><h2>Darowizny chwilowo wstrzymane</h2><p>Obecnie nie przyjmujemy darowizn. Zapraszamy ponownie w późniejszym terminie.</p></article>'
 : `<article class="support-card"><h2>Darowizna dobrowolna</h2><p>Wpłaty są dobrowolne i przekazywane na potrzeby rozwoju i wyposażenia OSP Chruścice.</p><div class="bank-box donation-bank-details"><span>Numer konta do darowizn</span><strong>${escapeHtml(donationAccountNumber)}</strong><span>Tytuł przelewu: Darowizna — numer wpłaty (wygeneruje się po kliknięciu „Zarezerwuj numer darowizny”) — imię i nazwisko</span></div><form id="donationForm"><div class="form-grid"><div class="field"><label>Imię i nazwisko</label><input name="name" required></div><div class="field"><label>Telefon</label><input name="phone" type="tel"></div><div class="field full"><label>E-mail</label><input name="email" type="email" required></div><div class="field full"><label>Kwota (0–1000 zł)</label><input id="donationAmount" name="amount" type="number" min="0" max="1000" value="50" required></div></div><div class="amount-preview">Zadeklarowana kwota: <strong id="donationPreview">50 zł</strong></div><label style="font-size:13px"><input type="checkbox" required> Akceptuję dobrowolny charakter wpłaty i regulamin wsparcia.</label><p id="donationFeedback" class="hidden"></p><button class="button" type="submit" style="margin-top:18px">Zarezerwuj numer darowizny</button></form></article>`;
const calendarCard=sale.state==='available'
 ? `<article class="support-card calendar-card" style="margin-bottom:24px">
    <h2>Zakup kalendarza</h2>
    <img class="calendar-preview" src="assets/brand/kalendarz-2027.jpeg" alt="Podgląd kalendarza strażackiego">
    <p>Cena minimalna to <strong>10 zł za każdy kalendarz</strong>. Wpisz łączną kwotę wpłaty — dla 3 sztuk minimum wynosi 30 zł. OSP wysyła opłacone kalendarze w ciągu 14 dni od otrzymania płatności.</p>
    <form id="calendarForm">
     <div class="form-grid">
      <div class="field"><label for="calendarName">Imię i nazwisko</label><input id="calendarName" name="name" required></div>
      <div class="field"><label for="calendarPhone">Telefon</label><input id="calendarPhone" name="phone" type="tel" required></div>
      <div class="field"><label for="calendarEmail">E-mail</label><input id="calendarEmail" name="email" type="email" required></div>
      <div class="field"><label for="calendarQty">Liczba sztuk</label><input id="calendarQty" name="qty" type="number" min="1" value="1" required></div>
      <div class="field full"><label for="calendarAmount">Łączna kwota za kalendarze</label><div class="amount-options"><button type="button" data-calendar-amount="10">10 zł</button><button type="button" data-calendar-amount="20">20 zł</button><button type="button" data-calendar-amount="50">50 zł</button><button type="button" data-calendar-amount="100">100 zł</button></div><input id="calendarAmount" name="amount" type="number" min="10" value="10" required></div>
      <div class="field full"><label for="deliveryMethod">Sposób odbioru</label><select id="deliveryMethod" name="delivery"><option value="pickup">Odbiór osobisty — bez dopłaty</option><option value="inpost">Paczkomat InPost — dopłata 16,49 zł</option></select></div>
      <div class="field full"><label for="paymentMethod">Sposób płatności</label><select id="paymentMethod" name="payment"><option value="online">Płatność online / przelew</option><option value="pickup">Płatność przy odbiorze</option></select><small>Płatność przy odbiorze jest dostępna wyłącznie przy odbiorze osobistym.</small></div>
      <div class="field full"><label for="orderNotes">Dodatkowe informacje do zamówienia (opcjonalnie)</label><textarea id="orderNotes" name="notes" maxlength="1000" rows="3" placeholder="Wpisz dodatkowe uwagi do zamówienia"></textarea></div>
      <div class="field full hidden" id="inpostField"><label for="inpostCode">Paczkomat InPost</label><input id="inpostCode" name="inpost" placeholder="Wybierz paczkomat na mapie InPost"><small style="margin-top:5px"><a href="https://inpost.pl/znajdz-paczkomat" target="_blank" rel="noopener" style="color:var(--red)">Wybierz paczkomat na mapie InPost →</a></small></div>
     </div>
     <div class="amount-preview">Kalendarze: <strong id="calendarItemsTotal">10 zł</strong><br>Dostawa: <strong id="calendarShippingFee">0,00 zł</strong><br>Razem do zapłaty: <strong id="calendarTotal">10,00 zł</strong></div>
     <div class="bank-box" id="bankDetails"><span>Numer konta</span><strong>00 0000 0000 0000 0000 0000 0000</strong><span>Numer zamówienia</span><strong id="calendarOrderNumber">Pojawi się po złożeniu zamówienia</strong><span>Tytuł przelewu: Zakup kalendarzy — imię i nazwisko — numer zamówienia (pojawi się po kliknięciu „Złóż zamówienie”)</span></div>
     <button class="button" type="submit">Złóż zamówienie</button>
    </form>
   </article>`
 : `<article class="calendar-unavailable"><span aria-hidden="true">×</span><h2>Sprzedaż kalendarzy wyłączona</h2><p>${escapeHtml(calendarSaleReason(sale.state))}</p></article>`;
 return `<section class="section"><div class="section-head"><h1 class="section-title">Wsparcie jednostki</h1></div><div class="support-layout">
${donationCard}
<div>${calendarCard}</div></div></section>`;
}

function zamowienia(){
 const orders=readOrders();
 const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]').filter(message=>(message.replies||[]).length);
 const orderCards=orders.map(order=>{
  const status=getOrderStatus(order);
  const editable=status===orderStatuses[0];
  const qty=Number(order.qty)||1;
  const shippingFee=Number(order.shippingFee)||0;
  const amount=order.amount===undefined?Number(order.total||0)-shippingFee:Number(order.amount);
  const deliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
  const inpostCode=order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,'');
  const paymentLabel=order.paymentMethod==='pickup'?'Płatność przy odbiorze':'Płatność online / przelew';
  const notifications=(order.notifications||[]).map(notification=>`<p class="customer-notification ${notification.read?'':'unread'}">${escapeHtml(notification.date)} — ${escapeHtml(notification.text)}</p>`).join('');
  const delivery=order.deliveryMethod==='inpost'||String(order.delivery||'').toLowerCase().indexOf('inpost')===0
   ? `Paczkomat InPost: ${escapeHtml(order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,''))}`
   : 'Odbiór osobisty';
  const details=editable?`<div class="form-grid customer-order-fields"><div class="field"><label>Imię i nazwisko</label><input data-customer-order-field="name" value="${escapeHtml(order.name)}" required></div><div class="field"><label>Telefon</label><input data-customer-order-field="phone" type="tel" value="${escapeHtml(order.phone||'')}" required></div><div class="field"><label>E-mail</label><input data-customer-order-field="email" type="email" value="${escapeHtml(order.email)}" required></div><div class="field"><label>Liczba kalendarzy</label><input data-customer-order-field="qty" type="number" min="1" value="${qty}" required></div><div class="field"><label>Łączna kwota kalendarzy</label><input data-customer-order-field="amount" type="number" min="${qty*10}" step="0.01" value="${amount.toFixed(2)}" required></div><div class="field"><label>Sposób odbioru</label><select data-customer-order-field="deliveryMethod"><option value="pickup" ${deliveryMethod==='pickup'?'selected':''}>Odbiór osobisty</option><option value="inpost" ${deliveryMethod==='inpost'?'selected':''}>Paczkomat InPost (+16,49 zł)</option></select></div><div class="field ${deliveryMethod==='inpost'?'':'hidden'}" data-customer-inpost-field><label>Paczkomat InPost</label><input data-customer-order-field="inpostCode" value="${escapeHtml(inpostCode)}" ${deliveryMethod==='inpost'?'required':''}></div></div><div class="customer-order-total">Kalendarze: <strong data-customer-order-amount>${formatPrice(amount)} zł</strong> · Dostawa: <strong data-customer-order-shipping>${formatPrice(shippingFee)} zł</strong> · Razem: <strong data-customer-order-total>${formatPrice(order.total)} zł</strong></div><p class="form-note customer-order-feedback" role="status" aria-live="polite"></p><div class="customer-order-actions"><button class="button" type="button" data-customer-order-save="${escapeHtml(order.id)}">Zapisz zmiany</button><button class="button secondary" type="button" data-customer-order-delete="${escapeHtml(order.id)}">Usuń zamówienie</button></div>`:`<div class="customer-order-details"><p><strong>Imię i nazwisko:</strong> ${escapeHtml(order.name)}<br><strong>Telefon:</strong> ${escapeHtml(order.phone||'Brak telefonu')}<br><strong>E-mail:</strong> ${escapeHtml(order.email)}<br><strong>Liczba kalendarzy:</strong> ${qty}<br><strong>Odbiór:</strong> ${delivery}<br><strong>Kwota kalendarzy:</strong> ${formatPrice(amount)} zł<br><strong>Dostawa:</strong> ${formatPrice(shippingFee)} zł<br><strong>Razem:</strong> ${formatPrice(order.total)} zł</p></div>`;
  const notesMarkup=order.notes?`<p><strong>Dodatkowe informacje:</strong><br>${escapeHtml(order.notes).replace(/\n/g,'<br>')}</p>`:'';
  return `<article class="customer-order" data-customer-order-card="${escapeHtml(order.id)}"><div class="customer-order-head"><div><span class="date">Zamówienie ${escapeHtml(order.id)}</span><h2>${escapeHtml(order.name)}</h2></div><strong class="order-status">${escapeHtml(status)}</strong></div>${details}${notesMarkup}<p><strong>Płatność:</strong> ${paymentLabel}</p>${deliveryMethod==='pickup'?`<p>Skontaktuj się z nami przez Messenger, aby umówić termin odbioru.</p><a class="button" href="${messenger}" target="_blank" rel="noopener">Umów odbiór przez Messenger</a>`:''}${order.paidAt?`<p>Opłacono: ${escapeHtml(new Date(order.paidAt).toLocaleDateString('pl-PL'))}. Wysyłka w ciągu 14 dni od opłacenia.</p>`:''}${notifications}</article>`;
 }).join('');
 const messageCards=messages.map(message=>`<article class="customer-order"><span class="date">Odpowiedź na wiadomość · ${escapeHtml(message.subject)}</span><p>${escapeHtml(message.body)}</p>${(message.replies||[]).map(reply=>`<p class="customer-notification ${reply.read?'':'unread'}"><strong>OSP:</strong> ${escapeHtml(reply.text)} <small>${escapeHtml(reply.date)}</small></p>`).join('')}</article>`).join('');
 return `<section class="section"><div class="section-head"><h1 class="section-title">Zamówienia i powiadomienia</h1></div><p class="form-note">Tutaj znajdziesz zamówienia i odpowiedzi zapisane w tej samej przeglądarce, w której je złożono lub wysłano.</p><h2 class="section-title subsection-title">Moje zamówienia</h2>${orderCards||'<p>Brak zamówień.</p>'}<h2 class="section-title subsection-title">Odpowiedzi na wiadomości</h2>${messageCards||'<p>Brak nowych odpowiedzi.</p>'}</section>`;
}

async function elektrosmieci(){
 await loadFolderActivities();
 const album=folderActivities.find(a=>a.path.includes('ElektroŚmieci'));
 return `<section class="section"><div class="section-head"><h1 class="section-title">Elektrośmieci</h1></div><div class="two-col"><img class="feature-image electro-feature-image" src="${album?album.image:photo(25)}" alt="Zbiórka elektrośmieci"><div class="info-panel"><span class="date">ZBIÓRKA ELEKTROŚMIECI</span><h2>Oddaj elektrośmieci</h2><p>Przyjmujemy różnorodne elektrośmieci. Możesz samodzielnie przywieźć je do remizy po wcześniejszym poinformowaniu nas albo umówić odbiór.</p><p>Skontaktuj się przed przyjazdem, aby ustalić termin i szczegóły przekazania sprzętu.</p><a class="button" href="${messenger}" target="_blank" rel="noopener">Umów odbiór lub zgłoś przywóz</a></div></div>${album?`<h2 class="section-title" style="font-size:34px;margin-top:45px">Zdjęcia ze zbiórki</h2><div class="electro-gallery">${album.files.map(file=>`<img src="${assetPath(file)}" alt="Zbiórka elektrośmieci" loading="lazy">`).join('')}</div>`:''}<div class="electro-partners"><div class="section-head"><h2 class="section-title">Partnerzy akcji</h2></div><div class="partner-grid"><article class="partner-card"><img src="assets/brand/partner-zosp.jpg" alt="Związek Ochotniczych Straży Pożarnych RP"><p>Związek Ochotniczych Straży Pożarnych RP</p></article><article class="partner-card"><img src="assets/brand/partner-elektro.png" alt="OSP na straży środowiska"><p>OSP na straży środowiska</p></article></div></div></section>`;
}

function contactReplies(){
 const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]');
 const cards=messages.map(message=>`<article class="contact-reply-card"><span class="date">${escapeHtml(message.created||'')} · ${escapeHtml(message.subject)}</span><p>${escapeHtml(message.body)}</p>${(message.replies||[]).length?(message.replies||[]).map(reply=>`<p class="customer-notification ${reply.read?'':'unread'}"><strong>Odpowiedź OSP:</strong> ${escapeHtml(reply.text)} <small>${escapeHtml(reply.date)}</small></p>`).join(''):'<p class="form-note">Wiadomość oczekuje na odpowiedź.</p>'}</article>`).join('');
 return `<section class="section contact-replies"><div class="section-head"><h2 class="section-title">Moje wiadomości i odpowiedzi</h2></div><p class="form-note">Wiadomości wysłane z tej przeglądarki oraz odpowiedzi OSP znajdziesz poniżej.</p>${cards||'<p class="form-note">Nie wysłano jeszcze wiadomości z tej przeglądarki.</p>'}</section>`;
}

function kontakt(){
return `<section class="section"><div class="section-head"><h1 class="section-title">Kontakt</h1></div><div class="contact-grid"><div class="contact-box"><h2>Ochotnicza Straż Pożarna w Chruścicach</h2><p><strong>Adres remizy:</strong><br>Chruścice 56<br>28-400 Chruścice</p><p><strong>KRS:</strong> 0000182818<br><strong>NIP:</strong> 6621751898</p><p><a class="text-link" href="https://share.google/hA5kMt5BgLtpWZP5N" target="_blank" rel="noopener">Otwórz pinezkę lokalizacji →</a></p><p><a class="text-link" href="${messenger}" target="_blank" rel="noopener">Napisz na Messengerze →</a></p><p><a class="text-link" href="${facebook}" target="_blank" rel="noopener">Profil na Facebooku →</a></p></div><div class="location-map"><iframe title="Mapa lokalizacji OSP Chruścice" src="https://maps.google.com/maps?q=Chru%C5%9Bcice%2056%2C%2028-400%20Chru%C5%9Bcice&amp;output=embed" loading="lazy"></iframe></div></div></section>${skontaktuj()}${contactReplies()}`;
}

function skontaktuj(){
 return `<section class="section"><div class="section-head"><h1 class="section-title">Skontaktuj się przez stronę</h1></div><div class="contact-form-layout"><form id="contactMessageForm" class="support-card"><p>Wyślij wiadomość do jednostki. Jeśli dołączasz pliki, nie dodawaj danych wrażliwych.</p><div class="form-grid"><div class="field"><label>Imię i nazwisko lub nick</label><input name="sender" maxlength="100" required></div><div class="field"><label>Tytuł</label><input name="subject" maxlength="160" required></div><div class="field full"><label>Treść wiadomości</label><textarea name="body" maxlength="5000" required></textarea></div><div class="field full"><label>Załączniki (łącznie do 2 MB)</label><input name="attachments" type="file" multiple></div></div><p id="contactFeedback" class="error-message hidden"></p><button class="button" type="submit">Wyślij wiadomość</button><p class="form-note">Powiadomienie o odpowiedzi zobaczysz w zakładce <a href="#zamowienia" data-route>Zamówienia</a> w tej samej przeglądarce. W razie problemów napisz na <a href="${messenger}" target="_blank" rel="noopener">Messengerze OSP</a>.</p></form><aside class="info-panel"><h2>Odpowiedzi</h2><p>Odpowiedzi na wiadomości znajdziesz w zakładce „Zamówienia i powiadomienia”.</p><a class="button" href="${messenger}" target="_blank" rel="noopener">Napisz na Messengerze</a></aside></div></section>`;
}

function dolacz(){
return `<section><div class="join-hero"><img src="${photo(23)}" alt="Druhowie OSP"><div><span class="hero-kicker">OSP / MDP</span><h1>Dołącz do naszej drużyny</h1><p>Pomagaj innym i rozwijaj swoje umiejętności.</p><a class="button" href="${messenger}" target="_blank" rel="noopener">Napisz do nas na Messengerze</a></div></div><section class="section"><div class="two-col"><div class="info-panel"><h2>Dlaczego warto?</h2><p>Szkolenia, współpraca zespołowa, rozwój, służba dla społeczności i realny wpływ na bezpieczeństwo mieszkańców.</p></div><div class="info-panel"><h2>Jak zacząć?</h2><p>Napisz do nas na Messengerze, porozmawiaj z druhami i przyjdź poznać jednostkę. Przygotujemy informacje o wymaganiach i możliwościach.</p></div></div></section></section>`;
}

function formatPrice(value){
 return Number(value||0).toLocaleString('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
}

function getOrderStatus(order){
 if(order.status==='Oczekuje przyjęcia i potwierdzenia płatności')return orderStatuses[0];
 return order.status||orderStatuses[0];
}

function adminOrderCard(order){
 const status=getOrderStatus(order);
 const pending=status===orderStatuses[0];
 const deliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
 const inpostCode=order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,'');
 const amount=order.amount===undefined?Number(order.total||0)-Number(order.shippingFee||0):order.amount;
 const qty=Number(order.qty)||1;
 const notes=order.notes?escapeHtml(order.notes).replace(/\n/g,'<br>'):'Brak dodatkowych informacji.';
 return `<article class="admin-order" data-order-card="${escapeHtml(order.id)}">
  <div class="admin-order-head"><div><span class="date">Zamówienie ${escapeHtml(order.id)}</span><h3>${escapeHtml(order.name)}</h3></div><strong class="order-status">${escapeHtml(status)}</strong></div>
  <p class="admin-order-summary">${escapeHtml(order.email)} · ${escapeHtml(order.phone||'Brak telefonu')} · ${qty} szt. · ${order.paymentMethod==='pickup'?'Płatność przy odbiorze':'Płatność online / przelew'} · Razem ${formatPrice(order.total)} zł</p>
  <p class="form-note"><strong>Dodatkowe informacje:</strong><br>${notes}</p>
  <div class="form-grid admin-order-fields">
   <div class="field"><label>Imię i nazwisko</label><input data-order-field="name" value="${escapeHtml(order.name)}" disabled></div>
   <div class="field"><label>Telefon</label><input data-order-field="phone" value="${escapeHtml(order.phone||'')}" disabled></div>
   <div class="field"><label>E-mail</label><input data-order-field="email" type="email" value="${escapeHtml(order.email)}" disabled></div>
   <div class="field"><label>Liczba kalendarzy</label><input data-order-field="qty" type="number" min="1" value="${qty}" disabled></div>
   <div class="field"><label>Łączna kwota za kalendarze</label><input data-order-field="amount" type="number" min="${qty*10}" step="0.01" value="${Number(amount||0).toFixed(2)}" disabled></div>
   <div class="field"><label>Sposób odbioru</label><select data-order-field="deliveryMethod" disabled><option value="pickup" ${deliveryMethod==='pickup'?'selected':''}>Odbiór osobisty</option><option value="inpost" ${deliveryMethod==='inpost'?'selected':''}>InPost (+16,49 zł)</option></select></div>
   <div class="field ${deliveryMethod==='inpost'?'':'hidden'}" data-order-inpost-field><label>Paczkomat</label><input data-order-field="inpostCode" value="${escapeHtml(inpostCode)}" disabled></div>
   <div class="field"><label>Aktualny status</label><select data-order-field="status">${orderStatuses.map(option=>`<option value="${escapeHtml(option)}" ${status===option?'selected':''}>${escapeHtml(option)}</option>`).join('')}</select></div>
  </div>
  ${order.paidAt?`<p class="form-note">Opłacono ${escapeHtml(new Date(order.paidAt).toLocaleDateString('pl-PL'))}; wysyłka do 14 dni od tej daty.</p>`:''}
  <div class="admin-order-actions"><button class="button" type="button" data-order-action="save" data-order-id="${escapeHtml(order.id)}">Zapisz status</button><button class="button secondary" type="button" data-order-action="export-one" data-order-id="${escapeHtml(order.id)}">Pobierz zamówienie (.doc)</button>${pending?`<button class="button secondary" type="button" data-order-action="delete" data-order-id="${escapeHtml(order.id)}">Usuń zamówienie</button>`:''}</div>
 </article>`;
}

function adminOrderEventCard(event){
 const deleted=event.type==='deleted';
 const title=deleted?'Klient usunął oczekujące zamówienie':'Klient zmienił dane zamówienia';
 return `<article class="order-event ${deleted?'deleted':''}"><span class="date">${escapeHtml(event.date)} · Zamówienie ${escapeHtml(event.orderId)}</span><h3>${title}</h3><p><strong>${escapeHtml(event.name)}</strong> · ${escapeHtml(event.email)} · ${escapeHtml(event.phone||'Brak telefonu')}</p><p>${Number(event.qty)||1} szt. · ${escapeHtml(event.delivery)} · ${formatPrice(event.total)} zł</p>${event.notes?`<p><strong>Dodatkowe informacje:</strong> ${escapeHtml(event.notes).replace(/\n/g,'<br>')}</p>`:''}${deleted?`<button class="button secondary" type="button" data-order-action="export-one" data-order-id="${escapeHtml(event.orderId)}">Pobierz zamówienie (.doc)</button>`:''}</article>`;
}

function getOrderExportRows(){
 const orders=readOrders();
 const byId=new Map(orders.map(order=>[order.id,order]));
 readOrderEvents().filter(event=>event.type==='deleted'&&event.order).forEach(event=>{
  if(!byId.has(event.orderId))byId.set(event.orderId,{...event.order,status:'Usunięte przez klienta'});
 });
 return Array.from(byId.values());
}

function orderDocumentSection(order){
 const deliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
 const shippingFee=order.shippingFee===undefined?(deliveryMethod==='inpost'?16.49:0):Number(order.shippingFee)||0;
 const amount=order.amount===undefined?Number(order.total||0)-shippingFee:Number(order.amount);
 const delivery=deliveryMethod==='inpost'?'Paczkomat InPost':'Odbiór osobisty';
 const rows=[
  ['Data zamówienia',order.createdAt?new Date(order.createdAt).toLocaleString('pl-PL'):'—'],
  ['Imię i nazwisko',order.name],
  ['Telefon',order.phone||'—'],
  ['E-mail',order.email],
  ['Dodatkowe informacje',order.notes||'—'],
  ['Liczba kalendarzy',Number(order.qty)||1],
  ['Kwota za kalendarze',`${formatPrice(amount)} zł`],
  ['Płatność',order.paymentMethod==='pickup'?'Przy odbiorze':'Online / przelew'],
  ['Sposób odbioru',delivery],
  ['Paczkomat',deliveryMethod==='inpost'?(order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,'')):'—'],
  ['Koszt dostawy',`${formatPrice(shippingFee)} zł`],
  ['Łącznie',`${formatPrice(order.total===undefined?amount+shippingFee:order.total)} zł`],
  ['Status',getOrderStatus(order)],
  ['Opłacono',order.paidAt?new Date(order.paidAt).toLocaleString('pl-PL'):'—'],
  ['Wysłano',order.shippedAt?new Date(order.shippedAt).toLocaleString('pl-PL'):'—']
 ];
 return `<section class="order-record"><h2>Zamówienie ${escapeHtml(order.id)}</h2><table><tbody>${rows.map(([label,value])=>`<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</tbody></table></section>`;
}

function downloadOrdersDoc(orders,filename,title){
 if(!orders.length)return;
 const html=`<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Arial,sans-serif;color:#222;font-size:12pt}h1{font-size:20pt;color:#a8181c}h2{font-size:15pt;border-bottom:2px solid #a8181c;padding-bottom:6px;margin-top:24px}table{width:100%;border-collapse:collapse;margin-bottom:24px}th,td{border:1px solid #bbb;padding:7px;text-align:left;vertical-align:top}th{width:32%;background:#eee}.order-record{page-break-inside:avoid}</style></head><body><h1>${escapeHtml(title)}</h1><p>OSP KSRG Chruścice · wygenerowano ${new Date().toLocaleString('pl-PL')} · zamówień: ${orders.length}</p>${orders.map(orderDocumentSection).join('')}</body></html>`;
 const blob=new Blob(['\ufeff',html],{type:'application/msword;charset=utf-8'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;
 link.download=filename;
 document.body.appendChild(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function downloadOneOrderDoc(orderId){
 const order=getOrderExportRows().find(item=>item.id===orderId);
 if(!order)return;
 const safeId=String(order.id).replace(/[^a-zA-Z0-9_-]/g,'-');
 downloadOrdersDoc([order],`zamowienie-${safeId}.doc`,`Zamówienie ${order.id}`);
}

function downloadAllOrdersDoc(){
 downloadOrdersDoc(getOrderExportRows(),`zamowienia-OSP-${new Date().toISOString().slice(0,10)}.doc`,'Zamówienia OSP Chruścice');
}

function downloadOrdersCsv(){
 const orders=getOrderExportRows();
 if(!orders.length)return;
 const cell=value=>{
  const text=String(value===undefined||value===null?'':value);
  const safe=/^[=+\-@]/.test(text)?`'${text}`:text;
  return `"${safe.replace(/"/g,'""')}"`;
 };
 const rows=[['Numer zamówienia','Data zamówienia','Imię i nazwisko','Telefon','E-mail','Dodatkowe informacje','Liczba sztuk','Kwota kalendarzy','Płatność','Dostawa','Paczkomat','Koszt dostawy','Łącznie','Status','Opłacono','Wysłano']];
 orders.forEach(order=>{
  const fee=Number(order.shippingFee)||0;
  const amount=order.amount===undefined?Number(order.total||0)-fee:Number(order.amount);
  const deliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
  rows.push([
   order.id,order.createdAt?new Date(order.createdAt).toLocaleString('pl-PL'):'',
   order.name,order.phone,order.email,order.notes||'',Number(order.qty)||1,amount.toFixed(2),
   order.paymentMethod==='pickup'?'Przy odbiorze':'Online / przelew',
   deliveryMethod==='inpost'?'InPost':'Odbiór osobisty',order.inpostCode||'',
   fee.toFixed(2),Number(order.total||0).toFixed(2),getOrderStatus(order),
   order.paidAt?new Date(order.paidAt).toLocaleString('pl-PL'):'',
   order.shippedAt?new Date(order.shippedAt).toLocaleString('pl-PL'):''
  ]);
 });
 const blob=new Blob(['\ufeff',rows.map(row=>row.map(cell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;
 link.download=`zamowienia-OSP-${new Date().toISOString().slice(0,10)}.csv`;
 document.body.appendChild(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function adminPostCard(post,index){
 const images=post.images&&post.images.length?post.images:[];
 const imageCount=images.length||(post.image?1:0);
 return `<article class="admin-post-row admin-post-entry"><div><strong>${escapeHtml(post.title)}</strong><span>${escapeHtml(post.date||'')}</span><span>${imageCount} zdjęć · ${escapeHtml(post.cat||'Jednostka')}</span></div><div class="admin-order-actions"><button class="button secondary" type="button" data-post-edit="${index}">Edytuj</button><button class="button secondary" type="button" data-post-delete="${index}">Usuń</button></div><form class="admin-post-editor hidden" data-admin-post-editor="${index}"><div class="field"><label>Tytuł</label><input data-post-field="title" maxlength="160" value="${escapeHtml(post.title||'')}" required></div><div class="field"><label>Opis</label><textarea data-post-field="text" maxlength="5000" required>${escapeHtml(post.text||'')}</textarea></div><div class="form-grid"><div class="field"><label>Kategoria</label><input data-post-field="cat" maxlength="80" value="${escapeHtml(post.cat||'Jednostka')}" required></div><div class="field"><label>Data</label><input data-post-field="date" type="date" value="${escapeHtml(postDateValue(post.dateValue||post.date))}" required></div></div><div class="field"><label>Zdjęcia (wybór nowych zdjęć zastąpi obecne; JPG, PNG lub WebP, łącznie do 2 MB)</label><input data-post-field="images" type="file" accept="image/jpeg,image/png,image/webp" multiple></div><p class="form-note" data-post-feedback></p><div class="admin-order-actions"><button class="button" type="submit">Zapisz zmiany</button><button class="button secondary" type="button" data-post-cancel="${index}">Anuluj</button></div></form></article>`;
}

async function panel(){
 if(sessionStorage.getItem('ospAdminV2')!=='true'){
  return `<section class="admin-login"><form id="adminLoginForm" class="login-card"><img src="assets/brand/logo.png" alt="OSP Chruścice"><h1>Panel administracyjny</h1><div class="field"><label>Login</label><input id="adminLogin" autocomplete="username" placeholder="OSPChruscicePanel" required></div><div class="field"><label>Hasło</label><input id="adminPassword" type="password" autocomplete="current-password" placeholder="Hasło administratora" required></div><button class="button" type="submit">Zaloguj się</button><p id="loginError" class="error-message hidden">Nieprawidłowy login lub hasło.</p></form></section>`;
 }
 ensurePostsManaged();
 await loadFolderActivities();
 const titleOverrides=readAlbumTitleOverrides();
 const orders=readOrders();
 const orderEvents=readOrderEvents();
 const exportOrderCount=getOrderExportRows().length;
 const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]');
 const donations=readDonations();
 const donationAccountNumber=readDonationAccountNumber();
 const donationsPaused=localStorage.getItem(donationsPausedKey)==='true';
 const savedPosts=JSON.parse(localStorage.getItem(adminPostsKey)||'[]');
 const stats=getVisitStats();
 const activeTab=['orders','messages','donations','posts','gallery','calendar'].includes(sessionStorage.getItem('ospAdminTab'))?sessionStorage.getItem('ospAdminTab'):'orders';
 const pendingOrders=orders.filter(order=>getOrderStatus(order)===orderStatuses[0]).length;
 const reason=calendarSaleReason(readCalendarSaleSettings().state);
 const tabButton=(tab,label,count=0)=>`<button type="button" data-admin-tab="${tab}" class="${activeTab===tab?'active':''}">${label}${count?` <span class="admin-tab-count">${count}</span>`:''}</button>`;
 return `<section class="admin"><div class="section-head"><h1 class="section-title">Panel administracyjny</h1><button class="button secondary" id="adminLogout">Wyloguj</button></div><div class="visit-stats" aria-label="Statystyki odwiedzin"><article><span>Dzisiaj</span><strong>${stats.today}</strong></article><article><span>Ostatnie 7 dni</span><strong>${stats.week}</strong></article><article><span>Ten miesiąc</span><strong>${stats.month}</strong></article><article><span>Łącznie</span><strong>${stats.total}</strong></article></div><p class="form-note">Statystyki z tej przeglądarki. Licznik nie obejmuje odwiedzin z innych urządzeń.${visitTrackingError?` <span class="error-message">${escapeHtml(visitTrackingError)}</span>`:''}</p><div class="admin-layout"><aside class="admin-side"><strong>OSP KSRG Chruścice</strong>${tabButton('orders','Zamówienia',pendingOrders)}${tabButton('messages','Wiadomości')}${tabButton('donations','Darowizny')}${tabButton('posts','Aktualności')}${tabButton('gallery','Galeria')}${tabButton('calendar','Sprzedaż kalendarzy')}</aside><div class="admin-main">
 <section data-admin-panel="orders" class="${activeTab==='orders'?'':'hidden'}"><h2>Zamówienia</h2><p class="form-note">Klient może poprawiać dane lub usunąć oczekujące zamówienie do chwili zmiany statusu. Administrator może zmieniać status.</p><div class="admin-order-actions"><button class="button" type="button" data-order-action="export-doc" ${exportOrderCount?'':'disabled'}>Pobierz wszystkie zamówienia (.doc)</button><button class="button secondary" type="button" data-order-action="export" ${exportOrderCount?'':'disabled'}>Pobierz wszystkie zamówienia (CSV)</button><button class="button secondary" type="button" data-order-action="delete-all" ${orders.length||orderEvents.length?'':'disabled'}>Usuń wszystkie zamówienia</button></div><p class="form-note">Dokumenty obejmują zamówienia bieżące oraz usunięte przez klientów. Wybierz eksport zbiorczy albo przycisk przy pojedynczym zamówieniu.</p>${orders.length?orders.map(adminOrderCard).join(''):'<p>Brak aktywnych zamówień.</p>'}<h3 class="admin-subheading">Aktywność klientów (${orderEvents.length})</h3>${orderEvents.length?orderEvents.map(adminOrderEventCard).join(''):'<p>Brak zmian ani usunięć dokonanych przez klientów.</p>'}</section>
 <section data-admin-panel="messages" class="${activeTab==='messages'?'':'hidden'}"><h2>Wiadomości</h2>${messages.length?messages.map(message=>`<article class="admin-message"><span class="date">${escapeHtml(message.id)} · ${escapeHtml(message.created)}</span><h3>${escapeHtml(message.subject)}</h3><p><strong>${escapeHtml(message.sender)}</strong></p><p>${escapeHtml(message.body).replace(/\n/g,'<br>')}</p>${message.attachments&&message.attachments.length?`<div class="admin-attachments">${message.attachments.map(file=>`<a href="${file.data}" download="${escapeHtml(file.name)}">${escapeHtml(file.name)}</a>`).join('')}</div>`:''}<div class="admin-replies">${(message.replies||[]).map(reply=>`<p><strong>OSP:</strong> ${escapeHtml(reply.text)} <small>${escapeHtml(reply.date)}</small></p>`).join('')}</div><textarea id="reply-${escapeHtml(message.id)}" placeholder="Wpisz odpowiedź"></textarea><button class="button" data-reply="${escapeHtml(message.id)}">Wyślij odpowiedź</button></article>`).join(''):'<p>Brak wiadomości.</p>'}</section>
 <section data-admin-panel="donations" class="${activeTab==='donations'?'':'hidden'}"><h2>Ustawienia darowizn</h2><form id="donationAccountForm"><div class="field"><label for="donationAccountNumber">Numer konta do darowizn</label><input id="donationAccountNumber" name="accountNumber" type="text" maxlength="40" value="${escapeHtml(donationAccountNumber)}" required></div><p class="form-note">Możesz wpisać polski numer rachunku (26 cyfr) albo IBAN. Ustawienie zapisuje się lokalnie w tej przeglądarce i nie synchronizuje się automatycznie z innymi urządzeniami.</p><p id="donationAccountFeedback" class="form-note" role="status" aria-live="polite"></p><button class="button" type="submit">Zapisz numer konta</button></form><form id="donationAvailabilityForm"><div class="field"><label><input id="donationAvailability" type="checkbox" ${donationsPaused?'':'checked'}> Przyjmowanie darowizn włączone</label></div><p class="form-note">Odznacz, aby tymczasowo ukryć formularz darowizn. Sprzedaż kalendarzy nie zostanie zmieniona. Ustawienie zapisuje się lokalnie w tej przeglądarce.</p><p id="donationAvailabilityFeedback" class="form-note" role="status" aria-live="polite"></p><button class="button" type="submit">Zapisz dostępność darowizn</button></form><h2 class="admin-subheading">Darowizny</h2>${donations.length?donations.map(donation=>`<article class="admin-donation"><span class="date">${escapeHtml(donation.id)} · ${escapeHtml(donation.created)}</span><h3>${escapeHtml(donation.name)}</h3><p>${escapeHtml(donation.email)} · ${escapeHtml(donation.phone||'Brak telefonu')}</p><strong>${formatPrice(donation.amount)} zł</strong></article>`).join(''):'<p>Brak zapisanych darowizn.</p>'}</section>
 <section data-admin-panel="posts" class="${activeTab==='posts'?'':'hidden'}"><h2>Napisz aktualność</h2><div class="field"><label for="adminPostTitle">Tytuł</label><input id="adminPostTitle" placeholder="Tytuł wpisu" maxlength="160"></div><div class="field"><label for="adminPostText">Treść</label><textarea id="adminPostText" maxlength="5000"></textarea></div><div class="form-grid"><div class="field"><label for="adminPostCategory">Kategoria</label><input id="adminPostCategory" maxlength="80" value="Jednostka"></div><div class="field"><label for="adminPostDate">Data</label><input id="adminPostDate" type="date" value="${localDateKey(new Date())}"></div></div><div class="field"><label for="adminPostImages">Zdjęcia aktualności (JPG, PNG lub WebP; łącznie do 2 MB)</label><input id="adminPostImages" type="file" accept="image/jpeg,image/png,image/webp" multiple></div><p id="adminPostFeedback" class="form-note" role="status" aria-live="polite"></p><button class="button" id="savePost">Zapisz aktualność</button><h2 class="admin-subheading">Zarządzaj dodanymi aktualnościami</h2>${savedPosts.length?savedPosts.map(adminPostCard).join(''):'<p>Nie dodano jeszcze aktualności.</p>'}</section>
 <section data-admin-panel="gallery" class="${activeTab==='gallery'?'':'hidden'}"><h2>Nazwy albumów galerii</h2><p class="form-note">Zmień tytuł wybranego albumu. Zmiana dotyczy tylko nazwy — zdjęcia pozostaną bez zmian.</p>${folderLoadError?`<p class="error-message">${escapeHtml(folderLoadError)}</p>`:folderActivities.map((album,index)=>`<form class="admin-gallery-row" data-gallery-title-form data-gallery-path="${escapeHtml(album.path)}"><div class="field"><label for="galleryTitle${index}">${escapeHtml(album.originalTitle)}</label><input id="galleryTitle${index}" data-gallery-title value="${escapeHtml(titleOverrides[album.path]||album.originalTitle)}" maxlength="160" required></div><button class="button" type="submit">Zapisz nazwę</button><p class="form-note" data-gallery-feedback role="status" aria-live="polite"></p></form>`).join('')}</section>
 <section data-admin-panel="calendar" class="${activeTab==='calendar'?'':'hidden'}"><h2>Dostępność kalendarzy</h2><p>Wyłącz sprzedaż, gdy nakład jest niedostępny lub kampania dobiega końca.</p><div class="field"><label for="calendarSalesState">Status sprzedaży</label><select id="calendarSalesState"><option value="available" ${readCalendarSaleSettings().state==='available'?'selected':''}>Sprzedaż aktywna</option><option value="no-stock" ${readCalendarSaleSettings().state==='no-stock'?'selected':''}>Brak kalendarzy</option><option value="coming-soon" ${readCalendarSaleSettings().state==='coming-soon'?'selected':''}>Niedługo się pojawi</option><option value="sale-ended" ${readCalendarSaleSettings().state==='sale-ended'?'selected':''}>Zakończenie sprzedaży</option></select></div><p class="form-note">${reason?`Obecny komunikat dla klientów: ${escapeHtml(reason)}`:'Sprzedaż jest aktywna.'}</p><p id="calendarSalesFeedback" class="form-note" role="status" aria-live="polite"></p><button class="button" id="saveCalendarSales">Zapisz dostępność</button></section>
 </div></div></section>`;
}

const views={
 'strona-glowna':home,'aktualnosci':aktualnosci,'zarzad':zarzad,'historia':historia,
 'bojowy':bojowy,'galeria':galeria,'wsparcie':wsparcie,'zamowienia':zamowienia,'elektrosmieci':elektrosmieci,'kontakt':kontakt,'skontaktuj':skontaktuj,'mdp':mdp,
 'dolacz':dolacz,'panel':panel
};

async function route(){
 const key=(location.hash||'#strona-glowna').slice(1);
 if(key.startsWith('post-')||key.startsWith('folder-')){
  await loadFolderActivities();
  const all=[...getPosts().map((p,i)=>({...p,id:`post-${i}`})),...folderActivities];
  const item=all.find(p=>p.id===key);
  if(item){
   const competitionAlbum=item.folder&&folderActivities.find(album=>album.files.some(file=>file.startsWith(`${item.folder}/`)));
   const files=item.files||(item.images&&item.images.map(image=>image.data))||(competitionAlbum&&competitionAlbum.files)||[item.image].filter(Boolean);
   document.getElementById('app').innerHTML=`<section class="section post-detail"><a class="text-link" href="#aktualnosci" data-route>← Wszystkie aktualności</a><span class="date">${escapeHtml(item.date)} • ${escapeHtml(item.cat)}</span><h1 class="section-title">${escapeHtml(item.title)}</h1><p class="post-lead">${escapeHtml(item.text)}</p><div class="detail-gallery">${files.map(file=>{const src=file.startsWith('data:image/')?file:file.startsWith('assets/')?file:`assets/Chruscie zdejcia facebook/${file.split('/').map(encodeURIComponent).join('/')}`;return `<img src="${src}" alt="${escapeHtml(item.title)}" loading="lazy">`}).join('')}</div></section>`;
   window.scrollTo({top:0,behavior:'instant'});bindView(key);updateNotificationBadge();return;
  }
 }
 const view=views[key]||home;
 document.getElementById('app').innerHTML=typeof view==='function'?await view():view();
 window.scrollTo({top:0,behavior:'instant'});
 document.querySelectorAll('.main-nav a').forEach(a=>a.classList.toggle('active',a.getAttribute('href')===`#${key}`));
 bindView(key);
 updateNotificationBadge();
}

function saveOrder(order){
 const orders=readOrders();
 orders.unshift(order);
 localStorage.setItem('ospOrders',JSON.stringify(orders));
}

function showSuccessModal(title,message,actionLabel='Zamknij',actionUrl=''){
 const previous=document.getElementById('successOverlay');
 if(previous)previous.remove();
 const overlay=document.createElement('div');
 overlay.id='successOverlay';
 overlay.className='success-overlay';
 overlay.setAttribute('role','dialog');
 overlay.setAttribute('aria-modal','true');
 const internalAction=actionUrl.startsWith('#');
 overlay.innerHTML=`<div class="success-dialog"><button class="modal-close" type="button" aria-label="Zamknij">×</button><span class="success-mark">✓</span><h2>${escapeHtml(title)}</h2><p>${message}</p><div class="modal-actions">${actionUrl?`<a class="button" href="${escapeHtml(actionUrl)}" ${internalAction?'data-modal-route':'target="_blank" rel="noopener"'}>${escapeHtml(actionLabel)}</a>`:''}<button type="button" class="button secondary modal-dismiss">Zamknij</button></div></div>`;
 document.body.appendChild(overlay);
 const close=()=>overlay.remove();
 overlay.querySelector('.modal-close').addEventListener('click',close);
 overlay.querySelector('.modal-dismiss').addEventListener('click',close);
 overlay.querySelector('[data-modal-route]')?.addEventListener('click',close);
 overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
 overlay.querySelector('.modal-close').focus();
}

function readFileAsDataUrl(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve({name:file.name,data:reader.result});
  reader.onerror=()=>reject(new Error(`Nie udało się odczytać pliku ${file.name}.`));
  reader.readAsDataURL(file);
 });
}

function bindPhotoZoom(){
 document.querySelectorAll('#app img').forEach(image=>{
  if(image.closest('.album-card,.news-entry,.partner-card,.login-card'))return;
  image.classList.add('zoomable-photo');
  image.tabIndex=0;
  image.setAttribute('role','button');
  image.setAttribute('aria-label',`${image.alt||'Zdjęcie'} — powiększ`);
  image.title='Kliknij, aby powiększyć';
 });
}

function openPhotoLightbox(sourceImage){
 const gallery=sourceImage.closest('.detail-gallery,.electro-gallery,.vehicle-grid,.gallery-grid');
 const images=gallery?[...gallery.querySelectorAll('img.zoomable-photo')]:[sourceImage];
 let activeIndex=Math.max(0,images.indexOf(sourceImage));
 const previousOverflow=document.body.style.overflow;
 const overlay=document.createElement('div');
 overlay.className='photo-lightbox';
 overlay.setAttribute('role','dialog');
 overlay.setAttribute('aria-modal','true');
 overlay.setAttribute('aria-label','Powiększone zdjęcie');

 const closeButton=document.createElement('button');
 closeButton.className='photo-lightbox-close';
 closeButton.type='button';
 closeButton.setAttribute('aria-label','Zamknij podgląd zdjęcia');
 closeButton.textContent='×';
 const previousButton=document.createElement('button');
 previousButton.className='photo-lightbox-nav photo-lightbox-previous';
 previousButton.type='button';
 previousButton.setAttribute('aria-label','Poprzednie zdjęcie');
 previousButton.textContent='‹';
 const nextButton=document.createElement('button');
 nextButton.className='photo-lightbox-nav photo-lightbox-next';
 nextButton.type='button';
 nextButton.setAttribute('aria-label','Następne zdjęcie');
 nextButton.textContent='›';
 const enlargedImage=document.createElement('img');
 enlargedImage.className='photo-lightbox-image';
 const caption=document.createElement('p');
 caption.className='photo-lightbox-caption';
 caption.setAttribute('aria-live','polite');
 overlay.append(closeButton,previousButton,enlargedImage,nextButton,caption);

 const renderImage=()=>{
  const image=images[activeIndex];
  enlargedImage.src=image.currentSrc||image.src;
  enlargedImage.alt=image.alt;
  caption.textContent=images.length>1?`${image.alt||'Zdjęcie'} · ${activeIndex+1} z ${images.length}`:(image.alt||'');
  previousButton.disabled=images.length<2;
  nextButton.disabled=images.length<2;
  previousButton.hidden=images.length<2;
  nextButton.hidden=images.length<2;
 };
 const close=()=>{
  document.removeEventListener('keydown',handleKeydown);
  overlay.remove();
  document.body.style.overflow=previousOverflow;
  sourceImage.focus();
 };
 const move=(step)=>{
  activeIndex=(activeIndex+step+images.length)%images.length;
  renderImage();
 };
 const handleKeydown=event=>{
  if(event.key==='Escape'){event.preventDefault();close()}
  else if(event.key==='ArrowLeft'&&images.length>1){event.preventDefault();move(-1)}
  else if(event.key==='ArrowRight'&&images.length>1){event.preventDefault();move(1)}
 };

 closeButton.addEventListener('click',close);
 previousButton.addEventListener('click',()=>move(-1));
 nextButton.addEventListener('click',()=>move(1));
 overlay.addEventListener('click',event=>{if(event.target===overlay)close()});
 document.addEventListener('keydown',handleKeydown);
 renderImage();
 document.body.append(overlay);
 document.body.style.overflow='hidden';
 closeButton.focus();
}

function bindView(key){
 bindPhotoZoom();
 const loginForm=document.getElementById('adminLoginForm');
 if(loginForm){
  loginForm.addEventListener('submit',e=>{
   e.preventDefault();
   const login=document.getElementById('adminLogin').value.trim().toLowerCase();
   const password=document.getElementById('adminPassword').value.trim().toLowerCase();
   if(login==='ospchruscicepanel'&&password==='dawidpanelospchruscie2010'){
    sessionStorage.setItem('ospAdminV2','true');
    route();
   }else{
    document.getElementById('loginError').classList.remove('hidden');
   }
  });
 }
 const albumGallery=document.getElementById('albumGallery');
 if(albumGallery){
  loadFolderActivities().then(albums=>{
  const allAlbums=[...albums,...getAdminPhotoAlbums()];
  albumGallery.innerHTML=`<div class="album-grid">${allAlbums.map((album,i)=>albumCardMarkup(album,i)).join('')}</div>`;
   if(folderLoadError)albumGallery.innerHTML=`<p class="error-message">${folderLoadError}</p>`;
  });
 }
 const search=document.getElementById('postSearch');
 if(search){
  const refresh=()=>{
   const q=search.value.toLowerCase();
   const grid=document.getElementById('postsGrid');
   const all=[...getPosts().map((p,i)=>({...p,id:`post-${i}`})),...folderActivities];
   const filtered=all.filter(p=>`${p.title} ${p.text} ${p.cat}`.toLowerCase().includes(q));
   grid.innerHTML=filtered.map(p=>{
    const number=all.indexOf(p)+1;
    return `<a class="news-entry" href="#${p.id}" data-route>${newsCard({...p,title:`${String(number).padStart(2,'0')}. ${p.title}`})}</a>`;
   }).join('');
  };
  search.addEventListener('input',refresh);
 }
 const donationAmount=document.getElementById('donationAmount');
 if(donationAmount){
  donationAmount.addEventListener('input',()=>document.getElementById('donationPreview').textContent=`${Math.max(0,Math.min(1000,Number(donationAmount.value)||0))} zł`);
  document.getElementById('donationForm').addEventListener('submit',e=>{
   e.preventDefault();
   const data=new FormData(e.target);
   const id=`DAR-${String(Date.now()).slice(-6)}`;
   const amount=Math.max(0,Math.min(1000,Number(data.get('amount'))||0));
   const feedback=document.getElementById('donationFeedback');
   try{
    const donations=readDonations();
    donations.unshift({id,name:data.get('name'),phone:data.get('phone'),email:data.get('email'),amount,created:new Date().toLocaleString('pl-PL')});
    localStorage.setItem('ospDonations',JSON.stringify(donations));
    const accountLabel=localStorage.getItem(donationAccountNumberKey)===null?'Przykładowy numer konta':'Numer konta';
    showSuccessModal('Dziękujemy za wsparcie',`<strong>Numer wpłaty: ${id}</strong><br>Kwota: ${formatPrice(amount)} zł.<br>${accountLabel}: ${escapeHtml(readDonationAccountNumber())}<br>W tytule przelewu podaj: Darowizna — ${id} — ${escapeHtml(data.get('name'))}.<br><br>W razie problemów skontaktuj się z nami przez Messenger.`, 'Napisz na Messengerze',messenger);
    e.target.reset();
    document.getElementById('donationPreview').textContent='50 zł';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać darowizny. ${error.message||'Spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać darowizny.',error);
   }
  });
 }
 const qty=document.getElementById('calendarQty');
 if(qty){
   const amount=document.getElementById('calendarAmount');
   const delivery=document.getElementById('deliveryMethod');
   const payment=document.getElementById('paymentMethod');
   const cashPayment=payment.querySelector('option[value="pickup"]');
   const name=document.getElementById('calendarName');
   const phone=document.getElementById('calendarPhone');
   const email=document.getElementById('calendarEmail');
   const inpostCode=document.getElementById('inpostCode');
   const updateValidation=()=>{
    const count=Number(qty.value);
    const validCount=Number.isInteger(count)&&count>=1;
    const minimum=Number(amount.min)||10;
    qty.setCustomValidity(!qty.value?'Podaj liczbę kalendarzy.':!validCount?'Liczba kalendarzy musi być całkowita i wynosić co najmniej 1.':'');
    amount.setCustomValidity(!amount.value?'Wpisz łączną kwotę za kalendarze.':Number(amount.value)<minimum?`Minimalna kwota dla ${validCount?count:1} szt. to ${minimum} zł.`:'');
    name.setCustomValidity(name.value.trim()?'':'Podaj imię i nazwisko.');
    phone.setCustomValidity(phone.value.trim()?'':'Podaj numer telefonu.');
    email.setCustomValidity(!email.value.trim()?'Podaj adres e-mail.':email.validity.typeMismatch?'Wpisz prawidłowy adres e-mail.':'');
    inpostCode.required=delivery.value==='inpost';
    inpostCode.setCustomValidity(inpostCode.required&&!inpostCode.value.trim()?'Wpisz kod wybranego paczkomatu.':'');
   };
   const update=()=>{
    const q=Number(qty.value);
    const validQty=Number.isInteger(q)&&q>=1;
    const minimum=validQty?q*10:10;
    amount.min=minimum;
    cashPayment.disabled=delivery.value!=='pickup';
    if(cashPayment.disabled&&payment.value==='pickup')payment.value='online';
    document.getElementById('bankDetails').classList.toggle('hidden',payment.value==='pickup');
    const goodsAmount=Math.max(minimum,Number(amount.value)||minimum);
    const shippingFee=delivery.value==='inpost'?16.49:0;
    document.getElementById('calendarItemsTotal').textContent=`${formatPrice(goodsAmount)} zł`;
    document.getElementById('calendarShippingFee').textContent=`${formatPrice(shippingFee)} zł`;
    document.getElementById('calendarTotal').textContent=`${formatPrice(goodsAmount+shippingFee)} zł`;
    updateValidation();
   };
   qty.addEventListener('input',update);
   amount.addEventListener('input',update);
   [name,phone,email,inpostCode].forEach(field=>field.addEventListener('input',updateValidation));
   document.querySelectorAll('[data-calendar-amount]').forEach(button=>{
    button.addEventListener('click',()=>{
     amount.value=Math.max(Number(amount.min)||10,Number(button.dataset.calendarAmount)||10);
     document.querySelectorAll('[data-calendar-amount]').forEach(b=>b.classList.remove('active'));
     button.classList.add('active');
     update();
    });
   });
  delivery.addEventListener('change',e=>{
   document.getElementById('inpostField').classList.toggle('hidden',e.target.value==='pickup');
   update();
  });
  payment.addEventListener('change',update);
  update();
  document.getElementById('calendarForm').addEventListener('submit',e=>{
   e.preventDefault();
   const data=new FormData(e.target);
   const q=Math.floor(Number(data.get('qty')));
   const amount=Number(data.get('amount'));
   const method=data.get('delivery');
   const paymentMethod=data.get('payment');
   if(!Number.isInteger(q)||q<1||!Number.isFinite(amount)||amount<q*10){
    alert(`Minimalna łączna kwota za ${q||1} kalendarz(y) to ${Math.max(1,q||1)*10} zł.`);
    return;
   }
   if(method==='inpost'&&!String(data.get('inpost')||'').trim()){alert('Wybierz paczkomat InPost.');return}
   if(paymentMethod==='pickup'&&method!=='pickup'){alert('Płatność przy odbiorze jest dostępna wyłącznie przy odbiorze osobistym.');return}
   const id=`OSP-${String(Date.now()).slice(-6)}`;
   const shippingFee=method==='inpost'?16.49:0;
   const order={
    id,name:data.get('name'),email:data.get('email'),phone:data.get('phone'),notes:String(data.get('notes')||'').trim(),
    deliveryMethod:method,inpostCode:method==='inpost'?String(data.get('inpost')).trim():'',
    delivery:method==='pickup'?'Odbiór osobisty':`InPost ${String(data.get('inpost')).trim()}`,
    qty:q,amount,shippingFee,total:amount+shippingFee,paymentMethod,
    status:paymentMethod==='pickup'?orderStatuses[1]:orderStatuses[0],
    createdAt:new Date().toISOString(),
    notifications:[{text:paymentMethod==='pickup'?'Zamówienie jest gotowe do odbioru w ustalonym terminie. Skontaktuj się z nami przez Messenger, aby umówić spotkanie.':'Zamówienie oczekuje na potwierdzenie płatności.',date:new Date().toLocaleString('pl-PL'),read:false}]
   };
   try{saveOrder(order)}catch(error){alert(`Nie udało się zapisać zamówienia. ${error.message||'Spróbuj ponownie.'}`);return}
   const orderNumber=document.getElementById('calendarOrderNumber');
   if(orderNumber)orderNumber.textContent=id;
   updateNotificationBadge();
   const where=method==='pickup'?'Odbiór osobisty':`Paczkomat InPost: ${escapeHtml(order.inpostCode)} (+16,49 zł)`;
   const paymentMessage=paymentMethod==='pickup'
    ? 'Status: <strong>Gotowe do odbioru w ustalonym terminie</strong>. Zobacz zamówienie i napisz do nas na <a href="'+messenger+'" target="_blank" rel="noopener">Messengerze</a>, aby umówić spotkanie.'
    : 'Status: <strong>Oczekuje na potwierdzenie płatności</strong>. Po zaksięgowaniu wpłaty status zmieni się na „Gotowe do odbioru w ustalonym terminie”. Zobacz zamówienie'+(method==='pickup'?' i napisz do nas na <a href="'+messenger+'" target="_blank" rel="noopener">Messengerze</a>, aby umówić spotkanie.':'.');
   showSuccessModal('Zamówienie przyjęte',`<strong>Numer zamówienia: ${id}</strong><br>${where}<br>Liczba kalendarzy: ${q}<br>Kalendarze: ${formatPrice(amount)} zł<br>Dostawa: ${formatPrice(shippingFee)} zł<br><strong>Razem do zapłaty: ${formatPrice(order.total)} zł</strong><br><br>${paymentMessage}`, 'Zobacz moje zamówienia','#zamowienia');
  });
 }
 const contactForm=document.getElementById('contactMessageForm');
 if(contactForm){
  contactForm.addEventListener('submit',async e=>{
   e.preventDefault();
   const feedback=document.getElementById('contactFeedback');
   const data=new FormData(contactForm);
   const files=[...contactForm.querySelector('input[name="attachments"]').files];
   if(files.reduce((sum,file)=>sum+file.size,0)>2*1024*1024){
    feedback.textContent='Załączniki przekraczają 2 MB. Zmniejsz pliki i spróbuj ponownie.';
    feedback.classList.remove('hidden');return;
   }
   try{
    const attachments=await Promise.all(files.map(readFileAsDataUrl));
    const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]');
    const id=`MSG-${String(Date.now()).slice(-6)}`;
    messages.unshift({id,sender:data.get('sender'),subject:data.get('subject'),body:data.get('body'),attachments,created:new Date().toLocaleString('pl-PL'),replies:[]});
    localStorage.setItem('ospMessages',JSON.stringify(messages));
    showSuccessModal('Wiadomość została wysłana',`Numer wiadomości: <strong>${id}</strong>. W razie problemów możesz napisać bezpośrednio na Messengerze.`, 'Napisz na Messengerze',messenger);
    contactForm.reset();
    feedback.classList.add('hidden');
   }catch(error){
    feedback.textContent=`Nie udało się zapisać wiadomości. ${error.message||'Sprawdź rozmiar załączników i spróbuj ponownie.'}`;
    feedback.classList.remove('hidden');
   }
  });
 }
 if(key==='zamowienia'){
  const orders=readOrders();
  let ordersChanged=false;
  orders.forEach(order=>(order.notifications||[]).forEach(notification=>{if(!notification.read){notification.read=true;ordersChanged=true}}));
  if(ordersChanged)localStorage.setItem('ospOrders',JSON.stringify(orders));
  document.querySelectorAll('[data-customer-order-card]').forEach(card=>{
   const field=name=>card.querySelector(`[data-customer-order-field="${name}"]`);
   const qty=field('qty');
   const amount=field('amount');
   const delivery=field('deliveryMethod');
   if(!qty||!amount||!delivery)return;
   const updatePreview=()=>{
    const count=Number(qty.value);
    const validCount=Number.isInteger(count)&&count>=1;
    const minimum=validCount?count*10:10;
    amount.min=minimum;
    const goodsAmount=Number(amount.value)||minimum;
    const shippingFee=delivery.value==='inpost'?16.49:0;
    card.querySelector('[data-customer-order-amount]').textContent=`${formatPrice(goodsAmount)} zł`;
    card.querySelector('[data-customer-order-shipping]').textContent=`${formatPrice(shippingFee)} zł`;
    card.querySelector('[data-customer-order-total]').textContent=`${formatPrice(goodsAmount+shippingFee)} zł`;
   };
   qty.addEventListener('input',updatePreview);
   amount.addEventListener('input',updatePreview);
   delivery.addEventListener('change',()=>{
    const inpostField=card.querySelector('[data-customer-inpost-field]');
    const inpostCode=field('inpostCode');
    inpostField.classList.toggle('hidden',delivery.value==='pickup');
    inpostCode.required=delivery.value==='inpost';
    updatePreview();
   });
   card.querySelector(`[data-customer-order-save]`).addEventListener('click',()=>{
    const orderId=card.dataset.customerOrderCard;
    const orders=readOrders();
    const order=orders.find(item=>item.id===orderId);
    if(!order||getOrderStatus(order)!==orderStatuses[0])return;
    const name=field('name').value.trim();
    const phone=field('phone').value.trim();
    const email=field('email').value.trim();
    const count=Number(qty.value);
    const goodsAmount=Number(amount.value);
    const deliveryMethod=delivery.value;
    const inpostCode=field('inpostCode').value.trim();
    const feedback=card.querySelector('.customer-order-feedback');
    if(!name||!phone||!email||!field('email').checkValidity()||!Number.isInteger(count)||count<1||!Number.isFinite(goodsAmount)||goodsAmount<count*10){
     feedback.textContent=`Sprawdź dane. Minimalna łączna kwota za ${Math.max(1,count||1)} szt. to ${Math.max(1,count||1)*10} zł.`;
     feedback.className='error-message customer-order-feedback';
     return;
    }
    if(deliveryMethod==='inpost'&&!inpostCode){
     feedback.textContent='Wpisz wybrany paczkomat InPost.';
     feedback.className='error-message customer-order-feedback';
     return;
    }
    const oldDeliveryMethod=order.deliveryMethod||(String(order.delivery||'').toLowerCase().indexOf('inpost')===0?'inpost':'pickup');
    const oldAmount=order.amount===undefined?Number(order.total||0)-Number(order.shippingFee||0):Number(order.amount);
    const oldInpostCode=order.inpostCode||String(order.delivery||'').replace(/^InPost\s*/i,'');
    const changed=name!==order.name||phone!==order.phone||email!==order.email||count!==Number(order.qty)||goodsAmount!==oldAmount||deliveryMethod!==oldDeliveryMethod||(deliveryMethod==='inpost'&&inpostCode!==oldInpostCode);
    if(!changed){
     feedback.textContent='Nie wprowadzono zmian.';
     feedback.className='form-note customer-order-feedback';
     return;
    }
    const shippingFee=deliveryMethod==='inpost'?16.49:0;
    order.name=name;order.phone=phone;order.email=email;order.qty=count;order.amount=goodsAmount;
    order.deliveryMethod=deliveryMethod;order.inpostCode=deliveryMethod==='inpost'?inpostCode:'';
    order.delivery=deliveryMethod==='inpost'?`InPost ${inpostCode}`:'Odbiór osobisty';
    order.shippingFee=shippingFee;order.total=goodsAmount+shippingFee;order.updatedAt=new Date().toISOString();
    try{
     persistCustomerOrderMutation(orders,createCustomerOrderEvent('updated',order));
     route().then(()=>showSuccessModal('Zamówienie zaktualizowane','Zmiany zostały zapisane. Administrator otrzymał informację o aktualizacji.'));
    }catch(error){
     feedback.textContent=`Nie udało się zapisać zmian. ${error.message||'Spróbuj ponownie.'}`;
     feedback.className='error-message customer-order-feedback';
     console.error('Nie udało się zapisać zmian zamówienia przez klienta.',error);
    }
   });
   card.querySelector('[data-customer-order-delete]').addEventListener('click',()=>{
    const orderId=card.dataset.customerOrderCard;
    const orders=readOrders();
    const order=orders.find(item=>item.id===orderId);
    if(!order||getOrderStatus(order)!==orderStatuses[0])return;
    if(!window.confirm(`Usunąć oczekujące zamówienie ${orderId}? Administrator otrzyma informację o usunięciu.`))return;
    try{
     persistCustomerOrderMutation(orders.filter(item=>item.id!==orderId),createCustomerOrderEvent('deleted',order));
     route().then(()=>showSuccessModal('Zamówienie usunięte','Zamówienie zostało usunięte. Administrator otrzymał informację.'));
    }catch(error){
     const feedback=card.querySelector('.customer-order-feedback');
     feedback.textContent=`Nie udało się usunąć zamówienia. ${error.message||'Spróbuj ponownie.'}`;
     feedback.className='error-message customer-order-feedback';
     console.error('Nie udało się usunąć zamówienia przez klienta.',error);
    }
   });
   updatePreview();
  });
 }
 if(key==='zamowienia'||key==='kontakt'){
  const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]');
  let messagesChanged=false;
  messages.forEach(message=>(message.replies||[]).forEach(reply=>{if(!reply.read){reply.read=true;messagesChanged=true}}));
  if(messagesChanged)localStorage.setItem('ospMessages',JSON.stringify(messages));
 }
 if(key==='panel'){
  document.getElementById('adminLogout')?.addEventListener('click',()=>{sessionStorage.removeItem('ospAdminV2');route()});
  document.querySelectorAll('[data-admin-tab]').forEach(button=>button.addEventListener('click',()=>{
   const tab=button.dataset.adminTab;
   sessionStorage.setItem('ospAdminTab',tab);
   document.querySelectorAll('[data-admin-panel]').forEach(section=>section.classList.toggle('hidden',section.dataset.adminPanel!==tab));
   document.querySelectorAll('[data-admin-tab]').forEach(item=>item.classList.toggle('active',item===button));
  }));
  document.querySelectorAll('[data-gallery-title-form]').forEach(form=>form.addEventListener('submit',event=>{
   event.preventDefault();
   const path=form.dataset.galleryPath;
   const title=form.querySelector('[data-gallery-title]').value.trim();
   const feedback=form.querySelector('[data-gallery-feedback]');
   const album=folderActivities.find(item=>item.path===path);
   if(!album||!title){
    feedback.textContent='Wpisz nazwę albumu.';
    feedback.className='error-message';
    return;
   }
   try{
    const overrides=readAlbumTitleOverrides();
    if(title===album.originalTitle)delete overrides[path];
    else overrides[path]=title;
    localStorage.setItem(albumTitleOverridesKey,JSON.stringify(overrides));
    album.title=title;
    feedback.textContent='Zapisano nazwę albumu.';
    feedback.className='form-note';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać nazwy albumu. ${error.message||'Spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać nazwy albumu.',error);
   }
  }));
  document.getElementById('donationAccountForm')?.addEventListener('submit',event=>{
   event.preventDefault();
   const input=document.getElementById('donationAccountNumber');
   const feedback=document.getElementById('donationAccountFeedback');
   const accountNumber=input.value.trim().replace(/\s+/g,' ');
   const compactAccountNumber=accountNumber.replace(/\s/g,'');
   if(!/^\d{26}$/.test(compactAccountNumber)&&!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/i.test(compactAccountNumber)){
    feedback.textContent='Wpisz 26 cyfr polskiego numeru rachunku albo poprawny format IBAN.';
    feedback.className='error-message';
    input.focus();
    return;
   }
   try{
    localStorage.setItem(donationAccountNumberKey,accountNumber);
    feedback.textContent='Zapisano numer konta. Zobaczysz go w sekcji darowizn na tej przeglądarce.';
    feedback.className='form-note';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać numeru konta. ${error.message||'Spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać numeru konta do darowizn.',error);
   }
  });
  document.getElementById('donationAvailabilityForm')?.addEventListener('submit',event=>{
   event.preventDefault();
   const enabled=document.getElementById('donationAvailability').checked;
   const feedback=document.getElementById('donationAvailabilityFeedback');
   try{
    localStorage.setItem(donationsPausedKey,String(!enabled));
    feedback.textContent=enabled?'Przyjmowanie darowizn zostało włączone.':'Przyjmowanie darowizn zostało wstrzymane.';
    feedback.className='form-note';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać dostępności darowizn. ${error.message||'Spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać dostępności darowizn.',error);
   }
  });
  document.querySelector('[data-order-action="export-doc"]')?.addEventListener('click',downloadAllOrdersDoc);
  document.querySelector('[data-order-action="export"]')?.addEventListener('click',downloadOrdersCsv);
  document.querySelectorAll('[data-order-action="export-one"]').forEach(button=>button.addEventListener('click',()=>downloadOneOrderDoc(button.dataset.orderId)));
  document.querySelector('[data-order-action="delete-all"]')?.addEventListener('click',()=>{
   const orders=readOrders();
   const events=readOrderEvents();
   if(!orders.length&&!events.length)return;
   if(!window.confirm(`Usunąć wszystkie ${orders.length} aktywne zamówienia oraz historię zmian i usunięć klientów?`))return;
   try{
    localStorage.setItem('ospOrders','[]');
    localStorage.setItem('ospOrderEvents','[]');
    route();
   }catch(error){
    alert(`Nie udało się usunąć wszystkich zamówień. ${error.message||'Spróbuj ponownie.'}`);
    console.error('Nie udało się usunąć wszystkich zamówień.',error);
   }
  });
  document.querySelectorAll('[data-order-field="deliveryMethod"]').forEach(select=>select.addEventListener('change',()=>{
   const field=select.closest('[data-order-card]').querySelector('[data-order-inpost-field]');
   field.classList.toggle('hidden',select.value==='pickup');
  }));
  document.querySelectorAll('[data-order-action="save"]').forEach(button=>button.addEventListener('click',()=>{
   const orderId=button.dataset.orderId;
   const orders=readOrders();
   const order=orders.find(item=>item.id===orderId);
   const card=button.closest('[data-order-card]');
   if(!order||!card)return;
   const nextStatus=card.querySelector('[data-order-field="status"]').value;
   if(!orderStatuses.includes(nextStatus)){alert('Nieprawidłowy status zamówienia.');return}
   const statusChanged=nextStatus!==getOrderStatus(order);
   if(!statusChanged)return;
   order.status=nextStatus;
   if(nextStatus===orderStatuses[1]&&order.paymentMethod!=='pickup'&&!order.paidAt)order.paidAt=new Date().toISOString();
   if(nextStatus===orderStatuses[3]&&!order.shippedAt)order.shippedAt=new Date().toISOString();
   notifyOrder(order,`Status zamówienia zmienił się na: ${nextStatus}.`);
   try{localStorage.setItem('ospOrders',JSON.stringify(orders));route()}catch(error){alert(`Nie udało się zapisać zmian. ${error.message||'Spróbuj ponownie.'}`);console.error('Nie udało się zapisać zmian zamówienia.',error)}
  }));
  document.querySelectorAll('[data-order-action="delete"]').forEach(button=>button.addEventListener('click',()=>{
   const orderId=button.dataset.orderId;
   const orders=readOrders();
   const order=orders.find(item=>item.id===orderId);
   if(!order||getOrderStatus(order)!==orderStatuses[0])return;
   if(!window.confirm(`Usunąć zamówienie ${orderId}?`))return;
   localStorage.setItem('ospOrders',JSON.stringify(orders.filter(item=>item.id!==orderId)));
   route();
  }));
  document.getElementById('saveCalendarSales')?.addEventListener('click',()=>{
   const state=document.getElementById('calendarSalesState').value;
   const feedback=document.getElementById('calendarSalesFeedback');
   try{
    localStorage.setItem('ospCalendarSale',JSON.stringify({state,updatedAt:new Date().toISOString()}));
    feedback.textContent=state==='available'?'Sprzedaż kalendarzy została włączona.':`Sprzedaż wyłączona: ${calendarSaleReason(state)}.`;
    feedback.className='form-note';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać ustawienia. ${error.message||'Spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać ustawień kalendarzy.',error);
   }
  });
  document.querySelectorAll('[data-reply]').forEach(button=>button.addEventListener('click',()=>{
   const id=button.dataset.reply;
   const input=document.getElementById(`reply-${id}`);
   const text=input.value.trim();
   if(!text){input.focus();return}
   const messages=JSON.parse(localStorage.getItem('ospMessages')||'[]');
   const message=messages.find(item=>item.id===id);
   if(!message)return;
   message.replies=message.replies||[];
   message.replies.push({text,date:new Date().toLocaleString('pl-PL'),read:false});
   localStorage.setItem('ospMessages',JSON.stringify(messages));
   route();
  }));
  document.querySelectorAll('[data-post-edit]').forEach(button=>button.addEventListener('click',()=>{
   const editor=document.querySelector(`[data-admin-post-editor="${button.dataset.postEdit}"]`);
   editor.classList.toggle('hidden');
  }));
  document.querySelectorAll('[data-post-cancel]').forEach(button=>button.addEventListener('click',()=>{
   document.querySelector(`[data-admin-post-editor="${button.dataset.postCancel}"]`).classList.add('hidden');
  }));
  document.querySelectorAll('[data-post-delete]').forEach(button=>button.addEventListener('click',()=>{
   const index=Number(button.dataset.postDelete);
   const saved=JSON.parse(localStorage.getItem(adminPostsKey)||'[]');
   if(!Number.isInteger(index)||!saved[index])return;
   if(!window.confirm(`Usunąć aktualność „${saved[index].title}” wraz ze zdjęciami?`))return;
   try{
    saved.splice(index,1);
    localStorage.setItem(adminPostsKey,JSON.stringify(saved));
    route();
   }catch(error){
    alert(`Nie udało się usunąć aktualności. ${error.message||'Spróbuj ponownie.'}`);
    console.error('Nie udało się usunąć aktualności.',error);
   }
  }));
  document.querySelectorAll('[data-admin-post-editor]').forEach(editor=>editor.addEventListener('submit',async event=>{
   event.preventDefault();
   const index=Number(editor.dataset.adminPostEditor);
   const saved=JSON.parse(localStorage.getItem(adminPostsKey)||'[]');
   const post=saved[index];
   const field=name=>editor.querySelector(`[data-post-field="${name}"]`);
   const title=field('title').value.trim();
   const text=field('text').value.trim();
   const category=field('cat').value.trim();
   const dateValue=field('date').value;
   const files=[...field('images').files];
   const feedback=editor.querySelector('[data-post-feedback]');
   if(!post||!title||!text||!category||!dateValue){
    feedback.textContent='Uzupełnij tytuł, opis, kategorię i datę.';
    feedback.className='error-message';
    return;
   }
   if(files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type))){
    feedback.textContent='Dozwolone są wyłącznie zdjęcia JPG, PNG i WebP.';
    feedback.className='error-message';
    return;
   }
   if(files.reduce((sum,file)=>sum+file.size,0)>2*1024*1024){
    feedback.textContent='Zdjęcia przekraczają 2 MB. Zmniejsz pliki i spróbuj ponownie.';
    feedback.className='error-message';
    return;
   }
   try{
    const images=files.length?await Promise.all(files.map(readFileAsDataUrl)):post.images;
    post.title=title;post.text=text;post.cat=category;post.dateValue=dateValue;post.date=formatPostDate(dateValue);
    if(files.length)post.images=images;
    if(images&&images.length)post.image=images[0].data;
    saved[index]=post;
    localStorage.setItem(adminPostsKey,JSON.stringify(saved));
    route();
   }catch(error){
    feedback.textContent=`Nie udało się zapisać aktualności. ${error.message||'Sprawdź rozmiar zdjęć i spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać zmian aktualności.',error);
   }
  }));
  document.getElementById('savePost')?.addEventListener('click',async()=>{
   const title=document.getElementById('adminPostTitle').value.trim();
   const text=document.getElementById('adminPostText').value.trim();
   const category=document.getElementById('adminPostCategory').value.trim();
   const dateValue=document.getElementById('adminPostDate').value;
   const imageInput=document.getElementById('adminPostImages');
   const feedback=document.getElementById('adminPostFeedback');
   const files=[...imageInput.files];
   if(!title||!text||!category||!dateValue){
    feedback.textContent='Uzupełnij tytuł, opis, kategorię i datę aktualności.';
    feedback.className='error-message';
    return;
   }
   if(files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type))){
    feedback.textContent='Dozwolone są wyłącznie zdjęcia JPG, PNG i WebP.';
    feedback.className='error-message';
    return;
   }
   if(files.reduce((sum,file)=>sum+file.size,0)>2*1024*1024){
    feedback.textContent='Zdjęcia przekraczają 2 MB. Zmniejsz pliki i spróbuj ponownie.';
    feedback.className='error-message';
    return;
   }
   try{
    const images=await Promise.all(files.map(readFileAsDataUrl));
    const saved=JSON.parse(localStorage.getItem(adminPostsKey)||'[]');
    if(!Array.isArray(saved))throw new Error('Zapisane aktualności mają nieprawidłowy format.');
    const post={title,date:formatPostDate(dateValue),dateValue,cat:category,images,text};
    if(!images.length)post.image=photo(5);
    saved.unshift(post);
    localStorage.setItem(adminPostsKey,JSON.stringify(saved));
    feedback.textContent=`Aktualność została zapisana${images.length?` wraz ze zdjęciami (${images.length})`:''}. Znajdziesz ją na stronie głównej, w aktualnościach i galerii.`;
    feedback.className='form-note';
    document.getElementById('adminPostTitle').value='';
    document.getElementById('adminPostText').value='';
    document.getElementById('adminPostCategory').value='Jednostka';
    document.getElementById('adminPostDate').value=localDateKey(new Date());
    imageInput.value='';
   }catch(error){
    feedback.textContent=`Nie udało się zapisać aktualności. ${error.message||'Sprawdź rozmiar zdjęć i spróbuj ponownie.'}`;
    feedback.className='error-message';
    console.error('Nie udało się zapisać aktualności.',error);
   }
  });
 }
}

document.querySelector('.menu-toggle').addEventListener('click',()=>{
 const nav=document.querySelector('.main-nav');
 nav.classList.toggle('open');
 document.querySelector('.menu-toggle').setAttribute('aria-expanded',nav.classList.contains('open'));
});
document.addEventListener('click',event=>{
 const target=event.target;
 if(!(target instanceof Element))return;
 const image=target.closest('#app img.zoomable-photo');
 if(!image)return;
 event.preventDefault();
 openPhotoLightbox(image);
});
document.addEventListener('keydown',event=>{
 const target=event.target;
 if(!(target instanceof Element)||(event.key!=='Enter'&&event.key!==' ')||!target.matches('#app img.zoomable-photo'))return;
 event.preventDefault();
 openPhotoLightbox(target);
});
window.addEventListener('hashchange',route);
recordVisit();
route();
