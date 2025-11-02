export interface Template {
    id: string,
    company_id: string,
    name: string,
    status: string,
    roster: number[],
    created_by: string,
}

export interface TemplateRoster {
    id: number, 
    name: string,
    shifts: number[],
}

export interface TemplateShift {
    id: string,
    time_start: string, 
    time_end: string,
    role: string,
}

export interface DraftTemplate {
    company_id: string,
    name: string,
    status: string,
    roster: DraftRoster[],
}

export interface DraftRoster {
    id: number,
    name: string,
    shifts: DraftShift[],
}


export interface DraftShift {
    time_start: string, 
    time_end: string,
    role: string,
}


export const enumStatus = {
    Draft: "Draft",
    Published: "Published",
    Archived: "Archived",
    Create: "Create",
}