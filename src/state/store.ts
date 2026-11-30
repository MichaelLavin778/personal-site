import { configureStore } from '@reduxjs/toolkit'
import { combineReducers } from 'redux'
import abilityReducer from './abilitySlice'
import itemReducer from './itemSlice'
import pokemonGenerationsReducer from './pokemonGenerationsSlice'
import pokemonMovesReducer from './pokemonMovesSlice'
import pokemonReducer from './pokemonSlice'
import pokemonTypesReducer from './pokemonTypesSlice'
import { resourceLists } from './resourceLists'

const pokemonRootReducer = combineReducers({
	pokemon: pokemonReducer,
	abilities: abilityReducer,
	items: itemReducer,
	generations: pokemonGenerationsReducer,
	moves: pokemonMovesReducer,
	types: pokemonTypesReducer,
})

const store = configureStore({
	reducer: {
		pokemon: pokemonRootReducer,
		[resourceLists.reducerPath]: resourceLists.reducer,
	},
	middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(resourceLists.middleware),
	devTools: false,
})

export default store
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export type AppStore = typeof store
