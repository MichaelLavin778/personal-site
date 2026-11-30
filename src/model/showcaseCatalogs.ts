export const showcaseCatalogs = [
    { resource: 'ability', label: 'Ability', title: 'Abilities', path: '/showcase/abilities' },
    { resource: 'item', label: 'Item', title: 'Items', path: '/showcase/items' },
    { resource: 'move', label: 'Move', title: 'Moves', path: '/showcase/moves' },
] as const;

export type ShowcaseCatalog = typeof showcaseCatalogs[number];
