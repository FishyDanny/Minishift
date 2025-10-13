import Container from '@mui/material/Container';
import { DialogActions, DialogContent, DialogTitle, FormControl, IconButton, InputLabel, MenuItem, Select, TextField } from "@mui/material";
import { ChevronLeft, ChevronRight } from "@mui/icons-material";
import { Typography } from '@mui/material';
import React, { useState, useEffect } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import { Snackbar, Alert } from "@mui/material";
import axios, { Axios } from 'axios';
import { BACKEND_URL } from '../../config';
import { getUser } from '../../helpers/session';

export default function AssignShift () {
    class Shift {
        start_time: String;
        end_time: String;
        role: Role;
        assigned?: Number | null;
        rosterId: Number;
        creatorId: String;
        companyId: String;

        constructor(start_time: String, end_time: String, role: Role, rosterId: Number, creatorId: String, companyId: String, assigned?: Number | null) {
            this.start_time = start_time;
            this.end_time = end_time;
            this.role = role;
            this.assigned = assigned ?? null;
            this.rosterId = rosterId;
            this.creatorId = creatorId;
            this.companyId = companyId;
        }
    }

    interface Roster {
        id: number;
        roster_name: string;
        date: string;
        shifts: any[];
        assigned: number | null;
    }

    enum Role {
        TeamLeader = "team_leader",
        TeamMember = "employee",
    }
    
    const currentDate = new Date();
    const rosterMap = new Map();
    const [ date, changeDate ] = useState(currentDate.toDateString());
    const [ roster, addRoster ] = useState(rosterMap);
    const [ isRosterOpen, rosterOpen] = useState(false);
    const [ isShiftOpen, shiftOpen ] = useState(false);
    const [ shiftStart, setShiftStart] = useState("");
    const [ shiftEnd, setShiftEnd] = useState("");
    const [ shiftRoster, setShiftRoster ] = useState(-1);
    const [ role, setRole ] = useState(Role.TeamMember); 
    const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const user = getUser();

    // Some backend to get shifts from roster --> get roster info from date and then from there go crazy.
    function dateTomorrow(date: string) {
        const newDate = new Date(date);
        newDate.setDate(newDate.getDate() + 1);
        return newDate.toDateString();
    }

    function dateYesterday(date: string) {
        const newDate = new Date(date);
        newDate.setDate(newDate.getDate() - 1);
        return newDate.toDateString();
    }
    // Changes DOM everytime date is changed and gets roster data from DB using date then changes roster state.
    useEffect(() => {const changeRoster = async () => {
        if (!user) {
            setMsg({ type: 'error', text: 'User not found. Please log in again.' });
            return;
        }

        const rosterRes = await axios.get(`${BACKEND_URL}/rosters/my-roster`, {params: {'date': date}, headers: {"x-employee-id": user.id}});
        const res = rosterRes.data.data;
        const tempMap = new Map();

        await Promise.all(
            res.map(async (data: Roster, index: number) => {
                const dataArray: Shift[] = await Promise.all(
                    data.shifts.map(async (id: number) => {
                        const resData = await axios.get(`${BACKEND_URL}/shifts/shift-id/${id}`, {headers: {"x-employee-id": user.id}
                        });

                        const shiftData = resData.data.data;

                        const start = new Date(shiftData.time_start);
                        const end = new Date(shiftData.time_end);

                        const readableStart = start.toTimeString().slice(0, 5);  
                        const readableEnd = end.toTimeString().slice(0, 5);    
                        
                        return new Shift(readableStart, readableEnd, shiftData.role_tag, shiftData.roster_id, shiftData.created_by, shiftData.company_id);
                    })
                );

                tempMap.set(data.id, {
                    shifts: dataArray, rosterName: data.roster_name
                });
            })
        );

        addRoster(tempMap);
    }
        changeRoster();

    }, [date]);

    const handleRosterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        let form = e.currentTarget;
        const tempMap = new Map(roster);
        const formName = form.elements.namedItem("rostertype") as HTMLInputElement;
        setLoading(true);
        setMsg(null);

        const newRoster = {
            date: date as String,
            rosterName: formName.value as String,
            shifts: [] as String[],
            assigned: null,
        }

        try {
            if (!user) {
                setMsg({ type: 'error', text: 'User not found. Please log in again.' });
                return;
            }

            const rosterRes = await axios.post(`${BACKEND_URL}/rosters/my-roster`, newRoster, {headers: {"x-employee-id": user.id}});
            tempMap.set(rosterRes.data.id, []);
            addRoster(tempMap);
        } catch (err: any) {
            setMsg({ type: 'error', text: err?.response?.data?.error ?? 'Roster send failed' });
        } finally {
            setLoading(false);
        }

        rosterOpen(false);
    }

    const handleShiftSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();        
        
        if (!user) {
            setMsg({ type: 'error', text: 'User not found. Please log in again.' });
            return;
        }

        console.log(user?.company_id);

        const tempMap = new Map(roster);

        const localDate = new Date(date); // Converts "Mon Oct 14 2025" → valid Date
        const dateString = localDate.toISOString().split("T")[0]; // "2025-10-14"
        const startTimeString = `${dateString}T${shiftStart}:00`;
        const startTimestamp = new Date(startTimeString).toISOString();
        const endTimeString = `${dateString}T${shiftEnd}:00`;
        const endTimestamp = new Date(endTimeString).toISOString();

        const newShift = new Shift(startTimestamp, endTimestamp, role, shiftRoster, user.id, user.company_id ?? "");
        // Create the shift in the backend.
        try {
            const res = await axios.post(`${BACKEND_URL}/shifts/create`, newShift, {headers: {"x-employee-id": user.id}});
            const result = {shiftId: res.data.data.id, rosterId: res.data.data.roster_id}
            await axios.patch(`${BACKEND_URL}/rosters/my-roster`, result, {headers: {"x-employee-id": user.id}});   
            const displayShift = new Shift(shiftStart, shiftEnd, role, shiftRoster, user.id, user.company_id ?? "");
            // Store it in new object - then push that to the roster front-end map.
            tempMap.get(shiftRoster).shifts.push(displayShift);         
        } catch (err: any) {
            setMsg({type: 'error', text: err?.response?.data?.error ?? 'Shift send failed'});
        addRoster(tempMap);
        } finally {
            setLoading(false);
            shiftOpen(false);
        }
    }

    //  onClick={() => addRoster((prev) => [...prev, []])}
    return <Container>
        <Snackbar open={!!msg} autoHideDuration={4000} onClose={() => setMsg(null)} anchorOrigin={{vertical: 'top', horizontal: 'center'}}> 
            {msg ? (<Alert onClose={() => setMsg(null)} severity={msg.type} variant='filled' sx={{width: '100%'}}>{msg.text}</Alert>) : undefined}
        </Snackbar>

        <Box  sx={{display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
            <Typography variant="h4">  
                <IconButton onClick={() => changeDate(dateYesterday(date))} color="primary"> <ChevronLeft /> </IconButton> 
                    {date}  
                <IconButton color="primary" onClick={() => changeDate(dateTomorrow(date))}> <ChevronRight /> </IconButton> 
            </Typography> 
        </Box>
        <Box sx={{display: 'flex', justifyContent: 'space-evenly'}}>
            <Button sx={{color: 'Black', backgroundColor: 'Orange', marginTop: '1vh'}} onClick={() => rosterOpen(true)}> Add Roster </Button>
            <Dialog open={isRosterOpen} onClose={() => rosterOpen(false)}> 
                <DialogTitle sx={{display: 'flex', justifyContent: 'center', alignItems: 'center'}}> Create Roster </DialogTitle>
                <DialogContent> 
                    <Box component="form" onSubmit={handleRosterSubmit} sx={{display: 'flex', flexDirection: 'column', gap: '1vh'}}> 
                        <TextField id="rostertype" name="name" label="Roster Name"/>
                        <Button type="submit" variant="contained"> Submit </Button>
                    </Box>
                </DialogContent>
            </Dialog>
        </Box>

        <Container sx={{backgroundColor: '#FFFFFF', marginTop: '2vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '2vh'}}>
            {Array.from(roster.entries()).map(([key, value], index) => (
                <Box sx={{fontWeight: 'bold', boxShadow: 3, borderRadius: 3, width: '50vw', minHeight: '50vh', backgroundColor: '#AEC6CF', overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1vh'}}>
                    <Typography variant="h4" sx={{color: '#E3F2FD', paddingTop: '1vh', display: 'flex', justifyContent: 'center'}}> {value.rosterName} </Typography> 
                    <Button data-rostername={key} onClick={(e) => {
                        setShiftRoster(Number(e.currentTarget.dataset.rostername) ?? 0);
                        shiftOpen(true);
                    }} sx={{backgroundColor: '#FFD580', width: '7vw', gap: '3vh'}}> Create Shift </Button>
                    <Dialog open={isShiftOpen} onClose={() => shiftOpen(false)}>
                        <DialogTitle sx={{display: 'flex', justifyContent: 'center'}}> Create Shift </DialogTitle>
                        <DialogContent>
                            <Box component="form" onSubmit={(e) => {handleShiftSubmit(e)}} sx={{display: 'flex', flexDirection: 'column', gap: '3vh'}}>
                                <Box>
                                    <TextField label="Start Time" type="time" name="start-time" value={shiftStart} onChange={(e) => setShiftStart(e.target.value)}> </TextField>
                                    <TextField label="End Time" type="time" name="end-time" value={shiftEnd} onChange={(e) => setShiftEnd(e.target.value)}></TextField>
                                </Box>
                                <Box>
                                    <FormControl fullWidth> 
                                        <InputLabel id="role-label"/> Role
                                        <Select labelId="role" id="role" value={role} sx={{width: '15vw', display: 'flex'}} label="Role" onChange={(e) => setRole(e.target.value as Role)}>
                                            <MenuItem value={Role.TeamLeader}>Team Leader</MenuItem>
                                            <MenuItem value={Role.TeamMember}>Team Member</MenuItem>
                                        </Select>
                                    </FormControl>
                                </Box>
                                <Button type="submit" variant="contained"> Submit </Button>
                            </Box>
                        </DialogContent>
                    </Dialog>

                    {value?.shifts?.map((item: Shift, index: Number) => 
                        (<Button sx={{border: 'solid 0.1vw transparent', borderColor: 'white', borderRadius: '1vh', width: '40vw', height: '5vh', overflowY: 'auto', marginBottom: '1vh', display: 'flex', gap: '2vw'}}>
                        <Typography> Start Time: <b> {item.start_time} </b></Typography>
                        <Typography> End Time: <b> {item.end_time} </b></Typography>
                        <Typography> Role: <b> {item.role} </b> </Typography>
                        <Typography> Assigned: </Typography>
                    </Button>))}
                    
                </Box>
            ))}   
        </Container>
    </Container>
}

// Field that sets the role - drop down out of team-leader and leader. 
// Field that assigns start time and finish time.
// Everytime I click a button that belongs to a Roster it sends the rosters id along - or stores it somewhere. hmmm.