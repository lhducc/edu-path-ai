package app

import (
	"strings"
	"testing"
)

func TestSplitPages(t *testing.T) {
	p := SplitPages("Trang một\n\nĐoạn hai\f" + strings.Repeat("a", 4000))
	if len(p) != 4 || p[0].Page != 1 || p[1].Page != 2 || p[3].Page != 2 {
		t.Fatal(p)
	}
	for _, c := range p {
		if len([]rune(c.Content)) > 1800 {
			t.Fatal("chunk too long")
		}
	}
}
