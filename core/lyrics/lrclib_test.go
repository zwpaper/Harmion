package lyrics

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"path/filepath"
	"sync/atomic"
	"time"

	"github.com/navidrome/navidrome/model"
	. "github.com/onsi/ginkgo/v2"
	. "github.com/onsi/gomega"
)

var _ = Describe("LRCLIB", func() {
	newTestClient := func(server *httptest.Server) (*lrclibClient, *[]time.Duration) {
		client := newLRCLIBClient(server.URL, server.Client())
		now := time.Date(2026, 7, 28, 12, 0, 0, 0, time.UTC)
		delays := make([]time.Duration, 0)
		client.now = func() time.Time { return now }
		client.sleep = func(_ context.Context, delay time.Duration) error {
			delays = append(delays, delay)
			now = now.Add(delay)
			return nil
		}
		client.requestDelay = 0
		return client, &delays
	}

	track := func(root string) *model.MediaFile {
		return &model.MediaFile{
			Title:       "I Want to Live",
			Artist:      "Borislav Slavov",
			Album:       "Baldur's Gate 3 (Original Game Soundtrack)",
			Duration:    233,
			LibraryPath: root,
			Path:        "album/song.flac",
		}
	}

	It("searches with all available metadata and ranks an exact synced duration match first", func() {
		var query map[string]string
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			query = map[string]string{
				"track":  r.URL.Query().Get("track_name"),
				"artist": r.URL.Query().Get("artist_name"),
				"album":  r.URL.Query().Get("album_name"),
			}
			_ = json.NewEncoder(w).Encode([]LRCLIBRecord{
				{
					ID:          1,
					TrackName:   "I Want to Live",
					ArtistName:  "Borislav Slavov",
					AlbumName:   "Baldur's Gate 3 (Original Game Soundtrack)",
					Duration:    245,
					PlainLyrics: stringPointer("plain"),
				},
				{
					ID:           2,
					TrackName:    " I WANT  TO LIVE ",
					ArtistName:   "BORISLAV SLAVOV",
					AlbumName:    "Baldur's Gate 3 (Original Game Soundtrack)",
					Duration:     234.5,
					SyncedLyrics: stringPointer("[00:01.00]synced"),
				},
			})
		}))
		defer server.Close()
		client, _ := newTestClient(server)

		records, err := client.Search(GinkgoT().Context(), track(GinkgoT().TempDir()), "")

		Expect(err).ToNot(HaveOccurred())
		Expect(query).To(Equal(map[string]string{
			"track":  "I Want to Live",
			"artist": "Borislav Slavov",
			"album":  "Baldur's Gate 3 (Original Game Soundtrack)",
		}))
		Expect(records).To(HaveLen(2))
		Expect(records[0].ID).To(Equal(int64(2)))
		Expect(records[0].Recommended).To(BeTrue())
	})

	It("uses a manually supplied song name while retaining other track metadata", func() {
		var query url.Values
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			query = r.URL.Query()
			_ = json.NewEncoder(w).Encode([]LRCLIBRecord{})
		}))
		defer server.Close()
		client, _ := newTestClient(server)

		_, err := client.Search(GinkgoT().Context(), track(GinkgoT().TempDir()), "The Weeping Dawn")

		Expect(err).ToNot(HaveOccurred())
		Expect(query.Get("track_name")).To(Equal("The Weeping Dawn"))
		Expect(query.Get("artist_name")).To(Equal("Borislav Slavov"))
		Expect(query.Get("album_name")).To(Equal("Baldur's Gate 3 (Original Game Soundtrack)"))
	})

	It("accepts a five-second duration difference and picks the nearest acceptable match", func() {
		mf := track(GinkgoT().TempDir())
		records := []LRCLIBRecord{
			{
				ID:           1,
				TrackName:    mf.Title,
				ArtistName:   mf.Artist,
				AlbumName:    mf.Album,
				Duration:     238,
				SyncedLyrics: stringPointer("[00:01.00]five seconds"),
			},
			{
				ID:           2,
				TrackName:    mf.Title,
				ArtistName:   mf.Artist,
				AlbumName:    mf.Album,
				Duration:     233.75,
				SyncedLyrics: stringPointer("[00:01.00]nearest"),
			},
			{
				ID:           3,
				TrackName:    mf.Title,
				ArtistName:   mf.Artist,
				AlbumName:    mf.Album,
				Duration:     238.01,
				SyncedLyrics: stringPointer("[00:01.00]too far"),
			},
		}

		rankLRCLIBRecords(records, mf)

		Expect(records[0].ID).To(Equal(int64(2)))
		Expect(records[0].Recommended).To(BeTrue())
		Expect(records[1].ID).To(Equal(int64(1)))
		Expect(records[1].Recommended).To(BeTrue())
		Expect(records[2].Recommended).To(BeFalse())
		Expect(firstDownloadableRecord(records, mf).ID).To(Equal(int64(2)))
		Expect(firstDownloadableRecord(records[2:], mf)).To(BeNil())
	})

	It("waits five seconds and retries an ordinary error at most three times", func() {
		var requests atomic.Int32
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if requests.Add(1) <= 3 {
				w.WriteHeader(http.StatusInternalServerError)
				_, _ = w.Write([]byte(`{"code":500,"name":"InternalError","message":"try again"}`))
				return
			}
			_, _ = w.Write([]byte(`[]`))
		}))
		defer server.Close()
		client, delays := newTestClient(server)

		_, err := client.Search(GinkgoT().Context(), track(GinkgoT().TempDir()), "")

		Expect(err).ToNot(HaveOccurred())
		Expect(requests.Load()).To(Equal(int32(4)))
		Expect(*delays).To(Equal([]time.Duration{
			5 * time.Second,
			5 * time.Second,
			5 * time.Second,
		}))
	})

	It("honors a longer Retry-After value on 429", func() {
		var requests atomic.Int32
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if requests.Add(1) == 1 {
				w.Header().Set("Retry-After", "12")
				w.WriteHeader(http.StatusTooManyRequests)
				_, _ = w.Write([]byte(`{"code":429,"name":"TooManyRequests","message":"Rate limit exceeded"}`))
				return
			}
			_, _ = w.Write([]byte(`[]`))
		}))
		defer server.Close()
		client, delays := newTestClient(server)

		_, err := client.Search(GinkgoT().Context(), track(GinkgoT().TempDir()), "")

		Expect(err).ToNot(HaveOccurred())
		Expect(requests.Load()).To(Equal(int32(2)))
		Expect(*delays).To(Equal([]time.Duration{12 * time.Second}))
	})

	It("supports an HTTP-date Retry-After value", func() {
		now := time.Date(2026, 7, 28, 12, 0, 0, 0, time.UTC)
		Expect(parseRetryAfter(now.Add(9*time.Second).Format(http.TimeFormat), now)).
			To(Equal(9 * time.Second))
	})

	It("writes an exact synced result beside the track and reuses it next time", func() {
		var requests atomic.Int32
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			requests.Add(1)
			Expect(r.URL.Path).To(Equal("/api/get"))
			Expect(r.URL.Query().Get("duration")).To(Equal("233"))
			_ = json.NewEncoder(w).Encode(LRCLIBRecord{
				ID:           22,
				TrackName:    "I Want to Live",
				ArtistName:   "Borislav Slavov",
				AlbumName:    "Baldur's Gate 3 (Original Game Soundtrack)",
				Duration:     233,
				SyncedLyrics: stringPointer("[00:01.00]First line"),
			})
		}))
		defer server.Close()
		client, _ := newTestClient(server)
		root := GinkgoT().TempDir()
		Expect(os.MkdirAll(filepath.Join(root, "album"), 0o755)).To(Succeed())
		mf := track(root)

		record, downloaded, err := client.AutoDownload(GinkgoT().Context(), mf)
		Expect(err).ToNot(HaveOccurred())
		Expect(downloaded).To(BeTrue())
		Expect(record.ID).To(Equal(int64(22)))
		Expect(os.ReadFile(filepath.Join(root, "album", "song.lrc"))).
			To(Equal([]byte("[00:01.00]First line\n")))

		record, downloaded, err = client.AutoDownload(GinkgoT().Context(), mf)
		Expect(err).ToNot(HaveOccurred())
		Expect(downloaded).To(BeFalse())
		Expect(lyricText(record)).To(Equal("[00:01.00]First line\n"))
		Expect(requests.Load()).To(Equal(int32(1)))
	})

	It("atomically overwrites the sidecar with a manually chosen record", func() {
		server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			Expect(r.URL.Path).To(Equal("/api/get/99"))
			_ = json.NewEncoder(w).Encode(LRCLIBRecord{
				ID:           99,
				TrackName:    "I Want to Live",
				ArtistName:   "Borislav Slavov",
				AlbumName:    "Baldur's Gate 3 (Original Game Soundtrack)",
				Duration:     233,
				SyncedLyrics: stringPointer("[00:02.00]Replacement"),
			})
		}))
		defer server.Close()
		client, _ := newTestClient(server)
		root := GinkgoT().TempDir()
		Expect(os.MkdirAll(filepath.Join(root, "album"), 0o755)).To(Succeed())
		sidecar := filepath.Join(root, "album", "song.lrc")
		Expect(os.WriteFile(sidecar, []byte("old lyrics"), 0o644)).To(Succeed())

		record, err := client.Download(GinkgoT().Context(), track(root), 99)

		Expect(err).ToNot(HaveOccurred())
		Expect(record.ID).To(Equal(int64(99)))
		Expect(os.ReadFile(sidecar)).To(Equal([]byte("[00:02.00]Replacement\n")))
	})
})

func stringPointer(value string) *string {
	return &value
}
