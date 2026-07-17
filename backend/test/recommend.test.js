import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { recommendationsFor } from '../src/recommend.js'

test('preferred genre ranks first and completed movie is penalized', () => {
  const db = new DatabaseSync(':memory:')
  db.exec(`CREATE TABLE genres(id INTEGER,name TEXT); CREATE TABLE movies(id INTEGER,title TEXT,year INTEGER,status TEXT,poster_path TEXT,hls_path TEXT,subtitle_path TEXT); CREATE TABLE movie_genres(movie_id INTEGER,genre_id INTEGER); CREATE TABLE user_genres(user_id INTEGER,genre_id INTEGER); CREATE TABLE progress(user_id INTEGER,movie_id INTEGER,percent INTEGER); CREATE TABLE watchlist(user_id INTEGER,movie_id INTEGER); INSERT INTO genres VALUES(1,'Bí ẩn'),(2,'Tâm lý'); INSERT INTO movies VALUES(1,'A',2025,'published',NULL,NULL,NULL),(2,'B',2025,'published',NULL,NULL,NULL); INSERT INTO movie_genres VALUES(1,1),(2,2); INSERT INTO user_genres VALUES(1,1); INSERT INTO progress VALUES(1,1,100);`)
  const result = recommendationsFor(db, 1)
  assert.equal(result[0].title, 'B')
  assert.ok(result[1].match < result[0].match)
})
