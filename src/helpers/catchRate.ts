export const balls = [
    'Poké Ball', 'Great Ball', 'Ultra Ball', 'Quick Ball', 'Timer Ball',
    'Nest Ball', 'Fast Ball', 'Heavy Ball', 'Net Ball', 'Master Ball',
] as const;
export type Ball = typeof balls[number];

export const statusBonuses = { None: 1, Asleep: 2.5, Frozen: 2.5, Burned: 1.5, Paralyzed: 1.5, Poisoned: 1.5 };
export type Status = keyof typeof statusBonuses;

type Encounter = {
    captureRate: number;
    turn: number;
    level: number;
    speed: number;
    weightKg: number;
    waterOrBug: boolean;
    status: Status;
};

// Extend the showcase's full-HP approximation, not a game's individual shake checks.
export const catchPercent = (rate: number, hpPercent: number) =>
    Math.min(100, (3 - 2 * hpPercent / 100) * rate * 100 / (3 * 255));

const heavyBallAdjustment = (weightKg: number) => {
    if (weightKg < 100) return -20;
    if (weightKg < 200) return 0;
    if (weightKg < 300) return 20;
    return 30;
};

export const estimateCatch = (ball: Ball, hpPercent: number, encounter: Encounter) => {
    if (ball === 'Master Ball') return 100;
    const { captureRate, turn, level, speed, weightKg, waterOrBug, status } = encounter;
    let rate = captureRate;
    switch (ball) {
        case 'Great Ball': rate *= 1.5; break;
        case 'Ultra Ball': rate *= 2; break;
        case 'Quick Ball': rate *= turn === 1 ? 5 : 1; break;
        case 'Timer Ball': rate *= Math.min(4, 1 + (turn - 1) * 1229 / 4096); break;
        case 'Nest Ball': rate *= level < 30 ? (41 - level) / 10 : 1; break;
        case 'Fast Ball': rate *= speed >= 100 ? 4 : 1; break;
        case 'Heavy Ball': rate = Math.max(1, rate + heavyBallAdjustment(weightKg)); break;
        case 'Net Ball': rate *= waterOrBug ? 3.5 : 1; break;
    };
    return catchPercent(rate * statusBonuses[status], hpPercent);
}
