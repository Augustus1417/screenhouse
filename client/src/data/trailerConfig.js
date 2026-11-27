// YouTube video IDs keyed by movie id (matches src/data/movies.json).
// The ID is the part of the youtu.be link before "?si=".
export const TRAILER_CONFIG = {
  1: { youtubeId: 'mtC4sjABZNw' },  // Hexed
  2: { youtubeId: 'ILBDFlYMGAY' },  // Look Back (2026)
  3: { youtubeId: 'zN2jvnH4yoQ' },  // Remember (2026)
  4: { youtubeId: '26clQM4CbJI' },  // Status: Rejected
  5: { youtubeId: 'fS35YSjopjE' },  // The Hunger Games: Sunrise on the Reaping
  6: { youtubeId: 'vyISuWUWcFs' },  // Focker In-Law
  7: { youtubeId: 'Rb0mpnxme6c' },  // Laya
  8: { youtubeId: '7vm9wpioT2A' },  // Victorian Psycho
  9: { youtubeId: 'RjEZaUBbUvU' },  // The Further Mis-Adventures of Cliff Booth
  10: { youtubeId: 'HvW_N5p1q44' }, // You Can See Everything
  11: { youtubeId: 'W8q_hYcu-fQ' }, // Wildwood
  12: { youtubeId: 'kw0YhiqOPFg' }, // Godzilla Minus Zero
}

export const getTrailerId = (movieId) => TRAILER_CONFIG[movieId]?.youtubeId ?? null