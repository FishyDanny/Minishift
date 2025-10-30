import { Box, Container, Typography, Tabs, Tab, Button } from '@mui/material';
import axios from 'axios';
import React, { useState } from 'react';
import { colors } from '../theme/colors';
import { getUser } from 'src/utils/sessionUtils';
import { enumStatus, Template, TemplateRoster, } from '../utils/createTemplate';

export default function ShiftTemplate() {
    const [ status, setStatus ] = useState(enumStatus.Published);
    const [ publishedTemplates, setPublishedTemplates ] = useState<Template[]>([]);
    const [ draftTemplates, setDraftTemplates ] = useState<Template[]>([]);
    const [ archivedTemplates, setArchivedTemplates ] = useState<Template[]>([]);

    const [ user ] = useState(getUser());
 
    return (
        <Container maxWidth="xl" sx={{ py: 3, backgroundColor: 'grey', width: '100%', height: '100%'}}>
            <Box sx={{backgroundColor: colors.light.background, width: '100%'}}> 
                <Tabs value={status} onChange={(_, value) => setStatus(value)} centered textColor="primary">
                    <Tab label="Published" value={enumStatus.Published}/>
                    <Tab label="Drafts" value={enumStatus.Draft}/>
                    <Tab label="Archived" value={enumStatus.Archived}/> 
                </Tabs>

                <Box sx={{mt: 4, textAlign: 'center'}}>
                    {status === enumStatus.Published && 
                    <Box sx={{display: 'flex', flexDirection: 'column'}}>
                        <Typography variant="h6" sx={{fontWeight: '600'}}> Published Templates </Typography>
                        <Box> 
                            {publishedTemplates.length === 0 ? <Typography variant="h6"> No Published Templates </Typography> : publishedTemplates.map((template, _) => (
                                <Button>{template.name}</Button>))
                            }
                        </Box>
                    </Box>}
                    

                    {status === enumStatus.Draft &&
                        <Box sx={{display: 'flex', flexDirection: 'column'}}>
                            <Typography variant="h6" sx={{fontWeight: '600'}}> Draft Templates </Typography>
                            <Box> 
                                {draftTemplates.length === 0 ? <Typography variant="h6"> No Draft Templates </Typography> : draftTemplates.map((template, _) => (
                                    <Button>{template.name}</Button>))
                                }
                            </Box>
                        </Box>
                    }

                    {status === enumStatus.Archived && 
                        <Box sx={{display: 'flex', flexDirection: 'column'}}>
                            <Typography variant="h6" sx={{fontWeight: '600'}}> Archived Templates </Typography>
                            <Box> 
                                {draftTemplates.length === 0 ? <Typography variant="h6"> No Archived Templates </Typography> : archivedTemplates.map((template, _) => (
                                    <Button>{template.name}</Button>))
                                }
                            </Box>
                        </Box>
                    }
                </Box>
            </Box>
        </Container> 
    )
}