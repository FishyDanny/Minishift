import { Box, Container, Typography, Tabs, Tab, Button, Dialog, DialogContent, DialogTitle, TextField, DialogActions, FormControl, InputLabel, Select, MenuItem, Chip, Snackbar, Alert } from '@mui/material';
import axios from 'axios';
import React, { use, useEffect, useState } from 'react';
import { colors } from '../theme/colors';
import { getUser } from 'src/utils/sessionUtils';
import { DraftTemplate, enumStatus, Template, TemplateRoster, DraftRoster, DraftShift, TemplateShift } from '../utils/createTemplate';
import { BACKEND_URL } from 'src/config';
import { grey } from '@mui/material/colors';
import { createTemplateExpression } from 'typescript';
import e from 'express';
import { Role, Shift } from '@shared/types';
import { Drafts, TransgenderTwoTone } from '@mui/icons-material';

export default function ShiftTemplate() {
    const [ status, setStatus ] = useState(enumStatus.Published);
    const [ publishedTemplates  ] = useState<Template[]>([]);
    const [ draftTemplates ] = useState<Template[]>([]);
    const [ archivedTemplates ] = useState<Template[]>([]);
    const [ currentTemplate, setCurrentTemplate ] = useState<DraftTemplate>();
    const [ creatingTemplate, create ] = useState(false);
    const [ createPopup, openCreate ] = useState(false);
    const [ createRoster, openRoster ] = useState(false);
    const [ createShift, openShift ] = useState(false);
    const [ rosterName, updateRosterName ] = useState('');
    const [ shiftsRoster, setShiftRoster ] = useState(0);
    const [role, setRole] = useState(Role.TeamMember);
    const [templateName, setTemplateName] = useState('');
    const [shiftStart, setShiftStart] = useState('');
    const [shiftEnd, setShiftEnd] = useState('');
    const [ shiftArray, setShiftArray ] = useState<number[]>([]);
    const [ rosterArray , setRosterArray ] = useState<number[]>([]);
    const [msg, setMsg] = useState<{
        type: 'success' | 'error';
        text: string;
      } | null>(null);

    const [ user ] = useState(getUser());

    const handleTemplateCreate = async(e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();

        const draftTemplate: DraftTemplate = {
            company_id: user?.company_id ?? '',
            name: templateName,
            status: enumStatus.Draft,
            roster: [],
        }

        setCurrentTemplate(draftTemplate);
        openCreate(false);
    }

    const handleRosterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        let tempRoster = {
            id: currentTemplate?.roster.length ?? 0,
            name: rosterName,
            shifts: []
        }

        currentTemplate?.roster.push(tempRoster);
        openRoster(false);
    }

    const handleCreateShift = async(e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        let tempShift = {
            time_start: shiftStart,
            time_end: shiftEnd,
            role: role,
        };

        currentTemplate?.roster.find(r => r.id === shiftsRoster)?.shifts.push(tempShift);
        openShift(false);
    }

    const handlePublish  = async(e: React.MouseEvent<HTMLButtonElement>, isDraft: boolean) => {
        e.preventDefault();

        try {
            for (const rosters of currentTemplate?.roster ?? []) {
            for (const shifts of rosters.shifts ?? []) {
                let tempShift: DraftShift = {
                    time_start: shiftStart,
                    time_end: shiftEnd,
                    role: shifts.role,
                }                

                const shift = await axios.post(`${BACKEND_URL}/templates/make-shift`, tempShift, {headers: {'x-employee-id': user?.id}});

                shiftArray.push(shift.data.data[0].id);
            }

            let tempRoster: TemplateRoster = {
                id: 0,
                name: rosters.name,
                shifts: shiftArray,
            }

            const roster = await axios.post(`${BACKEND_URL}/templates/make-roster`, tempRoster, {headers: {'x-employee-id': user?.id}});
            rosterArray.push(roster.data.data[0].id);
        }

            let tempTemplate: Template = {
                id: '0',
                company_id: currentTemplate?.company_id ?? "0",
                name: currentTemplate?.name ?? "filler",
                status: isDraft ? enumStatus.Draft : enumStatus.Published,
                roster: rosterArray,
                created_by: user?.id ?? "filler",
            }

            await axios.post(`${BACKEND_URL}/templates/make-template`, tempTemplate, {headers: {'x-employee-id': user?.id}});
            setMsg({ type: 'success', text: isDraft ? 'Template draft has been made' : 'Template has been published' });
            create(false);
        } catch (err: any) {
            console.error('❌ Publish error:', err.response?.data || err.message);
            setMsg({ type: 'error', text: 'Failed to publish template.' });
        }
    }   

    useEffect(() => {
        const fetchAllTemplates = async () => {
            const published_template = await axios.get(`${BACKEND_URL}/templates/get-from-status`, {params: {companyId: user?.company_id, status: enumStatus.Published}, headers: {'x-employee-id': user?.id},});
            const draft_templates = await axios.get(`${BACKEND_URL}/templates/get-from-status`, {params: {companyId: user?.company_id, status: enumStatus.Draft}, headers: {'x-employee-id': user?.id}});
            const archive_templates = await axios.get(`${BACKEND_URL}/templates/get-from-status`, {params: {companyId: user?.company_id, status: enumStatus.Archived}, headers: {'x-employee-id': user?.id}});

            for (const temp of published_template.data.data) {
                const published_temp: Template = {
                    id: temp.id,
                    company_id: temp.company_id,
                    name: temp.template_name,
                    status: temp.template_status,
                    roster: temp.rosters,
                    created_by: temp.created_by,
                }

                draftTemplates.push(published_temp);
            }
            
            
            console.log('Published Templates: ', published_template.data.data);
            console.log('Draft Templates: ', draft_templates.data.data);
            console.log('Archived Templates: ', archive_templates.data.data);
        }

        fetchAllTemplates();
    }, [user])
 
    return (
        <Container maxWidth="xl" sx={{ py: 3, backgroundColor: 'grey', width: '100%', minHeight: '93vh'}}>
            <Snackbar
                open={!!msg}
                autoHideDuration={4000}
                onClose={() => setMsg(null)}
                anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
                >
                {msg ? (
                    <Alert
                    onClose={() => setMsg(null)}
                    severity={msg.type}
                    variant="filled"
                    >
                    {msg.text}
                    </Alert>
                ) : undefined}
            </Snackbar>

            <Box sx={{backgroundColor: colors.light.background, width: '100%'}}> 
                <Tabs value={status} onChange={(_, value) => setStatus(value)} centered textColor="primary">
                    <Tab label="Published" value={enumStatus.Published}/>
                    <Tab label="Drafts" value={enumStatus.Draft}/>
                    <Tab label="Archived" value={enumStatus.Archived}/> 
                    <Tab label="Create Template" value={enumStatus.Create}/>
                </Tabs>

                <Box sx={{mt: 4, textAlign: 'center'}}>
                    {status === enumStatus.Published && 
                    <Box sx={{display: 'flex', flexDirection: 'column', borderRadius: 2, border: '1px solid', borderColor: colors.light.divider}}>
                        <Typography variant="h6" sx={{fontWeight: '600'}}> Published Templates </Typography>
                        <Box sx ={{minHeight: '70vh' }}> 
                            {publishedTemplates.length === 0 ? <Typography variant="h6" fontStyle={"italic"}> No Published Templates </Typography> : publishedTemplates.map((template, _) => (
                                <Box key={template.id}>{template.name}</Box>))
                            }
                        </Box>
                    </Box>}
                    

                    {status === enumStatus.Draft &&
                        <Box sx={{display: 'flex', flexDirection: 'column', borderRadius: 2, border: '1px solid', borderColor: colors.light.divider}}>
                            <Typography variant="h6" sx={{fontWeight: '600'}}> Draft Templates </Typography>
                            <Box sx={{minHeight: '70vh'}}> 
                                {draftTemplates.length === 0 ? <Typography variant="h6" fontStyle={"italic"}> No Draft Templates </Typography> : draftTemplates.map((template, _) => (
                                    <Box key={template.id}>{template.name}</Box>))
                                }
                            </Box>
                        </Box>
                    }

                    {status === enumStatus.Archived && 
                        <Box sx={{display: 'flex', flexDirection: 'column', borderRadius: 2, border: '1px solid', borderColor: colors.light.divider}}>
                            <Typography variant="h6" sx={{fontWeight: '600'}}> Archived Templates </Typography>
                            <Box sx={{minHeight: '70vh'}}> 
                                {draftTemplates.length === 0 ? <Typography variant="h6" fontStyle={"italic"}> No Archived Templates </Typography> : archivedTemplates.map((template, _) => (
                                    <Box key={template.id}>{template.name}</Box>))
                                }
                            </Box>
                        </Box>
                    }

                    {status === enumStatus.Create && 
                        <Box sx={{display: 'flex', flexDirection: 'column', borderRadius: 2, border: '1px solid', borderColor: colors.light.divider}}>
                            <Box sx={{display: 'flex', justifyContent: 'space-between', flexDirection: creatingTemplate ? 'row-reverse' : 'row'}}> 
                                {!creatingTemplate && <Typography variant="h6" sx={{fontWeight: '600', paddingLeft: '3vw'}}> Create Template: </Typography>}
                                {!creatingTemplate && <Button sx={{color: colors.light.primary, textTransform: 'none', marginRight: '3vw', '&:hover': { bgcolor: colors.light.primaryHover }}}  onClick={() => {
                                    openCreate(true);
                                }}> Create </Button>} 
                                {creatingTemplate && 
                                    <Box sx={{display: 'flex', gap: '1vw'}}> 
                                        <Button sx={{color: 'white', textTransform: 'none', bgcolor: colors.light.primary, margin: '1vh 1vh 1vh 0vh', '&:hover': {bgcolor: colors.light.primaryHover}}} onClick={() => {create(false)}}> Discard </Button>
                                        <Button sx={{color: 'white', textTransform: 'none', bgcolor: colors.light.primary, margin: '1vh 1vh 1vh 0vh', '&:hover': {bgcolor: colors.light.primaryHover}}} onClick={(e) => handlePublish(e, true)}> Save as Draft </Button>
                                        <Button sx={{color: 'white', textTransform: 'none', bgcolor: colors.light.primary, margin: '1vh 1vh 1vh 0vh', '&:hover': {bgcolor: colors.light.primaryHover}}} onClick={(e) => handlePublish(e, false)}> Publish </Button>
                                    </Box>
                                }

                            </Box> 
                            {/* Code below is what actually shows up */}
                            <Box sx={{minHeight: '70vh'}}>
                                {!creatingTemplate && <Typography variant="h6"> Click the button to create a template! </Typography>} 
                                {creatingTemplate && 
                                <Box sx={{p: 2, border: '2px solid', borderColor: colors.light.primary, color: colors.light.heading, backgroundColor: '#e5e7eb', minHeight: '65vh', display: 'flex', flexDirection: 'column', gap: '2vh'}}>
                                    <Box sx={{display: 'flex', justifyContent: 'space-between'}}> 
                                        <Typography variant="h5" sx={{fontWeight: '600', paddingBottom: '1vh', paddingLeft: '3vw'}}> {currentTemplate?.name} </Typography> 
                                        <Button onClick={() => openRoster(true)} sx={{color: 'black', textTransform: 'none', marginRight: '3vw', border: '1px solid', borderColor: colors.light.primary, marginBottom: '1vh', '&:hover': {bgcolor: colors.light.primaryHover}}}> 
                                            Add Roster 
                                        </Button>
                                    </Box>

                                    {currentTemplate?.roster.map((roster, _) => 
                                    <div key={roster.id}> 
                                        <Box sx={{display: 'flex', flexDirection: 'column', backgroundColor: colors.light.surface, borderRadius: 2, border: '1px solid', borderColor: 'white', minHeight: '20vh', gap: '1vh'}}>
                                            <Box sx={{display: 'flex', justifyContent: 'space-between'}}> 
                                                <Typography variant="h5" sx={{fontWeight: 600, color: colors.light.heading, paddingLeft: '2vw', paddingTop: '1vh'}}> {roster.name} </Typography> 
                                                <Button onClick={() => {setShiftRoster(roster.id); openShift(true)}} sx={{color: 'white', textTransform: 'none', bgcolor: colors.light.primaryHover, marginRight: '3vw', marginTop: '1vh'}}> 
                                                    Create Shift 
                                                </Button>
                                            </Box>

                                            {roster.shifts.map((shift, _) => 
                                                <Box sx={{
                                                    backgroundColor: colors.shift.assigned.bg,
                                                    border: '1px solid', 
                                                    borderColor: colors.shift.assigned.border, 
                                                    borderRadius: 1,
                                                    cursor: 'pointer',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    minHeight: '3vh',
                                                }}> 
                                                    <Box sx={{
                                                        display: 'flex',
                                                        gap: 3,
                                                        alignItems: 'center',
                                                    }}>
                                                        <Chip
                                                            label={
                                                            shift.role === Role.TeamLeader
                                                                ? 'TL'
                                                                : 'TM'
                                                            }
                                                            size="small"
                                                            sx={{color: colors.light.heading, fontWeight: 600}}
                                                        />
                                                        <Typography
                                                            sx={{
                                                            fontWeight: 600, 
                                                                color: colors.light.heading,
                                                            }}
                                                        >
                                                            {shift.time_start} - {shift.time_end}
                                                        </Typography>
                                                    </Box>
                                                </Box>
                                            )}
                                        </Box>
                                    </div>)}
                                </Box>
                                }
                            </Box>
                            {/*Dialog for creating new template*/}
                            <Dialog open={createPopup} onClose={() => openCreate(false)}> 
                                <DialogTitle> Create New Template </DialogTitle>
                                <DialogContent>
                                    <TextField label="Name" fullWidth value={templateName} onChange={(e) => setTemplateName(e.target.value)}/>
                                </DialogContent>
                                <DialogActions>
                                    <Button onClick={() => openCreate(false)}>Cancel</Button>
                                    <Button onClick={(e) => {handleTemplateCreate(e); create(true)}}> Submit</Button>
                                </DialogActions>
                            </Dialog>
                            {/*Dialog for creating new roster*/}
                            <Dialog open={createRoster} onClose={() => openRoster(false)}>
                                <DialogTitle sx={{ color: colors.light.heading, fontWeight: 600 }}> Create Roster </DialogTitle>
                                <DialogContent>
                                    <Box
                                        component="form"
                                        onSubmit={handleRosterSubmit}
                                        sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}
                                        >
                                        <TextField
                                            id="rostertype"
                                            name="rostertype"
                                            label="Roster Name"
                                            fullWidth
                                            required 
                                            onChange={(e) => updateRosterName(e.target.value)}
                                        />
                                        <Button
                                            type="submit"
                                            variant="contained"
                                            sx={{
                                            bgcolor: colors.light.primary,
                                            '&:hover': { bgcolor: colors.light.primaryHover },
                                            }}
                                        >
                                            Submit
                                        </Button>
                                    </Box>
                                </DialogContent>
                            </Dialog>

                            {/*Dialog for creating new shift*/}
                            <Dialog open={createShift} onClose={() => openShift(false)} sx={{ color: colors.light.heading, fontWeight: 600 }}> 
                                <DialogTitle> </DialogTitle>
                                <DialogContent> 
                                    <Box
                                                component="form"
                                                onSubmit={(e) => handleCreateShift(e)}
                                                sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}
                                              >
                                                <Box sx={{ display: 'flex', gap: 2 }}>
                                                  <TextField
                                                    fullWidth
                                                    label="Start Time"
                                                    type="time"
                                                    value={shiftStart}
                                                    onChange={(e) => setShiftStart(e.target.value)}
                                                    required
                                                  />
                                                  <TextField
                                                    fullWidth
                                                    label="End Time"
                                                    type="time"
                                                    value={shiftEnd}
                                                    onChange={(e) => setShiftEnd(e.target.value)}
                                                    required
                                                  />
                                                </Box>
                                                <FormControl fullWidth>
                                                  <InputLabel>Role</InputLabel>
                                                  <Select
                                                    value={role}
                                                    label="Role"
                                                    onChange={(e) => setRole(e.target.value as Role)}
                                                  >
                                                    <MenuItem value={Role.TeamLeader}>Team Leader</MenuItem>
                                                    <MenuItem value={Role.TeamMember}>Team Member</MenuItem>
                                                  </Select>
                                                </FormControl>
                                                <Button
                                                  type="submit"
                                                  variant="contained"
                                                  sx={{
                                                    bgcolor: colors.light.primary,
                                                    '&:hover': { bgcolor: colors.light.primaryHover },
                                                  }}
                                                >
                                                  Submit
                                                </Button>
                                              </Box>
                                </DialogContent>
                            </Dialog>

                        </Box>
                    }
                </Box>
            </Box>
        </Container> 
    )
}