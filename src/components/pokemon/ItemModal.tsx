import CloseIcon from "@mui/icons-material/Close";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import { Alert, Box, Button, CircularProgress, Dialog, DialogContent, DialogTitle, IconButton, Link, Stack, Tooltip, Typography } from "@mui/material";
import { type Dispatch, useCallback, useEffect, useMemo, useRef } from "react";
import { Link as RouterLink, useLocation } from "react-router-dom";
import { toTitleCase } from "../../helpers/common";
import getPokemonLabel from "../../helpers/PokemonLabel";
import { getPokemonSpeciesForVariants } from "../../helpers/pokemonSpecies";
import { useAppDispatch, useAppSelector } from "../../hooks/hooks";
import { useHorizontalSwipeNavigation } from "../../hooks/useHorizontalSwipeNavigation";
import type { PokemonItemSimple } from "../../model/PokemonVariant";
import { loadItemDetails, selectItemFetchStateByUrl } from "../../state/itemSlice";
import { getPokemonList } from "../../state/pokemonSlice";

type Props = {
    items: PokemonItemSimple[];
    selectedItem: PokemonItemSimple | null;
    setItem: Dispatch<PokemonItemSimple | null>;
    currentSpecies: string | undefined;
    onSelectPokemon: Dispatch<string>;
};

const navButtonSx = {
    position: 'absolute', top: '50%', transform: 'translateY(-50%)', zIndex: 1,
    opacity: 0.45, bgcolor: 'transparent', border: 'none', transition: 'opacity 120ms ease',
    '&:hover': { opacity: 0.85, bgcolor: 'transparent' },
    '&.Mui-focusVisible': { opacity: 0.85 },
    '&.Mui-disabled': { opacity: 0.2 },
};

const ItemModal = ({ items, selectedItem, setItem, currentSpecies, onSelectPokemon }: Props) => {
    const dispatch = useAppDispatch();
    const location = useLocation();
    const selectedUrl = selectedItem?.url;
    const fetchState = useAppSelector((state) => selectItemFetchStateByUrl(state, selectedUrl));
    const pokemonSpecies = useAppSelector(getPokemonList);
    const label = selectedItem ? toTitleCase(selectedItem.name.replaceAll('-', ' ')) : 'Item';
    const item = fetchState.status === 'success' ? fetchState.item : undefined;
    const selectedIndex = items.findIndex((entry) => entry.name === selectedItem?.name);
    const canNavigate = items.length > 1 && selectedIndex >= 0;
    const dialogContentRef = useRef<HTMLDivElement | null>(null);
    const lastWheelNavAtRef = useRef(0);
    const dialogNavGutterSx = { xs: 6, sm: 7 };

    useEffect(() => {
        if (selectedUrl && fetchState.status === 'idle') dispatch(loadItemDetails(selectedUrl));
    }, [dispatch, fetchState.status, selectedUrl]);

    const toPreviousItem = useCallback(() => {
        if (canNavigate) setItem(items[(selectedIndex + items.length - 1) % items.length]);
    }, [canNavigate, items, selectedIndex, setItem]);
    const toNextItem = useCallback(() => {
        if (canNavigate) setItem(items[(selectedIndex + 1) % items.length]);
    }, [canNavigate, items, selectedIndex, setItem]);
    const swipeHandlers = useHorizontalSwipeNavigation({
        canNavigate, onSwipeLeft: toNextItem, onSwipeRight: toPreviousItem,
    });
    const onDialogWheel = useCallback((event: WheelEvent) => {
        if (!canNavigate || (event.target instanceof Element && event.target.closest('[data-item-pokemon-list]'))) return;
        const element = dialogContentRef.current;
        if (!element || Date.now() - lastWheelNavAtRef.current < 250) return;
        const atTop = element.scrollTop <= 0;
        const atBottom = element.scrollTop + element.clientHeight >= element.scrollHeight - 1;
        if ((event.deltaY < 0 && atTop) || (event.deltaY > 0 && atBottom)) {
            event.preventDefault();
            lastWheelNavAtRef.current = Date.now();
            if (event.deltaY < 0) toPreviousItem();
            else toNextItem();
        }
    }, [canNavigate, toNextItem, toPreviousItem]);
    const setDialogContentRef = useCallback((element: HTMLDivElement | null) => {
        dialogContentRef.current?.removeEventListener('wheel', onDialogWheel);
        dialogContentRef.current = element;
        element?.addEventListener('wheel', onDialogWheel, { passive: false });
    }, [onDialogWheel]);

    const holders = useMemo(() => getPokemonSpeciesForVariants(
        item?.held_by_pokemon.map(({ pokemon }) => pokemon) ?? [], pokemonSpecies,
    ), [item, pokemonSpecies]);
    const effect = item?.effect_entries.find((entry) => entry.language.name === 'en');
    const flavor = item?.flavor_text_entries.find((entry) => entry.language.name === 'en');
    const normalize = (text: string | undefined) => text?.replaceAll('\f', '\n').trim() || '-';

    return (
        <Dialog
            open={Boolean(selectedItem)}
            onClose={() => setItem(null)}
            aria-labelledby="item-info-title"
            fullWidth
            maxWidth="lg"
            slotProps={{ paper: { sx: {
                position: 'relative', width: { xs: '100%', md: 'min(980px, 100%)' },
                minHeight: '542px', display: 'flex', flexDirection: 'column',
            } } }}
        >
            <DialogTitle id="item-info-title" sx={{ px: dialogNavGutterSx }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                    {item?.sprites?.default && <Box component="img" src={item.sprites.default} alt="" width={32} height={32} />}
                    <Typography component="span">{label}</Typography>
                </Stack>
                <IconButton aria-label="close item info" onClick={() => setItem(null)} sx={{ position: 'absolute', right: 8, top: 8 }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <IconButton aria-label="previous item" onClick={toPreviousItem} disabled={!canNavigate} sx={{ ...navButtonSx, left: 8 }}>
                <NavigateBeforeIcon />
            </IconButton>
            <IconButton aria-label="next item" onClick={toNextItem} disabled={!canNavigate} sx={{ ...navButtonSx, right: 8 }}>
                <NavigateNextIcon />
            </IconButton>
            <DialogContent dividers sx={{ px: dialogNavGutterSx, flex: 1, touchAction: 'pan-y' }} ref={setDialogContentRef} {...swipeHandlers}>
                {(fetchState.status === 'idle' || fetchState.status === 'loading') && selectedItem && (
                    <Stack direction="row" spacing={1} justifyContent="center" sx={{ mb: 2 }}>
                        <CircularProgress size={18} />
                        <Typography variant="body2">Loading item info...</Typography>
                    </Stack>
                )}
                {fetchState.status === 'error' && (
                    <Alert severity="error" sx={{ mb: 2 }} action={
                        <Button color="inherit" size="small" onClick={() => selectedUrl && dispatch(loadItemDetails(selectedUrl))}>Retry</Button>
                    }>{fetchState.message}</Alert>
                )}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2, alignItems: 'start' }}>
                    <Stack spacing={1.5}>
                        <Box>
                            <Typography variant="caption" color="textSecondary">Short effect</Typography>
                            <Typography>{normalize(effect?.short_effect)}</Typography>
                        </Box>
                        <Box>
                            <Typography variant="caption" color="textSecondary">Effect</Typography>
                            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{normalize(effect?.effect)}</Typography>
                        </Box>
                        <Box>
                            <Typography variant="caption" color="textSecondary">Flavor text</Typography>
                            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{normalize(flavor?.text)}</Typography>
                        </Box>
                    </Stack>
                    <Box data-item-pokemon-list>
                        <Typography variant="caption" color="textSecondary">Pokémon that hold {label} in the wild</Typography>
                        <Box sx={{ maxHeight: { xs: 240, md: 420 }, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
                            {item && holders.length === 0 && <Typography variant="body2">No known Pokémon hold {label} in the wild.</Typography>}
                            <Box sx={{
                                display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
                                columnGap: 2, rowGap: 0.5,
                            }}>
                                {holders.map((pokemon) => {
                                    const pokemonLabel = getPokemonLabel(pokemon.name);
                                    const params = new URLSearchParams(location.search);
                                    params.set('pokemon', pokemon.name);
                                    for (const key of ['item', 'ability', 'move']) params.delete(key);
                                    return (
                                        <Tooltip key={pokemon.name} title={pokemonLabel} placement="right" followCursor>
                                            {pokemon.name === currentSpecies ? (
                                                <Typography variant="body2">{pokemonLabel}</Typography>
                                            ) : (
                                                <Link
                                                    component={RouterLink}
                                                    to={{ pathname: location.pathname, search: `?${params.toString()}`, hash: location.hash }}
                                                    onClick={(event) => {
                                                        if (event.button !== 0 || event.ctrlKey || event.metaKey ||
                                                            event.shiftKey || event.altKey) return;
                                                        event.preventDefault();
                                                        onSelectPokemon(pokemon.name);
                                                    }}
                                                    aria-label={`Go to ${pokemonLabel} showcase page`}
                                                    variant="body2"
                                                    sx={{
                                                        color: 'textPrimary', textDecoration: 'none', whiteSpace: 'nowrap',
                                                        overflow: 'hidden', textOverflow: 'ellipsis',
                                                        '&:hover': { textDecoration: 'underline' },
                                                    }}
                                                >{pokemonLabel}</Link>
                                            )}
                                        </Tooltip>
                                    );
                                })}
                            </Box>
                        </Box>
                    </Box>
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default ItemModal;
