/**
 * Sapaan Beranda di pita gradasi. Di HP pitanya dari tepi ke tepi dan menyambung dengan
 * header (AppHeader melepas sudut bawahnya bila [data-home-hero] ada); di laptop jadi kartu.
 */
export function HomeHero({ title, date }: { title: string; date: string }) {
  return (
    <header
      data-home-hero=""
      className="hero-band -mx-4 rounded-b-[1.75rem] px-4 pt-2 pb-7 md:mx-0 md:rounded-[1.75rem] md:px-8 md:py-7"
    >
      <div className="deal-in">
        <h1 className="text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] break-words md:text-[2rem]">
          {title}
        </h1>
        <p className="mt-1 text-hero-muted">{date}</p>
      </div>
    </header>
  );
}
