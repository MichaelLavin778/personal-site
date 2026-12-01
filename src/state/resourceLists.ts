import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { PokemonItemSimple } from '../model/PokemonVariant';
import type { ShowcaseCatalog } from '../model/showcaseCatalogs';

type Resource = ShowcaseCatalog['resource'] | 'pokemon' | 'pokemon-species';

export const resourceListErrorMessage = (error: unknown) => {
    if (error && typeof error === 'object') {
        if ('error' in error) return String(error.error);
        if ('message' in error) return String(error.message);
        if ('status' in error) return `HTTP ${error.status}`;
    }
    return String(error);
};

export const resourceLists = createApi({
    reducerPath: 'resourceLists',
    baseQuery: fetchBaseQuery({ baseUrl: 'https://pokeapi.co/api/v2/' }),
    endpoints: (build) => ({
        resourceList: build.query<PokemonItemSimple[], Resource>({
            query: (resource) => ({ url: resource, params: { limit: 100000 } }),
            transformResponse: (response: { results: PokemonItemSimple[] }) => {
                if (!Array.isArray(response.results) || !response.results.every(entry =>
                    entry && typeof entry.name === 'string' && typeof entry.url === 'string'))
                    throw new Error('Invalid PokéAPI resource list');
                const seenNames = new Set<string>();
                return response.results.filter(entry => {
                    if (seenNames.has(entry.name)) return false;
                    seenNames.add(entry.name);
                    return true;
                });
            },
        }),
    }),
});

export const { useResourceListQuery } = resourceLists;
