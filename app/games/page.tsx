import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/ui/navbar";
import { Footer } from "@/components/ui/footer";
import { CloudRain, Zap, Crosshair, Bomb, Skull, Flame, ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Games | KairoKey",
  description:
    "Sharpen your speed and accuracy with KairoKey's typing mini-games — Word Rain, Speed Burst, Accuracy Laser, Bomb Squad, Zombie March, and Lava Climb.",
};

const GAMES = [
  {
    slug: "word-rain",
    icon: CloudRain,
    title: "Word Rain",
    tagline: "Destroy words before they hit the ground.",
    description:
      "Words fall from the sky at increasing speed. Type any falling word to obliterate it — miss too many and you lose a life. 3 lives. Survive as long as you can.",
    color: "from-cyan-500/20 to-blue-600/20",
    border: "border-cyan-500/30 hover:border-cyan-400/60",
    iconColor: "text-cyan-400",
    badge: "Reflex",
    badgeBg: "bg-cyan-500/10 text-cyan-400",
  },
  {
    slug: "speed-burst",
    icon: Zap,
    title: "Speed Burst",
    tagline: "Race against the clock, one word at a time.",
    description:
      "A word flashes on screen — type it before time runs out and the next one appears. 60 seconds. Maximize your word count. Pure typing velocity.",
    color: "from-amber-500/20 to-orange-600/20",
    border: "border-amber-500/30 hover:border-amber-400/60",
    iconColor: "text-amber-400",
    badge: "Speed",
    badgeBg: "bg-amber-500/10 text-amber-400",
  },
  {
    slug: "accuracy-laser",
    icon: Crosshair,
    title: "Accuracy Laser",
    tagline: "Zero tolerance. Build the streak.",
    description:
      "Letters appear one by one. Hit them correctly — streak builds. Miss once and your combo resets. The longer your streak, the higher your score multiplier.",
    color: "from-rose-500/20 to-pink-600/20",
    border: "border-rose-500/30 hover:border-rose-400/60",
    iconColor: "text-rose-400",
    badge: "Precision",
    badgeBg: "bg-rose-500/10 text-rose-400",
  },
  {
    slug: "bomb-squad",
    icon: Bomb,
    title: "Bomb Squad",
    tagline: "Defuse or die. The clock never stops.",
    description:
      "Multiple ticking bombs appear — each shows a word. Type it to defuse. Miss the timer and it explodes. Waves get faster, words get harder. How far can you go?",
    color: "from-violet-500/20 to-purple-600/20",
    border: "border-violet-500/30 hover:border-violet-400/60",
    iconColor: "text-violet-400",
    badge: "Survival",
    badgeBg: "bg-violet-500/10 text-violet-400",
  },
  {
    slug: "zombie-march",
    icon: Skull,
    title: "Zombie March",
    tagline: "Hold the line or watch your base fall.",
    description:
      "Zombies march from the right toward your base. Type their word to stop them. Let three through and it's over. Waves get faster, words get harder.",
    color: "from-green-500/20 to-emerald-700/20",
    border: "border-green-500/30 hover:border-green-400/60",
    iconColor: "text-green-400",
    badge: "Defense",
    badgeBg: "bg-green-500/10 text-green-400",
  },
  {
    slug: "lava-climb",
    icon: Flame,
    title: "Lava Climb",
    tagline: "Type faster or become lava.",
    description:
      "You're a climber above rising lava. Type each word to climb one rung. Too slow — the lava catches you. How high can you get before it's over?",
    color: "from-orange-500/20 to-red-700/20",
    border: "border-orange-500/30 hover:border-orange-400/60",
    iconColor: "text-orange-400",
    badge: "Endurance",
    badgeBg: "bg-orange-500/10 text-orange-400",
  },
];


export default function GamesPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background pt-16">
        {/* Hero */}
        <section className="container-main py-16 md:py-24 text-center">
          <p className="eyebrow mb-4">Typing Games</p>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
            Train.{" "}
            <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
              Compete.
            </span>{" "}
            Improve.
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Three skill-focused mini-games that make speed and accuracy training
            feel like play. Each game isolates a different dimension of typing
            performance.
          </p>
        </section>

        {/* Game cards */}
        <section className="container-main pb-24">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {GAMES.map((game) => {
              const Icon = game.icon;
              return (
                <Link
                  key={game.slug}
                  href={`/games/${game.slug}`}
                  className={`group relative flex flex-col rounded-xl border bg-card/60 backdrop-blur-sm p-7 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${game.border}`}
                  id={`game-card-${game.slug}`}
                >
                  {/* Gradient overlay */}
                  <div
                    className={`absolute inset-0 rounded-xl bg-gradient-to-br ${game.color} opacity-40 pointer-events-none`}
                  />

                  {/* Content */}
                  <div className="relative z-10 flex flex-col flex-1">
                    {/* Icon + badge row */}
                    <div className="flex items-start justify-between mb-5">
                      <div className={`p-3 rounded-lg bg-background/60 ${game.iconColor}`}>
                        <Icon size={26} />
                      </div>
                      <span className={`text-xs font-mono font-medium px-2.5 py-1 rounded-full border border-current/20 ${game.badgeBg}`}>
                        {game.badge}
                      </span>
                    </div>

                    {/* Title */}
                    <h2 className="text-xl font-bold mb-1">{game.title}</h2>
                    <p className={`text-sm font-mono mb-3 ${game.iconColor}`}>{game.tagline}</p>
                    <p className="text-muted-foreground text-sm leading-relaxed flex-1">{game.description}</p>

                    {/* CTA */}
                    <div className={`mt-6 flex items-center gap-2 text-sm font-medium ${game.iconColor} group-hover:gap-3 transition-all`}>
                      Play now <ArrowRight size={14} />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
