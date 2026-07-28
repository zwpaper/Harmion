import React from 'react'
import { Route } from 'react-router-dom'
import Personal from './personal/Personal'
import NowPlaying from './nowplaying'

const routes = [
  <Route exact path="/personal" render={() => <Personal />} key={'personal'} />,
  <Route
    exact
    path="/now-playing"
    render={() => <NowPlaying />}
    key={'now-playing'}
  />,
]

export default routes
