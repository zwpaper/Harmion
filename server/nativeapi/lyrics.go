package nativeapi

import (
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	corelyrics "github.com/navidrome/navidrome/core/lyrics"
	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
)

type autoLyricsResponse struct {
	Downloaded bool                     `json:"downloaded"`
	Record     *corelyrics.LRCLIBRecord `json:"record,omitempty"`
}

type downloadLyricsPayload struct {
	LRCLIBID int64 `json:"lrclibId"`
}

func (api *Router) addLyricsRoutes(r chi.Router) {
	r.Route("/song/{id}/lyrics", func(r chi.Router) {
		r.Get("/search", api.searchLyrics)
		r.Post("/auto", api.autoDownloadLyrics)
		r.Put("/", api.downloadLyrics)
	})
}

func (api *Router) searchLyrics(w http.ResponseWriter, r *http.Request) {
	mf, ok := api.lyricsMediaFile(w, r)
	if !ok {
		return
	}
	trackName := strings.TrimSpace(r.URL.Query().Get("trackName"))
	if len(trackName) > 200 {
		http.Error(w, "trackName must be 200 characters or fewer", http.StatusBadRequest)
		return
	}
	records, err := api.lrclib.Search(r.Context(), mf, trackName)
	if err != nil {
		writeLyricsError(w, r, err)
		return
	}
	writeLyricsJSON(w, r, records)
}

func (api *Router) autoDownloadLyrics(w http.ResponseWriter, r *http.Request) {
	mf, ok := api.lyricsMediaFile(w, r)
	if !ok {
		return
	}
	record, downloaded, err := api.lrclib.AutoDownload(r.Context(), mf)
	if err != nil {
		writeLyricsError(w, r, err)
		return
	}
	writeLyricsJSON(w, r, autoLyricsResponse{Downloaded: downloaded, Record: record})
}

func (api *Router) downloadLyrics(w http.ResponseWriter, r *http.Request) {
	mf, ok := api.lyricsMediaFile(w, r)
	if !ok {
		return
	}

	var payload downloadLyricsPayload
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&payload); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}
	if payload.LRCLIBID <= 0 {
		http.Error(w, "lrclibId must be greater than zero", http.StatusBadRequest)
		return
	}

	record, err := api.lrclib.Download(r.Context(), mf, payload.LRCLIBID)
	if err != nil {
		writeLyricsError(w, r, err)
		return
	}
	writeLyricsJSON(w, r, record)
}

func (api *Router) lyricsMediaFile(w http.ResponseWriter, r *http.Request) (*model.MediaFile, bool) {
	mf, err := api.ds.MediaFile(r.Context()).Get(chi.URLParam(r, "id"))
	switch {
	case errors.Is(err, model.ErrNotFound):
		http.Error(w, "song not found", http.StatusNotFound)
		return nil, false
	case err != nil:
		log.Error(r.Context(), "Error loading song for lyrics", err)
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return nil, false
	default:
		return mf, true
	}
}

func writeLyricsError(w http.ResponseWriter, r *http.Request, err error) {
	var lrclibErr *corelyrics.LRCLIBError
	switch {
	case errors.As(err, &lrclibErr):
		if lrclibErr.StatusCode == http.StatusTooManyRequests && lrclibErr.RetryAfter > 0 {
			w.Header().Set("Retry-After", formatRetryAfter(lrclibErr.RetryAfter))
		}
		status := http.StatusBadGateway
		if lrclibErr.StatusCode == http.StatusNotFound {
			status = http.StatusNotFound
		} else if lrclibErr.StatusCode == http.StatusTooManyRequests {
			status = http.StatusTooManyRequests
		}
		http.Error(w, lrclibErr.Error(), status)
	case errors.Is(err, corelyrics.ErrNoDownloadableLyrics):
		http.Error(w, err.Error(), http.StatusUnprocessableEntity)
	default:
		log.Error(r.Context(), "Error downloading lyrics", err)
		http.Error(w, err.Error(), http.StatusInternalServerError)
	}
}

func formatRetryAfter(delay time.Duration) string {
	seconds := int64(math.Ceil(delay.Seconds()))
	return strconv.FormatInt(max(seconds, 0), 10)
}

func writeLyricsJSON(w http.ResponseWriter, r *http.Request, value any) {
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(value); err != nil {
		log.Error(r.Context(), "Error encoding lyrics response", err)
	}
}
