import movies from './movies.json'

export const CAROUSEL_CONFIG = Object.fromEntries(movies.map((movie) => [movie.id, { backdrop: '' }]))
