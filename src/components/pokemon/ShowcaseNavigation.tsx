import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import SearchIcon from "@mui/icons-material/Search";
import { Autocomplete, Box, Button, InputAdornment, TextField, Typography } from "@mui/material";
import type { PokemonItemSimple } from "../../model/PokemonVariant";

type NavigationButtonProps = {
	direction: 'previous' | 'next';
	label: string;
	targetLabel: string | undefined;
	onClick: () => void;
}

const NavigationButton = ({ direction, label, targetLabel, onClick }: NavigationButtonProps) => {
	const isPrevious = direction === 'previous';
	const directionLabel = isPrevious ? 'Previous' : 'Next';

	return (
		<Button
			type="button"
			variant="outlined"
			color="inherit"
			disabled={!targetLabel}
			onClick={onClick}
			aria-label={`${directionLabel} ${label}${targetLabel ? `: ${targetLabel}` : ' unavailable'}`}
			sx={{
				width: '100%',
				minHeight: 54,
				minWidth: 0,
				px: 1,
				py: 0.75,
				color: 'text.primary',
				borderColor: 'divider',
				bgcolor: 'background.paper',
				textTransform: 'none',
				justifyContent: isPrevious ? 'flex-start' : 'flex-end',
				'&:hover': {
					borderColor: 'text.secondary',
					bgcolor: 'action.hover',
				},
				'&.Mui-disabled': {
					color: 'text.disabled',
					borderColor: 'divider',
				},
			}}
		>
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					justifyContent: isPrevious ? 'flex-start' : 'flex-end',
					gap: 0.5,
					minWidth: 0,
					width: '100%',
				}}
			>
				{isPrevious && <NavigateBeforeIcon fontSize="small" />}
				<Box sx={{ minWidth: 0, textAlign: isPrevious ? 'left' : 'right' }}>
					<Typography display="block" variant="caption" color="textSecondary" lineHeight={1.2}>
						{directionLabel}
					</Typography>
					<Typography
						display="block"
						variant="body2"
						fontWeight={600}
						lineHeight={1.25}
						sx={{
							maxWidth: { xs: 'calc(50vw - 64px)', md: 132 },
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						{targetLabel || '-'}
					</Typography>
				</Box>
				{!isPrevious && <NavigateNextIcon fontSize="small" />}
			</Box>
		</Button>
	);
};

type ShowcaseNavigationProps = {
	label: string;
	options: PokemonItemSimple[];
	selectedName: string | undefined;
	getLabel: (name: string) => string;
	onSelect: (name: string) => void;
};

const ShowcaseNavigation = ({ label, options, selectedName, getLabel, onSelect }: ShowcaseNavigationProps) => {
	const index = options.findIndex(option => option.name === selectedName);
	const previous = options[index - 1];
	const next = index >= 0 ? options[index + 1] : undefined;

	return (
		<Box sx={{
			display: 'grid',
			gridTemplateColumns: {
				xs: 'minmax(0, 1fr) minmax(0, 1fr)',
				sm: 'minmax(126px, 1fr) minmax(220px, 400px) minmax(126px, 1fr)',
			},
			gridTemplateAreas: { xs: '"selector selector" "previous next"', sm: '"previous selector next"' },
			gap: 1, alignItems: 'center', width: '100%', maxWidth: 850, mx: 'auto',
		}}>
			<Box sx={{ gridArea: 'previous' }}>
				<NavigationButton direction="previous" label={label} targetLabel={previous && getLabel(previous.name)}
					onClick={() => previous && onSelect(previous.name)} />
			</Box>
			<Autocomplete<PokemonItemSimple, false, boolean, false>
				options={options}
				getOptionLabel={option => getLabel(option.name)}
				getOptionKey={option => option.name}
				value={options[index] ?? null}
				isOptionEqualToValue={(option, value) => option.name === value.name}
				disableClearable
				clearOnBlur
				slotProps={{ popper: { sx: { zIndex: theme => theme.zIndex.appBar - 1 } } }}
				onChange={(_event, value) => { if (value) onSelect(value.name); }}
				sx={{ gridArea: 'selector', minWidth: 0 }}
				renderInput={params => (
					<TextField {...params} label={label} slotProps={{
						htmlInput: { ...params.inputProps, autoCorrect: 'off' },
						input: {
							...params.InputProps,
							startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
						},
					}} />
				)}
			/>
			<Box sx={{ gridArea: 'next' }}>
				<NavigationButton direction="next" label={label} targetLabel={next && getLabel(next.name)}
					onClick={() => next && onSelect(next.name)} />
			</Box>
		</Box>
	);
};

export default ShowcaseNavigation;
