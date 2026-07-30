package criteria

import (
	"testing"

	_ "github.com/mattn/go-sqlite3"
	. "github.com/onsi/ginkgo/v2"
	"github.com/onsi/gomega"
	"github.com/zwpaper/harmion/log"
)

func TestCriteria(t *testing.T) {
	log.SetLevel(log.LevelFatal)
	gomega.RegisterFailHandler(Fail)
	// Register `genre` as a tag name, so we can use it in tests
	RunSpecs(t, "Criteria Suite")
}
