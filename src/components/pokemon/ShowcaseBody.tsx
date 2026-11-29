import SearchIcon from "@mui/icons-material/Search";
import { Autocomplete, Box, InputAdornment, Paper, TextField, Typography } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ShowcaseBottomContext from "../../context/ShowcaseBottomContext";
import { getPokemonNameFromSearch } from "../../helpers/common";
import getPokemonLabel from "../../helpers/PokemonLabel";
import { useAppDispatch, useAppSelector } from "../../hooks/hooks";
import { useElementRect } from "../../hooks/useElementRect";
import { useViewportSize } from "../../hooks/useViewportSize";
import { headerFooterPaddingPx } from "../../model/common";
import type { PokemonItemSimple } from "../../model/PokemonVariant";
import { loadAllPokemonMoves } from "../../state/pokemonMovesSlice";
import { getDefaultPokemonVariant, getNextPokemon, getPokemon, getPokemonOptions, getPreviousPokemon, loadPokemon, loadPokemonVariant } from "../../state/pokemonSlice";
import PokemonDetails, { type PokemonDetailsTab } from "./PokemonDetails";
import PokemonNavigationButton from "./PokemonNavigationButton";
import ShowcaseContainer from "./ShowcaseContainer";

const ShowcaseBody = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const dispatch = useAppDispatch();

	const pokemonList = useAppSelector(getPokemonOptions);
	const currentPokemonName = getPokemonNameFromSearch(location.search);
	const selectedTab: PokemonDetailsTab = new URLSearchParams(location.search).get('tab') === 'description'
		? 'description'
		: 'battle';

	const currentPokemon = useAppSelector((state) => getPokemon(state, currentPokemonName));
	const currentPokemonVariant = useAppSelector((state) => getDefaultPokemonVariant(state, currentPokemonName));
	const previousPokemon = useAppSelector((state) => getPreviousPokemon(state, currentPokemonName));
	const nextPokemon = useAppSelector((state) => getNextPokemon(state, currentPokemonName));
	const currentPokemonId = currentPokemon?.id;
	const currentPokemonUrl = currentPokemon?.url;
	const currentPokemonVariantId = currentPokemonVariant?.id;
	const currentPokemonVariantMoves = currentPokemonVariant?.moves;
	const currentPokemonVariantUrl = currentPokemonVariant?.url;

	const [error, setError] = useState<Error | undefined>(undefined);

	// page controls
	const paperRef = useRef<HTMLDivElement>(null);
	const showcaseRect = useElementRect(paperRef);
	const viewportSize = useViewportSize();
	const bottom = useMemo(
		() => {
			if (!showcaseRect.bottom) return 0;
			return Math.ceil(Math.min(showcaseRect.bottom, viewportSize.height - headerFooterPaddingPx));
		},
		[showcaseRect.bottom, viewportSize.height]
	);
	const heightContextValue = useMemo(() => ({
		bottom
	}), [bottom]);

	const selectTab = useCallback((tab: PokemonDetailsTab) => {
		const params = new URLSearchParams(location.search);
		params.set('tab', tab);
		navigate(
			{ pathname: location.pathname, search: `?${params.toString()}`, hash: location.hash },
			{ replace: true }
		);
	}, [location.hash, location.pathname, location.search, navigate]);

	const selectPokemonName = useCallback((pokemonName: string) => {
		const nextPokemonName = pokemonName.trim().toLowerCase();
		if (!nextPokemonName || nextPokemonName === currentPokemonName) return;

		const params = new URLSearchParams(location.search);
		params.set('pokemon', nextPokemonName);
		params.delete('ability');
		params.delete('move');
		params.delete('item');
		navigate({
			pathname: location.pathname,
			search: `?${params.toString()}`,
			hash: location.hash,
		});
	}, [currentPokemonName, location.hash, location.pathname, location.search, navigate]);

	// Set the tab name
	useEffect(() => {
		document.title = "Showcase - Pokemon";
	}, []);

	// backup loader incase all or specific pokemon failed to load
	useEffect(() => {
		if (currentPokemonUrl && !currentPokemonId) {
			dispatch(loadPokemon(currentPokemonUrl))
				.unwrap()
				.catch((message) => {
					if ((message as Error)?.name !== 'ConditionError')
						setError(new Error(String(message)));
				});
		}
	}, [currentPokemonId, currentPokemonUrl, dispatch]);

	// load the default variety's detailed sprites, stats, abilities, and moves
	useEffect(() => {
		if (currentPokemonVariantUrl && !currentPokemonVariantId) {
			dispatch(loadPokemonVariant(currentPokemonVariantUrl))
				.unwrap()
				.catch((message) => {
					if ((message as Error)?.name !== 'ConditionError')
						setError(new Error(String(message)));
				});
		}
	}, [currentPokemonVariantId, currentPokemonVariantUrl, dispatch]);

	// load pokemon's moves (more detailed)
	useEffect(() => {
		if (currentPokemonVariantId) {
			const apis = (currentPokemonVariantMoves ?? []).map(m => m.move.url);
			dispatch(loadAllPokemonMoves(apis));
		}
	}, [currentPokemonVariantId, currentPokemonVariantMoves, dispatch]);

	// error display
	if (error) {
		return (
			<ShowcaseContainer>
				<Typography color="error">Error loading Pokémon: {error.message}</Typography>
			</ShowcaseContainer>
		);
	}

	return (
		<ShowcaseContainer>
			<Paper elevation={4} sx={{ width: '100%', p: 1.25 }} ref={paperRef}>
				<ShowcaseBottomContext.Provider value={heightContextValue}>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: {
									xs: 'minmax(0, 1fr) minmax(0, 1fr)',
									sm: 'minmax(126px, 1fr) minmax(220px, 400px) minmax(126px, 1fr)',
								},
								gridTemplateAreas: {
									xs: '"selector selector" "previous next"',
									sm: '"previous selector next"',
								},
								gap: 1,
								alignItems: 'center',
								width: '100%',
								maxWidth: 850,
								mx: 'auto',
							}}
						>
							<Box sx={{ gridArea: 'previous' }}>
								<PokemonNavigationButton
									direction="previous"
									pokemon={previousPokemon}
									onClick={() => previousPokemon && selectPokemonName(previousPokemon.name)}
								/>
							</Box>
							<Box sx={{ gridArea: 'selector', display: 'flex', gap: 1, minWidth: 0 }}>
								<Autocomplete<PokemonItemSimple, false, boolean, false>
									options={pokemonList}
									clearOnBlur={true}
									getOptionLabel={(option) => {
										const name = typeof option === 'string' ? option : option.name;
										return getPokemonLabel(name) ?? name;
									}}
									renderInput={(params) => (
										<TextField
											{...params}
											label="Pokemon"
											slotProps={{
												htmlInput: {
													...params.inputProps,
													autoCorrect: 'off',
												},
												input: {
													...params.InputProps,
													startAdornment: (
														<InputAdornment position="start">
															<SearchIcon />
														</InputAdornment>
													),
												},
											}}
										/>
									)}
									value={pokemonList.find((pokemon) => pokemon.name === currentPokemonName) ?? null}
									isOptionEqualToValue={(option, value) => option.name === value.name}
									disableClearable={true}
									slotProps={{ popper: { sx: { zIndex: theme => theme.zIndex.appBar - 1 } } }}
									onChange={(_event, value) => {
										const name = typeof value === 'string' ? value : value?.name;
										if (!name) return;
										selectPokemonName(name);
									}}
									sx={{ flex: 1, minWidth: 0 }}
								/>
							</Box>
							<Box sx={{ gridArea: 'next' }}>
								<PokemonNavigationButton
									direction="next"
									pokemon={nextPokemon}
									onClick={() => nextPokemon && selectPokemonName(nextPokemon.name)}
								/>
							</Box>
						</Box>
						<PokemonDetails
							pokemon={currentPokemonVariantId ? currentPokemonVariant : undefined}
							pokemonName={currentPokemonName}
							species={currentPokemon}
							onSelectPokemon={selectPokemonName}
							selectedTab={selectedTab}
							onSelectTab={selectTab}
						/>
					</Box>
				</ShowcaseBottomContext.Provider>
			</Paper>
		</ShowcaseContainer>
	);
};

export default ShowcaseBody;
