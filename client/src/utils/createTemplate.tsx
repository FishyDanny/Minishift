export interface Template {
    id: string,
    company_id: string,
    name: string,
    status: typeof enumStatus,
    roster: string[],
}

export interface TemplateRoster {
    id: string, 
    name: string,
    shifts: string[],
}

export interface TemplateShift {
    id: string,
    time_start: Date, 
    time_end: Date,
    role: string,
}

export interface DraftTemplate {
    company_id: string,
    name: string,
    status: string,
    roster: DraftRoster[],
}

export interface DraftRoster {
    id: string | null | undefined, 
    name: string,
    shifts: DraftShift[],
}

export interface DraftShift {
    time_start: Date, 
    time_end: Date,
    role: string,
}


export const enumStatus = {
    Draft: "Draft",
    Published: "Published",
    Archived: "Archived",
    Create: "Create",
}