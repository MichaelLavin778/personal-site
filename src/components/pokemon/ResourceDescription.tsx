import { Box, Stack, Typography } from '@mui/material';
import type { PokemonMove } from '../../model/PokemonMove';
import type { AbilityApiResponse } from '../../state/abilitySlice';
import type { ItemApiResponse } from '../../state/itemSlice';

type Props = { resource: AbilityApiResponse | ItemApiResponse | PokemonMove | undefined };

const ResourceDescription = ({ resource }: Props) => {
    const effect = resource?.effect_entries?.find(entry => entry.language.name === 'en');
    const flavor = resource?.flavor_text_entries?.find(entry => entry.language.name === 'en');
    const flavorText = flavor && ('text' in flavor ? flavor.text : flavor.flavor_text);
    const normalize = (text?: string, preserveLineBreaks = false) => {
        const value = text?.replaceAll('\f', '\n').trim() || '-';
        const formattedValue = preserveLineBreaks ? value : value
            .split(/\n\s*\n/)
            .map(paragraph => paragraph.replace(/\s+/g, ' ').replace(/\s+:/g, ':').trim())
            .join('\n\n');
        return resource && 'effect_chance' in resource && typeof resource.effect_chance === 'number'
            ? formattedValue.replaceAll('$effect_chance', String(resource.effect_chance)) : formattedValue;
    };

    return (
        <Stack spacing={1.5}>
            {Object.entries({ 'Short effect': effect?.short_effect, Effect: effect?.effect, 'Flavor text': flavorText })
                .map(([label, text]) => {
                    const preserveLineBreaks = label === 'Flavor text';
                    return (
                        <Box key={label}>
                            <Typography variant="caption" color="textSecondary">{label}</Typography>
                            <Typography sx={{ whiteSpace: preserveLineBreaks ? 'pre-wrap' : 'pre-line' }}>
                                {normalize(text, preserveLineBreaks)}
                            </Typography>
                        </Box>
                    );
                })}
        </Stack>
    );
};

export default ResourceDescription;
