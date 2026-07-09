export interface ThemeRoute {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  places: string[];
  moods: string[];
  problems: string[];
  actions: string[];
  helpers: string[];
  resolutions: string[];
  starters: string[];
}

export const THEMES: ThemeRoute[] = [
  {
    id: "courage",
    title: "Courage",
    subtitle: "Brave New Start",
    icon: "🦁",
    color: "from-orange-400 to-amber-600",
    places: ["Dark Forest", "New School", "Tall Mountain", "Deep River", "Spooky Cave", "School Stage"],
    moods: ["Scary and dark", "Exciting and unknown", "Quiet and eerie"],
    problems: [
      "Faces a scary fear",
      "Must go somewhere scary alone",
      "Must try something new and terrifying",
      "Must speak up bravely"
    ],
    actions: [
      "Take a deep breath and try",
      "Imagine being a superhero with a gold shield",
      "Ask a helper for support and hold hands"
    ],
    helpers: ["A brave friend", "A trusted adult", "A loyal pet", "Their own brave heart"],
    resolutions: [
      "Discovered the scary thing wasn't so bad after all",
      "Their internal courage grew bigger",
      "They helped others feel brave too"
    ],
    starters: [
      "Deep inside the misty Dark Forest, on a night full of shadows...",
      "Walking up to the front doors of the giant New School, holding a heavy backpack...",
      "At the very foot of the cold Tall Mountain, looking up at the high clouds..."
    ]
  },
  {
    id: "gratitude",
    title: "Gratitude",
    subtitle: "Grateful Hearts",
    icon: "💝",
    color: "from-rose-400 to-pink-600",
    places: ["Home", "Garden", "School", "Park", "Grandparent's House", "Family Kitchen"],
    moods: ["Warm and cosy", "Happy and sunny", "Peaceful and quiet"],
    problems: [
      "Forgot to say thank you",
      "Took something special for granted",
      "A friend feels unappreciated",
      "Lost something precious"
    ],
    actions: [
      "Write a beautiful heartfelt thank-you note",
      "Say sorry sincerely from the bottom of their heart",
      "Share what they have with someone else"
    ],
    helpers: ["A grateful grandparent", "A kind friend", "A wise teacher"],
    resolutions: [
      "Everyone felt happier and lighter",
      "Hearts grew warmer with loving smiles",
      "They started a beautiful daily gratitude tradition"
    ],
    starters: [
      "On a happy, sunny morning in the family Garden, while of the birds were singing...",
      "In the middle of the school Park, under the shade of a grandfather oak tree...",
      "Sitting at the warm wooden table in Grandparent's House, smelling fresh cookies..."
    ]
  },
  {
    id: "perseverance",
    title: "Perseverance",
    subtitle: "Never Give Up",
    icon: "🐢",
    color: "from-emerald-400 to-teal-600",
    places: ["School", "Sports Field", "Art Room", "Swimming Pool", "Music Room", "Library"],
    moods: ["Tough but hopeful", "Challenging and tiring", "Exciting and competitive"],
    problems: [
      "Keeps failing at something they really want to learn",
      "Wants to quit because it is too hard",
      "The next challenge seems way too difficult",
      "Keeps making the same frustrating mistake"
    ],
    actions: [
      "Try a completely different inventive approach",
      "Break the giant challenge into tiny mini-steps",
      "Ask someone who mastered it for a helpful tip"
    ],
    helpers: ["A supportive coach", "A cheering friend", "Their own stubborn determination"],
    resolutions: [
      "Their hard work and patience finally paid off!",
      "Continuous practice made them much stronger",
      "They realised failure is just part of learning how to win"
    ],
    starters: [
      "Standing on the starting line of the green Sports Field, catching their breath...",
      "Surrounded by colorful paint splashes in the quiet school Art Room...",
      "Staring down at the cool blue water of the Swimming Pool, with toes on the edge..."
    ]
  },
  {
    id: "kindness",
    title: "Kindness",
    subtitle: "Kindness Counts",
    icon: "🤝",
    color: "from-sky-450 to-indigo-600",
    places: ["School", "Playground", "Park", "School Cafeteria", "Neighbourhood", "Home"],
    moods: ["Warm and friendly", "Happy and bright", "Lonely and quiet"],
    problems: [
      "A friend is left out from the game",
      "Unkindness or teasing is happening nearby",
      "Nobody notices someone who is hurting",
      "A new classmate is sitting sad and alone"
    ],
    actions: [
      "Smile warmly and invite them to join in the game",
      "Stand up bravely for someone who needs a voice",
      "Share a favourite toy or lunch without being asked"
    ],
    helpers: ["A kind teacher", "A caring friend", "The whole class joining together"],
    resolutions: [
      "The lonely person felt truly included and smiled",
      "Kindness spread like wild waves through the whole class",
      "A beautiful life-long new friendship began"
    ],
    starters: [
      "During school recess, on a noisy and busy school Playground...",
      "Looking around the quiet Park where the autumn leaves were falling...",
      "Sitting at a long table in the busy and cheerful School Cafeteria..."
    ]
  },
  {
    id: "integrity",
    title: "Integrity",
    subtitle: "Honest Always",
    icon: "💎",
    color: "from-cyan-400 to-blue-600",
    places: ["School", "Home", "Classroom", "Sports Field", "Library", "Shop"],
    moods: ["Quiet and thoughtful", "Uncertain and guilty", "Honest and clear"],
    problems: [
      "Accidentally broke something valuable",
      "Found something special that is not theirs",
      "Tempted to cheat to win a game",
      "Blamed for something they didn't do unfairly"
    ],
    actions: [
      "Tell the truth even though their heart is thumping and scary",
      "Give back what doesn't belong to them immediately",
      "Say sorry with a soft voice and offer to make it right"
    ],
    helpers: ["A wise adult", "An honest friend", "Their own gentle conscience"],
    resolutions: [
      "Trust was fully and beautifully restored",
      "They felt genuinely proud of doing the right thing",
      "Everyone respected and trusted them far more"
    ],
    starters: [
      "Sitting quietly at their wooden desk in the sunny School Classroom...",
      "Looking down at the bright shiny toy left on a shelf at the neighbourhood Shop...",
      "Playing a very close game of soccer on the school Sports Field..."
    ]
  },
  {
    id: "teamwork",
    title: "Teamwork",
    subtitle: "Working Together",
    icon: "🐝",
    color: "from-yellow-400 to-amber-600",
    places: ["School", "Sports Field", "Classroom", "Community Garden", "Playground", "Drama Room"],
    moods: ["Energetic and busy", "Happy and collaborative", "Tense and competitive"],
    problems: [
      "The team is not working together and arguing",
      "Everyone wants to be the boss and no one listens",
      "A giant task requires everyone's hands to succeed",
      "Someone feels left out of the team plan"
    ],
    actions: [
      "Listen carefully to everyone's creative ideas first",
      "Share the big work fairly so everyone has a special job",
      "Compromise and meet happily in the middle"
    ],
    helpers: ["A wise teacher or coach", "The helpful team captain", "The whole group working as one"],
    resolutions: [
      "They won the challenge because they worked as a team",
      "They learned to truly trust and support each other",
      "The team became stronger and closer than ever"
    ],
    starters: [
      "Kneeling down in the fresh organic dirt of the big Community Garden...",
      "Holding scripts and costumes on the wooden stage of the school Drama Room...",
      "Standing in a circle during practice on the school Sports Field..."
    ]
  },
  {
    id: "responsibility",
    title: "Responsibility",
    subtitle: "Care for Our Earth",
    icon: "🌱",
    color: "from-green-400 to-emerald-600",
    places: ["Beach", "Forest", "Park", "School Garden", "Neighbourhood", "School"],
    moods: ["Sad and polluted", "Hopeful and green", "Quiet and mysterious"],
    problems: [
      "A beautiful outdoor place is polluted and untidy",
      "Native forest animals are losing their safe home",
      "The school garden plants are dry and dying",
      "There is too much plastic rubbish on the floor"
    ],
    actions: [
      "Pick up litter with their own hands step-by-step",
      "Plant a strong young tree or bright yellow flowers",
      "Start a happy community environmental clean-up"
    ],
    helpers: ["A nature-loving friend", "A supportive adult helper", "The whole school community"],
    resolutions: [
      "The natural environment became clean, sparkling, and healthy again",
      "Everyone learned to care for the Earth and recycle",
      "They left the world a much better and greener place"
    ],
    starters: [
      "Walking on the golden shores of the sandy Beach, listening to the crashing waves...",
      "Exploring a green clearing in the middle of the school Park...",
      "Watering the tiny green seedlings in the wooden raised beds of the School Garden..."
    ]
  },
  {
    id: "confidence",
    title: "Confidence",
    subtitle: "Believe in Yourself",
    icon: "⭐",
    color: "from-violet-400 to-fuchsia-600",
    places: ["School Stage", "Classroom", "Sports Field", "Art Exhibition", "Tal Show", "School Hall"],
    moods: ["Nervous but exciting", "Bright and hopeful", "Quiet and unsure"],
    problems: [
      "Too shy to try something they love",
      "Deeply thinks they aren't good enough",
      "Afraid of making mistakes in front of a big crowd",
      "Always comparing themselves to other fast learners"
    ],
    actions: [
      "Try their best even with shaking hands and a pounding heart",
      "Encourage themselves like they would cheer on a best friend",
      "Stop comparing, stand up tall, and start doing"
    ],
    helpers: ["A believing best friend", "An encouraging smiling teacher", "Their own strong inner voice"],
    resolutions: [
      "They discovered how incredibly capable they really are",
      "Their confidence grew larger with every single step",
      "They stopped doubting themselves and smiled"
    ],
    starters: [
      "Peeking out from behind the heavy velvet curtains of the giant School Stage...",
      "Holding an instrument ready under the bright lights of the school Talent Show...",
      "Looking at their artwork hung up high on the wall of the school Art Exhibition..."
    ]
  },
  {
    id: "compassion",
    title: "Compassion",
    subtitle: "Help Each Other",
    icon: "🕊️",
    color: "from-teal-400 to-cyan-600",
    places: ["School", "Hospital", "Neighbourhood", "Playground", "Community Centre", "Home"],
    moods: ["Sad and quiet", "Warm and gentle", "Heavy and uncertain"],
    problems: [
      "A dear friend is hurting with a sad heart",
      "Someone is completely lonely and unseen by others",
      "A brand new student is feeling totally lost",
      "A classmate is struggling quietly with a hard task"
    ],
    actions: [
      "Sit with them quietly in beautiful silent friendship",
      "Ask gently with a soft voice if they are feeling okay",
      "Listen carefully without rushing to give simple advice"
    ],
    helpers: ["A caring teacher", "A warm-hearted friend", "The supportive class community"],
    resolutions: [
      "The hurting, sad person felt much less alone and smiled",
      "A beautiful, genuine new friendship sprouted",
      "Compassion and kindness rippled through the whole class"
    ],
    starters: [
      "Walking down the long clean hallway of the local children's Hospital...",
      "Noticing a sad face on a bench at the far corner of the Playground...",
      "Seeing someone drop their books in the middle of the school corridor..."
    ]
  },
  {
    id: "accountability",
    title: "Accountability",
    subtitle: "Be Responsible",
    icon: "🎒",
    color: "from-stone-400 to-amber-700",
    places: ["Home", "Classroom", "Sports Field", "School", "Neighbourhood", "Playground"],
    moods: ["Serious and honest", "Guilty and uncertain", "Clear and resolved"],
    problems: [
      "Made a mistake and must own up bravely",
      "Broke an important promise to a friend",
      "Let someone down by forgetting their share",
      "Forgot a daily chores responsibility at home"
    ],
    actions: [
      "Say a genuine and heartfelt sorry from the soul",
      "Fix what they broke or got wrong with effort",
      "Keep their promise no matter how hard it gets"
    ],
    helpers: ["A trusted adult", "An honest friend", "Their own deep sense of right and wrong"],
    resolutions: [
      "Trust was truly and fully rebuilt stronger than before",
      "They became the most reliable person anyone knew",
      "They felt a deep, genuine pride in being dependable"
    ],
    starters: [
      "Walking back home on the leafy pavement of the local Neighbourhood...",
      "Sitting in a quiet circle during reflection in the classroom...",
      "Holding a broken toy on the soft carpet of their neat bedroom at Home..."
    ]
  }
];
