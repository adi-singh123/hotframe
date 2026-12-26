const $=id=>document.getElementById(id);
const collections=['frames','stories','settings','pages','orders','users'];
let collection='frames', current=null, records=[];
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function notice(text=''){$('notice').textContent=text;}
async function uploadMedia(file,type){
 const limit=(type==='video'?50:32)*1024*1024;if(file.size>limit)throw Error('File exceeds the upload limit.');
 if(file.size<=2*1024*1024)return api(type==='video'?'upload-video':'upload',{method:'POST',body:file});
 const id=crypto.randomUUID(),size=1024*1024,count=Math.ceil(file.size/size);
 for(let i=0;i<count;i++)await api('upload-part/'+id+'/'+i,{method:'POST',body:file.slice(i*size,(i+1)*size)});
 return api('upload-complete',{method:'POST',body:JSON.stringify({id,type,count})});
}
async function api(path,options={}){const res=await fetch('/api/'+path,{...options,headers:{...(options.body && !(options.body instanceof Blob)?{'Content-Type':'application/json'}:{}),...options.headers}});const data=await res.json();if(!res.ok)throw new Error(data.error||'Request failed');return data;}
function start(session={}){ $('login').hidden=true;$('workspace').hidden=false;$('logout').hidden=!!session.localOnly;load('frames'); }
function stop(){ $('login').hidden=false;$('workspace').hidden=true;$('logout').hidden=true; }
$('login-form').onsubmit=async e=>{e.preventDefault();try{await api('login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});e.target.reset();notice();start();}catch(err){notice(err.message);}};
$('logout').onclick=async()=>{try{await api('logout',{method:'POST'});}finally{stop();notice();}};
async function load(name){collection=name;current=null;notice();try{records=await api('records/'+name);renderList();$('editor').replaceChildren(el('p','Select a record to view or edit.','muted'));if(records.length)edit(name==='settings'?records.find(x=>x.id==='site'):records[0]);}catch(err){notice(err.message);}}
function renderList(){ $('tabs').replaceChildren();for(const name of collections){const b=el('button',(name==='settings'?'Site & banner':name[0].toUpperCase()+name.slice(1)),name===collection?'active':'');b.onclick=()=>load(name);$('tabs').append(b);} $('list-title').textContent=collection[0].toUpperCase()+collection.slice(1);$('new').hidden=!['frames','stories'].includes(collection);$('records').replaceChildren();for(const record of records){const b=el('button',undefined,'record-select'+(current?.id===record.id?' active':''));b.append(el('strong',record.model||record.title||record.name||record.id));if(collection==='frames')b.append(el('small',(record.price||'')+' · '+(record.published?'Published':'Draft'),'record-meta'));if(collection==='users'&&record.email)b.append(el('small',record.email,'record-meta'));b.onclick=()=>{edit(record);if(window.matchMedia('(max-width: 800px)').matches)$('editor').scrollIntoView({behavior:'smooth',block:'start'});};const row=el('div',undefined,'record-row');row.append(b);if(['frames','stories'].includes(collection)){const del=el('button','Delete','danger record-delete');del.type='button';del.setAttribute('aria-label','Delete '+(record.model||record.title));del.onclick=()=>deleteRecord(record);row.append(del);}$('records').append(row);}if(!records.length)$('records').append(el('p','No records yet.','muted')); }
function field(form,label,name,value='',type='text',required=true){const wrap=el('label',label);const input=el(type==='textarea'?'textarea':'input');if(type!=='textarea')input.type=type;input.name=name;input.value=value??'';input.required=required;if(type==='textarea')input.rows=4;wrap.append(input);form.append(wrap);return input;}
function frameCategoryField(form, value){const label=el('label','Category');const select=el('select');select.name='category';select.required=true;for(const category of ['car','money','other']){const option=el('option',category[0].toUpperCase()+category.slice(1));option.value=category;select.append(option);}const normalized=String(value||'car').toLowerCase();select.value=['car','money','other'].includes(normalized)?normalized:'other';label.append(select);form.append(label);if(value&&!['car','money','other'].includes(normalized))form.append(el('p','Previous category: '+value+'. Choose a category before saving.','muted'));}
function uploadField(form,label,initial,multiple=false,fieldName='') {
 const wrap=el('div',undefined,'upload-field');wrap.append(el('span',label,'upload-label'));
 const text=el('textarea');text.name=fieldName||(multiple?'imageUrls':'imageUrl');text.rows=multiple?3:1;text.value=multiple?(initial||[]).join('\n'):(initial||'');text.setAttribute('aria-label',label+' paths');
 const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.multiple=multiple;file.setAttribute('aria-label','Upload '+label);
 const preview=el('div',undefined,'preview');const status=el('p','Images are compressed to WebP, up to 2 MB each.','muted');let localUrls=[];
 function clearLocal(){localUrls.forEach(url=>URL.revokeObjectURL(url));localUrls=[];}
 function image(src,alt){const img=el('img');img.src=src;img.alt=alt;preview.append(img);}
 function show(){clearLocal();preview.replaceChildren();for(const url of text.value.split('\n').filter(x=>/^\/(uploads|media)\//.test(x)))image(url.replace(/^\/uploads\//,'/media/'),'Uploaded preview');}
 text.oninput=show;
 file.onchange=async()=>{const files=Array.from(file.files||[]);if(!files.length)return;clearLocal();preview.replaceChildren();
  for(const f of files){const url=URL.createObjectURL(f);localUrls.push(url);image(url,'Selected image preview');}
  file.disabled=true;status.textContent='Compressing and uploading…';
  try {for(const f of files){if(f.size>32*1024*1024)throw Error('Each image must be under 32 MB.');const result=await uploadMedia(f,'image');text.value=multiple?[text.value.trim(),result.url].filter(Boolean).join('\n'):result.url;}
   status.textContent='Upload complete. Save the record to publish the image.';
  }catch(err){status.textContent=err.message;}finally{file.disabled=false;file.value='';show();}
 };
 wrap.append(file,preview,status,text);form.append(wrap);show();
}
function slideEditor(form,data) {
 const group=el('fieldset',undefined,'highlight-editor');group.append(el('legend','Banner slides'));
 const rows=el('div',undefined,'slide-rows');
 function add(slide={type:'image',src:'',alt:''}) {
  if(rows.children.length>=12)return;
  const row=el('div',undefined,'slide-row');
  const type=el('select');type.setAttribute('aria-label','Slide media type');for(const value of ['image','video']){const opt=el('option',value==='image'?'Image':'Video');opt.value=value;type.append(opt);}type.value=slide.type;
  const file=el('input');file.type='file';file.setAttribute('aria-label','Upload slide media');
  const src=el('input');src.placeholder='/media/...';src.value=slide.src||'';src.setAttribute('aria-label','Media path');
  const alt=el('input');alt.placeholder='Image description';alt.value=slide.alt||'';alt.required=true;alt.maxLength=200;alt.setAttribute('aria-label','Slide description');
  const preview=el('div',undefined,'slide-preview');const status=el('p','Choose media to upload.','muted');
  function show(){preview.replaceChildren();if(!src.value)return;const media=el(type.value==='video'?'video':'img');media.src=src.value.replace(/^\/uploads\//,'/media/');if(type.value==='video'){media.controls=true;media.playsInline=true;}else media.alt=alt.value||'Slide preview';preview.append(media);}
  function update(){file.accept=type.value==='video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp';show();}type.onchange=()=>{src.value='';update();};src.oninput=show;
  file.onchange=async()=>{const f=file.files[0];if(!f)return;file.disabled=true;status.textContent='Uploading…';try{const result=await uploadMedia(f,type.value);src.value=result.url;status.textContent='Uploaded. Save settings to publish.';show();}catch(err){status.textContent=err.message;}finally{file.disabled=false;file.value='';}};
  const remove=el('button','Delete banner','danger');remove.type='button';remove.onclick=()=>{if(confirm('Delete this banner slide? Save settings to publish the change.'))row.remove();};
  row.append(type,file,src,alt,preview,status,remove);row.readSlide=()=>({type:type.value,src:src.value.trim(),alt:alt.value.trim()});update();rows.append(row);
 }
 const initial=data.heroSlides?.length?data.heroSlides:data.heroVideo?[{type:'video',src:data.heroVideo,alt:data.heroAlt}]:data.heroImage?[{type:'image',src:data.heroImage,alt:data.heroAlt}]:[];
 initial.forEach(add);const button=el('button','Add banner slide');button.type='button';button.onclick=()=>add();group.append(rows,button);form.append(group);
 const interval=field(form,'Auto swipe interval (seconds)','heroInterval',data.heroInterval||5,'number');interval.min='2';interval.max='30';interval.step='1';
 form.readSlides=()=>Array.from(rows.children).map(row=>row.readSlide());
}
function seoEditor(form,data={},prefix='seo',title='Search engine settings',withFaq=true,template=false){
 const group=el('fieldset',undefined,'highlight-editor');group.append(el('legend',title));
 group.append(el('p',template?'Use {{name}}, {{price}}, {{category}}, {{brand}} and {{description}}. Values are filled from each page.':'Leave fields blank to use the shared template or page defaults.','muted'));
 for(const [key,label] of [['Title','SEO title'],['Description','Meta description'],['H1','Page H1']]){
  const input=field(group,label,prefix+key,data[key[0].toLowerCase()+key.slice(1)]||'','text',false);
  input.maxLength=key==='Description'?320:160;
 }
 if(withFaq)faqEditor(group,data.faqs||[],prefix);
 if(!template){const label=el('label','Hide this page from search engines');const check=el('input');check.type='checkbox';check.name=prefix+'NoIndex';check.checked=!!data.noIndex;label.append(check);group.append(label);}
 form.append(group);
}
function readSeo(values,prefix='seo',form){return {faqs:readFaqs(form,prefix),title:values[prefix+'Title']||'',description:values[prefix+'Description']||'',h1:values[prefix+'H1']||'',noIndex:values[prefix+'NoIndex']==='on'};}
function faqEditor(group,initial,prefix){
 const section=el('fieldset',undefined,'highlight-editor');section.dataset.faqPrefix=prefix;section.append(el('legend','FAQ questions and answers'),el('p','Questions and answers appear on the page and in its structured data.','muted'));
 const rows=el('div',undefined,'highlight-rows');
 function add(item={}){if(rows.children.length>=12)return;const row=el('div',undefined,'faq-row');const q=el('input');q.placeholder='Question';q.value=item.question||'';q.maxLength=200;q.required=true;q.dataset.faqField='question';q.setAttribute('aria-label','FAQ question');const a=el('textarea');a.placeholder='Answer';a.value=item.answer||'';a.maxLength=1200;a.required=true;a.dataset.faqField='answer';a.setAttribute('aria-label','FAQ answer');const remove=el('button','Remove FAQ','danger');remove.type='button';remove.onclick=()=>row.remove();row.append(q,a,remove);rows.append(row);}
 initial.forEach(add);const button=el('button','Add FAQ');button.type='button';button.onclick=()=>add();section.append(rows,button);group.append(section);
}
function readFaqs(form,prefix){const section=form.querySelector('[data-faq-prefix="'+prefix+'"]');return section?Array.from(section.querySelectorAll('.faq-row')).map(row=>({question:row.querySelector('[data-faq-field=question]').value.trim(),answer:row.querySelector('[data-faq-field=answer]').value.trim()})):[];}
function siteSeoEditor(form,data={}){
 const input=field(form,'Canonical site URL','seoSiteUrl',data.siteUrl||'','url',false);input.placeholder='https://hotframe-seven.vercel.app';
 seoEditor(form,data.home,'seoHome','Homepage SEO');
 seoEditor(form,data.frames,'seoFrames','Frames listing SEO');
 seoEditor(form,data.stories,'seoStories','Stories listing SEO');
 for(const [kind,label] of [['frame','Frame detail template'],['story','Story detail template'],['page','Information page template']]){
  seoEditor(form,data.templates?.[kind],'seoTemplate'+kind,label,true,true);
 }
}

function sectionEditor(form,initial=[]) {
 const group=el('fieldset',undefined,'highlight-editor');group.append(el('legend','Page sections'));
 const rows=el('div',undefined,'highlight-rows');
 function add(section={title:'',text:''}) {
  if(rows.children.length>=30)return;
  const row=el('div',undefined,'page-section');
  const title=el('input');title.placeholder='Section title';title.value=section.title||'';title.required=true;title.maxLength=120;title.dataset.section='title';
  const text=el('textarea');text.placeholder='Section text';text.value=section.text||'';text.required=true;text.maxLength=3000;text.dataset.section='text';
  const remove=el('button','Remove','danger');remove.type='button';remove.onclick=()=>row.remove();row.append(title,text,remove);rows.append(row);
 }
 initial.forEach(add);const button=el('button','Add section');button.type='button';button.onclick=()=>add();group.append(rows,button);form.append(group);
 form.readSections=()=>Array.from(rows.children).map(row=>({title:row.querySelector('[data-section=title]').value.trim(),text:row.querySelector('[data-section=text]').value.trim()}));
}
function highlightEditor(form, initial=[]) {
 const group=el('fieldset',undefined,'highlight-editor');group.append(el('legend','Product highlights'));
 const rows=el('div',undefined,'highlight-rows');
 const suggestions=['Material','Frame size','Finish','Mounting','Package contents','Type'];
 const list=el('datalist');list.id='highlight-names-'+crypto.randomUUID();for(const name of suggestions){const option=el('option');option.value=name;list.append(option);}group.append(list);
 function add(item) {
  if(rows.children.length>=30)return;
  if(!item){const used=new Set(Array.from(rows.querySelectorAll('[data-highlight=label]')).map(input=>input.value.toLowerCase()));item={label:suggestions.find(name=>!used.has(name.toLowerCase()))||'',value:''};}
  const row=el('div',undefined,'highlight-row');
  const label=el('input');label.placeholder='Highlight name';label.setAttribute('list',list.id);label.setAttribute('aria-label','Highlight name');label.value=item.label||'';label.required=true;label.maxLength=80;label.dataset.highlight='label';
  const value=el('input');value.placeholder='Enter value';value.setAttribute('aria-label','Highlight value');value.value=item.value||'';value.required=true;value.maxLength=300;value.dataset.highlight='value';
  const remove=el('button','Remove','danger');remove.type='button';remove.onclick=()=>row.remove();row.append(label,value,remove);rows.append(row);
 }
 initial.forEach(add);const button=el('button','Add product highlight');button.type='button';button.onclick=()=>add();group.append(rows,button);form.append(group);
}
function readHighlights(form){return Array.from(form.querySelectorAll('.highlight-row')).map(row=>({label:row.querySelector('[data-highlight="label"]').value.trim(),value:row.querySelector('[data-highlight="value"]').value.trim()}));}
async function deleteRecord(record){const name=collection;if(!confirm('Delete '+(record.model||record.title||'this record')+' permanently?'))return;try{await api('records/'+name+'/'+record.id,{method:'DELETE'});await load(name);notice('Deleted.');}catch(err){notice(err.message);}}

async function showCustomer(record){
 const editor=$('editor');
 const loading=el('p','Loading customer details…','muted');editor.append(loading);
 try{
  const user=await api('records/users/'+encodeURIComponent(record.id));
  if(collection!=='users'||current?.id!==record.id)return;
  const profile=el('section',undefined,'customer-profile');
  const heading=el('div',undefined,'customer-profile-heading');
  const avatar=el('span',(user.name||'U').trim().charAt(0).toUpperCase(),'customer-avatar');
  avatar.setAttribute('aria-hidden','true');
  const identity=el('div');identity.append(el('h3',user.name||'Unnamed customer'),el('p',user.email||'Email not provided','muted'));
  heading.append(avatar,identity);profile.append(heading);
  const details=el('dl',undefined,'customer-details');
  for(const [label,value] of [['Full name',user.name],['Email',user.email],['Phone number',user.phone],['Address',user.address],['PIN code',user.pincode]]){
   const item=el('div',undefined,'customer-detail');item.append(el('dt',label),el('dd',value||'Not provided'));details.append(item);
  }
  profile.append(details,el('p','Customer details are read only. Customers can update them in My profile.','muted'));
  loading.replaceWith(profile);
 }catch(err){if(collection==='users'&&current?.id===record.id){loading.textContent=err.message;loading.setAttribute('role','alert');}}
}

function edit(record){current=record||null;renderList();const editor=$('editor');editor.replaceChildren(el('h2',collection==='users'?'Customer profile':collection==='settings'?'Site settings and banner':record?'Edit '+(record.model||record.title||record.id):'New '+collection.slice(0,-1)));const form=el('form');const data=record||{};
 if(collection==='users'){if(record)void showCustomer(record);return;}
 if(collection==='orders'){editor.append(el('pre',JSON.stringify(data,null,2)));const label=el('label','Order status');const select=el('select');select.name='status';for(const status of ['new','confirmed','shipped','cancelled']){const o=el('option',status);o.value=status;select.append(o);}select.value=data.status||'new';label.append(select);form.append(label);}
 if(collection==='frames'){field(form,'Frame name','model',data.model);frameCategoryField(form,data.category);const price=field(form,'Price (INR)','priceAmount',data.priceAmount||'', 'number');price.min='1';price.step='1';uploadField(form,'Main image',data.imageUrl);uploadField(form,'Additional images',data.imageUrls,true);highlightEditor(form,data.highlights||[]);}
 if(collection==='stories'){field(form,'Title','title',data.title);field(form,'Category','category',data.category);field(form,'Label','label',data.label);field(form,'Story content','body',data.body||'','textarea',false);uploadField(form,'Story image',data.imageUrl||'');}
 if(collection==='pages'){field(form,'Title','title',data.title);field(form,'Introduction','intro',data.intro,'textarea');sectionEditor(form,data.sections||[]);}
 if(collection==='settings'){field(form,'Brand name','brandName',data.brandName||'Hot Wheels Frames');field(form,'Footer description','footerDescription',data.footerDescription||'Explore and order car frames for your collection.','textarea');field(form,'Support email','supportEmail',data.supportEmail||'','email',false);uploadField(form,'Brand logo',data.logoUrl||'',false,'logoUrl');
 const defaults={"quickTitle":"Your quick look","quickDescription":"A few standout frames to get your search rolling.","priceTitle":"Search Carframe By Price","storyEyebrow":"FROM THE GARAGE","storyTitle":"Stories & inspiration","storyDescription":"Good cars have stories. Here are a few worth a look."};for(const [key,value] of Object.entries(defaults))field(form,({quickTitle:'Quick look heading',quickDescription:'Quick look description',priceTitle:'Price section heading',storyEyebrow:'Stories eyebrow',storyTitle:'Stories heading',storyDescription:'Stories description'})[key],key,data.homeCopy?.[key]||value);slideEditor(form,data);}
 if(['stories','pages'].includes(collection))seoEditor(form,data.seo,'seo','Page SEO overrides',false);
 if(collection==='settings')siteSeoEditor(form,data.seo);
 if(['frames','stories','pages'].includes(collection)){const label=el('label','Published');const check=el('input');check.type='checkbox';check.name='published';check.checked=data.published??true;label.append(check);form.append(label);}
 const actions=el('div',undefined,'actions');const save=el('button','Save');save.type='submit';actions.append(save);if(record&&['frames','stories'].includes(collection)){const del=el('button','Delete '+(collection==='frames'?'frame':'story'),'danger');del.type='button';del.onclick=()=>deleteRecord(record);actions.append(del);}form.append(actions);editor.append(form);
 form.onsubmit=async e=>{e.preventDefault();try{const values=Object.fromEntries(new FormData(form));if(['stories','pages'].includes(collection))values.seo=readSeo(values,'seo',form);if(collection==='frames')values.seo=data.seo||{};if(collection==='settings')values.seo={siteUrl:values.seoSiteUrl||'',home:readSeo(values,'seoHome',form),frames:readSeo(values,'seoFrames',form),stories:readSeo(values,'seoStories',form),templates:Object.fromEntries(['frame','story','page'].map(kind=>[kind,readSeo(values,'seoTemplate'+kind,form)]))};if(collection==='frames'){values.priceAmount=Number(values.priceAmount);values.imageUrls=(values.imageUrls||'').split('\n').map(x=>x.trim()).filter(Boolean);values.imageUrl=values.imageUrl||'';values.highlights=readHighlights(form);}if(collection==='pages')values.sections=form.readSections();if(collection==='settings'){values.homeCopy=Object.fromEntries(['quickTitle','quickDescription','priceTitle','storyEyebrow','storyTitle','storyDescription'].map(key=>[key,values[key]]));values.heroSlides=form.readSlides();values.heroInterval=Number(values.heroInterval);values.heroImage='';values.heroVideo='';}if(['frames','stories','pages'].includes(collection))values.published=form.elements.published.checked;const id=record?.id||(collection==='settings'?'site':crypto.randomUUID());await api('records/'+collection+'/'+id,{method:'PUT',body:JSON.stringify(values)});await load(collection);notice('Saved.');}catch(err){notice(err.message);}};
}
$('new').onclick=()=>{edit(null);if(window.matchMedia('(max-width: 800px)').matches)$('editor').scrollIntoView({behavior:'smooth',block:'start'});};api('session').then(start).catch(stop);
