export const packs = {
  'Movies & TV': [
    'Titanic', 'Jurassic Park', 'Harry Potter', 'Star Wars', 'The Lion King',
    'Finding Nemo', 'Spider-Man', 'Jaws', 'Frozen', 'The Matrix',
    'Up', 'Shrek', 'Avatar', 'Toy Story', 'Lord of the Rings',
    'Squid Game', 'Stranger Things', 'Avengers', 'Inside Out', 'WALL-E',
    'Ghostbusters', 'E.T.', 'Kung Fu Panda', 'Monsters Inc', 'Pirates of the Caribbean',
    'Godzilla', 'Ratatouille', 'Back to the Future', 'Batman', 'Minions',
  ],
  'Wedding Night': [
    'Wedding Cake', 'Bouquet', 'Wedding Ring', 'Champagne', 'Tea Ceremony',
    'Ang Bao', 'Tuxedo', 'Bridal Veil', 'First Dance', 'Bow Tie',
    'Honeymoon', 'Diamond', 'Confetti', 'Proposal', 'Wedding Dress',
    'Photo Booth', 'Sparkler', 'Toast', 'Heart', 'Limousine',
    'Ring Box', 'Balloons', 'Fireworks', 'Love Letter',
  ],
  'Cartoons & Anime': [
    'SpongeBob', 'Pikachu', 'Totoro', 'Doraemon', 'Hello Kitty',
    'Kirby', 'Snoopy', 'Mickey Mouse', 'Stitch', 'Naruto',
    'Goku', 'Luffy', 'Sailor Moon', 'Crayon Shin-chan', 'Winnie the Pooh',
    'Peppa Pig', 'Patrick Star', 'Garfield', 'Pac-Man', 'Sonic',
    'Mario', 'Olaf', 'Homer Simpson', 'Tom and Jerry', 'Powerpuff Girls',
    'Chopper', 'Gojo', 'Miffy', 'Cinnamoroll', 'Gudetama',
  ],
  'Video Games': [
    'Minecraft Creeper', 'Poké Ball', 'Among Us', 'Tetris', 'Angry Birds',
    'Flappy Bird', 'Super Mushroom', 'Space Invader', 'Game Boy', 'Controller',
    'Blue Shell', 'Health Potion', 'Buster Sword', 'Triforce', 'Portal Gun',
    'Joystick', 'VR Headset', 'Roblox', 'Plants vs Zombies', 'Goomba',
    'Master Sword', 'Snorlax', 'Companion Cube', 'Chocobo',
  ],
  'Singapore & Food': [
    'Merlion', 'Kaya Toast', 'Bubble Tea', 'Durian', 'Chili Crab', 'MRT', 'Ramen',
    'Croissant', 'Marina Bay Sands', 'Singapore Flyer', 'Supertree', 'Otter',
    'Hawker Centre', 'Satay', 'Chicken Rice', 'Ice Kacang', 'Roti Prata', 'Laksa',
    'Pineapple Tart', 'Kopi', 'Bao', 'Sushi', 'Pizza', 'Cupcake', 'Watermelon',
    'Hot Pot', 'Ice Cream Cone', 'Dragon Fruit', 'French Fries', 'Coconut',
  ],
  Animals: [
    'Elephant', 'Giraffe', 'Flamingo', 'Jellyfish', 'Penguin', 'Crocodile', 'Lion',
    'Rabbit', 'Butterfly', 'Octopus', 'Snail', 'Cat', 'Pufferfish', 'Gorilla',
    'Peacock', 'Starfish', 'Shark', 'Owl', 'Turtle', 'Kangaroo', 'Bat', 'Sloth',
    'Duck', 'Bee', 'Chameleon', 'Walrus', 'Seahorse', 'Camel', 'Whale', 'Dinosaur',
  ],
  'Objects & Actions': [
    'Roller Coaster', 'Skateboarding', 'Flying a Kite', 'Rocket', 'Bicycle',
    'Brushing Teeth', 'Umbrella', 'Alarm Clock', 'Surfing', 'Castle', 'Guitar',
    'Taking a Selfie', 'Fishing', 'Tent', 'Hot Air Balloon', 'Scissors', 'Crown',
    'Headphones', 'Blowing Bubbles', 'Volcano', 'Juggling', 'Camping', 'Windmill',
    'Dancing', 'Skipping Rope', 'Treasure Chest', 'Snowman', 'Swimming', 'Toaster', 'Robot',
  ],
};

export const mixed = 'All Mixed';

export function createDeck(category = mixed) {
  const words = category === mixed ? Object.values(packs).flat() : packs[category];
  if (!Array.isArray(words)) throw new RangeError('Unknown pack');
  let remaining = [];
  let last;
  return () => {
    if (!remaining.length) {
      remaining = [...words];
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      if (remaining.at(-1) === last) {
        [remaining[0], remaining[remaining.length - 1]] = [last, remaining[0]];
      }
    }
    last = remaining.pop();
    return last;
  };
}
