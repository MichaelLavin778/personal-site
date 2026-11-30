import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import { IconButton, Stack, Tooltip } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import type { ShowcaseCatalog } from '../../model/showcaseCatalogs';

type Props = {
    catalog: ShowcaseCatalog;
    name: string | undefined;
    onClose: () => void;
};

const ModalTitleActions = ({ catalog, name, onClose }: Props) => (
    <Stack direction="row" sx={{ flexShrink: 0 }}>
        {name && (
            <Tooltip title={`Open ${catalog.label.toLowerCase()} full page`}>
                <IconButton
                    component={RouterLink}
                    to={{ pathname: catalog.path, search: new URLSearchParams({ [catalog.resource]: name }).toString() }}
                    aria-label={`Open ${catalog.label.toLowerCase()} full page`}
                >
                    <OpenInFullIcon />
                </IconButton>
            </Tooltip>
        )}
        <IconButton aria-label={`close ${catalog.label.toLowerCase()} info`} onClick={onClose}>
            <CloseIcon />
        </IconButton>
    </Stack>
);

export default ModalTitleActions;
