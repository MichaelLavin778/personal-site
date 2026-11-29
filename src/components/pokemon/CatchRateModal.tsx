import AcUnitIcon from '@mui/icons-material/AcUnit';
import BoltIcon from '@mui/icons-material/Bolt';
import CloseIcon from '@mui/icons-material/Close';
import WhatshotIcon from '@mui/icons-material/Whatshot';
import {
    Box, Checkbox, Dialog, DialogContent, DialogTitle, FormControlLabel, FormGroup,
    IconButton, Link, MenuItem, Stack, TextField, Typography,
} from '@mui/material';
import { LineChart, type LineSeries } from '@mui/x-charts/LineChart';
import { type ReactNode, useState } from 'react';
import { type Ball, type Status, balls, catchPercent, estimateCatch } from '../../helpers/catchRate';
import getPokemonLabel from '../../helpers/PokemonLabel';
import type { PokemonVariant } from '../../model/PokemonVariant';

type Props = { pokemon: PokemonVariant; captureRate: number };
const hpValues = Array.from({ length: 100 }, (_, i) => i + 1);
const formatPercent = (value: number) => `${value.toFixed(1)}%`;

const ballColors: Record<Ball, string> = {
    'Poké Ball': '#de4141',
    'Great Ball': '#337aca',
    'Ultra Ball': '#b09100',
    'Quick Ball': '#0094bd',
    'Timer Ball': '#828282',
    'Nest Ball': '#5d8a32',
    'Fast Ball': '#d37215',
    'Heavy Ball': '#687c9d',
    'Net Ball': '#00877e',
    'Master Ball': '#a05ac1',
};

const getCurveDashes = (series: { id: Ball; data: number[] }[]) => {
    const dash = 8;
    return Object.fromEntries(series.map(({ id, data }) => {
        const group = series.filter(line => data.every((value, i) => value === line.data[i]));
        // Each ball paints one dash and leaves the rest of the cycle for its peers.
        const pattern = group.length > 1
            ? { strokeDasharray: `${dash} ${dash * (group.length - 1)}`,
                strokeDashoffset: -dash * group.findIndex(line => line.id === id) }
            : {};
        return [id, pattern];
    }));
};

// Fit the highest visible line with 3–5 clean intervals and a little room above it.
const getCatchAxis = (maxValue: number) => {
    if (!(maxValue > 0)) return { max: 100, ticks: [0, 20, 40, 60, 80, 100] };
    const targetStep = maxValue / 4;
    const magnitude = 10 ** Math.floor(Math.log10(targetStep));
    const step = [1, 2, 2.5, 5].map(n => n * magnitude).find(n => n >= targetStep) ?? 10 * magnitude;
    const max = Math.min(100, (Math.floor(maxValue / step + 1e-9) + 1) * step);
    const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, i) => Number((i * step).toPrecision(12)));
    return { max: ticks[ticks.length - 1], ticks };
};

const statusBadges: Record<Status, { label: string; color: string; icon: ReactNode }> = {
    None: { label: 'None', color: '#666666', icon: null },
    Burned: { label: 'BRN', color: '#e94700', icon: <WhatshotIcon fontSize="small" /> },
    Paralyzed: { label: 'PAR', color: '#efaa00', icon: <BoltIcon fontSize="small" /> },
    Frozen: { label: 'FRZ', color: '#54bfc8', icon: <AcUnitIcon fontSize="small" /> },
    Poisoned: { label: 'PSN', color: '#b94bdd', icon: '☠︎' },
    Asleep: { label: 'SLP', color: '#808080', icon: 'Zz' },
};

const StatusBadge = ({ status }: { status: Status }) => {
    const { label, color, icon } = statusBadges[status];
    return (
        <Box component="span" aria-label={status} sx={{
            display: 'inline-flex', alignItems: 'center', gap: 0.75, bgcolor: color, color: '#fff',
            borderRadius: 0.75, px: 1, minWidth: 76, minHeight: 24, fontWeight: 800, lineHeight: 1,
        }}>
            {icon && <Box component="span" aria-hidden sx={{ display: 'flex', fontSize: 20 }}>{icon}</Box>}
            <Box component="span">{label}</Box>
        </Box>
    );
};

const numericFields = [
    { key: 'turn', label: 'Battle turn', hint: 'Quick and Timer Balls', min: 1, max: undefined, step: 1, balls: ['Quick Ball', 'Timer Ball'] },
    { key: 'level', label: 'Wild Pokémon level', hint: 'Nest Ball · 1–100', min: 1, max: 100, step: 1, balls: ['Nest Ball'] },
    { key: 'speed', label: 'Base Speed', hint: 'Fast Ball · 1–255', min: 1, max: 255, step: 1, balls: ['Fast Ball'] },
    { key: 'weight', label: 'Weight (kg)', hint: 'Heavy Ball', min: 0.1, max: undefined, step: 'any', balls: ['Heavy Ball'] },
] as const;

const CatchRateModal = ({ pokemon, captureRate, onClose }: Props & { onClose: () => void }) => {
    const [selected, setSelected] = useState<Ball[]>(['Poké Ball']);
    const [status, setStatus] = useState<Status>('None');
    const [inputs, setInputs] = useState(() => ({
        turn: '1', level: '50',
        speed: pokemon.stats?.find(({ stat }) => stat.name === 'speed')?.base_stat.toString() ?? '',
        weight: typeof pokemon.weight === 'number' && pokemon.weight > 0 ? String(pokemon.weight / 10) : '',
    }));
    const fields = numericFields.map(field => {
        const value = Number(inputs[field.key]);
        const invalid = !Number.isFinite(value) || value < field.min || (field.max !== undefined && value > field.max)
            || (field.step === 1 && !Number.isSafeInteger(value));
        const required = field.balls.some(ball => selected.includes(ball));
        return { ...field, invalid, required };
    });
    const invalidField = fields.find(field => field.required && field.invalid);
    const encounter = {
        captureRate, status, turn: Number(inputs.turn), level: Number(inputs.level),
        speed: Number(inputs.speed), weightKg: Number(inputs.weight),
        waterOrBug: !!pokemon.types?.some(({ type }) => type.name === 'water' || type.name === 'bug'),
    };
    const series = invalidField ? [] : balls.filter(ball => selected.includes(ball)).map(ball => ({
        id: ball, label: ball, color: ballColors[ball], curve: 'linear', showMark: false,
        data: hpValues.map(hp => estimateCatch(ball, hp, encounter)),
        valueFormatter: value => value === null ? '–' : formatPercent(value),
    } satisfies LineSeries));
    const catchAxis = getCatchAxis(Math.max(0, ...series.flatMap(line => line.data)));
    const curveDashes = getCurveDashes(series);
    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="md" aria-labelledby="catch-rate-title"
            slotProps={{ paper: { sx: { m: { xs: 1, sm: 4 }, width: { xs: 'calc(100% - 16px)', sm: '100%' } } } }}>
            <DialogTitle id="catch-rate-title" sx={{ pr: 7 }}>
                Catch Rate:{' '}
                {pokemon.sprites?.front_default && (
                    <Box component="img" src={pokemon.sprites.front_default} alt="" width={40} height={40}
                        sx={{ mr: 0.5, verticalAlign: 'middle', objectFit: 'contain' }} />
                )}
                {getPokemonLabel(pokemon.name)}
                <IconButton aria-label="Close catch rate" onClick={onClose} sx={{ position: 'absolute', right: 8, top: 8 }}>
                    <CloseIcon />
                </IconButton>
            </DialogTitle>
            <DialogContent dividers>
                <Stack spacing={2}>
                    <Typography variant="body2">
                        Estimated chance per throw, from full health to 1% HP. Base catch rate: {captureRate}.
                        {' '}Uses standard ball and status bonuses; exact odds vary by game.
                    </Typography>
                    {!invalidField ? (
                        <LineChart height={260} hideLegend skipAnimation grid={{ horizontal: true }}
                            localeText={{ noData: '' }}
                            role="img" aria-label="Estimated catch chance by remaining HP"
                            desc={series.map(line => `${line.label}: ${formatPercent(line.data[hpValues.length - 1])} at full HP, ${formatPercent(line.data[0])} at 1% HP.`).join(' ')}
                            series={series}
                            slotProps={{ line: ({ id }) => curveDashes[id] }}
                            xAxis={[{ data: hpValues, scaleType: 'linear', reverse: true, min: 1, max: 100,
                                tickInterval: [1, 25, 50, 75, 100],
                                valueFormatter: (value, context) => `${value}%${context.location === 'tooltip' ? ' HP' : ''}`,
                                label: 'HP remaining' }]}
                            yAxis={[{ scaleType: 'linear', min: 0, max: catchAxis.max, tickInterval: catchAxis.ticks,
                                valueFormatter: value => `${value}%`, label: 'Catch chance' }]}
                        />
                    ) : (
                        <Typography role="status">
                            Enter a valid {invalidField.label.toLowerCase()} to compare these balls.
                        </Typography>
                    )}
                    <Box component="fieldset" sx={{ m: 0, px: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                        <Typography component="legend" variant="subtitle2">Compare Poké Balls</Typography>
                        <FormGroup row>
                            {balls.map(ball => (
                                <FormControlLabel key={ball} disabled={ball === 'Net Ball' && !pokemon.types?.length}
                                    label={
                                        <Stack direction="row" alignItems="center" spacing={0.5}>
                                            <Box component="img" alt="" width={24} height={24}
                                                src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${ball.toLowerCase().replace('é', 'e').replaceAll(' ', '-')}.png`}
                                                sx={{ objectFit: 'contain' }} />
                                            <Typography component="span">{ball}</Typography>
                                        </Stack>
                                    }
                                    control={<Checkbox checked={selected.includes(ball)} size="small"
                                        sx={{ '&.Mui-checked': { color: ballColors[ball] } }}
                                        onChange={(_, checked) => setSelected(current =>
                                            checked ? [...current, ball] : current.filter(b => b !== ball))}
                                    />}
                                />
                            ))}
                        </FormGroup>
                        <Typography variant="caption" color="textSecondary">
                            When balls have identical odds, their colors alternate along the same line.
                        </Typography>
                    </Box>
                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
                        <TextField select label="Status" size="small" value={status}
                            slotProps={{ select: { renderValue: () => <StatusBadge status={status} /> } }}
                            onChange={event => setStatus(event.target.value as Status)}>
                            {(Object.keys(statusBadges) as Status[]).map(name => (
                                <MenuItem key={name} value={name} aria-label={name}>
                                    <StatusBadge status={name} />
                                </MenuItem>
                            ))}
                        </TextField>
                        {fields.map(({ key, label, hint, min, max, step, invalid, required }) => (
                            <TextField key={key} type="number" label={label} size="small" value={inputs[key]}
                                error={invalid && required} helperText={hint}
                                slotProps={{ htmlInput: { min, max, step } }}
                                onChange={event => setInputs({ ...inputs, [key]: event.target.value })} />
                        ))}
                    </Box>
                </Stack>
            </DialogContent>
        </Dialog>
    );
};

export const CatchRate = ({ pokemon, captureRate }: { pokemon: PokemonVariant | undefined; captureRate: number }) => {
    const [open, setOpen] = useState(false);
    const hue = Math.round(Math.max(0, Math.min(255, captureRate)) * 120 / 255);
    // Yellow needs a darker shade than red or green to remain legible on a light surface.
    const lightModeLightness = hue <= 60 ? 36 - hue * 11 / 60 : 25 + (hue - 60) * 3 / 60;
    return (
        <>
            <Box>
                <Typography component="span" variant="caption" color="textSecondary">Catch Rate</Typography>
            </Box>
            <Link component="button" type="button" disabled={!pokemon} aria-haspopup="dialog" aria-label="Open catch rate calculator"
                onClick={() => setOpen(true)}
                sx={{ color: theme => `hsl(${hue}, 85%, ${theme.palette.mode === 'dark' ? 70 : lightModeLightness}%)`,
                    textDecoration: 'none', verticalAlign: 'baseline',
                    '&:hover': { textDecoration: 'underline' } }}>
                <Typography component="span">
                    {captureRate}{' '}<Typography component="span" variant="body2">({formatPercent(catchPercent(captureRate, 100))})</Typography>
                </Typography>
            </Link>
            {open && pokemon && (
                <CatchRateModal pokemon={pokemon} captureRate={captureRate} onClose={() => setOpen(false)} />
            )}
        </>
    );
};
