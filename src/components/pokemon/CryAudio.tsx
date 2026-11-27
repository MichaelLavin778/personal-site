import { PlayArrow } from "@mui/icons-material"
import { Box, type BoxProps, Button, Tooltip } from "@mui/material"
import { forwardRef } from "react"


type CryAudioProps = BoxProps & {
    cry: string | null | undefined,
    label: string,
    loading?: boolean
}

const CryAudio = forwardRef<HTMLAudioElement, CryAudioProps>(
    ({ cry, label, loading, ...props }, ref) => {
        let reason = '';
        if (loading) reason = 'Loading cry...';
        else if (!cry) reason = `No ${label.toLowerCase()} cry available for this Pokémon.`;

        return (
            <Tooltip title={reason} describeChild>
                <Box
                    component="span"
                    role={reason ? 'group' : undefined}
                    aria-label={reason ? `${label} cry` : undefined}
                    tabIndex={reason ? 0 : undefined}
                    sx={{ display: 'inline-flex' }}
                    {...props}
                >
                    {cry && <audio ref={ref} src={cry} preload="auto" />}
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={<PlayArrow />}
                        onClick={() => {
                            if (ref && typeof ref !== "function")
                                ref.current?.play()
                        }}
                        disabled={!!reason}
                    >
                        {label}
                    </Button>
                </Box>
            </Tooltip>
        );
    }
)

export default CryAudio
