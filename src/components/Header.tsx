import {
	Brightness4 as Brightness4Icon,
	Brightness7 as Brightness7Icon,
	ExpandMore as ExpandMoreIcon,
	Menu as MenuIcon,
	WebAsset as WebAssetIcon,
	WebAssetOff as WebAssetOffIcon,
} from "@mui/icons-material";
import {
	AppBar,
	Box,
	Collapse,
	Container,
	Divider,
	Drawer,
	Grid,
	IconButton,
	List,
	ListItemButton,
	ListItemIcon,
	ListItemText,
	ListSubheader,
	Link as MuiLink,
	Paper,
	Stack,
	SvgIcon,
	useMediaQuery,
	useTheme,
} from "@mui/material";
import { type MouseEvent as ReactMouseEvent, useContext, useMemo, useRef, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import extendedIgnoreListIcon from '../assets/extended-ignore-list-icon.png';
import pokemonIcon from '../assets/pokedex-database-title-icon.svg';
import { useThemeMode } from '../context/ThemeModeContext';
import TutorialContext from "../context/TutorialContext";
import { isMobile } from "../helpers/common";

const ConstructionCone = () => (
	<SvgIcon fontSize="small" aria-hidden="true" sx={{ color: '#f57c00', ml: 1 }}>
		<path d="M10 3h4l5 15H5L10 3zM3 19h18v2H3z" />
		<path d="M8.7 11h6.6l.7 2H8l.7-2z" fill="#fff" />
	</SvgIcon>
);

const UnPolledScapeIcon = () => (
	<SvgIcon viewBox="0 0 32 32" aria-hidden="true">
		<path d="M7 10 16 6l9 4v3H7z" fill="#70421e" />
		<path d="M9 12h14v12H9z" fill="#a96b35" />
		<path d="M12 14h8v6h-8z" fill="#f3e5b3" />
		<path d="M7 24h18v2H7z" fill="#70421e" />
		<circle cx="16" cy="16" r="13" fill="none" stroke="#dc2626" strokeWidth="3" />
		<path d="M7 7 25 25" fill="none" stroke="#dc2626" strokeWidth="3" />
	</SvgIcon>
);

const isCurrentPath = (to: string) =>
	window.location.pathname.replace(/\/+$/, '') === to.replace(/\/+$/, '');

const ShowcaseLinks = ({ onNavigate }: { onNavigate: () => void }) => (
	<Box component="nav" aria-label="Showcase sections">
		<List disablePadding dense sx={{
			'& .MuiListItemButton-root': { minHeight: { xs: 44, sm: 36 }, py: 0.5 },
			'& .MuiListItemText-root': { my: 0 },
			'& .MuiListSubheader-root': { lineHeight: '32px' },
		}}>
			<ListSubheader disableSticky>Pokémon site</ListSubheader>
			<ListItemButton component={RouterLink} to="/showcase" onClick={e => {
				if (isCurrentPath('/showcase')) e.preventDefault();
				onNavigate();
			}}>
				<ListItemIcon sx={{ minWidth: 32 }}>
					<Box component="img" src={pokemonIcon} alt="" width={24} height={24} />
				</ListItemIcon>
				<ListItemText primary="Pokémon" />
			</ListItemButton>
			{['Abilities', 'Items', 'Moves'].map(label => (
				<ListItemButton key={label} disabled aria-label={`${label} (under construction)`}>
					<ListItemText primary={label} />
					<ConstructionCone />
				</ListItemButton>
			))}
			<Divider component="li" sx={{ my: 0.5 }} />
			<ListSubheader disableSticky>RuneLite plugins</ListSubheader>
			<ListItemButton component="a" href="https://github.com/MichaelLavin778/ExtendedIgnoreList"
				target="_blank" rel="noreferrer" onClick={onNavigate}>
				<ListItemIcon sx={{ minWidth: 32 }}>
					<Box component="img" src={extendedIgnoreListIcon} alt="" width={24} height={24} />
				</ListItemIcon>
				<ListItemText primary="Extended Ignore List" />
			</ListItemButton>
			<ListItemButton component="a" href="https://github.com/MichaelLavin778/UnPolledScape"
				target="_blank" rel="noreferrer" onClick={onNavigate}>
				<ListItemIcon sx={{ minWidth: 32 }}><UnPolledScapeIcon /></ListItemIcon>
				<ListItemText primary="UnPolledScape" />
			</ListItemButton>
		</List>
	</Box>
);

const Header = () => {
	const toHome = "/";
	const toShowcase = "/showcase"
	const toResume = "/resume"

	const { mode, toggleMode } = useThemeMode();
	const { showTutorial, toggleTutorial } = useContext(TutorialContext);

	const theme = useTheme();
	const isSmallScreen = useMediaQuery(theme.breakpoints.down('sm'));
	const [isNavOpen, setIsNavOpen] = useState(false);
	const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
	const [isMobileShowcaseOpen, setIsMobileShowcaseOpen] = useState(false);
	const showcaseLinkRef = useRef<HTMLAnchorElement>(null);

	const navLinks = useMemo(() => ([
		{ label: 'Home', to: toHome },
		{ label: 'Showcase', to: toShowcase },
		{ label: 'Resume', to: toResume },
	]), [toHome, toResume, toShowcase]);

	const onClick = (
		e: ReactMouseEvent<HTMLAnchorElement, MouseEvent>,
		to: string
	) => {
		if (isCurrentPath(to)) e.preventDefault();
	};

	return (
		<AppBar sx={{ height: 50 }}>
			<Container sx={{ height: '100%' }}>
				<Grid container={true} spacing={2} sx={{ alignItems: 'center', height: '100%' }}>
					{/* left: hamburger (small screens) / spacer (desktop) */}
					<Grid size={{ xs: 2, sm: 1 }} sx={{ display: 'flex', alignItems: 'center' }}>
						<IconButton
							color="inherit"
							onClick={() => setIsNavOpen(true)}
							aria-label="open navigation menu"
							sx={{ display: { xs: 'inline-flex', sm: 'none' } }}
						>
							<MenuIcon />
						</IconButton>
					</Grid>
					{/* center: desktop links */}
					<Grid size={{ xs: 8, sm: 10 }}>
						<Stack
							direction="row"
							justifyContent="space-around"
							sx={{ display: { xs: 'none', sm: 'flex' } }}
						>
							{navLinks.map(({ label, to }) => label === 'Showcase' ? (
								<Box key={to} sx={{ position: 'relative' }}
									onMouseEnter={() => setIsShowcaseOpen(true)}
									onMouseLeave={event => {
										if (!event.currentTarget.contains(document.activeElement))
											setIsShowcaseOpen(false);
									}}
									onFocus={() => setIsShowcaseOpen(true)}
									onBlur={event => {
										if (!event.currentTarget.contains(event.relatedTarget))
											setIsShowcaseOpen(false);
									}}
									onKeyDown={event => {
										if (event.key === 'Escape' && isShowcaseOpen) {
											showcaseLinkRef.current?.focus();
											setIsShowcaseOpen(false);
										}
									}}>
									<MuiLink ref={showcaseLinkRef} component={RouterLink} to={to}
										aria-expanded={isShowcaseOpen} aria-controls={isShowcaseOpen ? 'showcase-links' : undefined}
										onClick={event => { onClick(event, to); setIsShowcaseOpen(false); }}
										sx={{ color: 'inherit' }}>
										{label}
									</MuiLink>
									{isShowcaseOpen && (
										<Paper id="showcase-links" elevation={5}
											sx={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 250 }}>
											<ShowcaseLinks onNavigate={() => setIsShowcaseOpen(false)} />
										</Paper>
									)}
								</Box>
							) : (
								<MuiLink
									key={to}
									component={RouterLink}
									to={to}
									onClick={(e) => onClick(e, to)}
									sx={{ color: 'inherit' }}
								>
									{label}
								</MuiLink>
							))}
						</Stack>
					</Grid>
					{/* right: actions */}
					<Grid size={{ xs: 2, sm: 1 }} sx={{ whiteSpace: 'nowrap', display: 'flex', justifyContent: 'flex-end' }}>
						<IconButton color="inherit" onClick={toggleMode} aria-label={mode === 'dark' ? "dark theme" : "light theme"}>
							{mode === 'dark' ? <Brightness4Icon /> : <Brightness7Icon />}
						</IconButton>
						{!isMobile() && (
							<IconButton color="inherit" onClick={toggleTutorial} aria-label={showTutorial ? "tutorial on" : "tutorial off"}>
								{showTutorial ? <WebAssetIcon /> : <WebAssetOffIcon />}
							</IconButton>
						)}
					</Grid>
				</Grid>

				<Drawer
					anchor="left"
					open={isNavOpen && isSmallScreen}
					onClose={() => setIsNavOpen(false)}
				>
					<Box sx={{ width: 240 }} role="presentation">
						<List>
							{navLinks.map(({ label, to }) => label === 'Showcase' ? (
								<Box key={to}>
									<Box sx={{ display: 'flex', alignItems: 'center' }}>
										<ListItemButton component={RouterLink} to={to}
											onClick={(e: ReactMouseEvent<HTMLAnchorElement, MouseEvent>) => {
												onClick(e, to);
												setIsNavOpen(false);
											}}>
											<ListItemText primary={label} />
										</ListItemButton>
										<IconButton aria-label="Showcase sections" aria-expanded={isMobileShowcaseOpen}
											aria-controls={isMobileShowcaseOpen ? 'mobile-showcase-links' : undefined}
											onClick={() => setIsMobileShowcaseOpen(open => !open)}>
											<ExpandMoreIcon sx={{ transform: isMobileShowcaseOpen ? 'rotate(180deg)' : 'none' }} />
										</IconButton>
									</Box>
									<Collapse in={isMobileShowcaseOpen} unmountOnExit>
										<Box id="mobile-showcase-links" sx={{ pl: 2 }}>
											<ShowcaseLinks onNavigate={() => setIsNavOpen(false)} />
										</Box>
									</Collapse>
								</Box>
							) : (
								<ListItemButton
									key={to}
									component={RouterLink}
									to={to}
									onClick={(e: ReactMouseEvent<HTMLAnchorElement, MouseEvent>) => {
										onClick(e, to);
										setIsNavOpen(false);
									}}
								>
									<ListItemText primary={label} />
								</ListItemButton>
							))}
						</List>
					</Box>
				</Drawer>
			</Container>
		</AppBar>
	);
};

export default Header;
