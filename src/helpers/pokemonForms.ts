export const isRegionalPokemon = (name: string) => /-(alola|galar|hisui|paldea)(-|$)/.test(name);

export const getTransformationLabel = (name: string) => {
    if (/-mega(-|$)/.test(name)) return 'Mega Evolution';
    if (/-gmax$/.test(name)) return 'Gigantamax';
    return undefined;
};

export const isSelectablePokemonForm = (name: string) => isRegionalPokemon(name) || !!getTransformationLabel(name);

export const getPokemonSpeciesName = (name: string) =>
    name.replace(/-(alola|galar|hisui|paldea|mega|gmax)(-|$).*$/, '');
