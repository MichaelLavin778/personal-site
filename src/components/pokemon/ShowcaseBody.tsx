import { Box, Paper, Typography } from "@mui/material";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import ShowcaseBottomContext from "../../context/ShowcaseBottomContext";
import { getPokemonNameFromSearch } from "../../helpers/common";
import getPokemonLabel from "../../helpers/PokemonLabel";
import { useAppDispatch, useAppSelector } from "../../hooks/hooks";
import { useElementRect } from "../../hooks/useElementRect";
import { useViewportSize } from "../../hooks/useViewportSize";
import { headerFooterPaddingPx } from "../../model/common";
import { loadAllPokemonMoves } from "../../state/pokemonMovesSlice";
import { getDefaultPokemonVariant, getPokemon, getPokemonOptions, loadPokemon, loadPokemonVariant } from "../../state/pokemonSlice";
import PokemonDetails, { type PokemonDetailsTab } from "./PokemonDetails";
import ShowcaseContainer from "./ShowcaseContainer";
import ShowcaseNavigation from "./ShowcaseNavigation";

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
			const levelUpMoves: { url: string; level: number }[] = [];
			const remainingMoves: string[] = [];

			(currentPokemonVariantMoves ?? []).forEach(({ move, version_group_details }) => {
				const latestDetails = version_group_details.at(-1);
				if (latestDetails?.move_learn_method.name === 'level-up')
					levelUpMoves.push({ url: move.url, level: latestDetails.level_learned_at });
				else remainingMoves.push(move.url);
			});

			levelUpMoves.sort((a, b) => a.level - b.level);
			dispatch(loadAllPokemonMoves({
				levelUp: levelUpMoves.map(({ url }) => url),
				remaining: remainingMoves,
			}));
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
						<ShowcaseNavigation label="Pokemon" options={pokemonList} selectedName={currentPokemonName}
							getLabel={getPokemonLabel} onSelect={selectPokemonName} />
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
