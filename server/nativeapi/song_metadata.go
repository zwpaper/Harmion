package nativeapi

import (
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/navidrome/navidrome/log"
	"github.com/navidrome/navidrome/model"
	"github.com/navidrome/navidrome/utils/str"
)

type songMetadataUpdate struct {
	Title         string `json:"title"`
	Artist        string `json:"artist"`
	Album         string `json:"album"`
	AlbumArtist   string `json:"albumArtist"`
	Genre         string `json:"genre"`
	Year          int    `json:"year"`
	Date          string `json:"date"`
	OriginalYear  int    `json:"originalYear"`
	OriginalDate  string `json:"originalDate"`
	ReleaseYear   int    `json:"releaseYear"`
	ReleaseDate   string `json:"releaseDate"`
	TrackNumber   int    `json:"trackNumber"`
	DiscNumber    int    `json:"discNumber"`
	DiscSubtitle  string `json:"discSubtitle"`
	Compilation   bool   `json:"compilation"`
	Comment       string `json:"comment"`
	BPM           *int   `json:"bpm"`
	CatalogNumber string `json:"catalogNum"`
}

func updateSongMetadata(ds model.DataStore) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		var payload songMetadataUpdate
		if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		payload.Title = strings.TrimSpace(payload.Title)
		if payload.Title == "" {
			http.Error(w, "title is required", http.StatusBadRequest)
			return
		}
		if payload.Year < 0 || payload.OriginalYear < 0 || payload.ReleaseYear < 0 ||
			payload.TrackNumber < 0 || payload.DiscNumber < 0 ||
			(payload.BPM != nil && *payload.BPM < 0) {
			http.Error(w, "numeric metadata values cannot be negative", http.StatusBadRequest)
			return
		}

		ctx := r.Context()
		repo := ds.MediaFile(ctx)
		song, err := repo.GetWithParticipants(chi.URLParam(r, "id"))
		if err != nil {
			if errors.Is(err, model.ErrNotFound) {
				http.Error(w, err.Error(), http.StatusNotFound)
				return
			}
			log.Error(ctx, "Error loading song metadata", err)
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		applySongMetadataUpdate(song, payload)
		if err := repo.Put(song); err != nil {
			log.Error(ctx, "Error updating song metadata", "id", song.ID, err)
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(song); err != nil {
			log.Error(ctx, "Error encoding updated song metadata", "id", song.ID, err)
		}
	}
}

func applySongMetadataUpdate(song *model.MediaFile, update songMetadataUpdate) {
	song.Title = update.Title
	song.Artist = strings.TrimSpace(update.Artist)
	song.Album = strings.TrimSpace(update.Album)
	song.AlbumArtist = strings.TrimSpace(update.AlbumArtist)
	song.Genre = strings.TrimSpace(update.Genre)
	song.Year = update.Year
	song.Date = strings.TrimSpace(update.Date)
	song.OriginalYear = update.OriginalYear
	song.OriginalDate = strings.TrimSpace(update.OriginalDate)
	song.ReleaseYear = update.ReleaseYear
	song.ReleaseDate = strings.TrimSpace(update.ReleaseDate)
	song.TrackNumber = update.TrackNumber
	song.DiscNumber = update.DiscNumber
	song.DiscSubtitle = strings.TrimSpace(update.DiscSubtitle)
	song.Compilation = update.Compilation
	song.Comment = strings.TrimSpace(update.Comment)
	song.BPM = update.BPM
	song.CatalogNum = strings.TrimSpace(update.CatalogNumber)

	song.OrderTitle = str.SanitizeFieldForSorting(song.Title)
	song.OrderAlbumName = str.SanitizeFieldForSortingNoArticle(song.Album)
	song.OrderArtistName = str.SanitizeFieldForSortingNoArticle(song.Artist)
	song.OrderAlbumArtistName = str.SanitizeFieldForSortingNoArticle(song.AlbumArtist)

	updatePrimaryParticipant(song, model.RoleArtist, song.Artist)
	updatePrimaryParticipant(song, model.RoleAlbumArtist, song.AlbumArtist)

	if song.Tags == nil {
		song.Tags = model.Tags{}
	}
	if song.Genre == "" {
		delete(song.Tags, model.TagGenre)
	} else {
		song.Tags[model.TagGenre] = []string{song.Genre}
	}
}

func updatePrimaryParticipant(song *model.MediaFile, role model.Role, name string) {
	participants := song.Participants[role]
	if len(participants) == 0 {
		return
	}
	participants[0].Name = name
	participants[0].OrderArtistName = str.SanitizeFieldForSortingNoArticle(name)
	song.Participants[role] = participants
}
