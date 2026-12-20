export const packs = {
  'Movies & TV': [
    'Titanic', 'Jurassic Park', 'Harry Potter', 'Star Wars', 'Jaws',
    'The Matrix', 'Shrek', 'Lord of the Rings', 'Squid Game', 'Stranger Things',
    'Ghostbusters', 'E.T.', 'Godzilla', 'Back to the Future', 'Batman',
    'Minions', 'King Kong', 'Indiana Jones', 'Kung Fu Panda', 'Transformers',
    'Men in Black', 'Dracula', 'Frankenstein', 'James Bond', 'Scream',
    'Superman', 'The Mummy', 'Barbie', 'The Addams Family', 'The Wizard of Oz',
  ],
  Marvel: [
    'Spider-Man', 'Iron Man', 'Captain America Shield', "Thor's Hammer", 'Hulk',
    'Wolverine', 'Groot', 'Deadpool', 'Black Panther', 'Doctor Strange',
    'Thanos Gauntlet', 'Loki', 'Venom', 'Ant-Man', 'Hawkeye',
    'Rocket Raccoon', 'Magneto', 'Scarlet Witch', 'Daredevil', 'Silver Surfer',
    'Cyclops', 'Star-Lord', 'Green Goblin', 'Doc Ock', 'Nick Fury',
    'Avengers Logo', 'Punisher Skull', 'Moon Knight', 'Storm', 'Ghost Rider',
  ],
  'Disney & Pixar': [
    'Mickey Mouse', 'WALL-E', 'Stitch', 'Olaf', 'Finding Nemo',
    'The Lion King', 'Up', 'Toy Story', 'Buzz Lightyear', 'Woody',
    'Baymax', 'Lightning McQueen', 'Mike Wazowski', 'Winnie the Pooh', 'Elsa',
    'Aladdin', 'Genie Lamp', 'Dumbo', 'Pinocchio', 'Ratatouille',
    'Inside Out', 'Moana', 'Tinker Bell', 'Cinderella', 'Rapunzel',
    'Jack Skellington', 'Donald Duck', 'Goofy', 'Monsters Inc', 'Coco',
  ],
  'Cartoons & Anime': [
    'SpongeBob', 'Pikachu', 'Totoro', 'Doraemon', 'Hello Kitty',
    'Kirby', 'Snoopy', 'Naruto', 'Goku', 'Luffy',
    'Sailor Moon', 'Crayon Shin-chan', 'Peppa Pig', 'Patrick Star', 'Garfield',
    'Pac-Man', 'Sonic', 'Mario', 'Tom and Jerry', 'Powerpuff Girls',
    'Chopper', 'Gojo', 'Miffy', 'Cinnamoroll', 'Gudetama',
    'Scooby-Doo', 'Bugs Bunny', 'Charizard', 'Popeye', 'Pingu',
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
    'Badminton', 'Table Tennis', 'Swimming', 'Basketball', 'Bowling', 'Weightlifting',
    'Archery', 'Boxing', 'Golf', 'Skateboarding', 'Fishing', 'Brushing Teeth',
    'Taking a Selfie', 'Flying a Kite', 'Juggling', 'Surfing', 'Dancing', 'Skipping Rope',
    'Roller Coaster', 'Rocket', 'Bicycle', 'Umbrella', 'Alarm Clock', 'Castle',
    'Guitar', 'Tent', 'Hot Air Balloon', 'Scissors', 'Crown', 'Headphones',
    'Blowing Bubbles', 'Volcano', 'Windmill', 'Treasure Chest', 'Snowman', 'Robot',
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
