
import React, { useState } from 'react';
import { Calendar, Search, ChevronLeft, ChevronRight, ListFilter as Filter, Import as SortAsc, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { addDays, addWeeks, format, subWeeks } from 'date-fns';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

export interface EmployeeSort {
  field: 'name' | 'role' | 'department' | 'tier';
  direction: 'asc' | 'desc';
}

export interface EmployeeFilter {
  departments: string[];
  roles: string[];
  tiers: string[];
}

interface BirdsViewHeaderProps {
  startDate: Date;
  endDate: Date;
  onDateRangeChange: (start: Date, end: Date) => void;
  onSearch: (query: string) => void;
  onEmployeeSort: (sort: EmployeeSort) => void;
  onEmployeeFilter: (filter: EmployeeFilter) => void;
  employeeSort: EmployeeSort;
  employeeFilter: EmployeeFilter;
  availableDepartments: string[];
  availableRoles: string[];
  availableTiers: string[];
}

export const BirdsViewHeader: React.FC<BirdsViewHeaderProps> = ({
  startDate,
  endDate,
  onDateRangeChange,
  onSearch,
  onEmployeeSort,
  onEmployeeFilter,
  employeeSort,
  employeeFilter,
  availableDepartments,
  availableRoles,
  availableTiers
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isStartDateOpen, setIsStartDateOpen] = useState(false);
  const [isEndDateOpen, setIsEndDateOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { hasPermission } = useAuth();

  const formattedStartDate = format(startDate, 'MMM d, yyyy');
  const formattedEndDate = format(endDate, 'MMM d, yyyy');

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    onSearch(value);
  };

  const handleSortChange = (field: EmployeeSort['field']) => {
    const newDirection = employeeSort.field === field && employeeSort.direction === 'asc' ? 'desc' : 'asc';
    onEmployeeSort({ field, direction: newDirection });
  };

  const handleFilterChange = (type: keyof EmployeeFilter, value: string, checked: boolean) => {
    const currentValues = employeeFilter[type];
    const newValues = checked 
      ? [...currentValues, value]
      : currentValues.filter(v => v !== value);
    
    onEmployeeFilter({
      ...employeeFilter,
      [type]: newValues
    });
  };

  const clearAllFilters = () => {
    onEmployeeFilter({
      departments: [],
      roles: [],
      tiers: []
    });
  };

  const activeFilterCount = employeeFilter.departments.length + employeeFilter.roles.length + employeeFilter.tiers.length;

  const handlePreviousWeek = () => {
    const newStart = subWeeks(startDate, 1);
    onDateRangeChange(newStart, subWeeks(endDate, 1));
  };

  const handleNextWeek = () => {
    const newStart = addWeeks(startDate, 1);
    onDateRangeChange(newStart, addWeeks(endDate, 1));
  };

  return (
    <div className="sticky top-0 z-10 bg-black/90 backdrop-blur-md py-4">
      <div className="flex flex-col space-y-4 px-4">
        {/* Title + Search */}
        <div className="flex flex-wrap justify-between items-center gap-4">
          <h1 className="text-2xl font-bold text-white">Birds-view</h1>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
            <Input
              placeholder="Search employees..."
              value={searchQuery}
              onChange={handleSearchChange}
              className="
                pl-10 pr-3 py-2
                bg-neutral-800
                border border-neutral-600
                text-neutral-200
                placeholder:text-neutral-500
                hover:border-purple-500 focus:border-purple-500 focus:ring-purple-500
                transition
                min-w-[200px]
              "
            />
          </div>
        </div>

        {/* Employee Sort/Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-3 bg-neutral-800/50 rounded-lg border border-neutral-700">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-neutral-400" />
            <span className="text-sm text-neutral-300">Employee Controls:</span>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Sort Dropdown */}
            <Select 
              value={`${employeeSort.field}-${employeeSort.direction}`}
              onValueChange={(value) => {
                const [field, direction] = value.split('-') as [EmployeeSort['field'], EmployeeSort['direction']];
                onEmployeeSort({ field, direction });
              }}
            >
              <SelectTrigger className="w-40 bg-neutral-700 border-neutral-600">
                <SortAsc className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-neutral-800 border-neutral-600">
                <SelectItem value="name-asc">Name A-Z</SelectItem>
                <SelectItem value="name-desc">Name Z-A</SelectItem>
                <SelectItem value="role-asc">Role A-Z</SelectItem>
                <SelectItem value="role-desc">Role Z-A</SelectItem>
                <SelectItem value="department-asc">Department A-Z</SelectItem>
                <SelectItem value="department-desc">Department Z-A</SelectItem>
                <SelectItem value="tier-asc">Tier Low-High</SelectItem>
                <SelectItem value="tier-desc">Tier High-Low</SelectItem>
              </SelectContent>
            </Select>

            {/* Filter Popover */}
            <Popover open={isFilterOpen} onOpenChange={setIsFilterOpen}>
              <PopoverTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="bg-neutral-700 border-neutral-600 hover:bg-neutral-600 relative"
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                  {activeFilterCount > 0 && (
                    <Badge 
                      variant="destructive" 
                      className="absolute -top-2 -right-2 h-5 w-5 text-xs p-0 flex items-center justify-center"
                    >
                      {activeFilterCount}
                    </Badge>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 bg-neutral-800 border-neutral-600">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium text-white">Filter Employees</h4>
                    {activeFilterCount > 0 && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={clearAllFilters}
                        className="text-xs text-neutral-400 hover:text-white"
                      >
                        Clear All
                      </Button>
                    )}
                  </div>

                  {/* Department Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Departments</label>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {availableDepartments.map(dept => (
                        <div key={dept} className="flex items-center space-x-2">
                          <Checkbox
                            id={`dept-${dept}`}
                            checked={employeeFilter.departments.includes(dept)}
                            onCheckedChange={(checked) => 
                              handleFilterChange('departments', dept, checked as boolean)
                            }
                          />
                          <label 
                            htmlFor={`dept-${dept}`}
                            className="text-sm text-neutral-300 cursor-pointer"
                          >
                            {dept}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Role Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Roles</label>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {availableRoles.map(role => (
                        <div key={role} className="flex items-center space-x-2">
                          <Checkbox
                            id={`role-${role}`}
                            checked={employeeFilter.roles.includes(role)}
                            onCheckedChange={(checked) => 
                              handleFilterChange('roles', role, checked as boolean)
                            }
                          />
                          <label 
                            htmlFor={`role-${role}`}
                            className="text-sm text-neutral-300 cursor-pointer"
                          >
                            {role}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tier Filter */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Tiers</label>
                    <div className="space-y-1">
                      {availableTiers.map(tier => (
                        <div key={tier} className="flex items-center space-x-2">
                          <Checkbox
                            id={`tier-${tier}`}
                            checked={employeeFilter.tiers.includes(tier)}
                            onCheckedChange={(checked) => 
                              handleFilterChange('tiers', tier, checked as boolean)
                            }
                          />
                          <label 
                            htmlFor={`tier-${tier}`}
                            className="text-sm text-neutral-300 cursor-pointer"
                          >
                            {tier}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        {/* Date controls */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handlePreviousWeek}
              className="
                h-8 w-8
                border-neutral-600 text-neutral-200
                hover:bg-neutral-700
              "
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <Popover open={isStartDateOpen} onOpenChange={setIsStartDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="
                    flex items-center gap-2
                    border-neutral-600 text-neutral-200
                    hover:bg-neutral-700
                  "
                >
                  <Calendar className="h-4 w-4" />
                  {formattedStartDate}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-neutral-900 backdrop-blur-xl border border-neutral-700">
                <CalendarComponent
                  mode="single"
                  selected={startDate}
                  onSelect={(d) => {
                    if (d) {
                      const end = d > endDate ? addDays(d, 6) : endDate;
                      onDateRangeChange(d, end);
                      setIsStartDateOpen(false);
                    }
                  }}
                  initialFocus
                  className="p-3"
                />
              </PopoverContent>
            </Popover>

            <span className="text-neutral-500">to</span>

            <Popover open={isEndDateOpen} onOpenChange={setIsEndDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="
                    flex items-center gap-2
                    border-neutral-600 text-neutral-200
                    hover:bg-neutral-700
                  "
                >
                  <Calendar className="h-4 w-4" />
                  {formattedEndDate}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 bg-neutral-900 backdrop-blur-xl border border-neutral-700">
                <CalendarComponent
                  mode="single"
                  selected={endDate}
                  onSelect={(d) => {
                    if (d) {
                      const start = d < startDate ? d : startDate;
                      onDateRangeChange(start, d);
                      setIsEndDateOpen(false);
                    }
                  }}
                  initialFocus
                  className="p-3"
                />
              </PopoverContent>
            </Popover>

            <Button
              variant="outline"
              size="icon"
              onClick={handleNextWeek}
              className="
                h-8 w-8
                border-neutral-600 text-neutral-200
                hover:bg-neutral-700
              "
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                const today = new Date();
                const start = today;
                onDateRangeChange(start, addDays(start, 6));
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              This Week
            </Button>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                const next = addWeeks(new Date(), 1);
                onDateRangeChange(next, addDays(next, 6));
              }}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              Next Week
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
