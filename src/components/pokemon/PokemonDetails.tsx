import { Box, Grid, Skeleton, Tab, Tabs, Typography } from "@mui/material";
import { blue, pink } from "@mui/material/colors";
import { type Dispatch } from "react";
import { toTitleCase } from "../../helpers/common";
import type { Pokemon } from "../../model/Pokemon";
import type { PokemonVariant } from "../../model/PokemonVariant";
import FullPaper from "../FullPaper";
import BattleInfo from "./BattleInfo";
import Cries from "./Cries";
import EvolutionLine from "./EvolutionLine";
import PokemonSprites from "./PokemonSprites";

type PokemonProps = {
    pokemon: PokemonVariant | undefined;
    pokemonName: string;
    species: Pokemon | undefined;
    onSelectPokemon: Dispatch<string>;
    selectedTab: PokemonDetailsTab;
    onSelectTab: Dispatch<PokemonDetailsTab>;
}

export type PokemonDetailsTab = 'battle' | 'description';

const eggGroupLabels: Record<string, string> = {
    ground: 'Field',
    plant: 'Grass',
    humanshape: 'Human-Like',
    indeterminate: 'Amorphous',
    'no-eggs': 'Undiscovered',
    water1: 'Water 1',
    water2: 'Water 2',
    water3: 'Water 3',
};

const getGenderRatio = (genderRate: number | null | undefined) => {
    if (genderRate === -1) return 'Genderless';
    if (genderRate === null || genderRate === undefined || !Number.isInteger(genderRate) || genderRate < 0 || genderRate > 8) return '-';
    return (
        <>
            <Box component="span" sx={{ color: (theme) => theme.palette.mode === 'dark' ? blue[200] : blue[800] }}>
                {(8 - genderRate) * 12.5}% male
            </Box>
            {', '}
            <Box component="span" sx={{ color: (theme) => theme.palette.mode === 'dark' ? pink[200] : pink[800] }}>
                {genderRate * 12.5}% female
            </Box>
        </>
    );
};

const PokemonDetails = ({ pokemon, pokemonName, species, onSelectPokemon, selectedTab, onSelectTab }: PokemonProps) => {
    // generation data
    // const generations = useAppSelector(getGenerations);
    // const [selectedGenerationId, setSelectedGenerationId] = useState<number>(generations.at(-1)?.id ?? 9);
    // const selectedGenerationValue = generations.some((generation) => generation.id === selectedGenerationId)
    //     ? selectedGenerationId
    //     : '';

    const speciesLoading = !species?.id;
    const heldItemNames = (pokemon?.held_items ?? [])
        .map(({ item }) => toTitleCase(item.name.replace(/-/g, ' ')));
    const evYield = pokemon?.stats
        ?.filter(({ effort }) => effort > 0)
        .map(({ effort, stat }) =>
            `${effort} ${stat.name === 'hp' ? 'HP' : toTitleCase(stat.name.replace(/-/g, ' '))}`
        );
    const evYieldText = pokemon?.stats?.length ? evYield?.join(', ') || 'None' : '-';
    const eggGroups = species?.egg_groups?.map(({ name }) => eggGroupLabels[name] ?? toTitleCase(name.replace(/-/g, ' ')));
    const growthRate = species?.growth_rate ? toTitleCase(species.growth_rate.name.replace(/-/g, ' ')) : '-';
    const heldItems = heldItemNames.length > 0 ? heldItemNames.join(', ') : '-';
    return (
        <Grid container={true} spacing={2} alignItems="flex-start">
            {/* Sprites */}
            {pokemon ? <PokemonSprites pokemon={pokemon} /> : (
                <Grid size={12} sx={{ minHeight: 104, '@media (max-width:447px)': { minHeight: 204 }, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    <Skeleton variant="rounded" width={160} height={96} />
                </Grid>
            )}

            {/* Tabs */}
            <Grid size={12}>
                <Box
                    sx={{
                        display: 'grid',
                        gridTemplateColumns: '72px minmax(0, 1fr) 72px',
                        alignItems: 'center',
                        borderBottom: 1,
                        borderColor: 'divider',
                    }}
                >
                    <Box />
                    <Tabs
                        aria-label="Pokemon details"
                        centered
                        onChange={(_event, tab: PokemonDetailsTab) => onSelectTab(tab)}
                        value={selectedTab}
                        sx={{
                            minWidth: 0,
                            '& .MuiTab-root': {
                                minWidth: { xs: 0, sm: 90 },
                                px: { xs: 0.5, sm: 2 },
                            },
                        }}
                    >
                        <Tab
                            aria-controls="pokemon-details-panel-battle"
                            id="pokemon-details-tab-battle"
                            label="Battle"
                            value="battle"
                        />
                        <Tab
                            aria-controls="pokemon-details-panel-description"
                            id="pokemon-details-tab-description"
                            label="Description"
                            value="description"
                        />
                    </Tabs>
                    {/* <Box sx={{ justifySelf: 'end' }}>
                        <FormControl sx={{ minWidth: 72 }}>
                        <InputLabel htmlFor="pokemon-generation-input" id="pokemon-generation-label">Gen</InputLabel>
                            <Select
                                id="pokemon-generation-select"
                                inputProps={{ id: 'pokemon-generation-input' }}
                                labelId="pokemon-generation-label"
                                label="Gen"
                                name="pokemon-generation"
                                value={selectedGenerationValue}
                                onChange={(event) => setSelectedGenerationId(Number(event.target.value))}
                            >
                                {generations.map((generation) => (
                                    <MenuItem key={generation.id} value={generation.id}>
                                        {generation.id}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>
                    </Box> */}
                </Box>
            </Grid>

            {/* Battle Info */}
            {selectedTab === 'battle' && <BattleInfo key={pokemonName} pokemon={pokemon} />}

            {/* Description */}
            <Grid
                aria-labelledby="pokemon-details-tab-description"
                hidden={selectedTab !== 'description'}
                id="pokemon-details-panel-description"
                role="tabpanel"
                size={12}
                aria-busy={!pokemon || speciesLoading}
            >
                {selectedTab === 'description' && (
                    <Grid container={true} spacing={2} alignItems="flex-start">
                        {/* Left column */}
                        <Grid size={{ md: 12, lg: 6 }}>
                            <FullPaper>
                                <Grid container={true} spacing={1}>
                                    {/* Height */}
                                    <Grid size={6}>
                                        <>
                                            <Box>
                                                <Typography component="span" variant="caption" color="textSecondary">Height</Typography>
                                            </Box>
                                            <Typography>{pokemon ? `${pokemon.height ? pokemon.height / 10 : '-'} m` : <Skeleton width={60} />}</Typography>
                                        </>
                                    </Grid>
                                    {/* Weight */}
                                    <Grid size={6}>
                                        <>
                                            <Box>
                                                <Typography component="span" variant="caption" color="textSecondary">Weight</Typography>
                                            </Box>
                                            <Typography>{pokemon ? `${pokemon.weight ? pokemon.weight / 10 : '-'} kg` : <Skeleton width={60} />}</Typography>
                                        </>
                                    </Grid>

                                    {/* Cries */}
                                    <Grid size={12}>
                                        {pokemon ? <Cries cries={pokemon.cries} /> : (
                                            <>
                                                <Typography component="span" variant="caption" color="textSecondary">Cries</Typography>
                                                <Skeleton variant="rounded" width={120} height={36} />
                                            </>
                                        )}
                                    </Grid>
                                </Grid>
                            </FullPaper>
                            <FullPaper sx={{ mt: 2 }}>
                                <Grid container={true} spacing={1}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Base Experience</Typography>
                                        </Box>
                                        <Typography>{pokemon ? pokemon.base_experience ?? '-' : <Skeleton width={60} />}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">EV Yield</Typography>
                                        </Box>
                                        <Typography>{pokemon ? evYieldText : <Skeleton width={100} />}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Catch Rate</Typography>
                                        </Box>
                                        <Typography>{speciesLoading ? <Skeleton width={60} /> : species?.capture_rate ?? '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Base Friendship</Typography>
                                        </Box>
                                        <Typography>{speciesLoading ? <Skeleton width={60} /> : species?.base_happiness ?? '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Growth Rate</Typography>
                                        </Box>
                                        <Typography>
                                            {speciesLoading ? <Skeleton width={100} /> : growthRate}
                                        </Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Held Items</Typography>
                                        </Box>
                                        <Typography>{pokemon ? heldItems : <Skeleton width={100} />}</Typography>
                                    </Grid>
                                </Grid>
                            </FullPaper>
                            <FullPaper sx={{ mt: 2 }}>
                                <Grid container={true} spacing={1}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Egg Groups</Typography>
                                        </Box>
                                        <Typography>{speciesLoading ? <Skeleton width={100} /> : eggGroups?.join(', ') || '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Gender Ratio</Typography>
                                        </Box>
                                        <Typography>
                                            {speciesLoading
                                                ? <Skeleton width={120} />
                                                : getGenderRatio(species?.gender_rate)}
                                        </Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Egg Cycles</Typography>
                                        </Box>
                                        <Typography>{speciesLoading ? <Skeleton width={60} /> : species?.hatch_counter ?? '-'}</Typography>
                                    </Grid>
                                </Grid>
                            </FullPaper>
                        </Grid>

                        {/* Right column */}
                        <Grid size={{ md: 12, lg: 6 }}>
                            <FullPaper>
                                <Grid container={true} spacing={1}>
                                    {/* Evolution line */}
                                    <Grid size={12}>
                                        {speciesLoading ? (
                                            <Box component="section" aria-label="Evolution line" aria-busy="true">
                                                <Typography component="h3" variant="caption" color="textSecondary">Evolution line</Typography>
                                                <Skeleton variant="rounded" height={96} sx={{ mt: 1 }} />
                                            </Box>
                                        ) : <EvolutionLine
                                            key={species?.evolution_chain?.url ?? species?.name}
                                            chainUrl={species?.evolution_chain?.url}
                                            currentSpecies={species?.name}
                                            onSelectPokemon={onSelectPokemon}
                                        />}
                                    </Grid>
                                </Grid>
                            </FullPaper>
                        </Grid>
                    </Grid>
                )}
            </Grid>
        </Grid>
    );
};

export default PokemonDetails;
