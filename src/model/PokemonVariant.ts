export type PokemonItemSimple = {
	name: string
	url: string
}

export type PokemonGender = 'male' | 'female' | 'both' | 'genderless' | 'unknown'

export type PokemonAbility = {
	ability: PokemonItemSimple
	is_hidden: boolean
	slot: number
}

export type PokemonCry = {
	latest: string | null
	legacy: string | null
}

export type PokemonHeldItemVersionDetail = {
	rarity: number
	version: PokemonItemSimple
}

export type PokemonHeldItem = {
	item: PokemonItemSimple
	version_details: PokemonHeldItemVersionDetail[]
}

export type VersionGroupDetails = {
	level_learned_at: number
	move_learn_method: PokemonItemSimple
	version_group: PokemonItemSimple
	// order
}

// Pokemon's Move - from /pokemon/{pokemon}.moves
// which is different from /moves/{move}, sadly
export type PokemonsMove = {
	move: PokemonItemSimple
	version_group_details: VersionGroupDetails[]
}

export type PokemonSprites = {
	back_default: string | null
	back_female: string | null
	back_shiny: string | null
	back_shiny_female: string | null
	front_default: string | null
	front_female: string | null
	front_shiny: string | null
	front_shiny_female: string | null
	// other
	// versions
}

export type PokemonStat = {
	base_stat: number
	effort: number
	stat: PokemonItemSimple
}

export type PokemonType = {
	slot: number
	type: PokemonItemSimple
}

export type PokemonVariant = PokemonItemSimple & {
	abilities: PokemonAbility[] | undefined
	base_experience: number | undefined
	cries: PokemonCry | undefined
	forms: PokemonItemSimple[] | undefined
	// game_indices
	height: number | undefined
	held_items: PokemonHeldItem[] | undefined
	id: number | undefined
	is_default: boolean | undefined
	location_area_encounters: string | undefined
	moves: PokemonsMove[] | undefined
	order: number | undefined
	// past_abilities
	// past_types
	species: PokemonItemSimple | undefined
	sprites: PokemonSprites | undefined
	stats: PokemonStat[] | undefined
	types: PokemonType[] | undefined
	weight: number | undefined
	// derived from /gender endpoints and merged into the state list after load
	gender: PokemonGender | undefined
}
