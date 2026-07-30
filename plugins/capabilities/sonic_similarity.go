package capabilities

import "github.com/zwpaper/harmion/plugins/types"

// SonicSimilarity provides audio-similarity based track discovery.
//
//harmion:capability name=sonicsimilarity required=true
type SonicSimilarity interface {
	//harmion:export name=harmion_get_sonic_similar_tracks
	GetSonicSimilarTracks(GetSonicSimilarTracksRequest) (SonicSimilarityResponse, error)

	//harmion:export name=harmion_find_sonic_path
	FindSonicPath(FindSonicPathRequest) (SonicSimilarityResponse, error)
}

type GetSonicSimilarTracksRequest struct {
	Song  types.SongRef `json:"song"`
	Count int32         `json:"count"`
}

type FindSonicPathRequest struct {
	StartSong types.SongRef `json:"startSong"`
	EndSong   types.SongRef `json:"endSong"`
	Count     int32         `json:"count"`
}

type SonicSimilarityResponse struct {
	Matches []SonicMatch `json:"matches"`
}

type SonicMatch struct {
	Song       types.SongRef `json:"song"`
	Similarity float64       `json:"similarity"`
}
