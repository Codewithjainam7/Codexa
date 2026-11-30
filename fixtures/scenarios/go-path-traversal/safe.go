package main

import (
	"errors"
	"os"
	"path/filepath"
	"strings"
)

func ReadUserFileSafe(baseDir string, userInput string) ([]byte, error) {
	target := filepath.Clean(filepath.Join(baseDir, userInput))
	if !strings.HasPrefix(target, filepath.Clean(baseDir)+string(os.PathSeparator)) {
		return nil, errors.New("invalid path")
	}
	return os.ReadFile(target)
}
