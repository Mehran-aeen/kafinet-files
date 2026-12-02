(()=>{
const $=id=>document.getElementById(id),input=$("fileInput"),drop=$("dropzone"),queue=$("queue"),list=$("fileList"),notice=$("notice");
let selected=[];
const size=n=>n<1048576?(n/1024).toFixed(0)+" KB":(n/1048576).toFixed(2)+" MB";
const digits=s=>s.replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));
function msg(t,c=""){notice.textContent=t;notice.className="notice "+c}
function add(fs){for(const f of Array.from(fs||[])){if(f.size>50*1024*1024){msg("حجم فایل «"+f.name+"» بیشتر از ۵۰ مگابایت است.","error");continue}if(!selected.some(x=>x.name===f.name&&x.size===f.size&&x.lastModified===f.lastModified))selected.push(f)}render()}
function render(){queue.hidden=!selected.length;list.innerHTML="";selected.forEach((f,i)=>{const r=document.createElement("div");r.className="file-row";r.innerHTML='<div class="file-type">▤</div><div class="file-meta"><b></b><small></small><div class="progress-wrap"><div class="progress-bar"></div></div></div><span class="percent">آماده</span>';r.querySelector("b").textContent=f.name;r.querySelector("small").textContent=size(f.size);r.dataset.index=i;list.appendChild(r)})}
function send(f,row){
return new Promise((ok,no)=>{
const c=window.APP_CONFIG||{};
if(!c.SUPABASE_ANON_KEY||c.SUPABASE_ANON_KEY.includes("PASTE_"))return no(Error("تنظیمات اتصال سایت کامل نیست."));
const clean=f.name.replace(/[^\p{L}\p{N}._-]/gu,"_").slice(0,140);
const path="incoming/"+Date.now()+"-"+Math.random().toString(36).slice(2,8)+"-"+clean;
const x=new XMLHttpRequest();
x.open("POST",c.SUPABASE_URL+"/storage/v1/object/"+encodeURIComponent(c.STORAGE_BUCKET)+"/"+path.split("/").map(encodeURIComponent).join("/"));
x.setRequestHeader("apikey",c.SUPABASE_ANON_KEY);x.setRequestHeader("Authorization","Bearer "+c.SUPABASE_ANON_KEY);x.setRequestHeader("Content-Type",f.type||"application/octet-stream");
x.upload.onprogress=e=>{if(e.lengthComputable){const p=Math.round(e.loaded/e.total*100);row.querySelector(".progress-bar").style.width=p+"%";row.querySelector(".percent").textContent=p+"%"}};
x.onload=async()=>{
if(x.status<200||x.status>=300){let m="خطا در بارگذاری فایل";try{m=JSON.parse(x.responseText).message||m}catch{}return no(Error(m))}
try{
const payload={full_name:$("customerName").value.trim(),phone:digits($("customerPhone").value.trim()),file_name:f.name,file_path:path,file_size:f.size,mime_type:f.type||"application/octet-stream"};
const response=await fetch(c.SUPABASE_URL+"/rest/v1/upload",{method:"POST",headers:{apikey:c.SUPABASE_ANON_KEY,Authorization:"Bearer "+c.SUPABASE_ANON_KEY,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(payload)});
if(!response.ok){let detail="ثبت اطلاعات فایل ناموفق بود.";try{const e=await response.json();detail=e.message||e.details||detail}catch{}throw Error(detail)}
row.querySelector(".percent").textContent="ارسال شد";ok(path)
}catch(e){row.querySelector(".percent").textContent="ثبت ناموفق";no(e)}
};
x.onerror=()=>no(Error("ارتباط با سرور برقرار نشد."));x.send(f)
})
}
$("chooseBtn").onclick=()=>input.click();
input.onchange=()=>{add(input.files);input.value=""};
$("clearBtn").onclick=()=>{selected=[];render();msg("فهرست فایل‌ها پاک شد.")};
["dragenter","dragover"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.add("dragover")}));
["dragleave","drop"].forEach(t=>drop.addEventListener(t,e=>{e.preventDefault();drop.classList.remove("dragover")}));
drop.addEventListener("drop",e=>add(e.dataTransfer.files));
$("uploadBtn").onclick=async()=>{
if(!selected.length)return;
const name=$("customerName").value.trim(),phone=digits($("customerPhone").value.trim()).replace(/[\s-]/g,"");
if(name.length<2){msg("لطفاً نام و نام خانوادگی را وارد کن.","error");$("customerName").focus();return}
if(!/^0?\d{10,12}$/.test(phone)){msg("لطفاً شماره تماس معتبر وارد کن.","error");$("customerPhone").focus();return}
const b=$("uploadBtn"),fs=[...selected],rs=[...list.querySelectorAll(".file-row")];b.disabled=true;b.textContent="در حال بارگذاری...";
let done=0,failed=0;
for(let i=0;i<fs.length;i++){try{await send(fs[i],rs[i]);done++}catch(e){failed++;rs[i].querySelector(".percent").textContent="ناموفق";msg(fs[i].name+": "+e.message,"error")}}
b.disabled=false;b.textContent="شروع بارگذاری ←";
if(failed===0){msg(done+" فایل با موفقیت ارسال و ثبت شد. ممنون از اعتمادت!","success");selected=[];render()}
else msg(done+" فایل از "+fs.length+" فایل ثبت شد؛ "+failed+" مورد ناموفق بود. لطفاً دوباره بررسی کن.","error")
}
})();