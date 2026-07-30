package plugins

import (
	"context"

	"github.com/zwpaper/harmion/core/publicurl"
	"github.com/zwpaper/harmion/model"
	"github.com/zwpaper/harmion/plugins/host"
)

type artworkServiceImpl struct{}

func newArtworkService() host.ArtworkService {
	return &artworkServiceImpl{}
}

func (a *artworkServiceImpl) GetArtistUrl(_ context.Context, id string, size int32) (string, error) {
	artID := model.ArtworkID{Kind: model.KindArtistArtwork, ID: id}
	return publicurl.ImageURL(nil, artID, int(size)), nil
}

func (a *artworkServiceImpl) GetAlbumUrl(_ context.Context, id string, size int32) (string, error) {
	artID := model.ArtworkID{Kind: model.KindAlbumArtwork, ID: id}
	return publicurl.ImageURL(nil, artID, int(size)), nil
}

func (a *artworkServiceImpl) GetTrackUrl(_ context.Context, id string, size int32) (string, error) {
	artID := model.ArtworkID{Kind: model.KindMediaFileArtwork, ID: id}
	return publicurl.ImageURL(nil, artID, int(size)), nil
}

func (a *artworkServiceImpl) GetPlaylistUrl(_ context.Context, id string, size int32) (string, error) {
	artID := model.ArtworkID{Kind: model.KindPlaylistArtwork, ID: id}
	return publicurl.ImageURL(nil, artID, int(size)), nil
}

var _ host.ArtworkService = (*artworkServiceImpl)(nil)
