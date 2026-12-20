import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck, packs, mixed } from '../public/src/words.js';

test('packs cover party themes and requested prompts', () => {
  assert.equal(mixed, 'All Mixed');
  assert.deepEqual(Object.keys(packs), [
    'Movies & TV',
    'Wedding Night',
    'Cartoons & Anime',
    'Video Games',
    'Singapore & Food',
    'Animals',
    'Objects & Actions',
  ]);
  for (const word of ['Titanic', 'Jurassic Park', 'Harry Potter', 'Spider-Man', 'Batman', 'Shrek']) {
    assert.ok(packs['Movies & TV'].includes(word));
  }
  for (const word of ['Wedding Cake', 'Bouquet', 'Tea Ceremony', 'Ang Bao', 'Champagne']) {
    assert.ok(packs['Wedding Night'].includes(word));
  }
  for (const word of ['SpongeBob', 'Pikachu', 'Totoro', 'Kirby', 'Doraemon']) {
    assert.ok(packs['Cartoons & Anime'].includes(word));
  }
  for (const word of ['Minecraft Creeper', 'Poké Ball', 'Among Us', 'Tetris', 'Snorlax']) {
    assert.ok(packs['Video Games'].includes(word));
  }
  for (const word of ['Merlion', 'Kaya Toast', 'Bubble Tea', 'Durian', 'Chili Crab', 'MRT', 'Ramen', 'Croissant']) {
    assert.ok(packs['Singapore & Food'].includes(word));
  }
  assert.throws(() => createDeck('Unknown'), RangeError);
});

for (const [name, words] of Object.entries({ ...packs, [mixed]: Object.values(packs).flat() })) {
  test(name + ' exhausts exactly once per cycle, even across refills', () => {
    const draw = createDeck(name);
    let previous;
    for (let cycle = 0; cycle < 5; cycle++) {
      const batch = Array.from({ length: words.length }, draw);
      assert.equal(new Set(batch).size, words.length);
      assert.deepEqual(new Set(batch), new Set(words));
      assert.notEqual(batch[0], previous);
      previous = batch.at(-1);
    }
  });
}
