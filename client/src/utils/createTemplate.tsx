import {
  getShift,
  getTemplateRoster,
  postRoster,
  postShift,
  postTemplate,
} from 'src/api/ShiftTemplates.api';

export interface Template {
  id: string;
  company_id: string;
  name: string;
  status: string;
  roster: DraftRoster[][] | number[];
  created_by: string;
}

export interface TemplateRoster {
  id: number;
  name: string;
  shifts: number[];
}

export interface DraftTemplate {
  company_id: string;
  name: string;
  status: string;
  roster: DraftRoster[];
}

export interface DraftRoster {
  id: number;
  name: string;
  shifts: DraftShift[];
}

export interface DraftShift {
  id: string;
  time_start: string;
  time_end: string;
  role: string;
}

export const enumStatus = {
  Draft: 'Draft',
  Published: 'Published',
  Archived: 'Archived',
  Create: 'Create',
};

interface TemplateData {
  rosters: number[];
  template_name: string;
  id: string;
  company_id: string;
  status: string;
  created_by: string;
}

export const generateTemplatesFrontend = async (data: TemplateData[]) => {
  const published_array = [];
  for (const temp of data) {
    const rosters = await Promise.all(
      temp.rosters.map(async (id: number) => {
        const rosterRes = await getTemplateRoster(id);
        const rosterArray = rosterRes.data.data;

        return Promise.all(
          rosterArray.map(
            async (roster: {
              id: number;
              shifts?: string;
              date: string;
              roster_name: string;
            }) => {
              const parsedShifts = JSON.parse(roster.shifts || '[]');
              const shifts: DraftShift[] = await Promise.all(
                parsedShifts.map(async (id: number) => {
                  const shiftRes = await getShift(id);
                  const shift = shiftRes.data.data[0];

                  return {
                    id: shift.id,
                    time_start: shift.time_start,
                    time_end: shift.time_stop,
                    role: shift.role,
                  };
                }),
              );

              return {
                id: roster.id,
                name: roster.roster_name,
                shifts,
              };
            },
          ),
        );
      }),
    );

    const published_temp: Template = {
      id: temp.id,
      company_id: temp.company_id,
      name: temp.template_name,
      status: temp.template_status,
      roster: rosters,
      created_by: temp.created_by,
    };

    published_array.push(published_temp);
  }

  return published_array;
};

export const publishNewTemplate = async (
  template: DraftTemplate | undefined,
  isDraft: boolean,
  userId: string | undefined,
) => {
  const rosterArray: number[] = [];

  for (const rosters of template?.roster ?? []) {
    // Create a fresh array for each roster's shifts (fix roster concatenation bug)
    const shiftArray: number[] = [];

    for (const shifts of rosters.shifts ?? []) {
      const shift = await postShift(
        shifts.time_start,
        shifts.time_end,
        shifts.role,
      );
      shiftArray.push(shift.data.data[0].id);
    }

    const roster = await postRoster(0, rosters.name, shiftArray);
    rosterArray.push(roster.data.data[0].id);
  }

  postTemplate(
    template?.company_id ?? '0',
    template?.name ?? 'filler',
    isDraft ? enumStatus.Draft : enumStatus.Published,
    rosterArray,
    userId ?? 'filler',
  );
};

export const buildRosterObject = async (rosterId: string | number) => {
  const rosterRes = await getTemplateRoster(rosterId);
  const rosterArray = rosterRes.data.data;

  return Promise.all(
    // MAP IS OF EVERY SINGLE ROSTER.
    rosterArray.map(
      async (roster: {
        id: number;
        shifts?: string;
        date: string;
        roster_name: string;
      }) => {
        const parsedShifts = JSON.parse(roster.shifts || '[]');
        const shifts = await Promise.all(
          parsedShifts.map(async (id: number) => {
            const shiftRes = await getShift(id);
            const shift = shiftRes.data.data[0];

            return {
              id: shift.id,
              time_start: shift.time_start,
              time_end: shift.time_stop,
              role: shift.role,
            };
          }),
        );

        return {
          id: roster.id,
          name: roster.roster_name,
          shifts,
        };
      },
    ),
  );
};

export const cloneRosters = async (flattenedRosters: DraftRoster[]) => {
  return Promise.all(
    flattenedRosters.map(async (rosters) => {
      const shiftIds = await Promise.all(
        rosters.shifts.map(async (tempShifts: DraftShift) => {
          const shiftTemp = await postShift(
            tempShifts.time_start,
            tempShifts.time_end,
            tempShifts.role,
          );
          return shiftTemp.data.data[0].id;
        }),
      );

      const rosterTemp = await postRoster(0, rosters.name, shiftIds);
      return rosterTemp.data.data[0].id;
    }),
  );
};
