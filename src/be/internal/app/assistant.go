package app

import (
	"context"
	"edupath/internal/domain"
	"encoding/json"
	"strings"
)

type AssistantInput struct {
	LessonID       string `json:"lessonId"`
	SectionID      string `json:"sectionId"`
	Message        string `json:"message"`
	ConversationID string `json:"conversationId"`
	Mode           string `json:"mode"`
	DeliveryID     string `json:"deliveryId"`
	RunID          string `json:"runId"`
	QuestionID     string `json:"questionId"`
}

// Shared glossary is limited to book series already published for this lesson.
const lessonKnowledgeScope = `(c.lesson_id=$1 OR (d.shared AND EXISTS(SELECT 1 FROM chunks lc JOIN knowledge_versions lv ON lv.id=lc.version_id WHERE lc.lesson_id=$1 AND lv.school_id=v.school_id AND lv.subject=v.subject AND lv.grade=v.grade AND lv.book_series=v.book_series AND lv.active AND lv.status='PUBLISHED')))`

func (a *App) searchText(ctx context.Context, u domain.User, lesson, query string) ([]Retrieved, error) {
	rows, err := a.DB.Query(ctx, `WITH allowed AS MATERIALIZED (SELECT c.id,c.content,c.page,c.printed_page,c.position,v.title,v.version_label FROM chunks c JOIN knowledge_versions v ON v.id=c.version_id LEFT JOIN knowledge_documents d ON d.id=v.document_id WHERE `+lessonKnowledgeScope+` AND v.school_id=$2 AND v.subject=$3 AND v.grade=$4 AND v.active AND v.status='PUBLISHED') SELECT id,content,COALESCE(printed_page,page),title,version_label,page,printed_page FROM allowed ORDER BY ts_rank_cd(to_tsvector('simple',content),plainto_tsquery('simple',$5)) DESC,position,id LIMIT 4`, lesson, u.SchoolID, u.SubjectCode(), u.GradeLevel(), query)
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
	if err = rows.Err(); err != nil {
		return nil, err
	}
	if len(out) == 0 {
		return nil, Fail(409, "KNOWLEDGE_NOT_PUBLISHED", "Bài học chưa có nguồn kiến thức đã xuất bản.")
	}
	return out, nil
}

func (a *App) assistantQuestion(ctx context.Context, u domain.User, in AssistantInput) (map[string]any, error) {
	if in.DeliveryID == "" && in.QuestionID == "" {
		return nil, nil
	}
	if in.DeliveryID == "" || in.QuestionID == "" {
		return nil, Forbidden
	}
	if u.CanCourse("STUDENT", "") {
		blocked, err := assessmentBlocksPractice(ctx, a.DB, u, "")
		if err != nil {
			return nil, err
		}
		if blocked {
			return nil, practiceDuringAssessment
		}
	}
	d, err := One(ctx, a.DB, `SELECT d.questions FROM quiz_deliveries d WHERE d.id=$1 AND d.school_id=$2 AND d.subject=$3 AND d.grade=$4 AND (d.open OR EXISTS(SELECT 1 FROM practice_runs r WHERE r.delivery_id=d.id AND r.student_id=$5 AND r.state='SUBMITTED')) AND ((d.teacher_id=$5 AND EXISTS(SELECT 1 FROM effective_assignments t WHERE t.user_id=$5 AND t.role='TEACHER' AND t.class_id=d.class_id AND t.subject=d.subject)) OR EXISTS(SELECT 1 FROM effective_assignments s WHERE s.user_id=$5 AND s.role='STUDENT' AND s.class_id=d.class_id AND s.subject=d.subject))`, in.DeliveryID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), u.ID)
	if err != nil {
		return nil, Forbidden
	}
	var qs []domain.Question
	if json.Unmarshal(JSON(d["questions"]), &qs) != nil {
		return nil, Forbidden
	}
	for _, q := range qs {
		if q.ID == in.QuestionID {
			var explanation map[string]any
			if u.CanCourse("STUDENT", "") {
				views, e := Rows(ctx, a.DB, `SELECT explanations->$3 AS detail FROM practice_runs WHERE student_id=$1 AND delivery_id=$2 AND ((state='ACTIVE' AND mode='STUDY') OR state='SUBMITTED') AND ($4='' OR id=$4) ORDER BY (state='ACTIVE') DESC,created_at DESC,id DESC LIMIT 1`, u.ID, in.DeliveryID, in.QuestionID, in.RunID)
				if e != nil {
					return nil, e
				}
				if len(views) == 0 || views[0]["detail"] == nil {
					return nil, Fail(409, "EXPLANATION_REQUIRED", "Em hãy mở giải thích trước, rồi chọn Mình vẫn chưa hiểu để hỏi thêm.")
				}
				if e = json.Unmarshal(JSON(views[0]["detail"]), &explanation); e != nil {
					return nil, e
				}
			}
			l, err := One(ctx, a.DB, `SELECT l.id FROM lessons l JOIN knowledge_units k ON k.lesson_id=l.id WHERE k.id=$1 AND l.school_id=$2 AND l.subject=$3 AND l.grade=$4`, q.UnitID, u.SchoolID, u.SubjectCode(), u.GradeLevel())
			if err != nil {
				return nil, Forbidden
			}
			activity := publicQuestion(q)
			activity["lessonId"] = l["id"]
			if explanation != nil {
				for key, value := range questionAnswerContext(q) {
					activity[key] = value
				}
				activity["openedExplanation"] = explanation["text"]
			}
			return activity, nil
		}
	}
	return nil, Forbidden
}

func (a *App) assistantHistory(ctx context.Context, u domain.User, lesson string, in AssistantInput) (string, []map[string]any, string, error) {
	conversation := in.ConversationID
	if conversation == "" {
		conversation = ID()
	}
	if len(conversation) > 100 || len(in.DeliveryID) > 100 || len(in.QuestionID) > 100 {
		return "", nil, "", Fail(400, "VALIDATION", "Ngữ cảnh trò chuyện không hợp lệ.")
	}
	mode := in.Mode
	if mode == "" {
		mode = "HINT"
	}
	if mode != "HINT" && mode != "SOLUTION" {
		return "", nil, "", Fail(400, "VALIDATION", "Chế độ hỗ trợ không hợp lệ.")
	}
	rows, err := Rows(ctx, a.DB, `SELECT left(message,1500) AS message,left(answer,3000) AS answer FROM (SELECT message,answer,created_at,id FROM assistant_turns WHERE user_id=$1 AND school_id=$2 AND subject=$3 AND grade=$4 AND lesson_id=$5 AND conversation_id=$6 AND delivery_id=$7 AND question_id=$8 AND section_id=$9 ORDER BY created_at DESC,id DESC LIMIT 6) recent ORDER BY created_at,id`, u.ID, u.SchoolID, u.SubjectCode(), u.GradeLevel(), lesson, conversation, in.DeliveryID, in.QuestionID, in.SectionID)
	if err != nil {
		return "", nil, "", err
	}
	if mode == "SOLUTION" && len(rows) == 0 {
		return "", nil, "", Fail(409, "GUIDANCE_REQUIRED", "Bạn thử một lượt hướng dẫn trước khi xem lời giải nhé.")
	}
	for _, r := range rows {
		r["message"] = strings.TrimSpace(stringValue(r, "message"))
	}
	return conversation, rows, mode, nil
}
