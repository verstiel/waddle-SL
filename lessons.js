// What each lesson teaches, and what earns an achievement.
// Topics are the choices on the Study page. Each lesson belongs to one topic.
const TOPICS = [
  { page: 'letters', name: 'Letters', about: 'Spell out names and words, one letter at a time.' },
  { page: 'signs', name: 'Everyday Signs', about: 'Signs for whole words you can use right away.' },
  { page: 'questions', name: 'Questions', about: 'Ask about people, places, times and reasons.' },
  { page: 'family', name: 'Family', about: 'Signs for the people at home.' },
  { page: 'feelings', name: 'Feelings', about: 'Say how you feel. Your face is part of these signs.' },
  { page: 'school', name: 'School', about: 'Signs for class and schoolwork.' },
  { page: 'food', name: 'Food', about: 'Signs for snacks, drinks and being hungry.' },
  { page: 'hanging-out', name: 'Hanging Out', about: 'Signs for free time with friends.' },
];

// Games are quizzes with nothing to learn first. What they ask is picked fresh each round.
const FREE = { id: 'FREE', page: 'free', name: 'Free For All', size: 10, known: 7 }; // everything mixed
const SPELL = { id: 'SPELL', page: 'spell', name: 'Spell It', size: 6, // she spells a word, the learner picks it
  // J and Z are left out because they move. No word has a double letter.
  words: ['CAT', 'DOG', 'SUN', 'BUS', 'RED', 'HAT', 'BED', 'CUP', 'FOX', 'PEN', 'MAP', 'BAG',
    'FISH', 'BIRD', 'CAKE', 'BLUE', 'SNOW', 'DUCK', 'BOAT', 'STAR', 'SWIM', 'LOVE', 'MILK', 'GAME'] };
const GAMES = [FREE, SPELL];

// Letter lessons were once smaller. Progress saved from these still counts.
const OLD_LETTER_LESSONS = ['ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQR', 'STU', 'VWX', 'YZ'];

const LESSONS = [
  ...['ABCDE', 'FGHIJ', 'KLMNO', 'PQRST', 'UVWXYZ'].map(set => ({
    id: set, name: [...set].join(' '), topic: 'letters', kind: 'letter', signs: [...set],
  })),
  { id: 'WORDS1', name: 'First words', topic: 'signs', kind: 'sign', signs: ['HELLO', 'THANKYOU', 'YES'] },
  { id: 'WORDS2', name: 'Being polite', topic: 'signs', kind: 'sign', signs: ['PLEASE', 'SORRY', 'NO'] },
  { id: 'WORDS3', name: 'Meeting people', topic: 'signs', kind: 'sign', signs: ['NAME', 'FRIEND', 'HELP'] },
  { id: 'WORDS4', name: 'Things you need', topic: 'signs', kind: 'sign', signs: ['EAT', 'DRINK', 'MORE', 'BATHROOM'] },
  { id: 'ASK1', name: 'People and places', topic: 'questions', kind: 'sign', signs: ['WHO', 'WHAT', 'WHERE'] },
  { id: 'ASK2', name: 'Times and reasons', topic: 'questions', kind: 'sign', signs: ['WHEN', 'WHY', 'HOW'] },
  { id: 'FAMILY1', name: 'Parents and siblings', topic: 'family', kind: 'sign', signs: ['MOM', 'DAD', 'SISTER', 'BROTHER'] },
  { id: 'FAMILY2', name: 'Grandparents', topic: 'family', kind: 'sign', signs: ['GRANDMA', 'GRANDPA'] },
  { id: 'FEEL1', name: 'Good and bad moods', topic: 'feelings', kind: 'sign', signs: ['HAPPY', 'SAD', 'ANGRY'] },
  { id: 'FEEL2', name: 'More feelings', topic: 'feelings', kind: 'sign', signs: ['TIRED', 'EXCITED', 'SCARED'] },
  { id: 'SCHOOL1', name: 'In class', topic: 'school', kind: 'sign', signs: ['LEARN', 'STUDENT', 'TEACHER'] },
  { id: 'SCHOOL2', name: 'Schoolwork', topic: 'school', kind: 'sign', signs: ['CLASS', 'BOOK', 'HOMEWORK'] },
  { id: 'FOOD1', name: 'Food and drinks', topic: 'food', kind: 'sign', signs: ['WATER', 'MILK', 'PIZZA', 'APPLE'] },
  { id: 'FOOD2', name: 'Hungry or full', topic: 'food', kind: 'sign', signs: ['HUNGRY', 'FULL'] },
  { id: 'FUN1', name: 'Things to do', topic: 'hanging-out', kind: 'sign', signs: ['GAME', 'MUSIC', 'MOVIE'] },
  { id: 'FUN2', name: 'Having a good time', topic: 'hanging-out', kind: 'sign', signs: ['PHONE', 'PLAY', 'FUN'] },
];

// have(facts) returns how far along the learner is, up to goal.
const ACHIEVEMENTS = [
  { name: 'First splash', how: 'Finish your first lesson', goal: 1, have: f => f.lessons },
  { name: 'Clean sweep', how: 'Get every answer right in a lesson', goal: 1, have: f => f.perfect },
  { name: 'Say hello', how: 'Finish First words', goal: 1, have: f => f.words },
  { name: 'Regular swimmer', how: 'Practice on 3 different days', goal: 3, have: f => f.days },
  { name: 'Halfway across', how: 'Learn 13 letters', goal: 13, have: f => f.letters },
  { name: 'A to Z', how: 'Learn all 26 letters', goal: 26, have: f => f.letters },
  { name: 'Curious bird', how: 'Finish both Questions lessons', goal: 2, have: f => f.topic('questions') },
  { name: 'Whole colony', how: 'Finish both Family lessons', goal: 2, have: f => f.topic('family') },
  { name: 'Big feelings', how: 'Finish both Feelings lessons', goal: 2, have: f => f.topic('feelings') },
  { name: 'Spelling fish', how: 'Get all 6 words right in a round of Spell It', goal: 1, have: f => f.spelled },
  { name: 'Deep diver', how: 'Learn 40 signs', goal: 40, have: f => f.signs },
  { name: 'Whole ocean', how: 'Learn all 75 signs', goal: 75, have: f => f.signs },
];
