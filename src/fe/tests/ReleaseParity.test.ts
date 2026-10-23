import {it,expect} from 'vitest';
import {createPrototype} from '../src/preview/prototype';
import {cleanLearningExplanations,importAnswerNote} from '../src/shared/api/api';
it('keeps import provenance out of all explanation views without changing source snapshots',()=>{
 const original={questions:[{correct:1,choices:['a','b','c','d'],explanation:'Một byte bằng 8 bit. '+importAnswerNote}]};const clean=cleanLearningExplanations(original);expect(clean.questions[0].explanation).toBe('Một byte bằng 8 bit.');expect(original.questions[0].explanation).toContain(importAnswerNote);expect(clean.questions[0].choices).toEqual(original.questions[0].choices);
});
it('preview shares the knowledge author/review workflow and lesson assignment contract',async()=>{
 const p=createPrototype();p.role('ADMIN');const before=await p.request('/knowledge-workspace');expect(before.rights.structure).toBe(true);
 const chapter=await p.request('/curriculum-chapters','POST',{title:'Chủ đề kiểm tra',position:9});
 const lesson=await p.request('/curriculum-lessons','POST',{title:'Bài kiểm tra',chapterId:chapter.id,position:9,units:['Đơn vị thử'],sections:[{title:'Phần thử',position:1}]});
 const teacher=p.role('TEACHER');p.role('ADMIN');await p.request(`/curriculum-lessons/${lesson.id}/editors`,'PUT',{userId:teacher.id,assigned:true});p.role('TEACHER');
 const workspace=await p.request('/knowledge-workspace');expect(workspace.editableLessons).toContain(lesson.id);expect(workspace.rights.structure).toBe(false);
 const source=await p.request('/knowledge','POST',{title:'Nguồn thử',lessonId:lesson.id,version:'1',series:'Thử',publisher:'Thử'});
 await p.request(`/knowledge/${source.id}/pages`,'PUT',{revision:1,pages:[{page:1,printedPage:13,content:'Nội dung đã kiểm tra.'}]});
 await p.request(`/knowledge/${source.id}/submit`,'POST',{});
 await expect(p.request(`/knowledge/${source.id}/publish`,'POST',{})).rejects.toThrow('quyền duyệt');
 p.role('ADMIN');await p.request(`/knowledge/${source.id}/publish`,'POST',{});expect((await p.request(`/knowledge/${source.id}`)).status).toBe('PUBLISHED');
});
