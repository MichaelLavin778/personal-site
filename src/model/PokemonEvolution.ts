import type { PokemonItemSimple } from "./PokemonVariant";

type Resource = PokemonItemSimple | null;

export type EvolutionDetail = {
    trigger: Resource;
    item: Resource;
    held_item: Resource;
    known_move: Resource;
    known_move_type: Resource;
    location: Resource;
    party_species: Resource;
    party_type: Resource;
    trade_species: Resource;
    region?: Resource;
    required_pokemon_form?: Resource;
    evolved_pokemon_form?: Resource;
    used_move?: Resource;
    allowed_natures?: PokemonItemSimple[] | null;
    min_level: number | null;
    min_happiness: number | null;
    min_beauty: number | null;
    min_affection: number | null;
    gender: number | null;
    relative_physical_stats: number | null;
    time_of_day: string;
    needs_overworld_rain: boolean;
    turn_upside_down: boolean;
    near_special_rock?: boolean;
    needs_multiplayer?: boolean;
    min_move_count?: number | null;
    min_steps?: number | null;
    min_damage_taken?: number | null;
    condition_expression?: { expression: string; percentage_chance: number | null } | null;
};

export type EvolutionLink = {
    species: PokemonItemSimple;
    evolution_details: EvolutionDetail[];
    evolves_to: EvolutionLink[];
};
