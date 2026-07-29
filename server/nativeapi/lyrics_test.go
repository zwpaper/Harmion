package nativeapi

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	corelyrics "github.com/navidrome/navidrome/core/lyrics"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/tests"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

type fakeLRCLIB struct {
	searchRecords []corelyrics.LRCLIBRecord
	searchErr     error
	autoRecord    *corelyrics.LRCLIBRecord
	autoSaved     bool
	autoErr       error
	download      *corelyrics.LRCLIBRecord
	downloadErr   error
	downloadID    int64
	mediaFile     *model.MediaFile
	trackName     string
}

func (f *fakeLRCLIB) Search(_ context.Context, mf *model.MediaFile, trackName string) ([]corelyrics.LRCLIBRecord, error) {
	f.mediaFile = mf
	f.trackName = trackName
	return f.searchRecords, f.searchErr
}

func (f *fakeLRCLIB) AutoDownload(_ context.Context, mf *model.MediaFile) (*corelyrics.LRCLIBRecord, bool, error) {
	f.mediaFile = mf
	return f.autoRecord, f.autoSaved, f.autoErr
}

func (f *fakeLRCLIB) Download(_ context.Context, mf *model.MediaFile, id int64) (*corelyrics.LRCLIBRecord, error) {
	f.mediaFile = mf
	f.downloadID = id
	return f.download, f.downloadErr
}

var _ = Describe("LRCLIB native API", func() {
	var (
		router http.Handler
		fake   *fakeLRCLIB
	)

	BeforeEach(func() {
		repo := tests.CreateMockMediaFileRepo()
		repo.SetData(model.MediaFiles{{
			ID:       "song-1",
			Title:    "Song",
			Artist:   "Artist",
			Album:    "Album",
			Duration: 180,
		}})
		fake = &fakeLRCLIB{}
		api := &Router{
			ds:     &tests.MockDataStore{MockedMediaFile: repo},
			lrclib: fake,
		}
		r := chi.NewRouter()
		api.addLyricsRoutes(r)
		router = r
	})

	It("returns the ranked search list for a song", func() {
		fake.searchRecords = []corelyrics.LRCLIBRecord{{ID: 7, Recommended: true}}
		response := httptest.NewRecorder()

		router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/song/song-1/lyrics/search", nil))

		Expect(response.Code).To(Equal(http.StatusOK))
		Expect(fake.mediaFile.ID).To(Equal("song-1"))
		var records []corelyrics.LRCLIBRecord
		Expect(json.Unmarshal(response.Body.Bytes(), &records)).To(Succeed())
		Expect(records).To(HaveLen(1))
		Expect(records[0].Recommended).To(BeTrue())
	})

	It("passes a manually entered song name to LRCLIB", func() {
		response := httptest.NewRecorder()

		router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/song/song-1/lyrics/search?trackName=Another%20Song", nil))

		Expect(response.Code).To(Equal(http.StatusOK))
		Expect(fake.trackName).To(Equal("Another Song"))
	})

	It("downloads the manually selected record", func() {
		fake.download = &corelyrics.LRCLIBRecord{ID: 42}
		response := httptest.NewRecorder()
		request := httptest.NewRequest(
			http.MethodPut,
			"/song/song-1/lyrics/",
			strings.NewReader(`{"lrclibId":42}`),
		)

		router.ServeHTTP(response, request)

		Expect(response.Code).To(Equal(http.StatusOK))
		Expect(fake.downloadID).To(Equal(int64(42)))
		Expect(fake.mediaFile.ID).To(Equal("song-1"))
	})

	It("forwards Retry-After when LRCLIB remains rate limited", func() {
		fake.searchErr = &corelyrics.LRCLIBError{
			StatusCode: http.StatusTooManyRequests,
			Name:       "TooManyRequests",
			Message:    "Rate limit exceeded",
			RetryAfter: 1250 * time.Millisecond,
		}
		response := httptest.NewRecorder()

		router.ServeHTTP(response, httptest.NewRequest(http.MethodGet, "/song/song-1/lyrics/search", nil))

		Expect(response.Code).To(Equal(http.StatusTooManyRequests))
		Expect(response.Header().Get("Retry-After")).To(Equal("2"))
	})
})
