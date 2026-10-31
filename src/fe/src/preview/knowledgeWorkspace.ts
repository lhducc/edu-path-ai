import type { Row, User } from "../shared/api/api";

// Preview uses the same workspace contract with synthetic, tab-local records only.
export function knowledgeWorkspaceRequest(data:Row, actor:User, scope:{subject:string;grade:number}, path:string, method:string, v:Row, id:()=>string): any {
 const has=(role:string)=>actor.assignments.some(a=>a.role===role&&(role==='ADMIN'||a.subject===scope.subject)&&(!a.grade||a.grade===scope.grade));
 const admin=has('ADMIN'),head=has('SUBJECT_HEAD'),teacher=has('TEACHER');
 if(!admin&&!head&&!teacher)throw Error('Bạn không có quyền truy cập học liệu.');
 const state=data.knowledgeWorkspace ||= {chapters:[],sections:[],links:[],editors:[],grants:[]};
 const scoped=(r:Row)=>(r.subject||"TIN6")===scope.subject&&(r.grade||6)===scope.grade;
 // Materialize only curriculum labels already in preview data; never fetch real sources.
 for(const lesson of data.lessons.filter(scoped)){
   let chapter=state.chapters.find((c:Row)=>scoped(c)&&c.title===lesson.chapter);
   if(!chapter){chapter={id:id(),title:lesson.chapter||'Chủ đề',subject:scope.subject,grade:scope.grade,position:state.chapters.length+1};state.chapters.push(chapter)}
   lesson.chapter_id ||= chapter.id;
 }
 const grant=state.grants.find((g:Row)=>scoped(g)&&g.userId===actor.id)||{};
 const editable=(lesson:string)=>admin||head||grant.edit||state.editors.some((e:Row)=>e.lesson_id===lesson&&e.user_id===actor.id);
 const review=admin||head||grant.review;
 const lessons=data.lessons.filter(scoped);
 const sources=data.knowledge.filter((s:Row)=>(s.subject||'TIN6')===scope.subject&&(s.grade||6)===scope.grade);
 for(const source of sources){source.revision ||= 1;source.chunks ||= [];source.shared ||= false;source.lesson_id ||= source.chunks[0]?.lesson_id||'';source.source_revision ||= 1;}
 const find=(rows:Row[],key:string)=>{const r=rows.find(x=>x.id===key);if(!r)throw Error('Không tìm thấy nội dung trong phạm vi đã chọn.');return r};
 if(path==='/knowledge-workspace')return structuredClone({rights:{view:true,edit:head||grant.edit,review,structure:admin,manage:admin||head},chapters:state.chapters.filter(scoped),lessons,sections:state.sections.filter((s:Row)=>lessons.some((l:Row)=>l.id===s.lesson_id)),sources,sectionPages:state.links.filter((p:Row)=>sources.some((s:Row)=>s.id===p.version_id)).map((p:Row)=>({...p,status:sources.find((s:Row)=>s.id===p.version_id)?.status})),editors:state.editors,editableLessons:lessons.filter((l:Row)=>editable(l.id)).map((l:Row)=>l.id),canEditShared:admin||head||grant.edit,people:data.users.filter((u:Row)=>u.roles?.some((r:string)=>['TEACHER','SUBJECT_HEAD'].includes(r))).map((u:Row)=>({id:u.id,name:u.name,can_edit:state.grants.some((g:Row)=>scoped(g)&&g.userId===u.id&&g.edit),can_review:state.grants.some((g:Row)=>scoped(g)&&g.userId===u.id&&g.review)}))});
 const parts=path.split('/').filter(Boolean);
 if(parts[0]==='knowledge-permissions'){if(!admin)throw Error('Chỉ quản trị trường được cấp quyền.');state.grants=state.grants.filter((g:Row)=>!(scoped(g)&&g.userId===v.userId));state.grants.push({...v,subject:scope.subject,grade:scope.grade});return {}}
 if(parts[0]==='curriculum-chapters'){
  if(!admin)throw Error('Chỉ quản trị trường được sửa khung chương trình.');if(!v.title?.trim()||v.position<1)throw Error('Kiểm tra tên và thứ tự chủ đề.');
  const chapter=parts[1]?find(state.chapters.filter(scoped),parts[1]):{id:id(),subject:scope.subject,grade:scope.grade};Object.assign(chapter,v);if(!parts[1])state.chapters.push(chapter);return {id:chapter.id};
 }
 if(parts[0]==='curriculum-lessons' && parts[2]==='editors'){
  if(!admin&&!head)throw Error('Bạn không có quyền phân công.');const lesson=find(lessons,parts[1]);find(data.users,v.userId);state.editors=state.editors.filter((e:Row)=>!(e.lesson_id===lesson.id&&e.user_id===v.userId));if(v.assigned)state.editors.push({lesson_id:lesson.id,user_id:v.userId});return {};
 }
 if(parts[0]==='curriculum-lessons'){
  if(!admin)throw Error('Chỉ quản trị trường được sửa khung chương trình.');const chapter=find(state.chapters.filter(scoped),v.chapterId);if(!v.title?.trim()||v.position<1)throw Error('Kiểm tra tên và thứ tự bài.');
  const lesson=parts[1]?find(lessons,parts[1]):{id:id(),subject:scope.subject,grade:scope.grade};Object.assign(lesson,{title:v.title,position:v.position,chapter:chapter.title,chapter_id:chapter.id});if(!parts[1]){data.lessons.push(lesson);for(const title of v.units||[])data.units.push({id:id(),lesson_id:lesson.id,title})}
  const old=state.sections.filter((s:Row)=>s.lesson_id===lesson.id);const next=(v.sections||[]).map((s:Row,i:number)=>({...s,id:s.id||id(),lesson_id:lesson.id,position:i+1,source_revision:old.find((p:Row)=>p.id===s.id)?.source_revision||1}));
  if(old.some((s:Row)=>!next.some((n:Row)=>n.id===s.id)&&state.links.some((p:Row)=>p.section_id===s.id)))throw Error('Phần học đang gắn nguồn; giữ lại để bảo toàn dữ liệu.');state.sections=state.sections.filter((s:Row)=>s.lesson_id!==lesson.id).concat(next);return {id:lesson.id};
 }
 if(parts[0]==='lesson-sections'){
  const section=find(state.sections,parts[1]);find(lessons,section.lesson_id);
  if(parts[2]==='editors'){if(!admin&&!head)throw Error('Bạn không có quyền phân công.');return {}}
  if(!editable(section.lesson_id))throw Error('Bạn chưa được phân công biên soạn bài này.');if(v.revision!==section.source_revision)throw Error('Phần học đã thay đổi; mở lại để đối chiếu.');state.links=state.links.filter((p:Row)=>p.section_id!==section.id);for(const p of v.pages||[]){find(sources,p.versionId);state.links.push({section_id:section.id,version_id:p.versionId,page:p.page,printed_page:p.printedPage,title:find(sources,p.versionId).title,imageUrl:find(sources,p.versionId).imageUrl,originalUrl:find(sources,p.versionId).originalUrl})};section.source_revision++;return {};
 }
 if(parts[0]==='knowledge-lesson-editors'||parts[0]==='lesson-editors'){
  if(!admin&&!head)throw Error('Bạn không có quyền phân công.');const lesson=find(lessons,parts[1]||v.lessonId);state.editors=state.editors.filter((e:Row)=>e.lesson_id!==lesson.id);for(const userId of v.userIds||[])state.editors.push({lesson_id:lesson.id,user_id:userId});return {};
 }
 if(parts[0]==='knowledge'){
  if(parts.length===1){if(method!=='POST')return sources;if(!editable(v.lessonId)&&!((admin||head||grant.edit)&&v.shared==='true'))throw Error('Bạn chưa được phân công biên soạn.');if(v.lessonId)find(lessons,v.lessonId);const source={id:id(),title:v.title,publisher:v.publisher,book_series:v.series,version_label:v.version,subject:scope.subject,grade:scope.grade,lesson_id:v.lessonId||'',shared:v.shared==='true',filename:v.file?.name||'',status:'DRAFT',revision:1,chunks:[],history:[],originalUrl:v.file instanceof Blob ? URL.createObjectURL(v.file) : ''};data.knowledge.push(source);return {id:source.id}}
  const source=find(sources,parts[1]);if(method==='GET'){if(parts[2]==='pages')return [...new Set<number>(source.chunks.map((c:Row)=>c.page))].map(page=>({version_id:source.id,page,printed_page:source.chunks.find((c:Row)=>c.page===page)?.printed_page,preview:true,imageUrl:source.imageUrl,originalUrl:source.originalUrl}));return structuredClone(source)}
  if(['publish','reject','archive'].includes(parts[2])){if(!review)throw Error('Bạn không có quyền duyệt.')}else if(!editable(source.lesson_id))throw Error('Bạn chưa được phân công biên soạn.');
  if(parts.length===2){if(!['DRAFT','READY_FOR_REVIEW','PROCESSING_FAILED'].includes(source.status))throw Error('Tạo phiên bản mới trước khi sửa nguồn đã xuất bản.');Object.assign(source,{title:v.title,publisher:v.publisher,book_series:v.series,version_label:v.version});source.revision++;return {}}
  const action=parts[2];
  if(action==='revision'){if(source.status!=='PUBLISHED')throw Error('Chỉ tạo phiên bản mới từ nguồn đã xuất bản.');const next={...structuredClone(source),id:id(),document_id:source.document_id||source.id,status:'DRAFT',revision:1,history:[]};data.knowledge.push(next);return {id:next.id}}

  if(action==='extract-text')throw Error('Không có bản trích xuất chữ cho tài liệu này. Hãy nhập nội dung đã đối chiếu.');
  if(action==='pages'){if(!['DRAFT','READY_FOR_REVIEW','PROCESSING_FAILED'].includes(source.status))throw Error('Nguồn không còn ở trạng thái biên soạn.');if(v.revision!==source.revision)throw Error('Nguồn đã thay đổi.');source.chunks=v.pages.map((p:Row)=>({id:id(),page:p.page,printed_page:p.printedPage,section_id:p.sectionId,lesson_id:source.lesson_id,content:p.content}));source.status='READY_FOR_REVIEW';source.revision++;return {}}
  const transition:Record<string,[string,string]>={submit:['READY_FOR_REVIEW','SUBMITTED'],publish:['SUBMITTED','PUBLISHED'],reject:['SUBMITTED','READY_FOR_REVIEW'],archive:['PUBLISHED','ARCHIVED']};const rule=transition[action];if(!rule||source.status!==rule[0])throw Error('Trạng thái tài liệu không hợp lệ.');if(action==='submit'&&!source.chunks.length)throw Error('Kiểm tra nội dung trước khi gửi duyệt.');if(action==='publish'){for(const old of sources){if(old.id!==source.id&&(old.document_id||old.id)===(source.document_id||source.id)&&old.status==='PUBLISHED')old.status='ARCHIVED'}}source.status=rule[1];source.history.push({action,actor:actor.name,created_at:new Date().toISOString()});return {};
 }
 throw Error('Thao tác học liệu chưa hợp lệ.');
}
