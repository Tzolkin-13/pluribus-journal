import { NextRequest,NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-auth";
import { rejectCrossOrigin } from "@/lib/admin-security";
import { GitHubApiError, libraryWriteErrorMessage, toLibraryWriteHttpStatus } from "@/lib/github-api-error";
import { getLibraryRef, githubContentsUrl, isSafeLibraryRecordPath } from "@/lib/library-config";
export const runtime="nodejs";
const OWNER="Tzolkin-13",REPO="pluribus-journal";
function headers(token:string):HeadersInit{return{Accept:"application/vnd.github+json",Authorization:`Bearer ${token}`,"X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json"};}
async function gh<T>(url:string,token:string,init?:RequestInit):Promise<T>{const r=await fetch(url,{...init,headers:{...headers(token),...(init?.headers??{})},cache:"no-store"});if(!r.ok)throw new GitHubApiError(r.status);return r.json() as Promise<T>;}
export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!isAdminRequest(request))return NextResponse.json({error:"Yetkisiz."},{status:401});
 try{
  const {id}=await params;
  if(!/^PJ-[A-Z0-9-]{3,100}$/.test(id))return NextResponse.json({error:"Geçersiz kayıt kimliği."},{status:400});
  const ref=getLibraryRef();
  const catalogResponse=await fetch(githubContentsUrl("library/catalog.json",ref),{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},cache:"no-store"});
  if(!catalogResponse.ok)return NextResponse.json({error:"Library kataloğu alınamadı."},{status:502});
  const catalogFile=await catalogResponse.json() as {content?:string;encoding?:string};
  if(!catalogFile.content||catalogFile.encoding!=="base64")return NextResponse.json({error:"Katalog okunamadı."},{status:502});
  const catalog=JSON.parse(Buffer.from(catalogFile.content.replace(/\n/g,""),"base64").toString("utf8"));
  const record=catalog.library?.records?.find((item:{id:string})=>item.id===id);
  if(!record)return NextResponse.json({error:"Kayıt bulunamadı."},{status:404});
  if(!isSafeLibraryRecordPath(record.path))return NextResponse.json({error:"Kayıt dosya yolu geçersiz."},{status:422});
  const recordResponse=await fetch(githubContentsUrl(record.path,ref),{headers:{Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},cache:"no-store"});
  if(!recordResponse.ok)return NextResponse.json({error:"Kayıt içeriği alınamadı."},{status:502});
  const recordFile=await recordResponse.json() as {content?:string;encoding?:string;html_url?:string};
  if(!recordFile.content||recordFile.encoding!=="base64")return NextResponse.json({error:"Kayıt içeriği okunamadı."},{status:502});
  const content=Buffer.from(recordFile.content.replace(/\n/g,""),"base64").toString("utf8");
  return NextResponse.json({record,content,source:recordFile.html_url??null,ref});
 }catch(error){return NextResponse.json({error:error instanceof Error&&error.message.includes("LIBRARY_GITHUB_REF")?"Library Git ref yapılandırması geçersiz.":"Library kaydı çözümlenemedi."},{status:502});}
}
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(rejectCrossOrigin(request))return NextResponse.json({error:"Origin doğrulanamadı."},{status:403});
 if(!isAdminRequest(request))return NextResponse.json({error:"Yetkisiz."},{status:401});
 const token=process.env.GITHUB_CONTENTS_TOKEN;if(!token)return NextResponse.json({error:"GitHub token yapılandırılmamış."},{status:503});
 const {id}=await params;let body:Record<string,unknown>;try{body=await request.json() as Record<string,unknown>;}catch{return NextResponse.json({error:"Geçersiz JSON."},{status:400});}
 const nextStatus=typeof body.status==="string"?body.status:"";
 try{
  const ref=getLibraryRef(),base=`https://api.github.com/repos/${OWNER}/${REPO}`,branch=await gh<{object:{sha:string}}>(`${base}/git/ref/heads/${encodeURIComponent(ref).replace(/%2F/g,"/")}`,token),head=await gh<{tree:{sha:string}}>(`${base}/git/commits/${branch.object.sha}`,token),file=await gh<{content:string}>(githubContentsUrl("library/catalog.json",ref),token),catalog=JSON.parse(Buffer.from(file.content.replace(/\n/g,""),"base64").toString("utf8")),lib=catalog.library,record=lib.records.find((item:{id:string})=>item.id===id);
  if(!record)return NextResponse.json({error:"Kayıt bulunamadı."},{status:404});
  if(!isSafeLibraryRecordPath(record.path))return NextResponse.json({error:"Kayıt dosya yolu geçersiz."},{status:422});
  const allowed=lib.workflow.status_transitions[record.status] as string[]|undefined;
  if(!allowed||!allowed.includes(nextStatus))return NextResponse.json({error:"Bu durum geçişine izin verilmiyor."},{status:409});
  const recordFile=await gh<{content:string;sha:string}>(githubContentsUrl(record.path,ref),token),markdown=Buffer.from(recordFile.content.replace(/\n/g,""),"base64").toString("utf8");
  const updatedMarkdown=markdown.replace(/(^- \*\*Status:\*\* ).+$/m,`$1${nextStatus}`).replace(/(^- \*\*Updated:\*\* ).+$/m,`$1${new Date().toISOString().slice(0,10)}`);
  record.status=nextStatus;record.updated=new Date().toISOString().slice(0,10);
  const blobRecord=await gh<{sha:string}>(`${base}/git/blobs`,token,{method:"POST",body:JSON.stringify({content:updatedMarkdown,encoding:"utf-8"})}),blobCatalog=await gh<{sha:string}>(`${base}/git/blobs`,token,{method:"POST",body:JSON.stringify({content:Buffer.from(JSON.stringify(catalog,null,2)+"\n").toString("base64"),encoding:"base64"})});
  const tree=await gh<{sha:string}>(`${base}/git/trees`,token,{method:"POST",body:JSON.stringify({base_tree:head.tree.sha,tree:[{path:record.path,mode:"100644",type:"blob",sha:blobRecord.sha},{path:"library/catalog.json",mode:"100644",type:"blob",sha:blobCatalog.sha}]})}),commit=await gh<{sha:string}>(`${base}/git/commits`,token,{method:"POST",body:JSON.stringify({message:`Update Library record ${id}: ${nextStatus}`,tree:tree.sha,parents:[branch.object.sha]})});
  await gh(`${base}/git/refs/heads/${encodeURIComponent(ref).replace(/%2F/g,"/")}`,token,{method:"PATCH",body:JSON.stringify({sha:commit.sha,force:false})});
  return NextResponse.json({ok:true,record,commit:commit.sha});
 }catch(error){const status=toLibraryWriteHttpStatus(error);return NextResponse.json({error:libraryWriteErrorMessage(status)},{status});}
}
