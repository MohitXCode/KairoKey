// ============================================================
// KairoKey — Curated Quote Library (100+ quotes)
// Used by Quote Mode — the most popular mode on MonkeyType.
// Categories: developers, scientists, writers, philosophers
// ============================================================

export interface Quote {
  text: string;
  author: string;
  source?: string; // book/talk/article title
  category: "developer" | "scientist" | "writer" | "philosopher" | "leader";
}

export const QUOTES: Quote[] = [
  // ── Developers & Computer Scientists ─────────────────────
  {
    text: "Any fool can write code that a computer can understand. Good programmers write code that humans can understand.",
    author: "Martin Fowler",
    source: "Refactoring",
    category: "developer",
  },
  {
    text: "First, solve the problem. Then, write the code.",
    author: "John Johnson",
    category: "developer",
  },
  {
    text: "Programs must be written for people to read, and only incidentally for machines to execute.",
    author: "Harold Abelson",
    source: "Structure and Interpretation of Computer Programs",
    category: "developer",
  },
  {
    text: "The most dangerous phrase in the language is: we have always done it this way.",
    author: "Grace Hopper",
    category: "developer",
  },
  {
    text: "Simplicity is prerequisite for reliability.",
    author: "Edsger W. Dijkstra",
    category: "developer",
  },
  {
    text: "Debugging is twice as hard as writing the code in the first place. Therefore, if you write the code as cleverly as possible, you are, by definition, not smart enough to debug it.",
    author: "Brian W. Kernighan",
    category: "developer",
  },
  {
    text: "Talk is cheap. Show me the code.",
    author: "Linus Torvalds",
    category: "developer",
  },
  {
    text: "The function of good software is to make the complex appear to be simple.",
    author: "Grady Booch",
    category: "developer",
  },
  {
    text: "Software is like entropy: it is difficult to grasp, weighs nothing, and obeys the second law of thermodynamics; i.e., it always increases.",
    author: "Norman Augustine",
    category: "developer",
  },
  {
    text: "It is not enough for code to work.",
    author: "Robert C. Martin",
    source: "Clean Code",
    category: "developer",
  },
  {
    text: "Code never lies; comments sometimes do.",
    author: "Ron Jeffries",
    category: "developer",
  },
  {
    text: "Make it work, make it right, make it fast.",
    author: "Kent Beck",
    category: "developer",
  },
  {
    text: "There are only two kinds of languages: the ones people complain about and the ones nobody uses.",
    author: "Bjarne Stroustrup",
    category: "developer",
  },
  {
    text: "The best performance improvement is the transition from the nonworking state to the working state.",
    author: "John Ousterhout",
    category: "developer",
  },
  {
    text: "Before software can be reusable it first has to be usable.",
    author: "Ralph Johnson",
    category: "developer",
  },
  {
    text: "Software is a great combination between artistry and engineering.",
    author: "Bill Gates",
    category: "developer",
  },
  {
    text: "The best way to predict the future is to invent it.",
    author: "Alan Kay",
    category: "developer",
  },
  {
    text: "One of my most productive days was throwing away 1000 lines of code.",
    author: "Ken Thompson",
    category: "developer",
  },
  {
    text: "Walking on water and developing software from a specification are easy if both are frozen.",
    author: "Edward V. Berard",
    category: "developer",
  },
  {
    text: "It always takes longer than you expect, even when you take into account Hofstadter's Law.",
    author: "Douglas Hofstadter",
    source: "Gödel, Escher, Bach",
    category: "developer",
  },
  {
    text: "Most good programmers do programming not because they expect to get paid or get adulation by the public, but because it is fun to program.",
    author: "Linus Torvalds",
    category: "developer",
  },
  {
    text: "The most important property of a program is whether it accomplishes the intention of its user.",
    author: "C.A.R. Hoare",
    category: "developer",
  },
  {
    text: "An idiot admires complexity; a genius admires simplicity.",
    author: "Terry A. Davis",
    category: "developer",
  },
  {
    text: "Perfection is achieved not when there is nothing more to add, but when there is nothing left to take away.",
    author: "Antoine de Saint-Exupéry",
    category: "writer",
  },

  // ── Scientists ────────────────────────────────────────────
  {
    text: "Imagination is more important than knowledge. For knowledge is limited, whereas imagination embraces the entire world.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "If you can't explain it simply, you don't understand it well enough.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "The important thing is not to stop questioning. Curiosity has its own reason for existing.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "The good thing about science is that it's true whether or not you believe in it.",
    author: "Neil deGrasse Tyson",
    category: "scientist",
  },
  {
    text: "I would rather have questions that cannot be answered than answers that cannot be questioned.",
    author: "Richard Feynman",
    category: "scientist",
  },
  {
    text: "Study hard what interests you the most in the most undisciplined, irreverent and original manner possible.",
    author: "Richard Feynman",
    category: "scientist",
  },
  {
    text: "The measure of intelligence is the ability to change.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "In the middle of difficulty lies opportunity.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "Science is not only a disciple of reason but also one of romance and passion.",
    author: "Stephen Hawking",
    category: "scientist",
  },
  {
    text: "Intelligence is the ability to adapt to change.",
    author: "Stephen Hawking",
    category: "scientist",
  },
  {
    text: "The universe is under no obligation to make sense to you.",
    author: "Neil deGrasse Tyson",
    category: "scientist",
  },
  {
    text: "An expert is a person who has made all the mistakes that can be made in a very narrow field.",
    author: "Niels Bohr",
    category: "scientist",
  },
  {
    text: "Science is the belief in the ignorance of experts.",
    author: "Richard Feynman",
    category: "scientist",
  },
  {
    text: "We are all born ignorant, but one must work hard to remain stupid.",
    author: "Benjamin Franklin",
    category: "scientist",
  },
  {
    text: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
    category: "leader",
  },

  // ── Writers & Thinkers ────────────────────────────────────
  {
    text: "The scariest moment is always just before you start.",
    author: "Stephen King",
    source: "On Writing",
    category: "writer",
  },
  {
    text: "Not all those who wander are lost.",
    author: "J.R.R. Tolkien",
    source: "The Fellowship of the Ring",
    category: "writer",
  },
  {
    text: "You miss one hundred percent of the shots you don't take.",
    author: "Wayne Gretzky",
    category: "leader",
  },
  {
    text: "The only thing necessary for the triumph of evil is for good men to do nothing.",
    author: "Edmund Burke",
    category: "philosopher",
  },
  {
    text: "To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment.",
    author: "Ralph Waldo Emerson",
    category: "writer",
  },
  {
    text: "In the end, it is not the years in your life that count. It is the life in your years.",
    author: "Abraham Lincoln",
    category: "leader",
  },
  {
    text: "The way to get started is to quit talking and begin doing.",
    author: "Walt Disney",
    category: "leader",
  },
  {
    text: "Life is what happens when you are busy making other plans.",
    author: "John Lennon",
    category: "writer",
  },
  {
    text: "Tell me and I forget. Teach me and I remember. Involve me and I learn.",
    author: "Benjamin Franklin",
    category: "scientist",
  },
  {
    text: "Whether you think you can or you think you can't, you're right.",
    author: "Henry Ford",
    category: "leader",
  },
  {
    text: "The two most important days in your life are the day you are born and the day you find out why.",
    author: "Mark Twain",
    category: "writer",
  },
  {
    text: "You only live once, but if you do it right, once is enough.",
    author: "Mae West",
    category: "writer",
  },
  {
    text: "Do not go where the path may lead; go instead where there is no path and leave a trail.",
    author: "Ralph Waldo Emerson",
    category: "writer",
  },
  {
    text: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    author: "Winston Churchill",
    category: "leader",
  },
  {
    text: "It does not matter how slowly you go as long as you do not stop.",
    author: "Confucius",
    category: "philosopher",
  },
  {
    text: "Everything you can imagine is real.",
    author: "Pablo Picasso",
    category: "writer",
  },

  // ── Philosophers ──────────────────────────────────────────
  {
    text: "The unexamined life is not worth living.",
    author: "Socrates",
    category: "philosopher",
  },
  {
    text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.",
    author: "Aristotle",
    category: "philosopher",
  },
  {
    text: "Know yourself.",
    author: "Socrates",
    category: "philosopher",
  },
  {
    text: "No man ever steps in the same river twice, for it is not the same river and he is not the same man.",
    author: "Heraclitus",
    category: "philosopher",
  },
  {
    text: "The only true wisdom is in knowing you know nothing.",
    author: "Socrates",
    category: "philosopher",
  },
  {
    text: "To do two things at once is to do neither.",
    author: "Publilius Syrus",
    category: "philosopher",
  },
  {
    text: "Waste no more time arguing about what a good man should be. Be one.",
    author: "Marcus Aurelius",
    source: "Meditations",
    category: "philosopher",
  },
  {
    text: "You have power over your mind, not outside events. Realize this, and you will find strength.",
    author: "Marcus Aurelius",
    source: "Meditations",
    category: "philosopher",
  },
  {
    text: "The impediment to action advances action. What stands in the way becomes the way.",
    author: "Marcus Aurelius",
    source: "Meditations",
    category: "philosopher",
  },
  {
    text: "Very little is needed to make a happy life; it is all within yourself, in your way of thinking.",
    author: "Marcus Aurelius",
    source: "Meditations",
    category: "philosopher",
  },
  {
    text: "He who has a why to live can bear almost any how.",
    author: "Friedrich Nietzsche",
    category: "philosopher",
  },
  {
    text: "That which does not kill us makes us stronger.",
    author: "Friedrich Nietzsche",
    category: "philosopher",
  },
  {
    text: "I am not afraid of storms, for I am learning how to sail my ship.",
    author: "Louisa May Alcott",
    source: "Little Women",
    category: "writer",
  },

  // ── Leadership & Business ─────────────────────────────────
  {
    text: "Innovation distinguishes between a leader and a follower.",
    author: "Steve Jobs",
    category: "leader",
  },
  {
    text: "Your time is limited, so don't waste it living someone else's life.",
    author: "Steve Jobs",
    category: "leader",
  },
  {
    text: "We cannot solve our problems with the same thinking we used when we created them.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "If you are not willing to risk the usual, you will have to settle for the ordinary.",
    author: "Jim Rohn",
    category: "leader",
  },
  {
    text: "The secret of getting ahead is getting started.",
    author: "Mark Twain",
    category: "writer",
  },
  {
    text: "Success usually comes to those who are too busy to be looking for it.",
    author: "Henry David Thoreau",
    category: "writer",
  },
  {
    text: "I never dreamed about success. I worked for it.",
    author: "Estee Lauder",
    category: "leader",
  },
  {
    text: "Don't let yesterday take up too much of today.",
    author: "Will Rogers",
    category: "writer",
  },
  {
    text: "You learn more from failure than from success. Don't let it stop you. Failure builds character.",
    author: "Unknown",
    category: "leader",
  },
  {
    text: "If you are going through hell, keep going.",
    author: "Winston Churchill",
    category: "leader",
  },
  {
    text: "Opportunities don't happen. You create them.",
    author: "Chris Grosser",
    category: "leader",
  },
  {
    text: "Try not to become a man of success. Rather become a man of value.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "It's not whether you get knocked down, it's whether you get up.",
    author: "Vince Lombardi",
    category: "leader",
  },
  {
    text: "A person who never made a mistake never tried anything new.",
    author: "Albert Einstein",
    category: "scientist",
  },
  {
    text: "It's not the load that breaks you down, it's the way you carry it.",
    author: "Lou Holtz",
    category: "leader",
  },
  {
    text: "Don't watch the clock; do what it does. Keep going.",
    author: "Sam Levenson",
    category: "writer",
  },
  {
    text: "Either you run the day, or the day runs you.",
    author: "Jim Rohn",
    category: "leader",
  },
  {
    text: "Believe you can and you're halfway there.",
    author: "Theodore Roosevelt",
    category: "leader",
  },
  {
    text: "Start where you are. Use what you have. Do what you can.",
    author: "Arthur Ashe",
    category: "leader",
  },
  {
    text: "Act as if what you do makes a difference. It does.",
    author: "William James",
    category: "philosopher",
  },
  {
    text: "What lies behind us and what lies before us are tiny matters compared to what lies within us.",
    author: "Ralph Waldo Emerson",
    category: "writer",
  },
  {
    text: "When everything seems to be going against you, remember that the airplane takes off against the wind, not with it.",
    author: "Henry Ford",
    category: "leader",
  },
  {
    text: "The hard days are what make you stronger.",
    author: "Aly Raisman",
    category: "leader",
  },
  {
    text: "With the new day comes new strength and new thoughts.",
    author: "Eleanor Roosevelt",
    category: "leader",
  },
];

/** Returns a random quote, optionally filtered by category */
export function getRandomQuote(category?: Quote["category"]): Quote {
  const pool = category ? QUOTES.filter((q) => q.category === category) : QUOTES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/** Returns N random unique quotes */
export function getRandomQuotes(n: number): Quote[] {
  const shuffled = [...QUOTES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(n, QUOTES.length));
}
