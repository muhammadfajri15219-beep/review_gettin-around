export type TransportCategory = 'land' | 'water' | 'air';

export interface TransportItem {
  id: string;
  letter: string;
  label: string;
  aliases: string[];
  category: TransportCategory;
  clue: string;
  exampleSentence: string;
}

export const TRANSPORT_ITEMS: TransportItem[] = [
  {
    id: 'car',
    letter: 'a',
    label: 'Car',
    aliases: ['car', 'sedan'],
    category: 'land',
    clue: 'A four-wheeled family vehicle on the road.',
    exampleSentence: 'You must wear a seatbelt in a car.',
  },
  {
    id: 'motorbike',
    letter: 'b',
    label: 'Motorbike',
    aliases: ['motorbike', 'motorcycle', 'scooter'],
    category: 'land',
    clue: 'A two-wheeled vehicle with an engine and headlight.',
    exampleSentence: 'You must wear a helmet on a motorbike.',
  },
  {
    id: 'bicycle',
    letter: 'c',
    label: 'Bicycle',
    aliases: ['bicycle', 'bike'],
    category: 'land',
    clue: 'Two wheels powered by pedaling, no engine.',
    exampleSentence: 'Ride your bicycle safely in the bike lane.',
  },
  {
    id: 'bus',
    letter: 'd',
    label: 'Bus',
    aliases: ['bus', 'city bus'],
    category: 'land',
    clue: 'A large public vehicle that stops at city bus stops.',
    exampleSentence: 'Wait in line before getting on the bus.',
  },
  {
    id: 'train',
    letter: 'e',
    label: 'Train',
    aliases: ['train', 'commuter train'],
    category: 'land',
    clue: 'Runs on railway tracks above ground between stations.',
    exampleSentence: 'Stand behind the yellow line at the train station.',
  },
  {
    id: 'subway',
    letter: 'f',
    label: 'Subway',
    aliases: ['subway', 'metro', 'underground'],
    category: 'land',
    clue: 'An underground city train inside a tunnel station.',
    exampleSentence: 'Mind the gap when boarding the subway.',
  },
  {
    id: 'tuk-tuk',
    letter: 'g',
    label: 'Tuk-tuk',
    aliases: ['tuk-tuk', 'tuktuk', 'tuk tuk', 'bajaj'],
    category: 'land',
    clue: 'A colourful three-wheeled motorized taxi.',
    exampleSentence: 'Hold on tight when riding a tuk-tuk.',
  },
  {
    id: 'minibus',
    letter: 'h',
    label: 'Minibus',
    aliases: ['minibus', 'mini bus', 'coach', 'van'],
    category: 'land',
    clue: 'A compact white passenger bus for small groups.',
    exampleSentence: 'We mustn’t stand up while the minibus is moving.',
  },
  {
    id: 'walk',
    letter: 'i',
    label: 'Walk',
    aliases: ['walk', 'on foot', 'walking'],
    category: 'land',
    clue: 'Moving on foot across a zebra crossing.',
    exampleSentence: 'Look left and right before you walk across the street.',
  },
  {
    id: 'boat',
    letter: 'j',
    label: 'Boat',
    aliases: ['boat', 'ferry', 'ship'],
    category: 'water',
    clue: 'Travels across rivers, harbours, and the sea.',
    exampleSentence: 'You can take a boat across the water.',
  },
  {
    id: 'aeroplane',
    letter: 'k',
    label: 'Aeroplane',
    aliases: ['aeroplane', 'airplane', 'plane'],
    category: 'air',
    clue: 'Flies high through the clouds with wings.',
    exampleSentence: 'Turn off your phone before the aeroplane takes off.',
  },
  {
    id: 'tram',
    letter: 'l',
    label: 'Tram',
    aliases: ['tram', 'streetcar', 'trolley'],
    category: 'land',
    clue: 'An electric rail vehicle sharing city streets.',
    exampleSentence: 'You must buy a ticket before riding the tram.',
  },
];

export interface DirectionPair {
  id: string;
  number: number;
  word: string;
  matchLetter: string;
  description: string;
  symbol: 'stop' | 'go' | 'straight' | 'left' | 'right' | 'turn';
}

export const DIRECTION_PAIRS: DirectionPair[] = [
  {
    id: 'stop',
    number: 1,
    word: 'Stop',
    matchLetter: 'a',
    description: "Means stay or don't move.",
    symbol: 'stop',
  },
  {
    id: 'go',
    number: 2,
    word: 'Go',
    matchLetter: 'd',
    description: 'Means moving forward.',
    symbol: 'go',
  },
  {
    id: 'straight',
    number: 3,
    word: 'Straight',
    matchLetter: 'e',
    description: 'Means do not turn or stay in line.',
    symbol: 'straight',
  },
  {
    id: 'left',
    number: 4,
    word: 'Left',
    matchLetter: 'c',
    description: 'Means the opposite of right.',
    symbol: 'left',
  },
  {
    id: 'right',
    number: 5,
    word: 'Right',
    matchLetter: 'b',
    description: 'Means the opposite of left.',
    symbol: 'right',
  },
  {
    id: 'turn',
    number: 6,
    word: 'Turn',
    matchLetter: 'f',
    description: 'Means changing direction.',
    symbol: 'turn',
  },
];

export interface ImperativeItem {
  id: string;
  letter: string;
  incorrectSentence: string;
  tokens: string[];
  mistakeIndex: number;
  mistakeWord: string;
  replacementOptions: string[];
  correctReplacement: string;
  correctedSentence: string;
  grammarTip: string;
}

export const IMPERATIVE_ITEMS: ImperativeItem[] = [
  {
    id: 'imp-a',
    letter: 'a',
    incorrectSentence: 'Please putting on your shoes now.',
    tokens: ['Please', 'putting', 'on', 'your', 'shoes', 'now.'],
    mistakeIndex: 1,
    mistakeWord: 'putting',
    replacementOptions: ['put', 'puts', 'to put'],
    correctReplacement: 'put',
    correctedSentence: 'Please put on your shoes now.',
    grammarTip: 'Imperatives always use the base verb (V1), never -ing.',
  },
  {
    id: 'imp-b',
    letter: 'b',
    incorrectSentence: 'Does eat your lunch slowly, please!',
    tokens: ['Does', 'eat', 'your', 'lunch', 'slowly,', 'please!'],
    mistakeIndex: 0,
    mistakeWord: 'Does',
    replacementOptions: ['(Remove "Does")', 'Do not', 'Did'],
    correctReplacement: '(Remove "Does")',
    correctedSentence: 'Eat your lunch slowly, please!',
    grammarTip: 'Positive imperatives start directly with the base verb — no "Does".',
  },
  {
    id: 'imp-c',
    letter: 'c',
    incorrectSentence: 'Please to do your homework.',
    tokens: ['Please', 'to', 'do', 'your', 'homework.'],
    mistakeIndex: 1,
    mistakeWord: 'to',
    replacementOptions: ['(Remove "to")', 'doing', 'does'],
    correctReplacement: '(Remove "to")',
    correctedSentence: 'Please do your homework.',
    grammarTip: 'Never put "to" before the base verb in an imperative.',
  },
  {
    id: 'imp-d',
    letter: 'd',
    incorrectSentence: 'To wait for your turn patiently, please!',
    tokens: ['To', 'wait', 'for', 'your', 'turn', 'patiently,', 'please!'],
    mistakeIndex: 0,
    mistakeWord: 'To',
    replacementOptions: ['(Remove "To")', 'Waiting', 'Waits'],
    correctReplacement: '(Remove "To")',
    correctedSentence: 'Wait for your turn patiently, please!',
    grammarTip: 'Start the command directly with "Wait", not "To wait".',
  },
  {
    id: 'imp-e',
    letter: 'e',
    incorrectSentence: 'Helping your friends and be kind!',
    tokens: ['Helping', 'your', 'friends', 'and', 'be', 'kind!'],
    mistakeIndex: 0,
    mistakeWord: 'Helping',
    replacementOptions: ['Help', 'To help', 'Helps'],
    correctReplacement: 'Help',
    correctedSentence: 'Help your friends and be kind!',
    grammarTip: 'Use base verb "Help" to match "be kind".',
  },
];

export interface ObligationPreset {
  id: string;
  type: 'must' | 'mustn\'t';
  phrase: string;
  fullSentence: string;
}

export const OBLIGATION_PRESETS: ObligationPreset[] = [
  { id: 'ob-1', type: 'must', phrase: 'listen carefully to the teacher', fullSentence: 'We must listen carefully to the teacher.' },
  { id: 'ob-2', type: 'must', phrase: 'wear our school uniform neatly', fullSentence: 'We must wear our school uniform neatly.' },
  { id: 'ob-3', type: 'must', phrase: 'do our homework on time', fullSentence: 'We must do our homework on time.' },
  { id: 'ob-4', type: 'must', phrase: 'be polite and help our friends', fullSentence: 'We must be polite and help our friends.' },
  { id: 'ob-5', type: 'must', phrase: 'wait in line patiently', fullSentence: 'We must wait in line patiently.' },
  { id: 'ob-6', type: "mustn't", phrase: 'talk to strangers in crowded places', fullSentence: "We mustn't talk to strangers in crowded places." },
  { id: 'ob-7', type: "mustn't", phrase: 'run inside the classroom', fullSentence: "We mustn't run inside the classroom." },
  { id: 'ob-8', type: "mustn't", phrase: 'leave rubbish on the floor', fullSentence: "We mustn't leave rubbish on the floor." },
  { id: 'ob-9', type: "mustn't", phrase: 'wander off from our family', fullSentence: "We mustn't wander off from our family." },
  { id: 'ob-10', type: "mustn't", phrase: 'forget to buy a ticket on the bus', fullSentence: "We mustn't forget to buy a ticket on the bus." },
];

export interface PencilGrabQuestion {
  id: string;
  letter: string;
  statement: string;
  isTrue: boolean;
  speaker: string;
  explanation: string;
}

export const LISTENING_ACTIVITY_5 = {
  question: 'How did they feel when they arrived at home?',
  acceptableKeywords: ['glad', 'relieved', 'happy', 'safe'],
  answerKey: 'They were glad and relieved.',
};

export const PENCIL_GRAB_QUESTIONS: PencilGrabQuestion[] = [
  {
    id: 'pg-a',
    letter: 'a',
    statement: "Grandma's advice doesn't help them at all.",
    isTrue: false,
    speaker: 'Adit',
    explanation: "False! Adit said that grandma's advice really helped them.",
  },
  {
    id: 'pg-b',
    letter: 'b',
    statement: "It's okay to wander off in crowded places.",
    isTrue: false,
    speaker: 'Emilia',
    explanation: 'False! Emilia said they must always stick together and not wander off, especially in crowded places like the train station.',
  },
  {
    id: 'pg-c',
    letter: 'c',
    statement: "There's nothing wrong with talking to strangers.",
    isTrue: false,
    speaker: 'Otis',
    explanation: "False! Otis said they mustn't forget to follow grandma's rule about not talking to strangers.",
  },
  {
    id: 'pg-d',
    letter: 'd',
    statement: 'They must be responsible and careful.',
    isTrue: true,
    speaker: 'Adit',
    explanation: 'True! Adit reminded everyone: "We must be responsible and careful."',
  },
  {
    id: 'pg-e',
    letter: 'e',
    statement: 'They must finish their chores before going to sleep.',
    isTrue: true,
    speaker: 'Emilia',
    explanation: 'True! Emilia said: "We must finish our chores and then have a good night\'s sleep."',
  },
];

export const VIDEO_REVIEW_QUESTIONS = [
  {
    id: 'rev-a',
    letter: 'A',
    question: 'What does their mom always say to them?',
    answerKey: 'Their mum always says that they must keep their room neat and tidy.',
  },
  {
    id: 'rev-b',
    letter: 'B',
    question: 'What did they plan to do after tidying up?',
    answerKey: 'They were going to take turns to have a quick bath.',
  },
];

export const AUDIO_TRANSCRIPT_LINES = [
  { speaker: 'Adit', text: "Phew! I'm so glad we made it back home safely. Grandma's advice really helped us." },
  { speaker: 'Emilia', text: 'Absolutely. We must always stick together and not wander off, especially in crowded places like the train station.' },
  { speaker: 'Otis', text: "And we mustn't forget to follow her rule about not talking to strangers." },
  { speaker: 'Adit', text: "You're right. We must be cautious and aware of our surroundings." },
  { speaker: 'Emilia', text: "All right then. Now let's tidy up and clean our room." },
  { speaker: 'Otis', text: "You are right! We mustn't leave things lying around. Mom always says we must keep our room neat and tidy. After we tidy up, let's take a turn to have a quick bath." },
  { speaker: 'Adit', text: 'Good idea! Haah, I feel relieved now. But we must remember these rules for our next trip.' },
  { speaker: 'Otis', text: 'Definitely. We must be responsible and careful.' },
  { speaker: 'Emilia', text: "All right, let's get started. We must finish our chores and then have a good night's sleep." },
];

export interface CCQItem {
  id: string;
  label: string;
  question: string;
  options: { key: string; text: string }[];
  correctKey: string;
  explanation: string;
}

export const CONSOLIDATION_CCQS: CCQItem[] = [
  {
    id: 'ccq-a',
    label: 'CCQ A · Vocabulary',
    question: 'Which of these can you take on water?',
    options: [
      { key: 'A', text: 'Tuk-tuk' },
      { key: 'B', text: 'Boat' },
      { key: 'C', text: 'Bicycle' },
    ],
    correctKey: 'B',
    explanation: 'A boat travels on rivers, lakes, and the sea. Tuk-tuks and bicycles travel on land.',
  },
  {
    id: 'ccq-b',
    label: 'CCQ B · Grammar',
    question: 'Is this sentence grammatically correct or incorrect? "You must wearing a seatbelt in a car."',
    options: [
      { key: 'A', text: 'Correct' },
      { key: 'B', text: 'Incorrect' },
    ],
    correctKey: 'B',
    explanation: 'Incorrect! After "must", always use the base verb (V1): "You must wear a seatbelt in a car."',
  },
];

export const WHAT_DO_YOU_THINK_PROMPTS = [
  {
    id: 'wdyt-a',
    letter: 'a',
    question: 'What do you think is the safest mode of transportation? Why?',
    sentenceStarter: 'I think the safest mode of transportation is ______ because ______.',
  },
  {
    id: 'wdyt-b',
    letter: 'b',
    question: 'What transportation would you like to try?',
    sentenceStarter: 'I would like to try riding a ______ because ______.',
  },
  {
    id: 'wdyt-c',
    letter: 'c',
    question: 'Would you like to travel the world? Why or why not?',
    sentenceStarter: 'Yes, I would / No, I wouldn’t like to travel the world because ______.',
  },
];

export interface RubricCriterion {
  id: 'lexical' | 'accuracy' | 'coherence' | 'pronunciation';
  name: string;
  levels: { score: number; descriptor: string }[];
}

export const SPEAKING_RUBRIC: RubricCriterion[] = [
  {
    id: 'lexical',
    name: 'Lexical range',
    levels: [
      { score: 1, descriptor: 'Uses very few and basic words' },
      { score: 2, descriptor: 'Uses a limited variety of words and expressions' },
      { score: 3, descriptor: 'Uses a moderate range of words and phrases' },
      { score: 4, descriptor: 'Utilizes a wide range of words and expressions effectively' },
      { score: 5, descriptor: 'Exhibits an extensive and nuanced vocabulary' },
    ],
  },
  {
    id: 'accuracy',
    name: 'Accuracy',
    levels: [
      { score: 1, descriptor: "Doesn't use grammatical structures" },
      { score: 2, descriptor: 'Attempts to use structures but incorrectly' },
      { score: 3, descriptor: 'Uses some structures correctly' },
      { score: 4, descriptor: 'Uses structures but may show errors' },
      { score: 5, descriptor: 'Uses structures correctly' },
    ],
  },
  {
    id: 'coherence',
    name: 'Coherence and fluency',
    levels: [
      { score: 1, descriptor: 'Pauses lengthily before most words' },
      { score: 2, descriptor: 'Speaks with long pauses' },
      { score: 3, descriptor: 'Speaks at length but with noticeable efforts' },
      { score: 4, descriptor: 'Speaks at length but with small effort, can self-repair' },
      { score: 5, descriptor: 'Speaks at length and without noticeable efforts' },
    ],
  },
  {
    id: 'pronunciation',
    name: 'Pronunciation',
    levels: [
      { score: 1, descriptor: 'Speech is often unintelligible' },
      { score: 2, descriptor: 'Mispronunciation are frequent and cause some difficulty for a listener to understand' },
      { score: 3, descriptor: 'Mispronunciation are made but can be understandable throughout' },
      { score: 4, descriptor: 'Can be understood easily and mispronunciation are very minimum' },
      { score: 5, descriptor: 'Can be understood easily and pronunciation is almost perfect' },
    ],
  },
];
