import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Alert, Box, Button, ButtonBase, CircularProgress, Stack, Typography } from "@mui/material";
import { type Dispatch, Fragment, useEffect, useState } from "react";
import { toTitleCase } from "../../helpers/common";
import getPokemonLabel from "../../helpers/PokemonLabel";
import type { EvolutionDetail, EvolutionLink } from "../../model/PokemonEvolution";

type Props = {
    chainUrl: string | undefined;
    currentSpecies: string | undefined;
    onSelectPokemon: Dispatch<string>;
};

const label = (name: string) => toTitleCase(name.replaceAll('-', ' '));

const describeEvolution = (detail: EvolutionDetail) => {
    const conditions: string[] = [];
    if (detail.trigger?.name) conditions.push(label(detail.trigger.name));
    if (typeof detail.min_level === 'number') conditions.push(`Level ${detail.min_level}+`);
    if (detail.item) conditions.push(`Use ${label(detail.item.name)}`);
    if (detail.held_item) conditions.push(`Holding ${label(detail.held_item.name)}`);
    if (detail.gender === 1) conditions.push('Female');
    else if (detail.gender === 2) conditions.push('Male');
    else if (typeof detail.gender === 'number') conditions.push(`Gender ${detail.gender}`);
    if (typeof detail.min_happiness === 'number') conditions.push(`Friendship ${detail.min_happiness}+`);
    if (typeof detail.min_beauty === 'number') conditions.push(`Beauty ${detail.min_beauty}+`);
    if (typeof detail.min_affection === 'number') conditions.push(`Affection ${detail.min_affection}+`);
    if (detail.known_move) conditions.push(`Knows ${label(detail.known_move.name)}`);
    if (detail.known_move_type) conditions.push(`Knows a ${label(detail.known_move_type.name)} move`);
    if (detail.location) conditions.push(`At ${label(detail.location.name)}`);
    if (detail.time_of_day) conditions.push(label(detail.time_of_day));
    if (detail.trade_species) conditions.push(`Trade for ${getPokemonLabel(detail.trade_species.name)}`);
    if (detail.party_species) conditions.push(`${getPokemonLabel(detail.party_species.name)} in party`);
    if (detail.party_type) conditions.push(`${label(detail.party_type.name)} type in party`);
    if (typeof detail.relative_physical_stats === 'number') {
        const relation = ['<', '=', '>'][detail.relative_physical_stats + 1] ?? '?';
        conditions.push(`Attack ${relation} Defense`);
    }
    if (detail.needs_overworld_rain) conditions.push('Rain');
    if (detail.turn_upside_down) conditions.push('Turn device upside down');
    if (detail.near_special_rock) conditions.push('Near a special rock');
    if (detail.needs_multiplayer) conditions.push('Multiplayer');
    if (detail.region) conditions.push(`In ${label(detail.region.name)}`);
    if (detail.required_pokemon_form) conditions.push(`From ${getPokemonLabel(detail.required_pokemon_form.name)}`);
    if (detail.evolved_pokemon_form) conditions.push(`To ${getPokemonLabel(detail.evolved_pokemon_form.name)}`);
    if (detail.used_move) conditions.push(`Use ${label(detail.used_move.name)}`);
    if (typeof detail.min_move_count === 'number') conditions.push(`Move uses: ${detail.min_move_count}+`);
    if (typeof detail.min_steps === 'number') conditions.push(`Steps: ${detail.min_steps}+`);
    if (typeof detail.min_damage_taken === 'number') conditions.push(`Damage taken: ${detail.min_damage_taken}+`);
    if (detail.allowed_natures?.length) conditions.push(`Nature: ${detail.allowed_natures.map((nature) => label(nature.name)).join(', ')}`);
    if (detail.condition_expression) {
        conditions.push(`Condition: ${detail.condition_expression.expression}`);
        if (typeof detail.condition_expression.percentage_chance === 'number') conditions.push(`Chance: ${detail.condition_expression.percentage_chance}%`);
    }
    return conditions.join('\n') || 'Evolution requirements unavailable';
};

const getPaths = (link: EvolutionLink): EvolutionLink[][] =>
    link.evolves_to.length
        ? link.evolves_to.flatMap((next) => getPaths(next).map((path) => [link, ...path]))
        : [[link]];

type EvolutionStep = { link: EvolutionLink; description?: string };

const getDescriptions = (link: EvolutionLink) => [...new Set(link.evolution_details.map(describeEvolution))];

const getAlternativeRows = (link: EvolutionLink): EvolutionStep[][] =>
    link.evolves_to.flatMap((next) => [
        ...getDescriptions(next).slice(1).map((description) => [
            { link },
            { link: next, description },
        ]),
        ...getAlternativeRows(next),
    ]);

const getEvolutionRows = (chain: EvolutionLink): EvolutionStep[][] => [
    ...getPaths(chain).map((path) => path.map((link, index) => ({
        link,
        description: index > 0 ? getDescriptions(link)[0] : undefined,
    }))),
    ...getAlternativeRows(chain),
];

const isEvolutionLink = (value: unknown): value is EvolutionLink => {
    if (!value || typeof value !== 'object' || !('species' in value) ||
        !('evolution_details' in value) || !('evolves_to' in value)) return false;
    const species = value.species;
    return !!species && typeof species === 'object' && 'name' in species && typeof species.name === 'string' &&
        'url' in species && typeof species.url === 'string' &&
        Array.isArray(value.evolution_details) &&
        value.evolution_details.every((detail: unknown) => !!detail && typeof detail === 'object') &&
        Array.isArray(value.evolves_to) && value.evolves_to.every(isEvolutionLink);
};

const EvolutionLine = ({ chainUrl, currentSpecies, onSelectPokemon }: Props) => {
    const [chain, setChain] = useState<EvolutionLink>();
    const [error, setError] = useState<string>();
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!chainUrl) return;
        const controller = new AbortController();
        fetch(chainUrl, { signal: controller.signal })
            .then((response) => {
                if (!response.ok) throw new Error(`Request failed (${response.status})`);
                return response.json();
            })
            .then((data: { chain: unknown }) => {
                if (!isEvolutionLink(data.chain)) throw new Error('Invalid evolution chain');
                setChain(data.chain);
            })
            .catch((err: unknown) => {
                if (!controller.signal.aborted) setError(err instanceof Error ? err.message : String(err));
            });
        return () => controller.abort();
    }, [chainUrl, attempt]);

    return (
        <Box component="section" aria-label="Evolution line">
            <Typography component="h3" variant="caption" color="textSecondary">Evolution line</Typography>
            {!chainUrl && (
                <Typography variant="body2" color="text.secondary">Evolution data unavailable.</Typography>
            )}
            {chainUrl && error && (
                <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => { setError(undefined); setAttempt((value) => value + 1); }}>Retry</Button>}>
                    Could not load evolution line: {error}
                </Alert>
            )}
            {chainUrl && !error && !chain && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
                    <CircularProgress size={18} />
                    <Typography variant="body2">Loading evolution line...</Typography>
                </Box>
            )}
            {chainUrl && !error && chain && (
                <Stack spacing={1} sx={{ mt: 1 }}>
                    {chain.evolves_to.length === 0 && (
                        <Typography variant="body2" color="text.secondary">This Pokémon does not evolve.</Typography>
                    )}
                    {getEvolutionRows(chain).map((row) => (
                        <Box key={JSON.stringify(row.map(({ link, description }) => [link.species.name, description]))} sx={{ display: 'flex', width: '100%', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: 0.5 }}>
                            {row.map(({ link, description }, index) => {
                                const id = link.species.url.match(/\/(\d+)\/?$/)?.[1];
                                const isCurrent = link.species.name === currentSpecies;
                                return (
                                    <Fragment key={link.species.name}>
                                        {index > 0 && (
                                            <Box sx={{ display: 'flex', flex: '1 1 0', minWidth: 0, flexDirection: 'column', alignItems: 'center', textAlign: 'center', overflowWrap: 'anywhere' }}>
                                                <ArrowForwardIcon fontSize="small" color="action" aria-hidden="true" />
                                                {(description ?? 'Evolution requirements unavailable')
                                                    .split('\n')
                                                    .map((condition, conditionIndex) => (
                                                        <Typography
                                                            key={`${conditionIndex}-${condition}`}
                                                            variant="caption"
                                                            color="text.secondary"
                                                        >
                                                            {condition}
                                                        </Typography>
                                                    ))}
                                            </Box>
                                        )}
                                        <Box sx={{ display: 'flex', flex: '1 1 0', minWidth: 0, justifyContent: 'center' }}>
                                            <ButtonBase
                                                onClick={() => onSelectPokemon(link.species.name)}
                                                aria-label={`${getPokemonLabel(link.species.name)}${isCurrent ? ' (current Pokémon)' : ''}`}
                                                aria-current={isCurrent ? 'true' : undefined}
                                                sx={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: 88, border: 1, borderColor: isCurrent ? 'primary.main' : 'divider', borderRadius: 2, p: 0.5, bgcolor: isCurrent ? 'action.selected' : 'transparent' }}
                                            >
                                                {id && <Box component="img" src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`} alt="" width={72} height={72} sx={{ maxWidth: '100%', objectFit: 'contain' }} />}
                                                <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{getPokemonLabel(link.species.name)}</Typography>
                                            </ButtonBase>
                                        </Box>
                                    </Fragment>
                                );
                            })}
                        </Box>
                    ))}
                </Stack>
            )}
        </Box>
    );
};

export default EvolutionLine;
