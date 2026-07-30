package nativeapi

import (
	"testing"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
	"github.com/zwpaper/harmion/log"
	"github.com/zwpaper/harmion/tests"
)

func TestNativeApi(t *testing.T) {
	tests.Init(t, false)
	log.SetLevel(log.LevelFatal)
	RegisterFailHandler(Fail)
	RunSpecs(t, "Native RESTful API Suite")
}
