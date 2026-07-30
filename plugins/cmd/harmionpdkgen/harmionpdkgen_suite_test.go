package main

import (
	"testing"

	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

func TestHarmionPDKGen(t *testing.T) {
	RegisterFailHandler(Fail)
	RunSpecs(t, "Harmion PDK Generator CLI Suite")
}
