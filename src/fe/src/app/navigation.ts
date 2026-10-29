import {
  Home,
  Clock3,
  GraduationCap,
  BookOpen,
  Users,
  Library,
  Sparkles,
  ClipboardCheck,
  Settings,
} from "lucide-react";

// Both preview and authenticated workspaces use this approved school menu.
export const adminNavigation = [
  { id: "home", label: "Tổng quan", icon: Home },
  { id: "years", label: "Năm học", icon: Clock3 },
  { id: "classes", label: "Lớp học", icon: GraduationCap },
  { id: "subjects", label: "Môn học", icon: BookOpen },
  { id: "intake", label: "Quản lý học sinh", icon: GraduationCap },
  { id: "cohorts", label: "Khóa học sinh", icon: GraduationCap },
  { id: "users", label: "Cán bộ nhà trường", icon: Users },
  { id: "knowledge", label: "Học liệu & chương trình", icon: Library },
  { id: "budget", label: "Ngân sách AI", icon: Sparkles },
  { id: "audit", label: "Nhật ký", icon: ClipboardCheck },
  { id: "settings", label: "Cài đặt trường", icon: Settings },
];

export function navigationParent(page: string) {
  if (page === "curriculum" || page === "sources") return "knowledge";
  if (page === "assignments") return "users";
  if (page === "accounts" || page === "parents") return "intake";
  if (page === "test-room") return "test-plans";
  if (page === "exam-author") return "test-plans";
  return page;
}

export type NavigationGroup = {
  title: string;
  description: string;
  pages: string[];
};

export function navigationGroups(role: string): NavigationGroup[] {
  switch (role) {
    case "ADMIN":
      return [
        {
          title: "Nhà trường",
          description: "Tổng quan và tổ chức năm học",
          pages: ["home", "years", "classes", "subjects"],
        },
        {
          title: "Con người",
          description: "Khóa, hồ sơ và tài khoản gia đình",
          pages: ["intake", "cohorts"],
        },
        {
          title: "Đội ngũ nhà trường",
          description: "Nhân sự và phạm vi chuyên môn",
          pages: ["users"],
        },
        {
          title: "Vận hành",
          description: "Học liệu, ngân sách và kiểm soát",
          pages: ["knowledge", "budget", "audit", "settings"],
        },
      ];
    case "TEACHER":
      return [
        {
          title: "Lớp học của bạn",
          description: "Hiểu lớp, đồng hành từng học sinh",
          pages: ["home", "students"],
        },
        {
          title: "Kiểm tra & đánh giá",
          description: "Soạn câu hỏi, kiểm tra và ghi điểm",
          pages: ["teacher", "test-plans", "bank", "gradebook"],
        },
        {
          title: "Kho học tập",
          description: "Chương trình và học liệu được duyệt",
          pages: ["map"],
        },
      ];
    case "SUBJECT_HEAD":
      return [
        {
          title: "Tổ chuyên môn",
          description: "Theo dõi môn được phân công",
          pages: ["home"],
        },
        {
          title: "Tri thức & chương trình",
          description: "Kiểm duyệt nguồn, tổ chức bài học",
          pages: ["knowledge"],
        },
      ];
    case "PARENT":
      return [
        {
          title: "Đồng hành cùng con",
          description: "Nắm bắt hành trình học tập",
          pages: ["home"],
        },
        {
          title: "Kết quả & tiến bộ",
          description: "Điểm đã công bố và phần cần hỗ trợ",
          pages: ["gradebook", "profile"],
        },
      ];
    default:
      return [
        {
          title: "Không gian của bạn",
          description: "Bắt đầu một ngày học mới",
          pages: ["home", "subjects"],
        },
        {
          title: "Học & luyện tập",
          description: "Hiểu bài, thử sức, tiến bộ từng bước",
          pages: ["practice", "tests", "paths"],
        },
        {
          title: "Hành trình của em",
          description: "Nhìn lại kết quả và sự tiến bộ",
          pages: ["gradebook", "profile"],
        },
      ];
  }
}
