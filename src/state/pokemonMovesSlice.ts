import { type PayloadAction, createAction, createAsyncThunk, createSelector, createSlice } from '@reduxjs/toolkit';
import pLimit from 'p-limit';
import type { PokemonsMove } from '../model/PokemonVariant';
import type { PokemonMove } from '../model/PokemonMove';
import type { RootState } from './store';

type MoveRequest = { status: 'idle' | 'loading' } | { status: 'error'; message: string };
const idleRequest: MoveRequest = { status: 'idle' };
const initialState: { byName: Record<string, PokemonMove>; requests: Record<string, MoveRequest> } = {
    byName: {}, requests: {},
};
const moveRequestsInFlight = new Set<string>();

const getMoveNameFromApiUrl = (apiUrl: string) =>
    apiUrl.split('/').filter(Boolean).at(-1);

const fetchMove = async (url: string, signal?: AbortSignal): Promise<PokemonMove> => {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Failed to fetch: ${response.status} ${response.statusText}`);
    const move: PokemonMove = await response.json();
    if (!move?.name || !move.type?.name || !move.damage_class?.name) throw new Error('Invalid move response');
    return move;
};

type MoveLoadGroups = { levelUp: string[]; remaining: string[] };

// Batched partial updates (apply many partial updates in a single dispatch)
const updateMovesBatch = createAction<PokemonMove[]>('moves/partialUpdateBatch')

export const loadAllPokemonMoves = createAsyncThunk<
    void,
    MoveLoadGroups,
    { rejectValue: string; state: RootState }
>('pokemon/movesAll', async ({ levelUp, remaining }, thunkAPI) => {
    const allMoves = selectAllMoves(thunkAPI.getState());
    const levelUpUrls = new Set(levelUp);
    const orderedApis = [...levelUp, ...remaining];
    const apisToLoad = orderedApis.filter((api) => {
        const moveName = getMoveNameFromApiUrl(api);
        if (!api || moveRequestsInFlight.has(api) || (moveName && allMoves[moveName])) return false;

        moveRequestsInFlight.add(api);
        return true;
    });
    if (apisToLoad.length === 0) return;
    const levelUpApis = apisToLoad.filter(api => levelUpUrls.has(api));
    const remainingApis = apisToLoad.filter(api => !levelUpUrls.has(api));

    const limit = pLimit(5); // Limit to 5 concurrent requests

    // Buffer partial updates and dispatch them in batches to avoid dispatching
    // thousands of single-item updates which triggers many re-renders.
    const buffer: PokemonMove[] = [];
    const chunkSize = 10;
    const flushIntervalMs = 250;

    const flushBuffer = () => {
        if (buffer.length === 0) return;
        // capture and clear buffer atomically
        const payload = buffer.splice(0, Math.min(buffer.length, chunkSize));
        // dispatch the action created by the action creator so middleware/types behave
        thunkAPI.dispatch(updateMovesBatch(payload));
    }

    // Periodic flush so we don't wait for the chunk size if network is slow
    const timer = setInterval(flushBuffer, flushIntervalMs);

    const fetchBatch = (apis: string[]) => Promise.allSettled(apis.map((api) =>
        limit(async () => {
            const move = await fetchMove(api);
            buffer.push(move);
            if (buffer.length >= chunkSize) flushBuffer();
        })
    ));

    try {
        const levelUpResults = await fetchBatch(levelUpApis);
        while (buffer.length > 0) flushBuffer();

        const remainingResults = await fetchBatch(remainingApis);
        while (buffer.length > 0) flushBuffer();

        const failedResult = [...levelUpResults, ...remainingResults]
            .find((result) => result.status === 'rejected');
        if (failedResult?.status === 'rejected') throw failedResult.reason;
    } catch (err: unknown) {
        const message = (err as Error)?.message ?? String(err);
        return thunkAPI.rejectWithValue(message);
    } finally {
        clearInterval(timer as ReturnType<typeof setInterval>);
        apisToLoad.forEach((api) => moveRequestsInFlight.delete(api));
    }
})

export const loadMove = createAsyncThunk<
    PokemonMove,
    string,
    { rejectValue: string; state: RootState }
>('pokemon/move', async (apiUrl, thunkAPI) => {
    try {
        return await fetchMove(apiUrl, thunkAPI.signal);
    } catch (err: unknown) {
        const message = (err as Error)?.message ?? String(err);
        return thunkAPI.rejectWithValue(message);
    }
}, {
    condition: (url, { getState }) => getState().pokemon.moves.requests[url]?.status !== 'loading',
})

export const pokemonMovesSlice = createSlice({
    name: 'moves',
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(updateMovesBatch, (state, action: PayloadAction<PokemonMove[]>) => {
                action.payload.forEach(m => state.byName[m.name] = m);
            })
            .addCase(loadMove.pending, (state, action) => {
                state.requests[action.meta.arg] = { status: 'loading' };
            })
            .addCase(loadMove.fulfilled, (state, action) => {
                state.byName[action.payload.name] = action.payload;
                delete state.requests[action.meta.arg];
            })
            .addCase(loadMove.rejected, (state, action) => {
                state.requests[action.meta.arg] = {
                    status: 'error', message: action.payload ?? action.error.message ?? 'Failed to fetch move',
                };
            })
    },
})


export const selectAllMoves = (state: RootState) => state.pokemon.moves.byName
export const selectMoveByName = (state: RootState, moveName?: string) =>
    moveName ? selectAllMoves(state)[moveName] : undefined;

export const selectMoveFetchState = createSelector(
    [selectMoveByName, (state: RootState, _name?: string, url?: string) =>
        (url && state.pokemon.moves.requests[url]) || idleRequest],
    (move, request) => move ? { status: 'success' as const, move } : request
);

export const makeSelectPokemonMoves = () => {
    let previousResult: PokemonMove[] = [];

    return createSelector(
        [selectAllMoves, (_: RootState, pokemonsMoves?: PokemonsMove[]) => pokemonsMoves],
        (all, pokemonsMoves) => {
            if (!Array.isArray(pokemonsMoves) || pokemonsMoves.length === 0) return previousResult;

            const result = pokemonsMoves
            .map(pm => pm?.move?.name && all ? all[pm.move.name] : undefined)
            .filter((m): m is PokemonMove => m !== undefined);
            const isUnchanged = result.length === previousResult.length &&
                result.every((move, index) => move === previousResult[index]);
            if (isUnchanged) return previousResult;

            previousResult = result;
            return result;
        }
    );
}

export default pokemonMovesSlice.reducer
