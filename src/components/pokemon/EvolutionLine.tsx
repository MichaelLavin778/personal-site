import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { Alert, Box, Button, ButtonBase, CircularProgress, Stack, Typography } from "@mui/material";
import { type Dispatch, Fragment, useEffect, useState } from "react";
import { toTitleCase } from "../../helpers/common";
import getPokemonLabel from "../../helpers/PokemonLabel";
import { getPokemonSpeciesName, getTransformationLabel } from "../../helpers/pokemonForms";
import { useAppSelector } from "../../hooks/hooks";
import type { EvolutionDetail, EvolutionLink } from "../../model/PokemonEvolution";
import { getPokemonOptions } from "../../state/pokemonSlice";

type Props = {
    chainUrl: string | undefined;
    currentSpecies: string | undefined;
    currentPokemon: string;
    onSelectPokemon: Dispatch<string>;
};

const label = (name: string) => toTitleCase(name.replaceAll('-', ' '));

const describeEvolution = (detail: EvolutionDetail) => {
    const conditions: string[] = [];
    if (detail.trigger?.name) conditions.push(label(detail.trigger.name));
    if (typeof detail.min_level === 'number') conditions.push(`Level ${detail.min_level}+`);
    if (detail.item) {
        const item = label(detail.item.name);
        conditions.push(detail.trigger?.name === 'use-item' ? item : `Use ${item}`);
    }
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

type EvolutionStep = { link: EvolutionLink; name: string; formUrl?: string; sprite?: string; description?: string };

const getEvolutionRows = (chain: EvolutionLink): EvolutionStep[][] =>
    getPaths(chain).flatMap((path) =>
        path.slice(1).reduce<EvolutionStep[][]>((rows, link, index) => {
            const details = link.evolution_details.length ? link.evolution_details : [undefined];
            return rows.flatMap((row) => {
                const source = row[row.length - 1];
                if (source.link !== path[index]) return [row];
                const nextRows = details.flatMap((detail) => {
                    const sourceName = detail?.required_pokemon_form?.name ?? path[index].species.name;
                    if (index > 0 && source.name !== sourceName) return [];
                    return [[
                        ...row.slice(0, -1),
                        {
                            ...source, name: sourceName,
                            formUrl: sourceName !== path[index].species.name
                                ? detail?.required_pokemon_form?.url ?? source.formUrl : undefined,
                        },
                        {
                            link,
                            name: detail?.evolved_pokemon_form?.name ?? link.species.name,
                            formUrl: detail?.evolved_pokemon_form?.name !== link.species.name
                                ? detail?.evolved_pokemon_form?.url : undefined,
                            description: detail ? describeEvolution(detail) : undefined,
                        },
                    ]];
                });
                return nextRows.length ? nextRows : [row];
            });
        }, [[{ link: path[0], name: path[0].species.name }]]));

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

const EvolutionLine = ({ chainUrl, currentSpecies, currentPokemon, onSelectPokemon }: Props) => {
    const pokemonOptions = useAppSelector(getPokemonOptions);
    const [rows, setRows] = useState<EvolutionStep[][]>();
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
            .then(async (data: { chain: unknown }) => {
                if (!isEvolutionLink(data.chain)) throw new Error('Invalid evolution chain');
                const evolutionRows = getEvolutionRows(data.chain);
                const formUrls = [...new Set(evolutionRows.flatMap((row) =>
                    row.flatMap((step) => step.formUrl ? [step.formUrl] : [])))];
                const forms = new Map(await Promise.all(formUrls.map(async (url) => {
                    const response = await fetch(url, { signal: controller.signal });
                    if (!response.ok) throw new Error(`Form request failed (${response.status})`);
                    const form: {
                        pokemon: { name: string }; sprites: { front_default: string | null };
                    } = await response.json();
                    if (!form.pokemon?.name || !form.sprites?.front_default) throw new Error('Invalid evolution form');
                    return [url, form] as const;
                })));
                const resolvedRows = evolutionRows.map((row) => row.map((step) => {
                    const form = step.formUrl ? forms.get(step.formUrl) : undefined;
                    return form
                        ? { ...step, name: form.pokemon.name, sprite: form.sprites.front_default ?? undefined } : step;
                }));
                const sourcePokemon = getTransformationLabel(currentPokemon) ? currentSpecies : currentPokemon;
                const matchingRows = resolvedRows.filter((row) =>
                    row.some((step) => step.link.species.name === currentSpecies && step.name === sourcePokemon));
                const compatibleRows = resolvedRows.filter((row) => {
                    const members = row.filter((step) => step.link.species.name === currentSpecies);
                    if (members.length) return members.some((step) => step.name === sourcePokemon);
                    return matchingRows.some((matching) => row.every((step) => {
                        const shared = matching.find((member) => member.link.species.name === step.link.species.name);
                        return !shared || shared.name === step.name;
                    }));
                });
                const uniqueRows = [...new Map(compatibleRows.map((row) => [
                    JSON.stringify(row.map(({ name, description }) => [name, description])), row,
                ])).values()];
                if (!uniqueRows.length) {
                    const response = await fetch(`https://pokeapi.co/api/v2/pokemon/${currentPokemon}/`, {
                        signal: controller.signal,
                    });
                    if (!response.ok) throw new Error(`Pokémon request failed (${response.status})`);
                    const pokemon: { sprites: { front_default: string | null } } = await response.json();
                    if (!pokemon.sprites?.front_default) throw new Error('Invalid evolution sprite');
                    const link = getPaths(data.chain).flat().find((member) => member.species.name === currentSpecies);
                    if (!link) throw new Error('Selected species is missing from the evolution chain');
                    uniqueRows.push([{ link, name: currentPokemon, sprite: pokemon.sprites.front_default }]);
                }
                if (!controller.signal.aborted) setRows(uniqueRows);
            })
            .catch((err: unknown) => {
                if (!controller.signal.aborted) setError(err instanceof Error ? err.message : String(err));
            });
        return () => controller.abort();
    }, [chainUrl, currentSpecies, currentPokemon, attempt]);

    const displayRows = (rows ?? []).flatMap((row) => [
        row,
        ...row.flatMap((step, index) => step.name === step.link.species.name
            ? pokemonOptions.flatMap((form) => {
                const description = getTransformationLabel(form.name);
                if (!description || getPokemonSpeciesName(form.name) !== step.name) return [];
                const id = form.url.match(/\/(\d+)\/?$/)?.[1];
                return [[...row.slice(0, index + 1), {
                    link: step.link, name: form.name, description,
                    sprite: id ? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png` : undefined,
                }]];
            }) : []),
    ]).filter((row) => !getTransformationLabel(currentPokemon) || row.some((step) => step.name === currentPokemon));
    const uniqueDisplayRows = [...new Map(displayRows.map((row) => [
        JSON.stringify(row.map(({ name, description }) => [name, description])), row,
    ])).values()];
    const completeRows = uniqueDisplayRows.filter((row) => !uniqueDisplayRows.some((other) =>
        other.length > row.length && row.every((step, index) =>
            step.name === other[index].name && step.description === other[index].description)));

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
            {chainUrl && !error && !rows && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, py: 1 }}>
                    <CircularProgress size={18} />
                    <Typography variant="body2">Loading evolution line...</Typography>
                </Box>
            )}
            {chainUrl && !error && rows && (
                <Stack spacing={1} sx={{ mt: 1 }}>
                    {completeRows.map((row) => (
                        <Box key={JSON.stringify(row.map(({ name, description }) => [name, description]))} sx={{ display: 'flex', width: '100%', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-around', gap: 0.5 }}>
                            {row.map(({ link, name, sprite, description }, index) => {
                                const id = link.species.url.match(/\/(\d+)\/?$/)?.[1];
                                const isCurrent = name === currentPokemon;
                                return (
                                    <Fragment key={name}>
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
                                                onClick={() => onSelectPokemon(name)}
                                                aria-label={`${getPokemonLabel(name)}${isCurrent ? ' (current Pokémon)' : ''}`}
                                                aria-current={isCurrent ? 'true' : undefined}
                                                sx={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: 88, border: 1, borderColor: isCurrent ? 'primary.main' : 'divider', borderRadius: 2, p: 0.5, bgcolor: isCurrent ? 'action.selected' : 'transparent' }}
                                            >
                                                {(sprite || id) && <Box component="img" src={sprite ?? `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`} alt="" width={72} height={72} sx={{ maxWidth: '100%', objectFit: 'contain' }} />}
                                                <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{getPokemonLabel(name)}</Typography>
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
