package app

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"edupath/internal/domain"
	"github.com/jackc/pgx/v5"
)

type Usage struct{ Input, Output int64 }
type Generator interface {
	Generate(context.Context, string, string, int) (string, Usage, error)
}
type Embedder interface {
	Embed(context.Context, string, bool) ([]float32, int64, error)
}
type DeepSeek struct {
	Key, Model string
	Client     *http.Client
}
type Gemini struct {
	Key, Model string
	Client     *http.Client
}

func post(ctx context.Context, client *http.Client, url, key string, payload, out any) error {
	req, err := http.NewRequestWithContext(ctx, "POST", url, bytes.NewReader(JSON(payload)))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	if strings.Contains(url, "generativelanguage.googleapis.com") {
		req.Header.Set("x-goog-api-key", key)
	} else {
		req.Header.Set("Authorization", "Bearer "+key)
	}
	res, err := client.Do(req)
	if err != nil {
		return err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		io.Copy(io.Discard, io.LimitReader(res.Body, 4096))
		return fmt.Errorf("AI provider returned status %d", res.StatusCode)
	}
	return json.NewDecoder(io.LimitReader(res.Body, 2<<20)).Decode(out)
}
func (d DeepSeek) Generate(ctx context.Context, system, input string, max int) (string, Usage, error) {
	var out struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
			Finish string `json:"finish_reason"`
		} `json:"choices"`
		Usage struct {
			Input  int64 `json:"prompt_tokens"`
			Output int64 `json:"completion_tokens"`
		} `json:"usage"`
	}
	err := post(ctx, d.Client, "https://api.deepseek.com/chat/completions", d.Key, map[string]any{"model": d.Model, "thinking": map[string]string{"type": "disabled"}, "max_tokens": max, "messages": []map[string]string{{"role": "system", "content": system}, {"role": "user", "content": input}}}, &out)
	usage := Usage{out.Usage.Input, out.Usage.Output}
	if err != nil {
		return "", usage, err
	}
	if len(out.Choices) == 0 || out.Choices[0].Finish != "stop" || strings.TrimSpace(out.Choices[0].Message.Content) == "" {
		return "", usage, Fail(502, "AI_OUTPUT_INVALID", "AI chưa trả lời đầy đủ. Vui lòng rút ngắn yêu cầu.")
	}
	return out.Choices[0].Message.Content, usage, nil
}
func (g Gemini) Embed(ctx context.Context, text string, document bool) ([]float32, int64, error) {
	task := "RETRIEVAL_QUERY"
	if document {
		task = "RETRIEVAL_DOCUMENT"
	}
	payload := map[string]any{"model": "models/" + g.Model, "content": map[string]any{"parts": []map[string]string{{"text": text}}}, "outputDimensionality": 768}
	if g.Model == "gemini-embedding-001" {
		payload["taskType"] = task
	}
	var out struct {
		Embedding struct {
			Values []float32 `json:"values"`
		} `json:"embedding"`
	}
	err := post(ctx, g.Client, "https://generativelanguage.googleapis.com/v1beta/models/"+g.Model+":embedContent", g.Key, payload, &out)
	if err != nil {
		return nil, 0, err
	}
	if len(out.Embedding.Values) != 768 {
		return nil, 0, Fail(502, "AI_OUTPUT_INVALID", "Embedding không đúng số chiều đã cấu hình.")
	}
	return out.Embedding.Values, int64(len([]byte(text))) + 1024, nil
}
func Vector(v []float32) string { b, _ := json.Marshal(v); return string(b) }
func (a *App) reserve(ctx context.Context, u domain.User, task, provider, model string, cost int64) (string, error) {
	id := ID()
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return "", err
	}
	defer tx.Rollback(ctx)
	var ceiling, spent, reserved int64
	var paused bool
	if err = tx.QueryRow(ctx, "SELECT ceiling,spent,reserved,paused FROM ai_budget WHERE id=1 FOR UPDATE").Scan(&ceiling, &spent, &reserved, &paused); err != nil {
		return "", err
	}
	if paused {
		return "", Fail(503, "AI_BUDGET_PAUSED", "AI đang tạm dừng để quản trị kiểm tra chi phí.")
	}
	if a.Config.Budget < ceiling {
		ceiling = a.Config.Budget
	}
	var count, inflight int
	if err = tx.QueryRow(ctx, "SELECT count(*),count(*) FILTER(WHERE state='RESERVED') FROM ai_calls WHERE user_id=$1 AND task=$2", u.ID, task).Scan(&count, &inflight); err != nil {
		return "", err
	}
	if inflight > 0 {
		return "", Fail(429, "AI_BUSY", "Một yêu cầu đang xử lý. Vui lòng đợi kết quả.")
	}
	if u.CanCourse("STUDENT", "") && task == "LEARNING_EXPLANATION" && count >= 10 {
		return "", Fail(429, "AI_QUOTA", "Bạn đã dùng hết 10 lượt hỏi AI của đợt demo.")
	}
	if cost < 0 || cost > ceiling-spent-reserved {
		return "", Fail(429, "AI_BUDGET_EXHAUSTED", "Đã đạt hạn mức AI của đợt demo. Các chức năng học tập khác vẫn hoạt động.")
	}
	if _, err = tx.Exec(ctx, "UPDATE ai_budget SET reserved=reserved+$1 WHERE id=1", cost); err != nil {
		return "", err
	}
	if _, err = tx.Exec(ctx, "INSERT INTO ai_calls(id,user_id,task,provider,model,reserved,state,subject,grade) VALUES($1,$2,$3,$4,$5,$6,'RESERVED',$7,$8)", id, u.ID, task, provider, model, cost, u.SubjectCode(), u.GradeLevel()); err != nil {
		return "", err
	}
	return id, tx.Commit(ctx)
}
func (a *App) settle(id string, cost int64, uncertain bool, output string, sources []string, entities ...string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	tx, err := a.DB.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	var reserved int64
	var state string
	if err = tx.QueryRow(ctx, "SELECT reserved,state FROM ai_calls WHERE id=$1 FOR UPDATE", id).Scan(&reserved, &state); err != nil {
		return err
	}
	if state != "RESERVED" {
		return nil
	}
	if uncertain {
		_, err = tx.Exec(ctx, "UPDATE ai_calls SET state='UNCERTAIN' WHERE id=$1", id)
		if err != nil {
			return err
		}
		return tx.Commit(ctx)
	}
	if cost > reserved {
		if _, err = tx.Exec(ctx, "UPDATE ai_calls SET state='UNCERTAIN',actual=$2 WHERE id=$1", id, cost); err != nil {
			return err
		}
		if _, err = tx.Exec(ctx, "UPDATE ai_budget SET paused=true WHERE id=1"); err != nil {
			return err
		}
		if err = tx.Commit(ctx); err != nil {
			return err
		}
		return Fail(503, "AI_COST_MISMATCH", "Chi phí vượt dự toán. AI đã tạm dừng để quản trị đối soát.")
	}
	if _, err = tx.Exec(ctx, "UPDATE ai_budget SET reserved=reserved-$1,spent=spent+$2 WHERE id=1", reserved, cost); err != nil {
		return err
	}
	if _, err = tx.Exec(ctx, "UPDATE ai_calls SET actual=$2,state='SETTLED' WHERE id=$1", id, cost); err != nil {
		return err
	}
	if output != "" {
		if _, err = tx.Exec(ctx, "INSERT INTO ai_artifacts(id,output,source_ids,entity_ids,prompt_version) VALUES($1,$2,$3,$4,'edu-prompts-v4')", id, output, JSON(sources), JSON(entities)); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}
func (a *App) embed(ctx context.Context, u domain.User, text string, doc bool) ([]float32, error) {
	if a.Config.GeminiKey == "" {
		return nil, Fail(503, "AI_PROVIDER_UNAVAILABLE", "Nhà trường chưa cấu hình dịch vụ embedding.")
	}
	estimate := int64(len([]byte(text))) + 1024
	cost := domain.Cost(estimate, 0, a.Config.EmbeddingPrice, 0)
	id, err := a.reserve(ctx, u, "EMBEDDING", "GEMINI", a.Config.EmbeddingModel, cost)
	if err != nil {
		return nil, err
	}
	v, _, callErr := a.Embed.Embed(ctx, text, doc)
	if err = a.settle(id, cost, callErr != nil, "", nil); err != nil {
		return nil, err
	}
	if callErr != nil {
		return nil, Fail(503, "AI_PROVIDER_UNAVAILABLE", "Không thể tạo embedding. Khoản dự phòng được giữ để đối soát.")
	}
	return v, nil
}
func (a *App) generate(ctx context.Context, u domain.User, task, system, input string, max int, sources []string, entities ...string) (string, error) {
	if task == "LEARNING_EXPLANATION" {
		system = learningScopePolicy + "\n" + system
	}
	if a.Config.DeepSeekKey == "" {
		return "", Fail(503, "AI_PROVIDER_UNAVAILABLE", "Nhà trường chưa cấu hình trợ lý AI. Bạn vẫn có thể đọc bài và làm kiểm tra.")
	}
	if len(input) > 60000 {
		return "", Fail(400, "CONTEXT_TOO_LARGE", "Phạm vi quá lớn. Hãy chọn ít bài hơn.")
	}
	reserved := domain.Cost(int64(len([]byte(system+input)))+2048, int64(max), a.Config.InputPrice, a.Config.OutputPrice)
	id, err := a.reserve(ctx, u, task, "DEEPSEEK", a.Config.DeepSeekModel, reserved)
	if err != nil {
		return "", err
	}
	if _, err = a.DB.Exec(ctx, "UPDATE ai_calls SET input_hash=$2,request_id=$3 WHERE id=$1", id, contextHash(input), RequestID(ctx)); err != nil {
		return "", err
	}
	callCtx, cancel := context.WithTimeout(ctx, 80*time.Second)
	defer cancel()
	out, usage, callErr := a.AI.Generate(callCtx, system, input, max)
	actual := domain.Cost(usage.Input, usage.Output, a.Config.InputPrice, a.Config.OutputPrice)
	if usage.Input == 0 {
		actual = reserved
	}
	if err = a.settle(id, actual, callErr != nil && usage.Input == 0, out, sources, entities...); err != nil {
		return "", err
	}
	if callErr != nil {
		return "", Fail(503, "AI_PROVIDER_UNAVAILABLE", "AI chưa thể hoàn thành yêu cầu. Không tự động thử lại để tránh phát sinh chi phí.")
	}
	return out, nil
}
func contextHash(s string) string { v := sha256.Sum256([]byte(s)); return hex.EncodeToString(v[:]) }

type Retrieved struct {
	ID          string `json:"id"`
	Content     string `json:"content"`
	Page        int    `json:"page"`
	PDFPage     int    `json:"pdfPage"`
	PrintedPage *int   `json:"printedPage,omitempty"`
	Title       string `json:"title"`
	Version     string `json:"version"`
}
type KnowledgeRetriever interface {
	Search(context.Context, domain.User, string, string) ([]Retrieved, error)
}

func (a *App) Search(ctx context.Context, u domain.User, lesson, query string) ([]Retrieved, error) {
	if !u.CanCourse("STUDENT", "") && !u.CanCourse("TEACHER", "") && !u.Can("SUBJECT_HEAD", u.SubjectCode(), "") {
		return nil, Forbidden
	}
	var exists bool
	if err := a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM lessons WHERE id=$1 AND school_id=$2 AND subject=$3 AND grade=$4)", lesson, u.SchoolID, u.SubjectCode(), u.GradeLevel()).Scan(&exists); err != nil {
		return nil, err
	}
	if !exists {
		return nil, Forbidden
	}
	if a.Config.GeminiKey == "" {
		return a.searchText(ctx, u, lesson, query)
	}
	var count int
	if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents d ON d.id=v.document_id WHERE "+lessonKnowledgeScope+" AND v.school_id=$2 AND v.status='PUBLISHED' AND v.active AND c.embedding_model=$3 AND v.subject=$4 AND v.grade=$5", lesson, u.SchoolID, a.Config.EmbeddingModel, u.SubjectCode(), u.GradeLevel()).Scan(&count); err != nil {
		return nil, err
	}
	if count == 0 {
		return nil, Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Bài học chưa có nguồn kiến thức đã xuất bản.")
	}
	vector, err := a.embed(ctx, u, query, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.DB.Query(ctx, `WITH allowed AS MATERIALIZED (SELECT c.id,c.content,c.page,c.printed_page,c.embedding,v.title,v.version_label FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents d ON d.id=v.document_id WHERE `+lessonKnowledgeScope+` AND v.school_id=$2 AND v.subject=$5 AND v.grade=$6 AND v.active AND v.status='PUBLISHED' AND c.embedding_model=$3) SELECT id,content,COALESCE(printed_page,page),title,version_label,page,printed_page FROM allowed ORDER BY embedding <=> $4::vector LIMIT 4`, lesson, u.SchoolID, a.Config.EmbeddingModel, Vector(vector), u.SubjectCode(), u.GradeLevel())
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Retrieved{}
	for rows.Next() {
		var r Retrieved
		if err = rows.Scan(&r.ID, &r.Content, &r.Page, &r.Title, &r.Version, &r.PDFPage, &r.PrintedPage); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}
func (a *App) Explain(ctx context.Context, u domain.User, lesson, message string) (map[string]any, error) {
	return a.AskAssistant(ctx, u, AssistantInput{LessonID: lesson, Message: message})
}

func (a *App) AskAssistant(ctx context.Context, u domain.User, in AssistantInput) (map[string]any, error) {
	lesson, message := in.LessonID, strings.TrimSpace(in.Message)
	if !u.CanCourse("STUDENT", "") && !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	if len(message) < 2 || len(message) > 1500 {
		return nil, Fail(400, "VALIDATION", "Câu hỏi cần từ 2–1.500 ký tự.")
	}
	if a.Config.DeepSeekKey == "" {
		return nil, Fail(503, "AI_PROVIDER_UNAVAILABLE", "Nhà trường chưa cấu hình trợ lý AI.")
	}
	var testing bool
	if err := a.DB.QueryRow(ctx, "SELECT EXISTS(SELECT 1 FROM participants p JOIN test_sessions s ON s.id=p.session_id WHERE p.student_id=$1 AND s.state='IN_PROGRESS' AND s.end_at>now() AND p.submitted_at IS NULL)", u.ID).Scan(&testing); err != nil {
		return nil, err
	}
	if testing {
		return nil, Fail(403, "ACTIVE_ASSESSMENT", "Trợ lý tạm dừng trong thời gian làm bài kiểm tra.")
	}
	var calls int
	if err := a.DB.QueryRow(ctx, "SELECT count(*) FROM ai_calls WHERE user_id=$1 AND task='LEARNING_EXPLANATION'", u.ID).Scan(&calls); err != nil {
		return nil, err
	}
	if u.CanCourse("STUDENT", "") && calls >= 10 {
		return nil, Fail(429, "AI_QUOTA", "Bạn đã dùng hết 10 lượt hỏi của đợt demo.")
	}
	requestID, err := a.beginAIRequest(ctx, u, "LEARNING_EXPLANATION")
	if err != nil {
		return nil, err
	}
	defer a.finishAIRequest(requestID)
	question, err := a.assistantQuestion(ctx, u, in)
	if err != nil {
		return nil, err
	}
	if question != nil {
		lesson = stringValue(question, "lessonId")
	}
	conversation, history, mode, err := a.assistantHistory(ctx, u, lesson, in)
	if err != nil {
		return nil, err
	}
	sectionTitle, sources, err := a.assistantSources(ctx, u, lesson, in.SectionID, message)
	if err != nil {
		return nil, err
	}
	ids := []string{}
	for _, s := range sources {
		ids = append(ids, s.ID)
	}
	out, err := a.generate(ctx, u, "LEARNING_EXPLANATION", tutorPolicy+"\nMODE="+mode, string(JSON(map[string]any{"subject": u.SubjectCode(), "grade": u.GradeLevel(), "question": message, "activity": question, "history": history, "selectedSection": sectionTitle, "sources": sources})), 800, ids)
	if err != nil {
		return nil, err
	}
	out, cited := assistantCitations(out, sources)
	if _, err = a.DB.Exec(ctx, `INSERT INTO assistant_turns(id,user_id,school_id,subject,grade,lesson_id,conversation_id,delivery_id,question_id,message,answer,section_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, ID(), u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), lesson, conversation, in.DeliveryID, in.QuestionID, message, out, in.SectionID); err != nil {
		return nil, err
	}
	return map[string]any{"answer": out, "sources": cited, "conversationId": conversation, "solutionUnlocked": true}, nil
}
func (a *App) GenerateQuestions(ctx context.Context, u domain.User, lesson string, count int) ([]domain.Question, error) {
	if !u.CanCourse("TEACHER", "") {
		return nil, Forbidden
	}
	if count < 1 || count > 10 {
		return nil, Fail(400, "VALIDATION", "Sinh từ 1–10 câu mỗi lượt.")
	}
	requestID, err := a.beginAIRequest(ctx, u, "ASSESSMENT_GENERATION")
	if err != nil {
		return nil, err
	}
	defer a.finishAIRequest(requestID)
	sources, err := a.Search(ctx, u, lesson, "Các khái niệm và nội dung trọng tâm của bài học")
	if err != nil {
		return nil, err
	}
	units, err := Rows(ctx, a.DB, "SELECT id,title FROM knowledge_units WHERE lesson_id=$1", lesson)
	if err != nil {
		return nil, err
	}
	ids := []string{}
	allowed := map[string]bool{}
	for _, s := range sources {
		ids = append(ids, s.ID)
		allowed[s.ID] = true
	}
	allowedUnits := map[string]bool{}
	for _, unit := range units {
		allowedUnits[stringValue(unit, "id")] = true
	}
	out, err := a.generate(ctx, u, "ASSESSMENT_GENERATION", assessmentGenerationPolicy, string(JSON(map[string]any{"subject": u.SubjectCode(), "grade": u.GradeLevel(), "count": count, "units": units, "sources": sources})), 4000, ids)
	if err != nil {
		return nil, err
	}
	var parsed struct {
		Questions []domain.Question `json:"questions"`
	}
	out = strings.TrimSpace(out)
	out = strings.TrimPrefix(out, "```json")
	out = strings.TrimPrefix(out, "```")
	out = strings.TrimSuffix(out, "```")
	if json.Unmarshal([]byte(out), &parsed) != nil || len(parsed.Questions) != count {
		return nil, Fail(502, "AI_OUTPUT_INVALID", "AI trả cấu trúc không hợp lệ. Chưa lưu câu hỏi.")
	}
	for i := range parsed.Questions {
		q := &parsed.Questions[i]
		q.Origin = "AI"
		if !selfContainedQuestion(q.Stem) {
			return nil, Fail(502, "AI_MISSING_CONTEXT", "Câu hỏi phụ thuộc hình hoặc bảng chưa đính kèm. Chưa thêm câu hỏi; bạn có thể thu hẹp phạm vi và chủ động thử lại.")
		}
		if q.Validate() != nil || !allowedUnits[q.UnitID] || len(q.SourceIDs) == 0 {
			return nil, Fail(502, "AI_OUTPUT_INVALID", "Câu hỏi chưa đạt yêu cầu kiểm tra.")
		}
		for _, id := range q.SourceIDs {
			if !allowed[id] {
				return nil, Fail(502, "AI_OUTPUT_INVALID", "Nguồn câu hỏi không thuộc phạm vi đã chọn.")
			}
		}
	}
	return parsed.Questions, nil
}
func (a *App) ReconcileBudget(ctx context.Context, u domain.User, id string, actual int64, reference string) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	if actual < 0 || actual > 1000000000 || strings.TrimSpace(reference) == "" || len(reference) > 200 {
		return Fail(400, "VALIDATION", "Điền chi phí hợp lệ và căn cứ đối soát từ nhà cung cấp.")
	}
	return a.Change(ctx, u, "AI_COST_RECONCILED", id, func(tx pgx.Tx) error {
		var reserved int64
		var state string
		var known *int64
		if err := tx.QueryRow(ctx, "SELECT reserved,state,actual FROM ai_calls WHERE id=$1 AND user_id IN (SELECT id FROM users WHERE school_id=$2) FOR UPDATE", id, u.SchoolID).Scan(&reserved, &state, &known); err != nil {
			return err
		}
		if state == "SETTLED" && known != nil && *known == actual {
			return nil
		}
		if state != "UNCERTAIN" {
			return InvalidState
		}
		if known != nil && actual < *known {
			return Fail(400, "COST_BELOW_RECORDED", "Chi phí nhập thấp hơn usage đã ghi nhận. Cần kiểm tra lại với nhà cung cấp.")
		}
		if _, err := tx.Exec(ctx, "UPDATE ai_budget SET reserved=reserved-$1,spent=spent+$2,paused=paused OR $2>$1 WHERE id=1", reserved, actual); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "UPDATE ai_calls SET actual=$2,state='SETTLED' WHERE id=$1", id, actual); err != nil {
			return err
		}
		return a.Audit(ctx, tx, u, "AI_BILLING_CONFIRMED", id, map[string]any{"reservedMicroUsd": reserved, "actualMicroUsd": actual, "reference": strings.TrimSpace(reference)})
	})
}

func (a *App) ResumeBudget(ctx context.Context, u domain.User) error {
	if !u.Can("ADMIN", "", "") {
		return Forbidden
	}
	return a.Change(ctx, u, "AI_BUDGET_RESUMED", "1", func(tx pgx.Tx) error {
		var ceiling, spent, reserved int64
		if err := tx.QueryRow(ctx, "SELECT ceiling,spent,reserved FROM ai_budget WHERE id=1 FOR UPDATE").Scan(&ceiling, &spent, &reserved); err != nil {
			return err
		}
		var unresolved int
		if err := tx.QueryRow(ctx, "SELECT count(*) FROM ai_calls WHERE state IN ('RESERVED','UNCERTAIN')").Scan(&unresolved); err != nil {
			return err
		}
		if unresolved > 0 {
			return Fail(409, "AI_RECONCILIATION_REQUIRED", "Còn yêu cầu đang xử lý hoặc chưa đối soát.")
		}
		if a.Config.Budget < ceiling {
			ceiling = a.Config.Budget
		}
		if spent+reserved >= ceiling {
			return Fail(409, "AI_BUDGET_EXHAUSTED", "Ngân sách còn lại không đủ để mở lại AI.")
		}
		_, err := tx.Exec(ctx, "UPDATE ai_budget SET paused=false WHERE id=1")
		return err
	})
}
