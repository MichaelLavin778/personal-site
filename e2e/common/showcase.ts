import { type Page, expect } from '@playwright/test';
import getPokemonLabel from '../../src/helpers/PokemonLabel';

const API_ROOT = 'https://pokeapi.co/api/v2';
const ASSET_ROOT = 'https://assets.example.test';

type LearnMethod = 'level-up' | 'machine' | 'egg' | 'tutor';

type MoveFixture = {
    name: string;
    learnMethod: LearnMethod;
    level: number;
    type: string;
    damageClass: string;
    power: number | null;
    machineItem?: string;
};

const apiItem = (resource: string, name: string) => ({
    name,
    url: `${API_ROOT}/${resource}/${name}/`,
});

const moveFixtures: MoveFixture[] = [
    { name: 'tackle', learnMethod: 'level-up', level: 1, type: 'normal', damageClass: 'physical', power: 40 },
    { name: 'swords-dance', learnMethod: 'machine', level: 0, type: 'normal', damageClass: 'status', power: null, machineItem: 'tm100' },
    { name: 'curse', learnMethod: 'egg', level: 0, type: 'ghost', damageClass: 'status', power: null },
    { name: 'grass-pledge', learnMethod: 'tutor', level: 0, type: 'grass', damageClass: 'special', power: 80 },
    { name: 'growl', learnMethod: 'level-up', level: 3, type: 'normal', damageClass: 'status', power: null },
    { name: 'vine-whip', learnMethod: 'level-up', level: 6, type: 'grass', damageClass: 'physical', power: 45 },
    { name: 'poison-powder', learnMethod: 'level-up', level: 9, type: 'poison', damageClass: 'status', power: null },
    { name: 'sleep-powder', learnMethod: 'level-up', level: 12, type: 'grass', damageClass: 'status', power: null },
    { name: 'take-down', learnMethod: 'level-up', level: 15, type: 'normal', damageClass: 'physical', power: 90 },
    { name: 'razor-leaf', learnMethod: 'level-up', level: 18, type: 'grass', damageClass: 'physical', power: 55 },
    { name: 'sweet-scent', learnMethod: 'level-up', level: 21, type: 'normal', damageClass: 'status', power: null },
    { name: 'growth', learnMethod: 'level-up', level: 24, type: 'normal', damageClass: 'status', power: null },
    { name: 'double-edge', learnMethod: 'level-up', level: 27, type: 'normal', damageClass: 'physical', power: 120 },
    { name: 'worry-seed', learnMethod: 'level-up', level: 30, type: 'grass', damageClass: 'status', power: null },
    { name: 'synthesis', learnMethod: 'level-up', level: 33, type: 'grass', damageClass: 'status', power: null },
    { name: 'seed-bomb', learnMethod: 'level-up', level: 36, type: 'grass', damageClass: 'physical', power: 80 },
    { name: 'energy-ball', learnMethod: 'level-up', level: 39, type: 'grass', damageClass: 'special', power: 90 },
    { name: 'leech-seed', learnMethod: 'level-up', level: 42, type: 'grass', damageClass: 'status', power: null },
    { name: 'petal-dance', learnMethod: 'level-up', level: 45, type: 'grass', damageClass: 'special', power: 120 },
    { name: 'ingrain', learnMethod: 'level-up', level: 48, type: 'grass', damageClass: 'status', power: null },
    { name: 'protect', learnMethod: 'machine', level: 0, type: 'normal', damageClass: 'status', power: null, machineItem: 'tm20' },
    { name: 'substitute', learnMethod: 'machine', level: 0, type: 'normal', damageClass: 'status', power: null, machineItem: 'hm03' },
];

const pokemonNames = [
    'bulbasaur',
    'ivysaur',
    'venusaur',
    'charmander',
    'arbok',
    'pikachu',
    'raichu',
    'eevee',
    'vaporeon',
    'jolteon',
    'voltorb',
    'electrode',
    'exeggcute',
    'exeggutor',
    'zigzagoon',
    'linoone',
    'obstagoon',
    'charizard',
    'slowpoke',
    'slowbro',
    'slowking',
    'meowth',
    'persian',
    'perrserker',
    'wooper',
    'quagsire',
    'clodsire',
    'sneasel',
    'weavile',
    'sneasler',
    'yamask',
    'cofagrigus',
    'runerigus',
    'gastly',
    'haunter',
    'gengar',
];

const pokemonForms: Record<string, { species: string; id: number }> = {
    'voltorb-hisui': { species: 'voltorb', id: 10231 },
    'electrode-hisui': { species: 'electrode', id: 10232 },
    'exeggutor-alola': { species: 'exeggutor', id: 10114 },
    'zigzagoon-galar': { species: 'zigzagoon', id: 10161 },
    'linoone-galar': { species: 'linoone', id: 10162 },
    'charizard-mega-x': { species: 'charizard', id: 10034 },
    'charizard-mega-y': { species: 'charizard', id: 10035 },
    'charizard-gmax': { species: 'charizard', id: 10196 },
    'gengar-mega': { species: 'gengar', id: 10038 },
    'gengar-gmax': { species: 'gengar', id: 10202 },
    'slowpoke-galar': { species: 'slowpoke', id: 10164 },
    'slowbro-galar': { species: 'slowbro', id: 10165 },
    'slowking-galar': { species: 'slowking', id: 10172 },
    'slowbro-mega': { species: 'slowbro', id: 10071 },
    'meowth-alola': { species: 'meowth', id: 10107 },
    'persian-alola': { species: 'persian', id: 10108 },
    'meowth-galar': { species: 'meowth', id: 10161 },
    'wooper-paldea': { species: 'wooper', id: 10253 },
    'sneasel-hisui': { species: 'sneasel', id: 10235 },
    'yamask-galar': { species: 'yamask', id: 10179 },
};

const pokemonResource = (name: string) => {
    const form = pokemonForms[name];
    return form && /-(mega|gmax)/.test(name)
        ? { name, url: `${API_ROOT}/pokemon/${form.id}/` } : apiItem('pokemon', name);
};

const pokemonTypeNames = [
    'normal',
    'fire',
    'water',
    'electric',
    'grass',
    'ice',
    'fighting',
    'poison',
    'ground',
    'flying',
    'psychic',
    'bug',
    'rock',
    'ghost',
    'dragon',
    'dark',
    'steel',
    'fairy',
] as const;

const generationNames = [
    'generation-i',
    'generation-ii',
    'generation-iii',
    'generation-iv',
    'generation-v',
    'generation-vi',
    'generation-vii',
    'generation-viii',
    'generation-ix',
];

const typeEffectiveness: Record<string, { double?: string[]; half?: string[]; none?: string[] }> = {
    normal: { half: ['rock', 'steel'], none: ['ghost'] },
    fire: { double: ['grass', 'ice', 'bug', 'steel'], half: ['fire', 'water', 'rock', 'dragon'] },
    water: { double: ['fire', 'ground', 'rock'], half: ['water', 'grass', 'dragon'] },
    electric: { double: ['water', 'flying'], half: ['electric', 'grass', 'dragon'], none: ['ground'] },
    grass: { double: ['water', 'ground', 'rock'], half: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'] },
    ice: { double: ['grass', 'ground', 'flying', 'dragon'], half: ['fire', 'water', 'ice', 'steel'] },
    fighting: { double: ['normal', 'ice', 'rock', 'dark', 'steel'], half: ['poison', 'flying', 'psychic', 'bug', 'fairy'], none: ['ghost'] },
    poison: { double: ['grass', 'fairy'], half: ['poison', 'ground', 'rock', 'ghost'], none: ['steel'] },
    ground: { double: ['fire', 'electric', 'poison', 'rock', 'steel'], half: ['grass', 'bug'], none: ['flying'] },
    flying: { double: ['grass', 'fighting', 'bug'], half: ['electric', 'rock', 'steel'] },
    psychic: { double: ['fighting', 'poison'], half: ['psychic', 'steel'], none: ['dark'] },
    bug: { double: ['grass', 'psychic', 'dark'], half: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'] },
    rock: { double: ['fire', 'ice', 'flying', 'bug'], half: ['fighting', 'ground', 'steel'] },
    ghost: { double: ['psychic', 'ghost'], half: ['dark'], none: ['normal'] },
    dragon: { double: ['dragon'], half: ['steel'], none: ['fairy'] },
    dark: { double: ['psychic', 'ghost'], half: ['fighting', 'dark', 'fairy'] },
    steel: { double: ['ice', 'rock', 'fairy'], half: ['fire', 'water', 'electric', 'steel'] },
    fairy: { double: ['fighting', 'dragon', 'dark'], half: ['fire', 'poison', 'steel'] },
};

const typeResources = (names: string[] = []) => names.map(name => apiItem('type', name));
const attackingTypesWith = (defendingType: string, relation: 'double' | 'half' | 'none') =>
    pokemonTypeNames.filter(name => typeEffectiveness[name][relation]?.includes(defendingType));
const makeType = (name: string) => ({
    name,
    damage_relations: {
        no_damage_to: typeResources(typeEffectiveness[name].none),
        half_damage_to: typeResources(typeEffectiveness[name].half),
        double_damage_to: typeResources(typeEffectiveness[name].double),
        no_damage_from: typeResources(attackingTypesWith(name, 'none')),
        half_damage_from: typeResources(attackingTypesWith(name, 'half')),
        double_damage_from: typeResources(attackingTypesWith(name, 'double')),
    },
    sprites: {
        'generation-ix': {
            'scarlet-violet': {
                name_icon: `${ASSET_ROOT}/types/${name}.png`,
                symbol_icon: `${ASSET_ROOT}/types/${name}-symbol.png`,
            },
        },
    },
});
const typesByName = new Map<string, ReturnType<typeof makeType>>(
    pokemonTypeNames.map(name => [name, makeType(name)])
);

const pokemonMoves = moveFixtures.map((move) => ({
    move: apiItem('move', move.name),
    version_group_details: [{
        level_learned_at: move.level,
        move_learn_method: apiItem('move-learn-method', move.learnMethod),
        version_group: apiItem('version-group', 'scarlet-violet'),
    }],
}));

const pokemonAbilities = (name: string) => {
    if (name === 'bulbasaur' || name === 'ivysaur' || name === 'venusaur') {
        return [
            { ability: apiItem('ability', 'overgrow'), is_hidden: false, slot: 1 },
            { ability: apiItem('ability', 'chlorophyll'), is_hidden: true, slot: 3 },
        ];
    }

    if (name === 'pikachu' || name === 'raichu') {
        return [
            { ability: apiItem('ability', 'static'), is_hidden: false, slot: 1 },
            { ability: apiItem('ability', 'lightning-rod'), is_hidden: true, slot: 3 },
        ];
    }

    return [{ ability: apiItem('ability', 'blaze'), is_hidden: false, slot: 1 }];
};

const getPokemonSprite = (name: string, variant: string) =>
    name === 'pikachu' || (name === 'voltorb-hisui' && variant === 'front-default')
        ? `${ASSET_ROOT}/sprites/${name}-${variant}.png` : null;

const getPokemonTypes = (name: string) => {
    if (name === 'pikachu' || name === 'raichu') return ['electric'];
    if (name === 'charmander') return ['fire'];
    if (name === 'arbok') return ['poison'];
    return ['grass', 'poison'];
};

const makePokemonVariant = (name: string, index: number) => ({
    ...apiItem('pokemon', name),
    abilities: pokemonAbilities(name),
    base_experience: 64 + index,
    cries: {
        latest: `${ASSET_ROOT}/cries/${name}-latest.ogg`,
        legacy: `${ASSET_ROOT}/cries/${name}-legacy.ogg`,
    },
    height: 7 + index,
    held_items: name === 'bulbasaur'
        ? ['oran-berry', 'miracle-seed'].map((item) => ({ item: apiItem('item', item), version_details: [] }))
        : [],
    id: index + 1,
    moves: name === 'bulbasaur' ? pokemonMoves : pokemonMoves.slice(0, 2),
    species: apiItem('pokemon-species', name),
    sprites: {
        back_default: getPokemonSprite(name, 'back-default'),
        back_female: getPokemonSprite(name, 'back-female'),
        back_shiny: getPokemonSprite(name, 'back-shiny'),
        back_shiny_female: getPokemonSprite(name, 'back-shiny-female'),
        front_default: getPokemonSprite(name, 'front-default'),
        front_female: getPokemonSprite(name, 'front-female'),
        front_shiny: getPokemonSprite(name, 'front-shiny'),
        front_shiny_female: getPokemonSprite(name, 'front-shiny-female'),
    },
    stats: [
        ['hp', 45],
        ['attack', 49],
        ['defense', 49],
        ['special-attack', 65],
        ['special-defense', 65],
        ['speed', 45],
    ].map(([stat, baseStat], statIndex) => ({
        base_stat: baseStat,
        effort: name === 'bulbasaur' && stat === 'special-attack'
            ? 1
            : Number(name === 'ivysaur' && (stat === 'attack' || stat === 'special-defense')),
        stat: apiItem('stat', String(stat || statIndex)),
    })),
    types: getPokemonTypes(name).map((type, typeIndex) => ({ slot: typeIndex + 1, type: apiItem('type', type) })),
    weight: 69 + index,
});

const pokemonVariantsByName = new Map(
    pokemonNames.map((name, index) => [name, makePokemonVariant(name, index)])
);
for (const [name, { species, id }] of Object.entries(pokemonForms)) {
    pokemonVariantsByName.set(name, {
        ...makePokemonVariant(name, id - 1),
        species: apiItem('pokemon-species', species),
    });
}

const evolutionChainId = (name: string) => {
    if (['bulbasaur', 'ivysaur', 'venusaur'].includes(name)) return '1';
    if (['pikachu', 'raichu'].includes(name)) return '2';
    if (['eevee', 'vaporeon', 'jolteon'].includes(name)) return '3';
    if (['voltorb', 'electrode'].includes(name)) return '4';
    if (['exeggcute', 'exeggutor'].includes(name)) return '5';
    if (['zigzagoon', 'linoone', 'obstagoon'].includes(name)) return '6';
    if (['slowpoke', 'slowbro', 'slowking'].includes(name)) return '7';
    if (['meowth', 'persian', 'perrserker'].includes(name)) return '8';
    if (['wooper', 'quagsire', 'clodsire'].includes(name)) return '9';
    if (['sneasel', 'weavile', 'sneasler'].includes(name)) return '10';
    if (['yamask', 'cofagrigus', 'runerigus'].includes(name)) return '11';
    return name;
};

const genderRates: Record<string, number | null> = {
    bulbasaur: 1, ivysaur: -1, venusaur: 8, charmander: 0, arbok: null,
};
const eggGroups: Record<string, string[]> = {
    ivysaur: ['no-eggs'], venusaur: [], charmander: ['water1', 'ground'],
};
const hatchCounters: Record<string, number | null> = { ivysaur: 0, venusaur: null };

const makePokemonSpecies = (name: string, index: number) => ({
    ...apiItem('pokemon-species', name),
    evolution_chain: { url: `${API_ROOT}/evolution-chain/${evolutionChainId(name)}/` },
    capture_rate: name === 'ivysaur' ? 0 : 45,
    base_happiness: name === 'ivysaur' ? 0 : 70,
    growth_rate: name === 'ivysaur' ? null : apiItem('growth-rate', 'medium-slow'),
    gender_rate: name in genderRates ? genderRates[name] : 4,
    egg_groups: (eggGroups[name] ?? ['monster', 'plant']).map((group) => apiItem('egg-group', group)),
    hatch_counter: name in hatchCounters ? hatchCounters[name] : 20,
    id: index + 1,
    varieties: [
        { is_default: true, pokemon: apiItem('pokemon', name) },
        ...Object.entries(pokemonForms).filter(([, form]) => form.species === name)
            .map(([form]) => ({ is_default: false, pokemon: pokemonResource(form) })),
    ],
});

const pokemonSpeciesByName = new Map(
    pokemonNames.map((name, index) => [name, makePokemonSpecies(name, index)])
);

const evolutionLink = (name: string, evolvesTo: object[] = [], details: object[] = []) => ({
    species: { name, url: `${API_ROOT}/pokemon-species/${pokemonNames.indexOf(name) + 1}/` },
    evolves_to: evolvesTo,
    evolution_details: details,
});
const levelEvolution = (level: number) => ({ trigger: apiItem('evolution-trigger', 'level-up'), min_level: level });
const itemEvolution = (item: string) => ({ trigger: apiItem('evolution-trigger', 'use-item'), item: apiItem('item', item) });
const evolutionChains: Record<string, object> = {
    '1': evolutionLink('bulbasaur', [
        evolutionLink('ivysaur', [evolutionLink('venusaur', [], [levelEvolution(32)])], [levelEvolution(16)]),
    ]),
    '2': evolutionLink('pikachu', [evolutionLink('raichu', [], [itemEvolution('thunder-stone')])]),
    '3': evolutionLink('eevee', [
        evolutionLink('vaporeon', [], [itemEvolution('water-stone')]),
        evolutionLink('jolteon', [], [itemEvolution('thunder-stone')]),
    ]),
    '4': evolutionLink('voltorb', [evolutionLink('electrode', [], [
        levelEvolution(30),
        {
            ...itemEvolution('leaf-stone'),
            required_pokemon_form: apiItem('pokemon-form', 'voltorb-hisui'),
            evolved_pokemon_form: apiItem('pokemon-form', 'electrode-hisui'),
        },
    ])]),
    '5': evolutionLink('exeggcute', [evolutionLink('exeggutor', [], [
        itemEvolution('leaf-stone'),
        {
            ...itemEvolution('leaf-stone'),
            region: apiItem('region', 'alola'),
            evolved_pokemon_form: apiItem('pokemon-form', 'exeggutor-alola'),
        },
    ])]),
    '6': evolutionLink('zigzagoon', [evolutionLink('linoone', [
        evolutionLink('obstagoon', [], [{
            ...levelEvolution(35),
            required_pokemon_form: apiItem('pokemon-form', 'linoone-galar'),
        }]),
    ], [
        levelEvolution(20),
        {
            ...levelEvolution(20),
            required_pokemon_form: apiItem('pokemon-form', 'zigzagoon-galar'),
            evolved_pokemon_form: apiItem('pokemon-form', 'linoone-galar'),
        },
    ])]),
    '7': evolutionLink('slowpoke', [
        evolutionLink('slowbro', [], [
            levelEvolution(37),
            {
                ...itemEvolution('galarica-cuff'),
                required_pokemon_form: apiItem('pokemon-form', 'slowpoke-galar'),
                evolved_pokemon_form: apiItem('pokemon-form', 'slowbro-galar'),
            },
        ]),
        evolutionLink('slowking', [], [
            { trigger: apiItem('evolution-trigger', 'trade'), held_item: apiItem('item', 'kings-rock') },
            {
                ...itemEvolution('galarica-wreath'),
                required_pokemon_form: apiItem('pokemon-form', 'slowpoke-galar'),
                evolved_pokemon_form: apiItem('pokemon-form', 'slowking-galar'),
            },
        ]),
    ]),
    '8': evolutionLink('meowth', [
        evolutionLink('persian', [], [
            levelEvolution(28),
            {
                trigger: apiItem('evolution-trigger', 'level-up'), min_happiness: 160,
                required_pokemon_form: apiItem('pokemon-form', 'meowth-alola'),
                evolved_pokemon_form: apiItem('pokemon-form', 'persian-alola'),
            },
        ]),
        evolutionLink('perrserker', [], [{
            ...levelEvolution(28), required_pokemon_form: apiItem('pokemon-form', 'meowth-galar'),
        }]),
    ]),
    '9': evolutionLink('wooper', [
        evolutionLink('quagsire', [], [levelEvolution(20)]),
        evolutionLink('clodsire', [], [{
            ...levelEvolution(20), required_pokemon_form: apiItem('pokemon-form', 'wooper-paldea'),
        }]),
    ]),
    '10': evolutionLink('sneasel', [
        evolutionLink('weavile', [], [{
            trigger: apiItem('evolution-trigger', 'level-up'),
            held_item: apiItem('item', 'razor-claw'), time_of_day: 'night',
        }]),
        evolutionLink('sneasler', [], [{
            trigger: apiItem('evolution-trigger', 'level-up'),
            held_item: apiItem('item', 'razor-claw'), time_of_day: 'day',
            required_pokemon_form: apiItem('pokemon-form', 'sneasel-hisui'),
        }]),
    ]),
    '11': evolutionLink('yamask', [
        evolutionLink('cofagrigus', [], [levelEvolution(34)]),
        evolutionLink('runerigus', [], [{
            trigger: apiItem('evolution-trigger', 'level-up'), min_damage_taken: 49,
            required_pokemon_form: apiItem('pokemon-form', 'yamask-galar'),
        }]),
    ]),
};

const makeMove = (move: MoveFixture, index: number) => ({
    accuracy: move.damageClass === 'status' ? null : 100,
    damage_class: apiItem('move-damage-class', move.damageClass),
    effect_entries: [{
        effect: `${move.name} has a fixture effect.`,
        language: apiItem('language', 'en'),
        short_effect: `${move.name} has a fixture short effect.`,
    }],
    flavor_text_entries: [{
        flavor_text: `${move.name} fixture flavor text.`,
        language: apiItem('language', 'en'),
        version_group: apiItem('version-group', 'fixture'),
    }],
    id: index + 1,
    learned_by_pokemon: [
        apiItem('pokemon', 'bulbasaur'),
        apiItem('pokemon', 'ivysaur'),
        apiItem('pokemon', 'ivysaur'),
        apiItem('pokemon', 'pikachu-rock-star'),
    ],
    machines: move.learnMethod === 'machine' ? [{
        machine: apiItem('machine', String(index + 1)),
        version_group: apiItem('version-group', 'scarlet-violet'),
    }] : [],
    name: move.name,
    power: move.power,
    pp: 20,
    priority: 0,
    type: apiItem('type', move.type),
});

const movesByName = new Map(
    moveFixtures.map((move, index) => [move.name, makeMove(move, index)])
);

const makeAbility = (name: string) => ({
    name,
    generation: apiItem('generation', 'generation-iii'),
    effect_entries: [{
        effect: `${name} has a fixture effect.`,
        language: { name: 'en' },
        short_effect: `${name} has a fixture short effect.`,
    }],
    flavor_text_entries: [{
        flavor_text: `${name} fixture flavor text.`,
        language: { name: 'en' },
    }],
    pokemon: [
        { pokemon: apiItem('pokemon', 'bulbasaur') },
        { pokemon: apiItem('pokemon', 'ivysaur') },
        { pokemon: apiItem('pokemon', 'ivysaur') },
        { pokemon: apiItem('pokemon', 'pikachu-rock-star') },
    ],
});

const makeItem = (name: string) => ({
    name,
    category: apiItem('item-category', name === 'oran-berry' ? 'medicine' : 'type-enhancement'),
    fling_power: name === 'oran-berry' ? 10 : 30,
    sprites: { default: `${ASSET_ROOT}/items/${name}.png` },
    effect_entries: [
        { effect: 'French effect', short_effect: 'French short effect', language: apiItem('language', 'fr') },
        { effect: 'Used in battle\n:   Catches a wild Pokémon without fail.\n\n    If used in a trainer battle, nothing happens and the ball is lost.', short_effect: `${name} has a fixture short effect.`, language: apiItem('language', 'en') },
    ],
    flavor_text_entries: [
        { text: 'French flavor text', language: apiItem('language', 'fr') },
        { text: `${name} has fixture flavor text.`, language: apiItem('language', 'en') },
    ],
    held_by_pokemon: (name === 'oran-berry'
        ? ['bulbasaur', 'ivysaur', 'ivysaur', 'pikachu', 'pikachu-rock-star'] : [])
        .map((pokemon) => ({
            pokemon: apiItem('pokemon', pokemon),
            version_details: [{ rarity: 5, version: apiItem('version', 'ruby') }],
        })),
});

const getResourceName = (pathname: string, resource: string) => {
    const prefix = `/api/v2/${resource}/`;
    return pathname.startsWith(prefix)
        ? decodeURIComponent(pathname.slice(prefix.length).replace(/\/$/, ''))
        : null;
};

const catalogLists: Record<string, ReturnType<typeof apiItem>[]> = {
    '/api/v2/ability': ['overgrow', 'chlorophyll', 'drizzle'].map(name => apiItem('ability', name)),
    '/api/v2/item': ['oran-berry', 'miracle-seed'].map(name => apiItem('item', name)),
    '/api/v2/move': [...movesByName.keys()].map(name => apiItem('move', name)),
};

export const mockShowcaseApi = async (
    page: Page,
    captureRates: Record<string, number> = {},
    options: { numericAbilityUrls?: boolean } = {},
) => {
    await page.route(`${ASSET_ROOT}/**`, async (route) => {
        const contentType = route.request().url().endsWith('.png') ? 'image/png' : 'audio/ogg';
        await route.fulfill({ body: '', contentType, status: 200 });
    });

    await page.route('https://raw.githubusercontent.com/PokeAPI/sprites/**', async (route) => {
        await route.fulfill({ body: '', contentType: 'image/png', status: 200 });
    });

    await page.route(`${API_ROOT}/**`, async (route) => {
        const { pathname } = new URL(route.request().url());

        if (catalogLists[pathname]) {
            await route.fulfill({ json: { results: catalogLists[pathname] } });
            return;
        }

        if (pathname === '/api/v2/pokemon-species') {
            await route.fulfill({
                json: { results: pokemonNames.map((name) => apiItem('pokemon-species', name)) },
            });
            return;
        }

        if (pathname === '/api/v2/pokemon') {
            await route.fulfill({ json: { results: [
                ...pokemonNames, ...Object.keys(pokemonForms), 'pikachu-cosplay',
            ].map((name) => pokemonResource(name)) } });
            return;
        }
        const formName = getResourceName(pathname, 'pokemon-form');
        if (formName && pokemonForms[formName]) {
            await route.fulfill({ json: {
                pokemon: apiItem('pokemon', formName),
                sprites: {
                    front_default: `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pokemonForms[formName].id}.png`,
                },
            } });
            return;
        }

        if (pathname === '/api/v2/generation') {
            await route.fulfill({
                json: {
                    results: generationNames.map((name, index) => ({
                        name,
                        url: `${API_ROOT}/generation/${index + 1}/`,
                    })),
                },
            });
            return;
        }

        const pokemonSpeciesName = getResourceName(pathname, 'pokemon-species');
        if (pokemonSpeciesName && pokemonSpeciesByName.has(pokemonSpeciesName)) {
            const species = pokemonSpeciesByName.get(pokemonSpeciesName)!;
            await route.fulfill({ json: {
                ...species, capture_rate: captureRates[pokemonSpeciesName] ?? species.capture_rate,
            } });
            return;
        }

        const chainId = getResourceName(pathname, 'evolution-chain');
        if (chainId) {
            const chain = evolutionChains[chainId] ??
                (pokemonNames.includes(chainId) ? evolutionLink(chainId) : undefined);
            await route.fulfill(chain ? { json: { chain } } : { json: {}, status: 404 });
            return;
        }

        const pokemonName = getResourceName(pathname, 'pokemon');
        const numericForm = Object.entries(pokemonForms).find(([, form]) => String(form.id) === pokemonName)?.[0];
        if (numericForm) {
            await route.fulfill({ json: pokemonVariantsByName.get(numericForm)! });
            return;
        }
        if (pokemonName && pokemonVariantsByName.has(pokemonName)) {
            const pokemon = pokemonVariantsByName.get(pokemonName)!;
            await route.fulfill({ json: options.numericAbilityUrls && pokemonName === 'bulbasaur' ? {
                ...pokemon,
                abilities: pokemon.abilities.map(ability => ability.ability.name === 'overgrow' ? {
                    ...ability, ability: { ...ability.ability, url: `${API_ROOT}/ability/65/` },
                } : ability),
            } : pokemon });
            return;
        }

        const moveName = getResourceName(pathname, 'move');
        if (moveName && movesByName.has(moveName)) {
            await route.fulfill({ json: movesByName.get(moveName)! });
            return;
        }

        const machineName = getResourceName(pathname, 'machine');
        if (machineName) {
            const machineMove = moveFixtures.find((move, index) =>
                move.learnMethod === 'machine' && String(index + 1) === machineName
            );
            if (!machineMove?.machineItem) {
                await route.fulfill({ json: {}, status: 404 });
                return;
            }
            await route.fulfill({ json: {
                item: apiItem('item', machineMove.machineItem),
                version_group: apiItem('version-group', 'scarlet-violet'),
            } });
            return;
        }

        const abilityName = getResourceName(pathname, 'ability');
        if (abilityName) {
            await route.fulfill({ json: makeAbility(options.numericAbilityUrls && abilityName === '65' ? 'overgrow' : abilityName) });
            return;
        }

        const itemName = getResourceName(pathname, 'item');
        if (itemName && ['oran-berry', 'miracle-seed'].includes(itemName)) {
            await route.fulfill({ json: makeItem(itemName) });
            return;
        }

        const typeName = getResourceName(pathname, 'type');
        if (typeName && typesByName.has(typeName)) {
            await route.fulfill({ json: typesByName.get(typeName)! });
            return;
        }

        await route.fulfill({ json: {}, status: 404 });
    });
};

export const openMockedShowcase = async (
    page: Page,
    params: Record<string, string> = { pokemon: 'bulbasaur' }
) => {
    await mockShowcaseApi(page);

    const search = new URLSearchParams({ pokemon: 'bulbasaur', ...params });
    const pokemon = search.get('pokemon') ?? 'bulbasaur';

    await page.goto(`/showcase?${search.toString()}`);
    await expect(page).toHaveTitle(/Showcase - Pokemon/i);
    await expect(getPokemonSelector(page)).toHaveValue(getPokemonLabel(pokemon));
    // await expect(getGenerationSelector(page)).toHaveText('9');
    // MUI dialogs hide background panels from the accessibility tree.
    const tab = search.get('tab') === 'description' ? 'Description' : 'Battle';
    await expect(page.getByRole('tabpanel', { name: tab, includeHidden: true })).toHaveAttribute('aria-busy', 'false');
};

export const expectSearchParam = async (
    page: Page,
    name: string,
    value: string | null
) => {
    await expect.poll(() => new URL(page.url()).searchParams.get(name)).toBe(value);
};

export const getMovesGrid = (page: Page) => page.getByRole('grid');

export const getGenerationSelector = (page: Page) =>
    page.locator('#pokemon-generation-select');

export const getPokemonSelector = (page: Page) => page.locator('input[role="combobox"]');

export const waitForMoveRows = async (page: Page) => {
    await expect(
        getMovesGrid(page).getByLabel(/Open move info for/i).first()
    ).toBeVisible();
};
