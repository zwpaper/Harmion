package nativeapi

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/model/request"
)

const (
	endlessPlaybackPreferenceKey = "ui.endlessPlayback"
	downloadLyricsPreferenceKey  = "ui.downloadLyrics"
)

type userPreferencesResponse struct {
	// A null value means this preference has not been saved on the server yet.
	EndlessPlayback *bool `json:"endlessPlayback"`
	DownloadLyrics  *bool `json:"downloadLyrics"`
}

type updateUserPreferencesPayload struct {
	EndlessPlayback *bool `json:"endlessPlayback"`
	DownloadLyrics  *bool `json:"downloadLyrics"`
}

func (api *Router) addUserPreferencesRoute(r chi.Router) {
	r.Route("/user/preferences", func(r chi.Router) {
		r.Get("/", getUserPreferences(api.ds))
		r.Put("/", updateUserPreferences(api.ds))
	})
}

func authenticatedUser(w http.ResponseWriter, r *http.Request) (model.User, bool) {
	user, ok := request.UserFrom(r.Context())
	if !ok {
		http.Error(w, "authentication required", http.StatusUnauthorized)
	}
	return user, ok
}

func getUserPreferences(ds model.DataStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user, ok := authenticatedUser(w, r)
		if !ok {
			return
		}

		endlessPlayback, err := readBoolPreference(ds, r, user.ID, endlessPlaybackPreferenceKey)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}
		downloadLyrics, err := readBoolPreference(ds, r, user.ID, downloadLyricsPreferenceKey)
		if err != nil {
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(userPreferencesResponse{
			EndlessPlayback: endlessPlayback,
			DownloadLyrics:  downloadLyrics,
		}); err != nil {
			log.Error(r.Context(), "Error encoding user preferences", err)
		}
	}
}

func updateUserPreferences(ds model.DataStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		user, ok := authenticatedUser(w, r)
		if !ok {
			return
		}

		var payload updateUserPreferencesPayload
		decoder := json.NewDecoder(r.Body)
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&payload); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}
		if payload.EndlessPlayback == nil && payload.DownloadLyrics == nil {
			http.Error(w, "at least one preference is required", http.StatusBadRequest)
			return
		}

		if payload.EndlessPlayback != nil {
			if err := putBoolPreference(ds, r, user.ID, endlessPlaybackPreferenceKey, *payload.EndlessPlayback); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
		}
		if payload.DownloadLyrics != nil {
			if err := putBoolPreference(ds, r, user.ID, downloadLyricsPreferenceKey, *payload.DownloadLyrics); err != nil {
				http.Error(w, err.Error(), http.StatusInternalServerError)
				return
			}
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func readBoolPreference(ds model.DataStore, r *http.Request, userID, key string) (*bool, error) {
	value, err := ds.UserProps(r.Context()).Get(userID, key)
	switch {
	case errors.Is(err, model.ErrNotFound):
		// Keep this nil so the UI can migrate its existing local preference.
		return nil, nil
	case err != nil:
		log.Error(r.Context(), "Error reading user preference", "key", key, err)
		return nil, err
	default:
		parsed, err := strconv.ParseBool(value)
		if err != nil {
			log.Error(r.Context(), "Invalid boolean user preference", "key", key, "value", value, err)
			return nil, errors.New("invalid stored preference")
		}
		return &parsed, nil
	}
}

func putBoolPreference(ds model.DataStore, r *http.Request, userID, key string, enabled bool) error {
	if err := ds.UserProps(r.Context()).Put(userID, key, strconv.FormatBool(enabled)); err != nil {
		log.Error(r.Context(), "Error updating user preference", "key", key, err)
		return err
	}
	return nil
}
