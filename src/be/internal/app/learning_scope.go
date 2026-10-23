package app

import _ "embed"

// Shared with the owner-operated playground; callers supply the lesson and sources.
//
//go:embed learning_scope.txt
var learningScopePolicy string

//go:embed tutor.txt
var tutorPolicy string
