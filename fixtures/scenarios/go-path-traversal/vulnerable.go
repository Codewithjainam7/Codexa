package main

import (
	"os"
	"path/filepath"
)

func ReadUserFile(baseDir string, userInput string) ([]byte, error) {
	return os.ReadFile(filepath.Join(baseDir, userInput))
}
