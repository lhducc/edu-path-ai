package app

import "testing"

func TestStudentLoginName(t *testing.T) {
	for _, tc := range []struct{ name, code, want string }{
		{"Nguyễn Minh Anh", "K1001", "anhnmk1001"},
		{"Đỗ Đức An", "k1002", "anddk1002"},
		{"  Trần  Thị Bích Ngọc ", "k1003", "ngocttbk1003"},
		{"An", "k1004", "ank1004"},
	} {
		if got := studentLoginName(tc.name, tc.code); got != tc.want {
			t.Errorf("studentLoginName(%q, %q) = %q, want %q", tc.name, tc.code, got, tc.want)
		}
	}
}
