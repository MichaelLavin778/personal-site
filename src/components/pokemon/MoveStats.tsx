import { Box, Typography } from '@mui/material';
import type { PokemonMove } from '../../model/PokemonMove';

const MoveStats = ({ move }: { move?: PokemonMove }) => (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
        {Object.entries({ Power: move?.power, Accuracy: move?.accuracy, PP: move?.pp, Priority: move?.priority })
            .map(([label, value]) => (
                <Box key={label}>
                    <Typography variant="caption" color="textSecondary">{label}</Typography>
                    <Typography>{value ?? '-'}</Typography>
                </Box>
            ))}
    </Box>
);

export default MoveStats;
