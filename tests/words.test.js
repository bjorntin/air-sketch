import test from 'node:test';
import assert from 'node:assert/strict';
import { createDeck, packs, mixed } from '../public/src/words.js';

test('eight packs have the intended sizes and signature prompts', () => {
  assert.equal(mixed, 'All Mixed');
  const expected = {
    'Movies & TV': [30, 'Titanic', 'Harry Potter', 'Batman', 'Shrek'],
    Marvel: [30, 'Spider-Man', 'Iron Man', 'Captain America Shield', "Thor's Hammer"],
    'Disney & Pixar': [30, 'Mickey Mouse', 'WALL-E', 'Finding Nemo', 'Toy Story'],
    'Cartoons & Anime': [30, 'SpongeBob', 'Pikachu', 'Totoro', 'Kirby', 'Doraemon'],
    'Video Games': [24, 'Minecraft Creeper', 'Poké Ball', 'Among Us', 'Tetris', 'Snorlax'],
    'Singapore & Food': [30, 'Merlion', 'Kaya Toast', 'Bubble Tea', 'Durian', 'Chili Crab', 'MRT'],
    Animals: [30, 'Elephant', 'Penguin', 'Giraffe'],
    'Objects & Actions': [36, 'Badminton', 'Table Tennis', 'Swimming', 'Archery', 'Taking a Selfie'],
  };
  assert.deepEqual(Object.keys(packs), Object.keys(expected));
  for (const [name, [size, ...prompts]] of Object.entries(expected)) {
    assert.equal(packs[name].length, size, name);
    for (const prompt of prompts) assert.ok(packs[name].includes(prompt), prompt);
  }
  assert.throws(() => createDeck('Unknown'), RangeError);
});

test('All Mixed has 240 distinct prompts even ignoring case, spacing and punctuation', () => {
  const seen = new Set();
  for (const word of Object.values(packs).flat()) {
    const key = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    assert.ok(key && !seen.has(key), word);
    seen.add(key);
  }
  assert.equal(seen.size, 240);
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
