import { Box, Grid, Tab, Tabs, Typography } from "@mui/material";
import { type Dispatch, useRef } from "react";
import { toTitleCase } from "../../helpers/common";
import { useElementRect } from "../../hooks/useElementRect";
import type { Pokemon } from "../../model/Pokemon";
import type { PokemonVariant } from "../../model/PokemonVariant";
import FullPaper from "../FullPaper";
import BattleInfo from "./BattleInfo";
import Cries from "./Cries";
import EvolutionLine from "./EvolutionLine";
import PokemonSprites from "./PokemonSprites";

type PokemonProps = {
    pokemon: PokemonVariant;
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
    return `${(8 - genderRate) * 12.5}% male, ${genderRate * 12.5}% female`;
};

const PokemonDetails = ({ pokemon, species, onSelectPokemon, selectedTab, onSelectTab }: PokemonProps) => {
    // purpose of tracking this is to make right col the same height as the left
    const leftColRef = useRef<HTMLDivElement>(null);
    const leftColumnRect = useElementRect(leftColRef);

    // generation data
    // const generations = useAppSelector(getGenerations);
    // const [selectedGenerationId, setSelectedGenerationId] = useState<number>(generations.at(-1)?.id ?? 9);
    // const selectedGenerationValue = generations.some((generation) => generation.id === selectedGenerationId)
    //     ? selectedGenerationId
    //     : '';

    // hide until pokemon is loaded
    if (!pokemon) return null;

    const heldItemNames = (pokemon.held_items ?? [])
        .map(({ item }) => toTitleCase(item.name.replace(/-/g, ' ')));
    const evYield = pokemon.stats
        ?.filter(({ effort }) => effort > 0)
        .map(({ effort, stat }) =>
            `${effort} ${stat.name === 'hp' ? 'HP' : toTitleCase(stat.name.replace(/-/g, ' '))}`
        );
    const evYieldText = pokemon.stats?.length ? evYield?.join(', ') || 'None' : '-';
    const eggGroups = species?.egg_groups?.map(({ name }) => eggGroupLabels[name] ?? toTitleCase(name.replace(/-/g, ' ')));

    return (
        <Grid container={true} spacing={2} alignItems="flex-start">
            {/* Sprites */}
            <PokemonSprites pokemon={pokemon} />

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
            {selectedTab === 'battle' && <BattleInfo pokemon={pokemon} />}

            {/* Description */}
            <Grid
                aria-labelledby="pokemon-details-tab-description"
                hidden={selectedTab !== 'description'}
                id="pokemon-details-panel-description"
                role="tabpanel"
                size={12}
            >
                {selectedTab === 'description' && (
                    <Grid container={true} spacing={2} alignItems="flex-start">
                        {/* Left column */}
                        <Grid size={{ md: 12, lg: 6 }} ref={leftColRef}>
                            <FullPaper>
                                <Grid container={true} spacing={1}>
                                    {/* Height */}
                                    <Grid size={6}>
                                        <>
                                            <Box>
                                                <Typography component="span" variant="caption" color="textSecondary">Height</Typography>
                                            </Box>
                                            <Typography>{pokemon.height ? pokemon.height / 10 : '-'} m</Typography>
                                        </>
                                    </Grid>
                                    {/* Weight */}
                                    <Grid size={6}>
                                        <>
                                            <Box>
                                                <Typography component="span" variant="caption" color="textSecondary">Weight</Typography>
                                            </Box>
                                            <Typography>{pokemon.weight ? pokemon.weight / 10 : '-'} kg</Typography>
                                        </>
                                    </Grid>

                                    {/* Cries */}
                                    <Grid size={12}>
                                        <Cries cries={pokemon.cries} />
                                    </Grid>
                                </Grid>
                            </FullPaper>
                            <FullPaper sx={{ mt: 2 }}>
                                <Grid container={true} spacing={1}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Base Experience</Typography>
                                        </Box>
                                        <Typography>{pokemon.base_experience ?? '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">EV Yield</Typography>
                                        </Box>
                                        <Typography>{evYieldText}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Catch Rate</Typography>
                                        </Box>
                                        <Typography>{species?.capture_rate ?? '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Base Friendship</Typography>
                                        </Box>
                                        <Typography>{species?.base_happiness ?? '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Growth Rate</Typography>
                                        </Box>
                                        <Typography>
                                            {species?.growth_rate ? toTitleCase(species.growth_rate.name.replace(/-/g, ' ')) : '-'}
                                        </Typography>
                                    </Grid>
                                </Grid>
                            </FullPaper>
                        </Grid>

                        {/* Right column */}
                        <Grid
                            size={{ md: 12, lg: 6 }}
                            sx={{ display: 'flex', flexDirection: 'column', minHeight: { lg: leftColumnRect.height || 'auto' } }}
                        >
                            <FullPaper sx={{ flexGrow: 1 }}>
                                <Grid container={true} spacing={1}>
                                    {/* Evolution line */}
                                    <Grid size={12}>
                                        <EvolutionLine
                                            key={species?.evolution_chain?.url ?? species?.name}
                                            chainUrl={species?.evolution_chain?.url}
                                            currentSpecies={species?.name}
                                            onSelectPokemon={onSelectPokemon}
                                        />
                                    </Grid>

                                    {/* Held items */}
                                    <Grid size={4}>
                                        <>
                                            <Box>
                                                <Typography component="span" variant="caption" color="textSecondary">Held Items</Typography>
                                            </Box>
                                            <Typography>{heldItemNames.length > 0 ? heldItemNames.join(', ') : '-'}</Typography>
                                        </>
                                    </Grid>
                                </Grid>
                            </FullPaper>
                            <FullPaper sx={{ mt: 2 }}>
                                <Grid container={true} spacing={1}>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Egg Groups</Typography>
                                        </Box>
                                        <Typography>{eggGroups?.join(', ') || '-'}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Gender Ratio</Typography>
                                        </Box>
                                        <Typography>{getGenderRatio(species?.gender_rate)}</Typography>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <Box>
                                            <Typography component="span" variant="caption" color="textSecondary">Egg Cycles</Typography>
                                        </Box>
                                        <Typography>{species?.hatch_counter ?? '-'}</Typography>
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
