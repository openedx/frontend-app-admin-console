export interface FilterChoice {
  groupName?: string;
  groupIcon?: React.ComponentType;
  displayName: string;
  value: string;
  description?: string;
}

export interface MultipleChoiceFilterProps {
  filterButtonText: string;
  filterChoices: FilterChoice[];
  totalCount?: number;
  filterValue: string[] | undefined;
  setFilter: (value: string[], newItem: FilterChoice) => void;
  isGrouped?: boolean;
  isSearchable?: boolean;
  onSearchChange?: (value: string) => void;
  iconSrc?: React.ComponentType | undefined;
  disabled?: boolean;
  errorMessage?: string;
  size?: 'sm' | 'md' | 'lg' | 'inline';
}
