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
import { showcaseCatalogs } from "../model/showcaseCatalogs";

const AbilityIcon = () => (
	<SvgIcon viewBox="0 0 32 32" aria-hidden="true">
		<path d="M16 2 27 6v8c0 7-4.5 12-11 16C9.5 26 5 21 5 14V6z"
			fill="#7053a4" stroke="#382d5c" strokeWidth="1.5" strokeLinejoin="round" />
		<path d="m16 7 1.8 5.2 5.2 1.8-5.2 1.8L16 21l-1.8-5.2L9 14l5.2-1.8z"
			fill="#ffdf73" stroke="#fff1b1" strokeWidth=".7" strokeLinejoin="round" />
	</SvgIcon>
);

const ItemIcon = () => (
	<SvgIcon viewBox="0 0 32 32" aria-hidden="true">
		<path d="M15.5 10c-4-1-5.5-4-5-7 3.5 0 5.8 1.8 6.2 5.2C18 4.8 21 4 24 4c-.3 3.4-2.8 5.4-6.5 6"
			fill="#65a944" stroke="#376c34" strokeWidth="1.5" strokeLinejoin="round" />
		<path d="M16 9c-6.6-2-11 3-10 9.5C7 25 11.1 29 16 29s9-4 10-10.5C27 12 22.6 7 16 9z"
			fill="#568ed0" stroke="#28558d" strokeWidth="1.5" strokeLinejoin="round" />
		<path d="M10 15c.2-1.5 1-2.4 2-2.9" fill="none" stroke="#cbeaff" strokeWidth="2"
			strokeLinecap="round" />
		<circle cx="13" cy="21" r="1" fill="#cbeaff" />
		<circle cx="19" cy="24" r="1" fill="#cbeaff" />
		<circle cx="21" cy="18" r="1" fill="#cbeaff" />
	</SvgIcon>
);

const MoveIcon = () => (
	<SvgIcon viewBox="0 0 32 32" aria-hidden="true">
		<circle cx="16" cy="16" r="13" fill="#dfc76a" stroke="#735d2d" strokeWidth="1.5" />
		<path d="M7.5 13A9 9 0 0 1 19 7.5M24.5 19A9 9 0 0 1 13 24.5"
			fill="none" stroke="#fff0b0" strokeWidth="1.5" strokeLinecap="round" />
		<circle cx="16" cy="16" r="5" fill="#b85c55" stroke="#735d2d" strokeWidth="1.5" />
		<circle cx="16" cy="16" r="1.7" fill="#fff5d5" />
	</SvgIcon>
);

const catalogIcons = { ability: <AbilityIcon />, item: <ItemIcon />, move: <MoveIcon /> };
const pokemonLinks = [
	{ title: 'Pokémon', path: '/showcase', icon: <Box component="img" src={pokemonIcon} alt="" width={24} height={24} /> },
	...showcaseCatalogs.map(({ title, path, resource }) => ({ title, path, icon: catalogIcons[resource] })),
];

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
			{pokemonLinks.map(({ title, path, icon }) => (
				<ListItemButton key={path} component={RouterLink} to={path} onClick={event => {
					if (isCurrentPath(path)) event.preventDefault();
					onNavigate();
				}}>
					<ListItemIcon sx={{ minWidth: 32 }}>{icon}</ListItemIcon>
					<ListItemText primary={title} />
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
