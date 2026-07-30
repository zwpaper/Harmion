package core

import (
	"github.com/google/wire"
	"github.com/zwpaper/harmion/core/agents"
	"github.com/zwpaper/harmion/core/external"
	"github.com/zwpaper/harmion/core/ffmpeg"
	"github.com/zwpaper/harmion/core/lyrics"
	"github.com/zwpaper/harmion/core/matcher"
	"github.com/zwpaper/harmion/core/metrics"
	"github.com/zwpaper/harmion/core/playback"
	"github.com/zwpaper/harmion/core/playlists"
	"github.com/zwpaper/harmion/core/scrobbler"
	"github.com/zwpaper/harmion/core/stream"
)

var Set = wire.NewSet(
	stream.NewMediaStreamer,
	stream.GetTranscodingCache,
	NewArchiver,
	NewPlayers,
	NewShare,
	playlists.NewPlaylists,
	NewLibrary,
	NewUser,
	NewMaintenance,
	NewImageUploadService,
	wire.Bind(new(playlists.ImageUploadService), new(ImageUploadService)),
	stream.NewTranscodeDecider,
	agents.GetAgents,
	external.NewProvider,
	matcher.New,
	wire.Bind(new(external.Agents), new(*agents.Agents)),
	ffmpeg.New,
	scrobbler.GetPlayTracker,
	playback.GetInstance,
	metrics.GetInstance,
	lyrics.NewLyrics,
)
