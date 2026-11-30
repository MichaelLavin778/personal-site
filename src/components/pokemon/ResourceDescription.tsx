import { Box, Stack, Typography } from '@mui/material';
import type { PokemonMove } from '../../model/PokemonMove';
import type { AbilityApiResponse } from '../../state/abilitySlice';
import type { ItemApiResponse } from '../../state/itemSlice';

type Props = { resource: AbilityApiResponse | ItemApiResponse | PokemonMove | undefined };

const ResourceDescription = ({ resource }: Props) => {
    const effect = resource?.effect_entries?.find(entry => entry.language.name === 'en');
    const flavor = resource?.flavor_text_entries?.find(entry => entry.language.name === 'en');
    const flavorText = flavor && ('text' in flavor ? flavor.text : flavor.flavor_text);
    const normalize = (text?: string) => {
        const value = text?.replaceAll('\f', '\n').trim() || '-';
        return resource && 'effect_chance' in resource && typeof resource.effect_chance === 'number'
            ? value.replaceAll('$effect_chance', String(resource.effect_chance)) : value;
    };

    return (
        <Stack spacing={1.5}>
            {Object.entries({ 'Short effect': effect?.short_effect, Effect: effect?.effect, 'Flavor text': flavorText })
                .map(([label, text]) => (
                    <Box key={label}>
                        <Typography variant="caption" color="textSecondary">{label}</Typography>
                        <Typography sx={{ whiteSpace: 'pre-wrap' }}>{normalize(text)}</Typography>
                    </Box>
                ))}
        </Stack>
    );
};

export default ResourceDescription;
