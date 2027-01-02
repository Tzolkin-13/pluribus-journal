import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { rejectCrossOrigin } from "@/lib/admin-security";
import { GitHubApiError, libraryWriteErrorMessage, toLibraryWriteHttpStatus } from "@/lib/github-api-error";
import { getLibraryRef, githubContentsUrl } from "@/lib/library-config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const OWNER="Tzolkin-13", REPO="pluribus-journal";
const DOMAIN_PATHS:Record<string,string>={"knowledge-core":"knowledge","research-lab":"research","intelligence-development":"capabilities","technology-lab":"technology","editorial-public-knowledge":"editorial"};
const DOMAIN_CODES:Record<string,string>={"knowledge-core":"KNO","research-lab":"RES","intelligence-development":"INT","technology-lab":"TEC","editorial-public-knowledge":"EDT"};
function headers(token:string):HeadersInit{return{Accept:"application/vnd.github+json",Authorization:`Bearer ${token}`,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"};}
async function gh<T>(url:string,token:string,init?:RequestInit):Promise<T>{const response=await fetch(url,{...init,headers:{...headers(token),...(init?.headers??{})},cache:"no-store"});if(!response.ok)throw new GitHubApiError(response.status);return response.json() as Promise<T>;}
export async function GET(request:NextRequest){
 if(!isAdminRequest(request))return NextResponse.json({error:"Yetkisiz."},{status:401});
 try{const ref=getLibraryRef();const response=await fetch(githubContentsUrl("library/catalog.json",ref),{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},cache:"no-store"});if(!response.ok)return NextResponse.json({error:"Library kataloğu GitHub'dan alınamadı."},{status:502});const file=await response.json() as {content?:string;encoding?:string;html_url?:string};if(!file.content||file.encoding!=="base64")return NextResponse.json({error:"Katalog dosyası okunamadı."},{status:502});const catalog=JSON.parse(Buffer.from(file.content.replace(/\n/g,""),"base64").toString("utf8"));return NextResponse.json({catalog:catalog.library,source:file.html_url??null});}
 catch{return NextResponse.json({error:"Library verisi çözümlenemedi."},{status:502});}
}
export async function POST(request:NextRequest){
 if(rejectCrossOrigin(request))return NextResponse.json({error:"Origin doğrulanamadı."},{status:403});
 if(!isAdminRequest(request))return NextResponse.json({error:"Yetkisiz."},{status:401});
 const token=process.env.GITHUB_CONTENTS_TOKEN;if(!token)return NextResponse.json({error:"GitHub token yapılandırılmamış."},{status:503});
 let body:Record<string,unknown>;try{body=await request.json() as Record<string,unknown>;}catch{return NextResponse.json({error:"Geçersiz JSON."},{status:400});}
 const title=typeof body.title==="string"?body.title.trim():"",titleTr=typeof body.title_tr==="string"?body.title_tr.trim():"",domain=typeof body.domain==="string"?body.domain:"",type=typeof body.record_type==="string"?body.record_type:"",collection=typeof body.collection==="string"?body.collection:"general",summary=typeof body.summary==="string"?body.summary.trim():"",content=typeof body.content==="string"?body.content.trim():"",owner=typeof body.owner==="string"?body.owner.trim():"",evidence=typeof body.evidence_label==="string"?body.evidence_label:"unknown";
 const slug=title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60);
 if(!title||title.length>180||!slug||!owner||owner.length>100||!summary||summary.length>1200||!content||content.length>50000)return NextResponse.json({error:"Başlık, sorumlu, özet ve içerik zorunlu; alan sınırlarını kontrol et."},{status:400});
 if(!DOMAIN_PATHS[domain]||!["knowledge-record","research-dossier","experiment-record","source-record","dataset","capability-record","technical-project","editorial-asset"].includes(type)||!["established","strong-evidence","active-debate","hypothesis","unknown"].includes(evidence))return NextResponse.json({error:"Gelişim alanı, kayıt türü veya kanıt etiketi geçersiz."},{status:400});
 const date=new Date().toISOString().slice(0,10),id=`PJ-${DOMAIN_CODES[domain]}-${date.replace(/-/g,"")}-${slug.slice(0,18).toUpperCase().replace(/-/g,"")}`,path=`library/${DOMAIN_PATHS[domain]}/${id.toLowerCase()}-${slug}.md`;
 const record={id,title,title_tr:titleTr||title,domain,collection,record_type:type,status:"inbox",languages:["tr"],summary,evidence_label:evidence,path,created:date,updated:date,owner,human_editor_approval_required:true};
 try{
  const ref=getLibraryRef();const base=`https://api.github.com/repos/${OWNER}/${REPO}`,branch=await gh<{object:{sha:string}}>(`${base}/git/ref/heads/${encodeURIComponent(ref).replace(/%2F/g,"/")}`,token),headCommit=await gh<{tree:{sha:string}}>(`${base}/git/commits/${branch.object.sha}`,token),file=await gh<{content:string}>(githubContentsUrl("library/catalog.json",ref),token),catalog=JSON.parse(Buffer.from(file.content.replace(/\n/g,""),"base64").toString("utf8")),lib=catalog.library;
  if(!lib.domains.some((x:{id:string})=>x.id===domain)||!lib.record_types.includes(type)||!lib.evidence_labels.includes(evidence))return NextResponse.json({error:"Katalog izin verilen değerlerle uyuşmuyor."},{status:409});
  if(lib.records.some((x:{id:string;path?:string})=>x.id===id||x.path===path))return NextResponse.json({error:"Benzer kayıt zaten mevcut; başlığı değiştir."},{status:409});
  lib.records.push(record);
  const recordText=`# ${title}\n\n- **Record ID:** ${id}\n- **Domain:** ${domain}\n- **Type:** ${type}\n- **Status:** inbox\n- **Owner:** ${owner}\n- **Created:** ${date}\n- **Updated:** ${date}\n- **Evidence label:** ${evidence}\n\n## Summary\n\n${summary}\n\n## Working notes\n\n${content}\n\n## Validation\n\nInternal work item only. Library inclusion does not establish factual validity or publication approval.\n`;
  const blobA=await gh<{sha:string}>(`${base}/git/blobs`,token,{method:"POST",body:JSON.stringify({content:recordText,encoding:"utf-8"})}),blobB=await gh<{sha:string}>(`${base}/git/blobs`,token,{method:"POST",body:JSON.stringify({content:Buffer.from(JSON.stringify(catalog,null,2)+"\n").toString("base64"),encoding:"base64"})});
  const tree=await gh<{sha:string}>(`${base}/git/trees`,token,{method:"POST",body:JSON.stringify({base_tree:headCommit.tree.sha,tree:[{path,mode:"100644",type:"blob",sha:blobA.sha},{path:"library/catalog.json",mode:"100644",type:"blob",sha:blobB.sha}]})});
  const commit=await gh<{sha:string}>(`${base}/git/commits`,token,{method:"POST",body:JSON.stringify({message:`Add Library record: ${id}`,tree:tree.sha,parents:[branch.object.sha]})});
  await gh(`${base}/git/refs/heads/${encodeURIComponent(ref).replace(/%2F/g,"/")}`,token,{method:"PATCH",body:JSON.stringify({sha:commit.sha,force:false})});
  return NextResponse.json({ok:true,record,commit:commit.sha},{status:201});
 }catch(error){const status=toLibraryWriteHttpStatus(error);return NextResponse.json({error:libraryWriteErrorMessage(status)},{status});}
}
