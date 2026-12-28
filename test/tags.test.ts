import assert from 'node:assert/strict'
import { test } from 'node:test'
import { putTag, readTags, sendTags, tagging, tagMatches, tags } from '../src/tags.ts'

const linh = { id: '1', name: 'Linh', username: 'linh' }, dan = { id: '2', name: 'Linh Đan', username: 'linhdan' }
const bao = { id: '3', name: 'Bảo Anh', username: 'bao.anh' }, all = [linh, dan, bao]

test('a tag is typed as a name, sent as a username and read as a name again', () => {
  const typed = putTag('Mai đi nha @bảo a', bao, all)
  assert.equal(typed, 'Mai đi nha @Bảo Anh ')
  assert.equal(sendTags(`${typed}ơi`, all), 'Mai đi nha @bao.anh ơi')
  assert.equal(readTags('Mai đi nha @bao.anh ơi', all), 'Mai đi nha @Bảo Anh ơi')
  assert.equal(sendTags('@Linh Đan, @Linh!', all), '@linhdan, @linh!')
  assert.equal(sendTags('@Linhh', all), '@Linhh')
})
test('two people with one name are told apart by username', () => {
  const other = { id: '4', name: 'Linh', username: 'linh2k1' }
  assert.equal(putTag('@li', other, [linh, other]), '@linh2k1 ')
  assert.equal(sendTags('@Linh', [linh, other]), '@Linh')
})
test('only people at the table are tagged, and an email is not a tag', () => {
  assert.equal(tags('@linh. tới chưa', '1', all), true)
  assert.equal(tags('@linhdan', '1', all), false)
  assert.equal(tags('a@linh', '1', all), false)
  assert.equal(readTags('@nobody hi', all), '@nobody hi')
})
test('suggestions follow the last @, with or without accents, and stop once picked', () => {
  assert.equal(tagging('hi @'), '')
  assert.equal(tagging('hi @Bao A'), 'Bao A')
  assert.equal(tagging('hi @Linh '), null)
  assert.equal(tagging('me@l'), null)
  assert.deepEqual(tagMatches('bao', all), [bao])
  assert.deepEqual(tagMatches('', all), all)
  assert.deepEqual(tagMatches('dan', all), [dan])
})
