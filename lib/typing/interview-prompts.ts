/**
 * Interview Simulation Mode — static prompt bank.
 * 24+ prompts across coding, system design, and short-answer categories.
 * Used when offline or as the base pool (AI can extend this when online).
 */

export type PromptCategory = "algorithm" | "system-design" | "short-answer" | "debugging";

export interface InterviewPrompt {
  id: string;
  category: PromptCategory;
  title: string;
  prompt: string;
  timeSeconds: number;  // Suggested time limit
  difficulty: "easy" | "medium" | "hard";
}

export const INTERVIEW_PROMPTS: InterviewPrompt[] = [
  // ─── Algorithm ──────────────────────────────────────────────
  {
    id: "algo-01",
    category: "algorithm",
    title: "Two Sum",
    prompt: "Given an array of integers and a target sum, return the indices of two numbers that add up to the target. You may assume exactly one solution exists. Describe your approach and state the time and space complexity of your solution.",
    timeSeconds: 300,
    difficulty: "easy",
  },
  {
    id: "algo-02",
    category: "algorithm",
    title: "Valid Parentheses",
    prompt: "Write a function that determines if a string of brackets is valid. A string is valid if every opening bracket has a corresponding closing bracket in the correct order. Describe your approach using a stack and handle all bracket types: (), [], {}.",
    timeSeconds: 300,
    difficulty: "easy",
  },
  {
    id: "algo-03",
    category: "algorithm",
    title: "Binary Search",
    prompt: "Implement binary search on a sorted array. Explain why the invariant lo <= hi is used rather than lo < hi, what the off-by-one pitfalls are, and how you would adapt this to find the leftmost or rightmost occurrence of a duplicate value.",
    timeSeconds: 360,
    difficulty: "easy",
  },
  {
    id: "algo-04",
    category: "algorithm",
    title: "Merge Sorted Arrays",
    prompt: "Given two sorted arrays, merge them into a single sorted array without using a built-in sort function. Describe a two-pointer approach, state the time complexity, and explain how you would handle arrays of different lengths.",
    timeSeconds: 360,
    difficulty: "easy",
  },
  {
    id: "algo-05",
    category: "algorithm",
    title: "LRU Cache",
    prompt: "Design a Least Recently Used cache that supports O(1) get and O(1) put operations. Describe the data structure combination needed (hint: doubly linked list + hash map) and explain how you maintain the ordering invariant during puts.",
    timeSeconds: 480,
    difficulty: "medium",
  },
  {
    id: "algo-06",
    category: "algorithm",
    title: "Find All Duplicates",
    prompt: "Given an array of n integers where each element is between 1 and n inclusive, find all elements that appear twice. Solve it in O(n) time and O(1) extra space (not counting output). Describe the index-negation trick.",
    timeSeconds: 420,
    difficulty: "medium",
  },
  {
    id: "algo-07",
    category: "algorithm",
    title: "Word Break",
    prompt: "Given a string and a dictionary of words, determine if the string can be segmented into space-separated sequence of dictionary words. Describe a dynamic programming approach, define your DP state, and state the recurrence relation.",
    timeSeconds: 480,
    difficulty: "medium",
  },
  {
    id: "algo-08",
    category: "algorithm",
    title: "Sliding Window Maximum",
    prompt: "Given an array and a window size k, return the maximum value in each window as it slides from left to right. Describe the monotonic deque approach that achieves O(n) time complexity rather than the naive O(nk) solution.",
    timeSeconds: 480,
    difficulty: "hard",
  },

  // ─── System Design ──────────────────────────────────────────
  {
    id: "sys-01",
    category: "system-design",
    title: "Design a URL Shortener",
    prompt: "Design a URL shortening service like bit.ly. Cover: how you generate short codes (base62 encoding), the database schema, how you handle redirects at scale, caching strategy for hot URLs, and how you would handle custom vanity URLs.",
    timeSeconds: 600,
    difficulty: "medium",
  },
  {
    id: "sys-02",
    category: "system-design",
    title: "Rate Limiter",
    prompt: "Design a distributed rate limiter that enforces per-user request limits across multiple servers. Compare token bucket vs sliding window algorithms, explain how Redis can be used for a distributed implementation, and discuss consistency tradeoffs.",
    timeSeconds: 600,
    difficulty: "medium",
  },
  {
    id: "sys-03",
    category: "system-design",
    title: "Notification System",
    prompt: "Design a push notification system that sends millions of notifications per day across web, iOS, and Android. Cover message queuing, delivery guarantees, retry logic for failed deliveries, user preference management, and how you handle rate limiting per device.",
    timeSeconds: 600,
    difficulty: "hard",
  },
  {
    id: "sys-04",
    category: "system-design",
    title: "Key-Value Store",
    prompt: "Design a distributed key-value store. Explain data partitioning strategy (consistent hashing), replication factor, how you handle node failures, the CAP theorem tradeoffs your design makes, and what consistency model you provide to clients.",
    timeSeconds: 720,
    difficulty: "hard",
  },

  // ─── Short Answer ────────────────────────────────────────────
  {
    id: "sa-01",
    category: "short-answer",
    title: "Explain Event Loop",
    prompt: "Explain the JavaScript event loop in plain terms. Cover the call stack, the task queue, the microtask queue, and how async/await fits in. Give a concrete example showing why setTimeout(fn, 0) does not execute immediately.",
    timeSeconds: 300,
    difficulty: "medium",
  },
  {
    id: "sa-02",
    category: "short-answer",
    title: "REST vs GraphQL",
    prompt: "Compare REST and GraphQL APIs. For each, describe over-fetching, under-fetching, caching strategy, and client-server coupling. Describe a scenario where you would choose GraphQL over REST and justify that decision.",
    timeSeconds: 360,
    difficulty: "easy",
  },
  {
    id: "sa-03",
    category: "short-answer",
    title: "Indexing Strategy",
    prompt: "Explain B-tree indexes in relational databases. Describe why adding an index to a column speeds up reads, why too many indexes hurt write performance, what a composite index is, and when a covering index eliminates a table lookup entirely.",
    timeSeconds: 360,
    difficulty: "medium",
  },
  {
    id: "sa-04",
    category: "short-answer",
    title: "TCP vs UDP",
    prompt: "Compare TCP and UDP. Explain the three-way handshake, why TCP guarantees delivery and order but UDP does not, and name two real-world protocols built on each. Describe a scenario where UDP's trade-offs are preferable to TCP's guarantees.",
    timeSeconds: 300,
    difficulty: "easy",
  },
  {
    id: "sa-05",
    category: "short-answer",
    title: "SOLID Principles",
    prompt: "Describe the five SOLID principles of object-oriented design. For each, give a one-sentence definition and a brief code or architectural example that illustrates a violation. Which principle do you find most frequently violated in real codebases and why?",
    timeSeconds: 420,
    difficulty: "medium",
  },
  {
    id: "sa-06",
    category: "short-answer",
    title: "Database Transactions",
    prompt: "Explain ACID properties in database transactions. For each property, describe what it guarantees and what would go wrong if it were violated. Then explain the difference between pessimistic and optimistic concurrency control.",
    timeSeconds: 360,
    difficulty: "medium",
  },

  // ─── Debugging ───────────────────────────────────────────────
  {
    id: "debug-01",
    category: "debugging",
    title: "Memory Leak",
    prompt: "Describe three common causes of memory leaks in a Node.js application. For each, explain the mechanism by which memory grows unchecked and describe the tooling or code change you would use to detect and fix it.",
    timeSeconds: 420,
    difficulty: "medium",
  },
  {
    id: "debug-02",
    category: "debugging",
    title: "Race Condition",
    prompt: "Explain what a race condition is in concurrent programming. Give one example in an async JavaScript context and one in a multi-threaded context. Describe two mechanisms that eliminate race conditions in each environment.",
    timeSeconds: 420,
    difficulty: "hard",
  },
  {
    id: "debug-03",
    category: "debugging",
    title: "N+1 Query Problem",
    prompt: "Describe the N+1 query problem in ORM-backed applications. Give a concrete example using a blog with posts and comments. Explain two solutions: eager loading and dataloader batching. Describe how you would detect N+1 in a production system.",
    timeSeconds: 360,
    difficulty: "medium",
  },
  {
    id: "debug-04",
    category: "debugging",
    title: "Slow API Endpoint",
    prompt: "A production API endpoint that was returning in 80ms is now consistently returning in 900ms after a recent deploy. Walk through your debugging process step by step: what metrics you check first, what tools you use, and what categories of causes you rule out systematically.",
    timeSeconds: 480,
    difficulty: "medium",
  },
];

export function getRandomPrompt(
  category?: PromptCategory,
  difficulty?: "easy" | "medium" | "hard"
): InterviewPrompt {
  let pool = INTERVIEW_PROMPTS;
  if (category) pool = pool.filter((p) => p.category === category);
  if (difficulty) pool = pool.filter((p) => p.difficulty === difficulty);
  if (pool.length === 0) pool = INTERVIEW_PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)];
}
