import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { PokemonHeldItemVersionDetail, PokemonItemSimple } from '../model/PokemonVariant';
import type { RootState } from './store';

export type ItemApiResponse = {
    name: string;
    category?: PokemonItemSimple;
    fling_power?: number | null;
    sprites: { default: string | null };
    effect_entries: { effect: string; short_effect: string; language: PokemonItemSimple }[];
    flavor_text_entries: { text: string; language: PokemonItemSimple }[];
    held_by_pokemon: { pokemon: PokemonItemSimple; version_details: PokemonHeldItemVersionDetail[] }[];
};

export type ItemFetchState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; item: ItemApiResponse }
    | { status: 'error'; message: string };

const initialState: Record<string, ItemFetchState> = {};
const idleItemFetchState: ItemFetchState = { status: 'idle' };

export const loadItemDetails = createAsyncThunk<
    { url: string; item: ItemApiResponse },
    string,
    { rejectValue: string; state: RootState }
>('items/loadOne', async (url, thunkAPI) => {
    try {
        const response = await fetch(url, { signal: thunkAPI.signal });
        if (!response.ok) throw new Error(`Failed to fetch item: ${response.status} ${response.statusText}`);
        const item: ItemApiResponse = await response.json();
        if (!item.name || !Array.isArray(item.effect_entries) || !Array.isArray(item.flavor_text_entries) ||
            !Array.isArray(item.held_by_pokemon)) throw new Error('Invalid item response');
        return { url, item };
    } catch (error: unknown) {
        return thunkAPI.rejectWithValue(error instanceof Error ? error.message : String(error));
    }
}, {
    condition: (url, { getState }) => {
        const status = getState().pokemon.items[url]?.status;
        return status !== 'loading' && status !== 'success';
    },
});

const itemSlice = createSlice({
    name: 'items',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(loadItemDetails.pending, (state, action) => {
                state[action.meta.arg] = { status: 'loading' };
            })
            .addCase(loadItemDetails.fulfilled, (state, action) => {
                state[action.payload.url] = { status: 'success', item: action.payload.item };
            })
            .addCase(loadItemDetails.rejected, (state, action) => {
                state[action.meta.arg] = {
                    status: 'error', message: action.payload ?? action.error.message ?? 'Failed to fetch item',
                };
            });
    },
});

export const selectItemFetchStateByUrl = (state: RootState, url?: string) =>
    (url ? state.pokemon.items[url] : undefined) ?? idleItemFetchState;

export default itemSlice.reducer;
