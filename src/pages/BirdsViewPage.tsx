import React, { useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { BirdsViewHeader, EmployeeSort, EmployeeFilter } from '@/components/roster/birds-view/BirdsViewHeader';
import { BirdsViewGrid } from '@/components/roster/birds-view/BirdsViewGrid';
import { addDays, format, startOfWeek, endOfWeek } from 'date-fns';
import { useRosters } from '@/api/hooks';
import { useToast } from '@/hooks/use-toast';
import { employeeService } from '@/api/services/employeeService';
import { Employee } from '@/api/models/types';

const BirdsViewPage: React.FC = () => {
  /* ───────── state ───────── */
  const [startDate, setStartDate] = useState<Date>(() =>
    startOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [endDate, setEndDate] = useState<Date>(() =>
    endOfWeek(new Date(), { weekStartsOn: 1 })
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [employeeSort, setEmployeeSort] = useState<EmployeeSort>({
    field: 'name',
    direction: 'asc'
  });
  const [employeeFilter, setEmployeeFilter] = useState<EmployeeFilter>({
    departments: [],
    roles: [],
    tiers: []
  });
  const [employees, setEmployees] = useState<Employee[]>([]);

  /* ───────── data ───────── */
  const { useRostersByDateRange } = useRosters();
  const { toast } = useToast();

  const { data: rosters, isLoading } = useRostersByDateRange(
    format(startDate, 'yyyy-MM-dd'),
    format(endDate,   'yyyy-MM-dd')
  );

  // Fetch employees for filter options
  React.useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await employeeService.getAllEmployees();
        setEmployees(data);
      } catch (error) {
        console.error('Error fetching employees:', error);
      }
    };
    fetchEmployees();
  }, []);

  // Get unique values for filter options
  const availableDepartments = React.useMemo(() => {
    return [...new Set(employees.map(e => e.department))].sort();
  }, [employees]);

  const availableRoles = React.useMemo(() => {
    return [...new Set(employees.map(e => e.role).filter(Boolean))].sort();
  }, [employees]);

  const availableTiers = React.useMemo(() => {
    return [...new Set(employees.map(e => e.tier).filter(Boolean))].sort();
  }, [employees]);
  /* ───────── handlers ───────── */
  const handleDateRangeChange = (start: Date, end: Date) => {
    setStartDate(start);
    setEndDate(end);
  };

  const handleSearch = (query: string) => setSearchQuery(query);

  const handleEmployeeSort = (sort: EmployeeSort) => setEmployeeSort(sort);

  const handleEmployeeFilter = (filter: EmployeeFilter) => setEmployeeFilter(filter);
  /* ───────── render ───────── */
  return (
    // full-viewport flex column
    <div className="flex flex-col h-screen">
      {/* glass panel + padding wrapper */}
      <div className="flex-1 p-4 md:p-6 flex flex-col min-h-0">
        <div className="glass-panel flex flex-col flex-1 min-h-0
                        p-4 md:p-6 rounded-lg bg-black/20 backdrop-blur-sm
                        border border-white/10">
          <BirdsViewHeader
            startDate={startDate}
            endDate={endDate}
            onDateRangeChange={handleDateRangeChange}
            onSearch={handleSearch}
            onEmployeeSort={handleEmployeeSort}
            onEmployeeFilter={handleEmployeeFilter}
            employeeSort={employeeSort}
            employeeFilter={employeeFilter}
            availableDepartments={availableDepartments}
            availableRoles={availableRoles}
            availableTiers={availableTiers}
          />

          {/* grid wrapper now fills remaining space */}
          <div className="mt-6 flex-1 min-h-0 overflow-auto">
            <BirdsViewGrid
              startDate={startDate}
              endDate={endDate}
              rosters={rosters || []}
              isLoading={isLoading}
              searchQuery={searchQuery}
              employeeSort={employeeSort}
              employeeFilter={employeeFilter}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default BirdsViewPage;
