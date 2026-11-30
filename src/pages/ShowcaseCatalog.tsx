import { Alert, Box, Button, Divider, LinearProgress, Link, Paper, Stack, Typography } from '@mui/material';
import { type ReactNode, useCallback, useEffect } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import FullPaper from '../components/FullPaper';
import MoveStats from '../components/pokemon/MoveStats';
import ResourceDescription from '../components/pokemon/ResourceDescription';
import ShowcaseContainer from '../components/pokemon/ShowcaseContainer';
import ShowcaseNavigation from '../components/pokemon/ShowcaseNavigation';
import Type from '../components/pokemon/Type';
import { toTitleCase } from '../helpers/common';
import getPokemonLabel from '../helpers/PokemonLabel';
import moveIdToLabel from '../helpers/pokemonMoveLabeler';
import { getPokemonSpeciesForVariants } from '../helpers/pokemonSpecies';
import { useAppDispatch, useAppSelector } from '../hooks/hooks';
import type { PokemonMove } from '../model/PokemonMove';
import type { PokemonItemSimple } from '../model/PokemonVariant';
import type { ShowcaseCatalog } from '../model/showcaseCatalogs';
import { type AbilityApiResponse, loadAbilityDetails, selectAbilityFetchStateByUrl } from '../state/abilitySlice';
import { type ItemApiResponse, loadItemDetails, selectItemFetchStateByUrl } from '../state/itemSlice';
import { loadMove, selectMoveFetchState } from '../state/pokemonMovesSlice';
import { resourceListErrorMessage, useResourceListQuery } from '../state/resourceLists';

const resourceLabel = (name: string) => toTitleCase(name.replaceAll('-', ' '));

const LoadError = ({ children, retry }: { children: ReactNode; retry: () => void }) => (
    <Alert severity="error" action={<Button color="inherit" size="small" onClick={retry}>Retry</Button>}>
        {children}
    </Alert>
);

const RelatedPokemon = ({ variants }: { variants: PokemonItemSimple[] }) => {
    const { data: species, error, refetch } = useResourceListQuery('pokemon-species', { skip: !variants.length });
    if (variants.length && error) {
        return <LoadError retry={refetch}>Could not load Pokémon: {resourceListErrorMessage(error)}</LoadError>;
    }
    if (variants.length && !species) return <LinearProgress aria-label="Loading related Pokémon" />;

    const related = getPokemonSpeciesForVariants(variants, species ?? []);
    if (!related.length) return <Typography color="text.secondary">No Pokémon listed.</Typography>;

    return (
        <Box component="ul" sx={{
            display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(3, 1fr)' }, gap: 1,
            listStyle: 'none', m: 0, p: 0.5, maxHeight: { xs: 300, md: 420 }, overflowY: 'auto',
        }}>
            {related.map(({ name }) => (
                <li key={name}>
                    <Link component={RouterLink} to={`/showcase?pokemon=${encodeURIComponent(name)}`}>
                        {getPokemonLabel(name)}
                    </Link>
                </li>
            ))}
        </Box>
    );
};

type EntryContentProps = {
    data: AbilityApiResponse | ItemApiResponse | PokemonMove;
    label: string;
    relatedTitle: string;
    variants: PokemonItemSimple[];
    sprite?: string | null;
    children?: ReactNode;
};

const EntryContent = ({ data, label, relatedTitle, variants, sprite, children }: EntryContentProps) => (
    <Box sx={{
        display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
        gap: 2, alignItems: 'start',
    }}>
        <FullPaper>
            <Stack spacing={2}>
                <Stack direction="row" spacing={1} alignItems="center">
                    {sprite && <Box component="img" src={sprite} alt="" width={40} height={40} />}
                    <Typography component="h2" variant="h5">{label}</Typography>
                </Stack>
                {children}
                <ResourceDescription resource={data} />
            </Stack>
        </FullPaper>
        <FullPaper>
            <Typography component="h2" variant="h6" gutterBottom>{relatedTitle}</Typography>
            <RelatedPokemon variants={variants} />
        </FullPaper>
    </Box>
);

type EntryProps = { resource: ShowcaseCatalog['resource']; entry: PokemonItemSimple; label: string };

const CatalogEntry = ({ resource, entry, label }: EntryProps) => {
    const dispatch = useAppDispatch();
    const details = useAppSelector(state => {
        switch (resource) {
            case 'ability': return selectAbilityFetchStateByUrl(state, entry.url);
            case 'item': return selectItemFetchStateByUrl(state, entry.url);
            case 'move': return selectMoveFetchState(state, entry.name, entry.url);
        }
    });
    const load = useCallback(() => {
        switch (resource) {
            case 'ability': dispatch(loadAbilityDetails(entry.url)); break;
            case 'item': dispatch(loadItemDetails(entry.url)); break;
            case 'move': dispatch(loadMove(entry.url)); break;
        }
    }, [dispatch, entry.url, resource]);

    useEffect(() => {
        if (details.status === 'idle') load();
    }, [details.status, load]);

    if (details.status === 'error') return <LoadError retry={load}>Could not load {label}: {details.message}</LoadError>;
    if (details.status !== 'success') return <LinearProgress aria-label={`Loading ${label}`} />;

    if ('ability' in details) {
        const { ability } = details;
        const variants = (ability.pokemon ?? []).flatMap(slot => slot.pokemon ? [slot.pokemon] : []);
        return (
            <EntryContent data={ability} label={label} relatedTitle={`Pokémon with ${label}`} variants={variants}>
                {ability.generation && <Typography>
                    Introduced in Generation {ability.generation.name.replace('generation-', '').toUpperCase()}
                </Typography>}
            </EntryContent>
        );
    }
    if ('item' in details) {
        const { item } = details;
        return (
            <EntryContent data={item} label={label} sprite={item.sprites?.default}
                relatedTitle={`Pokémon that hold ${label} in the wild`} variants={item.held_by_pokemon.map(p => p.pokemon)}>
                {item.category && <Typography>Category: {resourceLabel(item.category.name)}</Typography>}
                {typeof item.fling_power === 'number' && <Typography>Fling power: {item.fling_power}</Typography>}
            </EntryContent>
        );
    }
    const { move } = details;
    return (
        <EntryContent data={move} label={label} relatedTitle={`Pokémon that learn ${label}`}
            variants={move.learned_by_pokemon ?? []}>
            <Stack direction="row" spacing={1} alignItems="center">
                <Type typeName={move.type.name} />
                <Typography>{resourceLabel(move.damage_class.name)}</Typography>
            </Stack>
            <MoveStats move={move} />
        </EntryContent>
    );
};

const ShowcaseCatalogPage = ({ catalog }: { catalog: ShowcaseCatalog }) => {
    const { resource, label, title } = catalog;
    const { pathname, search, hash } = useLocation();
    const navigate = useNavigate();
    const { currentData: entries, error, refetch } = useResourceListQuery(resource);
    const requested = new URLSearchParams(search).get(resource)?.trim().toLowerCase();
    const selected = requested ? entries?.find(entry => entry.name === requested) : entries?.[0];
    const getLabel = resource === 'move' ? moveIdToLabel : resourceLabel;

    useEffect(() => { document.title = `Showcase - ${title}`; }, [title]);

    const selectEntry = (name: string) => {
        if (name === selected?.name) return;
        const params = new URLSearchParams(search);
        params.set(resource, name);
        navigate({ pathname, search: params.toString(), hash });
    };

    return (
        <ShowcaseContainer>
            <Paper component="main" elevation={4} sx={{ width: '100%', p: 1.25 }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <ShowcaseNavigation label={label} options={entries ?? []} selectedName={selected?.name}
                        getLabel={getLabel} onSelect={selectEntry} />
                    <Divider sx={{ my: 1 }} />
                    {error && (
                        <LoadError retry={refetch}>
                            Could not load {title.toLowerCase()}: {resourceListErrorMessage(error)}
                        </LoadError>
                    )}
                    {!entries && !error && <LinearProgress aria-label={`Loading ${title.toLowerCase()}`} />}
                    {entries?.length === 0 && <Typography>No {title.toLowerCase()} available.</Typography>}
                    {!!entries?.length && !selected && (
                        <Alert severity="warning">Unknown {resource}: {requested}. Choose another {resource} above.</Alert>
                    )}
                    {selected && <CatalogEntry resource={resource} entry={selected} label={getLabel(selected.name)} />}
                </Box>
            </Paper>
        </ShowcaseContainer>
    );
};

export default ShowcaseCatalogPage;
