package lyrics

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"

	"github.com/navidrome/navidrome/consts"
	"github.com/navidrome/navidrome/model"
)

const (
	lrclibBaseURL        = "https://lrclib.net"
	lrclibMaxRetries     = 3
	lrclibRetryDelay     = 5 * time.Second
	lrclibRequestDelay   = 300 * time.Millisecond
	lrclibRequestTimeout = 15 * time.Second
	lrclibDurationLimit  = 5 * time.Second
)

var ErrNoDownloadableLyrics = errors.New("LRCLIB record has no downloadable lyrics")

// LRCLIBRecord is the response returned by LRCLIB's get and search endpoints.
type LRCLIBRecord struct {
	ID           int64   `json:"id"`
	TrackName    string  `json:"trackName"`
	ArtistName   string  `json:"artistName"`
	AlbumName    string  `json:"albumName"`
	Duration     float64 `json:"duration"`
	Instrumental bool    `json:"instrumental"`
	PlainLyrics  *string `json:"plainLyrics"`
	SyncedLyrics *string `json:"syncedLyrics"`
	Recommended  bool    `json:"recommended,omitempty"`
}

// LRCLIBError preserves the documented JSON error and Retry-After information.
type LRCLIBError struct {
	StatusCode int           `json:"code"`
	Name       string        `json:"name"`
	Message    string        `json:"message"`
	RetryAfter time.Duration `json:"-"`
}

func (e *LRCLIBError) Error() string {
	if e.Message != "" {
		return fmt.Sprintf("LRCLIB request failed (%d %s): %s", e.StatusCode, e.Name, e.Message)
	}
	return fmt.Sprintf("LRCLIB request failed with status %d", e.StatusCode)
}

// LRCLIB provides the operations used by the native API.
type LRCLIB interface {
	Search(ctx context.Context, mf *model.MediaFile, trackName string) ([]LRCLIBRecord, error)
	AutoDownload(ctx context.Context, mf *model.MediaFile) (*LRCLIBRecord, bool, error)
	Download(ctx context.Context, mf *model.MediaFile, id int64) (*LRCLIBRecord, error)
}

type lrclibClient struct {
	baseURL       string
	httpClient    *http.Client
	now           func() time.Time
	sleep         func(context.Context, time.Duration) error
	requestDelay  time.Duration
	retryDelay    time.Duration
	maxRetries    int
	requestMu     sync.Mutex
	autoMu        sync.Mutex
	lastRequestAt time.Time
	blockedUntil  time.Time
}

// NewLRCLIB creates a client that follows LRCLIB's identification, throttling,
// retry, and rate-limit requirements.
func NewLRCLIB() LRCLIB {
	return newLRCLIBClient(lrclibBaseURL, &http.Client{Timeout: lrclibRequestTimeout})
}

func newLRCLIBClient(baseURL string, httpClient *http.Client) *lrclibClient {
	return &lrclibClient{
		baseURL:      strings.TrimRight(baseURL, "/"),
		httpClient:   httpClient,
		now:          time.Now,
		sleep:        sleepWithContext,
		requestDelay: lrclibRequestDelay,
		retryDelay:   lrclibRetryDelay,
		maxRetries:   lrclibMaxRetries,
	}
}

func sleepWithContext(ctx context.Context, delay time.Duration) error {
	timer := time.NewTimer(delay)
	defer timer.Stop()
	select {
	case <-ctx.Done():
		return ctx.Err()
	case <-timer.C:
		return nil
	}
}

// Search sends every non-empty metadata field supported by /api/search, then
// ranks the results using the track's duration and availability of synced lyrics.
// A non-empty trackName lets the listener correct or broaden the title without
// discarding the current song's useful artist, album, and duration context.
func (c *lrclibClient) Search(ctx context.Context, mf *model.MediaFile, trackName string) ([]LRCLIBRecord, error) {
	searchTarget := *mf
	if title := strings.TrimSpace(trackName); title != "" {
		searchTarget.Title = title
	}

	params := url.Values{"track_name": {searchTarget.Title}}
	if strings.TrimSpace(searchTarget.Artist) != "" {
		params.Set("artist_name", searchTarget.Artist)
	}
	if strings.TrimSpace(searchTarget.Album) != "" {
		params.Set("album_name", searchTarget.Album)
	}

	var records []LRCLIBRecord
	if err := c.getJSON(ctx, "/api/search", params, &records); err != nil {
		return nil, err
	}
	rankLRCLIBRecords(records, &searchTarget)
	return records, nil
}

// AutoDownload does not contact LRCLIB when the target sidecar already exists.
// It prefers /api/get's exact-signature result, falling back to ranked search
// results only when that record is absent or has no synchronized lyrics.
func (c *lrclibClient) AutoDownload(ctx context.Context, mf *model.MediaFile) (*LRCLIBRecord, bool, error) {
	c.autoMu.Lock()
	defer c.autoMu.Unlock()

	target, err := lyricsSidecarPath(mf)
	if err != nil {
		return nil, false, err
	}
	if _, err := os.Stat(target); err == nil {
		contents, readErr := os.ReadFile(target)
		if readErr != nil {
			return nil, false, fmt.Errorf("reading lyrics sidecar: %w", readErr)
		}
		text := string(contents)
		if strings.TrimSpace(text) != "" {
			return &LRCLIBRecord{SyncedLyrics: &text}, false, nil
		}
	} else if !errors.Is(err, os.ErrNotExist) {
		return nil, false, fmt.Errorf("checking lyrics sidecar: %w", err)
	}

	exact, exactErr := c.getExact(ctx, mf)
	if exactErr == nil && isAcceptableLRCLIBRecord(*exact, mf) && hasSyncedLyrics(exact) {
		if err := writeLyricsSidecar(target, lyricText(exact)); err != nil {
			return nil, false, err
		}
		return exact, true, nil
	}
	if exactErr != nil && !isLRCLIBStatus(exactErr, http.StatusNotFound) {
		return nil, false, exactErr
	}

	records, err := c.Search(ctx, mf, "")
	if err != nil {
		return nil, false, err
	}
	if exactErr == nil && exact != nil {
		records = append(records, *exact)
		rankLRCLIBRecords(records, mf)
		records = deduplicateLRCLIBRecords(records)
	}

	targetRecord := firstDownloadableRecord(records, mf)
	if targetRecord == nil {
		return nil, false, nil
	}
	if err := writeLyricsSidecar(target, lyricText(targetRecord)); err != nil {
		return nil, false, err
	}
	return targetRecord, true, nil
}

// Download fetches a chosen LRCLIB record by ID and atomically overwrites the
// track's .lrc sidecar.
func (c *lrclibClient) Download(ctx context.Context, mf *model.MediaFile, id int64) (*LRCLIBRecord, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid LRCLIB id %d", id)
	}

	var record LRCLIBRecord
	if err := c.getJSON(ctx, "/api/get/"+strconv.FormatInt(id, 10), nil, &record); err != nil {
		return nil, err
	}
	if lyricText(&record) == "" {
		return nil, ErrNoDownloadableLyrics
	}
	target, err := lyricsSidecarPath(mf)
	if err != nil {
		return nil, err
	}
	if err := writeLyricsSidecar(target, lyricText(&record)); err != nil {
		return nil, err
	}
	record.Recommended = isRecommendedLRCLIBRecord(record, mf)
	return &record, nil
}

func (c *lrclibClient) getExact(ctx context.Context, mf *model.MediaFile) (*LRCLIBRecord, error) {
	params := url.Values{
		"track_name":  {mf.Title},
		"artist_name": {mf.Artist},
		"album_name":  {mf.Album},
		"duration":    {strconv.FormatFloat(float64(mf.Duration), 'f', -1, 32)},
	}
	var record LRCLIBRecord
	if err := c.getJSON(ctx, "/api/get", params, &record); err != nil {
		return nil, err
	}
	record.Recommended = isRecommendedLRCLIBRecord(record, mf)
	return &record, nil
}

func (c *lrclibClient) getJSON(ctx context.Context, path string, params url.Values, target any) error {
	var lastErr error
	for attempt := 0; attempt <= c.maxRetries; attempt++ {
		lastErr = c.getJSONOnce(ctx, path, params, target)
		if lastErr == nil {
			return nil
		}
		if attempt == c.maxRetries {
			break
		}

		delay := c.retryDelay
		var apiErr *LRCLIBError
		if errors.As(lastErr, &apiErr) && apiErr.StatusCode == http.StatusTooManyRequests {
			delay = max(delay, apiErr.RetryAfter)
		}
		if err := c.sleep(ctx, delay); err != nil {
			return err
		}
	}
	return lastErr
}

func (c *lrclibClient) getJSONOnce(ctx context.Context, path string, params url.Values, target any) error {
	c.requestMu.Lock()
	defer c.requestMu.Unlock()

	if err := c.waitForRequestWindow(ctx); err != nil {
		return err
	}

	endpoint := c.baseURL + path
	if len(params) > 0 {
		endpoint += "?" + params.Encode()
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return err
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", consts.HTTPUserAgent+" (https://github.com/zwpaper/navidrome)")

	resp, err := c.httpClient.Do(req)
	c.lastRequestAt = c.now()
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 4<<20))
	if err != nil {
		return err
	}
	if resp.StatusCode < http.StatusOK || resp.StatusCode >= http.StatusMultipleChoices {
		apiErr := &LRCLIBError{StatusCode: resp.StatusCode}
		_ = json.Unmarshal(body, apiErr)
		apiErr.StatusCode = resp.StatusCode
		if resp.StatusCode == http.StatusTooManyRequests {
			apiErr.RetryAfter = parseRetryAfter(resp.Header.Get("Retry-After"), c.now())
			c.extendRateLimit(max(c.retryDelay, apiErr.RetryAfter))
		}
		return apiErr
	}
	if err := json.Unmarshal(body, target); err != nil {
		return fmt.Errorf("decoding LRCLIB response: %w", err)
	}
	return nil
}

func (c *lrclibClient) waitForRequestWindow(ctx context.Context) error {
	nextRequest := c.lastRequestAt.Add(c.requestDelay)
	if c.blockedUntil.After(nextRequest) {
		nextRequest = c.blockedUntil
	}
	delay := nextRequest.Sub(c.now())
	if delay <= 0 {
		return nil
	}
	return c.sleep(ctx, delay)
}

func (c *lrclibClient) extendRateLimit(delay time.Duration) {
	if delay <= 0 {
		return
	}
	until := c.now().Add(delay)
	if until.After(c.blockedUntil) {
		c.blockedUntil = until
	}
}

func parseRetryAfter(value string, now time.Time) time.Duration {
	value = strings.TrimSpace(value)
	if value == "" {
		return 0
	}
	if seconds, err := strconv.ParseInt(value, 10, 64); err == nil {
		return max(time.Duration(seconds)*time.Second, 0)
	}
	if retryAt, err := http.ParseTime(value); err == nil {
		return max(retryAt.Sub(now), 0)
	}
	return 0
}

func isLRCLIBStatus(err error, status int) bool {
	var apiErr *LRCLIBError
	return errors.As(err, &apiErr) && apiErr.StatusCode == status
}

func lyricsSidecarPath(mf *model.MediaFile) (string, error) {
	if mf == nil || strings.TrimSpace(mf.Path) == "" || strings.TrimSpace(mf.LibraryPath) == "" {
		return "", errors.New("track has no writable library path")
	}

	root := mf.LibraryPath
	if parsed, err := url.Parse(root); err == nil && parsed.Scheme != "" {
		if parsed.Scheme != "file" {
			return "", fmt.Errorf("lyrics downloads are not supported for %q libraries", parsed.Scheme)
		}
		root = parsed.Path
		if parsed.Host != "" && parsed.Host != "localhost" {
			if filepath.VolumeName(parsed.Host) != "" {
				root = filepath.Join(parsed.Host, root)
			} else {
				root = string(filepath.Separator) + string(filepath.Separator) + filepath.Join(parsed.Host, root)
			}
		}
	}

	relativeTrack := filepath.Clean(filepath.FromSlash(strings.TrimPrefix(mf.Path, "/")))
	if relativeTrack == "." || relativeTrack == ".." || strings.HasPrefix(relativeTrack, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("invalid track path %q", mf.Path)
	}
	trackPath := filepath.Join(root, relativeTrack)
	relative, err := filepath.Rel(root, trackPath)
	if err != nil || relative == ".." || strings.HasPrefix(relative, ".."+string(filepath.Separator)) {
		return "", fmt.Errorf("track path escapes its library: %q", mf.Path)
	}
	return strings.TrimSuffix(trackPath, filepath.Ext(trackPath)) + ".lrc", nil
}

func writeLyricsSidecar(target, contents string) error {
	if strings.TrimSpace(contents) == "" {
		return ErrNoDownloadableLyrics
	}
	if !strings.HasSuffix(contents, "\n") {
		contents += "\n"
	}

	dir := filepath.Dir(target)
	temp, err := os.CreateTemp(dir, "."+filepath.Base(target)+".*.tmp")
	if err != nil {
		return fmt.Errorf("creating temporary lyrics sidecar: %w", err)
	}
	tempName := temp.Name()
	defer func() { _ = os.Remove(tempName) }()

	if _, err := temp.WriteString(contents); err != nil {
		_ = temp.Close()
		return fmt.Errorf("writing lyrics sidecar: %w", err)
	}
	if err := temp.Chmod(0o644); err != nil {
		_ = temp.Close()
		return fmt.Errorf("setting lyrics sidecar permissions: %w", err)
	}
	if err := temp.Close(); err != nil {
		return fmt.Errorf("closing lyrics sidecar: %w", err)
	}
	if err := os.Rename(tempName, target); err != nil {
		return fmt.Errorf("installing lyrics sidecar: %w", err)
	}
	return nil
}

func rankLRCLIBRecords(records []LRCLIBRecord, mf *model.MediaFile) {
	for i := range records {
		records[i].Recommended = isRecommendedLRCLIBRecord(records[i], mf)
	}
	slices.SortStableFunc(records, func(a, b LRCLIBRecord) int {
		aRank := lrclibRank(a, mf)
		bRank := lrclibRank(b, mf)
		for i := range aRank {
			if aRank[i] > bRank[i] {
				return -1
			}
			if aRank[i] < bRank[i] {
				return 1
			}
		}
		return 0
	})
}

func lrclibRank(record LRCLIBRecord, mf *model.MediaFile) [8]int {
	durationDelta := math.Abs(record.Duration - float64(mf.Duration))
	return [8]int{
		boolInt(record.Recommended),
		boolInt(normalizeLRCLIBText(record.TrackName) == normalizeLRCLIBText(mf.Title)),
		boolInt(metadataMatches(record.ArtistName, mf.Artist)),
		boolInt(metadataMatches(record.AlbumName, mf.Album)),
		boolInt(durationDelta <= lrclibDurationLimit.Seconds()),
		boolInt(hasSyncedLyrics(&record)),
		boolInt(hasPlainLyrics(&record)),
		-int(math.Round(durationDelta * 100)),
	}
}

func isRecommendedLRCLIBRecord(record LRCLIBRecord, mf *model.MediaFile) bool {
	return isAcceptableLRCLIBRecord(record, mf) && hasSyncedLyrics(&record)
}

func isAcceptableLRCLIBRecord(record LRCLIBRecord, mf *model.MediaFile) bool {
	return normalizeLRCLIBText(record.TrackName) == normalizeLRCLIBText(mf.Title) &&
		metadataMatches(record.ArtistName, mf.Artist) &&
		metadataMatches(record.AlbumName, mf.Album) &&
		math.Abs(record.Duration-float64(mf.Duration)) <= lrclibDurationLimit.Seconds()
}

func metadataMatches(recordValue, trackValue string) bool {
	if strings.TrimSpace(trackValue) == "" {
		return true
	}
	return normalizeLRCLIBText(recordValue) == normalizeLRCLIBText(trackValue)
}

func normalizeLRCLIBText(value string) string {
	return strings.ToLower(strings.Join(strings.Fields(value), " "))
}

func boolInt(value bool) int {
	if value {
		return 1
	}
	return 0
}

func hasSyncedLyrics(record *LRCLIBRecord) bool {
	return record != nil && record.SyncedLyrics != nil && strings.TrimSpace(*record.SyncedLyrics) != ""
}

func hasPlainLyrics(record *LRCLIBRecord) bool {
	return record != nil && record.PlainLyrics != nil && strings.TrimSpace(*record.PlainLyrics) != ""
}

func lyricText(record *LRCLIBRecord) string {
	if hasSyncedLyrics(record) {
		return *record.SyncedLyrics
	}
	if hasPlainLyrics(record) {
		return *record.PlainLyrics
	}
	return ""
}

func firstDownloadableRecord(records []LRCLIBRecord, mf *model.MediaFile) *LRCLIBRecord {
	for i := range records {
		if isAcceptableLRCLIBRecord(records[i], mf) && lyricText(&records[i]) != "" {
			return &records[i]
		}
	}
	return nil
}

func deduplicateLRCLIBRecords(records []LRCLIBRecord) []LRCLIBRecord {
	seen := make(map[int64]struct{}, len(records))
	result := make([]LRCLIBRecord, 0, len(records))
	for _, record := range records {
		if _, exists := seen[record.ID]; exists {
			continue
		}
		seen[record.ID] = struct{}{}
		result = append(result, record)
	}
	return result
}
