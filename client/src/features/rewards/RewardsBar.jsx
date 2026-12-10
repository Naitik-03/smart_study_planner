import { LuAward, LuCheck, LuFlame, LuSnowflake, LuTrophy } from "react-icons/lu";

const STICKY_STYLE = [
  { backgroundColor: "#F6DE94", transform: "rotate(-1.2deg)" },
  { backgroundColor: "#EBD0A3", transform: "rotate(1deg)" },
  { backgroundColor: "#E2C2A0", transform: "rotate(-0.6deg)" },
  { backgroundColor: "#D3B58C", transform: "rotate(1.4deg)" },
];

export function RewardsBar({ rewards, badgeCatalog = [] }) {
  if (!rewards) return null;

  const earnedSet = new Set((rewards.badges || []).map((b) => b.badge_code));
  const streak = rewards.streak || {};

  const tiles = [
    { label: "Total XP", value: String(rewards.xp ?? 0), icon: LuTrophy },
    { label: "Current streak", value: `${streak.current_count ?? 0}d`, icon: LuFlame },
    { label: "Best streak", value: `${streak.best_count ?? 0}d`, icon: LuAward },
    {
      label: "Weekly freeze",
      value: streak.freezes_left > 0 ? "1 left" : "Used",
      icon: LuSnowflake,
    },
  ];

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((tile, idx) => {
          const Icon = tile.icon;
          return (
            <div key={tile.label} style={STICKY_STYLE[idx]} className="sticky-note">
              <p className="flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-[var(--muted)] uppercase">
                <Icon size={15} aria-hidden="true" />
                <span>{tile.label}</span>
              </p>
              <p className="font-script mt-1 text-[38px] leading-none font-bold text-[var(--ink)]">
                {tile.value}
              </p>
            </div>
          );
        })}
      </div>

      {badgeCatalog.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {badgeCatalog.map((badge) => {
            const unlocked = earnedSet.has(badge.code);
            return (
              <span
                key={badge.code}
                className={`stamp-badge ${unlocked ? "stamp-badge-earned" : ""}`}
              >
                {unlocked && <LuCheck size={16} aria-hidden="true" />}
                <span>
                  {badge.label} ({badge.days}d)
                </span>
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
